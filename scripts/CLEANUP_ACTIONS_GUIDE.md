# Hướng dẫn Dọn dẹp GitHub Actions History

## 🎯 Mục đích

Xóa các workflow runs cũ để:
- ✅ Giảm tải cho GitHub Actions storage
- ✅ Làm sạch history, dễ theo dõi
- ✅ Tránh vượt quá giới hạn storage

## 📊 Hiện trạng

Khi có quá nhiều workflow runs (hàng trăm lần chạy), sẽ:
- Chiếm storage của GitHub repository
- Làm chậm trang Actions
- Khó tìm workflow runs quan trọng

## 🔧 Cách 1: Dùng Script tự động (Recommended)

### Windows (PowerShell):

```powershell
# Chạy script PowerShell
cd d:\Document\SOURCE\email-automator-candidate-flow
.\scripts\cleanup-github-actions.ps1
```

### Linux/Mac (Bash):

```bash
# Chạy script Bash
cd /path/to/email-automator-candidate-flow
chmod +x scripts/cleanup-github-actions.sh
./scripts/cleanup-github-actions.sh
```

### Yêu cầu:

1. **Cài đặt GitHub CLI**:
   - Windows: `winget install GitHub.cli`
   - Mac: `brew install gh`
   - Linux: https://cli.github.com/

2. **Đăng nhập GitHub CLI**:
   ```bash
   gh auth login
   ```
   - Chọn: GitHub.com
   - Chọn: HTTPS
   - Authenticate with browser

3. **Chạy script**:
   - Script sẽ đếm tổng số runs
   - Xác nhận trước khi xóa
   - Xóa tất cả runs cũ
   - Báo cáo kết quả

## 🖱️ Cách 2: Xóa thủ công qua GitHub UI

**Bước 1:** Truy cập
```
https://github.com/AnDang268/email-automator-candidate-flow/actions
```

**Bước 2:** Chọn workflow
- Click vào workflow cần dọn (ví dụ: "Deploy to hrflow.kienthanhtin.com")

**Bước 3:** Xóa từng run
- Click vào mỗi workflow run
- Click nút "..." (3 chấm) góc trên bên phải
- Chọn "Delete workflow run"
- Xác nhận

**Hạn chế:**
- ❌ Phải xóa từng cái một
- ❌ Mất nhiều thời gian nếu có hàng trăm runs
- ❌ Dễ bỏ sót

## 🚀 Cách 3: Dùng GitHub API trực tiếp (Advanced)

### Xóa tất cả runs của 1 workflow:

```bash
# Lấy danh sách workflow IDs
gh api repos/AnDang268/email-automator-candidate-flow/actions/workflows \
  --jq '.workflows[] | "\(.id) \(.name)"'

# Ví dụ workflow ID = 12345678
WORKFLOW_ID=12345678

# Xóa tất cả runs của workflow này
gh api repos/AnDang268/email-automator-candidate-flow/actions/workflows/$WORKFLOW_ID/runs \
  --paginate \
  --jq '.workflow_runs[] | .id' | \
  xargs -I{} gh api repos/AnDang268/email-automator-candidate-flow/actions/runs/{} -X DELETE
```

### Xóa chỉ các runs failed/cancelled:

```bash
# Xóa runs có status = "failure"
gh api repos/AnDang268/email-automator-candidate-flow/actions/runs \
  --paginate \
  --jq '.workflow_runs[] | select(.conclusion=="failure") | .id' | \
  xargs -I{} gh api repos/AnDang268/email-automator-candidate-flow/actions/runs/{} -X DELETE

# Xóa runs có status = "cancelled"
gh api repos/AnDang268/email-automator-candidate-flow/actions/runs \
  --paginate \
  --jq '.workflow_runs[] | select(.conclusion=="cancelled") | .id' | \
  xargs -I{} gh api repos/AnDang268/email-automator-candidate-flow/actions/runs/{} -X DELETE
```

### Giữ lại N runs gần nhất:

