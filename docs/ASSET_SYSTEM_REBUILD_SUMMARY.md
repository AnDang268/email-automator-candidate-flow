# 📋 TÓM TẮT HỆ THỐNG TÀI SẢN SAU KHI REBUILD

> **Ngày:** 2025-12-14
> **Mục đích:** Clean rebuild toàn bộ hệ thống quản lý tài sản
> **Chiến lược:** Backup → Drop → Recreate với schema tối ưu

---

## 🎯 MỤC TIÊU

1. ✅ Hợp nhất 4 module tài sản thành kiến trúc thống nhất
2. ✅ Fix 6 vấn đề CRITICAL trong module Assets
3. ✅ Tích hợp quản lý nhân viên
4. ✅ Tracking thanh toán cho tài sản số
5. ✅ Tối ưu performance và security

---

## 📊 CẤU TRÚC DATABASE MỚI

### Core Tables (5 bảng chính)

| Bảng | Mục đích | Thay đổi |
|------|----------|----------|
| **profiles** | Quản lý nhân viên + User accounts | ➕ Thêm 10 cột mới |
| **assets** | Tất cả tài sản vật lý + digital | 🔄 Thay thế `basic_assets` |
| **contracts** | Hợp đồng & dịch vụ | ✅ Giữ nguyên |
| **user_resources** | Quyền truy cập, tài khoản | 🔄 Recreate, chỉ access rights |
| **asset_contract_relations** | Link assets ↔ contracts | ✨ MỚI |
| **asset_payments** | Lịch sử thanh toán | ✨ MỚI |

### Backup Tables (4 bảng backup)

```
basic_assets_backup_20251214
contracts_backup_20251214
user_resources_backup_20251214
profiles_backup_20251214
```

---

## 🔑 PHÂN QUYỀN (RLS POLICIES)

### ⚠️ QUAN TRỌNG: Phân quyền CÓ ẢNH HƯỞNG NHIỀU!

**Lý do:**
- 3 bảng mới: `assets`, `asset_contract_relations`, `asset_payments`
- Cần tạo RLS policies mới cho 3 bảng này
- Frontend components cần update để check permissions

### 1. Bảng ASSETS

```sql
-- READ: Tất cả authenticated users
CREATE POLICY "assets_authenticated_read" ON assets
    FOR SELECT USING (auth.role() = 'authenticated');

-- INSERT/UPDATE: Tất cả authenticated users
CREATE POLICY "assets_authenticated_insert" ON assets
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "assets_authenticated_update" ON assets
    FOR UPDATE USING (auth.role() = 'authenticated');

-- DELETE: Chỉ admin và hr_admin
CREATE POLICY "assets_admin_delete" ON assets
    FOR DELETE USING (
        auth.role() = 'authenticated' AND
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'hr_admin'))
    );
```

**Permissions cần:**
- `view_assets` - Xem tài sản
- `add_asset` - Thêm tài sản
- `edit_asset` - Sửa tài sản
- `delete_asset` - Xóa tài sản (admin only)
- `assign_asset` - Cấp phát tài sản

### 2. Bảng ASSET_CONTRACT_RELATIONS

```sql
-- Tất cả authenticated users có thể đọc
CREATE POLICY "asset_contract_authenticated_read" ON asset_contract_relations
    FOR SELECT USING (auth.role() = 'authenticated');

-- Tất cả authenticated users có thể write (link assets với contracts)
CREATE POLICY "asset_contract_authenticated_write" ON asset_contract_relations
    FOR ALL USING (auth.role() = 'authenticated');
```

**Permissions cần:**
- `link_asset_contract` - Link tài sản với hợp đồng

### 3. Bảng ASSET_PAYMENTS

```sql
-- READ: Tất cả authenticated users
CREATE POLICY "asset_payments_authenticated_read" ON asset_payments
    FOR SELECT USING (auth.role() = 'authenticated');

-- WRITE: Tất cả authenticated users (nhưng có thể limit sau)
CREATE POLICY "asset_payments_authenticated_write" ON asset_payments
    FOR ALL USING (auth.role() = 'authenticated');
```

