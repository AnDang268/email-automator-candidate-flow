# 🚀 Batch Import System - Hướng dẫn sử dụng

## 📋 Tổng quan

Hệ thống Batch Import cho phép bạn import **tối đa 10 files** cùng một lúc, với progress tracking real-time và báo cáo chi tiết.

## 🎯 Tính năng chính

### ✅ **Supported File Types:**

- 📄 **PDF**: CV/Resume files (sử dụng AI parsing)
- 📊 **CSV**: Comma-separated values
- 📈 **Excel**: .xlsx/.xls files
- 📋 **JSON**: Structured data files

### ✅ **Giới hạn:**

- **Tối đa**: 10 files mỗi lần import
- **Kích thước**: Mỗi file ≤ 10MB
- **Tổng thời gian**: ~2-5 phút (tùy thuộc file size)

## 🔧 Cách sử dụng

### **1. Truy cập Batch Import**

```
1. Vào Dashboard chính
2. Click button "Import Batch (10 files)" (màu cam)
3. Dialog sẽ mở ra
```

### **2. Chọn files**

```
Cách 1: Drag & Drop
- Kéo files từ Windows Explorer
- Thả vào vùng upload

Cách 2: Click chọn
- Click "Chọn files"
- Select multiple files (Ctrl + Click)
- Confirm
```

### **3. Quản lý files**

```
✅ Preview files đã chọn với:
- File name & size
- File type icon
- Remove individual files
- Clear all files

✅ Validation tự động:
- Check file type support
- Check file size limits
- Check total file count
```

### **4. Bắt đầu Import**

```
1. Click "Import X files" button
2. Monitor real-time progress
3. Xem kết quả chi tiết
4. Review errors nếu có
```

## 📊 Progress Tracking

### **Real-time Display:**

```
📄 Processing file 3/10: candidate_cv.pdf
Progress: ████████░░ 30%

Current Status:
- Files processed: 3/10
- Candidates created: 8
- Duplicates found: 2
- Errors: 1
```

### **Detailed Results:**

```
✅ SUCCESS FILES:
- cv_john_doe.pdf → 1 candidate created
- candidates.csv → 5 candidates created
- resume_jane.pdf → 1 candidate created

❌ FAILED FILES:
- corrupted.pdf → PDF extraction failed
- invalid.csv → Missing email column

🔄 DUPLICATES:
- john.doe@email.com (already exists)
- jane.smith@email.com (already exists)
```

## 🚨 Error Handling

### **Common Errors & Solutions:**

#### **📄 PDF Issues:**

```
❌ Problem: "PDF extraction failed"
✅ Solution:
- Ensure PDF contains text (not scanned image)
- File size < 10MB
- PDF is not password protected
```

#### **📊 CSV Issues:**

```
❌ Problem: "Missing required columns"
✅ Solution:
- Include 'email' column (required)
- Include 'full_name' column (required)
- Check column headers spelling
```

#### **📈 Excel Issues:**

```
❌ Problem: "Workbook read error"
✅ Solution:
- Save as .xlsx format (not .xls)
- Close file in Excel before import
- Check for special characters
```

#### **🔄 Duplicate Issues:**

```
❌ Problem: "Duplicate email found"
✅ Solution:
- Candidates with same email will be skipped
- Check existing database before import
- Use unique emails for each candidate
```

## 🎯 Best Practices

### **📋 File Preparation:**

```
1. Clean data trước khi import:
   - Remove empty rows
   - Standardize phone formats
   - Check email validity

2. Organize files by type:
   - Group PDFs together
   - Group CSV/Excel together
   - Test with 1-2 files first

3. Naming convention:
   - Use descriptive filenames
   - Avoid special characters
   - Include date if needed
```

### **⚡ Performance Tips:**

```
1. Import during off-peak hours
2. Process large batches in chunks (5-6 files)
3. Monitor system performance
4. Have backup of original files
```

## 🔧 Technical Architecture

### **Processing Flow:**

```
1. File Validation →
2. Sequential Processing →
3. PDF → Edge Function (parse-cv) →
4. CSV/Excel → Client-side parsing →
5. Database Insert →
6. Progress Update →
7. Result Summary
```

### **N8N Integration (Future):**

```
🔮 PLANNED FEATURES:
- Google Drive integration
- Auto-processing via N8N workflow
- Advanced AI parsing with Gemini
- Duplicate detection improvements
```

## 📈 Monitoring & Analytics

### **Import Statistics:**

```
📊 Dashboard sẽ hiển thị:
- Total imports today
- Success rate (%)
- Most common errors
- Processing time trends
```

### **Database Impact:**

```
📋 Tracking:
- candidates table inserts
- candidate_profiles table updates
- documents table entries
- email_logs entries
```

## ⚠️ Troubleshooting

### **Import Stuck/Slow:**

```
1. Check internet connection
2. Verify file sizes < 10MB
3. Refresh page and retry
4. Contact admin if persistent
```

### **CORS Errors:**

```
1. Hard refresh: Ctrl + F5
2. Clear browser cache
3. Check Edge Function status
4. Report to development team
```

### **Memory Issues:**

```
1. Close other browser tabs
2. Process fewer files per batch
3. Use more powerful device
4. Split large files
```

## 🆘 Support

### **Quick Help:**

```
📧 Email: support@kienthanhtin.com
📱 Phone: 0919 534 349
🌐 Website: www.kienthanhtin.com

🕒 Business Hours:
Mon-Fri: 8:00 AM - 6:00 PM
Sat: 8:00 AM - 12:00 PM
```

### **Error Reporting:**

```
Include in bug reports:
1. File types being imported
2. Error messages (screenshots)
3. Browser & version
4. Time of error
5. Steps to reproduce
```

---

## 🎉 **Ready to Import!**

**Batch Import System đã sẵn sàng để xử lý hàng loạt files của bạn!**

**Click "Import Batch (10 files)" và bắt đầu import hiệu quả! 🚀**
