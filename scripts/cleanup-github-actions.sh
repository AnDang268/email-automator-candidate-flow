#!/bin/bash

# ============================================================================
# Script để dọn dẹp GitHub Actions workflow runs
# ============================================================================

REPO="AnDang268/email-automator-candidate-flow"

echo "🧹 Dọn dẹp GitHub Actions workflow runs..."
echo "Repository: $REPO"
echo ""

# Kiểm tra gh CLI
if ! command -v gh &> /dev/null; then
    echo "❌ GitHub CLI (gh) chưa được cài đặt"
    echo "📦 Cài đặt: https://cli.github.com/"
    exit 1
fi

# Kiểm tra authentication
if ! gh auth status &> /dev/null; then
    echo "❌ Chưa đăng nhập GitHub CLI"
    echo "🔐 Chạy: gh auth login"
    exit 1
fi

echo "✅ GitHub CLI đã sẵn sàng"
echo ""

# Lấy danh sách tất cả workflows
echo "📋 Lấy danh sách workflows..."
WORKFLOWS=$(gh api repos/$REPO/actions/workflows --jq '.workflows[] | .id')

if [ -z "$WORKFLOWS" ]; then
    echo "❌ Không tìm thấy workflows nào"
    exit 1
fi

echo "✅ Tìm thấy workflows"
echo ""

# Đếm tổng số runs
TOTAL_RUNS=0
for WORKFLOW_ID in $WORKFLOWS; do
    COUNT=$(gh api repos/$REPO/actions/workflows/$WORKFLOW_ID/runs --jq '.total_count')
    TOTAL_RUNS=$((TOTAL_RUNS + COUNT))
done

echo "📊 Tổng số workflow runs: $TOTAL_RUNS"
echo ""

# Xác nhận
read -p "🗑️  Xóa tất cả workflow runs cũ? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Đã hủy"
    exit 1
fi

echo ""
echo "🚀 Bắt đầu xóa..."
echo ""

DELETED_COUNT=0

# Xóa runs cho từng workflow
for WORKFLOW_ID in $WORKFLOWS; do
    echo "🔄 Xử lý workflow ID: $WORKFLOW_ID"

    # Lấy tất cả runs của workflow này
    RUN_IDS=$(gh api repos/$REPO/actions/workflows/$WORKFLOW_ID/runs \
        --paginate \
        --jq '.workflow_runs[] | .id')

    if [ -z "$RUN_IDS" ]; then
        echo "  ℹ️  Không có runs nào"
        continue
    fi

    # Xóa từng run
    for RUN_ID in $RUN_IDS; do
        gh api repos/$REPO/actions/runs/$RUN_ID -X DELETE &> /dev/null

        if [ $? -eq 0 ]; then
            DELETED_COUNT=$((DELETED_COUNT + 1))
            echo -ne "  🗑️  Đã xóa: $DELETED_COUNT runs\r"
        fi
    done

    echo ""
done

echo ""
echo "✅ Hoàn tất!"
echo "📊 Đã xóa: $DELETED_COUNT runs"
echo "💾 Tiết kiệm tài nguyên GitHub Actions"
