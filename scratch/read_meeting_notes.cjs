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
  ["02.03.26 meeting note", "10.03.26 meeting note"].forEach((sheetName) => {
    console.log(`\n--- Sheet: ${sheetName} ---`);
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      console.log("Sheet not found");
      return;
    }
    const range = xlsx.utils.decode_range(sheet["!ref"]);
    for (let r = range.s.r; r <= Math.min(range.e.r, 30); r++) {
      const row = [];
      for (let c = range.s.c; c <= Math.min(range.e.c, 10); c++) {
        const cell = sheet[xlsx.utils.encode_cell({ r, c })];
        row.push(cell ? cell.v : "");
      }
      if (row.some((x) => x !== "")) {
        console.log(
          `Row ${r + 1}:`,
          row.map((x) => String(x).substring(0, 50)),
        );
      }
    }
  });
} catch (e) {
  console.error("Error reading file:", e.message);
}
