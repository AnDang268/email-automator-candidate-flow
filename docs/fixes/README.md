# 🔧 Fixes & Troubleshooting

Common issues and their solutions for the candidate management system.

## 🚨 Critical Fixes

### [Webhook Constraint Fix](webhook-constraint-fix.md)

**Most Important** - Fixes email automation errors

- Error: `violates check constraint "webhook_queue_operation_check"`
- Solution: Update webhook operations and constraints
- **Apply this first if emails aren't working**

## 🗄️ Database Fixes

### [Database Fix Instructions](DATABASE_FIX_INSTRUCTIONS.md)

General database troubleshooting and fixes

### Start Date Column Fixes

- [Start Date Fix](START_DATE_COLUMN_FIX.md) - Initial fix
- [Start Date Fix Complete](START_DATE_COLUMN_FIX_COMPLETE.md) - Complete solution
- [Start Date Fix README](README_START_DATE_FIX.md) - Summary

## 🔍 Quick Diagnostics

### Email Issues

```sql
-- Check webhook queue status
SELECT operation, status, COUNT(*)
FROM webhook_queue
GROUP BY operation, status;

-- Check recent errors
SELECT * FROM webhook_queue
WHERE status = 'error'
ORDER BY created_at DESC LIMIT 10;
```

### Database Issues

```sql
-- Check constraint violations
SELECT conname, consrc
FROM pg_constraint
WHERE conname LIKE '%webhook%';

-- Check table structure
\d webhook_queue
```

## 📞 Get Help

1. **Check logs**: GitHub Actions workflow logs
2. **Verify database**: Supabase dashboard console
3. **Test email flow**: Update candidate status manually
4. **Review migrations**: Check migration files for errors

---

**Priority: Apply webhook constraint fix first for email automation**
