import * as aq from 'arquero';

function sanitizeTable(table: any): any {
    if (!table || typeof table.numRows !== 'function') return table;
    if (
        table.numCols() === 2 &&
        table.columnNames()[0] === 'key' &&
        table.columnNames()[1] === 'value' &&
        table.numRows() > 0 &&
        Array.isArray(table.get('value', 0))
    ) {
        try {
            const colMap: Record<string, any[]> = {};
            const colNames: string[] = [];
            const n = table.numRows();
            for (let i = 0; i < n; i++) {
                const k = String(table.get('key', i));
                const v = table.get('value', i);
                colMap[k] = Array.isArray(v) ? v : [v];
                colNames.push(k);
            }
            return aq.table(colMap, colNames);
        } catch {
            return table;
        }
    }
    return table;
}

export function deserializeDataframeInputs(obj: any): any {
    if (!obj) return obj;
    if (obj.__arqueroData) {
        const table = Array.isArray(obj.__arqueroData)
            ? aq.from(obj.__arqueroData, obj.columns)
            : aq.table(obj.__arqueroData, obj.columns);
        return sanitizeTable(table);
    }
    if (Array.isArray(obj)) return obj.map(deserializeDataframeInputs);
    if (typeof obj === 'object') {
        const res: Record<string, any> = {};
        for (const k in obj) {
            res[k] = deserializeDataframeInputs(obj[k]);
        }
        return res;
    }
    return obj;
}

export function serializeDataframeOutputs(obj: any): any {
    if (!obj) return obj;
    if (typeof obj.numRows === 'function' && typeof obj.columnNames === 'function') {
        return { __arqueroData: obj.objects(), columns: obj.columnNames() };
    }
    if (Array.isArray(obj)) return obj.map(serializeDataframeOutputs);
    if (typeof obj === 'object') {
        const res: Record<string, any> = {};
        for (const k in obj) {
            res[k] = serializeDataframeOutputs(obj[k]);
        }
        return res;
    }
    return obj;
}

export function isArqueroTable(val: any): boolean {
    return Boolean(val && typeof val.numRows === 'function' && typeof val.objects === 'function');
}

export function tableFromColumns(columns: Record<string, any[]>, columnOrder?: string[]): any {
    return aq.table(columns, columnOrder);
}

export function tableFromRows(rows: Record<string, any>[], columnOrder?: string[]): any {
    if (rows.length === 0) {
        const emptyCols: Record<string, any[]> = {};
        for (const c of columnOrder || []) {
            emptyCols[c] = [];
        }
        return aq.table(emptyCols, columnOrder);
    }
    return aq.from(rows, columnOrder);
}
