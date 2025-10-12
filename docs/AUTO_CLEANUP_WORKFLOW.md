# Auto Cleanup Workflow - Tự động dọn dẹp GitHub Actions

## 📋 Tổng quan

Workflow tự động dọn dẹp các workflow runs cũ để tiết kiệm tài nguyên GitHub Actions.

**File**: [.github/workflows/cleanup-old-runs.yml](../.github/workflows/cleanup-old-runs.yml)

## ⏰ Lịch chạy

### Tự động:
- **Mỗi Chủ nhật lúc 00:00 UTC** (7:00 sáng giờ Việt Nam)
- Sử dụng cron: `0 0 * * 0`

### Thủ công:
- Có thể trigger bất cứ lúc nào qua GitHub UI

## 🎯 Cấu hình

```yaml
retain_days: 30        # Giữ runs trong 30 ngày gần nhất
keep_minimum_runs: 10  # Luôn giữ ít nhất 10 runs
```

### Ý nghĩa:

| Tham số | Giá trị | Mô tả |
|---------|---------|-------|
| `retain_days` | 30 | Xóa tất cả runs cũ hơn 30 ngày |
| `keep_minimum_runs` | 10 | Dù cũ hơn 30 ngày, vẫn giữ 10 runs gần nhất |

### Ví dụ:

**Trường hợp 1**: Có 50 runs trong 30 ngày
- ✅ Giữ lại: 50 runs (tất cả trong 30 ngày)
- ❌ Xóa: 0 runs

**Trường hợp 2**: Có 5 runs trong 30 ngày, 20 runs cũ hơn 30 ngày
- ✅ Giữ lại: 5 runs mới + 5 runs cũ = 10 runs (để đủ minimum)
- ❌ Xóa: 15 runs cũ nhất

**Trường hợp 3**: Có 15 runs trong 30 ngày, 100 runs cũ hơn 30 ngày
- ✅ Giữ lại: 15 runs trong 30 ngày
- ❌ Xóa: 100 runs cũ

## 🚀 Cách sử dụng

### 1. Trigger thủ công (ngay bây giờ)

**Cách 1: Qua GitHub UI**

1. Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/actions
2. Click vào workflow **"Cleanup Old Workflow Runs"** (bên trái)
3. Click nút **"Run workflow"** (bên phải)
4. Chọn branch: **main**
5. Click **"Run workflow"** (xác nhận)

**Cách 2: Qua GitHub CLI**

```bash
gh workflow run cleanup-old-runs.yml
```

### 2. Xem kết quả

Sau khi workflow chạy (1-2 phút):

1. **Xem logs**:
   - https://github.com/AnDang268/email-automator-candidate-flow/actions
   - Click vào run mới nhất của "Cleanup Old Workflow Runs"
   - Xem step "Delete workflow runs older than 30 days"

2. **Xác nhận kết quả**:
   - Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/actions
   - Xem các workflows khác
   - Số lượng runs đã giảm xuống

## 📊 Monitoring

### Kiểm tra lịch chạy tiếp theo:

```bash
# Xem scheduled workflows
gh api repos/AnDang268/email-automator-candidate-flow/actions/workflows \
  --jq '.workflows[] | select(.name=="Cleanup Old Workflow Runs") | {name: .name, path: .path}'
```

### Xem history cleanup:

1. Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/cleanup-old-runs.yml
2. Xem tất cả lần chạy cleanup
3. Click vào từng lần để xem logs chi tiết

## 🔧 Tùy chỉnh

### Thay đổi lịch chạy:

**File**: `.github/workflows/cleanup-old-runs.yml`

```yaml
on:
  schedule:
    # Chạy hàng ngày lúc 00:00 UTC
    - cron: '0 0 * * *'

    # Chạy mỗi thứ 2 và thứ 5 lúc 00:00 UTC
    - cron: '0 0 * * 1,4'

    # Chạy mỗi 6 giờ
    - cron: '0 */6 * * *'
```

### Thay đổi retention:

```yaml
# Giữ 7 ngày, tối thiểu 5 runs
retain_days: 7
keep_minimum_runs: 5

# Giữ 90 ngày, tối thiểu 20 runs
retain_days: 90
keep_minimum_runs: 20

# Xóa ngay lập tức, chỉ giữ 5 runs gần nhất
retain_days: 0
keep_minimum_runs: 5
```

## 🛡️ Permissions

Workflow cần quyền:

```yaml
permissions:
  actions: write   # Để xóa workflow runs
  contents: read   # Để checkout code
```

**Note**: Quyền này được grant tự động bởi `${{ github.token }}`, không cần setup thêm.

## ⚠️ Lưu ý

### ✅ An toàn:

- Chỉ xóa workflow runs (history)
- KHÔNG xóa workflow files (.yml)
- KHÔNG ảnh hưởng code hoặc deployment
- Có thể revert bằng cách tắt workflow

### ❌ Hạn chế:

- **Runs đã xóa không thể khôi phục**
- Build artifacts cũng bị xóa theo
- Logs sẽ không còn truy cập được
- Không xóa được runs của workflows đã bị xóa (orphaned runs)

### 💡 Best practices:

1. **Giữ ít nhất 10 runs** để debug nếu cần
2. **Retention 30 ngày** là hợp lý cho hầu hết projects
3. **Chạy hàng tuần** (Chủ nhật) để không ảnh hưởng dev trong tuần
4. **Test thủ công lần đầu** trước khi để auto chạy

## 🔍 Troubleshooting

### Workflow không chạy tự động?

**Nguyên nhân:** GitHub Actions không trigger scheduled workflows nếu:
- Repository không có activity trong 60 ngày
- Workflow file có lỗi syntax

**Fix:**
1. Kiểm tra syntax: https://crontab.guru/
2. Push 1 commit bất kỳ để "wake up" repository
3. Trigger thủ công 1 lần để test

### Workflow lỗi "Resource not accessible by integration"?

**Nguyên nhân:** Thiếu permissions

**Fix:**
```yaml
permissions:
  actions: write  # Thêm dòng này
```

### Runs không bị xóa?

**Nguyên nhân:**
- Runs đang chạy không thể xóa
- Workflow của repo khác không xóa được

**Fix:**
- Đợi runs đang chạy hoàn tất
- Chỉ xóa được runs của repo hiện tại

## 📚 Tham khảo

- GitHub Actions: https://docs.github.com/en/actions
- Cron syntax: https://crontab.guru/
- Delete workflow runs action: https://github.com/Mattraks/delete-workflow-runs

## 📈 Kết quả mong đợi

### Trước khi có auto-cleanup:
```
📊 Total workflow runs: 500+
💾 Storage used: High
⏱️ Actions page load: Slow
🔍 Hard to find important runs
```

### Sau khi có auto-cleanup:
```
📊 Total workflow runs: 10-50 (tuỳ activity)
💾 Storage used: Low
⏱️ Actions page load: Fast
🔍 Easy to track recent runs
```

---

**Tạo ngày:** 2025-10-12
**Workflow file:** `.github/workflows/cleanup-old-runs.yml`
**Status:** ✅ Active - Chạy tự động mỗi Chủ nhật
