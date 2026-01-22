
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as fs from 'fs';

if (fs.existsSync('.env')) dotenv.config({ path: '.env' });
if (fs.existsSync('.env.local')) dotenv.config({ path: '.env.local', override: true });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl!, supabaseServiceKey!);

async function checkUserPermissions() {
    console.log(`Searching for employee: An Dang`);

    const { data: emps, error } = await supabase
        .from('employees')
        .select('*')
        .ilike('full_name', '%An Dang%');

    if (error) {
        console.error('Error fetching employees:', error.message);
    } else {
        console.log('Employees found:', emps);
    }

    const { data: tickets } = await supabase
        .from('inventory_tickets')
        .select('id, code, checker_id')
        .limit(5);
    console.log('Recent Tickets:', tickets);
}

checkUserPermissions();
