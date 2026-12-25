import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import nerdamer from 'nerdamer-prime';
import 'nerdamer-prime/Calculus';
import { CalculusCategory } from '../../category';
import { extractExpression, makeExpression, normalizeForMathjs } from '../../utils/expression';
import { adaptiveSimpson } from '../../utils/numeric';

export class IntegrateNode extends BaseNode {
    readonly typeId = 'math-integrate';
    readonly displayName = 'Integrate';
    readonly description = 'Computes indefinite symbolic integrals or definite symbolic/numerical integrals.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
        { name: 'Lower', acceptsType: 'core:number' },
        { name: 'Upper', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Expression', outputType: 'core:expression' },
        { name: 'Value', outputType: 'core:number' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'Expression Fallback', type: 'expression', defaultValue: 'x^2' },
        { name: 'variable', label: 'Variable', type: 'string', defaultValue: 'x' },
        {
            name: 'mode',
            label: 'Mode',
            type: 'select',
            options: [
                { label: 'Indefinite', value: 'Indefinite' },
                { label: 'Definite', value: 'Definite' },
            ],
            defaultValue: 'Indefinite',
        },
        { name: 'lower', label: 'Lower Bound', type: 'number', defaultValue: 0 },
        { name: 'upper', label: 'Upper Bound', type: 'number', defaultValue: 1 },
        {
            name: 'method',
            label: 'Definite Method',
            type: 'select',
            options: [
                { label: 'Auto (Symbolic → Numerical)', value: 'auto' },
                { label: 'Symbolic Only', value: 'symbolic' },
                { label: 'Numerical (Adaptive Simpson)', value: 'numerical' },
            ],
            defaultValue: 'auto',
        },
    ];

    private evaluateNumerical(exprStr: string, variable: string, lo: number, hi: number): number {
        const compiled = math.compile(normalizeForMathjs(exprStr));
        return adaptiveSimpson((x) => {
            const val = compiled.evaluate({ [variable]: x });
            return typeof val === 'number' ? val : Number(val);
        }, lo, hi);
    }

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        if (!exprStr) return { 'Expression': makeExpression(''), 'Value': NaN };

        const variable = String(properties['variable'] ?? 'x').trim() || 'x';
        const mode = String(properties['mode'] || 'Indefinite');

        if (mode === 'Indefinite') {
            try {
                const integrated = nerdamer(`integrate(${exprStr}, ${variable})`);
                return {
                    'Expression': makeExpression(integrated.text()),
                    'Value': NaN,
                };
            } catch (err: any) {
                throw new Error(`Symbolic integration failed for "${exprStr}": ${err?.message || err}`);
            }
        }

        const lo = typeof inputs['Lower'] === 'number' ? inputs['Lower'] : Number(properties['lower'] ?? 0);
        const hi = typeof inputs['Upper'] === 'number' ? inputs['Upper'] : Number(properties['upper'] ?? 1);
        const method = String(properties['method'] || 'auto');

        if (method === 'numerical') {
            const val = this.evaluateNumerical(exprStr, variable, lo, hi);
            return {
                'Expression': makeExpression(String(val)),
                'Value': val,
            };
        }

        try {
            const def = nerdamer(`defint(${exprStr}, ${lo}, ${hi}, ${variable})`);
            const text = def.text();
            if (!text.includes('defint(') && !text.includes('integrate(')) {
                const isNumericalApprox = /^-?\d*\.\d{6,}$/.test(text.trim());
                if (isNumericalApprox && method === 'symbolic') {
                    throw new Error(`No closed-form definite integral found for "${exprStr}".`);
                }
                const numVal = Number(math.evaluate(normalizeForMathjs(text)));
                if (Number.isFinite(numVal)) {
                    return {
                        'Expression': makeExpression(text),
                        'Value': numVal,
                        ...(isNumericalApprox
                            ? { _warnings: [`No closed-form integral found for "${exprStr}"; used numerical approximation.`] }
                            : {}),
                    };
                }
            }
            if (method === 'symbolic') {
                throw new Error(`No closed-form definite integral found for "${exprStr}".`);
            }
        } catch (err: any) {
            if (method === 'symbolic') {
                throw new Error(`Symbolic definite integration failed: ${err?.message || err}`);
            }
        }

        const val = this.evaluateNumerical(exprStr, variable, lo, hi);
        return {
            'Expression': makeExpression(String(val)),
            'Value': val,
            _warnings: [`No closed-form integral found for "${exprStr}"; used adaptive Simpson numerical quadrature.`],
        };
    }
}
