import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition } from '@gravitydock/types';
import { SequencesCategory } from '../../category';
import { tableFromColumns } from '../../utils/dataframe';
import { toNumericArray, type Matrix2D } from '../../utils/matrix';

export class MeshgridNode extends BaseNode {
    readonly typeId = 'math-meshgrid';
    readonly displayName = 'Meshgrid';
    readonly description = 'Generates 2D X and Y coordinate grids and a flattened dataframe from X and Y arrays.';
    readonly category = SequencesCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'X', acceptsType: 'core:number-array' },
        { name: 'Y', acceptsType: 'core:number-array' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'X Grid', outputType: 'math:matrix' },
        { name: 'Y Grid', outputType: 'math:matrix' },
        { name: 'Dataframe', outputType: 'core:dataframe' },
    ];

    readonly properties = [];

    async evaluate(inputs: Record<string, any>): Promise<Record<string, any>> {
        if (!inputs['X'] || !inputs['Y']) {
            return { 'X Grid': null, 'Y Grid': null, 'Dataframe': null };
        }

        const xs = toNumericArray(inputs['X'], 'X');
        const ys = toNumericArray(inputs['Y'], 'Y');
        if (xs.length === 0 || ys.length === 0) {
            return { 'X Grid': [], 'Y Grid': [], 'Dataframe': tableFromColumns({ x: [], y: [] }, ['x', 'y']) };
        }

        const xGrid: Matrix2D = ys.map(() => [...xs]);
        const yGrid: Matrix2D = ys.map((y) => xs.map(() => y));

        const flatX: number[] = [];
        const flatY: number[] = [];
        for (let r = 0; r < ys.length; r++) {
            for (let c = 0; c < xs.length; c++) {
                flatX.push(xs[c]);
                flatY.push(ys[r]);
            }
        }

        return {
            'X Grid': xGrid,
            'Y Grid': yGrid,
            'Dataframe': tableFromColumns({ x: flatX, y: flatY }, ['x', 'y']),
        };
    }
}
