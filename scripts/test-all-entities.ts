import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

async function testAll() {
  const entities = ['customers', 'products', 'product-groups', 'customer-groups', 'units', 'warehouses'];
  
  for (const entity of entities) {
     console.log(`--- Testing ${entity} ---`);
     try {
         const res = await fetch(`${SUPABASE_URL}/functions/v1/misa-sync`, {
             method: 'POST',
             headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}`
             },
             body: JSON.stringify({ entity })
         });
         const txt = await res.text();
         console.log(`[${entity}] Status: ${res.status}`);
         console.log(`[${entity}] Response: ${txt}`);
     } catch (err) {
         console.log(`[${entity}] Error:`, err);
     }
  }
}

testAll();
