import * as math from 'mathjs';

const MATHJS_BUILTINS = new Set<string>([
    'e', 'E', 'pi', 'PI', 'tau', 'phi', 'i', 'Infinity', 'NaN', 'true', 'false', 'null', 'LN2', 'LN10', 'LOG2E', 'LOG10E', 'SQRT1_2', 'SQRT2',
    'abs', 'acos', 'acosh', 'asin', 'asinh', 'atan', 'atan2', 'atanh', 'cbrt', 'ceil', 'cos', 'cosh', 'cot', 'coth', 'csc', 'csch',
    'deg2rad', 'erf', 'exp', 'expm1', 'floor', 'gamma', 'gcd', 'hypot', 'lcm', 'log', 'log10', 'log1p', 'log2', 'max', 'min', 'mod',
    'nthRoot', 'pow', 'rad2deg', 'round', 'sec', 'sech', 'sign', 'sin', 'sinh', 'sqrt', 'tan', 'tanh', 'trunc',
]);

export function extractExpression(input: unknown, fallback?: unknown): string {
    if (typeof input === 'string' && input.trim()) {
        return input.trim();
    }
    if (input && typeof input === 'object' && 'source' in (input as any)) {
        const src = String((input as any).source ?? '').trim();
        if (src) return src;
    }
    if (typeof fallback === 'string' && fallback.trim()) {
        return fallback.trim();
    }
    return '';
}

export function makeExpression(source: string): { isExpression: true; source: string } {
    return { isExpression: true, source };
}

export function normalizeForMathjs(expr: string): string {
    return expr
        .replace(/∞/g, 'Infinity')
        .replace(/\binf\b/gi, 'Infinity')
        .replace(/\bln\(/g, 'log(');
}

export function normalizePointForNerdamer(point: string): string {
    const trimmed = point.trim();
    if (trimmed === '∞' || /^(\+)?infinity$/i.test(trimmed) || /^(\+)?inf$/i.test(trimmed)) {
        return 'Infinity';
    }
    if (trimmed === '-∞' || /^-infinity$/i.test(trimmed) || /^-inf$/i.test(trimmed)) {
        return '-Infinity';
    }
    return trimmed;
}

export function extractFreeVariables(expr: string): string[] {
    if (!expr.trim()) return [];
    try {
        const node = math.parse(normalizeForMathjs(expr));
        const vars: string[] = [];
        const seen = new Set<string>();
        node.traverse((n: any, path: string, parent: any) => {
            if (n.isSymbolNode) {
                const isFnCall = parent && parent.isFunctionNode && path === 'fn';
                if (!isFnCall && !MATHJS_BUILTINS.has(n.name) && !seen.has(n.name)) {
                    seen.add(n.name);
                    vars.push(n.name);
                }
            }
        });
        return vars;
    } catch {
        return [];
    }
}

export function splitEquation(expr: string): string[] {
    const parts: string[] = [];
    let start = 0;
    let quote: string | null = null;

    for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (quote) {
            if (ch === '\\') {
                i++;
            } else if (ch === quote) {
                quote = null;
            }
            continue;
        }
        if (ch === '\'' || ch === '"') {
            quote = ch;
            continue;
        }
        if (ch === '=') {
            const prev = i > 0 ? expr[i - 1] : '';
            const next = i + 1 < expr.length ? expr[i + 1] : '';
            if (prev !== '<' && prev !== '>' && prev !== '!' && prev !== '=' && prev !== ':' && next !== '=') {
                parts.push(expr.slice(start, i));
                start = i + 1;
            }
        }
    }
    parts.push(expr.slice(start));
    return parts;
}

function singleExprToLatex(expr: string, implicit: string): string {
    const node = math.parse(expr);
    let tex: string;
    if (implicit === 'cdot') {
        tex = node.toTex({ implicit: 'show' });
        tex = tex.replace(/~/g, ' \\cdot ');
    } else if (implicit === 'space') {
        tex = node.toTex({ implicit: 'hide' });
        tex = tex.replace(/~/g, '\\;');
        tex = tex.replace(/\\cdot/g, '\\;');
    } else {
        tex = node.toTex({ implicit: 'hide' });
        tex = tex.replace(/~/g, '');
        // Keep \cdot when separating two adjacent digits/numbers so 2 * 3 never becomes 23.
        tex = tex.replace(/(\d)\s*\\cdot\s*(\d)/g, '$1 \\cdot $2');
        tex = tex.replace(/\s*\\cdot\s*/g, (match, offset, full) => {
            const before = offset > 0 ? full[offset - 1] : '';
            const after = full[offset + match.length] || '';
            if (/\d/.test(before) && /\d/.test(after)) {
                return ' \\cdot ';
            }
            return '';
        });
    }
    return tex;
}

