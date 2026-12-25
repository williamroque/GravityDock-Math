import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { SequencesCategory } from '../../category';
import { tableFromColumns } from '../../utils/dataframe';
import { toNumericArray } from '../../utils/matrix';
import { buildCubicSpline } from '../../utils/numeric';

export class InterpolateNode extends BaseNode {
    readonly typeId = 'math-interpolate';
    readonly displayName = 'Interpolate';
    readonly description = 'Interpolates Y values at query X points using linear or cubic spline interpolation.';
    readonly category = SequencesCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'X', acceptsType: 'core:number-array' },
        { name: 'Y', acceptsType: 'core:number-array' },
        { name: 'Query X', acceptsType: ['core:number', 'core:number-array'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Result', outputType: 'core:number', inferFromInput: 'Query X' },
        { name: 'Dataframe', outputType: 'core:dataframe' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'method',
            label: 'Method',
            type: 'select',
            options: [
                { label: 'Linear', value: 'Linear' },
                { label: 'Cubic Spline', value: 'Cubic Spline' },
            ],
            defaultValue: 'Linear',
            isPrimary: true,
        },
        { name: 'extrapolate', label: 'Allow Extrapolation', type: 'boolean', defaultValue: false },
        { name: 'queryX', label: 'Query X Fallback', type: 'number', defaultValue: 0 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        if (!inputs['X'] || !inputs['Y']) {
            return { Result: [], Dataframe: null };
        }

        const rawX = toNumericArray(inputs['X'], 'X');
        const rawY = toNumericArray(inputs['Y'], 'Y');
        if (rawX.length !== rawY.length) {
            throw new Error(`X length (${rawX.length}) must match Y length (${rawY.length}).`);
        }
        if (rawX.length < 2) {
            throw new Error('Interpolation requires at least 2 (X, Y) data points.');
        }

        const pairs = rawX.map((x, i) => ({ x, y: rawY[i] })).sort((a, b) => a.x - b.x);
        const xs = pairs.map((p) => p.x);
        const ys = pairs.map((p) => p.y);
        for (let i = 1; i < xs.length; i++) {
            if (xs[i] === xs[i - 1]) {
                throw new Error(`Duplicate X value (${xs[i]}) found in interpolation data.`);
            }
        }

        const method = String(properties['method'] || 'Linear');
        const extrapolate = Boolean(properties['extrapolate']);
        const minX = xs[0];
        const maxX = xs[xs.length - 1];

        const splineEval = method === 'Cubic Spline' ? buildCubicSpline(xs, ys) : null;

        const evalPoint = (xq: number): number => {
            if (!extrapolate && (xq < minX || xq > maxX)) {
                return NaN;
            }
            if (splineEval) return splineEval(xq);

            if (xq <= xs[0]) {
                const slope = (ys[1] - ys[0]) / (xs[1] - xs[0]);
                return ys[0] + slope * (xq - xs[0]);
            }
            if (xq >= xs[xs.length - 1]) {
                const n = xs.length;
                const slope = (ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]);
                return ys[n - 1] + slope * (xq - xs[n - 1]);
            }
            let lo = 0;
            let hi = xs.length - 2;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                if (xq >= xs[mid] && xq <= xs[mid + 1]) {
                    const t = (xq - xs[mid]) / (xs[mid + 1] - xs[mid]);
                    return ys[mid] + t * (ys[mid + 1] - ys[mid]);
                }
                if (xq < xs[mid]) hi = mid - 1;
                else lo = mid + 1;
            }
            return NaN;
        };

        const qInput = inputs['Query X'];
        if (Array.isArray(qInput)) {
            const qArr = toNumericArray(qInput, 'Query X');
            const yOut = qArr.map(evalPoint);
            return {
                Result: yOut,
                Dataframe: tableFromColumns({ x: qArr, y: yOut }, ['x', 'y']),
            };
        }

        const xq = typeof qInput === 'number' ? qInput : Number(properties['queryX'] ?? xs[0]);
        const yVal = evalPoint(xq);
        return {
            Result: yVal,
            Dataframe: tableFromColumns({ x: [xq], y: [yVal] }, ['x', 'y']),
        };
    }
}
