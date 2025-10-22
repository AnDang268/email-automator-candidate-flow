# Hướng Dẫn Xóa Lịch Sử GitHub Actions Workflows

## 🎯 Mục tiêu
Xóa tất cả workflow runs (lịch sử chạy) trước ngày **15/10/2025** trên GitHub Actions.

---

## ✅ Đã chuẩn bị sẵn

1. **Workflow tự động**: `.github/workflows/cleanup-before-oct15.yml`
   - Xóa runs trước Oct 15, 2025
   - Giữ lại 5 runs mới nhất
   - Giữ lại runs từ 3 ngày gần nhất

2. **Script trigger**: `scripts/trigger-cleanup-workflow.ps1`
   - Trigger workflow qua GitHub API
   - Cần GitHub Personal Access Token

---

## 🚀 Cách 1: Manual Trigger (KHUYẾN NGHỊ - Dễ nhất)

### Các bước thực hiện:

#### **Bước 1**: Mở GitHub Actions
```
https://github.com/AnDang268/email-automator-candidate-flow/actions
```

#### **Bước 2**: Tìm workflow
- Trong danh sách bên trái, tìm: **"Cleanup Workflow Runs Before Oct 15, 2025"**
- Click vào tên workflow

#### **Bước 3**: Trigger workflow
- Click nút **"Run workflow"** (góc phải trên, màu xám)
- Dropdown sẽ hiện, chọn branch: **main**
- Click nút xanh **"Run workflow"**

#### **Bước 4**: Đợi kết quả
- Workflow sẽ chạy trong ~1-2 phút
- Refresh trang để xem tiến độ
- Khi thấy dấu ✅ xanh = hoàn tất

#### **Bước 5**: Kiểm tra kết quả
- Quay lại trang Actions chính
- Bạn sẽ thấy chỉ còn ~5-10 runs gần nhất
- Tất cả runs trước Oct 15 đã bị xóa

---

## 🔧 Cách 2: Auto Trigger với PowerShell Script

### Yêu cầu:
- GitHub Personal Access Token với quyền `workflow`

### Các bước:

#### **Bước 1**: Tạo GitHub Token

1. Vào: https://github.com/settings/tokens
2. Click **"Generate new token"** → **"Generate new token (classic)"**
3. Đặt tên: `Workflow Trigger Token`
4. Chọn quyền:
   - ✅ `repo` (Full control of private repositories)
   - ✅ `workflow` (Update GitHub Action workflows)
5. Click **"Generate token"**
6. **Copy token** (chỉ hiện 1 lần!)

#### **Bước 2**: Set Token vào PowerShell

```powershell
$env:GITHUB_TOKEN = "ghp_YourTokenHere123456789"
```

#### **Bước 3**: Chạy script

```powershell
.\scripts\trigger-cleanup-workflow.ps1
```

#### **Bước 4**: Kiểm tra kết quả

Script sẽ hiển thị:
```
✅ Workflow triggered successfully!
📊 Check status at: https://github.com/AnDang268/email-automator-candidate-flow/actions
```

---

## 🔨 Cách 3: Cài GitHub CLI (Nâng cao)

### Cài đặt GitHub CLI:

```powershell
winget install --id GitHub.cli
```

### Xác thực:

```powershell
gh auth login
```

### Trigger workflow:

```powershell
gh workflow run cleanup-before-oct15.yml
```

### Kiểm tra status:

```powershell
gh run list --workflow=cleanup-before-oct15.yml
```

---

## 📊 Kết quả mong đợi

### Trước khi cleanup:
```
GitHub Actions - All workflows:
  ❌ Run #219 - Oct 4, 2025 - FAILED
  ❌ Run #218 - Oct 5, 2025 - FAILED
  ❌ Run #217 - Oct 6, 2025 - FAILED
  ... (200+ runs)
  ❌ Run #1 - Sep 28, 2025 - FAILED
```

### Sau khi cleanup:
```
GitHub Actions - All workflows:
  ✅ Run #225 - Oct 17, 2025 - SUCCESS
  ✅ Run #224 - Oct 16, 2025 - SUCCESS
  ✅ Run #223 - Oct 16, 2025 - SUCCESS
  ✅ Run #222 - Oct 15, 2025 - SUCCESS
  ✅ Run #221 - Oct 15, 2025 - SUCCESS
  
  (Only 5 most recent runs kept)
```

---

## ⚠️ Lưu ý quan trọng

1. **Không thể hoàn tác**: Runs đã xóa không thể khôi phục
2. **Workflow đang chạy**: Không xóa được runs đang chạy (in progress)
3. **Rate limit**: GitHub API có giới hạn 5000 requests/hour
4. **Permissions**: Cần quyền `actions: write` để xóa runs

---

## 🔍 Troubleshooting

### Vấn đề: "Run workflow" button bị disable

**Giải pháp**:
- Đảm bảo đang ở branch `main`
- Refresh trang GitHub
- Đợi vài giây sau khi push workflow file

### Vấn đề: Script báo lỗi 401 (Unauthorized)

**Giải pháp**:
- Kiểm tra token có quyền `workflow`
- Tạo token mới nếu cần
- Set lại `$env:GITHUB_TOKEN`

### Vấn đề: Script báo lỗi 404 (Not Found)

**Giải pháp**:
- Kiểm tra file workflow đã push lên GitHub chưa
- Đợi 1-2 phút sau khi push
- Verify file tồn tại: `.github/workflows/cleanup-before-oct15.yml`

---

## 📝 Checklist sau khi cleanup

- [ ] Workflow chạy thành công (dấu ✅ xanh)
- [ ] Chỉ còn 5-10 runs gần nhất
- [ ] Không còn runs trước Oct 15, 2025
- [ ] GitHub Actions dashboard gọn gàng
- [ ] Storage đã được giải phóng

---

## 🔗 Quick Links

- **GitHub Actions**: https://github.com/AnDang268/email-automator-candidate-flow/actions
- **Cleanup Workflow**: https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/cleanup-before-oct15.yml
- **Create Token**: https://github.com/settings/tokens
- **Workflow File**: `.github/workflows/cleanup-before-oct15.yml`
- **Trigger Script**: `scripts/trigger-cleanup-workflow.ps1`

---

## 💡 Khuyến nghị

**Cách dễ nhất**: Dùng **Cách 1 - Manual Trigger**
- Không cần cài đặt gì
- Không cần token
- Chỉ 4 click chuột
- An toàn và đáng tin cậy

**Cách nhanh nhất**: Nếu có GitHub CLI, dùng **Cách 3**
- 1 lệnh duy nhất
- Tự động hóa được

---

**Created**: October 17, 2025  
**Purpose**: Clean up GitHub Actions workflow runs before Oct 15, 2025  
**Estimated time**: 2 minutes  
**Estimated deletions**: ~200+ old workflow runs
