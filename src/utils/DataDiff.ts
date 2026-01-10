import { ExtractedData, ComparisonResult } from "@/types/mobileScanner";
import { Product } from "@/types/printing";

export class DataDiff {
    static compare(external: ExtractedData, internal: Product | null): ComparisonResult[] {
        const results: ComparisonResult[] = [];

        // Helper to add result
        const add = (
            field: string,
            label: string,
            extVal: any,
            intVal: any
        ) => {
            let status: ComparisonResult['status'] = 'match';

            if (!internal) {
                status = 'missing_in_system';
            } else if (!extVal && intVal) {
                status = 'missing_in_external';
            } else if (extVal && !intVal) {
                status = 'missing_in_system';
            } else if (String(extVal).trim().toLowerCase() !== String(intVal).trim().toLowerCase()) {
                status = 'mismatch';
            }

            results.push({ field, label, externalValue: extVal, systemValue: intVal, status });
        };

        add('sku', 'Mã SKU', external.sku, internal?.sku);
        add('lot_no', 'Số Lot', external.lot_no, internal?.lot_no);
        add('product_name', 'Tên sản phẩm', external.product_name, internal?.product_name);
        // Note: internal product might not have expiry/quantity directly on the main table depending on schema, 
        // but let's assume valid comparison fields or fallback to undefined.
        // If internal model doesn't have these, we just show external value.

        // For Quantity, strict comparison might not be needed if internal is "stock", but let's show it.
        add('quantity', 'Số lượng', external.quantity, internal?.stock_qty);
        add('expiry_date', 'Hạn sử dụng', external.expiry_date, internal?.expiry_date);
        add('production_date', 'Ngày sản xuất', external.production_date, internal?.production_date);
        add('vendor', 'Nhà cung cấp', external.vendor, internal?.vendor);
        add('origin', 'Xuất xứ', external.origin, internal?.origin);
        add('unit', 'Đơn vị tính', external.unit, internal?.unit);

        // Fields that might not exist in simple Internal Product yet, but we show them
        if (external.serial_no) add('serial_no', 'Serial No (S/N)', external.serial_no, undefined);
        if (external.po_number) add('po_number', 'PO Order', external.po_number, undefined);
        if (external.weight) add('weight', 'Trọng lượng', external.weight, undefined);
        if (external.packaging_spec) add('packaging_spec', 'Qui cách', external.packaging_spec, undefined); // Note: Map to internal if available

        return results;
    }
}
