import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { ExpressionsCategory } from '../../category';
import { isArqueroTable, tableFromColumns, tableFromRows } from '../../utils/dataframe';
import { extractExpression, normalizeForMathjs } from '../../utils/expression';

export class EvaluateDataframeNode extends BaseNode {
    readonly typeId = 'math-evaluate-dataframe';
    readonly displayName = 'Evaluate — Dataframe';
    readonly description = 'Evaluates a math expression across rows of a dataframe, array, or scalar and appends a result column.';
    readonly category = ExpressionsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
        { name: 'Data', acceptsType: ['core:dataframe', 'core:number-array', 'core:number'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Result', outputType: 'core:dataframe' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'Expression Fallback', type: 'expression', defaultValue: 'x^2' },
        { name: 'variable', label: 'Array Variable', type: 'string', defaultValue: 'x', description: 'Variable name when Data is a Number Array or Scalar' },
        { name: 'variableColumn', label: 'Variable Column', type: 'string', defaultValue: 'x' },
        { name: 'resultColumn', label: 'Result Column', type: 'string', defaultValue: 'y' },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        const data = inputs['Data'];
        const variable = String(properties['variable'] ?? 'x').trim() || 'x';
        const variableColumn = String(properties['variableColumn'] ?? 'x').trim() || 'x';
        const resultColumn = String(properties['resultColumn'] ?? 'y').trim() || 'y';

        if (!exprStr) {
            throw new Error('Expression is empty.');
        }

        let compiled;
        try {
            compiled = math.compile(normalizeForMathjs(exprStr));
        } catch (err: any) {
            throw new Error(`Invalid expression "${exprStr}": ${err?.message || err}`);
        }

        if (data === undefined || data === null) {
            const res = compiled.evaluate();
            return { Result: tableFromColumns({ [resultColumn]: [res] }, [resultColumn]) };
        }

        if (typeof data === 'number') {
            const res = compiled.evaluate({ [variable]: data });
            return {
                Result: tableFromColumns({ [variableColumn]: [data], [resultColumn]: [res] }, [variableColumn, resultColumn]),
            };
        }

        if (isArqueroTable(data)) {
            const rows: Record<string, any>[] = data.objects();
            const cols: string[] = data.columnNames();
            const outCols = cols.includes(resultColumn) ? cols : [...cols, resultColumn];
            const outRows = rows.map((row) => {
                let res: any;
                try {
                    res = compiled.evaluate({ ...row });
                } catch {
                    res = NaN;
                }
                return { ...row, [resultColumn]: res === undefined ? null : res };
            });
            return { Result: tableFromRows(outRows, outCols) };
        }

        if (Array.isArray(data)) {
            const outRows = data.map((item) => {
                const isPlainObject = typeof item === 'object' && item !== null && !Array.isArray(item);
                const scope = isPlainObject ? { ...item } : { [variable]: item };
                let res: any;
                try {
                    res = compiled.evaluate(scope);
                } catch {
                    res = NaN;
                }
                if (res === undefined) res = null;
                return isPlainObject
                    ? { ...item, [resultColumn]: res }
                    : { [variableColumn]: item, [resultColumn]: res };
            });
            return { Result: tableFromRows(outRows) };
        }

        throw new Error('Unsupported Data input type. Expected a Dataframe, Number Array, or Number.');
    }
}
