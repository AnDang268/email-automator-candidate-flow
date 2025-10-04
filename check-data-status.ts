/**
 * Check Data Import Status
 * Verify what data exists in database
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://xiqimfxezzzovltxybcx.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhpcWltZnh6enp6b3ZsdHh5YmN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzczNTcxMzEsImV4cCI6MjA1MjkzMzEzMX0.cXk2lKWpBgLamQLfFWs5N4Qs9EjyWJBzCZo-lneFcog';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDataStatus() {
  console.log('🔍 Checking Database Import Status...\n');
  console.log('='.repeat(60));

  // Check contracts
  console.log('\n📋 CONTRACTS TABLE:');
  const { count: contractsCount, error: e1 } = await supabase
    .from('contracts')
    .select('*', { count: 'exact', head: true });

  if (e1) {
    console.log(`  ❌ Error: ${e1.message}`);
  } else {
    console.log(`  📊 Total records: ${contractsCount || 0}`);

    if (contractsCount && contractsCount > 0) {
      // Get breakdown by type
      const { data: byType } = await supabase
        .from('contracts')
        .select('contract_type')
        .order('contract_type');

      if (byType) {
        const grouped = byType.reduce((acc: any, row: any) => {
          acc[row.contract_type] = (acc[row.contract_type] || 0) + 1;
          return acc;
        }, {});

        console.log('  📂 Breakdown by type:');
        Object.entries(grouped).forEach(([type, count]) => {
          console.log(`     - ${type}: ${count} records`);
        });
      }

      // Show sample
      const { data: sample } = await supabase
        .from('contracts')
        .select('contract_number, contract_title, contract_type, counterparty_name')
        .limit(3);

      if (sample && sample.length > 0) {
        console.log('  📄 Sample records:');
        sample.forEach((s: any) => {
          console.log(`     - ${s.contract_number}: ${s.contract_title || 'N/A'}`);
        });
      }
    }
  }

  // Check basic_assets
  console.log('\n🏢 BASIC_ASSETS TABLE:');
  const { count: assetsCount, error: e2 } = await supabase
    .from('basic_assets')
    .select('*', { count: 'exact', head: true });

  if (e2) {
    console.log(`  ❌ Error: ${e2.message}`);
  } else {
    console.log(`  📊 Total records: ${assetsCount || 0}`);

    if (assetsCount && assetsCount > 0) {
      // Get breakdown by category
      const { data: byCategory } = await supabase
        .from('basic_assets')
        .select('category')
        .order('category');

      if (byCategory) {
        const grouped = byCategory.reduce((acc: any, row: any) => {
          acc[row.category] = (acc[row.category] || 0) + 1;
          return acc;
        }, {});

        console.log('  📂 Breakdown by category:');
        Object.entries(grouped).forEach(([cat, count]) => {
          console.log(`     - ${cat}: ${count} records`);
        });
      }

      // Show sample
      const { data: sample } = await supabase
        .from('basic_assets')
        .select('asset_code, asset_name, category, status')
        .limit(3);

      if (sample && sample.length > 0) {
        console.log('  📄 Sample records:');
        sample.forEach((s: any) => {
          console.log(`     - ${s.asset_code}: ${s.asset_name || 'N/A'}`);
        });
      }
    }
  }

  // Check user_resources
  console.log('\n👥 USER_RESOURCES TABLE:');
  const { count: resourcesCount, error: e3 } = await supabase
    .from('user_resources')
    .select('*', { count: 'exact', head: true });

  if (e3) {
    console.log(`  ❌ Error: ${e3.message}`);
  } else {
    console.log(`  📊 Total records: ${resourcesCount || 0}`);

    if (resourcesCount && resourcesCount > 0) {
      // Get breakdown by type
      const { data: byType } = await supabase
        .from('user_resources')
        .select('resource_type')
        .order('resource_type');

      if (byType) {
        const grouped = byType.reduce((acc: any, row: any) => {
          acc[row.resource_type] = (acc[row.resource_type] || 0) + 1;
          return acc;
        }, {});

        console.log('  📂 Breakdown by type:');
        Object.entries(grouped).forEach(([type, count]) => {
          console.log(`     - ${type}: ${count} records`);
        });
      }

      // Show sample
      const { data: sample } = await supabase
        .from('user_resources')
        .select('resource_id, resource_name, resource_type, employee_name')
        .limit(3);

      if (sample && sample.length > 0) {
        console.log('  📄 Sample records:');
        sample.forEach((s: any) => {
          console.log(`     - ${s.resource_id}: ${s.resource_name || 'N/A'}`);
        });
      }
    }
  }

  // Check network_devices
  console.log('\n🌐 NETWORK_DEVICES TABLE:');
  const { count: devicesCount, error: e4 } = await supabase
    .from('network_devices')
    .select('*', { count: 'exact', head: true });

  if (e4) {
    console.log(`  ❌ Error: ${e4.message}`);
  } else {
    console.log(`  📊 Total records: ${devicesCount || 0}`);
  }

  // Check import configs
  console.log('\n⚙️ APP_CONFIG (Import Mappings):');
  const { data: configs, error: e5 } = await supabase
    .from('app_config')
    .select('key, description, is_active')
    .eq('category', 'import_mapping')
    .order('key');

  if (e5) {
    console.log(`  ❌ Error: ${e5.message}`);
  } else {
    console.log(`  📊 Import configs: ${configs?.length || 0}`);
    if (configs && configs.length > 0) {
      console.log('  📋 Configured sheets:');
      configs.forEach((c: any) => {
        const status = c.is_active ? '✅' : '❌';
        console.log(`     ${status} ${c.key}`);
      });
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 SUMMARY:\n');

  const totalRecords = (contractsCount || 0) + (assetsCount || 0) + (resourcesCount || 0) + (devicesCount || 0);
  const totalConfigs = configs?.length || 0;

  console.log(`  Total Data Records: ${totalRecords}`);
  console.log(`    - Contracts: ${contractsCount || 0}`);
  console.log(`    - Assets: ${assetsCount || 0}`);
  console.log(`    - User Resources: ${resourcesCount || 0}`);
  console.log(`    - Network Devices: ${devicesCount || 0}`);
  console.log(`\n  Import Configs: ${totalConfigs}/15 sheets`);

  console.log('\n' + '='.repeat(60));

  // Recommendations
  console.log('\n💡 RECOMMENDATIONS:\n');

  if (totalRecords === 0) {
    console.log('  🚨 NO DATA IMPORTED YET');
    console.log('  📝 Action needed:');
    console.log('     1. Navigate to /import-config-setup');
    console.log('     2. Click "Initialize Configurations" (add 15 configs)');
    console.log('     3. Upload Excel file: KTT-IT-Works Management.xlsx');
    console.log('     4. Click "Import" and monitor progress');
  } else if (totalRecords < 100) {
    console.log('  ⚠️ PARTIAL DATA IMPORTED');
    console.log(`  📝 Expected ~160 records, found ${totalRecords}`);
    console.log('  📝 Action needed:');
    console.log('     1. Check which sheets failed to import');
    console.log('     2. Review error logs');
    console.log('     3. Fix configs if needed');
    console.log('     4. Re-import failed sheets');
  } else {
    console.log('  ✅ DATA LOOKS GOOD');
    console.log(`  📝 ${totalRecords} records imported`);
    console.log('  📝 Next steps:');
    console.log('     1. Validate data quality');
    console.log('     2. Check for missing fields');
    console.log('     3. Test relationships');
    console.log('     4. Proceed to Phase 2');
  }

  if (totalConfigs === 0) {
    console.log('\n  🚨 NO IMPORT CONFIGS FOUND');
    console.log('  📝 Must initialize configs first!');
  } else if (totalConfigs < 15) {
    console.log(`\n  ⚠️ Only ${totalConfigs}/15 configs found`);
    console.log('  📝 Some sheets may not be configured');
  }

  console.log('\n' + '='.repeat(60));
}

checkDataStatus().catch(console.error);
