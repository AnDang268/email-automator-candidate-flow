export interface ExtractedData {
    raw: string;
    // Core Product Info
    sku?: string;
    product_name?: string;
    quantity?: number;
    unit?: string;

    // Traceability
    lot_no?: string;
    serial_no?: string; // S/N
    batch_no?: string;

    // Dates
    expiry_date?: string; // HSD
    production_date?: string; // NSX
    receipt_date?: string;

    // Commercial & Logistics
    po_number?: string; // Purchase Order
    invoice_no?: string;
    vendor?: string;
    origin?: string; // CO/CQ Country
    location?: string; // Warehouse Bin/Loc

    // Physical Specs
    packaging_spec?: string; // Qui cách
    weight?: string; // Net/Gross Weight
    dimensions?: string; // Volume/CBM

    // General
    metadata?: Record<string, any>;
    note?: string;
}

export interface ComparisonResult {
    field: string;
    label: string;
    externalValue: string | number | undefined;
    systemValue: string | number | undefined;
    status: 'match' | 'mismatch' | 'missing_in_system' | 'missing_in_external';
}

export type ScanStatus = 'scanning' | 'analyzing' | 'comparing' | 'success' | 'error';
