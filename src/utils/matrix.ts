import * as math from 'mathjs';
import { isArqueroTable } from './dataframe';

export type Matrix2D = number[][];

export function isNumericMatrix(val: unknown): val is Matrix2D {
    return Array.isArray(val) && val.length > 0 && Array.isArray(val[0]);
}

export function toNumericArray(val: unknown, label = 'input'): number[] {
    if (!Array.isArray(val)) {
        throw new Error(`Expected a number array for ${label}.`);
    }
    const flat = (val as any[]).flat(Infinity);
    return flat.map((item, idx) => {
        const num = typeof item === 'number' ? item : Number(item);
        if (!Number.isFinite(num)) {
            throw new Error(`Invalid non-finite value at index ${idx} in ${label}.`);
        }
        return num;
    });
}

export function toMatrix2D(val: unknown, label = 'matrix'): Matrix2D {
    if (val === undefined || val === null) {
        throw new Error(`Missing ${label} input.`);
    }

    if (typeof (val as any).toArray === 'function') {
        val = (val as any).toArray();
    }

    if (isArqueroTable(val)) {
        return dataframeToMatrix(val);
    }

    if (!Array.isArray(val)) {
        throw new Error(`Invalid ${label}: expected a 2D matrix or number array.`);
    }

    if (val.length === 0) {
        throw new Error(`Invalid ${label}: matrix cannot be empty.`);
    }

    if (typeof val[0] === 'number') {
        return [toNumericArray(val, label)];
    }

    const rows: Matrix2D = [];
    let expectedCols = -1;
    for (let r = 0; r < val.length; r++) {
        const row = val[r];
        if (!Array.isArray(row)) {
            throw new Error(`Invalid ${label}: mixed 1D/2D structure at row ${r}.`);
        }
        if (expectedCols === -1) {
            expectedCols = row.length;
            if (expectedCols === 0) {
                throw new Error(`Invalid ${label}: row ${r} is empty.`);
            }
        } else if (row.length !== expectedCols) {
            throw new Error(`Invalid ${label}: row ${r} has ${row.length} columns, expected ${expectedCols}.`);
        }
        rows.push(
            row.map((cell: any, c: number) => {
                const num = typeof cell === 'number' ? cell : Number(cell);
                if (!Number.isFinite(num)) {
                    throw new Error(`Invalid non-finite entry at (${r}, ${c}) in ${label}.`);
                }
                return num;
            })
        );
    }
    return rows;
}

export function dataframeToMatrix(table: any, columnsSpec?: string): Matrix2D {
    if (!isArqueroTable(table)) {
        throw new Error('Expected a valid Dataframe.');
    }
    const allCols: string[] = table.columnNames();
    const rows: Record<string, any>[] = table.objects();
    if (rows.length === 0) {
        throw new Error('Dataframe is empty.');
    }

    let selectedCols: string[];
    if (columnsSpec && columnsSpec.trim()) {
        selectedCols = columnsSpec.split(',').map((c) => c.trim()).filter(Boolean);
        for (const col of selectedCols) {
            if (!allCols.includes(col)) {
                throw new Error(`Column "${col}" not found in Dataframe. Available: ${allCols.join(', ')}`);
            }
        }
    } else {
        selectedCols = allCols.filter((col) =>
            rows.every((r) => typeof r[col] === 'number' && Number.isFinite(r[col]))
        );
    }

    if (selectedCols.length === 0) {
        throw new Error('No numeric columns found in Dataframe. Specify column names explicitly.');
    }

    return rows.map((row, rIdx) =>
        selectedCols.map((col) => {
            const num = typeof row[col] === 'number' ? row[col] : Number(row[col]);
            if (!Number.isFinite(num)) {
                throw new Error(`Non-numeric value in column "${col}" at row ${rIdx}.`);
            }
            return num;
        })
    );
}

export function parseMatrixText(raw: string): Matrix2D {
    const trimmed = raw.trim();
    if (!trimmed) {
        throw new Error('Matrix elements text is empty.');
    }

    if (trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed.replace(/;/g, ','));
        return toMatrix2D(parsed, 'elements');
    }

    const hasRowDelimiters = /[\n;]/.test(trimmed);
    if (hasRowDelimiters) {
        const rowStrings = trimmed
            .split(/[\n;]+/)
            .map((r) => r.trim())
            .filter(Boolean);

        const parsedRows = rowStrings.map((rowStr, rIdx) => {
            const tokens = rowStr.split(/[\s,]+/).filter(Boolean);
            return tokens.map((tok, cIdx) => {
                const num = Number(tok);
                if (!Number.isFinite(num)) {
                    throw new Error(`Invalid number "${tok}" at row ${rIdx + 1}, col ${cIdx + 1}.`);
                }
                return num;
            });
        });

        return toMatrix2D(parsedRows, 'elements');
    }

    const tokens = trimmed.split(/[\s,]+/).filter(Boolean);
    const nums = tokens.map((tok, idx) => {
        const num = Number(tok);
        if (!Number.isFinite(num)) {
            throw new Error(`Invalid number "${tok}" at index ${idx}.`);
        }
        return num;
    });
    return [nums];
}

