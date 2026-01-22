
// Type definition to mock the import
interface ExtractedData {
    raw: string;
    sku?: string;
    lot_no?: string;
    product_name?: string;
    quantity?: number;
    metadata?: any;
    unit?: string;
    expiry_date?: string;
    production_date?: string;
    vendor?: string;
    origin?: string;
    packaging_spec?: string;
    po_number?: string;
    weight?: string;
}

class QRParser {
    static parse(raw: string): ExtractedData {
        const result: ExtractedData = {
            raw: raw,
            metadata: {}
        };

        const trimmed = raw.trim();

        // 2. Custom Format: Pipe Separator as strict "Name|Lot" or "Code|Lot"
        if (trimmed.includes('|')) {
            const parts = trimmed.split('|');
            const possibleLot = parts[parts.length - 1].trim();
            const possibleName = parts.slice(0, parts.length - 1).join(' ').trim();
            if (possibleLot && possibleName) {
                return {
                    raw,
                    product_name: possibleName,
                    sku: possibleName,
                    lot_no: possibleLot,
                    metadata: { search_key: possibleName }
                };
            }
        }

        // 2a. New Custom Format: "Name Qty [Invoice]" OR "Name - Qty [Invoice]"
        const nameQtyBracketMatch = trimmed.match(/^(.+?)(?:\s+[-–—]\s+|\s+)([0-9\.]+)\s*\[(.+)\]$/);
        if (nameQtyBracketMatch) {
            const qty = parseFloat(nameQtyBracketMatch[2]);
            if (!isNaN(qty)) {
                return {
                    raw,
                    product_name: nameQtyBracketMatch[1].trim(),
                    quantity: qty,
                    metadata: {
                        search_key: nameQtyBracketMatch[1].trim(),
                        invoice_no: nameQtyBracketMatch[3].trim()
                    }
                };
            }
        }

        // 2b. Custom Format B: "TAKA B36 - 150" (Name - Qty)
        const nameQtyMatch = trimmed.match(/^(.+)\s*[-–—]\s*([0-9\.]+)$/);
        if (nameQtyMatch) {
            const valStr = nameQtyMatch[2];
            const val = parseFloat(valStr);
            if (!isNaN(val)) {
                if (val > 10000 && !valStr.includes('.')) {
                    return {
                        raw,
                        product_name: nameQtyMatch[1].trim(),
                        lot_no: valStr,
                        metadata: { search_key: nameQtyMatch[1].trim() }
                    };
                }
                return {
                    raw,
                    product_name: nameQtyMatch[1].trim(),
                    quantity: val,
                    metadata: { search_key: nameQtyMatch[1].trim() }
                };
            }
        }

        // Fallback
        if (raw.length < 30 && !raw.includes(' ') && !raw.includes('\n')) {
            result.sku = raw;
        }

        return result;
    }
}

const testCases = [
    "ITEM|LOT123",                    // QR1 Standard
    "NAME - 100",                     // QR2 Standard
    "NAME - 100[INV123]",             // QR2 with Hyphen + Bracket
    "NAME 100[INV123]",               // QR2 with Space + Bracket
    "NAME 100 [INV123]"               // QR2 with Space + Bracket + Space
];

console.log("--- Testing QR Parser Logic (Hyphen Update) ---");

testCases.forEach(raw => {
    console.log(`\nInput: "${raw}"`);
    const result = QRParser.parse(raw);
    console.log("Output:", JSON.stringify(result, null, 2));
});
