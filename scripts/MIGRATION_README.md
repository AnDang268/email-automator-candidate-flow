# Database Migration Guide

## Consolidate 5 Tables → 3 Tables

This migration merges duplicate asset tables into a single source of truth.

### What will be merged:
- `network_devices` → `basic_assets` (category='NETWORK_DEVICE')
- `assets` → `basic_assets`

### Final structure:
- ✅ **basic_assets** - All physical assets (8 categories)
- ✅ **user_resources** - User resources (emails, licenses, SIMs)
- ✅ **contracts** - Service contracts

---

## Prerequisites

1. **Backup your database** (automatic backups will be created, but manual backup recommended)
2. **Stop all write operations** to affected tables
3. **Have .env.local configured** with Supabase credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_url
   SUPABASE_SERVICE_ROLE_KEY=your_key
   ```

---

## Run Migration

### Option 1: Automated Script (Recommended)

```bash
# Install dependencies if needed
npm install

# Run migration
npm run db:migrate
```

**What it does:**
1. Shows pre-migration data count
2. Waits 5 seconds for confirmation
3. Creates backup tables:
   - `network_devices_backup_20251004`
   - `assets_backup_20251004`
4. Merges network_devices → basic_assets
5. Merges assets → basic_assets
6. Shows post-migration report
7. Asks to drop old tables (waits 5 seconds)
8. Drops `network_devices` and `assets` tables

**Safety features:**
- ✅ Creates backups before any changes
- ✅ Skips duplicate records
- ✅ Updates foreign key references
- ✅ 5-second pause before destructive operations
- ✅ Detailed logging at each step

### Option 2: Manual via Supabase Dashboard

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Open SQL Editor
3. Run scripts in order:
   - `scripts/check-database-data.sql` (pre-check)
   - `database/migrations/merge-network-devices-to-basic-assets.sql`
   - `database/migrations/merge-assets-to-basic-assets.sql`
   - `scripts/check-database-data.sql` (post-check)
4. Manually drop tables:
   ```sql
   DROP TABLE network_devices CASCADE;
   DROP TABLE assets CASCADE;
   ```

---

## Rollback

If something goes wrong, restore from backups:

```bash
npm run db:rollback
```

**What it does:**
1. Drops current network_devices and assets tables
2. Restores from backup tables
3. Removes migrated data from basic_assets

**Manual rollback:**
```sql
-- Restore network_devices
DROP TABLE IF EXISTS network_devices CASCADE;
CREATE TABLE network_devices AS
  SELECT * FROM network_devices_backup_20251004;

-- Restore assets
DROP TABLE IF EXISTS assets CASCADE;
CREATE TABLE assets AS
  SELECT * FROM assets_backup_20251004;

-- Clean up basic_assets
DELETE FROM basic_assets WHERE category = 'NETWORK_DEVICE';
```

---

## Verify Migration

After migration, check:

```bash
# Run check script again
psql -f scripts/check-database-data.sql
```

**Expected results:**
- `basic_assets`: ~57 records (including network devices)
- `user_resources`: ~84 records
- `contracts`: ~16 records
- `network_devices`: table not found (dropped)
- `assets`: table not found (dropped)
- Backup tables exist with original data

---

## Troubleshooting

### Error: Missing credentials
```
❌ Missing Supabase credentials in .env.local
```
**Fix:** Create `.env.local` file with Supabase credentials

### Error: exec_sql function not found
```
❌ Error: function exec_sql does not exist
```
**Fix:** Use Option 2 (Manual via Dashboard) instead

### Error: Duplicate key violation
```
❌ ERROR: duplicate key value violates unique constraint
```
**Fix:** Migration script skips duplicates automatically. If error persists, check for data integrity issues.

### Migration stuck or interrupted
**Fix:**
1. Check backup tables exist
2. Run rollback: `npm run db:rollback`
3. Fix any issues
4. Re-run migration

---

## Post-Migration Tasks

1. **Update application code:**
   - Remove references to `network_devices` table
   - Remove references to `assets` table
   - Use `basic_assets` for all asset queries

2. **Update import configs:**
   - Network devices now use `category='NETWORK_DEVICE'`
   - Check `src/config/importConfigs.ts`

3. **Test application:**
   - Asset Management page
   - User Resource Management page
   - Contract Management page
   - Import/Export functionality

4. **Clean up backups** (after verification):
   ```sql
   -- Only after thorough testing!
   DROP TABLE network_devices_backup_20251004;
   DROP TABLE assets_backup_20251004;
   ```

---

## Support

If you encounter issues:
1. Check logs for error details
2. Verify backup tables exist before making changes
3. Run rollback if needed
4. Contact support with error logs
