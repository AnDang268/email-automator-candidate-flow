import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import csvParser from 'csv-parser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Check if using local or cloud
const USE_LOCAL = process.env.USE_LOCAL === 'true';

// Initialize Supabase client
const supabaseUrl = USE_LOCAL
  ? 'http://127.0.0.1:54321'
  : (process.env.VITE_SUPABASE_URL || 'https://hstqnnqlggvuxtqnubwz.supabase.co');

const supabaseKey = USE_LOCAL
  ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
  : (process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzdHFubnFsZ2d2dXh0cW51Ynd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjU5NDgwMzEsImV4cCI6MjA0MTUyNDAzMX0.gKs2lkCTjHvptWscEXbVm4qBMGlM2xQsBfWPxkLK2Bo');

const supabase = createClient(supabaseUrl, supabaseKey);

console.log(`🔧 Using ${USE_LOCAL ? 'LOCAL' : 'CLOUD'} Supabase: ${supabaseUrl}`);

// Helper to read CSV
function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (error) => reject(error));
  });
}

// Import Internet/Telecom contracts
async function importInternetContracts() {
  console.log('\n📡 Importing Internet & Telecom contracts...');

  const filePath = path.join(__dirname, '..', 'excel_sheet_1_Internet__vien_thong.csv');
  const rows = await readCSV(filePath);
  console.log(`📄 Read ${rows.length} rows from CSV`);

  const contracts = [];

  for (const row of rows) {
    // Skip empty rows
    if (!row['IP'] && !row['Nhà mạng']) continue;

    const location = row[''] || 'Unknown'; // First column (location)
    const provider = row['Nhà mạng'] || '';
    const packageName = row['Gói cước'] || '';
    const notes = row['Ghi chú'] || '';

    if (provider) {
      contracts.push({
        contract_type: 'internet_telecom',
        provider_name: provider,
        service_name: `${location} - ${packageName}`,
        contract_number: row['IP'] || null,
        start_date: new Date('2024-01-01').toISOString().split('T')[0],
        status: 'active',
        payment_terms: packageName,
        notes: notes,
        admin_username: row['Username Admin'] || null,
        admin_password: row['Pass Admin'] || null,
        wifi_name: row['Wifi'] || null,
        wifi_password: row['Pass Wifi'] || null,
        metadata: {
          location: location,
          ip: row['IP'] || null
        }
      });
    }
  }

  console.log(`📝 Prepared ${contracts.length} contracts for import`);

  if (contracts.length > 0) {
    console.log('🔄 Inserting contracts into database...');
    const { data, error } = await supabase
      .from('contracts')
      .insert(contracts)
      .select();

    if (error) {
      console.error('❌ Error importing contracts:', error);
      throw error;
    } else {
      console.log(`✅ Imported ${data.length} Internet/Telecom contracts`);
    }
  } else {
    console.log('⚠️ No contracts to import');
  }
}

// Import Workspace accounts as user resources
async function importWorkspaceAccounts() {
  console.log('\n👥 Importing Google Workspace accounts...');

  const filePath = path.join(__dirname, '..', 'excel_sheet_7_Workspace.csv');
  const rows = await readCSV(filePath);

  const resources = [];

  for (const row of rows) {
    const email = row['Email address'];
    const currentUser = row['Current User'];
    const department = row['Department'];

    // Skip header rows and empty rows
    if (!email || email === 'Email address' || email.includes('GOOGLE WORKSPACE')) continue;

    resources.push({
      resource_type: 'google_workspace',
      resource_name: email,
      assigned_to: currentUser || null,
      department: department || null,
      status: 'active',
      access_url: 'https://workspace.google.com',
      username: email,
      password: row['Password'] || null,
      notes: row['Notes'] || null,
      metadata: {
        drive_storage: row['Drive Storage'] || null
      }
    });
  }

  if (resources.length > 0) {
    const { data, error } = await supabase
      .from('user_resources')
      .insert(resources)
      .select();

    if (error) {
      console.error('❌ Error importing workspace accounts:', error);
    } else {
      console.log(`✅ Imported ${data.length} Google Workspace accounts`);
    }
  }
}

// Import Laptops/PCs as basic assets
async function importLaptops() {
  console.log('\n💻 Importing Laptops & PCs...');

  const filePath = path.join(__dirname, '..', 'excel_sheet_9_Laptops__PC.csv');
  const rows = await readCSV(filePath);

  const assets = [];

  for (const row of rows) {
    const itemName = row['Item name'];
    const currentUser = row['Current user'];
    const department = row['Department'];

    // Skip header rows and empty rows
    if (!itemName || itemName === 'Item name' || itemName.includes('COMPUTERS')) continue;

    assets.push({
      asset_type: itemName.toLowerCase().includes('máy bộ') ? 'desktop' : 'laptop',
      asset_name: itemName,
      assigned_to: currentUser || null,
      department: department || null,
      status: row['Status']?.toLowerCase().includes('tốt') ? 'active' : 'maintenance',
      serial_number: null,
      purchase_date: null,
      notes: row['Notes'] || null,
      metadata: {
        specifications: row['Specifications'] || null,
        no: row['No'] || null
      }
    });
  }

  if (assets.length > 0) {
    const { data, error } = await supabase
      .from('basic_assets')
      .insert(assets)
      .select();

    if (error) {
      console.error('❌ Error importing laptops:', error);
    } else {
      console.log(`✅ Imported ${data.length} Laptops & PCs`);
    }
  }
}

// Test database connection
async function testConnection() {
  console.log('🔍 Testing database connection...');
  try {
    const { data, error } = await supabase
      .from('contracts')
      .select('count')
      .limit(1);

    if (error) {
      console.error('❌ Connection test failed:', error);
      return false;
    }

    console.log('✅ Database connection successful!');
    return true;
  } catch (err) {
    console.error('❌ Connection error:', err.message);
    return false;
  }
}

// Main import function
async function main() {
  try {
    console.log('🚀 Starting real data import...\n');

    // Test connection first
    const connected = await testConnection();
    if (!connected) {
      console.log('\n⚠️ Cannot connect to database. Please check:');
      console.log('1. Internet connection');
      console.log('2. Supabase URL and API key');
      console.log('3. Firewall/proxy settings');
      process.exit(1);
    }

    await importInternetContracts();
    await importWorkspaceAccounts();
    await importLaptops();

    console.log('\n✨ Import completed successfully!');
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  }
}

main();