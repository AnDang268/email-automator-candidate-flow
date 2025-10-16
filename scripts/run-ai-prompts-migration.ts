import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

console.log('🚀 Starting AI Prompts Migration...\n');
console.log('📍 Supabase URL:', supabaseUrl);

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
  try {
    // Read SQL file
    const sqlPath = path.join(__dirname, '..', 'database', 'migrations', 'create-ai-prompts-config.sql');
    console.log('📄 Reading SQL file:', sqlPath);
    
    const sqlContent = fs.readFileSync(sqlPath, 'utf-8');
    console.log('✅ SQL file loaded successfully\n');
    
    // Execute SQL (Supabase RPC or direct query)
    console.log('⚙️  Executing SQL migration...\n');
    
    // Split SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    console.log(`📝 Found ${statements.length} SQL statements to execute\n`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';
      
      // Skip comments
      if (statement.startsWith('--') || statement.startsWith('/*')) {
        continue;
      }
      
      try {
        console.log(`[${i + 1}/${statements.length}] Executing...`);
        
        // Use RPC call to execute SQL
        const { data, error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          console.error(`❌ Error in statement ${i + 1}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`);
          successCount++;
        }
      } catch (err: any) {
        console.error(`❌ Exception in statement ${i + 1}:`, err.message);
        errorCount++;
      }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log(`✅ Migration completed: ${successCount} successful, ${errorCount} errors`);
    console.log('='.repeat(60) + '\n');
    
    // Verify table exists
    console.log('🔍 Verifying table creation...');
    const { data: tableData, error: tableError } = await supabase
      .from('ai_extraction_prompts')
      .select('count', { count: 'exact', head: true });
    
    if (tableError) {
      console.error('❌ Table verification failed:', tableError.message);
      console.log('\n⚠️  Migration might have failed. Please check Supabase dashboard.');
    } else {
      console.log('✅ Table exists!\n');
      
      // Check row count
      const { data: rows, error: countError, count } = await supabase
        .from('ai_extraction_prompts')
        .select('*', { count: 'exact' });
      
      if (countError) {
        console.error('❌ Error counting rows:', countError.message);
      } else {
        console.log(`📊 Total rows in ai_extraction_prompts: ${count}`);
        
        if (count === 8) {
          console.log('✅ All 8 default prompts inserted successfully! 🎉\n');
          
          // Show prompts
          console.log('📋 Prompts inserted:');
          rows?.forEach((row: any, idx: number) => {
            console.log(`  ${idx + 1}. ${row.display_name} (${row.field_name}) - Priority: ${row.priority}`);
          });
        } else if (count === 0) {
          console.log('⚠️  Table exists but no rows inserted. Check RLS policies or insert statements.');
        } else {
          console.log(`⚠️  Expected 8 rows, but got ${count}. Some prompts might be missing.`);
        }
      }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('🎉 MIGRATION COMPLETE!');
    console.log('='.repeat(60) + '\n');
    
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run migration
runMigration();
