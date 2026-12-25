import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import nerdamer from 'nerdamer-prime';
import 'nerdamer-prime/Calculus';
import { CalculusCategory } from '../../category';
import { extractExpression, makeExpression, normalizeForMathjs } from '../../utils/expression';

export class TaylorSeriesNode extends BaseNode {
    readonly typeId = 'math-taylor';
    readonly displayName = 'Taylor Series';
    readonly description = 'Computes a symbolic Taylor series polynomial and its coefficients around a center point.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
        { name: 'Center', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Expression', outputType: 'core:expression' },
        { name: 'Coefficients', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'Expression Fallback', type: 'expression', defaultValue: 'sin(x)' },
        { name: 'variable', label: 'Variable', type: 'string', defaultValue: 'x' },
        { name: 'center', label: 'Center (x₀)', type: 'number', defaultValue: 0 },
        { name: 'order', label: 'Order', type: 'number', defaultValue: 5, min: 0, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        if (!exprStr) return { 'Expression': makeExpression(''), 'Coefficients': [] };

        const variable = String(properties['variable'] ?? 'x').trim() || 'x';
        const center = typeof inputs['Center'] === 'number' ? inputs['Center'] : Number(properties['center'] ?? 0);
        const order = Math.max(0, Math.min(20, Math.floor(Number(properties['order'] ?? 5))));

        const coeffs: number[] = [];
        const terms: string[] = [];

        try {
            let currentExpr = nerdamer(exprStr);
            let factorial = 1;

            for (let n = 0; n <= order; n++) {
                if (n > 0) {
                    factorial *= n;
                    currentExpr = nerdamer(`diff(${currentExpr.text()}, ${variable})`);
                }
                const atCenter = currentExpr.sub(variable, String(center)).text();
                const val = Number(math.evaluate(normalizeForMathjs(atCenter)));
                if (!Number.isFinite(val)) {
                    throw new Error(`Derivative order ${n} is not finite at ${variable} = ${center}.`);
                }
                const c = val / factorial;
                coeffs.push(c);

                if (Math.abs(c) > 1e-14) {
                    const cStr = Number.isInteger(c) ? String(c) : String(Number(c.toPrecision(10)));
                    if (n === 0) {
                        terms.push(cStr);
                    } else {
                        const base = center === 0 ? variable : `(${variable} - ${center})`;
                        const pow = n === 1 ? base : `${base}^${n}`;
                        terms.push(`${cStr}*${pow}`);
                    }
                }
            }

            const rawPoly = terms.length > 0 ? terms.join(' + ') : '0';
            const cleanPoly = nerdamer(rawPoly).text();
            return {
                'Expression': makeExpression(cleanPoly),
                'Coefficients': coeffs,
            };
        } catch (err: any) {
            throw new Error(`Taylor series expansion failed: ${err?.message || err}`);
        }
    }
}
