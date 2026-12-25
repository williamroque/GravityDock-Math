import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { ExpressionsCategory } from '../../category';

const FUNCTIONS = [
    { label: 'sin(x)', value: 'sin' },
    { label: 'cos(x)', value: 'cos' },
    { label: 'tan(x)', value: 'tan' },
    { label: 'asin(x)', value: 'asin' },
    { label: 'acos(x)', value: 'acos' },
    { label: 'atan(x)', value: 'atan' },
    { label: 'sinh(x)', value: 'sinh' },
    { label: 'cosh(x)', value: 'cosh' },
    { label: 'tanh(x)', value: 'tanh' },
    { label: 'asinh(x)', value: 'asinh' },
    { label: 'acosh(x)', value: 'acosh' },
    { label: 'atanh(x)', value: 'atanh' },
    { label: 'exp(x)', value: 'exp' },
    { label: 'ln(x)', value: 'ln' },
    { label: 'log10(x)', value: 'log10' },
    { label: 'log2(x)', value: 'log2' },
    { label: 'sqrt(x)', value: 'sqrt' },
    { label: 'cbrt(x)', value: 'cbrt' },
    { label: 'abs(x)', value: 'abs' },
    { label: 'sign(x)', value: 'sign' },
    { label: 'floor(x)', value: 'floor' },
    { label: 'ceil(x)', value: 'ceil' },
    { label: 'round(x)', value: 'round' },
    { label: 'trunc(x)', value: 'trunc' },
    { label: 'deg2rad(x)', value: 'deg2rad' },
    { label: 'rad2deg(x)', value: 'rad2deg' },
    { label: 'gamma(x)', value: 'gamma' },
    { label: 'erf(x)', value: 'erf' },
];

export class MathFunctionNode extends BaseNode {
    readonly typeId = 'math-function';
    readonly displayName = 'Math Function';
    readonly description = 'Applies a unary math function (trig, hyperbolic, log, rounding, gamma, or erf) to a number or array.';
    readonly category = ExpressionsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Value', acceptsType: ['core:number', 'core:number-array'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Result', outputType: 'core:number', inferFromInput: 'Value' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'fn',
            label: 'Function',
            type: 'select',
            options: FUNCTIONS,
            defaultValue: 'sin',
            isPrimary: true,
        },
        {
            name: 'decimals',
            label: 'Decimals (for round)',
            type: 'number',
            defaultValue: 0,
            min: 0,
            step: 1,
        },
        {
            name: 'defaultValue',
            label: 'Default Value',
            type: 'number',
            defaultValue: 0,
        },
    ];

    private applyScalar(fn: string, x: number, decimals: number): number {
        switch (fn) {
            case 'sin': return Math.sin(x);
            case 'cos': return Math.cos(x);
            case 'tan': return Math.tan(x);
            case 'asin': return Math.asin(x);
            case 'acos': return Math.acos(x);
            case 'atan': return Math.atan(x);
            case 'sinh': return Math.sinh(x);
            case 'cosh': return Math.cosh(x);
            case 'tanh': return Math.tanh(x);
            case 'asinh': return Math.asinh(x);
            case 'acosh': return Math.acosh(x);
            case 'atanh': return Math.atanh(x);
            case 'exp': return Math.exp(x);
            case 'ln': return Math.log(x);
            case 'log10': return Math.log10(x);
            case 'log2': return Math.log2(x);
            case 'sqrt': return Math.sqrt(x);
            case 'cbrt': return Math.cbrt(x);
            case 'abs': return Math.abs(x);
            case 'sign': return Math.sign(x);
            case 'floor': return Math.floor(x);
            case 'ceil': return Math.ceil(x);
            case 'trunc': return Math.trunc(x);
            case 'round': {
                const factor = Math.pow(10, Math.max(0, Math.floor(decimals)));
                return Math.round(x * factor) / factor;
            }
            case 'deg2rad': return (x * Math.PI) / 180;
            case 'rad2deg': return (x * 180) / Math.PI;
            case 'gamma': return Number(math.gamma(x));
            case 'erf': return Number(math.erf(x));
            default:
                throw new Error(`Unknown math function: ${fn}`);
        }
    }

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const fn = String(properties['fn'] || 'sin');
        const decimals = Number(properties['decimals'] ?? 0);
        const input = inputs['Value'];

        if (Array.isArray(input)) {
            return {
                Result: input.map((v) => this.applyScalar(fn, Number(v), decimals)),
            };
        }

        const x = typeof input === 'number' ? input : Number(properties['defaultValue'] ?? 0);
        return {
            Result: this.applyScalar(fn, x, decimals),
        };
    }
}
