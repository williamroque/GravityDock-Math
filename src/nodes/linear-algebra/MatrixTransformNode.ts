import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { computeRref, toMatrix2D, unwrapMathResult, type Matrix2D } from '../../utils/matrix';

export class MatrixTransformNode extends BaseNode {
    readonly typeId = 'math-matrix-transform';
    readonly displayName = 'Matrix Transform';
    readonly description = 'Computes transpose, inverse, pseudoinverse, matrix power, RREF, negation, abs, or row/column normalization.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: ['math:matrix', 'core:number-array'] },
        { name: 'Power', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Matrix', outputType: 'math:matrix' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Transform',
            type: 'select',
            options: [
                { label: 'Transpose', value: 'Transpose' },
                { label: 'Inverse', value: 'Inverse' },
                { label: 'Pseudoinverse (pinv)', value: 'Pseudoinverse' },
                { label: 'Matrix Power (A^k)', value: 'Matrix Power' },
                { label: 'RREF', value: 'RREF' },
                { label: 'Negate (-A)', value: 'Negate' },
                { label: 'Absolute (|A|)', value: 'Absolute' },
                { label: 'Normalize Rows', value: 'Normalize Rows' },
                { label: 'Normalize Cols', value: 'Normalize Cols' },
            ],
            defaultValue: 'Transpose',
            isPrimary: true,
        },
        { name: 'power', label: 'Power (k)', type: 'number', defaultValue: 2, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        if (inputs['A'] === undefined || inputs['A'] === null) {
            return { Matrix: null };
        }

        const mat = toMatrix2D(inputs['A'], 'A');
        const op = String(properties['operation'] || 'Transpose');
        const power = Math.floor(typeof inputs['Power'] === 'number' ? inputs['Power'] : Number(properties['power'] ?? 2));

        let res: Matrix2D;
        switch (op) {
            case 'Transpose':
                res = unwrapMathResult(math.transpose(mat)) as Matrix2D;
                break;
            case 'Inverse':
                res = unwrapMathResult(math.inv(mat)) as Matrix2D;
                break;
            case 'Pseudoinverse':
                res = unwrapMathResult(math.pinv(mat)) as Matrix2D;
                break;
            case 'Matrix Power':
                res = unwrapMathResult(math.pow(mat, power)) as Matrix2D;
                break;
            case 'RREF':
                res = computeRref(mat).rref;
                break;
            case 'Negate':
                res = mat.map((row) => row.map((v) => -v));
                break;
            case 'Absolute':
                res = mat.map((row) => row.map((v) => Math.abs(v)));
                break;
            case 'Normalize Rows':
                res = mat.map((row) => {
                    const norm = Math.sqrt(row.reduce((s, v) => s + v * v, 0));
                    return norm > 0 ? row.map((v) => v / norm) : row.map(() => 0);
                });
                break;
            case 'Normalize Cols': {
                const rows = mat.length;
                const cols = mat[0].length;
                const colNorms = new Array<number>(cols).fill(0);
                for (let j = 0; j < cols; j++) {
                    let sumSq = 0;
                    for (let i = 0; i < rows; i++) sumSq += mat[i][j] * mat[i][j];
                    colNorms[j] = Math.sqrt(sumSq);
                }
                res = mat.map((row) =>
                    row.map((v, j) => (colNorms[j] > 0 ? v / colNorms[j] : 0))
                );
                break;
            }
            default:
                throw new Error(`Unknown matrix transform: ${op}`);
        }

        return { Matrix: res };
    }
}
