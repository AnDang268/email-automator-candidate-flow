# QR Label Printing Module: Feature & Technical Documentation

## 1. Feature Description (Mô tả tính năng)

### Overview
This module facilitates the bulk printing of **50x50mm QR labels** for products, designed for the manufacturing and retail sectors. It supports comprehensive traceability data (Lot, NSX, HSD, etc.) and allows dynamic configuration of QR code content.

### Key Capabilities
*   **Data Import**:
    *   **Excel/CSV Import**: Automatically maps columns for Product Code, Name, Lot, Qty, NSX, HSD, Vendor, Attributes, etc.
    *   **Manual Entry**: Built-in dialog form for creating individual labels without a file.
*   **Print Queue**: Centralized queue shared across the network (LAN compatible), allowing multiple users to submit and print jobs.
*   **QR Content Builder**: Dynamic UI allowing users to select which data fields are encoded into the QR string (e.g., `Code|Lot|NSX` or `Code|Serial`).
*   **Standardized Layout**:
    *   Optimized for 50x50mm thermal labels.
    *   Supports 2-up (2 labels per row) printing on Xprinter devices.
    *   Displays Product Name, QR Code, and Traceability Details (Lot, Dates, Vendor) clearly.

---

## 2. Technical Design Specification (Thiết kế kỹ thuật)

### 2.1 Database Schema
**Table Name**: `Print_Label_Queue`
*   Stores the temporary list of items waiting to be printed.

| Column Name | Data Type | Description |
| :--- | :--- | :--- |
| `id` | `Integer` (PK) | Unique Identifier (Auto-increment) |
| `product_code` | `NVARCHAR(50)` | Product Code (Mã hàng) |
| `product_name` | `NVARCHAR(255)` | Product Name (Tên hàng) |
| `lot_no` | `NVARCHAR(50)` | Lot Number |
| `print_qty` | `Integer` | Quantity to print (Default: 1) |
| `vendor_name` | `NVARCHAR(255)` | Vendor Name (Nhà cung cấp) |
| `origin` | `NVARCHAR(255)` | Origin/Address (Xuất xứ/Địa chỉ) |
| `attributes` | `NVARCHAR(255)` | Other Attributes (Thuộc tính) |
| `production_date` | `NVARCHAR(50)` | Manufacturing Date (NSX) |
| `expiry_date` | `NVARCHAR(50)` | Expiry Date (HSD) |
| `serial_no` | `NVARCHAR(50)` | Serial Number |
| `standard` | `NVARCHAR(100)` | Quality Standard (e.g. VietGAP) |
| `url` | `NVARCHAR(500)` | Traceability Link/URL |
| `created_at` | `DateTime` | Timestamp |

### 2.2 Backend Architecture (FastAPI)
**Router**: `backend/routers/label_printing.py`
**Model**: `backend/models.py` (Class `PrintLabelQueue`)

#### API Endpoints
*   `POST /api/label-printing/upload`: Parses Excel/CSV files, normalizes headers, and creates queue items.
*   `POST /api/label-printing/queue/add`: Manually adds a single item to the queue.
*   `GET /api/label-printing/queue`: Fetches all items in the queue (LIFO).
*   `PUT /api/label-printing/queue/{id}`: Updates existing item (e.g., Qty).
*   `POST /api/label-printing/queue/clear`: Truncates the queue table.
*   `DELETE /api/label-printing/queue/{id}`: Deletes a specific item.

### 2.3 Frontend Architecture (Next.js/React)
**Page**: `frontend/src/app/dashboard/printing/page.tsx`
**Component**: `frontend/src/components/LabelPrintTemplate.tsx`

#### Key Components
1.  **LabelPrintTemplate**:
    *   **CSS-in-JS**: Uses `<style jsx global>` to enforce `@media print` rules.
    *   **Dimensions**: Hardcoded to `50mm x 50mm` with `float: left` for multi-column support.
    *   **QR Generation**: Uses `qrcode.react` (SVG) to render scalable codes.
    *   **Dynamic Logic**: Concatenates selected fields via `qrFields` prop.

2.  **LabelPrintingPage**:
    *   **State Management**: Tracks QueueItems and Selected Config Fields.
    *   **LAN Configuration**: Uses `NEXT_PUBLIC_API_URL` to connect to the backend server IP.

### 2.4 Deployment & Access
*   **Standalone**: Module is integrated into the Planning Purchase system.
*   **LAN Access**:
    *   Server: Host on static IP (e.g., `192.168.1.10`).
    *   Client: Access via Browser `http://192.168.1.10:3000`.
    *   Config: Update `.env.local` to point to the Server IP.
