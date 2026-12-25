import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { CalculusCategory } from '../../category';
import { extractExpression, normalizeForMathjs } from '../../utils/expression';

export class SummationNode extends BaseNode {
    readonly typeId = 'math-summation';
    readonly displayName = 'Summation / Product';
    readonly description = 'Computes a finite summation or product of a term expression with partial results.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
        { name: 'Start', acceptsType: 'core:number' },
        { name: 'End', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Result', outputType: 'core:number' },
        { name: 'Partial', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { label: 'Summation (Σ)', value: 'Summation' },
                { label: 'Product (Π)', value: 'Product' },
            ],
            defaultValue: 'Summation',
            isPrimary: true,
        },
        { name: 'expression', label: 'Term Expression', type: 'expression', defaultValue: '1 / k^2' },
        { name: 'index', label: 'Index Variable', type: 'string', defaultValue: 'k' },
        { name: 'start', label: 'Start (integer)', type: 'number', defaultValue: 1, step: 1 },
        { name: 'end', label: 'End (integer)', type: 'number', defaultValue: 10, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        if (!exprStr) throw new Error('Expression is empty.');

        const op = String(properties['operation'] || 'Summation');
        const indexVar = String(properties['index'] ?? 'k').trim() || 'k';
        const start = Math.floor(typeof inputs['Start'] === 'number' ? inputs['Start'] : Number(properties['start'] ?? 1));
        const end = Math.floor(typeof inputs['End'] === 'number' ? inputs['End'] : Number(properties['end'] ?? 10));

        if (end < start) {
            return { Result: op === 'Product' ? 1 : 0, Partial: [] };
        }
        if (end - start > 100000) {
            throw new Error('Range exceeds maximum of 100,000 iterations.');
        }

        let compiled;
        try {
            compiled = math.compile(normalizeForMathjs(exprStr));
        } catch (err: any) {
            throw new Error(`Invalid expression "${exprStr}": ${err?.message || err}`);
        }

        let acc = op === 'Product' ? 1 : 0;
        const partial: number[] = [];

        for (let k = start; k <= end; k++) {
            const val = Number(compiled.evaluate({ [indexVar]: k }));
            if (!Number.isFinite(val)) {
                throw new Error(`Term evaluated to non-finite value at ${indexVar} = ${k}.`);
            }
            acc = op === 'Product' ? acc * val : acc + val;
            partial.push(acc);
        }

        return { Result: acc, Partial: partial };
    }
}
