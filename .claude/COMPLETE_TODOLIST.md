# 📋 Complete TodoList - Asset Management System

**Last Updated:** 2025-10-10 18:35
**Project:** Email Automator - Asset Management Module
**Status:** 🔴 In Progress

---

## 🎯 Core Principles (từ CLAUDE.md)

### 1. Database Structure - 3 Main Tables
- ✅ `basic_assets` - Tất cả tài sản vật chất (8 categories)
- ⚠️ `user_resources` - Tài nguyên user (emails, SIMs, licenses) - **CHƯA CÓ UI**
- ⚠️ `contracts` - Hợp đồng dịch vụ - **ĐANG FIX MAPPING**

### 2. Import/Export System - 16 CSV Templates
- Config location: `src/config/importConfigs.ts`
- Google Sheet: [Link](https://docs.google.com/spreadsheets/d/1HbIT2XE1G0CqYowNwEmCvUjYLY-QK6wtweIu3-agWJM/edit)
- Templates: 16 sheets mapping to 3 tables

---

## 🔥 Critical Issues (Ưu tiên cao nhất)

### 1. ✅ FIXED: Buffer is not defined
- **Problem:** Contract page crash với lỗi Buffer
- **Solution:**
  - Added polyfills to `vite.config.ts`
  - Installed: buffer, process, stream-browserify, util
- **Status:** ✅ COMPLETED

### 2. 🔴 IN PROGRESS: Contract Interface Incomplete
- **Problem:** ContractsManager.tsx thiếu ~40 fields so với database schema
- **Solution:**
  - ✅ Created `src/types/contract.ts` với comprehensive interface
  - 🔄 Đang update ContractsManager để dùng types mới
- **Missing Fields:**
  - Admin access: admin_url, admin_username, admin_password
  - Network/Domain: dns_servers, nameservers, wifi_ssid, domain_registrar
  - Notifications: notification_recipients, email_template_id
  - Approval: renewal_approver, requires_approval
- **Missing Enums:**
  - contract_type: `HOSTING`, `DOMAIN`
  - status: `PENDING_RENEWAL`

### 3. 🔴 TODO: Network Infrastructure Mapping
- **Problem:** NetworkInfrastructureManagement.tsx có thể đang query sai table
- **Expected:** Should query `basic_assets` với category='NETWORK_DEVICE'
- **Migration Note:** `network_devices` table đã merged vào `basic_assets` (theo DATABASE.md)
- **Action Required:**
  - Read NetworkInfrastructureManagement.tsx
  - Check table name being queried
  - Verify category filter
  - Update if needed

### 4. 🔴 TODO: Missing User Resources Manager
- **Problem:** Không có UI để quản lý `user_resources` table
- **Requirements:**
  - Create `UserResourcesManager.tsx` component
  - Support 3 resource types:
    - EMAIL_ACCOUNT
    - SIM_CARD
    - SOFTWARE_LICENSE
  - Full CRUD operations
  - Import/Export functionality
- **Reference:** Similar to BasicAssetsManager pattern

### 5. ⚠️ TODO: Missing Import/Export UI
- **Problem:** Một số manager pages thiếu Import/Export buttons
- **Check List:**
  - ✅ BasicAssetsManager.tsx - HAS import/export
  - ❓ ContractsManager.tsx - TO VERIFY
  - ❓ NetworkInfrastructureManagement.tsx - TO VERIFY
  - ❌ UserResourcesManager.tsx - DOESN'T EXIST YET
- **Components Available:**
  - `ImportButton` from '@/components/ImportExport'
  - `ExportButton` from '@/components/ImportExport'
- **Import Configs:**
  - `src/config/importConfigs.ts` - All 16 configs defined

### 6. ⚠️ TODO: basic_assets Table Empty
- **Problem:** Table tồn tại nhưng chưa có data
- **RLS Issue:** Policies blocking inserts
- **Current Status:**
  - ✅ RLS disabled temporarily for dev
  - ❌ Sample data insert failed (policy still blocking)
- **Action Required:**
  - Fix RLS policies properly
  - Insert sample data from Google Sheet
  - Re-enable RLS with correct policies

---

## 📊 16 CSV Templates Mapping (từ DATABASE.md)

### basic_assets (8 templates → 62 records)
| # | Template | Category | Records |
|---|----------|----------|---------|
| 02 | Laptops | COMPUTER | 17 |
| 03 | Mobiles | MOBILE | 11 |
| 04 | Printers | PRINTER | 7 |
| 10 | Network Devices | NETWORK_DEVICE | 4 |
| 12 | Server | SERVER | 5 |
| 14 | Meeting Room Equipment | MEETING_EQUIPMENT | 6 |
| 15 | Camera System | CAMERA | 5 |
| 16 | Purchase Plan | OTHER | 7 |

### user_resources (5 templates → 84 records)
| # | Template | Resource Type | Records |
|---|----------|---------------|---------|
| 05 | SIM Cards | SIM_CARD | 15 |
| 06 | Email Accounts | EMAIL_ACCOUNT | 12 |
| 07 | Software Licenses | SOFTWARE_LICENSE | 32 |
| 11 | Email Tflexvn | EMAIL_ACCOUNT | 5 |
| 13 | Email KTT | EMAIL_ACCOUNT | 22 |

### contracts (2 templates → 16 records)
| # | Template | Contract Type | Records |
|---|----------|---------------|---------|
| 08 | Software Contracts | SERVICE | 14 |
| 09 | Domain Contracts | DOMAIN | 2 |

**Total: 15 templates = 162 records across 3 tables**

---

## 🎯 Task Breakdown by Priority

### 🔴 HIGH PRIORITY (Do Now)

#### Task 1: Fix Contract Interface & Form
**Files:**
- ✅ `src/types/contract.ts` - CREATED
- 🔄 `src/components/ContractsManager.tsx` - UPDATE NEEDED
- `src/services/contractConfigService.ts` - UPDATE NEEDED

**Steps:**
1. Import Contract types from `src/types/contract.ts`
2. Update interface definition
3. Update form with Tabs for grouping:
   - Tab 1: Basic Info (contract_number, title, type, counterparty)
   - Tab 2: Financial (value, payment_schedule, dates)
   - Tab 3: Access (admin_url, username, password, FTP)
   - Tab 4: Network/Domain (dns, wifi, domain_registrar)
   - Tab 5: Notifications (recipients, templates)
4. Update CRUD operations to handle all fields
5. Test create/edit/delete

#### Task 2: Verify Network Infrastructure Mapping
**Files:**
- `src/pages/NetworkInfrastructureManagement.tsx`
- `src/components/NetworkInfrastructure*.tsx` (if exists)

**Steps:**
1. Read NetworkInfrastructureManagement component
2. Check: Is it querying `basic_assets` or `network_devices`?
3. Check: Does it filter by category='NETWORK_DEVICE'?
4. If wrong: Update to query basic_assets
5. Verify fields mapping match schema
6. Test CRUD operations

#### Task 3: Create User Resources Manager
**Files to Create:**
- `src/components/UserResourcesManager.tsx`
- `src/pages/UserResourcesManagement.tsx`
- `src/services/userResourceService.ts` (optional)

**Steps:**
1. Copy BasicAssetsManager.tsx as template
2. Update interface for UserResource
3. Add resource_type filter (EMAIL_ACCOUNT, SIM_CARD, SOFTWARE_LICENSE)
4. Create form with conditional fields based on type:
   - EMAIL: username, password, recovery_email
   - SIM: phone_number, carrier, data_plan
   - LICENSE: license_key, software_version, modules
5. Add Import/Export buttons
6. Add to routing
7. Test all operations

### 🟡 MEDIUM PRIORITY

#### Task 4: Add Import/Export to All Pages
**Check:**
1. ContractsManager - Verify has ImportButton/ExportButton
2. NetworkInfrastructure - Add if missing
3. UserResourcesManager - Add during creation

**Import Configs Available:**
- laptopImportConfig
- mobileImportConfig
- simCardImportConfig
- emailAccountImportConfig
- softwareLicenseImportConfig
- softwareContractImportConfig
- domainContractImportConfig
- networkDeviceImportConfig

#### Task 5: Insert Sample Data
**Data Sources:**
- Google Sheet: 16 tabs with real data
- CSV templates in `docs/google-sheet-templates/`

**Steps:**
1. Fix RLS policies properly
2. Create bulk insert scripts
3. Import all 162 records from Google Sheet
4. Verify data integrity
5. Test queries

### 🟢 LOW PRIORITY

#### Task 6: RLS Policy Refinement
- Re-enable RLS for production
- Create proper policies for authenticated users
- Test with different user roles

#### Task 7: Form Validation
- Add Zod schemas for all forms
- Client-side validation
- Server-side validation

#### Task 8: Error Handling
- Comprehensive error messages
- Retry logic for failed operations
- User-friendly error display

---

## 📁 Key Files & Locations

### Components
```
src/components/
├── BasicAssetsManager.tsx          ✅ Complete with import/export
├── ContractsManager.tsx            🔄 Needs update
├── UserResourcesManager.tsx        ❌ TO CREATE
└── ImportExport/
    ├── ImportButton.tsx            ✅ Ready to use
    ├── ExportButton.tsx            ✅ Ready to use
    └── types.ts                    ✅ Types defined
```

### Pages
```
src/pages/
├── AssetManagement.tsx                    ✅ Uses BasicAssetsManager
├── ContractManagement.tsx                 ✅ Uses ContractsManager
├── NetworkInfrastructureManagement.tsx    ❓ TO CHECK
└── UserResourcesManagement.tsx            ❌ TO CREATE
```

### Config
```
src/config/
└── importConfigs.ts                ✅ All 16 configs defined
```

### Types
```
src/types/
├── contract.ts                     ✅ JUST CREATED
└── userResource.ts                 ❌ TO CREATE
```

### Services
```
src/services/
├── databaseSetupService.ts         ✅ Fixed
├── contractImportService.ts        ⚠️ May need update
└── userResourceService.ts          ❌ TO CREATE
```

---

## 🔗 Dependencies Between Tasks

```
Buffer Fix (✅)
    └─> Contract Interface Fix (🔄)
            └─> Contract Import/Export (⏳)

Network Mapping Check (⏳)
    └─> Network Import/Export (⏳)

User Resources Manager (⏳)
    ├─> Create Component (⏳)
    ├─> Create Page (⏳)
    ├─> Create Types (⏳)
    └─> Add Import/Export (⏳)
            └─> Use existing configs (✅)

RLS Fix (⏳)
    └─> Sample Data Insert (⏳)
            └─> Test All CRUD (⏳)
```

---

## ✅ Completed Tasks

1. ✅ Fixed Buffer polyfill issue
2. ✅ Fixed DatabaseSetupService table naming
3. ✅ Created comprehensive Contract types
4. ✅ Created ASSET_MANAGEMENT_ISSUES.md summary
5. ✅ Created this COMPLETE_TODOLIST.md

---

## 🎯 Next Immediate Actions

1. **Update ContractsManager.tsx** - Import Contract types, update interface
2. **Check NetworkInfrastructureManagement.tsx** - Verify table mapping
3. **Create UserResourcesManager.tsx** - New component from scratch
4. **Verify Import/Export** - on all manager pages
5. **Fix RLS & Insert Data** - Make basic_assets usable

---

## 📞 Questions for User

1. **Priority Order:** Bạn muốn fix task nào trước?
   - [ ] Contract interface update
   - [ ] Network infrastructure check
   - [ ] User resources manager creation
   - [ ] All import/export additions

2. **Sample Data:** Có muốn tôi insert sample data từ Google Sheet không?

3. **Testing:** Có muốn test từng module sau khi fix không?

---

**Status Legend:**
- ✅ Completed
- 🔄 In Progress
- ⏳ Pending
- ❌ Not Started
- ❓ To Verify
- ⚠️ Issues Found
