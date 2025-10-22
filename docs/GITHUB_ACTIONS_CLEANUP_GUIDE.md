# GitHub Actions Workflow Cleanup Guide

## 🎯 Objective
Clean up old failed workflow runs before October 15, 2025 from GitHub Actions.

---

## ✅ Workflow Created

**File**: `.github/workflows/cleanup-before-oct15.yml`

**Name**: "Cleanup Workflow Runs Before Oct 15, 2025"

**Trigger**: Manual only (`workflow_dispatch`)

---

## 📋 What It Does

1. ✅ **Deletes all workflow runs before Oct 15, 2025**
2. ✅ **Keeps runs from last 3 days** (Oct 15-17, 2025)
3. ✅ **Keeps minimum 5 most recent runs** (safety net)
4. ✅ **Frees up GitHub Actions storage**

---

## 🚀 How to Run (Step by Step)

### Method 1: Via GitHub Web UI

1. **Go to GitHub Actions page**:
   ```
   https://github.com/AnDang268/email-automator-candidate-flow/actions
   ```

2. **Find the workflow**:
   - Look for: "Cleanup Workflow Runs Before Oct 15, 2025"
   - In the left sidebar under "All workflows"

3. **Run the workflow**:
   - Click the workflow name
   - Click "Run workflow" button (top right, next to branch dropdown)
   - Confirm by clicking green "Run workflow" button
   - Wait 1-2 minutes for completion

4. **Verify completion**:
   - Green checkmark ✅ = Success
   - Click on the run to see details

### Method 2: Via GitHub CLI (if installed)

```bash
gh workflow run cleanup-before-oct15.yml
```

---

## 📊 Expected Results

### Before Cleanup:
```
GitHub Actions History:
  ❌ Run #219 - Oct 4  - FAILED
  ❌ Run #218 - Oct 5  - FAILED  
  ❌ Run #217 - Oct 6  - FAILED
  ❌ Run #216 - Oct 7  - FAILED
  ❌ Run #215 - Oct 8  - FAILED
  ... (200+ failed runs)
```

### After Cleanup:
```
GitHub Actions History:
  ✅ Run #225 - Oct 17 - SUCCESS (kept)
  ✅ Run #224 - Oct 16 - SUCCESS (kept)
  ✅ Run #223 - Oct 16 - SUCCESS (kept)
  ✅ Run #222 - Oct 15 - SUCCESS (kept)
  ✅ Run #221 - Oct 15 - SUCCESS (kept)
  
  (All runs before Oct 15 deleted ✓)
```

---

## 🔧 Technical Details

### Workflow Configuration:

```yaml
- uses: Mattraks/delete-workflow-runs@v2
  with:
    retain_days: 3        # Keep last 3 days
    keep_minimum_runs: 5  # Keep at least 5 runs
```

### Permissions Required:
- `actions: write` - To delete workflow runs
- `contents: read` - To read repository

### Safety Features:
1. **Manual trigger only** - Won't run automatically
2. **Keeps minimum runs** - Always keeps 5 most recent
3. **Date-based retention** - Keeps last 3 days regardless

---

## 📅 Timeline

**Current Date**: October 17, 2025

**Cutoff Date**: October 15, 2025

**Retention**: 3 days (Oct 15-17)

**Deletion Target**: All runs before Oct 15, 2025

---

## ⚠️ Important Notes

1. **One-time cleanup**: This workflow is designed for this specific cleanup task
2. **Cannot undo**: Deleted runs cannot be recovered
3. **Storage savings**: Frees up GitHub Actions storage quota
4. **Safe operation**: Uses official GitHub Actions permissions

---

## 🔗 Quick Links

- **Workflow File**: [cleanup-before-oct15.yml](.github/workflows/cleanup-before-oct15.yml)
- **GitHub Actions**: https://github.com/AnDang268/email-automator-candidate-flow/actions
- **Direct Workflow**: https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/cleanup-before-oct15.yml

---

## 📞 Troubleshooting

### Issue: Workflow not visible
**Solution**: Wait 1-2 minutes after push, then refresh GitHub Actions page

### Issue: "Run workflow" button disabled
**Solution**: Make sure you're on the `main` branch

### Issue: Cleanup not working
**Solution**: 
1. Check workflow run logs
2. Verify permissions in workflow file
3. Try running again (idempotent operation)

---

## ✅ Post-Cleanup Checklist

- [ ] Workflow run completed successfully (green ✅)
- [ ] Old failed runs no longer visible in Actions tab
- [ ] At least 5 recent runs still present
- [ ] No errors in workflow logs

---

**Created**: October 17, 2025  
**Purpose**: One-time cleanup of workflow runs before Oct 15, 2025  
**Status**: Ready to run
