#!/usr/bin/env node
/**
 * 🧹 Project Structure Cleanup Script
 *
 * Purpose: Reorganize files according to AI_AGENT_RULES.md
 * Created: 2025-10-30
 * Usage: node scripts/cleanup-project-structure.js [--dry-run]
 *
 * Safety: Use --dry-run flag to preview changes without executing
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

// Configuration
const DRY_RUN = process.argv.includes('--dry-run');
const VERBOSE = process.argv.includes('--verbose');

console.log('🧹 Project Structure Cleanup Script');
console.log('====================================');
console.log(`Mode: ${DRY_RUN ? '🔍 DRY RUN (no changes)' : '⚡ LIVE (making changes)'}`);
console.log(`Verbose: ${VERBOSE ? 'ON' : 'OFF'}`);
console.log('');

// File movement map
const MOVES = {
  // JS Setup Scripts
  'init-smtp-config.js': 'scripts/database/setup/init-smtp-config.js',
  'init-ai-providers.js': 'scripts/database/setup/init-ai-providers.js',
  'init-ai-providers-db.js': 'scripts/database/setup/init-ai-providers-db.js',
  'setup-ai-providers-admin.js': 'scripts/database/setup/setup-ai-providers-admin.js',
  'import-app-config-csv.js': 'scripts/database/setup/import-app-config-csv.js',
  'add-service-role-key.js': 'scripts/database/setup/add-service-role-key.js',

  // JS Check Scripts
  'check-permissions.js': 'scripts/database/check/check-permissions.js',
  'check-ai-data.js': 'scripts/database/check/check-ai-data.js',
  'check-ai-data-detailed.js': 'scripts/database/check/check-ai-data-detailed.js',
  'check-ai-conflicts.js': 'scripts/database/check/check-ai-conflicts.js',
  'check-ai-ocr-config.js': 'scripts/database/check/check-ai-ocr-config.js',
  'debug-ai-access.js': 'scripts/database/check/debug-ai-access.js',
  'test-get-all-providers.js': 'scripts/database/check/test-get-all-providers.js',

  // JS Fix Scripts
  'sync-ai-config.js': 'scripts/database/fix/sync-ai-config.js',
  'restore-ai-configs.js': 'scripts/database/fix/restore-ai-configs.js',
  'clean-ai-simple.js': 'scripts/database/fix/clean-ai-simple.js',
  'cleanup-ai-configs.js': 'scripts/database/fix/cleanup-ai-configs.js',
  'fix-cv-import-all.js': 'scripts/database/fix/fix-cv-import-all.js',

  // Legacy CJS Scripts
  'verify-database-config.cjs': 'scripts/archive/legacy-scripts/verify-database-config.cjs',
  'check-ocr.cjs': 'scripts/archive/legacy-scripts/check-ocr.cjs',
  'check-ocr-ui-status.cjs': 'scripts/archive/legacy-scripts/check-ocr-ui-status.cjs',

  // SQL Setup
  'init-smtp-config.sql': 'supabase/scripts/setup/init-smtp-config.sql',

  // SQL Check
  'check-ai-database.sql': 'supabase/scripts/check/check-ai-database.sql',
  'check-ai-providers.sql': 'supabase/scripts/check/check-ai-providers.sql',
  'check-ai-mapping-usage.sql': 'supabase/scripts/check/check-ai-mapping-usage.sql',
  'check-ocr-ui-fix.sql': 'supabase/scripts/check/check-ocr-ui-fix.sql',
  'final-ocr-verification.sql': 'supabase/scripts/check/final-ocr-verification.sql',

  // SQL Fix
  'fix-ai-rls.sql': 'supabase/scripts/fix/fix-ai-rls.sql',
  'fix-ai-providers-individual-rows.sql': 'supabase/scripts/fix/fix-ai-providers-individual-rows.sql',
  'fix-active-provider.sql': 'supabase/scripts/fix/fix-active-provider.sql',
  'fix-compdf-credentials.sql': 'supabase/scripts/fix/fix-compdf-credentials.sql',
  'ui-sync-fix.sql': 'supabase/scripts/fix/ui-sync-fix.sql',
  'supabase/cleanup_old_tables.sql': 'supabase/scripts/fix/cleanup_old_tables.sql',
  'supabase/fix_auth_issues.sql': 'supabase/scripts/fix/fix_auth_issues.sql',

  // SQL Migration
  'ocr-migration-final.sql': 'supabase/scripts/migration/ocr-migration-final.sql',
  'ocr-migration-part2.sql': 'supabase/scripts/migration/ocr-migration-part2.sql',
  'cleanup-ai-legacy-configs.sql': 'supabase/scripts/migration/cleanup-ai-legacy-configs.sql',
  'sync-ai-config-from-csv.sql': 'supabase/scripts/migration/sync-ai-config-from-csv.sql',
};

// Directories to delete (consolidate)
const CONSOLIDATE_DIRS = {
  'supabase/migrations_backup': 'supabase/backups/migrations_backup_2025',
  'supabase/migrations_core': 'supabase/backups/migrations_core_2025',
};

// Files to keep in root (don't touch)
const KEEP_IN_ROOT = [
  'eslint.config.js',
  'postcss.config.js',
  'api-server.js',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'tailwind.config.ts',
  '.env',
  '.env.example',
  'README.md',
  'LICENSE',
  'CHANGELOG.md',
  'CLEANUP_ANALYSIS.md',
];

// Statistics
const stats = {
  directoriesCreated: 0,
  filesMoved: 0,
  filesSkipped: 0,
  directoriesConsolidated: 0,
  errors: [],
};

/**
 * Ensure directory exists
 */
