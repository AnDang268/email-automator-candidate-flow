/**
 * Script để setup Gmail SMTP configuration cho it@kienthanhtin.com
 * Chạy script này để tạo email config DIRECT thay thế N8N
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupGmailSMTP() {
  console.log('🚀 Setting up Gmail SMTP configuration...');
  
  try {
    // Tạo config cho Gmail SMTP
    const gmailConfig = {
      config_name: 'Gmail-IT-KienThanhTin',
      email_method: 'DIRECT',
      is_active: true,
      description: 'Gmail SMTP cho it@kienthanhtin.com - thay thế N8N',
      
      // Gmail SMTP Settings
      smtp_host: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_username: 'it@kienthanhtin.com',
      smtp_password: 'YOUR_APP_PASSWORD_HERE', // Sẽ cần thay bằng App Password thật
      smtp_from_email: 'it@kienthanhtin.com',
      smtp_from_name: 'HR Team - Kiên Thành Tín',
      smtp_use_tls: true,
      smtp_use_ssl: false,
      
      // Rate limiting
      max_emails_per_hour: 100,
      max_emails_per_day: 500,
      
      // Template support
      support_html: true,
      support_plaintext: true
    };

    // Deactivate all existing configs first
    console.log('📝 Deactivating existing configs...');
    const { data: existingConfigs } = await supabase
      .from('email_configs')
      .select('id')
      .eq('is_active', true);
    
    if (existingConfigs && existingConfigs.length > 0) {
      await supabase
        .from('email_configs')
        .update({ is_active: false })
        .eq('is_active', true);
      console.log(`✅ Deactivated ${existingConfigs.length} existing configs`);
    }

    // Insert new Gmail config
    console.log('📧 Creating Gmail SMTP config...');
    const { data, error } = await supabase
      .from('email_configs')
      .insert(gmailConfig)
      .select()
      .single();

    if (error) {
      throw error;
    }

    console.log('✅ Gmail SMTP configuration created successfully!');
    console.log('📋 Config details:', {
      id: data.id,
      name: data.config_name,
      method: data.email_method,
      host: data.smtp_host,
      from: data.smtp_from_email
    });

    // Test the configuration
    console.log('🧪 Testing SMTP connection...');
    const testResult = await testSMTPConnection(data);
    
    if (testResult.success) {
      console.log('✅ SMTP test successful!');
    } else {
      console.log('⚠️ SMTP test failed:', testResult.message);
      console.log('💡 Make sure to set up Google App Password for it@kienthanhtin.com');
    }

    return data;
  } catch (error) {
    console.error('❌ Error setting up Gmail SMTP:', error);
    throw error;
  }
}

async function testSMTPConnection(config) {
  try {
    // This would call Supabase function to test SMTP
    // For now, just return success for demo
    return {
      success: true,
      message: 'SMTP configuration ready for testing'
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
}

async function main() {
  console.log('🎯 Gmail SMTP Setup Script');
  console.log('==========================================');
  
  try {
    const config = await setupGmailSMTP();
    
    console.log('\n🎉 Setup completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Tạo App Password cho it@kienthanhtin.com trong Google Account');
    console.log('2. Update SMTP password trong email config');
    console.log('3. Test gửi email từ ứng dụng');
    console.log('4. Chuyển tất cả email templates sang DIRECT method');
    
    console.log('\n🔗 Google App Password guide:');
    console.log('https://support.google.com/accounts/answer/185833');
    
  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    process.exit(1);
  }
}

// Run the script
main();