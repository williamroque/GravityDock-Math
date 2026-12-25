import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { LatexCategory } from '../../category';
import { exprToLatex, extractExpression, wrapLatexMarkdown } from '../../utils/expression';
import { formatMatrixLatex, isNumericMatrix } from '../../utils/matrix';

export class ExpressionToLatexNode extends BaseNode {
    readonly typeId = 'math-expression-to-latex';
    readonly displayName = 'Expression to LaTeX';
    readonly description = 'Converts a math expression or matrix into raw LaTeX and Markdown-wrapped math strings.';
    readonly category = LatexCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Input', acceptsType: ['core:expression', 'math:matrix'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'LaTeX', outputType: 'core:string' },
        { name: 'Markdown', outputType: 'core:string' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'expression', label: 'Expression Fallback', type: 'expression', defaultValue: '' },
        {
            name: 'implicit',
            label: 'Implicit Multiplication',
            type: 'select',
            options: [
                { value: 'hide', label: 'Hide' },
                { value: 'space', label: 'Space' },
                { value: 'cdot', label: 'Dot (·)' },
            ],
            defaultValue: 'hide',
        },
        {
            name: 'matrixStyle',
            label: 'Matrix Brackets',
            type: 'select',
            options: [
                { value: 'bmatrix', label: '[ ] (bmatrix)' },
                { value: 'pmatrix', label: '( ) (pmatrix)' },
                { value: 'vmatrix', label: '| | (vmatrix)' },
                { value: 'Bmatrix', label: '{ } (Bmatrix)' },
                { value: 'matrix', label: 'None (matrix)' },
            ],
            defaultValue: 'bmatrix',
        },
        { name: 'precision', label: 'Matrix Precision', type: 'number', defaultValue: 4, min: 0, step: 1 },
        {
            name: 'wrapMode',
            label: 'Markdown Delimiters',
            type: 'select',
            options: [
                { value: 'block', label: 'Block ($$...$$)' },
                { value: 'inline', label: 'Inline ($...$)' },
                { value: 'raw', label: 'Raw TeX' },
            ],
            defaultValue: 'block',
        },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const input = inputs['Input'];
        const wrapMode = String(properties['wrapMode'] || 'block');

        if (isNumericMatrix(input)) {
            const style = String(properties['matrixStyle'] || 'bmatrix');
            const precision = Number(properties['precision'] ?? 4);
            const tex = formatMatrixLatex(input, style, precision);
            return {
                'LaTeX': tex,
                'Markdown': wrapLatexMarkdown(tex, wrapMode),
            };
        }

        const exprStr = extractExpression(input, properties['expression']);
        if (!exprStr) {
            return { 'LaTeX': '', 'Markdown': '' };
        }

        const implicit = String(properties['implicit'] || 'hide');
        let tex: string;
        try {
            tex = exprToLatex(exprStr, implicit);
        } catch (err: any) {
            throw new Error(`Failed to convert expression "${exprStr}" to LaTeX: ${err?.message || err}`);
        }

        return {
            'LaTeX': tex,
            'Markdown': wrapLatexMarkdown(tex, wrapMode),
        };
    }
}
