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
            // Not JSON
        }

        const trimmed = raw.trim();

        // 2. Custom Format A: "TAKA A44 - 186 [N250306K7]" (Name - Qty [Lot])
        // Regex: Name <Hyphen> Qty <Bracket> Lot <Close Bracket>
        const nameQtyLotMatch = trimmed.match(/^(.+?)\s*[-–—]\s*([0-9\.]+)\s*\[(.+)\]$/);
        if (nameQtyLotMatch) {
            const qty = parseFloat(nameQtyLotMatch[2]);
            if (!isNaN(qty)) {
                return {
                    raw,
                    product_name: nameQtyLotMatch[1].trim(),
                    quantity: qty,
                    // lot_no: nameQtyLotMatch[3].trim(), // DISABLED per user request
                    metadata: { search_key: nameQtyLotMatch[1].trim() }
                };
            }
        }

        // 2b. Custom Format B: "TAKA B36 - 150" (Name - Qty)
        // Rule: Quantity is the number at the end, separated by "-", counting from right.
        // Regex: Greedy capture (.+) until the LAST separator (hyphen, en-dash, em-dash).
        const nameQtyMatch = trimmed.match(/^(.+)\s*[-–—]\s*([0-9\.]+)$/);
        if (nameQtyMatch) {
            const qty = parseFloat(nameQtyMatch[2]);
            if (!isNaN(qty)) {
                return {
                    raw,
                    product_name: nameQtyMatch[1].trim(), // "TAKA B36"
                    quantity: qty,
                    metadata: { search_key: nameQtyMatch[1].trim() }
                };
            }
        }

        // 2b. Custom Format C: "IV - N250809K20" (Code - Lot)
        // Regex: Alphanum Code <Space><Hyphen><Space> Alphanum Lot
        // Priority: Lower than "Name - Digits" (Qty) above, so we check this AFTER.
        const codeLotMatch = trimmed.match(/^([a-zA-Z0-9\.]+)\s+-\s+([a-zA-Z0-9\.\-]+)$/);
        if (codeLotMatch) {
            return {
                raw,
                sku: codeLotMatch[1].trim(),
                lot_no: codeLotMatch[2].trim()
            };
        }

        // 3a. Custom Format: "Code|Name|Qty" or "Code - Name - Qty"
        // Heuristic: 3 parts
        const parts = raw.split(/\||\s+-\s+/);
        if (parts.length >= 3) {
            // Assume Order: Code | Name | Qty
            // Check if last part is a number
            const lastPart = parts[parts.length - 1].trim();
            const qty = parseFloat(lastPart);

            if (!isNaN(qty)) {
                return {
                    raw,
                    sku: parts[0].trim(),
                    product_name: parts.slice(1, parts.length - 1).join(' ').trim(),
                    quantity: qty,
                    metadata: { search_key: parts[1].trim() } // Use name as search key too
                };
            }
        }

        // 3b. Custom Format B: "CR.BT.036.TA|232425" (Prefix|Lot)
        // Regex: Any chars <Pipe> Digits/Chars (Lot)
        // Heuristic: If it contains exactly one pipe and the second part looks like a Lot (alphanum)
        if (trimmed.includes('|')) {
            const parts = trimmed.split('|');
            if (parts.length === 2) {
                // If 2nd part is the lot (e.g. 232425) - usually digits or short alphanumeric
                // And first part is long (SKU)
                return {
                    raw,
                    lot_no: parts[1].trim(),
                    // Maybe the first part is a product code? User didn't specify usage, but we store it.
                    // If first part looks like SKU?
                    sku: parts[0].trim().length > 3 ? parts[0].trim() : undefined,
                    metadata: { prefix: parts[0].trim() }
                };
            }
        }

        // 4. Try Key-Value pairs (e.g., "SKU: 123 | LOT: ABC")
        if (raw.includes(':') || raw.includes('=')) {
            return this.parseKeyValue(raw);
        }

        // 5. Strategy: Generalized Loose Pattern
        const looseMatch = raw.match(/^(.+?)(?:\s+[\-\|\/]\s+|\s{2,})([0-9.]{1,10})(?:\s*([a-zA-Z\s]{1,10}))?$/);
        if (looseMatch) {
            const qty = parseFloat(looseMatch[2]);
            if (!isNaN(qty)) {
                result.product_name = looseMatch[1].trim();
                result.quantity = qty;
                if (looseMatch[3]) result.unit = looseMatch[3].trim();

                // Ensure metadata object exists
                if (!result.metadata) result.metadata = {};
                result.metadata.search_key = result.product_name;

                return result;
            }
        }

        // 6. Handle Newline Separated (Common in Label Printers)
        // Format: "Name \n Lot" or "Code \n Lot"
        if (raw.includes('\n')) {
            const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
            if (lines.length === 2) {
                const [first, second] = lines;
                // Heuristic: Second line is digits/alphanum (Lot)
                if (second.length < 20 && /^[a-zA-Z0-9\.\-]+$/.test(second)) {
                    // Check if second looks like Qty (small number)
                    const qty = parseFloat(second);
                    if (!isNaN(qty) && qty < 1000 && String(qty) === second) {
                        return {
                            raw,
                            product_name: first,
                            quantity: qty,
                            metadata: { search_key: first }
                        };
                    }
                    // Otherwise treat as Lot
                    return {
                        raw,
                        product_name: first, // Assume first is name
                        lot_no: second,
                        metadata: { search_key: first }
                    };
                }
            }
        }

        // 7. Fallback: Treat as single SKU or Lot if short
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
        const chunks = raw.split(/[\n|;]+/);

        chunks.forEach(chunk => {
            const separator = chunk.includes(':') ? ':' : chunk.includes('=') ? '=' : null;
            if (!separator) return;

            const [key, ...valParts] = chunk.split(separator);
            const cleanKey = key.trim().toLowerCase();
            const value = valParts.join(separator).trim();

            if (!cleanKey || !value) return;

            // Mapping Logic
            if (['sku', 'item', 'code', 'ma'].some(k => cleanKey.includes(k))) data.sku = value;
            else if (['lot', 'batch', 'lo'].some(k => cleanKey.includes(k))) data.lot_no = value;
            else if (['name', 'desc', 'ten'].some(k => cleanKey.includes(k))) data.product_name = value;
            else if (['exp', 'date', 'hsd', 'han'].some(k => cleanKey.includes(k))) data.expiry_date = value;
            else if (['mfg', 'pr', 'nsx'].some(k => cleanKey.includes(k))) data.production_date = value;
            else if (['qty', 'quant', 'soluong', 'sl'].some(k => cleanKey === k || cleanKey.endsWith(k))) data.quantity = parseFloat(value) || undefined;
            else if (['unit', 'dvt', 'don vi'].some(k => cleanKey.includes(k))) data.unit = value;
            else if (['qc', 'qui cach', 'quy cach', 'spec', 'pack'].some(k => cleanKey.includes(k))) data.packaging_spec = value;
            else if (['po', 'order'].some(k => cleanKey.includes(k))) data.po_number = value;
            else if (['vendor', 'supp', 'ncc'].some(k => cleanKey.includes(k))) data.vendor = value;
            else if (['origin', 'org', 'made', 'xuat'].some(k => cleanKey.includes(k))) data.origin = value;
            else if (['weight', 'gw', 'nw', 'kg'].some(k => cleanKey.includes(k))) data.weight = value;
            else data.metadata![cleanKey] = value;
        });

        return data;
    }
}
