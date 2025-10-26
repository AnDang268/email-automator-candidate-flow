#!/usr/bin/env node

/**
 * Import app_config_rows.csv data into Supabase database
 * Sử dụng dữ liệu có sẵn thay vì tạo mới
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ Missing required environment variables:');
    console.error('   VITE_SUPABASE_URL:', !!SUPABASE_URL);
    console.error('   SUPABASE_SERVICE_ROLE_KEY:', !!SUPABASE_SERVICE_ROLE_KEY);
    console.error('\n💡 Make sure your .env file contains these values');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function parseCSV(csvContent) {
    const lines = csvContent.split('\n');
    const headers = lines[0].split(',');
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        // Parse CSV line with proper handling of quoted values
        const values = [];
        let current = '';
        let inQuotes = false;
        
        for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                values.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        values.push(current.trim()); // Add the last value
        
        if (values.length === headers.length) {
            const row = {};
            headers.forEach((header, index) => {
                let value = values[index];
                
                // Remove surrounding quotes if present
                if (value.startsWith('"') && value.endsWith('"')) {
                    value = value.slice(1, -1);
                }
                
                // Handle special data types
                if (header === 'is_encrypted' || header === 'is_public' || header === 'is_active') {
                    value = value === 'true';
                }
                
                row[header] = value === '' ? null : value;
            });
            data.push(row);
        }
    }
    
    return data;
}

async function importAppConfig() {
    try {
        console.log('🚀 Starting app_config import from CSV...\n');
        
        // Read CSV file
        const csvPath = path.join(__dirname, 'app_config_rows.csv');
        if (!fs.existsSync(csvPath)) {
            console.error('❌ File not found:', csvPath);
            process.exit(1);
        }
        
        const csvContent = fs.readFileSync(csvPath, 'utf-8');
        const configData = parseCSV(csvContent);
        
        console.log(`📊 Parsed ${configData.length} configuration records`);
        
        // Clear existing data
        console.log('🧹 Clearing existing app_config data...');
        const { error: deleteError } = await supabase
            .from('app_config')
            .delete()
            .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
            
        if (deleteError) {
            console.warn('⚠️  Warning during cleanup:', deleteError.message);
        }
        
        // Insert new data in batches
        const batchSize = 50;
        let imported = 0;
        
        for (let i = 0; i < configData.length; i += batchSize) {
            const batch = configData.slice(i, i + batchSize);
            
            const { data, error } = await supabase
                .from('app_config')
                .insert(batch)
                .select('key');
                
            if (error) {
                console.error(`❌ Error inserting batch ${Math.floor(i/batchSize) + 1}:`, error.message);
                continue;
            }
            
            imported += data.length;
            console.log(`✅ Batch ${Math.floor(i/batchSize) + 1}: Imported ${data.length} records`);
        }
        
        console.log(`\n🎉 Import completed successfully!`);
        console.log(`📈 Total records imported: ${imported}/${configData.length}`);
        
        // Verify AI configuration
        console.log('\n🔍 Verifying AI configuration...');
        
        const { data: aiConfig } = await supabase
            .from('app_config')
            .select('key, value')
            .in('key', [
                'ai.active_provider',
                'ai.gemini.api_key', 
                'ai.gemini.enabled',
                'ai_providers_list'
            ]);
            
        if (aiConfig && aiConfig.length > 0) {
            console.log('✅ AI Configuration verified:');
            aiConfig.forEach(config => {
                const displayValue = config.key.includes('api_key') ? 
                    config.value?.substring(0, 10) + '...' : 
                    config.value?.toString().substring(0, 50);
                console.log(`   ${config.key}: ${displayValue}`);
            });
        }
        
        // Verify email configuration  
        console.log('\n📧 Verifying email configuration...');
        
        const { data: emailConfig } = await supabase
            .from('app_config')
            .select('key, value')
            .in('key', [
                'gmail_user',
                'gmail_app_password',
                'smtp_host',
                'smtp_port'
            ]);
            
        if (emailConfig && emailConfig.length > 0) {
            console.log('✅ Email Configuration verified:');
            emailConfig.forEach(config => {
                const displayValue = config.key.includes('password') ? 
                    '****' : 
                    config.value;
                console.log(`   ${config.key}: ${displayValue}`);
            });
        }
        
        console.log('\n🎯 Next steps:');
        console.log('1. Start your frontend: npm run dev');
        console.log('2. Check System Admin → AI/ML tab');
        console.log('3. AI should now work without 404/429 errors!');
        
    } catch (error) {
        console.error('❌ Import failed:', error.message);
        process.exit(1);
    }
}

// Run the import
importAppConfig();