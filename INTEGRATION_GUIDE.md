# 🔄 Batch Processing Integration Guide

## 📋 Overview
Cách bổ sung **batch processing với smart filtering** vào workflow hiện tại mà không thay đổi cấu trúc cốt lõi.

## 🎯 Logic Flow Mới

```
🔄 Batch Trigger → 📁 List PDF Files → 🗄️ Get Processed → 🔄 Filter New → ❓ Has New? 
                                                                            ↓
                   ← 🎯 Prepare File ← 📦 Process One by One ← [YES] ──────────┘
                           ↓                                   
                   🔌 Connect to existing "Download File1" → ... existing workflow
```

## 🛠️ Cách Tích Hợp

### **Step 1: Thêm Nodes Mới**

1. **Copy từ file `batch-processing-enhancement.json`**
2. **Paste vào workflow hiện tại** (position bên trái trigger cũ)
3. **Update credentials** cho các node Supabase/Google Drive

### **Step 2: Connect Nodes**

```
🔄 Batch Process Trigger (webhook)
    ↓
📁 List All PDF Files (Google Drive search)
    ↓  
🗄️ Get Processed Files (Supabase query)
    ↓
🔄 Filter New Files (Code node)
    ↓
❓ Has New Files? (IF node)
    ↓                    ↓
📦 Process One by One    ✅ No New Files
    ↓
🎯 Prepare File Data
    ↓
🔌 Download File1 (existing node)
```

### **Step 3: Fix Document Insert**

**Trong node "Insert to Supabase: documents":**
- ✅ Settings → Continue On Fail: **ON**
- ✅ Settings → Always Output Data: **ON**
- ✅ Settings → On Error: **Continue Regular Output**

**Hoặc thêm node "Handle Document Result" sau nó:**
- Copy code từ `document-insert-fix.js`

## 🎮 Cách Sử Dụng

### **Batch Processing (Manual)**
```bash
POST https://your-n8n.com/webhook/batch-process-files
```

### **Real-time Monitoring (Auto)**
- Workflow trigger cũ vẫn hoạt động cho files mới

## 🔍 Features

### **Smart Filtering**
- ✅ Lấy tất cả PDF từ Google Drive
- ✅ Query documents table để lấy file_id đã process
- ✅ Filter chỉ lấy files chưa có trong DB
- ✅ Skip files đã process hoàn toàn

### **Sequential Processing**
- ✅ Xử lý từng file một (tránh overload)
- ✅ 2 giây delay giữa các file
- ✅ Progress tracking (batch info)

### **Robust Error Handling**
- ✅ Document duplicate → Continue processing candidate/profile
- ✅ Extract error → Continue với existing duplicate logic
- ✅ Download error → Skip file, continue next

### **Existing Logic Preserved**
- ✅ Candidate duplicate checking vẫn hoạt động
- ✅ Profile creation logic unchanged  
- ✅ AI processing unchanged
- ✅ All existing features intact

## 📊 Monitoring

### **Console Logs**
```
📊 Google Drive files found: 25
📊 Already processed files: 20  
⏭️ SKIP: CV_john_doe.pdf (already processed)
⏭️ SKIP: CV_jane_smith.pdf (already processed)
✅ NEW: CV_new_candidate.pdf (will process)
📈 Summary:
  - New files to process: 5
  - Files skipped: 20
  - Total files checked: 25
```

### **Database Tracking**
```sql
-- Check processing status
SELECT 
  file_id,
  metadata->>'file_name' as filename,
  processing_status,
  imported_at
FROM documents 
ORDER BY imported_at DESC;
```

## 🎯 Benefits

1. **Không thay đổi workflow cũ** - Existing logic preserved
2. **Smart duplicate detection** - File-level và candidate-level
3. **Sequential processing** - Tránh rate limits
4. **Complete error recovery** - Document fail không stop workflow
5. **Easy monitoring** - Clear logs và status tracking

## 🔧 Customization Options

### **Batch Size** 
```javascript
// In "📦 Process One by One" node
"batchSize": 1  // Change to 2-3 for parallel processing
```

### **File Filter**
```javascript
// In "📁 List All PDF Files" node  
"queryString": "mimeType='application/pdf' and '1492Mj-YM3p5qe5AJA2vXjJYj129i6WU9' in parents"
// Add file size filter:
// "and size < 10485760"  // < 10MB
```

### **Delay Between Files**
```javascript
// In "🎯 Prepare File Data" node
const delay = new Promise(resolve => setTimeout(resolve, 2000)); // 2 seconds
```

## ✅ Ready to Deploy!

Workflow này sẽ:
- ✅ Process tất cả files cũ (batch)
- ✅ Monitor files mới (real-time)  
- ✅ Skip duplicates intelligently
- ✅ Handle errors gracefully
- ✅ Maintain data integrity 