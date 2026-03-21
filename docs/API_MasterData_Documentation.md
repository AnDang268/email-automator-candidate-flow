# Tài liệu API Master Data (Danh mục dùng chung)

Tài liệu này cung cấp mô tả chi tiết về các API lấy dữ liệu Danh mục (Master Data) bao gồm: Hàng hóa (Products), Nhóm hàng hóa (Product Groups), Đơn vị tính (Units), Khách hàng (Customers) và Nhóm khách hàng (Customer Groups).

---

## 1. API Thông số kết nối chung

Tất cả các API dưới đây đều nằm trong module `Data Management` với prefix `/api/data`.

- **Base URL Backend (Mặc định)**: `http://localhost:8001`
- **Prefix Path**: `/api/data`
- **Header Yêu cầu**:
  - `Content-Type`: `application/json`
  - *(Tùy chọn)* `Authorization`: `Bearer <token>` (Nếu hệ thống có cấu hình bắt buộc đăng nhập). Dưới đây các ví dụ mặc định thiết lập gọi cục bộ không cần token (trừ khi dự án kích hoạt Auth middleware).

---

## 2. API Hàng Hóa (Products)

- **Mô tả**: Lấy danh sách hàng hóa (SKU), hỗ trợ tìm kiếm, phân trang và lọc theo nhóm/đơn vị.
- **Endpoint**: `GET /api/data/products`

### Query Parameters

| Tham số | Kiểu dữ liệu | Bắt buộc | Mặc định | Mô tả |
| --- | --- | --- | --- | --- |
| `skip` | số nguyên | Không | `0` | Vị trí bỏ qua (phục vụ phân trang). |
| `limit` | số nguyên | Không | `5000` | Số lượng bản ghi tối đa trả về trên 1 trang. |
| `search` | chuỗi (string) | Không | `null` | Chuỗi tìm kiếm gần đúng theo Tên sản phẩm hoặc Mã SKU. |
| `category` | chuỗi | Không | `null` | Lọc theo loại hàng hóa hoặc danh mục lớn (`ALL` để bỏ qua). |
| `group_id` | chuỗi | Không | `null` | Lọc theo Mã nhóm hàng hóa. |
| `unit` | chuỗi | Không | `null` | Lọc theo Mã đơn vị tính của hàng hóa. |

### Cấu trúc Bảng Database (`Dim_Products`)

| Cột (Column) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| --- | --- | --- | --- |
| `sku_id` | NVARCHAR(50) | Khóa chính (PK) | Mã sản phẩm (SKU). |
| `product_name` | NVARCHAR(255) | | Tên sản phẩm / hàng hóa. |
| `group_id` | NVARCHAR(50) | FK | Khóa ngoại trỏ đến `DimProductGroups.group_id`. |
| `base_unit_id` | NVARCHAR(50) | FK | Khóa ngoại trỏ đến `DimUnits.unit_id`. |
| `category` | NVARCHAR(100) | | Tên phân loại (Cũ). |
| `unit` | NVARCHAR(50) | | Ký hiệu đơn vị tính (ví dụ: Cái, Hộp). |
| `moq` | Float | | Số lượng đặt hàng tối thiểu (Minimum Order Quantity). |
| `pack_size` | Float | | Kích thước đóng gói / quy cách. |
| `abc_class` | CHAR(1) | | Phân loại phân tích ABC (A/B/C/D). |

Ngoài ra kết quả trả về sẽ join thêm với `Dim_Product_International` để kèm trường `international_name`.

### Ví dụ cURL

```bash
curl -X GET "http://localhost:8001/api/data/products?skip=0&limit=100&search=Laptop" \
     -H "Content-Type: application/json"
```

---

## 3. API Nhóm Hàng Hóa (Product Groups)

- **Mô tả**: Lấy danh sách nhóm hàng hóa, bao gồm cả cấu trúc hình cây (cấp cha / cấp con) được đồng bộ từ MISA.
- **Endpoint**: `GET /api/data/groups`
- **Query Parameters**: (*Không có*)

### Cấu trúc Bảng Database (`Dim_Product_Groups`)

