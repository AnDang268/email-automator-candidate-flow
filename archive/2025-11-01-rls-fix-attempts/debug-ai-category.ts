/**
 * Debug: Check exact category values of AI configs
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function debugCategory() {
  console.log('🔍 Debugging AI Config Categories...\n');

  // Get AI configs with SERVICE ROLE
  const { data, error } = await supabase
    .from('app_config')
    .select('key, category, is_active, is_public')
    .like('key', 'ai.providers.%')
    .limit(10);

  if (error) {
    console.log('❌ Error:', error.message);
    return;
  }

  console.log(`Found ${data?.length || 0} AI configs:\n`);

  data?.forEach(row => {
    console.log(`Key: ${row.key}`);
    console.log(`  category: "${row.category}" (type: ${typeof row.category})`);
    console.log(`  is_active: ${row.is_active} (type: ${typeof row.is_active})`);
    console.log(`  is_public: ${row.is_public}`);
    console.log('');
  });

  // Get unique categories
  const { data: allCategories } = await supabase
    .from('app_config')
    .select('category')
    .eq('is_active', true);

  const uniqueCategories = new Set(allCategories?.map(r => r.category));
  console.log('All unique categories in database:');
  Array.from(uniqueCategories).sort().forEach(cat => {
    console.log(`  - "${cat}"`);
  });

  // Check if category has any special characters/whitespace
  console.log('\n🔍 Checking for category anomalies...');
  data?.forEach(row => {
    const cat = row.category;
    if (cat && cat !== cat.trim()) {
      console.log(`⚠️  Category has whitespace: "${cat}"`);
    }
    if (cat && /[^a-z_]/.test(cat)) {
      console.log(`⚠️  Category has special chars: "${cat}"`);
    }
  });

  // Test exact match
  console.log('\n🧪 Testing exact category match...');
  const { count: exactCount } = await supabase
    .from('app_config')
    .select('*', { count: 'exact', head: true })
    .eq('category', 'ai')
    .eq('is_active', true);

  console.log(`Configs with category='ai' AND is_active=true: ${exactCount}`);

  // Test with OR condition
  const { count: orCount } = await supabase
    .from('app_config')
    .select('*', { count: 'exact', head: true })
    .or('category.eq.ai,category.eq.ocr')
    .eq('is_active', true);

  console.log(`Configs with category IN ('ai', 'ocr') AND is_active=true: ${orCount}`);
}

debugCategory().catch(console.error);
