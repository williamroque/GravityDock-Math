import { BaseNode } from '@gravitydock/types';
import type { DynamicInputDefinition, InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { LatexCategory } from '../../category';
import { exprToLatex, wrapLatexMarkdown } from '../../utils/expression';
import { formatMatrixLatex, isNumericMatrix } from '../../utils/matrix';

export class LatexTemplateNode extends BaseNode {
    readonly typeId = 'math-latex-template';
    readonly displayName = 'LaTeX Template';
    readonly description = 'Substitutes dynamic inputs into a LaTeX template with an optional equation environment wrapper.';
    readonly category = LatexCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [];
    readonly dynamicInputs: DynamicInputDefinition = {
        baseName: 'Var',
        acceptsType: ['core:string', 'core:number', 'core:expression', 'math:matrix'],
    };

    readonly outputs: OutputDefinition[] = [
        { name: 'LaTeX', outputType: 'core:string' },
        { name: 'Markdown', outputType: 'core:string' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'template', label: 'Template', type: 'text', defaultValue: 'f(x) = %{1}' },
        {
            name: 'environment',
            label: 'Environment',
            type: 'select',
            options: [
                { value: 'none', label: 'None' },
                { value: 'align*', label: 'align*' },
                { value: 'gather*', label: 'gather*' },
                { value: 'equation', label: 'equation' },
                { value: 'cases', label: 'cases' },
            ],
            defaultValue: 'none',
        },
        {
            name: 'autoJoinLines',
            label: 'Auto-join Vars when Template Empty',
            type: 'boolean',
            defaultValue: true,
        },
    ];

    private formatVar(val: unknown): string {
        if (val === undefined || val === null) return '';
        if (isNumericMatrix(val)) {
            return formatMatrixLatex(val);
        }
        if (typeof val === 'object' && 'source' in (val as any)) {
            const src = String((val as any).source ?? '').trim();
            if (!src) return '';
            try {
                return exprToLatex(src, 'hide');
            } catch {
                return src;
            }
        }
        return String(val);
    }

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const rawTemplate = String(properties['template'] ?? '');
        const environment = String(properties['environment'] || 'none');
        const autoJoin = properties['autoJoinLines'] !== false;

        const varEntries: Array<{ index: number; value: string }> = [];
        const varMap = new Map<string, string>();
        for (const [key, rawVal] of Object.entries(inputs)) {
            const match = key.match(/^Var (\d+)$/);
            if (match && rawVal !== undefined && rawVal !== null) {
                const formatted = this.formatVar(rawVal);
                varMap.set(match[1], formatted);
                varEntries.push({ index: parseInt(match[1], 10), value: formatted });
            }
        }

        let body: string;
        if (!rawTemplate.trim() && autoJoin) {
            varEntries.sort((a, b) => a.index - b.index);
            body = varEntries.map((e) => e.value).filter(Boolean).join(' \\\\\n');
        } else {
            body = rawTemplate.replace(/%\{(\d+)\}/g, (full, idx) =>
                varMap.has(idx) ? varMap.get(idx)! : full
            );
        }

        if (environment !== 'none' && body.trim()) {
            const lines = body.includes('\\\\')
                ? body
                : body.split('\n').map((l) => l.trim()).filter(Boolean).join(' \\\\\n');
            body = `\\begin{${environment}}\n${lines}\n\\end{${environment}}`;
        }

        return {
            'LaTeX': body,
            'Markdown': wrapLatexMarkdown(body, 'block'),
        };
    }
}
