
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as fs from 'fs';

if (fs.existsSync('.env')) dotenv.config({ path: '.env' });
if (fs.existsSync('.env.local')) dotenv.config({ path: '.env.local', override: true });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseServiceKey!);

async function inspect() {
    console.log("--- Inventory Tickets (warehouse column) ---");
    const { data: tickets } = await supabase.from('inventory_tickets').select('warehouse').limit(5);
    console.log(tickets);

    console.log("\n--- Inventory Warehouses (columns) ---");
    // Try to infer columns by fetching one row
    const { data: warehouses } = await supabase.from('inventory_warehouses').select('*').limit(1);
    if (warehouses && warehouses.length > 0) {
        console.log("Columns:", Object.keys(warehouses[0]));
        console.log("Sample Row:", warehouses[0]);
    } else {
        console.log("No warehouses found or error.");
    }
}

inspect();
