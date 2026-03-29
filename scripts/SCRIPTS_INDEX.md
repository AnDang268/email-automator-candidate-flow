# Scripts Index & Historical Context

This document indexes the utility scripts that were used during development but have been removed from the repository to optimize for faster deployments and cleaner project structure.

## Core Database & Migration Scripts (PRESERVED)

These scripts are currently integrated into `package.json` and should NOT be removed:

- `scripts/run-database-migration.ts`: Main entry point for Supabase migrations.
- `scripts/migrate-simple.ts`: Lightweight migration runner.
- `scripts/rollback-migration.ts`: Handles database rollbacks.
- `scripts/setup-env.ts`: Initializes the environment for database operations.
- `scripts/fix-rls-policies.ts`: Utility for updating Row Level Security.
- `scripts/create-contract-notifications.ts`: Logic for contract-related background notifications.
- `scripts/verify-contract-notifications.ts`: Validation for the notification system.

## Removed Utility Scripts Summary

The following types of scripts were removed as they were one-off checks or superseded by the above core utilities:

- **Test Scripts (`test-*.ts`)**: Used to verify specific API integrations (MISA, Gemini, Email) or database joins.
- **Check Scripts (`check-*.ts`)**: Used to audit schema integrity, RLS policies, or data mapping during transition phases.
- **Apply Scripts (`apply-*.ts`)**: Used for one-time data fixes or localized schema modifications.
- **Cleanup Scripts (`cleanup-*.ts`)**: Older versions of cleanup logic that have been replaced by more modern automation.

### Removed Sensitive Data

- `misa-keys.json`: Temporary storage for MISA integration keys (Moved to secure environment variables).

---
*Created by Antigravity - Optimized for Production Readiness*
