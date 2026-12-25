import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { LinearAlgebraCategory } from '../../category';
import { toNumericArray, unwrapMathResult, type Matrix2D } from '../../utils/matrix';

export class SpecialMatrixNode extends BaseNode {
    readonly typeId = 'math-matrix-special';
    readonly displayName = 'Special Matrix';
    readonly description = 'Generates identity, zero, ones, diagonal, constant, or Hilbert matrices.';
    readonly category = LinearAlgebraCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Rows', acceptsType: 'core:number' },
        { name: 'Cols', acceptsType: 'core:number' },
        { name: 'Diagonal', acceptsType: 'core:number-array' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Matrix', outputType: 'math:matrix' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'type',
            label: 'Matrix Type',
            type: 'select',
            options: [
                { label: 'Identity', value: 'Identity' },
                { label: 'Zeros', value: 'Zeros' },
                { label: 'Ones', value: 'Ones' },
                { label: 'Diagonal', value: 'Diagonal' },
                { label: 'Constant', value: 'Constant' },
                { label: 'Hilbert', value: 'Hilbert' },
            ],
            defaultValue: 'Identity',
            isPrimary: true,
        },
        { name: 'rows', label: 'Rows', type: 'number', defaultValue: 3, min: 1, step: 1 },
        { name: 'cols', label: 'Cols', type: 'number', defaultValue: 3, min: 1, step: 1 },
        { name: 'value', label: 'Fill Value (for Constant)', type: 'number', defaultValue: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const type = String(properties['type'] || 'Identity');
        const rows = Math.max(1, Math.floor(typeof inputs['Rows'] === 'number' ? inputs['Rows'] : Number(properties['rows'] ?? 3)));
        const cols = Math.max(1, Math.floor(typeof inputs['Cols'] === 'number' ? inputs['Cols'] : Number(properties['cols'] ?? 3)));
        const fill = Number(properties['value'] ?? 1);

        let mat: Matrix2D;
        switch (type) {
            case 'Identity':
                mat = unwrapMathResult(math.identity(rows, cols)) as Matrix2D;
                break;
            case 'Zeros':
                mat = unwrapMathResult(math.zeros(rows, cols)) as Matrix2D;
                break;
            case 'Ones':
                mat = unwrapMathResult(math.ones(rows, cols)) as Matrix2D;
                break;
            case 'Constant':
                mat = Array.from({ length: rows }, () => new Array(cols).fill(fill));
                break;
            case 'Diagonal': {
                const diagInput = inputs['Diagonal'];
                const diagArr = Array.isArray(diagInput)
                    ? toNumericArray(diagInput, 'Diagonal')
                    : new Array(Math.min(rows, cols)).fill(fill);
                mat = unwrapMathResult(math.diag(diagArr)) as Matrix2D;
                break;
            }
            case 'Hilbert':
                mat = Array.from({ length: rows }, (_, i) =>
                    Array.from({ length: cols }, (_, j) => 1 / (i + j + 1))
                );
                break;
            default:
                throw new Error(`Unknown special matrix type: ${type}`);
        }

        return { Matrix: mat };
    }
}
