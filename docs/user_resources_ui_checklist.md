# User Resources — UI Improvement Checklist

> **Module:** `hrflow.kienthantin.com/user-resources`
> **Version:** v1.0 · 15/03/2026
> **Tổng:** 22 vấn đề · P1: 7 · P2: 9 · P3: 6

---

## Tóm tắt nhanh

| Ưu tiên | Số vấn đề | Ước tính |
|---------|-----------|----------|
| 🔴 P1 — Fix ngay | 7 | 1–2 ngày |
| 🟡 P2 — Hoàn thiện | 9 | 3–5 ngày |
| 🔵 P3 — UX Polish | 6 | Tuần 2 |

---

## I. Danh sách vấn đề theo ưu tiên

### 🔴 P1 — Fix ngay _(ảnh hưởng core functionality)_

| # | Vị trí | Vấn đề | Hành động |
|---|--------|--------|-----------|
| 1 | Bảng chính | Không có cột `batch_code` — không biết tài nguyên thuộc đợt bàn giao nào | Group by batch, hiển thị `batch_code`. Tham khảo `UserResources.jsx` |
| 2 | Tab 1 – Cơ bản | Thiếu `expiry_date` (ngày hết hạn tài nguyên) | Thêm date picker. Dùng cho tab "Sắp hết hạn" và cảnh báo dashboard |
| 3 | Tab 5 – Chi phí | Thiếu `billing_cycle` (monthly/yearly/one-time) | Thêm dropdown: `Monthly / Yearly / One-time / N/A` |
| 4 | Tab 5 – Chi phí | Thiếu `next_billing_date` — tab Chi phí không có tác dụng cảnh báo | Thêm date field "Ngày gia hạn kế tiếp" |
| 5 | Tab 2 – Truy cập | Mật khẩu khởi tạo lưu **plain text** — security risk | Xóa field password, thay bằng nút "Lưu vào Credential Vault" → lưu `credential_vault_id` FK |
| 6 | Tất cả loại SaaS | Thiếu FK `software_license_id` — không biết còn seat không khi cấp thêm | Thêm dropdown "Thuộc gói license" → FK `software_licenses.id` |
| 7 | Tab 1 – Cơ bản | Label "Thêm Tài sản (Asset)" và "Thêm Dòng tùy chỉnh" — mơ hồ | Đổi thành **"Thiết bị vật lý (từ kho)"** và **"Phần mềm / Tài khoản"** |

---

### 🟡 P2 — Hoàn thiện _(tính đúng đắn của data và trải nghiệm)_

| # | Vị trí | Vấn đề | Hành động |
|---|--------|--------|-----------|
| 8 | Tab 2 – Truy cập | Thiếu 2FA/MFA status — không track được bảo mật tài khoản | Thêm checkbox "2FA đã bật" + dropdown: `TOTP / SMS / Hardware key / None` |
| 9 | Tab 2 – Truy cập | Thiếu `registered_email` — email đăng nhập ≠ email đăng ký tài khoản | Thêm field "Email đăng ký" _(vd: `it@ktt.com` đăng ký ChatGPT cho `an@ktt.com`)_ |
| 10 | Tab 3 – Kỹ thuật | `serial_number` bị trùng với Tab 1 — xuất hiện ở cả 2 nơi | **Phân vai:** Tab 1 = License Key (phần mềm). Tab 3 = Serial Number (phần cứng). Không trùng. |
| 11 | Tab 3 – Kỹ thuật | Thiếu link Credential Vault | Thêm field `credential_vault_id` FK để IT tra cứu nhanh, không cần chuyển tab |
| 12 | Tab 4 – Bàn giao | Thiếu hiển thị `batch_code` của đợt bàn giao | Hiển thị **readonly**: _"Thuộc đợt bàn giao: BG-0004 · 12/03/2026"_ |
| 13 | Tab 4 – Bàn giao | Chỉ có Bên A (HR + IT), thiếu Bên B xác nhận | Thêm checkbox: _"Người nhận đã xác nhận nhận tài khoản"_ |
| 14 | Tab 5 – Chi phí | Thiếu `invoice_ref` — không link ngược về hóa đơn mua hàng | Thêm field "Số hóa đơn" _(vd: `1C26MDP-535787`)_ để kế toán đối chiếu |
| 15 | Tab 5 – Chi phí | Field "Đơn giá/tháng" hiển thị cho cả thiết bị vật lý — sai ngữ cảnh | Ẩn fields subscription khi `resource_type = hardware`. Chỉ show "Giá mua một lần" |
| 16 | Tab 1 – Cơ bản | Chưa có FK `software_license_id` cho loại License/SaaS | Thêm dropdown "Thuộc gói license" khi loại = `license / email / app / cloud` |

