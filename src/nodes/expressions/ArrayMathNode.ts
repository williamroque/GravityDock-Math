import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { ExpressionsCategory } from '../../category';

export class ArrayMathNode extends BaseNode {
    readonly typeId = 'math-array-op';
    readonly displayName = 'Array Math';
    readonly description = 'Applies element-wise arithmetic, power, modulo, min/max, atan2, hypot, or log operations to a number array.';
    readonly category = ExpressionsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: 'core:number-array' },
        { name: 'B', acceptsType: ['core:number-array', 'core:number'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Result', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { label: 'Add (A + B)', value: 'Add' },
                { label: 'Subtract (A - B)', value: 'Subtract' },
                { label: 'Multiply (A * B)', value: 'Multiply' },
                { label: 'Divide (A / B)', value: 'Divide' },
                { label: 'Power (A ^ B)', value: 'Power' },
                { label: 'Modulo (A % B)', value: 'Modulo' },
                { label: 'Min(A, B)', value: 'Min' },
                { label: 'Max(A, B)', value: 'Max' },
                { label: 'atan2(A, B)', value: 'atan2' },
                { label: 'hypot(A, B)', value: 'hypot' },
                { label: 'log(A, base B)', value: 'logBase' },
            ],
            defaultValue: 'Add',
            isPrimary: true,
        },
        {
            name: 'scalarFallback',
            label: 'Scalar B Fallback',
            type: 'number',
            defaultValue: 1,
        },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const a = inputs['A'];
        if (!Array.isArray(a)) {
            return { Result: [] };
        }

        const rawB = inputs['B'];
        const op = String(properties['operation'] || 'Add');
        const fallback = Number(properties['scalarFallback'] ?? 1);

        const isArrayB = Array.isArray(rawB);
        if (isArrayB && rawB.length !== a.length) {
            throw new Error(`Array length mismatch: A has ${a.length} elements, B has ${rawB.length}.`);
        }

        const scalarB = typeof rawB === 'number' ? rawB : fallback;
        const out = new Array<number>(a.length);

        for (let i = 0; i < a.length; i++) {
            const x = Number(a[i]);
            const y = isArrayB ? Number(rawB[i]) : scalarB;
            switch (op) {
                case 'Add': out[i] = x + y; break;
                case 'Subtract': out[i] = x - y; break;
                case 'Multiply': out[i] = x * y; break;
                case 'Divide': out[i] = y !== 0 ? x / y : NaN; break;
                case 'Power': out[i] = Math.pow(x, y); break;
                case 'Modulo': out[i] = y !== 0 ? x % y : NaN; break;
                case 'Min': out[i] = Math.min(x, y); break;
                case 'Max': out[i] = Math.max(x, y); break;
                case 'atan2': out[i] = Math.atan2(x, y); break;
                case 'hypot': out[i] = Math.hypot(x, y); break;
                case 'logBase': out[i] = Math.log(x) / Math.log(y); break;
                default:
                    throw new Error(`Unknown array operation: ${op}`);
            }
        }

        return { Result: out };
    }
}
