/**
 * Script to find and report all permission check patterns
 * Run: node fix-all-permissions.js
 */

const fs = require('fs');
const path = require('path');

const patternsToFind = [
  /can\(['"]create['"].*?\)/g,
  /can\(['"]edit['"].*?\)/g,
  /can\(['"]delete['"].*?\)/g,
  /can\(['"]view['"].*?\)/g,
  /can\(['"]import['"].*?\)/g,
  /can\(['"]export['"].*?\)/g,
];

const srcDir = path.join(__dirname, 'src');

function scanDirectory(dir, results = []) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      if (!file.startsWith('.') && file !== 'node_modules') {
        scanDirectory(filePath, results);
      }
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      const content = fs.readFileSync(filePath, 'utf-8');

      for (const pattern of patternsToFind) {
        const matches = content.match(pattern);
        if (matches) {
          const relativePath = path.relative(__dirname, filePath);
          results.push({
            file: relativePath,
            matches: matches
          });
        }
      }
    }
  }

  return results;
}

console.log('🔍 Scanning for old permission patterns...\n');
const results = scanDirectory(srcDir);

if (results.length === 0) {
  console.log('✅ No old permission patterns found!');
} else {
  console.log(`❌ Found ${results.length} files with old patterns:\n`);
  results.forEach(({ file, matches }) => {
    console.log(`📄 ${file}`);
    matches.forEach(match => console.log(`   - ${match}`));
    console.log('');
  });

  console.log('\n📋 Recommended fixes:');
  console.log('  can(\'create\', \'candidate\') → can.addCandidate()');
  console.log('  can(\'edit\', \'candidate\') → can.editCandidate()');
  console.log('  can(\'delete\', \'candidate\') → can.deleteCandidate()');
  console.log('  can(\'import\', \'candidate\') → can.importCandidates()');
  console.log('  can(\'export\', \'candidate\') → can.exportCandidates()');
}
