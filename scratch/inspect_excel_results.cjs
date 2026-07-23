const xlsx = require("xlsx");
const path = require("path");

const filePath = path.join(
  __dirname,
  "..",
  "docs",
  "08.IT.BSC - KPI 2026_Result.xlsx",
);
try {
  const workbook = xlsx.readFile(filePath);
  console.log("Sheet names in Excel workbook:", workbook.SheetNames);
} catch (e) {
  console.error("Error reading file:", e.message);
}
