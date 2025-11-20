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
echo "🔧 BƯỚC 3: MIGRATE ACTIVATION TEMPLATE (body_template → HTML/TEXT + chữ ký)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

psql "$DATABASE_URL" -f migrate-activation-template-to-new-format.sql

echo ""
echo "✅ Đã migrate activation template với chữ ký System Admin!"
echo ""
read -p "Bấm ENTER để tiếp tục... "

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔧 BƯỚC 4: MIGRATE PASSWORD TEMPLATES (Forgot/Reset Password)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

psql "$DATABASE_URL" -f migrate-password-templates-to-new-format.sql

echo ""
echo "✅ Đã migrate password templates!"
echo ""
read -p "Bấm ENTER để tiếp tục... "

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔧 BƯỚC 5: UPDATE INTERVIEWER TEMPLATES (thêm chữ ký động)"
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
echo "📋 ĐÃ THỰC HIỆN:"
echo "   ✅ Thêm System Admin config (name, email, phone, title)"
echo "   ✅ Migrate TEMPLATE_ACCOUNT_ACTIVATION → HTML/TEXT format với chữ ký"
echo "   ✅ Migrate TEMPLATE_FORGOT_PASSWORD → HTML/TEXT format"
echo "   ✅ Migrate TEMPLATE_PASSWORD_RESET → HTML/TEXT format"
echo "   ✅ Update interviewer templates với chữ ký động"
echo ""
echo "📋 CÁC BƯỚC TIẾP THEO:"
echo "   1. Deploy code mới lên production (git pull trên server)"
echo "   2. Restart ứng dụng"
echo "   3. Test gửi email kích hoạt từ User Management"
echo "   4. Test quên mật khẩu/đặt lại mật khẩu"
echo "   5. Kiểm tra email logs: psql \$DATABASE_URL -f debug-email-logs.sql"
echo ""
