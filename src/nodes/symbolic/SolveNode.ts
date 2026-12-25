import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import nerdamer from 'nerdamer-prime';
import 'nerdamer-prime/Algebra';
import 'nerdamer-prime/Calculus';
import 'nerdamer-prime/Solve';
import { CalculusCategory } from '../../category';
import { extractExpression, makeExpression, normalizeForMathjs } from '../../utils/expression';

export class SolveNode extends BaseNode {
    readonly typeId = 'math-solve';
    readonly displayName = 'Solve';
    readonly description = 'Solves one or more symbolic equations for the requested variables, returning symbolic and numeric roots.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Equation', acceptsType: 'core:expression' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Roots', outputType: 'core:string-array' },
        { name: 'Numeric Roots', outputType: 'core:number-array' },
        { name: 'Expression', outputType: 'core:expression' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'equation', label: 'Equation(s) Fallback', type: 'text', defaultValue: 'x^2 - 4 = 0' },
        { name: 'variables', label: 'Solve For', type: 'string', defaultValue: 'x' },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Equation'], properties['equation']);
        if (!exprStr) {
            return { 'Roots': [], 'Numeric Roots': [], 'Expression': makeExpression('') };
        }

        const vars = String(properties['variables'] ?? 'x')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);

        const equations = exprStr
            .split(/[\n;]+/)
            .map((e) => e.trim())
            .filter(Boolean);

        try {
            if (equations.length > 1 || vars.length > 1) {
                const sol = (nerdamer as any).solveEquations(equations, vars.length > 0 ? vars : undefined);
                const pairs: string[] = Array.isArray(sol)
                    ? sol.map((pair: any) => `${pair[0]} = ${pair[1]}`)
                    : [String(sol)];
                const numeric: number[] = Array.isArray(sol)
                    ? sol
                          .map((pair: any) => {
                              try {
                                  const v = math.evaluate(normalizeForMathjs(String(pair[1])));
                                  return typeof v === 'number' && Number.isFinite(v) ? v : NaN;
                              } catch {
                                  return NaN;
                              }
                          })
                          .filter((n: number) => Number.isFinite(n))
                    : [];
                return {
                    'Roots': pairs,
                    'Numeric Roots': numeric,
                    'Expression': makeExpression(pairs[0] || ''),
                };
            }

            const variable = vars[0] || 'x';
            const solution = (nerdamer as any).solve(equations[0], variable);
            const rootsArray: string[] = solution.elements
                ? solution.elements.map((el: any) => el.text())
                : [];
            const numericRoots: number[] = [];
            for (const r of rootsArray) {
                try {
                    const val = math.evaluate(normalizeForMathjs(r));
                    if (typeof val === 'number' && Number.isFinite(val)) {
                        numericRoots.push(val);
                    }
                } catch {
                    // Non-numeric or complex root
                }
            }

            return {
                'Roots': rootsArray,
                'Numeric Roots': numericRoots,
                'Expression': makeExpression(rootsArray[0] || ''),
            };
        } catch (err: any) {
            throw new Error(`Failed to solve "${exprStr}": ${err?.message || err}`);
        }
    }
}
