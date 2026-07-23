const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "../src/pages/Admin/SurveyBuilder.tsx");
let content = fs.readFileSync(filePath, "utf8");

// Normalize carriage returns to prevent CRLF vs LF matching issues
content = content.replace(/\r\n/g, "\n");

// Update getCriteriaPerformance logic to resolve section_thresholds
const perfSearch = `    const threshold = surveySettings?.passing_threshold ?? 3.5;

    return Object.entries(sectionMap)
      .map(([name, data]) => {
        const avg = data.count > 0 ? data.sum / data.count : 0;
        const isNegative = checkIsNegativeMetric(name);
        const isPassed = isNegative ? avg <= threshold : avg >= threshold;`;

const perfReplacement = `    const globalThreshold = surveySettings?.passing_threshold ?? 3.5;

    return Object.entries(sectionMap)
      .map(([name, data]) => {
        const avg = data.count > 0 ? data.sum / data.count : 0;
        const customThreshold = surveySettings?.section_thresholds?.[name];
        const threshold = (customThreshold !== undefined && customThreshold !== null) ? customThreshold : globalThreshold;
        const isNegative = checkIsNegativeMetric(name);
        const isPassed = isNegative ? avg <= threshold : avg >= threshold;`;

if (content.includes(perfSearch)) {
  content = content.replace(perfSearch, perfReplacement);
  console.log(
    "Successfully updated getCriteriaPerformance section thresholds resolution!",
  );
} else {
  console.error("Target search string for getCriteriaPerformance not found!");
}

// Convert back to CRLF before saving for Windows files
const crlfContent = content.replace(/\n/g, "\r\n");
fs.writeFileSync(filePath, crlfContent, "utf8");
console.log("All changes successfully written to file!");
