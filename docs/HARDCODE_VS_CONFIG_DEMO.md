# 🔄 Hardcode vs Config-Driven: Live Demo

## 📋 Scenario: Import Sheet "Internet, vien thong"

---

## ❌ CÁCH 1: HARDCODE (Old Way)

### File: `src/pages/ExcelImport.tsx` (Before)

```typescript
// ❌ 500+ dòng code hardcoded như này:

const importContracts = async (workbook: XLSX.WorkBook) => {
  const contractSheets = [
    {
      index: 0,                    // ❌ Hardcoded sheet index
      name: 'Internet, vien thong',
      type: 'SERVICE'              // ❌ Hardcoded type
    }
  ];

  for (const sheetInfo of contractSheets) {
    try {
      const sheet = workbook.Sheets[workbook.SheetNames[sheetInfo.index]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];

      const contracts = [];
      for (let i = 1; i < data.length; i++) {  // ❌ Hardcoded skipRows
        const row = data[i];
        if (!row || row.every(cell => !cell)) continue;

        // ❌ ❌ ❌ HARDCODED COLUMN MAPPINGS - Magic numbers everywhere!
        let contractData: any = {
          contract_type: sheetInfo.type,  // ❌ Hardcoded
          department: 'IT',               // ❌ Hardcoded
          status: 'ACTIVE',               // ❌ Hardcoded
          start_date: new Date().toISOString().split('T')[0]
        };

        // ❌ Column indexes hardcoded - Không biết column nào là gì!
        contractData.location = row[0];           // Column 0 là gì?
        contractData.ip_addresses = row[1];       // Column 1 là gì?
        contractData.admin_username = row[2];     // Column 2 là gì?
        contractData.admin_password = row[3];     // Column 3 là gì?
        contractData.wifi_ssid = row[4];          // Column 4 là gì?
        contractData.wifi_password = row[5];      // Column 5 là gì?
        contractData.counterparty_name = row[6];  // Column 6 là gì?
        contractData.payment_terms = row[7];      // Column 7 là gì?
        contractData.notes = row[8];              // Column 8 là gì?

        // ❌ Row validation hardcoded
        const provider = row[6];
        if (!provider || provider === 'Nhà mạng') continue;

        // ❌ Unique key generation hardcoded
        contractData.contract_number = `NET-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // ❌ Title generation hardcoded
        contractData.contract_title = `${row[0] || 'Internet'} - ${provider}`;

        contracts.push(contractData);
      }

      // Insert to database
      const { data: inserted, error } = await supabase
        .from('contracts')
        .insert(contracts);

      console.log(error ? 'Failed' : 'Success');
    } catch (error) {
      console.error(error);
    }
  }
};

// ❌ Thêm 3 sheets nữa → Copy-paste 400 dòng code tương tự!
// ❌ Tổng cộng: 1500+ dòng code cho 4 sheets contracts
```

### ⚠️ Vấn đề:

1. **Magic Numbers Everywhere:** `row[0]`, `row[6]`, `row[8]` - Không ai biết column này là gì!
2. **Duplicate Code:** Copy-paste logic cho mỗi sheet
3. **Hard to Maintain:** Sửa 1 chỗ phải sửa nhiều nơi
4. **No Flexibility:** Column index thay đổi = Phải sửa code + Deploy
5. **Business Logic in Code:** Validation rules buried trong code
6. **Testing Nightmare:** Phải deploy mới test được

---

## ✅ CÁCH 2: CONFIG-DRIVEN (New Way)

### Step 1: Config trong Database (`app_config` table)

```sql
-- Insert config vào database (1 lần duy nhất)
INSERT INTO app_config (key, value, category, data_type) VALUES (
  'import_sheet_0_internet',
  '{
    "sheetIndex": 0,
    "sheetName": "Internet, vien thong",
    "targetTable": "contracts",
    "skipRows": 1,
    "columnMappings": [
      { "excelColumn": 0, "dbField": "location", "description": "Office location" },
      { "excelColumn": 1, "dbField": "ip_addresses", "description": "Router IP" },
      { "excelColumn": 2, "dbField": "admin_username", "description": "Router admin user" },
      { "excelColumn": 3, "dbField": "admin_password", "description": "Router password" },
      { "excelColumn": 4, "dbField": "wifi_ssid", "description": "WiFi network name" },
      { "excelColumn": 5, "dbField": "wifi_password", "description": "WiFi password" },
      { "excelColumn": 6, "dbField": "counterparty_name", "required": true, "description": "ISP Provider" },
      { "excelColumn": 7, "dbField": "payment_terms", "description": "Package info" },
      { "excelColumn": 8, "dbField": "notes", "description": "Additional notes" }
    ],
    "defaultValues": {
      "contract_type": "SERVICE",
      "department": "IT",
      "status": "ACTIVE"
    },
    "rowValidator": "return row[6] && row[6] !== ''Nhà mạng'';",
    "uniqueKeyPrefix": "NET",
    "enabled": true
  }',
  'import_mapping',
  'json'
);
```

### Step 2: Generic Import Engine (Chỉ 1 function duy nhất!)

```typescript
// File: src/services/genericImportEngine.ts
// ✅ Chỉ ~200 dòng code - Xử lý TẤT CẢ sheets!