**Permissions cần:**
- `view_payments` - Xem thanh toán
- `record_payment` - Ghi nhận thanh toán
- `approve_payment` - Phê duyệt thanh toán (finance/admin only)

### 4. Bảng USER_RESOURCES

```sql
-- Giống như cũ
CREATE POLICY "user_resources_authenticated_read" ON user_resources
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "user_resources_authenticated_write" ON user_resources
    FOR ALL USING (auth.role() = 'authenticated');
```

**Permissions cần:**
- `view_resources` - Xem tài nguyên
- `allocate_resource` - Cấp phát tài nguyên
- `revoke_resource` - Thu hồi tài nguyên
- `manage_handover` - Quản lý bàn giao

### 5. Bảng PROFILES (Extended)

```sql
-- Giữ nguyên policies hiện tại
-- Profiles đã có RLS policies từ trước
```

**Permissions cần thêm:**
- `view_employees` - Xem danh sách nhân viên
- `manage_employees` - Quản lý nhân viên

---

## 🔒 BẢO MẬT (SECURITY)

### 1. Mã hóa dữ liệu nhạy cảm

**Các field CẦN mã hóa:**

```typescript
// Trong assets table
- admin_password
- pin_code

// Trong user_resources table
- password
- license_key

// Trong contracts table
- admin_password
- ftp_password
```

**Cách mã hóa (Frontend):**
```typescript
import CryptoJS from 'crypto-js';

const SECRET_KEY = import.meta.env.VITE_ENCRYPTION_KEY;

export function encrypt(text: string): string {
  return CryptoJS.AES.encrypt(text, SECRET_KEY).toString();
}

export function decrypt(ciphertext: string): string {
  const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
}
```

### 2. Foreign Key Protection

**Tất cả foreign keys có ON DELETE protection:**
```sql
-- Example
assigned_to_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL
created_by UUID REFERENCES auth.users(id)
```

**Lợi ích:**
- Xóa user không làm mất data assets
- Data integrity được bảo đảm

### 3. Input Validation

**SQL Constraints:**
```sql
-- IP address validation
ip_address INET  -- PostgreSQL INET type auto-validates IP

-- MAC address validation
mac_address MACADDR  -- PostgreSQL MACADDR type auto-validates MAC

-- Email validation (trong profiles)
email TEXT CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$')
```

---

## ⚡ PERFORMANCE

### 1. Indexes được tạo

**Bảng ASSETS (16 indexes):**
```sql
- idx_assets_asset_code (UNIQUE)
- idx_assets_category
- idx_assets_subcategory
- idx_assets_department
- idx_assets_status
- idx_assets_assigned_to (FK index)
- idx_assets_serial (UNIQUE)
- idx_assets_ip
- idx_assets_mac
- idx_assets_phone
- idx_assets_imei (UNIQUE)
- idx_assets_warranty_end (partial index)
- idx_assets_manufacturer
```

**Bảng ASSET_PAYMENTS (8 indexes):**
```sql
- idx_asset_payments_asset (FK)
- idx_asset_payments_contract (FK)
- idx_asset_payments_date
- idx_asset_payments_status
- idx_asset_payments_due
- idx_asset_payments_vendor
- idx_asset_payments_invoice
- idx_asset_payments_overdue (partial index)
```

**Bảng USER_RESOURCES (7 indexes):**
```sql
- idx_user_resources_employee (FK)
- idx_user_resources_type
- idx_user_resources_status
- idx_user_resources_asset (FK)
- idx_user_resources_contract (FK)
- idx_user_resources_handover
- idx_user_resources_expiry (partial index)
```

**Bảng PROFILES (4 indexes mới):**
```sql
- idx_profiles_employee_code (UNIQUE)
- idx_profiles_department
- idx_profiles_phone
- idx_profiles_manager (FK)
```

### 2. Views cho query phức tạp

