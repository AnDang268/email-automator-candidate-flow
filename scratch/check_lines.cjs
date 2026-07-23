const fs = require("fs");
const lines = fs.readFileSync("src/config/i18n.ts", "utf8").split("\n");

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const match = /^\s{4}"([a-zA-Z0-9_-]+)":\s*\{/.exec(line);
  if (match) {
    console.log(`Line ${i + 1}: ${line.trim()}`);
  }
}
