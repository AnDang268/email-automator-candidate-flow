import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || '');

async function verify() {
  const { data, error } = await supabase
    .from('budget_items')
    .select('name, planned_amount, actual_spent')
    .neq('actual_spent', 0);
  
  if (error) {
    console.error('Error:', error);
    return;
  }
  
  console.log('Budget Items with actual spending:');
  console.table(data);
  
  const { count: mappedAssets } = await supabase
    .from('assets')
    .select('id', { count: 'exact', head: true })
    .not('budget_item_id', 'is', null);
  
  console.log('Total Assets mapped:', mappedAssets);
}

verify();
