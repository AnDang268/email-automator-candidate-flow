# 🚀 Enhanced Google Drive File Processing Workflow with Deduplication

## 📋 Tổng quan

Enhanced workflow này cung cấp hệ thống xử lý file CV tự động từ Google Drive với các tính năng nâng cao:

- **🔍 File Deduplication**: Tự động phát hiện và bỏ qua files đã được xử lý
- **📁 Google Drive Monitoring**: Tự động theo dõi thư mục và xử lý files mới
- **🤖 AI-Powered CV Parsing**: Sử dụng Gemini AI để trích xuất thông tin từ CV
- **👥 Smart Duplicate Detection**: Kiểm tra trùng lặp candidate thông minh
- **📊 Comprehensive Tracking**: Theo dõi chi tiết quá trình xử lý

## 🏗️ Cấu trúc Database

### Bảng `documents` (Mới)

```sql
CREATE TABLE public.documents (
    id UUID PRIMARY KEY,
    file_id TEXT UNIQUE NOT NULL,           -- Google Drive file ID
    file_name TEXT NOT NULL,                -- Tên file gốc
    content TEXT,                           -- Nội dung text đã trích xuất
    metadata JSONB,                         -- Metadata file
    processing_status TEXT,                 -- Trạng thái xử lý
    candidate_id UUID,                      -- Link tới candidate đã tạo
    imported_at TIMESTAMP,                  -- Thời gian import
    processed_at TIMESTAMP                  -- Thời gian hoàn thành
);
```

### Trạng thái xử lý (`processing_status`)

- `pending`: Đang chờ xử lý
- `extracted`: Đã trích xuất text
- `completed`: Hoàn thành tạo candidate + profile
- `profile_added`: Chỉ thêm profile cho candidate có sẵn
- `failed`: Lỗi xử lý
- `duplicate`: File trùng lặp

## 🔄 Luồng xử lý Enhanced

### 1. 🔍 Google Drive Monitoring

```javascript
// Node: "🔍 Google Drive Monitor"
- Polls Google Drive folder every minute
- Detects new PDF files only
- Extracts file metadata (ID, name, size)
```

### 2. 🎯 File Deduplication Check

```javascript
// Node: "🎯 File Deduplication Logic"
- Checks if file_id already exists in documents table
- If exists: SKIP with detailed logging
- If new: Proceed to processing
```

### 3. 📥 File Download & Processing

```javascript
// Node: "📥 Download File from Google Drive"
- Downloads file binary data
- Validates file format and size
- Handles download errors gracefully
```

### 4. 📄 PDF Text Extraction

```javascript
// Node: "📄 Extract PDF Text"
- Uses pdf-parse library
- Validates extracted text length (minimum 30 chars)
- Cleans and normalizes text content
```

### 5. 💾 Document Record Creation

```javascript
// Node: "💾 Save Document Record"
- Creates record in documents table
- Stores file metadata and extracted text
- Sets initial processing_status = 'extracted'
```

### 6. 🤖 AI Processing với Gemini

```javascript
// Node: "🧠 Gemini AI Processing"
- Enhanced prompt for Vietnamese/English CVs
- Structured JSON output
- Confidence scoring
- Error handling with retry logic
```

### 7. 🔍 Comprehensive Duplicate Detection

```javascript
// Enhanced duplicate logic:
// - Email + Phone match: STOP (complete duplicate)
// - Email OR Phone match: Check if profile exists
// - No match: Create new candidate + profile
```

### 8. 🎭 Smart Routing Logic

```javascript
// Three possible routes:
// 1. CREATE_NEW_CANDIDATE: New candidate + profile
// 2. CHECK_PROFILE_EXISTS: Add profile to existing candidate
// 3. DUPLICATE_EXISTS: Complete duplicate, skip
```

## 📊 Response Types

### ✅ Success: New Complete

```json
{
  "success": true,
  "action": "NEW_CANDIDATE_CREATED",
  "message": "Successfully created new candidate and profile from Google Drive file",
  "candidate": {
    "id": "uuid",
    "full_name": "Nguyễn Văn A",
    "email": "email@domain.com",
    "source": "google_drive_auto"
  },
  "profile": {
    "id": "uuid",
    "experience_years": 5,
    "career_level": "senior"
  }
}
```

### ✅ Success: Profile Added

```json
{
  "success": true,
  "action": "PROFILE_ADDED",
  "message": "Successfully created profile for existing candidate",
  "existing_candidate": {
    /* candidate info */
  },
  "new_profile": {
    /* profile info */
  }
}
```

### ⚠️ File Already Processed