**3 Views:**
```sql
- employee_asset_allocation
- asset_payment_summary
- contract_asset_details
```

**Lợi ích:**
- Simplify complex queries
- Pre-joined data
- Better performance

---

## 🎨 UI COMPONENTS CẦN UPDATE

### 1. BasicAssetsManager.tsx

**Thay đổi:**
```typescript
// CŨ
interface BasicAsset {
  category: 'HARDWARE' | 'SOFTWARE' | ...  // ❌ SAI
}

// MỚI
interface Asset {
  asset_class: 'PHYSICAL' | 'DIGITAL' | 'CONSUMABLE';
  category: 'COMPUTER' | 'SERVER' | 'MOBILE' | ...  // ✅ ĐÚNG
  assigned_to_user_id: UUID | null;  // ✅ FK thay vì text
}
```

**Category options MỚI:**
```typescript
const categoryOptions = [
  { value: 'COMPUTER', label: 'Computer', icon: '💻' },
  { value: 'SERVER', label: 'Server', icon: '🖥️' },
  { value: 'MOBILE', label: 'Mobile', icon: '📱' },
  { value: 'PRINTER', label: 'Printer', icon: '🖨️' },
  { value: 'CAMERA', label: 'Camera', icon: '📷' },
  { value: 'MEETING_EQUIPMENT', label: 'Meeting Equipment', icon: '📹' },
  { value: 'NETWORK_DEVICE', label: 'Network Device', icon: '📡' },
  { value: 'SOFTWARE', label: 'Software', icon: '💿' },
  { value: 'CABLE', label: 'Cable', icon: '🔌' },
  { value: 'ACCESSORY', label: 'Accessory', icon: '⌨️' },
  { value: 'OTHER', label: 'Other', icon: '📦' },
];
```

**Status options MỚI (9 options):**
```typescript
const statusOptions = [
  { value: 'ACTIVE', label: 'Active', color: 'bg-green-100 text-green-800' },
  { value: 'MAINTENANCE', label: 'Maintenance', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'RETIRED', label: 'Retired', color: 'bg-red-100 text-red-800' },
  { value: 'LOST', label: 'Lost', color: 'bg-gray-100 text-gray-800' },
  { value: 'DAMAGED', label: 'Damaged', color: 'bg-orange-100 text-orange-800' },
  { value: 'DISPOSED', label: 'Disposed', color: 'bg-black text-white' },
  { value: 'TRANSFERRED', label: 'Transferred', color: 'bg-blue-100 text-blue-800' },
  { value: 'RESERVED', label: 'Reserved', color: 'bg-purple-100 text-purple-800' },
  { value: 'IN_STOCK', label: 'In Stock', color: 'bg-teal-100 text-teal-800' },
];
```

**Condition options MỚI (6 options):**
```typescript
const conditionOptions = [
  { value: 'NEW', label: 'New', color: 'bg-green-100 text-green-800' },
  { value: 'EXCELLENT', label: 'Excellent', color: 'bg-emerald-100 text-emerald-800' },
  { value: 'GOOD', label: 'Good', color: 'bg-blue-100 text-blue-800' },
  { value: 'FAIR', label: 'Fair', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'POOR', label: 'Poor', color: 'bg-orange-100 text-orange-800' },
  { value: 'BROKEN', label: 'Broken', color: 'bg-red-100 text-red-800' },
];
```

**Form fields MỚI (phải thêm):**
```typescript
// Tab: Technical Specs
- cpu
- ram
- storage
- gpu
- os
- os_version

// Tab: Network
- ip_address
- mac_address
- hostname

// Tab: Mobile
- phone_number
- imei
- carrier
- data_plan

// Tab: Warranty
- warranty_start_date
- warranty_end_date
- warranty_provider
- warranty_terms

// Tab: Maintenance
- last_maintenance_date
- next_maintenance_date
- maintenance_schedule
```

### 2. UserResourcesManager.tsx