| Cột (Column) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| --- | --- | --- | --- |
| `group_id` | NVARCHAR(50) | Khóa chính (PK) | Mã định danh nhóm hàng hóa. |
| `group_name` | NVARCHAR(255) | | Tên nhóm hàng hóa. |
| `parent_id` | NVARCHAR(50) | | Mã nhóm cha (NULL nếu là cấp cao nhất). Dùng để vẽ cây nhóm. |
| `misa_code` | NVARCHAR(50) | | Mã gốc xuất xuất từ phần mềm kế toán MISA. |

### Ví dụ cURL

```bash
curl -X GET "http://localhost:8001/api/data/groups" \
     -H "Content-Type: application/json"
```

---

## 4. API Đơn Vị Tính (Units)

- **Mô tả**: Lấy danh sách tất cả các đơn vị tính cơ bản (Chiếc, Bộ, Thùng, vv...)
- **Endpoint**: `GET /api/data/units`
- **Query Parameters**: (*Không có*)

### Cấu trúc Bảng Database (`Dim_Units`)

| Cột (Column) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| --- | --- | --- | --- |
| `unit_id` | NVARCHAR(50) | Khóa chính (PK) | Mã đơn vị tính (thường rút gọn, vd: `CAI`). |
| `unit_name` | NVARCHAR(100) | | Tên hiển thị của đơn vị tính (Vd: `Cái`). |
| `description` | NVARCHAR(255) | | Ghi chú thêm. |
| `is_active` | Boolean | Mặc định: `True` | Cờ báo hiệu đơn vị này còn sử dụng hay không. |

### Ví dụ cURL

```bash
curl -X GET "http://localhost:8001/api/data/units" \
     -H "Content-Type: application/json"
```

---

## 5. API Khách Hàng (Customers)

- **Mô tả**: Lấy toàn bộ danh sách khách hàng được đồng bộ từ AMIS.
- **Endpoint**: `GET /api/data/customers`
- **Query Parameters**: (*Không có*)

### Cấu trúc Bảng Database (`Dim_Customers`)

| Cột (Column) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| --- | --- | --- | --- |
| `customer_id` | NVARCHAR(50) | Khóa chính (PK) | GUID / Mã nội bộ của khách hàng trên DB này. |
| `misa_code` | NVARCHAR(100) | | Mã khách hàng quản lý trên MISA. |
| `customer_name` | NVARCHAR(500) | | Tên công ty / Khách hàng. |
| `address` | NVARCHAR(500) | | Địa chỉ khách hàng. |
| `phone` | NVARCHAR(100) | | Số điện thoại liên hệ. |
| `email` | NVARCHAR(255) | | Email. |
| `group_id` | NVARCHAR(50) | FK | Mã nhóm khách hàng trỏ sang `DimCustomerGroups`. |

### Ví dụ cURL

```bash
curl -X GET "http://localhost:8001/api/data/customers" \
     -H "Content-Type: application/json"
```

---

## 6. API Nhóm Khách Hàng (Customer Groups / Partner Groups)

- **Mô tả**: Lấy danh sách các nhóm phân loại đối tác (bao gồm Nhóm khách hàng / Nhóm nhà cung cấp) đồng bộ từ hệ thống danh mục MISA.
- **Endpoint**: `GET /api/data/partner-groups`
- **Query Parameters**: (*Không có*)

### Cấu trúc Bảng Database (`Dim_Customer_Groups`)

| Cột (Column) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| --- | --- | --- | --- |
| `group_id` | NVARCHAR(50) | Khóa chính (PK) | Mã định danh nhóm đối tác/nhóm khách hàng. |
| `group_name` | NVARCHAR(255) | | Tên nhóm khách hàng. |
| `parent_id` | NVARCHAR(50) | | Phục vụ phân cấp cha/con (nếu có). |
| `description` | NVARCHAR(255) | | Ghi chú thêm. |

### Ví dụ cURL

```bash
curl -X GET "http://localhost:8001/api/data/partner-groups" \
     -H "Content-Type: application/json"
```

---

