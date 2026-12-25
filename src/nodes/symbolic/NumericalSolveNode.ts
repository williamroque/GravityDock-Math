import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { CalculusCategory } from '../../category';
import { extractExpression, normalizeForMathjs, splitEquation } from '../../utils/expression';
import { brentRoot, goldenSectionExtrema } from '../../utils/numeric';

export class NumericalSolveNode extends BaseNode {
    readonly typeId = 'math-numerical-solve';
    readonly displayName = 'Numerical Solve';
    readonly description = 'Finds a root, minimum, or maximum of a function numerically on a bounded interval.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
        { name: 'Lower', acceptsType: 'core:number' },
        { name: 'Upper', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'X', outputType: 'core:number' },
        { name: 'Y', outputType: 'core:number' },
        { name: 'Converged', outputType: 'core:boolean' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'mode',
            label: 'Mode',
            type: 'select',
            options: [
                { label: 'Root (f(x) = 0)', value: 'Root' },
                { label: 'Minimize', value: 'Minimize' },
                { label: 'Maximize', value: 'Maximize' },
            ],
            defaultValue: 'Root',
            isPrimary: true,
        },
        { name: 'expression', label: 'Expression / Equation Fallback', type: 'expression', defaultValue: 'cos(x) - x' },
        { name: 'variable', label: 'Variable', type: 'string', defaultValue: 'x' },
        { name: 'lower', label: 'Lower Bound', type: 'number', defaultValue: -10 },
        { name: 'upper', label: 'Upper Bound', type: 'number', defaultValue: 10 },
        { name: 'tolerance', label: 'Tolerance', type: 'number', defaultValue: 1e-9, min: 1e-14 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const rawExpr = extractExpression(inputs['Expression'], properties['expression']);
        if (!rawExpr) {
            throw new Error('Expression is empty.');
        }

        const mode = String(properties['mode'] || 'Root');
        const variable = String(properties['variable'] ?? 'x').trim() || 'x';
        const lower = typeof inputs['Lower'] === 'number' ? inputs['Lower'] : Number(properties['lower'] ?? -10);
        const upper = typeof inputs['Upper'] === 'number' ? inputs['Upper'] : Number(properties['upper'] ?? 10);
        const tol = Math.max(1e-14, Number(properties['tolerance'] ?? 1e-9));

        const parts = splitEquation(rawExpr);
        const exprToCompile = parts.length === 2 ? `(${parts[0]}) - (${parts[1]})` : rawExpr;

        let compiled;
        try {
            compiled = math.compile(normalizeForMathjs(exprToCompile));
        } catch (err: any) {
            throw new Error(`Invalid expression "${rawExpr}": ${err?.message || err}`);
        }

        const fn = (x: number): number => {
            const v = compiled.evaluate({ [variable]: x });
            return typeof v === 'number' ? v : Number(v);
        };

        if (mode === 'Root') {
            const res = brentRoot(fn, lower, upper, tol);
            return { X: res.x, Y: res.y, Converged: res.converged };
        }

        const res = goldenSectionExtrema(fn, lower, upper, mode === 'Maximize', tol);
        return { X: res.x, Y: res.y, Converged: res.converged };
    }
}
