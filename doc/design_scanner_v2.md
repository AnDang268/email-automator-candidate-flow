# Mobile Scanner V2: External Data Integration & High Performance Design

## 1. Problem Definition
The current system assumes scanned QR codes directly match internal formats. The requirement is to handle **external** (third-party) QR codes which contain much more data (metadata, vendor info, etc.) than the internal system usage. The system must:
1.  Scan raw external data.
2.  Parse and extract relevant fields (SKU, Lot, Dates, etc.).
3.  **Compare** with internal system data.
4.  Standardize the data into the internal QR format.
5.  Support high concurrency (many users scanning simultaneously).

## 2. Technical Architecture

### 2.1 Backend (Supabase & Postgres)

**Tables:**
1.  **`scan_logs` (New)**:
    -   High-performance write-heavy table for audit and analytics.
    -   Fields: `id`, `user_id`, `raw_content` (Text), `parsed_json` (JSONB), `status` (matched/unmatched), `created_at`.
    -   *Partitioning:* Consider partitioning by month if volume is massive (>100k scans/day).

2.  **`external_qr_rules` (New - Optional)**:
    -   Stores regex or parsing rules for known vendor formats.
    -   Fields: `vendor_name`, `regex_pattern`, `field_mapping` (JSONB).

3.  **Performance Optimizations:**
    -   **Indexes:** `sku`, `lot_no` on `printing_products` (B-Tree).
    -   **RPC Function:** `process_scan_result(raw_text)`
        -   Instead of multiple round trips, send raw text to a Postgres functions.
        -   The Logic:
            1.  Log the scan to `scan_logs`.
            2.  Perform fuzzy search or exact match against `printing_products`.
            3.  Return composite object: `{ match_status, internal_product_data, diff_report }`.

### 2.2 Frontend (React & Logic)

**Data Flow:**
1.  **Scanner Component:** Captures `raw_string`.
2.  **Parser Engine:**
    -   Tries to detect format (JSON, XML, or Delimiter-separated).
    -   Extracts potential keys (`SKU`, `LOT`, `EXP_DATE`).
3.  **Comparator UI:**
    -   Displays a "Split View":
        -   *Left:* Extracted External Data.
        -   *Right:* System Data (if match found) OR "New Entry" form (pre-filled from Left).
    -   Highlights discrepancies (e.g., External says Expire Date is X, System says Y).
4.  **Action:** user confirms the "System of Record" values -> Generates standard internal QR.

**UI Components:**
-   `ScannerView`: Camera interface.
-   `DataComparisonView`: The core new interface. Interactive diff component.
-   `QRGeneratorPreview`: Renders the final standardized label.

### 2.3 Performance Strategy (Concurrency)

-   **Optimistic UI:** Don't block the UI while waiting for the log to write. Fire-and-forget the log entry, await the lookup validation.
-   **Debouncing:** Ensure the scanner doesn't fire 10 requests per second while hovering over the same code.
-   **Connection Pooling:** Supabase handles this via Supavisor, but we ensure our queries are efficient (limit selections, use indexes).
-   **Caching:** Cache `external_qr_rules` on the client (React Query) to avoid fetching rules on every scan.

## 3. Implementation Steps

### Phase 1: Database Layer
1.  Create `scan_logs` table.
2.  Index optimization for `printing_products`.
3.  (Optional) Create `process_scan` RPC function if round-trip latency > 200ms.

### Phase 2: Frontend Logic (Parser)
1.  Implement a `QRParser` utility class.
    -   Methods: `parse(raw: string): ParsedData`.
    -   Support generic "Key: Value" extraction.
2.  Implement `DataDiff` logic.

### Phase 3: UI Implementation
1.  Revamp `MobileScannerPage.tsx`.
2.  Add `ComparisonDialog` to handle the flow between Scan -> Print.

### Phase 4: Stress Testing
1.  Simulate multiple concurrent writes to `scan_logs`.

## 4. Proposed Data Structure for Review

### `scan_logs` Schema
```sql
create table scan_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id),
  raw_content text not null,
  parsed_data jsonb, -- e.g. {"sku": "ABC", "lot": "123"}
  matched_product_id uuid references printing_products(id),
  created_at timestamptz default now()
);
-- Index for analytics
create index idx_scan_logs_created_at on scan_logs(created_at);
```

### UI Mockup (Mental Model)
[ Scanner View ] -> (Scan) -> [ Loading Analysis... ]
-> [ Comparison View ]
   -----------------------------------
   | EXTERNAL (Source) | SYSTEM (Dest)|
   | SKU: VR-999-EXT   | SKU: VR-999  |  <-- (User selects VR-999)
   | Qty: 1000         | Stock: 50    |
   | Vendor: Samsung   | N/A          |
   -----------------------------------
   [ Create Standard QR ] -> [ Print ]

## 5. Detailed Data Model (General Trade Support)
To support diverse industries (Retail, Import/Export, Manufacturing), the scanner extracts the following usage fields:

### Core Identity
*   **SKU** (`sku`, `item`, `code`, `ma`)
*   **Product Name** (`name`, `desc`, `ten`)
*   **Quantity** (`qty`, `sl`, `amount`) containing numeric values.
*   **Unit** (`unit`, `dvt`, `don vi`)

### Traceability
*   **Lot No** (`lot`, `batch`, `lo`)
*   **Serial No** (`sn`, `serial`)
*   **Expiry Date** (`exp`, `hsd`)
*   **Production Date** (`mfg`, `nsx`)

### Commercial & Logistics
*   **PO Number** (`po`, `order`)
*   **Vendor** (`vendor`, `ncc`)
*   **Origin** (`origin`, `made in`, `xuat xu`)
*   **Packaging Spec** (`spec`, `qc`, `qui cach`)
*   **Weight** (`weight`, `gw`, `nw`)

## 6. Smart Parsing Logic (Algorithm)
The `QRParser` class implements a fallback strategy to handle unstructured external data:

1.  **JSON Strategy**: Tries `JSON.parse()`. Ideal for internal or app-generated QRs.
2.  **Key-Value Strategy (Regex)**:
    *   Splits text by major delimiters (`Newline`, `|`, `;`).
    *   Within chunks, identifies `Key: Value` or `Key=Value` patterns.
    *   Maps keywords (EN/VN) to the Unified Data Model above.
3.  **Loose Pattern Strategy**:
    *   Detects `Name - Quantity - Unit` patterns (e.g., "YAMATACHI D190 - 7 pcs").
    *   Handles separators: ` - `, ` | `, ` / `, or double spaces.
4.  **Fallback**:
    *   If short code (<30 chars), treats as **SKU**.
