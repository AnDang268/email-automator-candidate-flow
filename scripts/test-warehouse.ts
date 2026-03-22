import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testWarehouse() {
  try {
     const res = await fetch(`${SUPABASE_URL}/functions/v1/misa-sync`, {
         method: 'POST',
         headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}`
         },
         body: JSON.stringify({ entity: 'warehouses' })
     });
     
     const txt = await res.text();
     console.log('Status:', res.status);
     console.log('Response:', txt);
  } catch (err) {
      console.log('Error', err);
  }
}

testWarehouse();