```bash
# Giữ 10 runs gần nhất, xóa phần còn lại
gh api repos/AnDang268/email-automator-candidate-flow/actions/runs \
  --paginate \
  --jq '.workflow_runs[10:] | .[] | .id' | \
  xargs -I{} gh api repos/AnDang268/email-automator-candidate-flow/actions/runs/{} -X DELETE
```

## 🛡️ Cách 4: Giới hạn history tự động (Prevention)

Thêm vào workflow file để tự động xóa runs cũ:

**File:** `.github/workflows/cleanup-old-runs.yml`

```yaml
name: Cleanup Old Workflow Runs

on:
  schedule:
    # Chạy mỗi tuần vào Chủ nhật lúc 00:00
    - cron: '0 0 * * 0'
  workflow_dispatch: # Cho phép trigger thủ công

jobs:
  cleanup:
    runs-on: ubuntu-latest
    steps:
      - name: Delete old workflow runs
        uses: Mattraks/delete-workflow-runs@v2
        with:
          token: ${{ github.token }}
          repository: ${{ github.repository }}
          retain_days: 30  # Giữ runs trong 30 ngày gần nhất
          keep_minimum_runs: 10  # Luôn giữ ít nhất 10 runs
```

**Hoặc dùng action khác:**

```yaml
- name: Delete workflow runs
  uses: GitRML/delete-workflow-runs@main
  with:
    retain_days: 7
    keep_minimum_runs: 5
```

## 📊 So sánh các cách

| Cách | Ưu điểm | Nhược điểm | Thời gian |
|------|---------|------------|-----------|
| **Script tự động** | ✅ Nhanh, dễ dùng<br>✅ Xóa hàng loạt | ❌ Cần cài gh CLI | 2 phút |
| **GitHub UI** | ✅ Không cần tool | ❌ Chậm, thủ công | 30+ phút |
| **GitHub API** | ✅ Linh hoạt, mạnh mẽ | ❌ Cần biết API | 5 phút |
| **Auto cleanup** | ✅ Tự động, không cần làm gì | ❌ Cần setup workflow | 5 phút setup |

## ✅ Khuyến nghị

### Ngay bây giờ (Cleanup):
1. **Cài GitHub CLI** (nếu chưa có)
2. **Chạy script PowerShell** để xóa hết history cũ
3. Xác nhận trên GitHub Actions page

### Lâu dài (Prevention):
1. **Tạo workflow auto-cleanup** (cleanup-old-runs.yml)
2. Set `retain_days: 30` (giữ 30 ngày gần nhất)
3. Set `keep_minimum_runs: 10` (luôn giữ 10 runs)

## 🚀 Quick Start

### Windows:

```powershell
# 1. Cài GitHub CLI (nếu chưa có)
winget install GitHub.cli

# 2. Đăng nhập
gh auth login

# 3. Chạy cleanup script
cd d:\Document\SOURCE\email-automator-candidate-flow
.\scripts\cleanup-github-actions.ps1

# 4. Xác nhận 'y' để xóa
```

### Xác nhận kết quả:

```
https://github.com/AnDang268/email-automator-candidate-flow/actions
```

Sau khi chạy script, bạn sẽ thấy:
- ✅ Runs cũ đã bị xóa
- ✅ Chỉ còn vài runs gần nhất (hoặc trống)
- ✅ Trang Actions load nhanh hơn

## 🔒 An toàn

Script chỉ:
- ✅ Xóa workflow runs (history)
- ✅ KHÔNG xóa workflow files (.yml)
- ✅ KHÔNG ảnh hưởng code
- ✅ KHÔNG ảnh hưởng deployment

## 📝 Notes

- Workflow runs đã xóa **không thể khôi phục**
- Build artifacts cũng sẽ bị xóa cùng
- Logs sẽ không còn truy cập được
- Nên giữ lại 5-10 runs gần nhất để debug

---

**Tạo ngày:** 2025-10-12
**Script files:**
- `scripts/cleanup-github-actions.ps1` (Windows)
- `scripts/cleanup-github-actions.sh` (Linux/Mac)
