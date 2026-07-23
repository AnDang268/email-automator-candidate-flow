const fs = require("fs");
const path = require("path");

const chunkPath = path.join(
  __dirname,
  "../dist/assets/chunks/BODReport-C9u3h8rE.js",
);
if (!fs.existsSync(chunkPath)) {
  console.error("Chunk file not found!");
  process.exit(1);
}

const code = fs.readFileSync(chunkPath, "utf8");

// Find offset references
const offset = 465077;
const start = Math.max(0, offset - 500);
const end = Math.min(code.length, offset + 500);

console.log("--- Surrounding code in minified chunk ---");
console.log(code.substring(start, end));
console.log("------------------------------------------");
