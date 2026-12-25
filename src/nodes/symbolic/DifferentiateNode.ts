import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import nerdamer from 'nerdamer-prime';
import 'nerdamer-prime/Calculus';
import { CalculusCategory } from '../../category';
import { extractExpression, makeExpression } from '../../utils/expression';

export class DifferentiateNode extends BaseNode {
    readonly typeId = 'math-differentiate';
    readonly displayName = 'Differentiate';
    readonly description = 'Computes the symbolic derivative of an expression to a specified order.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Expression', outputType: 'core:expression' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'Expression Fallback', type: 'expression', defaultValue: 'x^3 + 2*x' },
        { name: 'variable', label: 'Variable', type: 'string', defaultValue: 'x' },
        { name: 'order', label: 'Order', type: 'number', defaultValue: 1, min: 1, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        if (!exprStr) return { 'Expression': makeExpression('') };

        const variable = String(properties['variable'] ?? 'x').trim() || 'x';
        const order = Math.max(1, Math.floor(Number(properties['order']) || 1));

        try {
            const derived = nerdamer(`diff(${exprStr}, ${variable}, ${order})`);
            return { 'Expression': makeExpression(derived.text()) };
        } catch (err: any) {
            throw new Error(`Differentiation failed for "${exprStr}": ${err?.message || err}`);
        }
    }
}
