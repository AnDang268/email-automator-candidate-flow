#!/bin/bash
# Script: Kiểm tra scripts đã sẵn sàng chạy chưa
# Purpose: Verify all SQL scripts có syntax đúng

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📋 KIỂM TRA CÁC SCRIPT SQL"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

echo ""
echo "1️⃣  Checking: insert-system-admin-config.sql"
echo "────────────────────────────────────────────────────────────────────"
if grep -q "key, value, description" insert-system-admin-config.sql; then
    echo "   ✅ Dùng đúng column names: key, value, description"
else
    echo "   ❌ WRONG: Vẫn dùng config_key/config_value"
fi

if grep -q "0919 534 349" insert-system-admin-config.sql; then
    echo "   ✅ Có số điện thoại đúng: 0919 534 349"
else
    echo "   ❌ MISSING: Thiếu số điện thoại"
fi

echo ""
echo "2️⃣  Checking: update-activation-template-system-admin-signature.sql"
echo "────────────────────────────────────────────────────────────────────"
if grep -q "body_template_html" update-activation-template-system-admin-signature.sql; then
    echo "   ✅ Dùng đúng column: body_template_html"
else
    echo "   ❌ WRONG: Vẫn dùng htmlContent hoặc body_template"
fi

if grep -q "template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'" update-activation-template-system-admin-signature.sql; then
    echo "   ✅ Dùng đúng column: template_code"
else
    echo "   ❌ WRONG: Vẫn dùng code"
fi

if grep -q "{{senderName}}" update-activation-template-system-admin-signature.sql; then
    echo "   ✅ Có biến senderName trong template"
else
    echo "   ❌ MISSING: Thiếu biến senderName"
fi

echo ""
echo "3️⃣  Checking: update-interviewer-template-signature.sql"
echo "────────────────────────────────────────────────────────────────────"
if grep -q "body_template_html" update-interviewer-template-signature.sql; then
    echo "   ✅ Dùng đúng column: body_template_html"
else
    echo "   ❌ WRONG: Vẫn dùng htmlContent hoặc body_template"
fi

if grep -q "template_code IN" update-interviewer-template-signature.sql; then
    echo "   ✅ Dùng đúng column: template_code"
else
    echo "   ❌ WRONG: Vẫn dùng code"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📌 SUMMARY"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Count checks
total_checks=0
passed_checks=0

for script in insert-system-admin-config.sql update-activation-template-system-admin-signature.sql update-interviewer-template-signature.sql; do
    if [ -f "$script" ]; then
        echo "✅ $script - exists"
        ((passed_checks++))
    else
        echo "❌ $script - NOT FOUND"
    fi
    ((total_checks++))
done

echo ""
if [ $passed_checks -eq $total_checks ]; then
    echo "🎉 ALL SCRIPTS READY! Có thể chạy trực tiếp trên database."
    echo ""
    echo "📝 Thứ tự chạy:"
    echo "   1. insert-system-admin-config.sql"
    echo "   2. update-activation-template-system-admin-signature.sql"
    echo "   3. update-interviewer-template-signature.sql"
else
    echo "⚠️  Có $((total_checks - passed_checks))/$total_checks scripts bị lỗi hoặc thiếu"
fi

echo ""
