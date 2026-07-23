const fs = require("fs");
const content = fs.readFileSync("src/config/i18n.ts", "utf8");

// Find all matches for keys at the 4-space indentation level
// In i18n.ts, resources.en is defined, inside it has "translation" etc.
const regex = /^\s{4}"([a-zA-Z0-9_-]+)":\s*\{/gm;
let match;
const keys = [];
while ((match = regex.exec(content)) !== null) {
  keys.push(match[1]);
}

console.log("Found 4-space keys in i18n.ts:", keys);
