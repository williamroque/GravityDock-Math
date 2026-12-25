import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { computeConditionNumber, computeMatrixRank, toMatrix2D } from '../../utils/matrix';

export class MatrixPropertyNode extends BaseNode {
    readonly typeId = 'math-matrix-property';
    readonly displayName = 'Matrix Property';
    readonly description = 'Computes determinant, trace, rank, norms, condition number, dimensions, or symmetry of a matrix.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: ['math:matrix', 'core:number-array'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Value', outputType: 'core:number' },
        { name: 'Boolean', outputType: 'core:boolean' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'property',
            label: 'Property',
            type: 'select',
            options: [
                { label: 'Determinant', value: 'Determinant' },
                { label: 'Trace', value: 'Trace' },
                { label: 'Rank', value: 'Rank' },
                { label: 'Frobenius Norm', value: 'Frobenius Norm' },
                { label: '1-Norm', value: '1-Norm' },
                { label: '2-Norm', value: '2-Norm' },
                { label: 'Inf-Norm', value: 'Inf-Norm' },
                { label: 'Condition Number', value: 'Condition Number' },
                { label: 'Rows', value: 'Rows' },
                { label: 'Cols', value: 'Cols' },
                { label: 'Is Symmetric', value: 'Is Symmetric' },
            ],
            defaultValue: 'Determinant',
            isPrimary: true,
        },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        if (inputs['A'] === undefined || inputs['A'] === null) {
            return { Value: NaN, Boolean: false };
        }

        const mat = toMatrix2D(inputs['A'], 'A');
        const prop = String(properties['property'] || 'Determinant');

        switch (prop) {
            case 'Determinant': {
                const d = Number(math.det(mat));
                return { Value: d, Boolean: Math.abs(d) > 1e-12 };
            }
            case 'Trace': {
                const t = Number(math.trace(mat));
                return { Value: t, Boolean: t !== 0 };
            }
            case 'Rank': {
                const r = computeMatrixRank(mat);
                return { Value: r, Boolean: r === Math.min(mat.length, mat[0].length) };
            }
            case 'Frobenius Norm': {
                const n = Number(math.norm(mat, 'fro'));
                return { Value: n, Boolean: n > 0 };
            }
            case '1-Norm': {
                const n = Number(math.norm(mat, 1));
                return { Value: n, Boolean: n > 0 };
            }
            case '2-Norm': {
                const n = Number(math.norm(mat, 2));
                return { Value: n, Boolean: n > 0 };
            }
            case 'Inf-Norm': {
                const n = Number(math.norm(mat, Infinity));
                return { Value: n, Boolean: n > 0 };
            }
            case 'Condition Number': {
                const c = computeConditionNumber(mat);
                return { Value: c, Boolean: Number.isFinite(c) };
            }
            case 'Rows':
                return { Value: mat.length, Boolean: mat.length > 0 };
            case 'Cols':
                return { Value: mat[0].length, Boolean: mat[0].length > 0 };
            case 'Is Symmetric': {
                const rows = mat.length;
                const cols = mat[0].length;
                let sym = rows === cols;
                if (sym) {
                    for (let i = 0; i < rows && sym; i++) {
                        for (let j = i + 1; j < cols; j++) {
                            if (Math.abs(mat[i][j] - mat[j][i]) > 1e-10) {
                                sym = false;
                                break;
                            }
                        }
                    }
                }
                return { Value: sym ? 1 : 0, Boolean: sym };
            }
            default:
                throw new Error(`Unknown matrix property: ${prop}`);
        }
    }
}
