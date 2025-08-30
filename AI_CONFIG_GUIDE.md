# 🧠 AI Configuration Guide

## 📍 Các loại AI Configuration trong hệ thống

### 1. 🌐 **Global AI Settings** (`/ai-config`)
- **Mục đích**: Cấu hình Gemini AI API key cho toàn bộ hệ thống
- **Vị trí**: Sidebar → "Global AI Settings" 
- **Chức năng**: 
  - Setup Gemini API key
  - Test AI connection
  - Global AI status
- **Ảnh hưởng**: Tất cả tính năng AI trong hệ thống

### 2. 📧 **Email AI Settings** (trong Smart Email Composer)
- **Mục đích**: Cài đặt AI cho email composer cụ thể
- **Vị trí**: `/email/composer` → "Email AI Settings" card
- **Chức năng**:
  - AI mặc định (on/off)
  - Hiện kết quả AI
  - Trạng thái AI local
- **Ảnh hưởng**: Chỉ email composer hiện tại

### 3. 📄 **Import AI Setup** (trong Import CV Dialog)
- **Mục đích**: Setup AI cho import CV/candidates
- **Vị trí**: Import Candidates Dialog → "Setup AI for Import" button
- **Chức năng**:
  - Quick access để setup AI khi import
  - Chỉ hiện khi AI chưa available
- **Ảnh hưởng**: Chỉ chức năng import

## ✅ Đã fix duplicate issues:

1. **Removed** AIConfigTrigger từ ShareLinkProcessorPage (redundant với sidebar)
2. **Renamed** các AI Config để rõ ràng hơn:
   - "AI Configuration" → "Global AI Settings" 
   - "Cấu hình AI" → "Email AI Settings"
   - AI Config button → "Setup AI for Import"
3. **Added** descriptions và notes để phân biệt
4. **Conditional rendering** - Import AI button chỉ hiện khi AI chưa available

## 🎯 User Experience cải thiện:

- **Không còn confusion** về các AI Config buttons
- **Clear purpose** cho từng loại settings
- **Contextual help** với Alert messages
- **Logical workflow** từ global → local settings