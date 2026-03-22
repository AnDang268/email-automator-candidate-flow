import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testEdgeFunction() {
  console.log('--- Invoking misa-sync for customers ---');
  const { data, error } = await supabase.functions.invoke('misa-sync', {
    body: { entity: 'customers' }
  });

  if (error) {
    console.error('Edge Function Error:', error);
    try {
        const errText = await error.context?.json();
        console.error('Error JSON:', JSON.stringify(errText, null, 2));
    } catch (e) {}
  } else {
    console.log('Success:', data);
  }
}

testEdgeFunction();
