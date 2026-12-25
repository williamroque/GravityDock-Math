import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import nerdamer from 'nerdamer-prime';
import 'nerdamer-prime/Calculus';
import { CalculusCategory } from '../../category';
import { extractExpression, makeExpression, normalizeForMathjs, normalizePointForNerdamer } from '../../utils/expression';

export class LimitNode extends BaseNode {
    readonly typeId = 'math-limit';
    readonly displayName = 'Limit';
    readonly description = 'Computes two-sided or one-sided symbolic limits of an expression as a variable approaches a point.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Expression', outputType: 'core:expression' },
        { name: 'Value', outputType: 'core:number' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'Expression Fallback', type: 'expression', defaultValue: 'sin(x)/x' },
        { name: 'variable', label: 'Variable', type: 'string', defaultValue: 'x' },
        { name: 'point', label: 'Approaching', type: 'string', defaultValue: '0' },
        {
            name: 'direction',
            label: 'Direction',
            type: 'select',
            options: [
                { label: 'Two-sided', value: 'both' },
                { label: 'From Left (-)', value: 'left' },
                { label: 'From Right (+)', value: 'right' },
            ],
            defaultValue: 'both',
        },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        if (!exprStr) return { 'Expression': makeExpression(''), 'Value': NaN };

        const variable = String(properties['variable'] ?? 'x').trim() || 'x';
        const point = normalizePointForNerdamer(String(properties['point'] ?? '0'));
        const direction = String(properties['direction'] || 'both');

        try {
            const cmd = direction === 'both'
                ? `limit(${exprStr}, ${variable}, ${point})`
                : `limit(${exprStr}, ${variable}, ${point}, ${direction === 'left' ? -1 : 1})`;
            const limitVal = nerdamer(cmd);
            const text = limitVal.text();
            let numeric = NaN;
            try {
                const evaled = math.evaluate(normalizeForMathjs(text));
                if (typeof evaled === 'number') numeric = evaled;
            } catch {
                // Symbolic limit may contain free parameters
            }
            return {
                'Expression': makeExpression(text),
                'Value': numeric,
            };
        } catch (err: any) {
            throw new Error(`Limit evaluation failed for "${exprStr}": ${err?.message || err}`);
        }
    }
}