export async function importFromExcel(
  file: File,
  onProgress?: (result: ImportResult) => void
): Promise<ImportResult[]> {

  // ✅ Load configs từ database
  const configs = await loadImportConfigs();

  // ✅ Parse Excel
  const workbook = XLSX.read(await file.arrayBuffer());

  // ✅ Process mỗi sheet theo config
  const results: ImportResult[] = [];
  for (const config of configs) {
    if (!config.enabled) continue;

    const result = await processSheet(workbook, config);
    results.push(result);
    onProgress?.(result);
  }

  return results;
}

// ✅ Generic function - Works cho TẤT CẢ sheets!
async function processSheet(
  workbook: XLSX.WorkBook,
  config: ImportSheetConfig  // ← Config từ database
): Promise<ImportResult> {

  // Get sheet
  const sheet = workbook.Sheets[workbook.SheetNames[config.sheetIndex]];
  const rawData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  // Parse rows theo config
  const records = [];
  for (let i = config.skipRows; i < rawData.length; i++) {
    const row = rawData[i];

    // ✅ Validate theo config
    if (config.rowValidator && !validateRow(row, config.rowValidator)) {
      continue;
    }

    // ✅ Parse row theo column mappings
    const record = parseRow(row, config, i);
    if (record) records.push(record);
  }

  // ✅ Batch insert
  const { data, error } = await supabase
    .from(config.targetTable)
    .insert(records);

  return {
    success: !error,
    sheet: config.sheetName,
    recordsInserted: data?.length || 0
  };
}

// ✅ Generic row parser - Đọc config và apply!
function parseRow(
  row: any[],
  config: ImportSheetConfig,
  rowIndex: number
): Record<string, any> | null {

  const record: Record<string, any> = {};

  // ✅ Apply default values từ config
  Object.assign(record, config.defaultValues);

  // ✅ Apply column mappings từ config
  for (const mapping of config.columnMappings) {
    let value = row[mapping.excelColumn];

    // ✅ Apply transform nếu có
    if (mapping.transform) {
      value = applyTransform(value, mapping.transform);
    }

    // ✅ Check required
    if (mapping.required && !value) {
      return null; // Skip invalid row
    }

    record[mapping.dbField] = value;
  }

  // ✅ Generate unique key
  record.contract_number = generateUniqueKey(
    config.uniqueKeyPrefix,
    row,
    rowIndex
  );

  return record;
}
```

### ✅ Lợi ích:

1. **Self-Documenting:** Config có `description` - Rõ ràng column nào là gì!
2. **No Duplication:** 1 function xử lý TẤT CẢ sheets
3. **Easy to Maintain:** Sửa config, không sửa code
4. **Flexible:** Thêm/sửa sheet = Thêm/sửa config
5. **Business-Friendly:** Config JSON dễ hiểu
6. **Instant Testing:** Sửa config → Test ngay

---

## 🎯 Demo: Thay đổi Column Index

### Scenario: Excel file mới có thêm 1 cột → Provider chuyển từ column 6 → 7

#### ❌ Với Hardcode:

```typescript
// 1. Mở file ExcelImport.tsx
// 2. Tìm dòng: contractData.counterparty_name = row[6];
// 3. Sửa thành: contractData.counterparty_name = row[7];
// 4. Tìm dòng: const provider = row[6];
// 5. Sửa thành: const provider = row[7];
// 6. git commit -m "Fix column index"
// 7. git push
// 8. Deploy to server (wait 5-10 minutes)
// 9. Test

// ⏱️ Total time: 15-20 minutes
// 🔧 Files changed: 1
// 📝 Lines changed: 2
// 🚀 Deploy required: YES
```

#### ✅ Với Config:

```typescript
// 1. Navigate to /app-config page
// 2. Search: "import_sheet_0"
// 3. Click Edit
// 4. Find: "excelColumn": 6, "dbField": "counterparty_name"
// 5. Change to: "excelColumn": 7
// 6. Click Save
// 7. Navigate to /import-config-setup
// 8. Upload Excel → Import → Test