**Thay đổi:**
```typescript
// REMOVE: HARDWARE_DEVICE, SIM_CARD from resource types

// CŨ
resource_type: 'HARDWARE_DEVICE' | 'SIM_CARD' | ...  // ❌ Removed

// MỚI - CHỈ ACCESS RIGHTS
resource_type: 'EMAIL_ACCOUNT' | 'CLOUD_SERVICE' |
               'SOFTWARE_LICENSE' | 'SYSTEM_ACCESS' |
               'APPLICATION_ACCESS' | 'DATABASE_ACCESS' |
               'NETWORK_ACCESS' | 'API_KEY' | 'OTHER'

// ADD: Foreign keys
employee_user_id: UUID  // Link to profiles
related_asset_id?: UUID  // Link to assets (optional)
related_contract_id?: UUID  // Link to contracts (optional)
```

### 3. NetworkDevicesManager.tsx

**Có thể MERGE vào BasicAssetsManager:**
```typescript
// Thay vì component riêng, chỉ cần filter
<BasicAssetsManager
  defaultFilter={{ category: 'NETWORK_DEVICE' }}
/>
```

### 4. Components MỚI cần tạo

**Payment Tracking:**
```
src/components/PaymentTracker.tsx
src/components/PaymentHistoryTable.tsx
src/components/PaymentCalendar.tsx
```

**Employee Management:**
```
src/components/EmployeeManagement.tsx
src/components/EmployeeImportWizard.tsx
```

**Unified Dashboard:**
```
src/components/AssetManagementHub.tsx
src/components/UnifiedAssetDashboard.tsx
src/components/AssetDetailPanel.tsx
```

---

## 🔄 BACKEND SERVICES CẦN UPDATE

### 1. assetImportService.ts

**Fix category mapping:**
```typescript
// CŨ - SAI
private standardizeCategory(category?: string): string {
  const categoryMap = {
    'laptop': 'HARDWARE',  // ❌ SAI
    'máy tính': 'HARDWARE',  // ❌ SAI
  };
}

// MỚI - ĐÚNG
private standardizeCategory(category?: string): string {
  const categoryMap = {
    'laptop': 'COMPUTER',  // ✅ ĐÚNG
    'máy tính': 'COMPUTER',
    'desktop': 'COMPUTER',
    'server': 'SERVER',
    'router': 'NETWORK_DEVICE',
    'switch': 'NETWORK_DEVICE',
    'phone': 'MOBILE',
    'mobile': 'MOBILE',
    'điện thoại': 'MOBILE',
    'printer': 'PRINTER',
    'máy in': 'PRINTER',
  };
}
```

**Update table name:**
```typescript
// CŨ
await supabase.from('basic_assets').insert(...)  // ❌

// MỚI
await supabase.from('assets').insert(...)  // ✅
```

### 2. employeeImportService.ts (MỚI)

**Tạo service mới:**
```typescript
export class EmployeeImportService {
  async importEmployeesToProfiles(data: EmployeeData[]) {
    // Map columns: TÊN, VỊ TRÍ, BỘ PHẬN, LIÊN HỆ, EMAIL
    // Insert to profiles table
    // Generate employee_code
    // Determine role based on position
  }
}
```

### 3. paymentService.ts (MỚI)

**Tạo service mới:**
```typescript
export class PaymentService {
  // Generate monthly payment schedule
  async generatePaymentSchedule(
    assetId: UUID,
    startDate: Date,
    months: number,
    amount: number
  ): Promise<Payment[]> {
    // Auto-create PENDING payments for next N months
  }

  // Record payment
  async recordPayment(paymentId: UUID, data: PaymentData): Promise<void> {
    // Update status to PAID
    // Save invoice, transaction ID, etc.
  }

  // Get upcoming payments (due in next 7 days)
  async getUpcomingPayments(): Promise<Payment[]> {
    // Query with due_date filter
  }
}
```

---

## 📝 CHECKLIST FIX BUG

### Phase 1: Database Migration ✅

