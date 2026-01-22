
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as fs from 'fs';

// Try loading various env files
if (fs.existsSync('.env')) dotenv.config({ path: '.env' });
if (fs.existsSync('.env.local')) dotenv.config({ path: '.env.local', override: true });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials (checked .env and .env.local)');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function inspectRelationships() {
    console.log('Inspecting inventory_tickets...');

    // 1. Try to get one row to see columns
    const { data: rows, error: rowError } = await supabase
        .from('inventory_tickets')
        .select('*')
        .limit(1);

    if (rowError) {
        console.error('Error fetching rows:', rowError);
    } else if (rows && rows.length > 0) {
        console.log('Columns found:', Object.keys(rows[0]));
    } else {
        console.log('Table seems empty or no rows returned.');
    }

    // 2. Try to EXEC SQL to find strict constraints (if admin)
    const { data: constraints, error: rpcError } = await supabase.rpc('exec_sql', {
        sql_query: `
      SELECT
        tc.constraint_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = 'inventory_tickets';
    `
    });

    if (rpcError) {
        console.log('RPC exec_sql failed (likely permissions).');
    } else {
        console.log('Foreign Keys defined in DB:', constraints);
    }
}

inspectRelationships();
