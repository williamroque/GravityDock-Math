import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { NumberSystemsCategory } from '../../category';

export class CombinatoricsNode extends BaseNode {
    readonly typeId = 'math-combinatorics';
    readonly displayName = 'Combinatorics';
    readonly description = 'Computes combinations, permutations, factorial, gamma, Stirling S2, Bell, or Catalan numbers.';
    readonly category = NumberSystemsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'N', acceptsType: 'core:number' },
        { name: 'K', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Result', outputType: 'core:number' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { label: 'Combinations (nCk)', value: 'Combinations' },
                { label: 'Permutations (nPk)', value: 'Permutations' },
                { label: 'Factorial (n!)', value: 'Factorial' },
                { label: 'Gamma Γ(n)', value: 'Gamma' },
                { label: 'Stirling S2(n, k)', value: 'Stirling S2' },
                { label: 'Bell Number B(n)', value: 'Bell' },
                { label: 'Catalan Number C(n)', value: 'Catalan' },
            ],
            defaultValue: 'Combinations',
            isPrimary: true,
        },
        { name: 'n', label: 'n', type: 'number', defaultValue: 5 },
        { name: 'k', label: 'k', type: 'number', defaultValue: 2 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const op = String(properties['operation'] || 'Combinations');
        const n = typeof inputs['N'] === 'number' ? inputs['N'] : Number(properties['n'] ?? 5);
        const k = typeof inputs['K'] === 'number' ? inputs['K'] : Number(properties['k'] ?? 2);

        let result: any;
        switch (op) {
            case 'Combinations':
                result = math.combinations(Math.floor(n), Math.floor(k));
                break;
            case 'Permutations':
                result = math.permutations(Math.floor(n), Math.floor(k));
                break;
            case 'Factorial':
                result = math.factorial(n);
                break;
            case 'Gamma':
                result = math.gamma(n);
                break;
            case 'Stirling S2':
                result = math.stirlingS2(Math.floor(n), Math.floor(k));
                break;
            case 'Bell':
                result = math.bellNumbers(Math.floor(n));
                break;
            case 'Catalan':
                result = math.catalan(Math.floor(n));
                break;
            default:
                throw new Error(`Unknown combinatorics operation: ${op}`);
        }

        return { Result: Number(result) };
    }
}
