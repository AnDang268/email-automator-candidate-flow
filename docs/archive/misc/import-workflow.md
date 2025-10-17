# 📥 PDF Import & Batch Import Workflow

## 1. Luồng Import PDF (Từng File)

**Các bước chính:**
1. Người dùng chọn file PDF và nhấn import.
2. Hệ thống gọi service [`pdfImportFix.ts`](../src/services/pdfImportFix.ts) để:
   - Kiểm tra xác thực, kết nối database, quyền storage.
   - Trích xuất nội dung PDF, chuẩn hóa Unicode, loại bỏ metadata lỗi.
   - Kiểm tra trùng lặp ứng viên (email, phone).
   - Tạo bản ghi ứng viên và profile vào database.
   - Lưu nội dung PDF vào bảng `documents`.
3. Kết quả trả về hiển thị trên UI, log chi tiết trong console.

**Thành phần liên quan:**
- [`src/services/pdfImportFix.ts`](../src/services/pdfImportFix.ts)
- [`src/components/ImportCandidatesDialog.tsx`](../src/components/ImportCandidatesDialog.tsx)

---

## 2. Luồng Import Batch PDF (Nhiều File)

**Các bước chính:**
1. Người dùng chọn nhiều file PDF (tối đa 10 file/lần, mỗi file ≤ 10MB).
2. Hệ thống gọi [`batchImportService.ts`](../src/services/batchImportService.ts) hoặc [`enhancedImportService.ts`](../src/services/enhancedImportService.ts) để:
   - Lặp qua từng file, kiểm tra định dạng, kích thước.
   - Nếu là PDF, gọi lại [`pdfImportFix.ts`](../src/services/pdfImportFix.ts) để xử lý như import từng file.
   - Nếu không phải PDF, fallback sang import thường.
   - Ghi nhận tiến trình, lỗi, số lượng thành công/thất bại/trùng lặp.
3. Hiển thị tiến trình real-time, kết quả chi tiết từng file.

**Thành phần liên quan:**
- [`src/services/batchImportService.ts`](../src/services/batchImportService.ts)
- [`src/services/enhancedImportService.ts`](../src/services/enhancedImportService.ts)
- [`src/components/EnhancedBatchImportDialog.tsx`](../src/components/EnhancedBatchImportDialog.tsx)

---

## 3. Sơ đồ tổng quát

```
PDF File(s)
   │
   ├─► [batchImportService] ──► [pdfImportFix] ──► Database (candidates, candidate_profiles, documents)
   │
   └─► [importExportService] (cho file CSV/Excel/JSON)
```

---

## 4. Lưu ý

- Chỉ chọn tối đa 10 file/lần, mỗi file ≤ 10MB.
- Ưu tiên import PDF qua enhanced extraction để đảm bảo dữ liệu sạch, không lỗi Unicode.
- Xem thêm các file:  
  - [BATCH_IMPORT_PDF_FIX_COMPLETE.md](../BATCH_IMPORT_PDF_FIX_COMPLETE.md)
  - [PDF_EXTRACTION_FIX_COMPLETE.md](../PDF_EXTRACTION_FIX_COMPLETE.md)
  - [PDF_IMPORT_FIX_SUMMARY.md](../PDF_IMPORT_FIX_SUMMARY.md)

---

**Trạng thái:** Đã hoàn thiện, sẵn sàng production.
