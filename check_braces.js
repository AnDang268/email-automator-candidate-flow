const fs = require('fs');
const content = fs.readFileSync('d:\\Document\\SOURCE\\email-automator-candidate-flow\\src\\components\\UserResourcesManager.tsx', 'utf8');
let braces = 0;
let lines = content.split('\n');
for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  if (line.trim().startsWith('//') || line.trim().startsWith('/*') || line.trim().startsWith('*')) continue;
  
  for (let char of line) {
    if (char === '{') braces++;
    if (char === '}') braces--;
  }
  if (braces < 0) {
    console.log(`Mismatch at line ${i + 1}: braces count ${braces}`);
    console.log(line);
    // break;
  }
}
console.log(`Final braces count: ${braces}`);
