#!/bin/bash
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 🔧 CHẠY TẤT CẢ CÁC FIX CHO EMAIL ACTIVATION SYSTEM
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

set -e  # Exit on error

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🏥 BƯỚC 1: KIỂM TRA SỨC KHỎE HỆ THỐNG"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

if [ -z "$DATABASE_URL" ]; then
    echo "❌ ERROR: DATABASE_URL chưa được set!"
    echo "Vui lòng export DATABASE_URL trước khi chạy script này."
    exit 1
fi

psql "$DATABASE_URL" -f check-email-system-health.sql

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "⚠️  XEM KẾT QUẢ BÊN TRÊN:"
echo "   - Nếu thiếu SMTP config → cần cấu hình SMTP trong bảng email_configs"
echo "   - Nếu thiếu System Admin config → sẽ được fix ở bước 2"
echo "   - Nếu thiếu template → cần tạo template trước"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
read -p "Bấm ENTER để tiếp tục, hoặc Ctrl+C để dừng... "

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔧 BƯỚC 2: THÊM SYSTEM ADMIN CONFIG"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

psql "$DATABASE_URL" -f insert-system-admin-config.sql

echo ""
echo "✅ Đã thêm System Admin config!"
echo ""
read -p "Bấm ENTER để tiếp tục... "

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔧 BƯỚC 3: UPDATE ACTIVATION TEMPLATE (thêm chữ ký System Admin)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

psql "$DATABASE_URL" -f update-activation-template-system-admin-signature.sql

echo ""
echo "✅ Đã update activation template!"
echo ""
read -p "Bấm ENTER để tiếp tục... "

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔧 BƯỚC 4: UPDATE INTERVIEWER TEMPLATES (thêm chữ ký động)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

psql "$DATABASE_URL" -f update-interviewer-template-signature.sql

echo ""
echo "✅ Đã update interviewer templates!"
echo ""

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎉 HOÀN THÀNH TẤT CẢ CÁC FIXES!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📋 Các bước tiếp theo:"
echo "   1. Deploy code mới lên production (git pull trên server)"
echo "   2. Restart ứng dụng"
echo "   3. Test gửi email kích hoạt từ User Management"
echo "   4. Kiểm tra email logs bằng: psql \$DATABASE_URL -f debug-email-logs.sql"
echo ""
