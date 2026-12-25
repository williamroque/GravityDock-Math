import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { toMatrix2D, toNumericArray, unwrapMathResult } from '../../utils/matrix';

export class MatrixOperationNode extends BaseNode {
    readonly typeId = 'math-matrix-operation';
    readonly displayName = 'Matrix Operation';
    readonly description = 'Performs matrix addition, subtraction, multiplication, Kronecker, element-wise, dot, or cross products.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: ['math:matrix', 'core:number-array', 'core:number'] },
        { name: 'B', acceptsType: ['math:matrix', 'core:number-array', 'core:number'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Matrix', outputType: 'math:matrix' },
        { name: 'Scalar', outputType: 'core:number' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { label: 'Add (A + B)', value: 'Add' },
                { label: 'Subtract (A - B)', value: 'Subtract' },
                { label: 'Multiply (A × B)', value: 'Multiply' },
                { label: 'Elementwise Multiply', value: 'Elem Multiply' },
                { label: 'Elementwise Divide', value: 'Elem Divide' },
                { label: 'Kronecker Product', value: 'Kronecker' },
                { label: 'Dot Product', value: 'Dot Product' },
                { label: 'Cross Product', value: 'Cross Product' },
            ],
            defaultValue: 'Multiply',
            isPrimary: true,
        },
        { name: 'scalarB', label: 'Scalar B Fallback', type: 'number', defaultValue: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const rawA = inputs['A'];
        const rawB = inputs['B'] !== undefined ? inputs['B'] : Number(properties['scalarB'] ?? 1);
        const op = String(properties['operation'] || 'Multiply');

        if (rawA === undefined || rawA === null) {
            return { Matrix: null, Scalar: NaN };
        }

        if (op === 'Dot Product') {
            const vecA = toNumericArray(rawA, 'A');
            const vecB = toNumericArray(rawB, 'B');
            if (vecA.length !== vecB.length) {
                throw new Error(`Dot product requires equal lengths (got ${vecA.length} and ${vecB.length}).`);
            }
            const dot = Number(math.dot(vecA, vecB));
            return { Matrix: [[dot]], Scalar: dot };
        }

        if (op === 'Cross Product') {
            const vecA = toNumericArray(rawA, 'A');
            const vecB = toNumericArray(rawB, 'B');
            if (vecA.length !== 3 || vecB.length !== 3) {
                throw new Error(`Cross product requires 3D vectors (got lengths ${vecA.length} and ${vecB.length}).`);
            }
            const cross = unwrapMathResult(math.cross(vecA, vecB)) as number[];
            return { Matrix: [cross], Scalar: NaN };
        }

        const aVal = typeof rawA === 'number' ? rawA : toMatrix2D(rawA, 'A');
        const bVal = typeof rawB === 'number' ? rawB : toMatrix2D(rawB, 'B');

        let res: any;
        switch (op) {
            case 'Add':
                res = math.add(aVal as any, bVal as any);
                break;
            case 'Subtract':
                res = math.subtract(aVal as any, bVal as any);
                break;
            case 'Multiply':
                res = math.multiply(aVal as any, bVal as any);
                break;
            case 'Elem Multiply':
                res = math.dotMultiply(aVal as any, bVal as any);
                break;
            case 'Elem Divide':
                res = math.dotDivide(aVal as any, bVal as any);
                break;
            case 'Kronecker':
                if (typeof aVal === 'number' || typeof bVal === 'number') {
                    throw new Error('Kronecker product requires two matrices.');
                }
                res = math.kron(aVal, bVal);
                break;
            default:
                throw new Error(`Unknown matrix operation: ${op}`);
        }

        const unwrapped = unwrapMathResult(res);
        if (typeof unwrapped === 'number') {
            return { Matrix: [[unwrapped]], Scalar: unwrapped };
        }
        return { Matrix: unwrapped, Scalar: NaN };
    }
}
