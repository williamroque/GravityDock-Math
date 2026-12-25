import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { ExpressionsCategory } from '../../category';

export class ArrayReduceNode extends BaseNode {
    readonly typeId = 'math-array-reduce';
    readonly displayName = 'Array Reduce';
    readonly description = 'Computes reductions, norms, cumulative ops, differences, gradients, integrals, clamping, or range remapping on an array.';
    readonly category = ExpressionsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Array', acceptsType: 'core:number-array' },
        { name: 'X', acceptsType: 'core:number-array' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Scalar', outputType: 'core:number' },
        { name: 'Array', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { label: 'Sum', value: 'Sum' },
                { label: 'Product', value: 'Product' },
                { label: 'Min', value: 'Min' },
                { label: 'Max', value: 'Max' },
                { label: 'L1 Norm', value: 'L1 Norm' },
                { label: 'L2 Norm', value: 'L2 Norm' },
                { label: 'Inf Norm', value: 'Inf Norm' },
                { label: 'Cumulative Sum', value: 'Cumulative Sum' },
                { label: 'Cumulative Product', value: 'Cumulative Product' },
                { label: 'Differences (diff)', value: 'Differences' },
                { label: 'Gradient', value: 'Gradient' },
                { label: 'Trapezoidal Integral', value: 'Trapz' },
                { label: 'Clamp', value: 'Clamp' },
                { label: 'Remap Range', value: 'Remap' },
            ],
            defaultValue: 'Sum',
            isPrimary: true,
        },
        { name: 'step', label: 'Step (Gradient / Uniform Trapz)', type: 'number', defaultValue: 1 },
        { name: 'low', label: 'In Low / Min', type: 'number', defaultValue: 0 },
        { name: 'high', label: 'In High / Max', type: 'number', defaultValue: 1 },
        { name: 'outLow', label: 'Out Low (Remap)', type: 'number', defaultValue: 0 },
        { name: 'outHigh', label: 'Out High (Remap)', type: 'number', defaultValue: 100 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const raw = inputs['Array'];
        if (!Array.isArray(raw)) {
            return { Scalar: 0, Array: [] };
        }

        const arr = raw.map(Number);
        const op = String(properties['operation'] || 'Sum');
        const step = Number(properties['step'] ?? 1) || 1;
        const low = Number(properties['low'] ?? 0);
        const high = Number(properties['high'] ?? 1);
        const outLow = Number(properties['outLow'] ?? 0);
        const outHigh = Number(properties['outHigh'] ?? 100);

        if (arr.length === 0) {
            return { Scalar: 0, Array: [] };
        }

        switch (op) {
            case 'Sum': {
                const s = arr.reduce((acc, v) => acc + v, 0);
                return { Scalar: s, Array: [s] };
            }
            case 'Product': {
                const p = arr.reduce((acc, v) => acc * v, 1);
                return { Scalar: p, Array: [p] };
            }
            case 'Min': {
                const m = Math.min(...arr);
                return { Scalar: m, Array: [m] };
            }
            case 'Max': {
                const m = Math.max(...arr);
                return { Scalar: m, Array: [m] };
            }
            case 'L1 Norm': {
                const n = arr.reduce((acc, v) => acc + Math.abs(v), 0);
                return { Scalar: n, Array: [n] };
            }
            case 'L2 Norm': {
                const n = Math.sqrt(arr.reduce((acc, v) => acc + v * v, 0));
                return { Scalar: n, Array: [n] };
            }
            case 'Inf Norm': {
                const n = Math.max(...arr.map((v) => Math.abs(v)));
                return { Scalar: n, Array: [n] };
            }
            case 'Cumulative Sum': {
                const out = new Array<number>(arr.length);
                let acc = 0;
                for (let i = 0; i < arr.length; i++) {
                    acc += arr[i];
                    out[i] = acc;
                }
                return { Scalar: acc, Array: out };
            }
            case 'Cumulative Product': {
                const out = new Array<number>(arr.length);
                let acc = 1;
                for (let i = 0; i < arr.length; i++) {
                    acc *= arr[i];
                    out[i] = acc;
                }
                return { Scalar: acc, Array: out };
            }
            case 'Differences': {
                if (arr.length < 2) return { Scalar: 0, Array: [] };
                const out = new Array<number>(arr.length - 1);
                for (let i = 0; i < arr.length - 1; i++) {
                    out[i] = arr[i + 1] - arr[i];
                }
                return { Scalar: out[out.length - 1], Array: out };
            }
            case 'Gradient': {
                if (arr.length < 2) return { Scalar: 0, Array: arr.map(() => 0) };
                const out = new Array<number>(arr.length);
                out[0] = (arr[1] - arr[0]) / step;
                for (let i = 1; i < arr.length - 1; i++) {
                    out[i] = (arr[i + 1] - arr[i - 1]) / (2 * step);
                }
                out[arr.length - 1] = (arr[arr.length - 1] - arr[arr.length - 2]) / step;
                return { Scalar: out[out.length - 1], Array: out };
            }
            case 'Trapz': {
                if (arr.length < 2) return { Scalar: 0, Array: [0] };
                const xs = inputs['X'];
                let area = 0;
                const cum = new Array<number>(arr.length);
                cum[0] = 0;
                if (Array.isArray(xs)) {
                    if (xs.length !== arr.length) {
                        throw new Error(`Trapz X length (${xs.length}) must match Array length (${arr.length}).`);
                    }
                    for (let i = 0; i < arr.length - 1; i++) {
                        const dx = Number(xs[i + 1]) - Number(xs[i]);
                        area += 0.5 * (arr[i] + arr[i + 1]) * dx;
                        cum[i + 1] = area;
                    }
                } else {
                    for (let i = 0; i < arr.length - 1; i++) {
                        area += 0.5 * (arr[i] + arr[i + 1]) * step;
                        cum[i + 1] = area;
                    }
                }
                return { Scalar: area, Array: cum };
            }
            case 'Clamp': {
                const lo = Math.min(low, high);
                const hi = Math.max(low, high);
                const out = arr.map((v) => Math.min(hi, Math.max(lo, v)));
                return { Scalar: out[0], Array: out };
            }
            case 'Remap': {
                const span = high - low;
                if (span === 0) {
                    throw new Error('Remap input range (In High - In Low) cannot be zero.');
                }
                const out = arr.map((v) => outLow + ((v - low) / span) * (outHigh - outLow));
                return { Scalar: out[0], Array: out };
            }
            default:
                throw new Error(`Unknown array reduce operation: ${op}`);
        }
    }
}
