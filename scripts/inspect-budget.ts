import * as XLSX from "xlsx";
import * as fs from "fs";
import * as path from "path";

const filePath = path.resolve("docs/BudgetIT.xlsx");

try {
  if (!fs.existsSync(filePath)) {
    console.error("File not found:", filePath);
    process.exit(1);
  }
  const fileBuffer = fs.readFileSync(filePath);
  const workbook = XLSX.read(fileBuffer);

  console.log("Sheets:", workbook.SheetNames);

  const sheetName =
    workbook.SheetNames.find((n) => n.includes("Budget")) ||
    workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

  console.log("First 20 rows of", sheetName, ":");
  console.log(JSON.stringify(data.slice(0, 20), null, 2));
} catch (error) {
  console.error("Error reading file:", error);
}
