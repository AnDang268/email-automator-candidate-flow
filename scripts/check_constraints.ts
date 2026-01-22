
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as fs from 'fs';

if (fs.existsSync('.env')) dotenv.config({ path: '.env' });
if (fs.existsSync('.env.local')) dotenv.config({ path: '.env.local', override: true });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl!, supabaseServiceKey!);

async function checkConstraints() {
    console.log('Checking constraints for inventory_ticket_items.scanned_by...');

    const { data: constraints, error: rpcError } = await supabase.rpc('exec_sql', {
        sql_query: `
      SELECT
        tc.constraint_name, 
        tc.table_name,
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY' 
      AND tc.table_name = 'inventory_ticket_items'
      AND kcu.column_name = 'scanned_by';
    `
    });

    if (rpcError) {
        console.log('RPC exec_sql failed:', rpcError);
    } else {
        console.log('Constraints found:');
        console.table(constraints);
    }
}

checkConstraints();