```json
{
  "success": false,
  "action": "FILE_ALREADY_PROCESSED",
  "message": "File has already been processed - skipping to avoid duplicates",
  "file_info": {
    "file_id": "google_drive_file_id",
    "skip_reason": "file_already_exists",
    "first_processed_at": "2025-01-31T..."
  }
}
```

### ⚠️ Duplicate Detected

```json
{
  "success": false,
  "action": "DUPLICATE_DETECTED",
  "message": "Complete duplicate candidate detected - no action taken",
  "duplicate_info": {
    "existing_candidate": {
      /* candidate info */
    },
    "match_criteria": "email_and_phone_or_complete_profile"
  }
}
```

## 🛠️ Setup Instructions

### 1. Database Migration

```bash
# Apply migrations
supabase db push

# Or manually run:
# - 20250201010000_create_documents_table.sql
# - 20250201020000_create_candidate_profiles_table.sql
```

### 2. N8N Workflow Import

1. Copy `enhanced-n8n-workflow-with-file-deduplication.json`
2. Import vào N8N instance
3. Update credentials:
   - Google Drive OAuth2 API
   - Supabase API key

### 3. Google Drive Setup

```javascript
// Configure folder ID trong workflow:
folderToWatch: {
  "value": "YOUR_GOOGLE_DRIVE_FOLDER_ID"
}
```

### 4. Gemini AI Configuration

```javascript
// Update API key trong workflow:
queryParameters: [
  {
    name: "key",
    value: "YOUR_GEMINI_API_KEY",
  },
];
```

## 🎯 Key Features

### 🔍 Advanced File Deduplication

- Tracks files by Google Drive file_id
- Prevents duplicate processing
- Detailed logging of skip reasons

### 🤖 Enhanced AI Processing

- Improved Vietnamese/English CV parsing
- Better confidence scoring
- Structured JSON output validation

### 👥 Smart Duplicate Detection

- Multi-level duplicate checking (email, phone)
- Profile existence verification
- Intelligent routing decisions

### 📊 Comprehensive Tracking

- Complete audit trail in documents table
- Processing status tracking
- Metadata preservation

### 🛡️ Error Handling

- Graceful failure handling
- Retry logic for API calls
- Manual review workflows

## 🚨 Monitoring & Troubleshooting

### Check Processing Status

```sql
-- View all processed files
SELECT
    file_name,
    processing_status,
    imported_at,
    processed_at,
    candidate_id
FROM documents
ORDER BY imported_at DESC;

-- Check failed processing
SELECT * FROM documents
WHERE processing_status = 'failed';
```

### Monitor Duplicate Detection

```sql
-- View files that were skipped as duplicates
SELECT
    file_name,
    metadata->>'skip_reason' as skip_reason,
    imported_at
FROM documents
WHERE processing_status = 'duplicate';
```

### Performance Monitoring

```sql
-- Average processing time
SELECT
    AVG(EXTRACT(EPOCH FROM (processed_at - imported_at))) as avg_processing_seconds
FROM documents
WHERE processed_at IS NOT NULL;
```

## 🔧 Customization Options

### Adjust File Filters

```javascript
// In "📋 Process File Trigger" node:
if (!fileName.toLowerCase().endsWith(".pdf")) {
  // Add other file types: .doc, .docx
  return [];
}
```

### Modify Duplicate Logic

```javascript
// In "🎯 Analyze Duplicates" node:
// Customize duplicate detection rules
if (
  duplicateAnalysis.has_email_duplicate &&
  duplicateAnalysis.has_phone_duplicate
) {
  // Your custom logic here
}
```

### Update AI Prompt

```javascript
// In "🤖 Prepare Gemini AI Request" node:
// Customize extraction fields and validation rules
```

## 📈 Performance Optimization

### Database Indexes

```sql
-- Additional indexes for better performance
CREATE INDEX idx_documents_status_imported
ON documents(processing_status, imported_at);

CREATE INDEX idx_documents_candidate_processing
ON documents(candidate_id, processing_status);
```

### Monitoring Queries

```sql
-- Daily processing stats
SELECT
    DATE(imported_at) as date,
    processing_status,
    COUNT(*) as count
FROM documents
GROUP BY DATE(imported_at), processing_status
ORDER BY date DESC;
```

## 🎉 Benefits

- **⚡ Zero Duplicate Processing**: Intelligent file deduplication
- **🤖 AI-Powered Accuracy**: Enhanced CV parsing với Gemini
- **📊 Complete Audit Trail**: Full tracking của mọi file
- **🛡️ Error Resilience**: Robust error handling
- **📈 Scalable Architecture**: Designed for high volume processing

Workflow này đảm bảo không có file nào được xử lý hai lần và cung cấp visibility đầy đủ về quá trình automated CV processing.
