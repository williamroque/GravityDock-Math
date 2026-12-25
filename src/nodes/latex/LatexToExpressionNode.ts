import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { LatexCategory } from '../../category';
import { extractLatexBlocks, latexToExpression, makeExpression } from '../../utils/expression';

export class LatexToExpressionNode extends BaseNode {
    readonly typeId = 'math-latex-to-expression';
    readonly displayName = 'LaTeX to Expression';
    readonly description = 'Extracts LaTeX math blocks from text or Markdown and converts them into math expressions.';
    readonly category = LatexCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Input', acceptsType: ['core:string', 'core:string-array'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Expression', outputType: 'core:expression' },
        { name: 'Expressions', outputType: 'core:string-array' },
        { name: 'Raw LaTeX', outputType: 'core:string' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'latex', label: 'LaTeX / Markdown Fallback', type: 'text', defaultValue: '\\frac{x^2 + 1}{2}' },
        { name: 'blockIndex', label: 'Block Index (0-based)', type: 'number', defaultValue: 0, min: 0, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const rawInput = inputs['Input'];
        let combined = '';

        if (Array.isArray(rawInput)) {
            combined = rawInput.map((v) => String(v ?? '')).join('\n\n');
        } else if (typeof rawInput === 'string' && rawInput.trim()) {
            combined = rawInput;
        } else {
            combined = String(properties['latex'] ?? '');
        }

        if (!combined.trim()) {
            return {
                'Expression': makeExpression(''),
                'Expressions': [],
                'Raw LaTeX': '',
            };
        }

        const blocks = extractLatexBlocks(combined);
        const expressions = blocks.map((b) => latexToExpression(b)).filter(Boolean);
        const idx = Math.max(0, Math.min(blocks.length - 1, Math.floor(Number(properties['blockIndex'] ?? 0))));

        return {
            'Expression': makeExpression(expressions[idx] || ''),
            'Expressions': expressions,
            'Raw LaTeX': blocks[idx] || '',
        };
    }
}
