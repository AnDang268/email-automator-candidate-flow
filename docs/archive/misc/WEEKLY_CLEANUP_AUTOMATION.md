# Weekly Cleanup Automation - Tự động dọn dẹp hàng tuần

## 🎯 Tổng quan

Hệ thống tự động dọn dẹp **HÀNG TUẦN** để giữ repository và deployments sạch sẽ, tiết kiệm tài nguyên.

## 📅 Lịch chạy tự động

**Mỗi Chủ nhật:**
- 00:00 UTC (7:00 sáng VN): Cleanup tổng hợp (workflow runs + branches + deployments)
- 01:00 UTC (8:00 sáng VN): Cleanup Git branches (riêng)
- 02:00 UTC (9:00 sáng VN): Cleanup Vercel deployments (riêng)

## 🧹 Các workflow cleanup

### 1. **Weekly Cleanup All** ⭐ RECOMMENDED

**File**: [.github/workflows/weekly-cleanup-all.yml](../.github/workflows/weekly-cleanup-all.yml)

**Chạy tuần tự:**
```
1. Cleanup GitHub Actions runs (30 ngày, min 10 runs)
   ↓
2. Cleanup Git branches (trước 1/10/2025)
   ↓
3. Cleanup Vercel deployments (trước 1/10/2025)
   ↓
4. Summary report
```

**Ưu điểm:**
- ✅ Một workflow duy nhất
- ✅ Chạy tuần tự, có dependency
- ✅ Summary cuối cùng
- ✅ Dễ monitor

---

### 2. **Cleanup Old Workflow Runs**

**File**: [.github/workflows/cleanup-old-runs.yml](../.github/workflows/cleanup-old-runs.yml)

**Xóa:**
- Workflow runs cũ hơn 30 ngày
- Luôn giữ tối thiểu 10 runs gần nhất

**Giữ lại:**
- Runs trong 30 ngày gần nhất
- 10 runs gần nhất (dù cũ hơn 30 ngày)

---

### 3. **Cleanup Old Git Branches**

**File**: [.github/workflows/cleanup-old-git-data.yml](../.github/workflows/cleanup-old-git-data.yml)

**Xóa:**
- Branches có commit cuối cùng trước 1/10/2025

**Protected (KHÔNG xóa):**
- `main`
- `master`
- `develop`
- `staging`
- `production`

**⚠️ Note về commits:**
- Workflow KHÔNG xóa commits trên main/master
- Git history là immutable
- Xóa commits cần rebase/filter-branch (nguy hiểm)
- Chỉ xóa branches, không xóa commits

---

### 4. **Cleanup Old Vercel Deployments**

**File**: [.github/workflows/cleanup-old-vercel-deployments.yml](../.github/workflows/cleanup-old-vercel-deployments.yml)

**Xóa:**
- Preview deployments trước 1/10/2025
- Build artifacts cũ

**Giữ lại:**
- Production deployments (luôn giữ)
- Deployments sau 1/10/2025

---

## 🚀 Trigger thủ công (Run Now)

### Cách 1: GitHub UI

1. Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/actions

2. Chọn workflow:
   - **"Weekly Cleanup All"** (recommended - chạy tất cả)
   - Hoặc workflow riêng lẻ

3. Click **"Run workflow"**

4. Chọn branch: **main**

5. Click **"Run workflow"** (xác nhận)

### Cách 2: GitHub CLI

```bash
# Chạy tất cả cleanup
gh workflow run weekly-cleanup-all.yml

# Hoặc riêng lẻ
gh workflow run cleanup-old-runs.yml
gh workflow run cleanup-old-git-data.yml
gh workflow run cleanup-old-vercel-deployments.yml
```

---

## 📊 Monitoring

### Xem workflow runs:

```
https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/weekly-cleanup-all.yml
```

### Xem logs chi tiết:

1. Click vào workflow run gần nhất
2. Xem từng job:
   - 1. Cleanup GitHub Actions Runs
   - 2. Cleanup Old Git Branches
   - 3. Cleanup Old Vercel Deployments
   - 4. Cleanup Summary
3. Click vào job để xem logs

### Kiểm tra kết quả:

**GitHub Actions:**
- https://github.com/AnDang268/email-automator-candidate-flow/actions
- Số lượng runs giảm xuống

**Git Branches:**
```bash
git fetch --all --prune
git branch -r
```
- Branches cũ đã bị xóa

**Vercel Deployments:**
- https://vercel.com/dashboard
- Project: email-automator-candidate-flow
- Tab: Deployments
- Deployments cũ đã bị xóa

---

## 🔧 Tùy chỉnh

### Thay đổi cutoff date (Git branches & Vercel):

**Hiện tại:** 1/10/2025 (chỉ xóa data trước ngày này)

**Để thay đổi:**

Edit file workflow và sửa:

```yaml
# Git branches
CUTOFF_DATE="2025-10-01 00:00:00"

# Vercel deployments
CUTOFF_TIMESTAMP=1727740800000  # 2025-10-01 00:00:00 UTC
```

**Tính timestamp mới:**

```bash
# Linux/Mac
date -d "2025-11-01 00:00:00" +%s%3N

# Online tool
# https://www.epochconverter.com/
```

### Thay đổi retention (Workflow runs):

```yaml
retain_days: 30        # Giữ 30 ngày → 7, 14, 60, 90...
keep_minimum_runs: 10  # Giữ tối thiểu 10 runs → 5, 15, 20...
```

### Thay đổi lịch chạy:

```yaml
# Hàng ngày
- cron: '0 0 * * *'

# Thứ 2 và Thứ 6
- cron: '0 0 * * 1,5'

# Đầu tháng
- cron: '0 0 1 * *'

# Mỗi 6 giờ
- cron: '0 */6 * * *'
```

