#!/usr/bin/env node

/**
 * Script to run asset management migration
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase configuration in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runAssetMigration() {
  try {
    console.log('🚀 Starting Asset Management System migration...');
    
    // Read the migration file
    const migrationPath = join(__dirname, '..', 'supabase', 'migrations', '20250202010000_create_asset_management_system.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf8');
    
    console.log('📄 Migration file loaded, executing SQL...');
    
    // Split migration into smaller chunks to avoid timeout
    const sqlStatements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 Found ${sqlStatements.length} SQL statements to execute`);
    
    // Execute statements one by one
    for (let i = 0; i < sqlStatements.length; i++) {
      const statement = sqlStatements[i];
      
      if (statement.trim()) {
        try {
          console.log(`⏳ Executing statement ${i + 1}/${sqlStatements.length}...`);
          
          const { error } = await supabase.rpc('exec_sql', { 
            sql_statement: statement + ';' 
          });
          
          if (error) {
            // Some errors are expected (like "already exists")
            if (error.message.includes('already exists') || error.message.includes('already defined')) {
              console.log(`⚠️  Statement ${i + 1}: ${error.message} (continuing...)`);
            } else {
              console.error(`❌ Error in statement ${i + 1}:`, error.message);
              throw error;
            }
          } else {
            console.log(`✅ Statement ${i + 1} executed successfully`);
          }
        } catch (err) {
          console.error(`❌ Failed to execute statement ${i + 1}:`, err);
          // Continue with next statement for non-critical errors
        }
      }
    }
    
    console.log('🎉 Asset Management System migration completed!');
    
    // Verify tables were created
    console.log('🔍 Verifying table creation...');
    
    const tables = ['assets', 'maintenance_records', 'warranty_claims', 'asset_import_batches'];
    
    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ Table ${table}: ${error.message}`);
        } else {
          console.log(`✅ Table ${table}: Created successfully`);
        }
      } catch (err) {
        console.log(`❌ Table ${table}: Verification failed`);
      }
    }
    
    console.log('✅ Migration verification completed!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Alternative approach using direct SQL execution
async function runMigrationDirect() {
  try {
    console.log('🚀 Running direct SQL migration...');
    
    // Create the main tables first
    const createAssetsTable = `
      CREATE TABLE IF NOT EXISTS public.assets (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        asset_code VARCHAR(50) UNIQUE NOT NULL,
        asset_name TEXT NOT NULL,
        category TEXT,
        subcategory TEXT,
        department TEXT NOT NULL,
        location TEXT,
        assigned_to UUID,
        purchase_date DATE,
        purchase_price DECIMAL(15,2),
        supplier TEXT,
        manufacturer TEXT,
        model TEXT,
        serial_number TEXT,
        warranty_start_date DATE,
        warranty_end_date DATE,
        warranty_provider TEXT,
        status TEXT DEFAULT 'ACTIVE',
        condition TEXT DEFAULT 'GOOD',
        notes TEXT,
        imported_from TEXT,
        total_maintenance_cost DECIMAL(15,2) DEFAULT 0,
        total_repairs INTEGER DEFAULT 0,
        total_warranty_claims INTEGER DEFAULT 0,
        successful_warranty_claims INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );
    `;
    
    const createImportBatchesTable = `
      CREATE TABLE IF NOT EXISTS public.asset_import_batches (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        source_type TEXT NOT NULL,
        source_name TEXT,
        source_url TEXT,
        column_mapping JSONB DEFAULT '{}',
        total_rows INTEGER DEFAULT 0,
        successful_imports INTEGER DEFAULT 0,
        failed_imports INTEGER DEFAULT 0,
        duplicate_skipped INTEGER DEFAULT 0,
        status TEXT DEFAULT 'PROCESSING',
        error_message TEXT,
        import_started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        import_completed_at TIMESTAMP WITH TIME ZONE,
        imported_by UUID,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );
    `;

    console.log('📝 Creating assets table...');
    const { error: assetsError } = await supabase.rpc('exec_sql', { 
      sql_statement: createAssetsTable 
    });
    
    if (assetsError && !assetsError.message.includes('already exists')) {
      console.error('❌ Failed to create assets table:', assetsError);
    } else {
      console.log('✅ Assets table ready');
    }

    console.log('📝 Creating import batches table...');
    const { error: batchesError } = await supabase.rpc('exec_sql', { 
      sql_statement: createImportBatchesTable 
    });
    
    if (batchesError && !batchesError.message.includes('already exists')) {
      console.error('❌ Failed to create import batches table:', batchesError);
    } else {
      console.log('✅ Import batches table ready');
    }

    console.log('🎉 Basic asset management tables created!');
    
  } catch (error) {
    console.error('❌ Direct migration failed:', error);
  }
}

// Try both approaches
if (process.argv.includes('--direct')) {
  runMigrationDirect();
} else {
  runAssetMigration();
}