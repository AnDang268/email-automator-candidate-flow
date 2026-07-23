import * as XLSX from "xlsx";
import * as fs from "fs";
import * as path from "path";

const filePath = path.resolve("docs/BudgetIT.xlsx");

try {
  const fileBuffer = fs.readFileSync(filePath);
  const workbook = XLSX.read(fileBuffer);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

  const headers = rawData[0];
  const items = [];

  for (let i = 1; i < rawData.length; i++) {
    const row = rawData[i];
    if (!row || row.length < 2) continue;

    // Based on inspection:
    // row[1] is name (HẠNG MỤC)
    // row[2] is note (Ghi chú)
    // row[3] is amount (BUDGET 2026)

    const name = row[1];
    const note = row[2];
    const amount =
      typeof row[3] === "number"
        ? row[3]
        : parseFloat(String(row[3]).replace(/[^0-9.-]+/g, ""));

    if (name && !isNaN(amount) && amount > 0) {
      items.push({
        name: String(name).trim(),
        note: note ? String(note).trim() : "",
        planned_amount: amount,
        year: 2026,
        status: "APPROVED",
        category: getCategory(String(name)),
      });
    }
  }

  console.log(JSON.stringify(items, null, 2));
} catch (error) {
  console.error("Error:", error);
}

function getCategory(name: string) {
  const n = name.toLowerCase();
  if (
    n.includes("misa") ||
    n.includes("google") ||
    n.includes("microsoft") ||
    n.includes("zoom") ||
    n.includes("wtg") ||
    n.includes("ai") ||
    n.includes("chat gpt")
  ) {
    return "Định phí"; // Software/Subscriptions are usually recurring (Định phí)
  }
  if (
    n.includes("máy tính") ||
    n.includes("laptop") ||
    n.includes("server") ||
    n.includes("thiết bị")
  ) {
    return "Đầu tư"; // Hardware is Investment (Đầu tư)
  }
  return "Định phí";
}
