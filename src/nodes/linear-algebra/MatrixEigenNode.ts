import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { toMatrix2D, unwrapMathResult, type Matrix2D } from '../../utils/matrix';

export class MatrixEigenNode extends BaseNode {
    readonly typeId = 'math-matrix-eigen';
    readonly displayName = 'Eigenvalues';
    readonly description = 'Computes real and imaginary eigenvalues and eigenvectors of a square matrix.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: ['math:matrix', 'core:number-array'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Eigenvalues', outputType: 'core:number-array' },
        { name: 'Eigenvectors', outputType: 'math:matrix' },
        { name: 'Imaginary', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'precision', label: 'Precision (1e-N)', type: 'number', defaultValue: 12, min: 3, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        if (!inputs['A']) {
            return { Eigenvalues: [], Eigenvectors: null, Imaginary: [] };
        }

        const A = toMatrix2D(inputs['A'], 'A');
        if (A.length !== A[0].length) {
            throw new Error(`Eigendecomposition requires a square matrix (got ${A.length}x${A[0].length}).`);
        }

        const prec = Math.pow(10, -Math.max(3, Math.floor(Number(properties['precision'] ?? 12))));
        const res = math.eigs(A, prec);
        const rawVals = unwrapMathResult(res.values) as any[];

        const realVals: number[] = [];
        const imagVals: number[] = [];
        for (const v of rawVals) {
            if (typeof v === 'number') {
                realVals.push(v);
                imagVals.push(0);
            } else if (v && typeof v === 'object' && 're' in v) {
                realVals.push(Number(v.re));
                imagVals.push(Number(v.im || 0));
            } else {
                realVals.push(Number(v));
                imagVals.push(0);
            }
        }

        const vecs: Matrix2D = Array.isArray(res.eigenvectors)
            ? res.eigenvectors.map((ev: any) => {
                  const arr = unwrapMathResult(ev.vector) as any[];
                  return arr.map((c) => (typeof c === 'number' ? c : Number(c?.re ?? c)));
              })
            : [];

        return {
            Eigenvalues: realVals,
            Eigenvectors: vecs.length > 0 ? unwrapMathResult(math.transpose(vecs)) : null,
            Imaginary: imagVals,
        };
    }
}