---

### 🔵 P3 — UX Polish _(không ảnh hưởng chức năng)_

| # | Vị trí | Vấn đề | Hành động |
|---|--------|--------|-----------|
| 17 | Form chung | Form **không thay đổi field** khi đổi loại tài nguyên | Implement dynamic fields: show/hide theo `resource_type`. Xem bảng III bên dưới |
| 18 | Tab 3 – Kỹ thuật | Thiếu OS / Môi trường | Thêm: OS _(Windows 11, macOS, Web-based)_ + Environment _(Production/Staging/Dev)_ |
| 19 | Tab 1 – Cơ bản | Thiếu vị trí vật lý cho Phần cứng | Thêm field "Vị trí" _(Văn phòng HCM / Kho tầng 2)_ — chỉ hiện khi `type = hardware` |
| 20 | Tab 5 – Chi phí | Tổng chi phí/tháng đang nhập tay | Auto-calculate: `unit_price × quantity`. Hiển thị **readonly** |
| 21 | Tab 2 – Truy cập | Thiếu Recovery email/phone | Thêm "Email/SĐT khôi phục" để IT lấy lại quyền truy cập khi cần |
| 22 | Tab 3 – Kỹ thuật | Loại VPN thiếu Protocol, Certificate, IP whitelist | Thêm section riêng: Protocol, `.ovpn` file path, dải IP được phép |

---

## II. Chi tiết fields từng tab

### Tab 1 — Thông tin cơ bản

| Field | Loại | Ghi chú |
|-------|------|---------|
| `employee_id` | ✅ Bắt buộc | Đã có |
| `resource_type` | ✅ Bắt buộc | Đã có — cần thêm dynamic field logic |
| `resource_name` | ✅ Bắt buộc | Đã có |
| `description` | Tùy chọn | Đã có |
| `expiry_date` 🆕 | ✅ **Bắt buộc** | Ngày hết hạn tài nguyên. Cần cho dashboard cảnh báo |
| `software_license_id` 🆕 | ⚠️ Quan trọng | FK → `software_licenses` — track còn seat không |
| `linked_asset_id` 🆕 | ⚠️ Quan trọng | FK → `assets` — thiết bị vật lý tương ứng |
| `linked_contract_id` | Tùy chọn | Đã có |
| `linked_device_id` | Tùy chọn | Đã có |
| label `asset_button` | ⚠️ Sửa tên | "Thêm Tài sản" → **"Thiết bị vật lý (từ kho)"** |
| label `custom_button` | ⚠️ Sửa tên | "Thêm Dòng tùy chỉnh" → **"Phần mềm / Tài khoản"** |

---

### Tab 2 — Truy cập

| Field | Loại | Ghi chú |
|-------|------|---------|
| `username` | ⚠️ Quan trọng | Đã có |
| `registered_email` 🆕 | ⚠️ Quan trọng | Email dùng để đăng ký tài khoản (có thể khác username) |
| `access_url` | ⚠️ Quan trọng | Đã có |
| `access_level` | ⚠️ Quan trọng | Đã có — `Chỉ đọc / Nhập liệu / Quản trị` |
| `permissions` | Tùy chọn | Đã có |
| ~~`initial_password`~~ | ❌ **Xóa** | Không lưu plain text |
| `credential_vault_id` 🆕 | ✅ **Bắt buộc** | FK → `credential_vaults`. Nút "Lưu vào Vault" thay cho password field |
| `mfa_enabled` 🆕 | ✅ **Bắt buộc** | Checkbox — bắt buộc với mọi tài khoản số |
| `mfa_method` 🆕 | ⚠️ Quan trọng | `TOTP / SMS / Hardware key / None` |
| `recovery_contact` 🆕 | ⚠️ Quan trọng | Email/SĐT khôi phục khi mất quyền truy cập |
| `it_support_contact` | Tùy chọn | Đã có |
| `documentation_url` | Tùy chọn | Đã có |
| `backup_contact` | Tùy chọn | Đã có |

