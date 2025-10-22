# 🚀 MANUAL MIGRATION INSTRUCTIONS

Since Supabase CLI is not available, please apply the migration manually:

## Step 1: Copy Migration SQL
**File:** `supabase/migrations/20251022000000_fix_ai_mapping_fields.sql`

## Step 2: Apply in Supabase Dashboard
1. Go to your Supabase Dashboard
2. Navigate to SQL Editor
3. Copy the entire SQL content from the migration file
4. Paste and click "Run"

## Step 3: Verify Success
The migration will add:
- ✅ 1 new column to `candidates` table: `date_of_birth`
- ✅ 4 new columns to `candidate_profiles` table: `education_level`, `major`, `portfolio_url`, `notes`
- ✅ 3 new indexes for better performance
- ✅ 1 constraint for education_level validation
- ✅ Updated permissions for authenticated users

## Expected Output
```
ALTER TABLE
COMMENT
CREATE INDEX
ALTER TABLE
COMMENT
ALTER TABLE
COMMENT
ALTER TABLE
COMMENT
ALTER TABLE
COMMENT
CREATE INDEX
CREATE INDEX
GRANT
GRANT
ALTER TABLE
ALTER TABLE
ANALYZE
ANALYZE
```

## Next Step
After applying the migration, we'll proceed with verification and testing.