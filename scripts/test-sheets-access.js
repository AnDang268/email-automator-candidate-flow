#!/usr/bin/env node

// Simple test to check Google Sheets access
async function testSheetsAccess() {
  console.log('🧪 Testing Google Sheets Access...\n');
  
  const originalUrl = 'https://docs.google.com/spreadsheets/d/1K0uPaNLMLqzrbmtihhvQkGdBTzm_htK9p6ZS-H5bvxA/edit?usp=sharing';
  
  // Extract spreadsheet ID
  const match = originalUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!match) {
    console.log('❌ Cannot extract spreadsheet ID from URL');
    return;
  }
  
  const spreadsheetId = match[1];
  console.log(`📋 Spreadsheet ID: ${spreadsheetId}`);
  
  // Try different export formats
  const formats = [
    { name: 'CSV', url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv` },
    { name: 'TSV', url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=tsv` },
    { name: 'HTML', url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=html` }
  ];
  
  for (const format of formats) {
    try {
      console.log(`\n🔄 Testing ${format.name} export...`);
      console.log(`   URL: ${format.url}`);
      
      const response = await fetch(format.url);
      console.log(`   Status: ${response.status} ${response.statusText}`);
      
      if (response.ok) {
        const content = await response.text();
        console.log(`   Content length: ${content.length} characters`);
        
        if (format.name === 'CSV' && content.length > 0) {
          // Parse first few lines to show structure
          const lines = content.split('\n').slice(0, 3);
          console.log('   📊 First 3 lines:');
          lines.forEach((line, index) => {
            if (line.trim()) {
              console.log(`     ${index + 1}: ${line.substring(0, 100)}${line.length > 100 ? '...' : ''}`);
            }
          });
        }
      } else {
        const errorText = await response.text();
        console.log(`   ❌ Error: ${errorText.substring(0, 200)}...`);
      }
      
    } catch (error) {
      console.log(`   ❌ Fetch error: ${error.message}`);
    }
  }
  
  console.log('\n📝 Recommendations:');
  console.log('   1. Make sure the Google Sheet is publicly viewable');
  console.log('   2. Share settings should be "Anyone with the link can view"');
  console.log('   3. Try opening the CSV export URL directly in browser');
  console.log(`   4. CSV URL: https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv`);
}

testSheetsAccess().catch(console.error);