---

### Tab 3 — Kỹ thuật

| Field | Loại | Ghi chú |
|-------|------|---------|
| `serial_number` | ⚠️ Quan trọng | Đã có — **chỉ dùng cho phần cứng**. Xóa khỏi Tab 1 nếu trùng |
| `license_key` | ⚠️ Quan trọng | Đã có — **chỉ dùng cho phần mềm**. Chọn 1 tab thống nhất |
| `software_version` | ⚠️ Quan trọng | Đã có |
| `install_date` | ⚠️ Quan trọng | Đã có |
| `license_expiry_date` 🆕 | ✅ **Bắt buộc** | Ngày hết hạn subscription — **khác** `install_date` |
| `renewal_cycle` 🆕 | ✅ **Bắt buộc** | `Monthly / Yearly / Perpetual / N/A` |
| `credential_vault_id` 🆕 | ⚠️ Quan trọng | Link nhanh đến Vault — IT tra cứu không cần chuyển tab |
| `os_environment` 🆕 | Tùy chọn | Windows 11, macOS, Web-based, Linux... |
| `installed_on_asset` 🆕 | ⚠️ Quan trọng | FK → `assets` — laptop nào đang cài license này |

---

### Tab 4 — Bàn giao

| Field | Loại | Ghi chú |
|-------|------|---------|
| `handover_status` | ✅ Bắt buộc | Đã có — `Chưa bắt đầu / Đang thực hiện / Đã hoàn thành` |
| `handover_date` | ✅ Bắt buộc | Đã có |
| `hr_signer` | ✅ Bắt buộc | Đã có |
| `it_signer` | ✅ Bắt buộc | Đã có |
| `batch_code` _(display)_ 🆕 | ⚠️ Quan trọng | **Readonly** — hiển thị: _"Thuộc đợt BG-0004 · 12/03/2026"_. Không cho sửa |
| `receiver_confirmed` 🆕 | ⚠️ Quan trọng | Checkbox Bên B — _"Đã nhận thông tin tài khoản"_ |
| `handover_notes` | Tùy chọn | Đã có |

---

### Tab 5 — Chi phí

| Field | Loại | Ghi chú |
|-------|------|---------|
| `unit_price_monthly` | ⚠️ Quan trọng | Đã có — **ẩn khi** `resource_type = hardware` |
| `total_cost_monthly` | ⚠️ Quan trọng | Đã có — **auto-calculate**: `unit_price × quantity`. Readonly |
| `annual_cost` | ⚠️ Quan trọng | Đã có |
| `purchase_price` 🆕 | ⚠️ Quan trọng | Giá mua một lần — **chỉ hiện khi** `resource_type = hardware` |
| `billing_cycle` 🆕 | ✅ **Bắt buộc** | `Monthly / Yearly / One-time / N/A` |
| `next_billing_date` 🆕 | ✅ **Bắt buộc** | Ngày gia hạn kế tiếp — cốt lõi của cảnh báo chi phí |
| `currency` | ⚠️ Quan trọng | Đã có — `VND / USD` |
| `cost_center` | Tùy chọn | Đã có — `IT-001, HR-002...` |
| `invoice_ref` 🆕 | ⚠️ Quan trọng | Số hóa đơn _(vd: `1C26MDP-535787`)_ để kế toán đối chiếu |
| `vendor_name` 🆕 | ⚠️ Quan trọng | Nhà cung cấp: CellphoneS, Google, OpenAI... |
| `general_notes` | Tùy chọn | Đã có |

---

## III. Dynamic Fields — Show/Hide theo loại tài nguyên

> **Dev note:** Khi user chọn `resource_type`, form tự ẩn/hiện field group tương ứng.

| Field | Hardware | Email | License | VPN | Cloud | Database | App |
|-------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Serial Number | ✅ | — | — | — | — | — | — |
| Bảo hành / Nhà CC | ✅ | — | — | — | — | — | — |
| Vị trí vật lý | ✅ | — | — | — | — | — | — |
| Giá mua 1 lần | ✅ | — | — | — | — | — | — |
| License Key | — | — | ✅ | — | — | — | — |
| Phiên bản / Edition | — | — | ✅ | — | — | ✅ | ✅ |
| Ngày hết hạn | — | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Chu kỳ gia hạn | — | — | ✅ | — | ✅ | — | ✅ |
| Pool license FK | — | ✅ | ✅ | — | — | — | ✅ |
| Registered email | — | ✅ | ✅ | — | ✅ | — | ✅ |
| 2FA / MFA | — | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Username + URL | — | ✅ | — | ✅ | ✅ | ✅ | ✅ |
| Protocol / VPN config | — | — | — | ✅ | — | — | — |
| DB host / port | — | — | — | — | — | ✅ | — |
| IAM Role | — | — | — | — | ✅ | ✅ | — |
| Budget limit | — | — | — | — | ✅ | — | — |

