# Mobile Scanner V2 Verification Walkthrough

## 1. Setup & Pre-requisites

1.  **Run Migration**: Ensure the `scan_logs` table exists.
    *   Found in: `MOBILE_SCANNER_V2_MIGRATION.sql`
    *   Run this SQL in the Supabase SQL Editor.
2.  **Access**: Mobile Scanner is available in the Sidebar under "Tiện ích".

## 2. Test Case: Scanning Internal Product
*Goal: Verify legacy behavior still works.*

1.  Scan a QR code containing **exactly** a SKU or Lot No that exists in `printing_products`.
2.  **Expectation**:
    *   Status "Analyzing Data..." appears briefly.
    *   **Comparison Dialog** opens showing "Dữ liệu khớp hoàn toàn" (Green).
    *   Both "External" and "System" columns show identical data.
3.  Click **"Xác nhận & In"**.
    *   Dialog closes.
    *   Product details and Preview appear.
    *   "Print Label" works.

## 3. Test Case: Scanning External JSON Data
*Goal: Verify parser and comparison logic.*

1.  Generate a QR code with this JSON content:
    ```json
    {"sku": "TEST-EXT-01", "lot": "L123", "qty": 100, "vendor": "Samsung"}
    ```
2.  Scan this code.
3.  **Expectation**:
    *   **Comparison Dialog** opens.
    *   If `TEST-EXT-01` exists in DB: Shows comparison (Orange if qty differs).
    *   If `TEST-EXT-01` does NOT exist: Shows "Phát hiện sản phẩm mới" (Blue).
    *   "Metadata" section shows the raw JSON.
4.  Click **"Tạo QR theo chuẩn nội bộ"**.
    *   System creates a temporary product record for printing.
    *   Preview shows the standardized internal label.

## 4. Test Case: Scanning Key-Value String
*Goal: Verify text parser.*

1.  Scan text: `SKU: ABC-123 | LOT: 999 | EXP: 2025-12-31`
2.  **Expectation**:
    *   Parser correctly extracts SKU (`ABC-123`) and Lot (`999`).
    *   Expiry date is shown in the dialog.
    *   Comparison UI functions as expected.

## 4.5 Test Case: Name - Quantity Pattern
*Goal: Verify specific user request pattern "Name - Quantity"*

1.  Generate QR: `YAMATACHI D190 - 7`
2.  Scan this code.
3.  **Expectation**:
    *   Parser extracts:
        *   Product Name: `YAMATACHI D190`
        *   Quantity: `7`
    *   **Smart Lookup**: System searches for product matching "YAMATACHI D190".
        *   If stored as "YAMATACHI trơn D190", it might NOT match with simple ILIKE `%YAMATACHI D190%` because of the extra word "trơn".
        *   *Note: For strict parsing, the input must be a substring of the system name. "YAMATACHI" would match.*
    *   **Correction**: Since `YAMATACHI D190` is NOT a substring of `YAMATACHI trơn D190`, the standard fuzzy search might fail.
    *   **Best Practice**: Ensure the QR text is a substring, OR use separate keywords.
    *   **Result**: Dialog opens. If not found, shows as "New External Product". You can then "Create" it.

## 4.6 Test Case: Complex Import/Export Label
*Goal: Verify extensive trade fields parsing (NSX, HSD, PO, Net Weight, Origin)*

1.  Generate Text QR:
    ```text
    SKU: SAMSUNG-TV-55 | Name: Samsung TV 55 inch 4K
    PO: PO-2024-001 | INV: INV-9988
    NSX: 2024-01-01 | HSD: 2030-01-01
    ORG: Vietnam | NW: 15kg | GW: 18kg
    SN: S/N-123456789
    ```
2.  Scan this code.
3.  **Expectation**:
    *   **Comparison Dialog** shows a long list of fields.
    *   **Mapped Correctly**:
        *   `NSX` -> Production Date
        *   `HSD` -> Expiry Date
        *   `ORG` -> Origin
        *   `NW/GW` -> Weight
        *   `PO` -> PO Order
    *   System gracefully handles fields that don't exist in `printing_products` (shows as "New" or "Extra Info").

## 5. View Logs (Optional)
1.  Check Supabase `scan_logs` table.
2.  **Verify**: New row created with `raw_content` matching your scan and `parsed_data` containing the extracted JSON.
