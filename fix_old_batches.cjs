require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);

async function formatBatchId(sequenceNumber) {
   const paddedNum = sequenceNumber.toString().padStart(5, '0');
   return `BBBG-${paddedNum}`;
}

async function getNextBatchIdCounter() {
  const { data, error } = await supabase
    .from('user_resources')
    .select('batch_id')
    .not('batch_id', 'is', null)
    .ilike('batch_id', 'BBBG-%');

  if (error) {
    console.warn("Could not fetch existing batch ids", error);
    return 1;
  }

  let maxNum = 0;
  for (const row of data) {
    const parts = row.batch_id.split('-');
    if (parts.length === 2) {
      const num = parseInt(parts[1], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }

  return maxNum + 1;
}

async function fixOldData() {
  const { data: resources, error } = await supabase
    .from('user_resources')
    .select('*')
    .order('allocated_date', { ascending: true });

  if (error) {
    console.error('Error fetching resources:', error);
    return;
  }

  const toBeFixed = resources.filter(r => !r.batch_id || !r.batch_id.startsWith('BBBG-'));
  console.log('Found ' + toBeFixed.length + ' resources to update.');

  if (toBeFixed.length === 0) return;

  // Group by (employee_id || user_id) + allocated_date
  const groups = {};
  for (const r of toBeFixed) {
    const ownerId = r.employee_id || r.user_id || 'unassigned';
    const dateStr = r.allocated_date ? r.allocated_date.split('T')[0] : 'nodate';
    const key = ownerId + '_' + dateStr;
    
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  }

  let nextCounter = await getNextBatchIdCounter();
  
  for (const [key, items] of Object.entries(groups)) {
    let batchId = await formatBatchId(nextCounter);
    nextCounter++;

    for (const item of items) {
      console.log('Updating resource ' + item.resource_name + ' -> Batch: ' + batchId);
      const updatePayload = {
         batch_id: batchId,
         assigned_at: item.allocated_date || new Date().toISOString()
      };
      
      const { error: updErr } = await supabase.from('user_resources').update(updatePayload).eq('id', item.id);
      if (updErr) {
         console.error('Failed to update item ' + item.id, updErr);
      }
    }
  }

  console.log('Update complete.');
}

fixOldData().catch(console.error);
