import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { NumberSystemsCategory } from '../../category';

export class ComplexNode extends BaseNode {
    readonly typeId = 'math-complex';
    readonly displayName = 'Complex Number';
    readonly description = 'Constructs and operates on complex numbers in Cartesian or polar form, outputting components and string.';
    readonly category = NumberSystemsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Re / A', acceptsType: 'core:number' },
        { name: 'Im / B', acceptsType: 'core:number' },
        { name: 'Re2', acceptsType: 'core:number' },
        { name: 'Im2', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Real', outputType: 'core:number' },
        { name: 'Imag', outputType: 'core:number' },
        { name: 'Magnitude', outputType: 'core:number' },
        { name: 'Phase', outputType: 'core:number' },
        { name: 'String', outputType: 'core:string' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { label: 'Cartesian (a + bi)', value: 'Cartesian' },
                { label: 'Polar (r ∠ θ)', value: 'Polar' },
                { label: 'Conjugate', value: 'Conjugate' },
                { label: 'Add', value: 'Add' },
                { label: 'Subtract', value: 'Subtract' },
                { label: 'Multiply', value: 'Multiply' },
                { label: 'Divide', value: 'Divide' },
                { label: 'Power (z₁ ^ z₂)', value: 'Power' },
            ],
            defaultValue: 'Cartesian',
            isPrimary: true,
        },
        { name: 're1', label: 'Re₁ / r', type: 'number', defaultValue: 1 },
        { name: 'im1', label: 'Im₁ / θ (rad)', type: 'number', defaultValue: 1 },
        { name: 're2', label: 'Re₂', type: 'number', defaultValue: 0 },
        { name: 'im2', label: 'Im₂', type: 'number', defaultValue: 0 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const op = String(properties['operation'] || 'Cartesian');
        const re1 = typeof inputs['Re / A'] === 'number' ? inputs['Re / A'] : Number(properties['re1'] ?? 1);
        const im1 = typeof inputs['Im / B'] === 'number' ? inputs['Im / B'] : Number(properties['im1'] ?? 1);
        const re2 = typeof inputs['Re2'] === 'number' ? inputs['Re2'] : Number(properties['re2'] ?? 0);
        const im2 = typeof inputs['Im2'] === 'number' ? inputs['Im2'] : Number(properties['im2'] ?? 0);

        const z1 = op === 'Polar' ? math.complex({ r: re1, phi: im1 }) : math.complex(re1, im1);
        const z2 = math.complex(re2, im2);

        let res: math.Complex;
        switch (op) {
            case 'Cartesian':
            case 'Polar':
                res = z1;
                break;
            case 'Conjugate':
                res = math.conj(z1) as math.Complex;
                break;
            case 'Add':
                res = math.add(z1, z2) as math.Complex;
                break;
            case 'Subtract':
                res = math.subtract(z1, z2) as math.Complex;
                break;
            case 'Multiply':
                res = math.multiply(z1, z2) as math.Complex;
                break;
            case 'Divide':
                res = math.divide(z1, z2) as math.Complex;
                break;
            case 'Power':
                res = math.pow(z1, z2) as math.Complex;
                break;
            default:
                throw new Error(`Unknown complex operation: ${op}`);
        }

        const polar = res.toPolar();
        return {
            Real: res.re,
            Imag: res.im,
            Magnitude: polar.r,
            Phase: polar.phi,
            String: res.toString(),
        };
    }
}
