#!/bin/bash
# Script: Pull latest scripts từ branch

echo "🔄 Pulling latest code từ remote..."
git pull origin claude/fix-activation-email-01W5u1Jvj6TGWGzWMfbitkwL

echo ""
echo "✅ Done! Kiểm tra scripts đã update:"
echo ""
echo "📝 insert-system-admin-config.sql:"
head -10 insert-system-admin-config.sql
echo ""
echo "📝 update-activation-template-system-admin-signature.sql:"
head -10 update-activation-template-system-admin-signature.sql
