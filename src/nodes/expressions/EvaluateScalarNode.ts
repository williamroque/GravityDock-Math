import { BaseNode } from '@gravitydock/types';
import type { DynamicInputDefinition, InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { ExpressionsCategory } from '../../category';
import { extractExpression, normalizeForMathjs } from '../../utils/expression';

export class EvaluateScalarNode extends BaseNode {
    readonly typeId = 'math-evaluate-scalar';
    readonly displayName = 'Evaluate — Scalar';
    readonly description = 'Evaluates a scalar math formula with dynamically bound numeric variable inputs.';
    readonly category = ExpressionsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
    ];

    readonly dynamicInputs: DynamicInputDefinition = {
        baseName: 'Var',
        acceptsType: 'core:number',
        preserveStaticInputs: true,
        minCount: 2,
    };

    readonly outputs: OutputDefinition[] = [
        { name: 'Result', outputType: 'core:number' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'formula',
            label: 'Formula (e.g. x^2 + y)',
            type: 'expression',
            defaultValue: 'x + y',
        },
        {
            name: 'variables',
            label: 'Variable Mapping',
            type: 'string',
            defaultValue: 'x, y, z',
            description: 'Comma-separated variable names mapped in order to Var 1, Var 2, …',
        },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const formula = extractExpression(inputs['Expression'], properties['formula']);
        if (!formula) {
            throw new Error('Formula is empty.');
        }

        const varNames = String(properties['variables'] ?? 'x, y, z')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);

        const scope: Record<string, number> = {};
        let maxIndex = varNames.length;
        for (const key of Object.keys(inputs)) {
            const match = key.match(/^Var (\d+)$/);
            if (match) {
                const idx = parseInt(match[1], 10);
                if (idx > maxIndex) maxIndex = idx;
            }
        }

        for (let i = 1; i <= maxIndex; i++) {
            const val = inputs[`Var ${i}`];
            if (val !== undefined && val !== null) {
                const numVal = typeof val === 'number' ? val : Number(val);
                if (!Number.isFinite(numVal)) {
                    throw new Error(`Var ${i} must be a finite number.`);
                }
                const varName = varNames[i - 1] || `var${i}`;
                scope[varName] = numVal;
            }
        }

        let res: any;
        try {
            const compiled = math.compile(normalizeForMathjs(formula));
            res = compiled.evaluate(scope);
        } catch (err: any) {
            throw new Error(`Failed to evaluate "${formula}": ${err?.message || err}`);
        }

        if (typeof res === 'number') {
            return { Result: res };
        }
        if (typeof res === 'boolean') {
            return { Result: res ? 1 : 0 };
        }
        if (res && typeof res.valueOf === 'function') {
            const v = res.valueOf();
            if (typeof v === 'number') {
                return { Result: v };
            }
        }
        throw new Error(`Expression "${formula}" evaluated to a non-scalar result (${String(res)}).`);
    }
}
