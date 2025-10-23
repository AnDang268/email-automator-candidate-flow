# CV Import Testing Guide

## 🎯 What Was Fixed

This guide helps you test the CV import improvements that were implemented:

1. ✅ **Auto-Close Dialog**: Dialog now automatically closes after successful or failed imports
2. ✅ **Auto-Import Feature**: New toggle to automatically start import after file selection
3. ✅ **Better Error Handling**: Validation errors no longer break the entire import process
4. ✅ **Linting Fixes**: Cleaned up regex patterns in email/phone matching

---

## 🧪 Test Scenarios

### Test 1: Auto-Close After Successful Import

**Steps:**
1. Open the Import Candidates dialog
2. Select a valid CV file (PDF format recommended)
3. Make sure Auto-Import is OFF (toggle should be unchecked)
4. Click the "Import" button
5. Wait for import to complete

**Expected Result:**
- ✅ Success toast appears showing candidate imported
- ✅ Dialog automatically closes after 2 seconds
- ✅ Candidate list refreshes showing new candidate

---

### Test 2: Auto-Close After Failed Import

**Steps:**
1. Open the Import Candidates dialog
2. Select an invalid PDF file (e.g., corrupted or empty PDF)
3. Make sure Auto-Import is OFF
4. Click the "Import" button
5. Wait for import to fail

**Expected Result:**
- ❌ Error toast appears showing why import failed
- ✅ Dialog automatically closes after 4 seconds
- ✅ No new candidate added to list

---

### Test 3: Auto-Import Feature ON

**Steps:**
1. Open the Import Candidates dialog
2. Turn ON the "Tự động import sau khi chọn file (Auto Import)" toggle
3. Select a valid CV file using drag-and-drop or file picker
4. **Do NOT click the Import button**

**Expected Result:**
- ✅ Toast shows "Đang tự động import..." message
- ✅ Import starts automatically within 0.5 seconds
- ✅ Progress indicators show import status
- ✅ Dialog auto-closes after completion (2 seconds)

---

### Test 4: Auto-Import Feature OFF (Default Behavior)

**Steps:**
1. Open the Import Candidates dialog
2. Make sure "Auto Import" toggle is OFF (default)
3. Select a valid CV file

**Expected Result:**
- ✅ Toast shows "Click 'Import' để bắt đầu" message
- ✅ Import does NOT start automatically
- ✅ Import button remains enabled
- ✅ User must manually click "Import" to start

---

### Test 5: Batch Import with Mixed Results

**Steps:**
1. Open the Import Candidates dialog
2. Select multiple CV files (mix of valid and invalid)
3. Turn Auto-Import OFF
4. Click the "Import" button
5. Watch as files are processed sequentially

**Expected Result:**
- ✅ Each file shows processing status
- ✅ Valid files import successfully
- ✅ Invalid files show error status but don't stop the batch
- ✅ Final summary toast shows: "X thành công | Y thất bại | Z trùng lặp"
- ✅ Dialog auto-closes after 2 seconds if ANY file succeeded
- ✅ Dialog auto-closes after 4 seconds if ALL files failed

---

### Test 6: Validation Error Recovery

**Steps:**
1. Create a test PDF with metadata/garbage as the name (e.g., "Producer: Adobe PDF Library")
2. Open Import dialog with AI Mode ON
3. Select the problematic PDF
4. Try to import

