# Kiểm tra trạng thái Deployment

## Vấn đề hiện tại
- Git commit thành công
- GitHub Actions báo thành công
- Nhưng Vercel không build/deploy

## Nguyên nhân có thể

### 1. **GitHub Secrets chưa đủ**

Workflow cần các secrets sau:
- `VERCEL_TOKEN` - Token từ Vercel
- `VERCEL_ORG_ID` - Team/Org ID từ Vercel
- `VERCEL_PROJECT_ID` - Project ID từ Vercel
- `VITE_SUPABASE_URL` - Supabase URL
- `VITE_SUPABASE_ANON_KEY` - Supabase anon key

**Kiểm tra**:
1. Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions
2. Xác nhận tất cả secrets trên đã được set

### 2. **Workflow có logic kiểm tra secrets**

File `.github/workflows/deploy-to-production.yml` (dòng 41-54):

```yaml
- name: Compute deployment flags
  id: flags
  env:
    VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
    VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
  run: |
    set -e
    DEPLOY_VERCEL=false
    if [ -n "$VERCEL_TOKEN" ] && [ -n "$VERCEL_PROJECT_ID" ]; then
      DEPLOY_VERCEL=true
    fi
    echo "deploy_vercel=$DEPLOY_VERCEL" >> $GITHUB_OUTPUT
```

**Nếu thiếu secrets** → `DEPLOY_VERCEL=false` → Bước deploy bị skip!

### 3. **Vercel Project Info (từ local)**

```json
{
  "projectId": "prj_zYBDjhUz0ueZFMhuh800epgHqFPc",
  "orgId": "team_HhFyGQppBIi725WmGWNnfYh3",
  "projectName": "email-automator-candidate-flow"
}
```

## Cách fix

### Bước 1: Lấy Vercel Token

1. Truy cập: https://vercel.com/account/tokens
2. Click "Create Token"
3. Đặt tên: `github-actions-hrflow`
4. Copy token (chỉ hiện 1 lần!)

### Bước 2: Set GitHub Secrets

Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions

Thêm/Cập nhật các secrets:

1. **VERCEL_TOKEN**: `[token vừa tạo]`
2. **VERCEL_ORG_ID**: `team_HhFyGQppBIi725WmGWNnfYh3`
3. **VERCEL_PROJECT_ID**: `prj_zYBDjhUz0ueZFMhuh800epgHqFPc`
4. **VITE_SUPABASE_URL**: `[từ .env local]`
5. **VITE_SUPABASE_ANON_KEY**: `[từ .env local]`

### Bước 3: Kiểm tra GitHub Actions logs

1. Truy cập: https://github.com/AnDang268/email-automator-candidate-flow/actions
2. Click vào workflow run gần nhất
3. Kiểm tra:
   - ✅ "Compute deployment flags" → Xem output có `deploy_vercel=true` không
   - ✅ "Deploy to Vercel" → Step này có chạy không? (nếu skip = thiếu secrets)

### Bước 4: Trigger deployment mới

Sau khi set đủ secrets:

```bash
# Tạo commit nhỏ để trigger workflow
git commit --allow-empty -m "chore: trigger deployment to Vercel"
git push origin main
```

### Bước 5: Xác nhận trên Vercel

1. Truy cập: https://vercel.com/dashboard
2. Chọn project "email-automator-candidate-flow"
3. Tab "Deployments" → Xem có deployment mới không

## Debug nhanh

### Xem GitHub Actions logs:

```bash
# Nếu có gh CLI
gh run list --workflow "deploy-to-production.yml" --limit 3
gh run view [RUN_ID] --log
```

### Kiểm tra step "Compute deployment flags":

Trong workflow logs, tìm dòng:
```
deploy_vercel=true   # ✅ OK - sẽ deploy
deploy_vercel=false  # ❌ Thiếu secrets - skip deploy
```

### Kiểm tra step "Deploy to Vercel":

- **Nếu KHÔNG có step này** → Bị skip vì `deploy_vercel=false`
- **Nếu CÓ step này nhưng lỗi** → Kiểm tra token/project ID
- **Nếu thành công** → Vercel sẽ có deployment mới

## Checklist

- [ ] Đã tạo Vercel token
- [ ] Đã set đủ 5 GitHub secrets
- [ ] Đã trigger deployment mới (empty commit)
- [ ] GitHub Actions workflow chạy thành công
- [ ] Step "Deploy to Vercel" có chạy (không bị skip)
- [ ] Vercel dashboard có deployment mới
- [ ] Production URL đã cập nhật code mới

## Liên kết nhanh

- GitHub Actions: https://github.com/AnDang268/email-automator-candidate-flow/actions
- GitHub Secrets: https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions
- Vercel Tokens: https://vercel.com/account/tokens
- Vercel Dashboard: https://vercel.com/dashboard
- Production URL: https://hrflow.kienthanhtin.com