- [x] Backup existing data
- [x] Create new tables with optimized schema
- [x] Add foreign keys
- [x] Create indexes
- [x] Setup triggers
- [x] Setup RLS policies
- [x] Create views

### Phase 2: Backend Services

- [ ] Fix assetImportService.ts category mapping
- [ ] Update table name từ `basic_assets` → `assets`
- [ ] Create employeeImportService.ts
- [ ] Create paymentService.ts
- [ ] Update API routes (nếu có)

### Phase 3: Frontend Components

- [ ] Update BasicAssetsManager.tsx
  - [ ] Fix category enum
  - [ ] Add 9 status options
  - [ ] Add 6 condition options
  - [ ] Add all missing fields (40+ fields)
  - [ ] Fix assigned_to → assigned_to_user_id
- [ ] Update UserResourcesManager.tsx
  - [ ] Remove HARDWARE_DEVICE, SIM_CARD
  - [ ] Add employee_user_id FK
  - [ ] Add related_asset_id, related_contract_id
- [ ] Merge NetworkDevicesManager vào BasicAssetsManager
- [ ] Create PaymentTracker.tsx
- [ ] Create EmployeeManagement.tsx
- [ ] Create UnifiedAssetDashboard.tsx

### Phase 4: Permissions

- [ ] Update usePermissions hook
  - [ ] Add asset permissions
  - [ ] Add payment permissions
  - [ ] Add employee permissions
- [ ] Update roles table (nếu cần)
- [ ] Test RLS policies
- [ ] Verify permissions cho tất cả actions

### Phase 5: Data Import

- [ ] Import danh sách nhân viên (42 người)
- [ ] Link existing assets với employees
- [ ] Import assets data (nếu cần)
- [ ] Create payment schedules cho digital assets

### Phase 6: Testing

- [ ] Test CRUD operations
- [ ] Test foreign key constraints
- [ ] Test RLS policies
- [ ] Test permissions
- [ ] Test payment tracking
- [ ] Test employee allocation
- [ ] Performance testing với indexes

---

## 🚨 LƯU Ý QUAN TRỌNG KHI FIX BUG

### 1. Database

- ✅ Luôn test trên backup trước
- ✅ Kiểm tra foreign keys trước khi delete
- ✅ Verify indexes đã được tạo (chạy `\d+ assets`)
- ✅ Check RLS policies (`SELECT * FROM pg_policies WHERE tablename = 'assets'`)

### 2. Frontend

- ✅ Update TypeScript interfaces TRƯỚC
- ✅ Test form validation
- ✅ Verify enum values khớp với database
- ✅ Test permission checks

### 3. Security

- ✅ ENCRYPT passwords trước khi save
- ✅ NEVER log encrypted passwords
- ✅ Test RLS policies với nhiều roles
- ✅ Verify API không bypass RLS

### 4. Performance

- ✅ Use indexes cho WHERE clauses
- ✅ Use views cho complex queries
- ✅ Limit SELECT * - chỉ lấy cột cần thiết
- ✅ Implement pagination

---

## 🔗 FOREIGN KEY RELATIONSHIPS

```
profiles (id)
  ← assets.assigned_to_user_id
  ← assets.assigned_by_user_id
  ← user_resources.employee_user_id
  ← user_resources.handover_to_user_id
  ← profiles.manager_id (self-reference)
  ← asset_payments.approved_by
  ← asset_payments.processed_by

assets (id)
  ← asset_contract_relations.asset_id
  ← asset_payments.asset_id
  ← user_resources.related_asset_id

contracts (id)
  ← asset_contract_relations.contract_id
  ← asset_payments.contract_id
  ← user_resources.related_contract_id
```

---

## 📞 SUPPORT

Nếu có vấn đề:
1. Check migration logs
2. Verify backups tồn tại
3. Check RLS policies
4. Review this document
5. Test với user có quyền khác nhau

---

**Document version:** 1.0
**Last updated:** 2025-12-14
**Author:** Claude Code Assistant