export function unwrapMathResult(res: any): any {
    if (res && typeof res.toArray === 'function') {
        return res.toArray();
    }
    return res;
}

export function formatMatrixLatex(
    matrixInput: unknown,
    bracketStyle = 'bmatrix',
    precision = 4
): string {
    const mat = toMatrix2D(matrixInput, 'matrix');
    const env = ['bmatrix', 'pmatrix', 'vmatrix', 'Bmatrix', 'matrix'].includes(bracketStyle)
        ? bracketStyle
        : 'bmatrix';

    const formatCell = (n: number): string => {
        if (Number.isInteger(n)) return String(n);
        const factor = Math.pow(10, Math.max(0, Math.min(12, precision)));
        const rounded = Math.round(n * factor) / factor;
        return String(rounded);
    };

    const body = mat.map((row) => row.map(formatCell).join(' & ')).join(' \\\\ ');
    return `\\begin{${env}}${body}\\end{${env}}`;
}

export function computeRref(matrix: Matrix2D, tol = 1e-10): { rref: Matrix2D; rank: number } {
    const m = matrix.length;
    const n = matrix[0].length;
    const mat = matrix.map((row) => [...row]);

    let lead = 0;
    let rank = 0;
    for (let r = 0; r < m; r++) {
        if (lead >= n) break;
        let i = r;
        while (Math.abs(mat[i][lead]) <= tol) {
            i++;
            if (i === m) {
                i = r;
                lead++;
                if (lead === n) {
                    return { rref: cleanNearZero(mat, tol), rank };
                }
            }
        }

        [mat[i], mat[r]] = [mat[r], mat[i]];
        const pivot = mat[r][lead];
        for (let j = 0; j < n; j++) {
            mat[r][j] /= pivot;
        }
        for (let k = 0; k < m; k++) {
            if (k !== r) {
                const factor = mat[k][lead];
                if (Math.abs(factor) > tol) {
                    for (let j = 0; j < n; j++) {
                        mat[k][j] -= factor * mat[r][j];
                    }
                }
            }
        }
        lead++;
        rank++;
    }

    return { rref: cleanNearZero(mat, tol), rank };
}

function cleanNearZero(mat: Matrix2D, tol: number): Matrix2D {
    return mat.map((row) => row.map((v) => (Math.abs(v) <= tol ? 0 : v)));
}

export function computeCholesky(matrix: Matrix2D, tol = 1e-10): Matrix2D {
    const n = matrix.length;
    if (n !== matrix[0].length) {
        throw new Error(`Cholesky decomposition requires a square matrix (got ${n}x${matrix[0].length}).`);
    }
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            if (Math.abs(matrix[i][j] - matrix[j][i]) > tol) {
                throw new Error('Cholesky decomposition requires a symmetric matrix.');
            }
        }
    }

    const L: Matrix2D = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let i = 0; i < n; i++) {
        for (let j = 0; j <= i; j++) {
            let sum = 0;
            for (let k = 0; k < j; k++) {
                sum += L[i][k] * L[j][k];
            }
            if (i === j) {
                const diag = matrix[i][i] - sum;
                if (diag <= 0) {
                    throw new Error('Matrix is not positive definite for Cholesky decomposition.');
                }
                L[i][j] = Math.sqrt(diag);
            } else {
                L[i][j] = (matrix[i][j] - sum) / L[j][j];
            }
        }
    }
    return L;
}

export function computeMatrixRank(matrix: Matrix2D, tol = 1e-9): number {
    return computeRref(matrix, tol).rank;
}

export function computeConditionNumber(matrix: Matrix2D): number {
    if (matrix.length !== matrix[0].length) {
        throw new Error('Condition number requires a square matrix.');
    }
    const det = Number(math.det(matrix));
    if (Math.abs(det) < 1e-12) {
        return Infinity;
    }
    const inv = unwrapMathResult(math.inv(matrix)) as Matrix2D;
    const normA = Number(math.norm(matrix, 'fro'));
    const normInv = Number(math.norm(inv, 'fro'));
    return normA * normInv;
}
