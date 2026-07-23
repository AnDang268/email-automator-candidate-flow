const fs = require("fs");
const path = require("path");

const filePath = path.join(
  __dirname,
  "../src/components/bod-report/ReportEditor.tsx",
);
if (!fs.existsSync(filePath)) {
  console.error("File not found:", filePath);
  process.exit(1);
}

let content = fs.readFileSync(filePath, "utf8");

// Find the target select block in the unassigned tasks section
const oldSelectBlock = `                                          <select 
                                            value={taskKpiId}
                                            className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200 focus:outline-none dark:bg-slate-900"
                                            onChange={(e) => {
                                              const targetKpiId = e.target.value;
                                              const codeMatch = task.title.match(/^(\\d+)\\.(\\d+)/);
                                              const cleanTitle = task.title.replace(/^(\\d+\\.\\d+)\\s*/, "").trim();
                                              const subCode = codeMatch ? codeMatch[2] : "1";
                                              
                                              let prefix = "3"; // default CRM
                                              if (targetKpiId === "it-kpi-4") prefix = "1";
                                              else if (targetKpiId === "it-kpi-3") prefix = "2";
                                              else if (targetKpiId === "it-kpi-2") prefix = "3";
                                              else if (targetKpiId === "it-kpi-6") prefix = "4";
                                              else if (targetKpiId === "it-kpi-5") prefix = "5";
                                              
                                              const newTitle = \`\${prefix}.\${subCode} \${cleanTitle}\`;
                                              updateTaskMutation.mutate({ 
                                                taskId: task.id, 
                                                updates: { title: newTitle } 
                                              });
                                            }}
                                          >
                                            <option value="it-kpi-1">IT-1: Kiểm soát chi phí IT</option>
                                            <option value="it-kpi-2">IT-2: Cải tiến CRM</option>
                                            <option value="it-kpi-3">IT-3: Quản lý Kho</option>
                                            <option value="it-kpi-4">IT-4: Hoạt động mua hàng</option>
                                            <option value="it-kpi-5">IT-5: Phân tích ML</option>
                                            <option value="it-kpi-6">IT-6: Đào tạo N8N & Auto</option>
                                          </select>`;

// Replace with the dynamic select block
const newSelectBlock = `                                          <select 
                                            value={taskKpiId}
                                            className="h-7 text-xs border border-slate-200 dark:border-slate-800 bg-surface/50 rounded-lg px-2 w-full text-slate-800 dark:text-slate-200 focus:outline-none dark:bg-slate-900"
                                            onChange={(e) => {
                                              const targetKpiId = e.target.value;
                                              const codeMatch = task.title.match(/^(\\d+)\\.(\\d+)/);
                                              const cleanTitle = task.title.replace(/^(\\d+\\.\\d+)\\s*/, "").trim();
                                              const subCode = codeMatch ? codeMatch[2] : "1";
                                              
                                              let prefix = "";
                                              if (report?.department_id === "CTY") {
                                                const kpiNumMatch = targetKpiId.match(/\\d+/);
                                                const kpiNum = kpiNumMatch ? kpiNumMatch[0] : "";
                                                prefix = kpiNum || "1";
                                              } else {
                                                if (targetKpiId === "it-kpi-4") prefix = "1";
                                                else if (targetKpiId === "it-kpi-3") prefix = "2";
                                                else if (targetKpiId === "it-kpi-2") prefix = "3";
                                                else if (targetKpiId === "it-kpi-6") prefix = "4";
                                                else if (targetKpiId === "it-kpi-5") prefix = "5";
                                                else prefix = "1";
                                              }
                                              
                                              const newTitle = prefix ? \`\${prefix}.\${subCode} \${cleanTitle}\` : cleanTitle;
                                              updateTaskMutation.mutate({ 
                                                taskId: task.id, 
                                                updates: { title: newTitle, kpi_id: targetKpiId } 
                                              });
                                            }}
                                          >
                                            {resolvedKpis.map((k) => (
                                              <option key={k.id} value={k.id}>
                                                {k.code || k.id.toUpperCase()}: {k.objective}
                                              </option>
                                            ))}
                                          </select>`;

// Replace default fallback kpi_id inside unassigned task scope
content = content.replace(
  `                                    if (!taskKpiId) {
                                      taskKpiId = "it-kpi-2";
                                    }`,
  `                                    if (!taskKpiId) {
                                      taskKpiId = resolvedKpis[0]?.id || "it-kpi-2";
                                    }`,
);

// We will find the target select block ignoring trailing spaces and CRLF differences
const normalizeStr = (s) =>
  s
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();

const normalizedContent = normalizeStr(content);
const normalizedOldSelect = normalizeStr(oldSelectBlock);

if (!normalizedContent.includes(normalizedOldSelect)) {
  console.error("Could not find the target select block in the file!");
  process.exit(1);
}

// Since direct string replace might fail due to line ending / spacing differences,
// let's do a regex replacement or find it with sliding comparison.
// We'll replace it using regex.
const escapeRegExp = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Generate regex pattern by replacing whitespace with \\s+
const patternStr = escapeRegExp(oldSelectBlock)
  .replace(/\\\s\+/g, "\\s+") // Keep any original \\s+ escapes if any
  .replace(/\s+/g, "\\s+");

const regex = new RegExp(patternStr);
if (!regex.test(content)) {
  console.error("Regex test failed!");
  process.exit(1);
}

content = content.replace(regex, newSelectBlock);
fs.writeFileSync(filePath, content, "utf8");
console.log("Successfully updated ReportEditor.tsx!");
