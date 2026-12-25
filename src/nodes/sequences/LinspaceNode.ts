import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { SequencesCategory } from '../../category';

export class LinspaceNode extends BaseNode {
    readonly typeId = 'math-linspace';
    readonly displayName = 'Linspace';
    readonly description = 'Generates an evenly spaced numeric array between start and end values.';
    readonly category = SequencesCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Start', acceptsType: 'core:number' },
        { name: 'End', acceptsType: 'core:number' },
        { name: 'Count', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Array', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'start', label: 'Start', type: 'number', defaultValue: 0 },
        { name: 'end', label: 'End', type: 'number', defaultValue: 10 },
        { name: 'count', label: 'Count', type: 'number', defaultValue: 50, min: 0, step: 1 },
        { name: 'endpoint', label: 'Include End', type: 'boolean', defaultValue: true },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const start = this.resolveNumber(inputs['Start'], properties['start'], 0);
        const end = this.resolveNumber(inputs['End'], properties['end'], 10);
        const rawCount = this.resolveNumber(inputs['Count'], properties['count'], 50);
        const count = Math.max(0, Math.floor(rawCount));
        const includeEnd = properties['endpoint'] !== false;

        if (count === 0) return { Array: [] };
        if (count === 1) return { Array: [start] };

        const arr = new Array<number>(count);
        const divisor = includeEnd ? count - 1 : count;
        const step = (end - start) / divisor;

        for (let i = 0; i < count; i++) {
            arr[i] = includeEnd && i === count - 1 ? end : start + i * step;
        }

        return { Array: arr };
    }

    private resolveNumber(inputVal: unknown, propVal: unknown, fallback: number): number {
        if (typeof inputVal === 'number' && Number.isFinite(inputVal)) return inputVal;
        if (typeof propVal === 'number' && Number.isFinite(propVal)) return propVal;
        return fallback;
    }
}
