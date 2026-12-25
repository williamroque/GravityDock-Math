import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import nerdamer from 'nerdamer-prime';
import 'nerdamer-prime/Algebra';
import 'nerdamer-prime/Calculus';
import { CalculusCategory } from '../../category';
import { extractExpression, makeExpression, normalizeForMathjs } from '../../utils/expression';

export class AlgebraNode extends BaseNode {
    readonly typeId = 'math-algebra';
    readonly displayName = 'Algebra';
    readonly description = 'Simplifies, expands, factors, decomposes partial fractions, or completes the square symbolically.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Expression', outputType: 'core:expression' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { value: 'Simplify', label: 'Simplify' },
                { value: 'Expand', label: 'Expand' },
                { value: 'Factor', label: 'Factor' },
                { value: 'Partial Fractions', label: 'Partial Fractions' },
                { value: 'Complete Square', label: 'Complete the Square' },
            ],
            defaultValue: 'Simplify',
            isPrimary: true,
        },
        { name: 'expression', label: 'Expression Fallback', type: 'expression', defaultValue: '(x + 1)^2 - x^2' },
        { name: 'variable', label: 'Variable (partfrac / sqcomp)', type: 'string', defaultValue: 'x' },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        if (!exprStr) return { 'Expression': makeExpression('') };

        const op = String(properties['operation'] || 'Simplify');
        const variable = String(properties['variable'] ?? 'x').trim() || 'x';

        try {
            let resultText: string;
            switch (op) {
                case 'Simplify': {
                    try {
                        resultText = nerdamer(`simplify(${exprStr})`).text();
                    } catch {
                        resultText = math.simplify(normalizeForMathjs(exprStr)).toString();
                    }
                    break;
                }
                case 'Expand':
                    resultText = nerdamer(`expand(${exprStr})`).text();
                    break;
                case 'Factor':
                    resultText = nerdamer(`factor(${exprStr})`).text();
                    break;
                case 'Partial Fractions':
                    resultText = nerdamer(`partfrac(${exprStr}, ${variable})`).text();
                    break;
                case 'Complete Square':
                    resultText = nerdamer(`sqcomp(${exprStr}, ${variable})`).text();
                    break;
                default:
                    resultText = nerdamer(`simplify(${exprStr})`).text();
            }

            return { 'Expression': makeExpression(resultText) };
        } catch (err: any) {
            throw new Error(`Algebra "${op}" failed for "${exprStr}": ${err?.message || err}`);
        }
    }
}
