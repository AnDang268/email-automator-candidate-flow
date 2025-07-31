# 🚀 Hướng dẫn Nâng cấp Batch Processing

## 📋 Tổng quan

Giải pháp này **mở rộng workflow hiện tại** để hỗ trợ xử lý nhiều file cùng lúc, **giữ nguyên 100% logic processing** đã hoạt động.

## 🎯 Nguyên lý

### ✅ Ưu điểm
- **Tái sử dụng hoàn toàn** logic hiện tại 
- **Không thay đổi** nodes đã hoạt động
- **Thêm nhánh mới** cho batch processing
- **Dễ debug** và monitor

### 🔄 Cách hoạt động
```
Batch Trigger → List Files → Filter New → Convert Format → Existing Flow
                                                        ↓
                                            Download → Extract → Gemini → DB
```

## 🛠️ Cách triển khai

### Bước 1: Thêm Batch Processing Nodes

Copy các nodes từ file `batch-enhancement-solution.json` và thêm vào workflow hiện tại:

1. **🔄 Batch Process Trigger** - Webhook để trigger batch
2. **📂 List All PDF Files** - Lấy tất cả PDF từ Google Drive  
3. **🔍 Get Processed Files** - Lấy files đã xử lý từ DB
4. **🔄 Filter New Files** - Lọc files chưa xử lý
5. **📊 Check Has Files** - Kiểm tra có files mới không
6. **🔄 Convert to Single Format** - Chuyển format để tái sử dụng logic cũ

### Bước 2: Kết nối với Flow hiện tại

Kết nối node **🔄 Convert to Single Format** với node **Download File1** trong workflow hiện tại.

### Bước 3: Cập nhật Process Trigger1 (Tùy chọn)

Thêm logic phân biệt batch vs single file:

```javascript
const triggerData = $input.first().json;

console.log('Processing file trigger...');
console.log('Type:', triggerData.batchInfo ? 'Batch' : 'Single');

let fileId = triggerData.id || triggerData.Id || triggerData.fileId;

if (!fileId) {
  throw new Error('No valid file ID found');
}

const delay = new Promise(resolve => setTimeout(resolve, 3000));
await delay;

return [{
  json: {
    fileId: fileId,
    fileName: triggerData.name || 'unknown.pdf',
    mimeType: triggerData.mimeType || 'application/pdf',
    triggerTime: new Date().toISOString(),
    readyForDownload: true,
    // Preserve batch info if exists
    batchInfo: triggerData.batchInfo || null
  }
}];
```

## 🚀 Cách sử dụng

### Single File Processing (Hiện tại)
- Upload file mới vào Google Drive
- Workflow tự động detect và xử lý

### Batch Processing (Mới)
- Call webhook: `POST https://your-n8n-instance.com/webhook/batch-process-files`
- Workflow sẽ:
  1. List tất cả PDF trong folder
  2. Check files nào chưa xử lý
  3. Xử lý tối đa 10 files/lần
  4. Sử dụng logic processing hiện tại

## 📊 Response Format

### Batch có files mới:
```json
{
  "success": true,
  "message": "Successfully processed 5 files",
  "batch_info": {
    "files_processed": 5,
    "files_skipped": 3,
    "total_files_in_drive": 15
  }
}
```

### Batch không có files mới:
```json
{
  "success": true,
  "action": "NO_NEW_FILES",
  "message": "No new files found to process",
  "statistics": {
    "total_files_in_drive": 15,
    "already_processed": 15,
    "new_files_found": 0
  }
}
```

## ⚡ Optimizations

### File Deduplication
- Sử dụng bảng `documents` với field `file_id`
- Query: `SELECT file_id FROM documents WHERE file_id IS NOT NULL`
- So sánh với Google Drive file list

### Batch Size Limiting  
- Mặc định: 10 files/batch để tránh timeout
- Có thể điều chỉnh trong node **🔄 Filter New Files**

### Error Handling
- Nếu 1 file lỗi, các files khác vẫn được xử lý
- Sử dụng `continueOnFail: true` cho critical nodes

## 🔧 Configuration

### Google Drive Folder ID
Cập nhật trong node **📂 List All PDF Files**:
```javascript
"query": "mimeType='application/pdf' and 'YOUR_FOLDER_ID' in parents"
```

### Batch Size
Cập nhật trong node **🔄 Filter New Files**:
```javascript
const filesToProcess = newFiles.slice(0, 20); // Tăng từ 10 lên 20
```

### Webhook Path
Cập nhật trong node **🔄 Batch Process Trigger**:
```javascript
"path": "your-custom-batch-path"
```

## 🎯 Testing

### Test Single File
1. Upload 1 PDF vào Google Drive
2. Verify workflow chạy tự động

### Test Batch Processing  
1. Upload nhiều PDFs vào Google Drive
2. Call webhook batch
3. Verify tất cả files được xử lý

### Test Deduplication
1. Run batch 2 lần 
2. Verify lần 2 return "No new files"

## 🚨 Lưu ý quan trọng

1. **Không xóa** nodes hiện tại
2. **Chỉ thêm** nodes mới
3. **Test kỹ** trước khi production
4. **Monitor** performance với files lớn
5. **Backup** workflow trước khi modify

## 📞 Support

Nếu gặp vấn đề:
1. Check logs của từng node
2. Verify Google Drive credentials
3. Check Supabase connection
4. Test với 1-2 files trước khi batch lớn 