# Migration Execution Order

This document outlines the correct order to run migrations for the Candidate Evaluation Feature.

## ⚠️ IMPORTANT: Dependencies

Some migrations depend on tables/functions from earlier migrations. They **must** be run in the correct order.

---

## 📋 Step-by-Step Migration Order

### **Phase 1: Foundation (Already exists)**

These migrations should already be in your database:

```
20251110000000_create_interview_schedules.sql    ← REQUIRED for new migrations
20251111001000_create_interview_routing_rules.sql
20251113000000_make_interview_rounds_dynamic.sql
```

**Check if interview_schedules exists:**
```sql
SELECT EXISTS (
  SELECT FROM pg_tables
  WHERE schemaname = 'public'
  AND tablename = 'interview_schedules'
);
```

If returns `false`, you MUST run `20251110000000_create_interview_schedules.sql` first!

---

### **Phase 2: New Feature Migrations (Run in this order)**

#### 1️⃣ Performance Indexes
```
20251114100000_add_performance_indexes.sql
```
**Dependencies**: None
**Purpose**: Add 10 database indexes for query optimization

#### 2️⃣ Interview Notification System
```
20251115000002_add_interview_notification_system.sql
```
**Dependencies**:
- ✅ Requires `interview_schedules` table (from 20251110000000)

**Purpose**: Auto-send interview assignment and reminder emails

#### 3️⃣ Calendar Management Module
```
20251115000003_add_calendar_management_module.sql
```
**Dependencies**:
- ✅ Requires `interview_schedules` table (from 20251110000000)

**Purpose**: Unified calendar system with Google Calendar integration

#### 4️⃣ Candidate Status Field
```
20251115000004_add_candidate_status_field.sql
```
**Dependencies**:
- ✅ Requires `interview_routing_rules` table (from 20251111001000)

**Purpose**: Add lifecycle status tracking to candidates

---

## 🚀 Quick Start: Run All Migrations

### Option 1: Supabase CLI (Recommended)

```bash
# Make sure you're in the project root
cd /path/to/email-automator-candidate-flow

# Reset database and run all migrations (CAUTION: Deletes all data!)
npx supabase db reset

# OR apply only new migrations
npx supabase db push
```

### Option 2: Manual via Supabase Dashboard

1. Go to **Supabase Dashboard** → **SQL Editor**
2. Run migrations in this exact order:

```
✅ 20251110000000_create_interview_schedules.sql (if not exists)
✅ 20251114100000_add_performance_indexes.sql
✅ 20251115000002_add_interview_notification_system.sql
✅ 20251115000003_add_calendar_management_module.sql
✅ 20251115000004_add_candidate_status_field.sql
```

### Option 3: Using psql

```bash
# Connect to your database
psql "your-connection-string"

# Run migrations in order
\i supabase/migrations/20251110000000_create_interview_schedules.sql
\i supabase/migrations/20251114100000_add_performance_indexes.sql
\i supabase/migrations/20251115000002_add_interview_notification_system.sql
\i supabase/migrations/20251115000003_add_calendar_management_module.sql
\i supabase/migrations/20251115000004_add_candidate_status_field.sql
```

---

## 🔍 Verify Migrations

After running, verify all tables exist:

```sql
-- Check all required tables exist
SELECT
  tablename,
  CASE
    WHEN tablename IN ('interview_schedules', 'calendar_events', 'calendar_event_types', 'meeting_rooms', 'google_calendar_config')
    THEN '✅'
    ELSE '❌'
  END as status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'interview_schedules',
    'candidates',
    'interview_routing_rules',
    'calendar_events',
    'calendar_event_types',
    'meeting_rooms',
    'google_calendar_config'
  )
ORDER BY tablename;
```

Expected output should show ✅ for all tables.

---

## ❌ Common Errors

### Error: "Table interview_schedules does not exist"

**Cause**: You haven't run `20251110000000_create_interview_schedules.sql`

**Solution**: Run that migration first, then retry the failed one.

### Error: "CREATE POLICY IF NOT EXISTS syntax error"

**Cause**: Old cached migration file

**Solution**: This should be fixed in latest version (20251115000004). Make sure you pulled latest code.

### Error: "INSERT trigger's WHEN condition cannot reference OLD values"

**Cause**: Old migration version

**Solution**: This is fixed in commit `7cb9f9c`. Pull latest code.

---

## 📊 What Each Migration Does

| Migration | Tables Added | Triggers | Functions | RLS Policies |
|-----------|--------------|----------|-----------|--------------|
| 20251114100000 | 0 | 0 | 0 | 0 (10 indexes only) |
| 20251115000002 | 0 | 1 | 4 | 0 |
| 20251115000003 | 4 | 1 | 3 | 12 |
| 20251115000004 | 0 | 3 | 2 | 1 |

---

## 🆘 Need Help?

If migrations fail:

1. Check error message for specific issue
2. Verify dependency tables exist (see "Verify Migrations" section)
3. Ensure you have latest code: `git pull origin <branch-name>`
4. Check `scripts/fix-candidate-status-migration.sql` for manual fixes

---

## 🔗 Related Files

- Migration files: `supabase/migrations/`
- Fix scripts: `scripts/fix-candidate-status-migration.sql`
- Service layer: `src/services/`
- UI components: `src/pages/`, `src/components/calendar/`