async function ensureDir(dirPath) {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    stats.directoriesCreated++;
    if (VERBOSE) console.log(`📁 Created directory: ${dirPath}`);
  } catch (error) {
    if (error.code !== 'EEXIST') {
      console.error(`❌ Failed to create directory ${dirPath}:`, error.message);
      stats.errors.push({ operation: 'mkdir', path: dirPath, error: error.message });
    }
  }
}

/**
 * Move file from source to destination
 */
async function moveFile(src, dest) {
  const srcPath = path.resolve(PROJECT_ROOT, src);
  const destPath = path.resolve(PROJECT_ROOT, dest);

  try {
    // Check if source exists
    try {
      await fs.access(srcPath);
    } catch {
      if (VERBOSE) console.log(`⏭️  Skipped (not found): ${src}`);
      stats.filesSkipped++;
      return;
    }

    // Ensure destination directory exists
    const destDir = path.dirname(destPath);
    if (!DRY_RUN) {
      await ensureDir(destDir);
    }

    // Move file
    if (DRY_RUN) {
      console.log(`🔍 Would move: ${src} → ${dest}`);
    } else {
      await fs.rename(srcPath, destPath);
      console.log(`✅ Moved: ${src} → ${dest}`);
    }

    stats.filesMoved++;
  } catch (error) {
    console.error(`❌ Failed to move ${src}:`, error.message);
    stats.errors.push({ operation: 'move', from: src, to: dest, error: error.message });
  }
}

/**
 * Consolidate directory (move entire directory)
 */
async function consolidateDir(src, dest) {
  const srcPath = path.resolve(PROJECT_ROOT, src);
  const destPath = path.resolve(PROJECT_ROOT, dest);

  try {
    // Check if source exists
    try {
      await fs.access(srcPath);
    } catch {
      if (VERBOSE) console.log(`⏭️  Skipped (not found): ${src}`);
      return;
    }

    // Ensure parent destination directory exists
    const destParent = path.dirname(destPath);
    if (!DRY_RUN) {
      await ensureDir(destParent);
    }

    // Move directory
    if (DRY_RUN) {
      console.log(`🔍 Would consolidate: ${src} → ${dest}`);
    } else {
      await fs.rename(srcPath, destPath);
      console.log(`✅ Consolidated: ${src} → ${dest}`);
    }

    stats.directoriesConsolidated++;
  } catch (error) {
    console.error(`❌ Failed to consolidate ${src}:`, error.message);
    stats.errors.push({ operation: 'consolidate', from: src, to: dest, error: error.message });
  }
}

/**
 * Create README files
 */
async function createReadme(dirPath, content) {
  const readmePath = path.resolve(PROJECT_ROOT, dirPath, 'README.md');

  try {
    // Check if README already exists
    try {
      await fs.access(readmePath);
      if (VERBOSE) console.log(`⏭️  README already exists: ${dirPath}/README.md`);
      return;
    } catch {
      // README doesn't exist, create it
    }

    if (DRY_RUN) {
      console.log(`🔍 Would create README: ${dirPath}/README.md`);
    } else {
      await fs.writeFile(readmePath, content);
      console.log(`✅ Created README: ${dirPath}/README.md`);
    }
  } catch (error) {
    console.error(`❌ Failed to create README in ${dirPath}:`, error.message);
    stats.errors.push({ operation: 'readme', path: dirPath, error: error.message });
  }
}

/**
 * Main cleanup function
 */
