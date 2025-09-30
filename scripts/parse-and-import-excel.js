#!/usr/bin/env node
/**
 * Parse Excel file and import data directly to Supabase
 */

import XLSX from 'xlsx';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Supabase config
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://hstqnnqlggvuxtqnubwz.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzdHFubnFsZ2d2dXh0cW51Ynd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjU5NDgwMzEsImV4cCI6MjA0MTUyNDAzMX0.gKs2lkCTjHvptWscEXbVm4qBMGlM2xQsBfWPxkLK2Bo';
const supabase = createClient(supabaseUrl, supabaseKey);

const excelFile = path.join(__dirname, '..', 'KTT-IT-Works Management.xlsx');

console.log('📖 Reading Excel file:', excelFile);

// Read Excel file
const workbook = XLSX.readFile(excelFile);
console.log('✅ Excel loaded. Sheets:', workbook.SheetNames);

// Parse Sheet 1: Internet & Telecom
async function importInternetTelecom() {
  console.log('\n📡 Importing Internet & Telecom (Sheet 1)...');

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const contracts = [];

  // Skip header row, process data rows
  for (let i = 1; i < data.length; i++) {
    const row = data[i];

    // Skip empty rows
    const provider = row[6]; // Column G: Nhà mạng
    if (!provider || provider === 'Nhà mạng') continue;

    const contract = {
      contract_type: 'internet_telecom',
      provider_name: provider,
      service_name: `${row[0] || 'Internet'} - ${provider}`,
      contract_number: row[1] || null, // IP
      start_date: new Date().toISOString().split('T')[0],
      status: 'active',
      payment_terms: row[7] || null, // Gói cước
      notes: row[8] || null, // Ghi chú
      admin_username: row[2] || null,
      admin_password: row[3] || null,
      wifi_name: row[4] || null,
      wifi_password: row[5] || null,
      metadata: {
        location: row[0] || null,
        ip: row[1] || null
      }
    };

    contracts.push(contract);
  }

  console.log(`📝 Prepared ${contracts.length} contracts`);

  if (contracts.length > 0) {
    const { data: inserted, error } = await supabase
      .from('contracts')
      .insert(contracts)
      .select();

    if (error) {
      console.error('❌ Error:', error.message);
      return 0;
    }

    console.log(`✅ Imported ${inserted.length} contracts`);
    return inserted.length;
  }

  return 0;
}

// Parse Sheet 7: Google Workspace
async function importWorkspace() {
  console.log('\n👥 Importing Google Workspace (Sheet 7)...');

  const sheet = workbook.Sheets[workbook.SheetNames[6]]; // Sheet index 6 = Sheet 7
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const resources = [];

  // Skip header rows, process data rows
  for (let i = 3; i < data.length; i++) {
    const row = data[i];

    const email = row[3]; // Column D: Email address
    if (!email || email.includes('GOOGLE WORKSPACE')) continue;

    const resource = {
      resource_type: 'google_workspace',
      resource_name: email,
      assigned_to: row[2] || null, // Current User
      department: row[1] || null, // Department
      status: 'active',
      access_url: 'https://workspace.google.com',
      username: email,
      password: row[4] || null, // Password
      notes: row[6] || null, // Notes
      metadata: {
        drive_storage: row[5] || null // Drive Storage
      }
    };

    resources.push(resource);
  }

  console.log(`📝 Prepared ${resources.length} workspace accounts`);

  if (resources.length > 0) {
    const { data: inserted, error } = await supabase
      .from('user_resources')
      .insert(resources)
      .select();

    if (error) {
      console.error('❌ Error:', error.message);
      return 0;
    }

    console.log(`✅ Imported ${inserted.length} workspace accounts`);
    return inserted.length;
  }

  return 0;
}

// Parse Sheet 9: Laptops & PCs
async function importLaptops() {
  console.log('\n💻 Importing Laptops & PCs (Sheet 9)...');

  const sheet = workbook.Sheets[workbook.SheetNames[8]]; // Sheet index 8 = Sheet 9
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const assets = [];

  // Skip header rows, process data rows
  for (let i = 3; i < data.length; i++) {
    const row = data[i];

    const itemName = row[3]; // Column D: Item name
    if (!itemName || itemName === 'Item name' || itemName.includes('COMPUTERS')) continue;

    const asset = {
      asset_type: itemName.toLowerCase().includes('máy bộ') ? 'desktop' : 'laptop',
      asset_name: itemName,
      assigned_to: row[2] || null, // Current user
      department: row[1] || null, // Department
      status: row[5]?.toLowerCase().includes('tốt') ? 'active' : 'maintenance',
      serial_number: null,
      purchase_date: null,
      notes: row[6] || null, // Notes
      metadata: {
        specifications: row[4] || null, // Specifications
        no: row[0] || null
      }
    };

    assets.push(asset);
  }

  console.log(`📝 Prepared ${assets.length} assets`);

  if (assets.length > 0) {
    const { data: inserted, error } = await supabase
      .from('basic_assets')
      .insert(assets)
      .select();

    if (error) {
      console.error('❌ Error:', error.message);
      return 0;
    }

    console.log(`✅ Imported ${inserted.length} assets`);
    return inserted.length;
  }

  return 0;
}

// Main
async function main() {
  console.log('🚀 Starting Excel import...\n');

  let total = 0;

  try {
    total += await importInternetTelecom();
    total += await importWorkspace();
    total += await importLaptops();

    console.log(`\n✨ Import complete! Total records: ${total}`);
  } catch (error) {
    console.error('❌ Import failed:', error.message);
    process.exit(1);
  }
}

main();