import XLSX from 'xlsx';
import fs from 'fs';

const wb = XLSX.readFile('KTT-IT-Works Management.xlsx');

console.log('📊 COMPLETE Excel Analysis - All 15 Sheets\n');
console.log('='.repeat(80));

const analysis = {};

wb.SheetNames.forEach((name, i) => {
  const sheet = wb.Sheets[name];
  const data = XLSX.utils.sheet_to_json(sheet, {header: 1, defval: ''});

  // Find header row (usually row 0, 1, or 2)
  let headerRow = data[0];
  if (!headerRow || headerRow.filter(h => h).length === 0) {
    headerRow = data[1];
  }
  if (!headerRow || headerRow.filter(h => h).length === 0) {
    headerRow = data[2];
  }

  const headers = headerRow ? headerRow.filter(h => h) : [];
  const dataRows = data.filter((row, idx) => {
    if (idx < 3) return false; // Skip header rows
    return row.some(cell => cell); // Has data
  });

  analysis[name] = {
    sheetNumber: i + 1,
    headers: headers,
    totalRows: data.length,
    dataRows: dataRows.length,
    sampleRow: data[3] || data[1] || []
  };

  console.log(`\n${i + 1}. ${name}`);
  console.log('-'.repeat(80));
  console.log(`   Headers: ${headers.join(' | ')}`);
  console.log(`   Data rows: ${dataRows.length}`);
  console.log(`   Sample: ${JSON.stringify(data[3]?.slice(0, 4) || [])}`);
});

console.log('\n' + '='.repeat(80));
console.log('\n📋 MAPPING STRATEGY:\n');

const mapping = {
  'contracts': [
    'Internet, vien thong',
    'Email Tflexvn',
    'Misa Amis',
    'Website  Domain'
  ],
  'user_resources': [
    'Workspace',
    'Email KTT',
    'SIMs'
  ],
  'basic_assets': [
    'Server',
    'Tai san so',
    'Laptops, PC',
    'Mobiles',
    'Thiết bị phòng họp',
    'Printers',
    'Camera',
    'Ân Mua thiết bị'
  ]
};

Object.keys(mapping).forEach(table => {
  console.log(`\n${table.toUpperCase()}:`);
  mapping[table].forEach(sheet => {
    console.log(`  ✓ ${sheet}`);
  });
});

// Save to file
fs.writeFileSync('excel-analysis.json', JSON.stringify(analysis, null, 2));
console.log('\n\n✅ Analysis saved to excel-analysis.json');
