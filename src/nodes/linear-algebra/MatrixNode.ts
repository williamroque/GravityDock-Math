import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { isArqueroTable } from '../../utils/dataframe';
import { dataframeToMatrix, parseMatrixText, toMatrix2D, toNumericArray, unwrapMathResult, type Matrix2D } from '../../utils/matrix';

export class MatrixNode extends BaseNode {
    readonly typeId = 'math-matrix';
    readonly displayName = 'Matrix';
    readonly description = 'Constructs a 2D numeric matrix from text, arrays, dataframes, or matrices with optional reshaping.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Data', acceptsType: ['core:number-array', 'core:dataframe', 'math:matrix'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Matrix', outputType: 'math:matrix' },
        { name: 'Flat Array', outputType: 'core:number-array' },
        { name: 'Rows', outputType: 'core:number' },
        { name: 'Cols', outputType: 'core:number' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'elements',
            label: 'Elements (rows by newline or ;, or JSON [[...]])',
            type: 'text',
            defaultValue: '1, 0\n0, 1',
        },
        {
            name: 'columns',
            label: 'Dataframe Columns (optional CSV)',
            type: 'string',
            defaultValue: '',
        },
        { name: 'rows', label: 'Reshape Rows (0 = auto)', type: 'number', defaultValue: 0, min: 0, step: 1 },
        { name: 'cols', label: 'Reshape Cols (0 = auto)', type: 'number', defaultValue: 0, min: 0, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const data = inputs['Data'];
        let mat: Matrix2D;

        if (data !== undefined && data !== null) {
            if (isArqueroTable(data)) {
                mat = dataframeToMatrix(data, String(properties['columns'] ?? ''));
            } else if (Array.isArray(data) && (data.length === 0 || typeof data[0] === 'number')) {
                const flat = toNumericArray(data, 'Data');
                if (flat.length === 0) throw new Error('Input array is empty.');
                mat = [flat];
            } else {
                mat = toMatrix2D(data, 'Data');
            }
        } else {
            mat = parseMatrixText(String(properties['elements'] ?? ''));
        }

        const targetRows = Math.floor(Number(properties['rows'] ?? 0));
        const targetCols = Math.floor(Number(properties['cols'] ?? 0));

        if (targetRows > 0 && targetCols > 0) {
            const flat = mat.flat();
            if (flat.length !== targetRows * targetCols) {
                throw new Error(`Cannot reshape ${flat.length} elements into ${targetRows}x${targetCols}.`);
            }
            mat = unwrapMathResult(math.reshape(flat, [targetRows, targetCols])) as Matrix2D;
        }

        const rCount = mat.length;
        const cCount = mat[0]?.length || 0;

        return {
            'Matrix': mat,
            'Flat Array': mat.flat(),
            'Rows': rCount,
            'Cols': cCount,
        };
    }
}
