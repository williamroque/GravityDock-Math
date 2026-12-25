import { RenderNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { LatexCategory } from '../../category';
import { exprToLatex } from '../../utils/expression';
import { formatMatrixLatex, isNumericMatrix } from '../../utils/matrix';

let adaptorInstance: any = null;
let htmlInstance: any = null;

function getMathJax() {
    if (!htmlInstance) {
        adaptorInstance = liteAdaptor();
        RegisterHTMLHandler(adaptorInstance as any);
        const texInput = new TeX({ packages: AllPackages });
        const svgOutput = new SVG({ fontCache: 'local' });
        htmlInstance = mathjax.document('', { InputJax: texInput, OutputJax: svgOutput });
    }
    return { adaptor: adaptorInstance, html: htmlInstance };
}

const MAX_CACHE_ENTRIES = 128;

export class LatexRenderNode extends RenderNode {
    readonly typeId = 'math-latex-render';
    readonly displayName = 'LaTeX Render';
    readonly description = 'Renders a LaTeX string, expression, or matrix into an SVG via MathJax.';
    readonly category = LatexCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'LaTeX', acceptsType: ['core:string', 'core:expression', 'math:matrix'] },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Render', outputType: 'render' },
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'latex', label: 'LaTeX Fallback', type: 'text', defaultValue: '' },
        { name: 'fontSize', label: 'Font Size', type: 'number', defaultValue: 24, min: 6 },
        { name: 'color', label: 'Text Color', type: 'style', styleType: 'color', category: 'style', defaultValue: 'theme:textNormal' },
        { name: 'display', label: 'Display Mode', type: 'boolean', defaultValue: true },
    ];

    private cache = new Map<string, any>();

    private resolveTex(input: unknown, fallback: unknown): string {
        if (isNumericMatrix(input)) {
            return formatMatrixLatex(input);
        }
        if (input && typeof input === 'object' && 'source' in (input as any)) {
            const src = String((input as any).source ?? '').trim();
            if (!src) return '';
            try {
                return exprToLatex(src, 'hide');
            } catch {
                return src;
            }
        }
        if (typeof input === 'string' && input.trim()) {
            return input.trim();
        }
        return String(fallback ?? '').trim();
    }

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const texString = this.resolveTex(inputs['LaTeX'], properties['latex']);
        if (!texString) return {};

        const fontSize = Number(properties['fontSize']) || 24;
        const color = String(properties['color'] || '#ffffff');
        const display = Boolean(properties['display']);
        const cacheKey = `${texString}\0${fontSize}\0${color}\0${display}`;

        const hit = this.cache.get(cacheKey);
        if (hit) {
            this.cache.delete(cacheKey);
            this.cache.set(cacheKey, hit);
            return hit;
        }

        let svgString: string;
        try {
            const { adaptor, html } = getMathJax();
            const node = html.convert(texString, { display });
            const svgNode = adaptor.firstChild(node);
            adaptor.setAttribute(svgNode, 'fill', color);
            adaptor.setAttribute(svgNode, 'stroke', 'none');
            adaptor.setAttribute(svgNode, 'style', `font-size: ${fontSize}px;`);
            svgString = adaptor.outerHTML(svgNode);
        } catch (err: any) {
            throw new Error(`LaTeX render failed: ${err?.message || err}`);
        }

        const renderData = { type: 'core:svg', content: svgString };
        const output = {
            'Render': renderData,
            type: 'core:svg',
            content: svgString,
        };

        if (this.cache.size >= MAX_CACHE_ENTRIES) {
            const oldestKey = this.cache.keys().next().value;
            if (oldestKey !== undefined) {
                this.cache.delete(oldestKey);
            }
        }
        this.cache.set(cacheKey, output);
        return output;
    }
}