---

## IV. Thứ tự thực hiện

### Sprint 1 — Fix ngay _(1–2 ngày)_

_Tất cả P1. Chỉ thêm fields vào form existing — không cần thiết kế lại._

- [ ] Thêm `expiry_date` date picker vào Tab 1
- [ ] Xóa field mật khẩu plain text Tab 2 → thay nút **"Lưu vào Credential Vault"**
- [ ] Thêm `billing_cycle` dropdown + `next_billing_date` date picker vào Tab 5
- [ ] Đổi label 2 nút Tab 1: **"Thiết bị vật lý (từ kho)"** và **"Phần mềm / Tài khoản"**
- [ ] Thêm dropdown "Thuộc gói license" (`software_license_id`) cho loại License/SaaS/Cloud

### Sprint 2 — Hoàn thiện _(3–5 ngày)_

_Tất cả P2. Cần update schema Supabase + form logic._

- [ ] Thêm `registered_email`, `mfa_enabled`, `mfa_method`, `recovery_contact` vào Tab 2
- [ ] Thêm `credential_vault_id` FK vào Tab 3
- [ ] Hiển thị `batch_code` readonly trong Tab 4
- [ ] Thêm `receiver_confirmed` checkbox Tab 4
- [ ] Thêm `invoice_ref`, `vendor_name` vào Tab 5
- [ ] Thêm `license_expiry_date`, `renewal_cycle`, `installed_on_asset` vào Tab 3
- [ ] Phân vai Serial: Tab 1 = License Key, Tab 3 = Serial vật lý (không trùng)
- [ ] Ẩn subscription fields khi `resource_type = hardware`, thêm `purchase_price`
- [ ] Auto-calculate `total_cost_monthly = unit_price × quantity` (readonly)

### Sprint 3 — UX Polish _(tuần 2)_

_Tất cả P3. Cần frontend conditional rendering logic._

- [ ] **Dynamic fields**: show/hide theo `resource_type` (tham khảo bảng III)
- [ ] Thêm `os_environment`, `physical_location`, `recovery_contact`
- [ ] VPN-specific fields: Protocol, `.ovpn` path, IP whitelist
- [ ] Cloud-specific: Budget limit, IAM Role, Billing account

---

## V. Supabase Migration

> Tất cả columns nullable — **không ảnh hưởng data cũ**.

```sql
-- Chạy trong Supabase SQL Editor
-- Có thể chạy từng lệnh độc lập, không cần transaction

ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS expiry_date           date;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS billing_cycle         text
  CHECK (billing_cycle IN ('monthly', 'yearly', 'one_time', 'na'));
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS next_billing_date     date;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS purchase_price        numeric(15,0);
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS software_license_id   uuid
  REFERENCES software_licenses(id) ON DELETE SET NULL;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS credential_vault_id   uuid
  REFERENCES credential_vaults(id) ON DELETE SET NULL;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS registered_email      text;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS mfa_enabled           boolean DEFAULT false;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS mfa_method            text;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS recovery_contact      text;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS invoice_ref           text;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS vendor_name           text;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS receiver_confirmed    boolean DEFAULT false;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS installed_on_asset    uuid
  REFERENCES assets(id) ON DELETE SET NULL;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS os_environment        text;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS physical_location     text;

-- Index hỗ trợ query nhanh
CREATE INDEX IF NOT EXISTS idx_ur_expiry        ON user_resources(expiry_date)     WHERE expiry_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ur_billing       ON user_resources(next_billing_date) WHERE next_billing_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ur_license       ON user_resources(software_license_id);
CREATE INDEX IF NOT EXISTS idx_ur_vault         ON user_resources(credential_vault_id);
```

---

> **CTY TNHH KIÊN THÀNH TÍN** · IT Department · User Resources UI Review v1.0 · 15/03/2026