Tất cả các API ở trên trả về JSON (hầu hết đều nằm trong wrapper theo định dạng `{"data": [...]}`). Đối với Endpoint `GET /products`, ngoài wrapper data, nó còn chứa thông tin tổng số lượng `{"data": [...], "total": number}` để Client tiện xử lý phân trang.

---

## 7. Phụ lục: Thông số cấu hình kết nối gốc (MISA AMIS CRM/Accounting)

Nếu bạn cần cắm trực tiếp (hoặc debug) các thông số gọi thẳng sang API gốc của hệ sinh thái MISA từ ứng dụng, dưới đây là những tham số bắt buộc để MISA chấp nhận kết nối:

### 7.1. Cách lấy Bearer Token (Authentication)
Trình tự bảo mật MISA yêu cầu gọi API sinh token bằng `App ID` và `Secret Key` do MISA cung cấp.

- **Endpoint (Token)**: `POST {MISA_BASE_URL}/api/v2/Account`
- **Body (JSON)**:
  ```json
  {
      "client_id": "YOUR_APP_ID",
      "client_secret": "YOUR_ACCESS_KEY"
  }
  ```
- **Response Trả về**: MISA sẽ trả về Field `data` chứa chuỗi mã hóa. Chuỗi này là `Access Token` của bạn.

### 7.2. Các Header bắt buộc khi gọi tới dữ liệu MISA
Bất kỳ API nghiệp vụ nào (VD: `GET api/v2/Products`) muốn gọi thành công đều phải gắn đầy đủ cấu trúc Headers / Params sau để tránh lỗi Unauthorized / Invalid Access:

1. `Content-Type`: `application/json`
2. `Authorization`: `Bearer {ACCESS_TOKEN}` (Lấy từ bước 7.1)
3. `CompanyCode`: `{MISA_COMPANY_CODE}` (Mã số chi nhánh/công ty đăng ký với AMIS)
4. `Clientid`: `{YOUR_APP_ID}` (Bắt buộc phải truyền kèm định danh Ứng dụng ở mọi Request)

### 7.3. Các Parameter bắt buộc trên URL (Query String)
# 4.2 MISA AMIS CONNECT (Kế toán - Master Data)
MISA_AMIS_ACT_APP_ID=04991a48-9138-42a0-93a2-1a529c47f379
MISA_AMIS_ACT_ACCESS_CODE=dIe3QQpQ6mWBumZyAoYKbIS8zcmfg+uJhqtmly1j+xAm2HbWqDn8dQb+Al+xc4cluMwLZdqeCN9eiPaJGHRssGy8YRw5nxQZop/CVCOS2+jcnTuXzq4XrRD9233iMFzVk+UNMtx+nSLKmOh0ogovywSCFmDqolVainCotUD/Ny+YK9PV6kMGRSOiD7SJZIsOAqi56OJCIIRB077X47Aw0hEoauBlfUYIn/tOu2G1Lo+AyXz8fMNj0YgpcAMfd5eDFgeuVOf9mHeRi2xaTpuksg==
MISA_AMIS_ACT_ORG_CODE=CÔNG TY TNHH KIÊN THÀNH TÍN
MISA_AMIS_ACT_BASE_URL=https://actapp.misa.vn

Khi truy xuất dữ liệu dạng danh sách (Products, Customers, SaleOrders,...), MISA bắt buộc phải có thông số phân trang để bảo vệ máy chủ bị quá tải:

- `page`: Số thứ tự trang (Ví dụ: `1`). Chú ý API của MISA có thể đánh số từ `1` (hoặc `0` tùy version).
- `pageSize`: Kích thước mỗi trang giới hạn không quá số lượng lớn (Ví dụ: `100`).

**Ví dụ cURL gọi thẳng tới MISA để lấy Hàng Hóa:**
```bash
curl -X GET "https://crmconnect.misa.vn/api/v2/Products?page=1&pageSize=100&CompanyCode=YOUR_COMPANY_CODE" \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
     -H "Clientid: YOUR_APP_ID" \
     -H "CompanyCode: YOUR_COMPANY_CODE"
```
