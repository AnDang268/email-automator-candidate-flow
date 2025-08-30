#!/usr/bin/env node

// Test script for Asset Import functionality
import { GoogleSheetsService } from '../src/services/googleSheetsService.js';

async function testGoogleSheetsImport() {
  console.log('🧪 Testing Google Sheets Import System...\n');
  
  try {
    const sheetsService = new GoogleSheetsService();
    
    // Test URL extraction
    const testUrl = 'https://docs.google.com/spreadsheets/d/1K0uPaNLMLqzrbmtihhvQkGdBTzm_htK9p6ZS-H5bvxA/edit?usp=sharing';
    
    console.log('1️⃣ Testing URL extraction...');
    const extractedId = sheetsService.extractSpreadsheetId(testUrl);
    console.log(`   ✅ Extracted ID: ${extractedId}`);
    
    console.log('\n2️⃣ Testing Google Sheets data read...');
    const sheetsData = await sheetsService.readPublicSheet({
      spreadsheetId: testUrl,
      hasHeader: true
    });
    
    console.log(`   ✅ Headers found: ${sheetsData.headers.length}`);
    console.log(`   📋 Headers: ${sheetsData.headers.join(', ')}`);
    console.log(`   ✅ Data rows: ${sheetsData.rows.length}`);
    
    console.log('\n3️⃣ Sample data preview:');
    sheetsData.rows.slice(0, 3).forEach((row, index) => {
      console.log(`   Row ${index + 1}:`);
      Object.entries(row).forEach(([key, value]) => {
        if (value && value.toString().trim()) {
          console.log(`     ${key}: ${value}`);
        }
      });
      console.log('');
    });
    
    console.log('🎉 Google Sheets import test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n📋 Using demo data instead...');
    
    // Show demo data structure
    const demoData = {
      headers: [
        'Mã tài sản', 'Tên thiết bị', 'Loại', 'Bộ phận', 'Người sử dụng',
        'Ngày mua', 'Giá mua', 'Bảo hành đến', 'Trạng thái', 'Ghi chú'
      ],
      sampleRow: {
        'Mã tài sản': 'IT001',
        'Tên thiết bị': 'MacBook Pro 16"',
        'Loại': 'Laptop',
        'Bộ phận': 'IT',
        'Người sử dụng': 'Nguyễn Văn A',
        'Ngày mua': '15/01/2024',
        'Giá mua': '50000000',
        'Bảo hành đến': '15/01/2027',
        'Trạng thái': 'Đang dùng',
        'Ghi chú': 'Laptop cho developer'
      }
    };
    
    console.log('📊 Demo data structure:');
    console.log(`   Headers: ${demoData.headers.join(', ')}`);
    console.log('   Sample row:', demoData.sampleRow);
  }
}

// Run the test
testGoogleSheetsImport();