export function exprToLatex(expr: string, implicit = 'hide'): string {
    try {
        return singleExprToLatex(expr, implicit);
    } catch (parseErr) {
        const parts = splitEquation(expr);
        if (parts.length <= 1 || parts.some((p) => !p.trim())) {
            throw parseErr;
        }
        return parts.map((p) => singleExprToLatex(p.trim(), implicit)).join(' = ');
    }
}

export function wrapLatexMarkdown(latex: string, wrapMode: string): string {
    if (!latex) return '';
    if (wrapMode === 'inline') return `$${latex}$`;
    if (wrapMode === 'block') return `$$\n${latex}\n$$`;
    return latex;
}

export function extractLatexBlocks(raw: string): string[] {
    const trimmed = raw.trim();
    if (!trimmed) return [];

    const blocks: string[] = [];
    const pattern = /\$\$([\s\S]*?)\$\$|\$([^$\n]+?)\$|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(trimmed)) !== null) {
        const content = (match[1] ?? match[2] ?? match[3] ?? match[4] ?? '').trim();
        if (content) blocks.push(content);
    }

    if (blocks.length > 0) return blocks;
    return [trimmed];
}

export function latexToExpression(latex: string): string {
    let s = latex.trim();
    if (!s) return '';

    // Strip display/align environments and alignment markers
    s = s.replace(/\\begin\{(?:align\*?|gather\*?|equation\*?)\}/g, '');
    s = s.replace(/\\end\{(?:align\*?|gather\*?|equation\*?)\}/g, '');
    s = s.replace(/&=/g, '=').replace(/&/g, '');
    s = s.replace(/\\left\s*/g, '').replace(/\\right\s*/g, '');
    s = s.replace(/\\,|\\;|\\:|\\!|\\quad|\\qquad/g, ' ');
    s = s.replace(/\\text\{[^}]*\}/g, '');

    // Iteratively unwrap \frac{a}{b}, \dfrac{a}{b}, \tfrac{a}{b}, \sqrt[n]{x}, \sqrt{x}
    for (let pass = 0; pass < 8; pass++) {
        const prev = s;
        s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))');
        s = s.replace(/\\sqrt\[([^{}\]]+)\]\{([^{}]*)\}/g, 'nthRoot($2, $1)');
        s = s.replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)');
        s = s.replace(/\^\{([^{}]*)\}/g, '^($1)');
        s = s.replace(/_\{([^{}]*)\}/g, '_$1');
        if (s === prev) break;
    }

    const replacements: Array<[RegExp, string]> = [
        [/\\cdot|\\times/g, '*'],
        [/\\div/g, '/'],
        [/\\pm/g, '+'],
        [/\\pi\b/g, 'pi'],
        [/\\infty\b/g, 'Infinity'],
        [/\\theta\b/g, 'theta'],
        [/\\alpha\b/g, 'alpha'],
        [/\\beta\b/g, 'beta'],
        [/\\gamma\b/g, 'gamma'],
        [/\\lambda\b/g, 'lambda'],
        [/\\sigma\b/g, 'sigma'],
        [/\\omega\b/g, 'omega'],
        [/\\phi\b/g, 'phi'],
        [/\\ln\b/g, 'log'],
        [/\\log_\{?10\}?/g, 'log10'],
        [/\\log_\{?2\}?/g, 'log2'],
        [/\\(arcsin|arccos|arctan|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|sec|csc|cot|exp|log|abs|floor|ceil)\b/g, (_, fn) => {
            if (fn === 'arcsin') return 'asin';
            if (fn === 'arccos') return 'acos';
            if (fn === 'arctan') return 'atan';
            return fn;
        }],
        [/\\\{/g, '('],
        [/\\\}/g, ')'],
    ];

    for (const [regex, rep] of replacements) {
        s = s.replace(regex, rep);
    }

    s = s.replace(/\{([^{}]+)\}/g, '($1)');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
}