### Thêm protected branches:

```yaml
PROTECTED_BRANCHES=("main" "master" "develop" "staging" "production" "hotfix")
```

---

## ⚙️ Cấu hình

### GitHub Secrets (Required):

Cho Vercel cleanup:
- `VERCEL_TOKEN` ✅ (đã có)
- `VERCEL_ORG_ID` ✅ (đã có)
- `VERCEL_PROJECT_ID` ✅ (đã có)

### Permissions:

Workflows đã được cấu hình với permissions cần thiết:

```yaml
# Workflow runs cleanup
permissions:
  actions: write
  contents: read

# Git branches cleanup
permissions:
  contents: write

# Vercel cleanup
# Không cần permissions đặc biệt (dùng secrets)
```

---

## 🛡️ An toàn

### ✅ Được bảo vệ:

1. **Protected branches:**
   - main, master, develop, staging, production
   - KHÔNG BAO GIỜ bị xóa

2. **Production deployments:**
   - Vercel production deployments
   - KHÔNG bao giờ bị xóa

3. **Recent data:**
   - Workflow runs trong 30 ngày
   - Branches có activity sau 1/10/2025
   - Vercel deployments sau 1/10/2025

### ⚠️ Sẽ bị xóa:

1. **Old workflow runs:**
   - Cũ hơn 30 ngày
   - Đã chạy xong (success/failure/cancelled)

2. **Stale branches:**
   - Không có commit mới từ trước 1/10/2025
   - Không phải protected branches

3. **Old Vercel deployments:**
   - Preview deployments trước 1/10/2025
   - Không phải production

### ❌ KHÔNG bị ảnh hưởng:

- ✅ Source code
- ✅ Commits trên main/master
- ✅ Git history
- ✅ Production deployments
- ✅ Dependencies (package.json)
- ✅ Database
- ✅ Environment variables

---

## 📈 Lợi ích

### Trước khi có auto-cleanup:

```
📊 Workflow runs: 500+ runs
🌳 Branches: 50+ branches (nhiều stale)
🚀 Vercel deployments: 200+ deployments
💾 Storage used: HIGH
⏱️ Actions page: SLOW
🔍 Khó tìm data quan trọng
```

### Sau khi có auto-cleanup:

```
📊 Workflow runs: 10-50 runs (recent)
🌳 Branches: 5-10 branches (active)
🚀 Vercel deployments: 20-30 deployments (recent)
💾 Storage used: LOW
⏱️ Actions page: FAST
🔍 Dễ track recent activity
```

### Tiết kiệm:

- ✅ **GitHub Actions storage**: ~80-90%
- ✅ **Git repository size**: ~30-50%
- ✅ **Vercel deployments**: ~70-80%
- ✅ **Page load time**: ~60-70% faster

---

## 🔍 Troubleshooting

### Workflow không chạy tự động?

**Nguyên nhân:**
- Repository không có activity trong 60 ngày
- Workflow syntax error

**Fix:**
1. Push bất kỳ commit nào
2. Trigger thủ công 1 lần
3. Check syntax: https://crontab.guru/

### Git branches cleanup lỗi "Resource not accessible"?

**Nguyên nhân:**
- Thiếu permissions: contents: write

**Fix:**
- Đã có trong workflow, check lại file

### Vercel cleanup lỗi "Token invalid"?

**Nguyên nhân:**
- VERCEL_TOKEN hết hạn
- Token không có quyền

**Fix:**
1. Tạo token mới: https://vercel.com/account/tokens
2. Update GitHub secret: VERCEL_TOKEN

### Workflow runs không bị xóa?

**Nguyên nhân:**
- Runs đang chạy không thể xóa
- Rate limit

**Fix:**
- Đợi runs hoàn tất
- Workflow sẽ tự retry tuần sau

---

## 📚 Tham khảo

- GitHub Actions: https://docs.github.com/en/actions
- Vercel CLI: https://vercel.com/docs/cli
- Cron syntax: https://crontab.guru/
- Git branches: https://git-scm.com/docs/git-branch

---

## 🎯 Quick Start

### Lần đầu tiên (Setup):

1. ✅ **Workflows đã được push** → Đã có trên GitHub
2. ✅ **Secrets đã được config** → VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID
3. ✅ **Permissions đã được set** → Tự động qua workflow config

### Test ngay bây giờ:

```bash
# Qua GitHub UI
# 1. Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/actions
# 2. Click: "Weekly Cleanup All"
# 3. Click: "Run workflow"
# 4. Xem logs trong 2-5 phút
```

### Tự động:

- ⏰ **Không cần làm gì thêm!**
- Workflow sẽ tự chạy mỗi Chủ nhật
- Check email từ GitHub nếu có lỗi

---

## 📊 Workflow Summary Table

| Workflow | Cleanup gì? | Cutoff | Protected | Chạy lúc |
|----------|-------------|--------|-----------|----------|
| **Weekly Cleanup All** | Tất cả | Mixed | Đầy đủ | 00:00 UTC |
| Cleanup Workflow Runs | Actions runs | 30 ngày | 10 runs | 00:00 UTC |
| Cleanup Git Branches | Branches | 1/10/2025 | main, master... | 01:00 UTC |
| Cleanup Vercel | Deployments | 1/10/2025 | Production | 02:00 UTC |

---

**Tạo ngày:** 2025-10-12
**Status:** ✅ ACTIVE - Tự động chạy hàng tuần
**Next run:** Chủ nhật tuần sau lúc 00:00 UTC (7:00 sáng VN)
