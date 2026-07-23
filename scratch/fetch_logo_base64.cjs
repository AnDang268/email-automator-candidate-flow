const fetch = require("node-fetch");
const fs = require("fs");
const path = require("path");

async function getBase64() {
  try {
    const url =
      "https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png";
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
    const buffer = await res.buffer();
    const base64 = buffer.toString("base64");
    const outPath = path.join(__dirname, "logo_base64.txt");
    fs.writeFileSync(outPath, `data:image/png;base64,${base64}`);
    console.log("Base64 saved to scratch/logo_base64.txt");
  } catch (err) {
    console.error("Error fetching image:", err);
  }
}

getBase64();
