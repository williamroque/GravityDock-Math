import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { ExpressionsCategory } from '../../category';
import { extractFreeVariables, makeExpression, normalizeForMathjs } from '../../utils/expression';

export class MathExpressionNode extends BaseNode {
    readonly typeId = 'math-expression';
    readonly displayName = 'Math Expression';
    readonly description = 'Parses a mathematical expression string and outputs the expression object with its free variables.';
    readonly category = ExpressionsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [];
    readonly outputs: OutputDefinition[] = [
        { name: 'Expression', outputType: 'core:expression' },
        { name: 'Variables', outputType: 'core:string-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'Expression', type: 'expression', defaultValue: 'x^2 + y' },
    ];

    async evaluate(_inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const expr = String(properties['expression'] ?? '').trim();
        if (!expr) {
            return {
                'Expression': makeExpression(''),
                'Variables': [],
            };
        }

        try {
            math.parse(normalizeForMathjs(expr));
        } catch (err: any) {
            throw new Error(`Invalid expression syntax: ${err?.message || err}`);
        }

        return {
            'Expression': makeExpression(expr),
            'Variables': extractFreeVariables(expr),
        };
    }
}
