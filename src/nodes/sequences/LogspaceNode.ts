import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { SequencesCategory } from '../../category';

export class LogspaceNode extends BaseNode {
    readonly typeId = 'math-logspace';
    readonly displayName = 'Logspace';
    readonly description = 'Generates a logarithmically spaced numeric array over a base and exponent range.';
    readonly category = SequencesCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'StartExp', acceptsType: 'core:number' },
        { name: 'EndExp', acceptsType: 'core:number' },
        { name: 'Count', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Array', outputType: 'core:number-array' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'startExp', label: 'Start Exponent', type: 'number', defaultValue: 0 },
        { name: 'endExp', label: 'End Exponent', type: 'number', defaultValue: 3 },
        { name: 'count', label: 'Count', type: 'number', defaultValue: 50, min: 0, step: 1 },
        { name: 'base', label: 'Base', type: 'number', defaultValue: 10 },
        { name: 'endpoint', label: 'Include End', type: 'boolean', defaultValue: true },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const startExp = typeof inputs['StartExp'] === 'number' ? inputs['StartExp'] : Number(properties['startExp'] ?? 0);
        const endExp = typeof inputs['EndExp'] === 'number' ? inputs['EndExp'] : Number(properties['endExp'] ?? 3);
        const rawCount = typeof inputs['Count'] === 'number' ? inputs['Count'] : Number(properties['count'] ?? 50);
        const count = Math.max(0, Math.floor(rawCount));
        const base = Number(properties['base'] ?? 10);
        const includeEnd = properties['endpoint'] !== false;

        if (!Number.isFinite(base) || base <= 0) {
            throw new Error('Logspace base must be a positive finite number.');
        }
        if (count === 0) return { Array: [] };
        if (count === 1) return { Array: [Math.pow(base, startExp)] };

        const arr = new Array<number>(count);
        const divisor = includeEnd ? count - 1 : count;
        const step = (endExp - startExp) / divisor;

        for (let i = 0; i < count; i++) {
            const exp = includeEnd && i === count - 1 ? endExp : startExp + i * step;
            arr[i] = Math.pow(base, exp);
        }

        return { Array: arr };
    }
}
