import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { tableFromColumns } from '../../utils/dataframe';
import { toMatrix2D, unwrapMathResult, type Matrix2D } from '../../utils/matrix';

export class MatrixManipulateNode extends BaseNode {
    readonly typeId = 'math-matrix-manipulate';
    readonly displayName = 'Matrix Manipulate';
    readonly description = 'Extracts rows, columns, or slices, reshapes, stacks, flattens, or converts matrices to dataframes.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: ['math:matrix', 'core:number-array'] },
        { name: 'B', acceptsType: ['math:matrix', 'core:number-array'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Matrix', outputType: 'math:matrix' },
        { name: 'Array', outputType: 'core:number-array' },
        { name: 'Dataframe', outputType: 'core:dataframe' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { label: 'Get Row', value: 'Get Row' },
                { label: 'Get Col', value: 'Get Col' },
                { label: 'Slice Submatrix', value: 'Slice' },
                { label: 'Reshape', value: 'Reshape' },
                { label: 'Horizontal Stack', value: 'HStack' },
                { label: 'Vertical Stack', value: 'VStack' },
                { label: 'Flatten', value: 'Flatten' },
                { label: 'To Dataframe', value: 'To Dataframe' },
            ],
            defaultValue: 'Slice',
            isPrimary: true,
        },
        { name: 'rowStart', label: 'Row Index / Start (0-based)', type: 'number', defaultValue: 0, min: 0, step: 1 },
        { name: 'rowEnd', label: 'Row End (exclusive, -1 = end)', type: 'number', defaultValue: -1, step: 1 },
        { name: 'colStart', label: 'Col Index / Start (0-based)', type: 'number', defaultValue: 0, min: 0, step: 1 },
        { name: 'colEnd', label: 'Col End (exclusive, -1 = end)', type: 'number', defaultValue: -1, step: 1 },
        { name: 'rows', label: 'Reshape Rows', type: 'number', defaultValue: 1, min: 1, step: 1 },
        { name: 'cols', label: 'Reshape Cols', type: 'number', defaultValue: 1, min: 1, step: 1 },
    ];

    private toTable(mat: Matrix2D): any {
        const cols: Record<string, number[]> = {};
        const colNames: string[] = [];
        const numCols = mat[0]?.length || 0;
        for (let c = 0; c < numCols; c++) {
            const name = `c${c + 1}`;
            colNames.push(name);
            cols[name] = mat.map((r) => r[c]);
        }
        return tableFromColumns(cols, colNames);
    }

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        if (!inputs['A']) {
            return { Matrix: null, Array: [], Dataframe: null };
        }

        const A = toMatrix2D(inputs['A'], 'A');
        const op = String(properties['operation'] || 'Slice');
        const rStart = Math.max(0, Math.floor(Number(properties['rowStart'] ?? 0)));
        const rEndRaw = Math.floor(Number(properties['rowEnd'] ?? -1));
        const cStart = Math.max(0, Math.floor(Number(properties['colStart'] ?? 0)));
        const cEndRaw = Math.floor(Number(properties['colEnd'] ?? -1));

        let outMat: Matrix2D;
        switch (op) {
            case 'Get Row': {
                if (rStart >= A.length) throw new Error(`Row index ${rStart} out of bounds (0..${A.length - 1}).`);
                outMat = [A[rStart]];
                break;
            }
            case 'Get Col': {
                if (cStart >= A[0].length) throw new Error(`Col index ${cStart} out of bounds (0..${A[0].length - 1}).`);
                outMat = A.map((r) => [r[cStart]]);
                break;
            }
            case 'Slice': {
                const rEnd = rEndRaw < 0 ? A.length : Math.min(A.length, rEndRaw);
                const cEnd = cEndRaw < 0 ? A[0].length : Math.min(A[0].length, cEndRaw);
                if (rStart >= rEnd || cStart >= cEnd) {
                    throw new Error(`Invalid slice bounds rows [${rStart}, ${rEnd}) cols [${cStart}, ${cEnd}).`);
                }
                outMat = A.slice(rStart, rEnd).map((r) => r.slice(cStart, cEnd));
                break;
            }
            case 'Reshape': {
                const rows = Math.max(1, Math.floor(Number(properties['rows'] ?? 1)));
                const cols = Math.max(1, Math.floor(Number(properties['cols'] ?? 1)));
                const flat = A.flat();
                if (flat.length !== rows * cols) {
                    throw new Error(`Cannot reshape ${flat.length} elements into ${rows}x${cols}.`);
                }
                outMat = unwrapMathResult(math.reshape(flat, [rows, cols])) as Matrix2D;
                break;
            }
            case 'HStack': {
                if (!inputs['B']) throw new Error('HStack requires matrix B.');
                const B = toMatrix2D(inputs['B'], 'B');
                if (A.length !== B.length) {
                    throw new Error(`HStack requires equal row counts (A has ${A.length}, B has ${B.length}).`);
                }
                outMat = A.map((r, i) => [...r, ...B[i]]);
                break;
            }
            case 'VStack': {
                if (!inputs['B']) throw new Error('VStack requires matrix B.');
                const B = toMatrix2D(inputs['B'], 'B');
                if (A[0].length !== B[0].length) {
                    throw new Error(`VStack requires equal column counts (A has ${A[0].length}, B has ${B[0].length}).`);
                }
                outMat = [...A, ...B];
                break;
            }
            case 'Flatten':
                outMat = [A.flat()];
                break;
            case 'To Dataframe':
                outMat = A;
                break;
            default:
                throw new Error(`Unknown matrix manipulate operation: ${op}`);
        }

        return {
            Matrix: outMat,
            Array: outMat.flat(),
            Dataframe: this.toTable(outMat),
        };
    }
}