async function cleanup() {
  console.log('Step 1: Creating directory structure...');
  console.log('');

  // Create all required directories
  const requiredDirs = [
    'scripts/database/setup',
    'scripts/database/check',
    'scripts/database/fix',
    'scripts/archive/legacy-scripts',
    'supabase/scripts/setup',
    'supabase/scripts/check',
    'supabase/scripts/fix',
    'supabase/scripts/migration',
    'supabase/backups',
  ];

  for (const dir of requiredDirs) {
    if (!DRY_RUN) {
      await ensureDir(path.resolve(PROJECT_ROOT, dir));
    } else {
      console.log(`🔍 Would create directory: ${dir}`);
    }
  }

  console.log('');
  console.log('Step 2: Moving files...');
  console.log('');

  // Move all files according to map
  for (const [src, dest] of Object.entries(MOVES)) {
    await moveFile(src, dest);
  }

  console.log('');
  console.log('Step 3: Consolidating backup directories...');
  console.log('');

  // Consolidate directories
  for (const [src, dest] of Object.entries(CONSOLIDATE_DIRS)) {
    await consolidateDir(src, dest);
  }

  console.log('');
  console.log('Step 4: Creating README files...');
  console.log('');

  // Create README files
  const readmeContent = {
    'scripts/README.md': `# Project Scripts

## Directory Structure

- \`database/setup/\` - Database initialization scripts
- \`database/check/\` - Database verification and diagnostic scripts
- \`database/fix/\` - Database repair and migration helper scripts
- \`archive/\` - Deprecated scripts kept for reference

## Usage

\`\`\`bash
# From project root
node scripts/database/check/[script-name].js
\`\`\`

See individual script files for detailed usage instructions.
`,

    'scripts/database/setup/README.md': `# Database Setup Scripts

⚠️ **WARNING:** These scripts should only be run once during initial setup or major migrations.

## Scripts

- \`init-smtp-config.js\` - Initialize SMTP email configuration
- \`init-ai-providers.js\` - Initialize AI provider configurations
- \`setup-ai-providers-admin.js\` - Admin setup for AI providers

## Usage

\`\`\`bash
node scripts/database/setup/[script-name].js
\`\`\`
`,

    'scripts/database/check/README.md': `# Database Check Scripts

✅ **Safe to run:** These scripts only read data and perform diagnostics.

## Scripts

- \`check-ai-ocr-config.js\` - Verify AI and OCR configurations
- \`check-permissions.js\` - Check user permissions
- \`check-ai-data.js\` - Verify AI provider data

## Usage

\`\`\`bash
node scripts/database/check/[script-name].js
\`\`\`
`,

    'scripts/database/fix/README.md': `# Database Fix Scripts

⚠️ **WARNING:** Review these scripts before execution as they modify data.

## Scripts

- \`sync-ai-config.js\` - Synchronize AI configurations
- \`restore-ai-configs.js\` - Restore AI configurations from backup

## Usage

\`\`\`bash
# Review script first
cat scripts/database/fix/[script-name].js

# Then execute
node scripts/database/fix/[script-name].js
\`\`\`
`,

    'supabase/scripts/README.md': `# Supabase SQL Scripts

Non-migration SQL scripts for database management.

## Directory Structure

- \`setup/\` - Initial data population scripts
- \`check/\` - Verification and diagnostic queries
- \`fix/\` - Manual fix scripts
- \`migration/\` - Migration helper scripts

## Usage

\`\`\`bash
# Using psql
psql $DATABASE_URL -f supabase/scripts/check/[script-name].sql

# Using Supabase CLI
npx supabase db execute --file supabase/scripts/check/[script-name].sql
\`\`\`
`,

    'backups/old-cjs-scripts/README.md': `# Legacy CommonJS Scripts (Archived)

These scripts are kept for historical reference and should NOT be used.

## Why Deprecated

- Migrated to ESM modules
- Functionality replaced by newer scripts in scripts/database/
- Some scripts addressed issues that have been permanently fixed

## Archive Date

2025-10-30

## Replacement Scripts

See \`scripts/database/\` for current versions.
`,
  };

  for (const [filePath, content] of Object.entries(readmeContent)) {
    await createReadme(path.dirname(filePath), content);
  }

  console.log('');
  console.log('✅ Cleanup completed!');
  console.log('');
  console.log('📊 Statistics:');
  console.log(`   Directories created: ${stats.directoriesCreated}`);
  console.log(`   Files moved: ${stats.filesMoved}`);
  console.log(`   Files skipped: ${stats.filesSkipped}`);
  console.log(`   Directories consolidated: ${stats.directoriesConsolidated}`);
  console.log(`   Errors: ${stats.errors.length}`);

  if (stats.errors.length > 0) {
    console.log('');
    console.log('❌ Errors encountered:');
    stats.errors.forEach((error, i) => {
      console.log(`   ${i + 1}. ${error.operation}: ${error.path || error.from} - ${error.error}`);
    });
  }

  if (DRY_RUN) {
    console.log('');
    console.log('🔍 DRY RUN MODE - No changes were made');
    console.log('   Run without --dry-run flag to execute changes:');
    console.log('   node scripts/cleanup-project-structure.js');
  } else {
    console.log('');
    console.log('🎉 Project structure cleaned up successfully!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Review the changes');
    console.log('2. Test critical scripts: node scripts/database/check/check-ai-ocr-config.js');
    console.log('3. Commit changes: git add . && git commit -m "chore: reorganize project structure"');
    console.log('4. Update any references in documentation');
  }
}

// Run cleanup
cleanup().catch(error => {
  console.error('💥 Fatal error:', error);
  process.exit(1);
});
