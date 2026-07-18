const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/pages/Admin/SurveyBuilder.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Let's replace the matrix table cells mapping to support section_thresholds
const targetSearch = `                                {criteriaNames.map((critName, idx) => {
                                  const qsInCriteria = likertQs.filter(q => (q.section_title || "Tiêu chí chung") === critName);
                                  let sum = 0;
                                  let count = 0;
                                  qsInCriteria.forEach(q => {
                                    const ans = r.answers[q.id || ""];
                                    const val = parseInt(ans);
                                    if (!isNaN(val)) {
                                      sum += val;
                                      count++;
                                    }
                                  });
                                  const avg = count > 0 ? sum / count : 0;
                                  const isNegative = critName.toLowerCase().includes("lỗi") || critName.toLowerCase().includes("sự cố") || critName.toLowerCase().includes("ảnh hưởng");
                                  const isPassed = isNegative ? avg <= threshold : avg >= threshold;
                                  const displayVal = count > 0 ? \`\${avg.toFixed(2)}\` : "-";
                                  const cellBg = count > 0 
                                    ? (isPassed ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700") 
                                    : "";`;

const replacement = `                                {criteriaNames.map((critName, idx) => {
                                  const qsInCriteria = likertQs.filter(q => (q.section_title || "Tiêu chí chung") === critName);
                                  let sum = 0;
                                  let count = 0;
                                  qsInCriteria.forEach(q => {
                                    const ans = r.answers[q.id || ""];
                                    const val = parseInt(ans);
                                    if (!isNaN(val)) {
                                      sum += val;
                                      count++;
                                    }
                                  });
                                  const avg = count > 0 ? sum / count : 0;
                                  const customThreshold = surveySettings?.section_thresholds?.[critName];
                                  const sectionThreshold = (customThreshold !== undefined && customThreshold !== null) ? customThreshold : threshold;
                                  const isNegative = critName.toLowerCase().includes("lỗi") || critName.toLowerCase().includes("sự cố") || critName.toLowerCase().includes("ảnh hưởng");
                                  const isPassed = isNegative ? avg <= sectionThreshold : avg >= sectionThreshold;
                                  const displayVal = count > 0 ? \`\${avg.toFixed(2)}\` : "-";
                                  const cellBg = count > 0 
                                    ? (isPassed ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700") 
                                    : "";`;

if (content.includes(targetSearch)) {
  content = content.replace(targetSearch, replacement);
  console.log("Successfully replaced matrix table thresholds logic!");
} else {
  console.error("Target search string for matrix table not found!");
}

// 2. Let's add the custom thresholds setting UI panel in Cài đặt tab
const targetSettingsSearch = `                  <p className="text-xs text-slate-400 mt-1">
                    * Các tiêu chí có điểm trung bình từ ngưỡng này trở lên sẽ được tự động xếp loại là ĐẠT.
                  </p>
                </div>`;

const settingsReplacement = `                  <p className="text-xs text-slate-400 mt-1">
                    * Các tiêu chí có điểm trung bình từ ngưỡng này trở lên sẽ được tự động xếp loại là ĐẠT.
                  </p>
                </div>

                {/* Custom Section Thresholds */}
                {(() => {
                  const likertQs = questions?.filter(q => q.type === 'likert') || [];
                  const sections = Array.from(new Set(likertQs.map(q => q.section_title || "Tiêu chí chung")));
                  if (sections.length === 0) return null;

                  return (
                    <div className="space-y-3 pt-4 border-t border-slate-100 max-w-md">
                      <Label className="text-sm font-semibold text-slate-700">Ngưỡng điểm đạt riêng cho từng Phần</Label>
                      <p className="text-xs text-slate-400">
                        * Thiết lập ngưỡng điểm đạt riêng cho từng phần khảo sát (1.0 đến 5.0). Nếu để trống, hệ thống sẽ sử dụng ngưỡng điểm chung phía trên.
                      </p>
                      <div className="space-y-3 mt-2">
                        {sections.map((secName) => {
                          const currentVal = surveySettings.section_thresholds?.[secName] ?? "";
                          return (
                            <div key={secName} className="flex items-center justify-between gap-4">
                              <span className="text-xs font-semibold text-slate-600 truncate max-w-[260px]" title={secName}>
                                {secName}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Input
                                  type="number"
                                  min={1.0}
                                  max={5.0}
                                  step={0.1}
                                  placeholder={\`\${(surveySettings.passing_threshold ?? 3.5).toFixed(1)} (Chung)\`}
                                  value={currentVal}
                                  onChange={(e) => {
                                    const val = e.target.value === "" ? null : parseFloat(e.target.value);
                                    const nextThresholds = { ...surveySettings.section_thresholds };
                                    if (val === null || isNaN(val)) {
                                      delete nextThresholds[secName];
                                    } else {
                                      nextThresholds[secName] = val;
                                    }
                                    setSurveySettings({
                                      ...surveySettings,
                                      section_thresholds: nextThresholds
                                    });
                                  }}
                                  className="w-24 h-8 text-xs font-semibold"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}`;

if (content.includes(targetSettingsSearch)) {
  content = content.replace(targetSettingsSearch, settingsReplacement);
  console.log("Successfully added custom thresholds settings panel!");
} else {
  console.error("Target search string for settings panel not found!");
}

// 3. Save modified content
fs.writeFileSync(filePath, content, 'utf8');
console.log("File saved!");
