import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { ExpressionsCategory } from '../../category';

const CONSTANTS: Record<string, number> = {
    pi: Math.PI,
    e: Math.E,
    tau: Math.PI * 2,
    phi: (1 + Math.sqrt(5)) / 2,
    sqrt2: Math.SQRT2,
    sqrt1_2: Math.SQRT1_2,
    ln2: Math.LN2,
    ln10: Math.LN10,
    log2e: Math.LOG2E,
    log10e: Math.LOG10E,
    infinity: Infinity,
    negInfinity: -Infinity,
};

export class MathConstantNode extends BaseNode {
    readonly typeId = 'math-constant';
    readonly displayName = 'Math Constant';
    readonly description = 'Outputs a selected mathematical constant (pi, e, tau, phi, roots, logs, or infinity) scaled by a multiplier.';
    readonly category = ExpressionsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [];
    readonly outputs: OutputDefinition[] = [
        { name: 'Value', outputType: 'core:number' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'constant',
            label: 'Constant',
            type: 'select',
            options: [
                { label: 'π (Pi)', value: 'pi' },
                { label: 'e (Euler)', value: 'e' },
                { label: 'τ (Tau = 2π)', value: 'tau' },
                { label: 'φ (Golden Ratio)', value: 'phi' },
                { label: '√2', value: 'sqrt2' },
                { label: '1 / √2', value: 'sqrt1_2' },
                { label: 'ln(2)', value: 'ln2' },
                { label: 'ln(10)', value: 'ln10' },
                { label: 'log2(e)', value: 'log2e' },
                { label: 'log10(e)', value: 'log10e' },
                { label: '+∞', value: 'infinity' },
                { label: '-∞', value: 'negInfinity' },
            ],
            defaultValue: 'pi',
            isPrimary: true,
        },
        { name: 'multiplier', label: 'Multiplier', type: 'number', defaultValue: 1 },
    ];

    async evaluate(_inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const key = String(properties['constant'] || 'pi');
        const base = CONSTANTS[key];
        if (base === undefined) {
            throw new Error(`Unknown constant: ${key}`);
        }
        const mult = typeof properties['multiplier'] === 'number' ? properties['multiplier'] : 1;
        return { Value: base * mult };
    }
}
