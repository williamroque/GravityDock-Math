import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { toMatrix2D, toNumericArray, unwrapMathResult, type Matrix2D } from '../../utils/matrix';

export class MatrixSolveNode extends BaseNode {
    readonly typeId = 'math-matrix-solve';
    readonly displayName = 'Solve Linear System';
    readonly description = 'Solves a linear system Ax = b for x using LU decomposition.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: ['math:matrix', 'core:number-array'] },
        { name: 'b', acceptsType: ['math:matrix', 'core:number-array'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'X', outputType: 'math:matrix' },
        { name: 'Array', outputType: 'core:number-array' },
    ];

    readonly properties = [];

    async evaluate(inputs: Record<string, any>): Promise<Record<string, any>> {
        if (!inputs['A'] || !inputs['b']) {
            return { X: null, Array: [] };
        }

        const A = toMatrix2D(inputs['A'], 'A');
        const bRaw = inputs['b'];
        const b = Array.isArray(bRaw) && typeof bRaw[0] === 'number'
            ? toNumericArray(bRaw, 'b')
            : toMatrix2D(bRaw, 'b');

        const solved = unwrapMathResult(math.lusolve(A, b));
        const mat: Matrix2D = Array.isArray(solved[0]) ? solved : (solved as number[]).map((v) => [v]);
        return {
            X: mat,
            Array: mat.flat(),
        };
    }
}
