import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { CalculusCategory } from '../../category';
import { tableFromColumns } from '../../utils/dataframe';
import { extractExpression, normalizeForMathjs } from '../../utils/expression';
import { rk4Solve } from '../../utils/numeric';

export class OdeSolverNode extends BaseNode {
    readonly typeId = 'math-ode-solve';
    readonly displayName = 'ODE Solver (RK4)';
    readonly description = 'Solves a first-order ODE dy/dx = f(x, y) numerically using fourth-order Runge-Kutta (RK4).';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
        { name: 'X0', acceptsType: 'core:number' },
        { name: 'Y0', acceptsType: 'core:number' },
        { name: 'XEnd', acceptsType: 'core:number' },
        { name: 'Steps', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Dataframe', outputType: 'core:dataframe' },
        { name: 'X', outputType: 'core:number-array' },
        { name: 'Y', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'dy/dx = f(x, y)', type: 'expression', defaultValue: '-y' },
        { name: 'xVar', label: 'X Variable', type: 'string', defaultValue: 'x' },
        { name: 'yVar', label: 'Y Variable', type: 'string', defaultValue: 'y' },
        { name: 'x0', label: 'Initial X₀', type: 'number', defaultValue: 0 },
        { name: 'y0', label: 'Initial Y₀', type: 'number', defaultValue: 1 },
        { name: 'xEnd', label: 'End X', type: 'number', defaultValue: 5 },
        { name: 'steps', label: 'Steps', type: 'number', defaultValue: 100, min: 1, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        if (!exprStr) throw new Error('ODE expression dy/dx is empty.');

        const xVar = String(properties['xVar'] ?? 'x').trim() || 'x';
        const yVar = String(properties['yVar'] ?? 'y').trim() || 'y';
        const x0 = typeof inputs['X0'] === 'number' ? inputs['X0'] : Number(properties['x0'] ?? 0);
        const y0 = typeof inputs['Y0'] === 'number' ? inputs['Y0'] : Number(properties['y0'] ?? 1);
        const xEnd = typeof inputs['XEnd'] === 'number' ? inputs['XEnd'] : Number(properties['xEnd'] ?? 5);
        const steps = Math.max(1, Math.min(50000, Math.floor(typeof inputs['Steps'] === 'number' ? inputs['Steps'] : Number(properties['steps'] ?? 100))));

        let compiled;
        try {
            compiled = math.compile(normalizeForMathjs(exprStr));
        } catch (err: any) {
            throw new Error(`Invalid ODE expression "${exprStr}": ${err?.message || err}`);
        }

        const { x, y } = rk4Solve(
            (xv, yv) => Number(compiled.evaluate({ [xVar]: xv, [yVar]: yv })),
            x0,
            y0,
            xEnd,
            steps
        );

        return {
            'Dataframe': tableFromColumns({ [xVar]: x, [yVar]: y }, [xVar, yVar]),
            'X': x,
            'Y': y,
        };
    }
}
