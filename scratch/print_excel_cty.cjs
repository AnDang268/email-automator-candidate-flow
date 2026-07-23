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
  const sheet = workbook.Sheets["CTY"];
  const range = xlsx.utils.decode_range(sheet["!ref"]);
  for (let r = range.s.r; r <= Math.min(range.e.r, 20); r++) {
    const row = [];
    for (let c = range.s.c; c <= Math.min(range.e.c, 15); c++) {
      const cellRef = xlsx.utils.encode_cell({ r, c });
      const cell = sheet[cellRef];
      row.push(cell ? cell.v : "");
    }
    if (row.some((x) => x !== "")) {
      console.log(
        `Row ${r + 1}:`,
        row.map((x) => String(x).substring(0, 45)),
      );
    }
  }
} catch (e) {
  console.error("Error reading file:", e.message);
}
