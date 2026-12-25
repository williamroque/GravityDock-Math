import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { computeCholesky, toMatrix2D, unwrapMathResult, type Matrix2D } from '../../utils/matrix';

export class MatrixDecomposeNode extends BaseNode {
    readonly typeId = 'math-matrix-decompose';
    readonly displayName = 'Matrix Decompose';
    readonly description = 'Computes LU, QR, or Cholesky decompositions of a matrix.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: ['math:matrix', 'core:number-array'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'First', outputType: 'math:matrix' },
        { name: 'Second', outputType: 'math:matrix' },
        { name: 'Permutation', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'method',
            label: 'Method',
            type: 'select',
            options: [
                { label: 'LU (L, U, P)', value: 'LU' },
                { label: 'QR (Q, R)', value: 'QR' },
                { label: 'Cholesky (L, Lᵀ)', value: 'Cholesky' },
            ],
            defaultValue: 'LU',
            isPrimary: true,
        },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        if (!inputs['A']) {
            return { First: null, Second: null, Permutation: [] };
        }

        const A = toMatrix2D(inputs['A'], 'A');
        const method = String(properties['method'] || 'LU');

        switch (method) {
            case 'LU': {
                const res = math.lup(A);
                return {
                    First: unwrapMathResult(res.L) as Matrix2D,
                    Second: unwrapMathResult(res.U) as Matrix2D,
                    Permutation: Array.isArray(res.p) ? res.p : [],
                };
            }
            case 'QR': {
                const res = math.qr(A);
                return {
                    First: unwrapMathResult(res.Q) as Matrix2D,
                    Second: unwrapMathResult(res.R) as Matrix2D,
                    Permutation: [],
                };
            }
            case 'Cholesky': {
                const L = computeCholesky(A);
                const Lt = unwrapMathResult(math.transpose(L)) as Matrix2D;
                return {
                    First: L,
                    Second: Lt,
                    Permutation: [],
                };
            }
            default:
                throw new Error(`Unknown decomposition method: ${method}`);
        }
    }
}
