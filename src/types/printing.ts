
import { FilterValue } from "@/components/ui/column-filter";

export interface Product {
    id: string;
    sku: string | null;
    product_name: string | null;
    product_group: string | null;
    lot_no: string | null;
    warehouse: string | null;
    note: string | null;
    stock_qty: number | null;
    print_qty: number | null;
    printed_at: string | null;
    unit: string | null;
    expiry_date: string | null;
    status: string | null;
    import_idx: number | null;
    created_at: string | null;
    updated_at?: string | null;
    production_date?: string | null;
    vendor?: string | null;
    origin?: string | null;
    // New Trade Fields
    po_number?: string | null;
    packaging_spec?: string | null;
    weight?: string | null;
    serial_no?: string | null;
}

export type ColumnFilterState = {
    id: string;
    value: unknown;
} | Record<string, FilterValue | null>;

export interface QRConfig {
    contentFields: string[];
    displayFields: string[];
    separator: string;
    marginTop: number;
    marginBottom: number;
    labelHeight: number;
    labelWidth: number;
    paperWidth: string;
    horizontalGap: number;
    verticalGap: number;
    qrSize?: number;
    verticalAlign?: 'start' | 'center' | 'end';
    textAlign?: 'left' | 'center' | 'right';
    fontSizeScale?: number;
    maxLines?: number;
    displayTextFontSize?: number;
}