**Expected Result:**
- ❌ Toast shows "Tên ứng viên không hợp lệ" error
- ✅ File marked as failed with clear error message
- ✅ If batch import, continues to next file
- ✅ Dialog eventually auto-closes (doesn't hang)

---

### Test 7: Name Format Validation

**Steps:**
1. Create/use a CV where extracted name is unreasonable:
   - Too short (< 5 characters)
   - Too long (> 50 characters)
   - Wrong word count (< 2 or > 5 words)
2. Import the CV

**Expected Result:**
- ❌ Toast shows "Tên ứng viên không đúng định dạng" error
- ✅ Import fails with descriptive error
- ✅ Dialog auto-closes without crashing

---

## 🔍 UI Elements to Check

### New Toggle in Dialog:

Location: Inside the "Processing Mode Selector" card, below the "AI Mode" toggle

```
☐ Sử dụng AI để trích xuất dữ liệu từ PDF
☐ Tự động import sau khi chọn file (Auto Import)   <- NEW!
```

### Toast Messages Updated:

**Single File Selected (Auto-Import OFF):**
- "✅ File được chọn"
- "filename.pdf - Click 'Import' để bắt đầu."

**Single File Selected (Auto-Import ON):**
- "✅ File được chọn"
- "filename.pdf - Đang tự động import..."

**Multiple Files (Auto-Import OFF):**
- "✅ Nhiều file được chọn"
- "Đã chọn 3 files. Click 'Import' để xử lý tuần tự tất cả files."

**Multiple Files (Auto-Import ON):**
- "✅ Nhiều file được chọn"
- "Đã chọn 3 files. Đang tự động import..."

---

## 📊 Expected Behavior Summary

| Scenario | Auto-Import OFF | Auto-Import ON |
|----------|----------------|----------------|
| File selected | Shows "Click Import" message | Starts import automatically |
| Import succeeds | Dialog closes in 2s | Dialog closes in 2s |
| Import fails | Dialog closes in 4s | Dialog closes in 4s |
| Validation error | Continues to next file | Continues to next file |
| Early return issue | ❌ Fixed - no more stuck dialog | ❌ Fixed - no more stuck dialog |

---

## 🐛 Known Issues That Were Fixed

### Before:
1. ❌ Dialog would hang open if validation failed (early `return` statements)
2. ❌ No auto-import feature available
3. ❌ Linting errors in regex patterns
4. ❌ Validation errors would stop entire batch import

### After:
1. ✅ Dialog always closes after completion (2s success, 4s failure)
2. ✅ Auto-import toggle available in UI
3. ✅ Clean regex patterns without linting errors
4. ✅ Validation errors mark file as failed but continue batch

---

## 🛠️ Developer Notes

### Code Changes Summary:

**File:** `src/components/ImportCandidatesDialog.tsx`

**Key Changes:**
1. Lines 123-124: Added `autoImport` state and `autoImportTriggeredRef`
2. Lines 207-216: Auto-import trigger useEffect
3. Lines 321-337: Updated toast messages for file selection
4. Lines 369-377: Auto-import flag setting in onDrop
5. Lines 543-595: Changed `return` to `continue` for validation errors
6. Lines 1129-1203: Auto-close logic for both success and failure scenarios
7. Lines 1640-1652: UI toggle for auto-import feature

**Regex Fixes:**
- Line 819: `/[\w.-]+@[\w.-]+\.\w+/` (removed unnecessary escapes)
- Line 820: `/[\d\s()+-]{10,}/` (removed unnecessary escapes)
- Line 895: Same email regex fix
- Line 896: Same phone regex fix

---

## 📞 Support

If you encounter any issues during testing:

1. Check browser console for detailed error logs
2. Look for console messages starting with:
   - `🚀 Auto-import enabled...`
   - `🚪 Auto-closing import dialog...`
   - `❌ REJECTED - Name format unreasonable...`
3. Verify the toggle is properly showing in the UI
4. Test with AI Mode both ON and OFF

---

**Testing Checklist:**

- [ ] Test 1: Auto-close after successful import
- [ ] Test 2: Auto-close after failed import
- [ ] Test 3: Auto-import ON functionality
- [ ] Test 4: Auto-import OFF (default behavior)
- [ ] Test 5: Batch import with mixed results
- [ ] Test 6: Validation error recovery
- [ ] Test 7: Name format validation
- [ ] Verify new UI toggle is visible
- [ ] Check toast messages are correct
- [ ] Confirm no console errors during import

---

**Last Updated:** 2025-10-23
**Related PR:** copilot/improve-email-import-functionality
