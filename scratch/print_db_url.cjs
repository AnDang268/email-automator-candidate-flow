const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env");
const envContent = fs.readFileSync(envPath, "utf8");
envContent.split("\n").forEach((line) => {
  if (line.includes("DATABASE_URL")) {
    console.log("DATABASE_URL line:", line.trim());
  }
});
