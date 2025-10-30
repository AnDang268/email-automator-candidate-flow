# Supabase SQL Scripts

Non-migration SQL scripts for database management.

## Directory Structure

- `setup/` - Initial data population scripts
- `check/` - Verification and diagnostic queries
- `fix/` - Manual fix scripts
- `migration/` - Migration helper scripts

## Usage

```bash
# Using psql
psql $DATABASE_URL -f supabase/scripts/check/[script-name].sql

# Using Supabase CLI
npx supabase db execute --file supabase/scripts/check/[script-name].sql
```
