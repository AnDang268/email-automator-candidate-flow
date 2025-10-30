#!/usr/bin/env node

/**
 * 🚀 IMPORT APP CONFIG FROM CSV
 * 
 * Import app_config data from CSV export file
 * Usage: node import-app-config-csv.js [csv-file-path]
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { readFileSync } from 'fs';
import { parse } from 'csv-parse/sync';

// Load environment variables
config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

function parseCSVValue(value, dataType) {
  if (!value || value === '') return null;
  
  try {
    switch (dataType) {
      case 'boolean':
        return value.toLowerCase() === 'true';
      case 'number':
        return parseFloat(value);
      case 'json':
        return JSON.parse(value);
      default:
        return value;
    }
  } catch (err) {
    console.warn(`Failed to parse ${dataType} value: ${value}`);
    return value; // Return as string if parsing fails
  }
}

async function importAppConfigFromCSV(csvFilePath) {
  console.log('🚀 IMPORTING APP CONFIG FROM CSV...');
  console.log('=====================================');
  console.log('CSV File:', csvFilePath);
  
  try {
    // Read CSV file
    const csvContent = readFileSync(csvFilePath, 'utf-8');
    console.log('✅ CSV file read successfully');
    
    // Parse CSV
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });
    
    console.log(`📋 Found ${records.length} records in CSV`);
    
    // Process each record
    let imported = 0;
    let skipped = 0;
    let errors = 0;
    
    for (const record of records) {
      try {
        // Map CSV columns to database columns
        const configData = {
          key: record.key,
          value: parseCSVValue(record.value, record.data_type),
          description: record.description || null,
          category: record.category || 'general',
          data_type: record.data_type || 'string',
          is_encrypted: record.is_encrypted === 'true',
          is_public: record.is_public === 'true',
          is_active: record.is_active === 'true'
        };
        
        console.log(`\n🔄 Processing: ${configData.key}`);
        console.log(`   Category: ${configData.category}`);
        console.log(`   Type: ${configData.data_type}`);
        console.log(`   Value: ${typeof configData.value === 'object' ? JSON.stringify(configData.value).substring(0, 100) + '...' : configData.value}`);
        
        // Check if already exists
        const { data: existing } = await supabase
          .from('app_config')
          .select('id')
          .eq('key', configData.key)
          .maybeSingle();
        
        if (existing) {
          console.log(`   ⚠️ Already exists, updating...`);
          
          const { error } = await supabase
            .from('app_config')
            .update(configData)
            .eq('key', configData.key);
          
          if (error) {
            console.error(`   ❌ Update failed:`, error.message);
            errors++;
          } else {
            console.log(`   ✅ Updated successfully`);
            imported++;
          }
        } else {
          console.log(`   ➕ New record, inserting...`);
          
          const { error } = await supabase
            .from('app_config')
            .insert(configData);
          
          if (error) {
            console.error(`   ❌ Insert failed:`, error.message);
            errors++;
          } else {
            console.log(`   ✅ Inserted successfully`);
            imported++;
          }
        }
        
      } catch (err) {
        console.error(`❌ Error processing record ${record.key}:`, err.message);
        errors++;
      }
    }
    
    console.log('\n📊 IMPORT SUMMARY:');
    console.log('==================');
    console.log(`✅ Imported/Updated: ${imported}`);
    console.log(`⚠️ Skipped: ${skipped}`);
    console.log(`❌ Errors: ${errors}`);
    console.log(`📝 Total Records: ${records.length}`);
    
    if (imported > 0) {
      console.log('\n🎯 NEXT STEPS:');
      console.log('1. Check http://localhost:8080/system-admin for AI configuration');
      console.log('2. Verify AI providers are loaded correctly');
      console.log('3. Test CV import functionality');
    }
    
  } catch (error) {
    console.error('❌ Import failed:', error.message);
  }
}

// Get CSV file path from command line argument
const csvFilePath = process.argv[2];

if (!csvFilePath) {
  console.error('❌ Please provide CSV file path as argument');
  console.error('Usage: node import-app-config-csv.js [csv-file-path]');
  console.error('Example: node import-app-config-csv.js "./app_config_rows.csv"');
  process.exit(1);
}

// Run import
importAppConfigFromCSV(csvFilePath);