// ⏱️ Total time: 2 minutes
// 🔧 Files changed: 0
// 📝 Database rows updated: 1
// 🚀 Deploy required: NO
```

---

## 🎯 Demo: Thêm Sheet Mới

### Scenario: Có thêm sheet "Cloud Services" cần import

#### ❌ Với Hardcode:

```typescript
// 1. Mở ExcelImport.tsx
// 2. Copy-paste 100 dòng code từ sheet khác
// 3. Sửa tất cả column indexes (15+ chỗ)
// 4. Sửa validation logic
// 5. Sửa unique key prefix
// 6. Test locally
// 7. Fix bugs (2-3 rounds)
// 8. git commit + push
// 9. Deploy (wait 10 min)
// 10. Test production

// ⏱️ Total time: 1-2 hours
// 🔧 Files changed: 1
// 📝 Lines added: 100+
// 🚀 Deploy required: YES
// 🐛 Bugs likely: YES
```

#### ✅ Với Config:

```typescript
// 1. Navigate to /app-config
// 2. Click "Add New Config"
// 3. Copy config từ sheet tương tự
// 4. Sửa sheetIndex, columnMappings (paste JSON)
// 5. Click Save
// 6. Test import ngay!

// ⏱️ Total time: 5-10 minutes
// 🔧 Files changed: 0
// 📝 Database rows added: 1
// 🚀 Deploy required: NO
// 🐛 Bugs likely: NO (re-use proven code)
```

---

## 📊 Code Comparison: Lines of Code

### Hardcoded Approach:
```
ExcelImport.tsx
├── importContracts()     400 lines
├── importAssets()        600 lines
├── importUserResources() 300 lines
└── importNetworkDevices() 200 lines
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total: 1,500+ lines
```

### Config-Driven Approach:
```
importConfigService.ts     150 lines (load configs)
genericImportEngine.ts     200 lines (generic processor)
app_config table           15 rows (configs)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total: 350 lines + 15 configs
```

**Reduction: 75% less code!**

---

## 🎉 Real-World Example

### Before (Hardcoded):
```typescript
// Developer workflow:
1. PM: "Provider column moved to column 8"
2. Dev: Opens code editor
3. Dev: Finds all row[6] references
4. Dev: Changes to row[8]
5. Dev: Commits, pushes
6. Dev: Waits for CI/CD (10 min)
7. Dev: Deploys to staging
8. QA: Tests staging
9. Dev: Deploys to production
10. Done!

Time: 2-3 hours
People involved: 2 (Dev + QA)
Risk: Medium (code change)
```

### After (Config-Driven):
```typescript
// Admin workflow:
1. PM: "Provider column moved to column 8"
2. Admin: Opens /app-config
3. Admin: Edits config, changes 6 → 8
4. Admin: Saves
5. Admin: Tests import → Works!
6. Done!

Time: 3 minutes
People involved: 1 (Admin)
Risk: Low (config change, rollback easy)
```

---

## 💡 Bonus: Config History & Rollback

### With Config in Database:

```sql
-- See all config changes
SELECT * FROM app_config_history
WHERE key = 'import_sheet_0_internet'
ORDER BY updated_at DESC;

-- Rollback to previous version
UPDATE app_config
SET value = (
  SELECT value FROM app_config_history
  WHERE key = 'import_sheet_0_internet'
  ORDER BY updated_at DESC
  LIMIT 1 OFFSET 1
)
WHERE key = 'import_sheet_0_internet';
```

### With Hardcoded:
```bash
# Must use git
git log -- src/pages/ExcelImport.tsx
git revert <commit>
git push
# Wait for deploy...
```

---

## 🎯 Summary: Why Config-Driven Wins

| Criteria | Hardcoded | Config-Driven |
|----------|-----------|---------------|
| **Lines of Code** | 1,500+ | 350 |
| **Add New Sheet** | 1-2 hours | 5 minutes |
| **Fix Column Index** | 20 minutes + Deploy | 2 minutes |
| **Who Can Change** | Only devs | Admin users |
| **Testing** | Must deploy first | Test instantly |
| **Rollback** | Git revert + Deploy | Update 1 row |
| **Documentation** | Comments (often outdated) | Self-documenting |
| **Maintenance** | Hard (duplicate code) | Easy (DRY) |
| **Flexibility** | Low | High |
| **Learning Curve** | Low | Medium |

---

## 🚀 Next: Live Demo!

Bây giờ tôi sẽ show cho bạn thực tế:
1. Navigate to `/app-config` page
2. Add 1 config cho Sheet "Internet"
3. Test import ngay
4. Sửa config (change column index)
5. Test lại → Thấy khác biệt ngay!

Ready? 🎮
