import { ExtractedData } from "@/types/mobileScanner";

export class QRParser {
    static parse(raw: string): ExtractedData {
        const result: ExtractedData = {
            raw: raw,
            metadata: {}
        };

        // 1. Try JSON parsing
        try {
            const json = JSON.parse(raw);
            return this.mapJsonToData(json, raw);
        } catch (e) {
            // Not JSON, continue
        }

        // 2. Try Key-Value pairs (e.g., "SKU: 123 | LOT: ABC")
        if (raw.includes(':') || raw.includes('=')) {
            return this.parseKeyValue(raw);
        }

        // 3. Strategy: Generalized Loose Pattern (Name <separator> Quantity <optional unit>)
        // Supports separators: " - ", " | ", " / ", or double spaces
        // Captures: 1=Name, 2=Qty, 3=Unit(optional)
        const looseMatch = raw.match(/^(.+?)(?:\s+[\-\|\/]\s+|\s{2,})([0-9.]{1,10})(?:\s*([a-zA-Z\s]{1,10}))?$/);
        if (looseMatch) {
            // Validate: capture 2 looks like a number
            const qty = parseFloat(looseMatch[2]);
            if (!isNaN(qty)) {
                result.product_name = looseMatch[1].trim();
                result.quantity = qty;
                if (looseMatch[3]) result.unit = looseMatch[3].trim();
                return result;
            }
        }

        // 4. Fallback: Treat as single SKU or Lot if short
        if (raw.length < 30 && !raw.includes(' ') && !raw.includes('\n')) {
            result.sku = raw;
        }

        return result;
    }

    private static mapJsonToData(json: any, raw: string): ExtractedData {
        return {
            raw: raw,
            sku: json.sku || json.SKU || json.item_code || json.product_id || json.ma_hang,
            lot_no: json.lot || json.LOT || json.batch || json.lot_no || json.so_lo,
            product_name: json.name || json.product_name || json.description || json.ten_hang,
            expiry_date: json.exp || json.expiry || json.expiry_date || json.expire_date || json.hsd,
            production_date: json.mfg || json.production_date || json.nsx,
            quantity: json.qty || json.quantity || json.amount || json.sl || json.so_luong,
            unit: json.unit || json.uom || json.dvt,
            vendor: json.vendor || json.supplier || json.ncc,
            origin: json.origin || json.org || json.country || json.made_in || json.co,
            packaging_spec: json.spec || json.pack || json.qc || json.qui_cach,
            metadata: json
        };
    }

    private static parseKeyValue(raw: string): ExtractedData {
        const data: ExtractedData = { raw, metadata: {} };

        // Generalized Regex for "Key: Value" or "Key=Value"
        // Captures (Key)(Separator)(Value) but stops before the next Key-like pattern
        // This is safer than splitting by specific chars which might appear in value

        // 1. First, split by obvious "Row" delimiters if they exist (Newline, Pipe, Semicolon)
        // This helps isolate key-value pairs
        const chunks = raw.split(/[\n|;]+/);

        chunks.forEach(chunk => {
            // 2. For each chunk, allow comma separation if it looks like distinct fields matching "Key:Val" pattern
            // But be careful not to split "Name: A, B, C"

            // Heuristic section processing
            const separator = chunk.includes(':') ? ':' : chunk.includes('=') ? '=' : null;
            if (!separator) return;

            const [key, ...valParts] = chunk.split(separator);
            const cleanKey = key.trim().toLowerCase();
            const value = valParts.join(separator).trim();

            if (!cleanKey || !value) return;

            // Mapping Logic (Generalized)
            if (['sku', 'item', 'code', 'ma'].some(k => cleanKey.includes(k))) data.sku = value;
            else if (['lot', 'batch', 'lo'].some(k => cleanKey.includes(k))) data.lot_no = value;
            else if (['name', 'desc', 'ten'].some(k => cleanKey.includes(k))) data.product_name = value;

            // Dates
            else if (['exp', 'date', 'hsd', 'han'].some(k => cleanKey.includes(k))) data.expiry_date = value;
            else if (['mfg', 'pr', 'nsx'].some(k => cleanKey.includes(k))) data.production_date = value;

            // Qty/Unit
            else if (['qty', 'quant', 'soluong', 'sl'].some(k => cleanKey === k || cleanKey.endsWith(k))) data.quantity = parseFloat(value) || undefined;
            else if (['unit', 'dvt', 'don vi'].some(k => cleanKey.includes(k))) data.unit = value;

            // Trade
            else if (['qc', 'qui cach', 'quy cach', 'spec', 'pack'].some(k => cleanKey.includes(k))) data.packaging_spec = value;
            else if (['po', 'order'].some(k => cleanKey.includes(k))) data.po_number = value;
            else if (['vendor', 'supp', 'ncc'].some(k => cleanKey.includes(k))) data.vendor = value;
            else if (['origin', 'org', 'made', 'xuat'].some(k => cleanKey.includes(k))) data.origin = value;
            else if (['weight', 'gw', 'nw', 'kg'].some(k => cleanKey.includes(k))) data.weight = value;

            // Fallback
            else data.metadata![cleanKey] = value;
        });

        return data;
    }
}
