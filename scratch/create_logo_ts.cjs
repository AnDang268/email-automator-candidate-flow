const fs = require('fs');
const path = require('path');

const txtPath = path.join(__dirname, 'logo_base64.txt');
const tsPath = path.join(__dirname, '..', 'src', 'utils', 'logoBase64.ts');

const base64 = fs.readFileSync(txtPath, 'utf8');

const tsContent = `// Base64 representation of Kiên Thanh Tín logo
export const KTT_LOGO_BASE64 = "${base64.trim()}";
`;

fs.writeFileSync(tsPath, tsContent);
console.log("TypeScript file created at src/utils/logoBase64.ts");
