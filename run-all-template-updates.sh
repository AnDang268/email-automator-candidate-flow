#!/bin/bash
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# CHẠY TẤT CẢ CÁC UPDATE EMAIL TEMPLATES (KHÔNG HARDCODE)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

set -e  # Exit on error

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔧 UPDATE TẤT CẢ EMAIL TEMPLATES - KHÔNG HARDCODE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

if [ -z "$DATABASE_URL" ]; then
    echo "❌ ERROR: DATABASE_URL chưa được set!"
    echo "Vui lòng export DATABASE_URL trước khi chạy script này."
    exit 1
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "1️⃣  UPDATE TEMPLATE KÍCH HOẠT TÀI KHOẢN"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

psql "$DATABASE_URL" -f update-activation-email-template.sql

echo ""
echo "✅ Đã update template kích hoạt tài khoản!"
echo ""
read -p "Bấm ENTER để tiếp tục... "

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "2️⃣  UPDATE TEMPLATE PHỎNG VẤN CHO INTERVIEWER"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

psql "$DATABASE_URL" -f update-interviewer-email-template.sql

echo ""
echo "✅ Đã update template phỏng vấn!"
echo ""

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎉 HOÀN THÀNH UPDATE TẤT CẢ TEMPLATES!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📋 ĐÃ UPDATE:"
echo "   ✅ TEMPLATE_ACCOUNT_ACTIVATION (Email kích hoạt tài khoản)"
echo "   ✅ TEMPLATE_INTERVIEWER_ASSIGNMENT (Email phân công phỏng vấn)"
echo ""
echo "🎨 ĐẶC ĐIỂM:"
echo "   ✅ HTML responsive, đẹp với gradient design"
echo "   ✅ Text version đầy đủ cho email clients không hỗ trợ HTML"
echo "   ✅ KHÔNG HARDCODE - tất cả dùng biến động {{variable}}"
echo "   ✅ Chữ ký động từ người gửi ({{senderName}}, {{senderEmail}}, {{senderPhone}})"
echo ""
echo "📋 CÁC BƯỚC TIẾP THEO:"
echo "   1. Restart ứng dụng để load code mới"
echo "   2. Test gửi email kích hoạt tài khoản"
echo "   3. Test gửi email phân công phỏng vấn"
echo "   4. Kiểm tra email có gradient đẹp + chữ ký động"
echo ""
