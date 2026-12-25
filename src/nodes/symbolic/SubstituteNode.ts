import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import nerdamer from 'nerdamer-prime';
import { CalculusCategory } from '../../category';
import { extractExpression, makeExpression } from '../../utils/expression';

export class SubstituteNode extends BaseNode {
    readonly typeId = 'math-substitute';
    readonly displayName = 'Substitute';
    readonly description = 'Substitutes a variable and optional extra bindings into a symbolic expression.';
    readonly category = CalculusCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Expression', acceptsType: 'core:expression' },
        { name: 'Replacement', acceptsType: ['core:expression', 'core:number', 'core:string'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Expression', outputType: 'core:expression' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'Expression Fallback', type: 'expression', defaultValue: 'x^2 + y' },
        { name: 'variable', label: 'Variable', type: 'string', defaultValue: 'x' },
        { name: 'replacement', label: 'Replacement Fallback', type: 'string', defaultValue: 't + 1' },
        {
            name: 'bindings',
            label: 'Extra Bindings (one per line: var = expr)',
            type: 'text',
            defaultValue: '',
        },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const exprStr = extractExpression(inputs['Expression'], properties['expression']);
        if (!exprStr) return { 'Expression': makeExpression('') };

        const variable = String(properties['variable'] ?? 'x').trim() || 'x';
        const rawRep = inputs['Replacement'];
        const repStr = rawRep !== undefined && rawRep !== null
            ? (typeof rawRep === 'number' ? String(rawRep) : extractExpression(rawRep, properties['replacement']))
            : String(properties['replacement'] ?? '').trim();

        try {
            let current = nerdamer(exprStr);
            if (repStr) {
                current = current.sub(variable, repStr);
            }

            const extraLines = String(properties['bindings'] ?? '')
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean);

            for (const line of extraLines) {
                const eqIdx = line.indexOf('=');
                if (eqIdx > 0) {
                    const k = line.slice(0, eqIdx).trim();
                    const v = line.slice(eqIdx + 1).trim();
                    if (k && v) {
                        current = current.sub(k, v);
                    }
                }
            }

            return { 'Expression': makeExpression(current.text()) };
        } catch (err: any) {
            throw new Error(`Substitution failed for "${exprStr}": ${err?.message || err}`);
        }
    }
}
