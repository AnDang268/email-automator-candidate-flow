const fs = require("fs");
const path = require("path");

const filesToUpdate = [
  "src/pages/AnalyticsDashboard.tsx",
  "src/pages/AssetManagement.tsx",
  "src/pages/BudgetPage.tsx",
  "src/pages/CalendarPage.tsx",
  "src/pages/ContractManagement.tsx",
  "src/pages/EmailConfig.tsx",
  "src/pages/EvaluationFormPage.tsx",
  "src/pages/EvaluationReport.tsx",
  "src/pages/HRDashboard.tsx",
  "src/pages/ImportConfigSetup.tsx",
  "src/pages/InterviewerDashboard.tsx",
  "src/pages/RoutingTemplateManagement.tsx",
  "src/pages/SystemAdmin.tsx",
  "src/pages/UserResourceManagement.tsx",
  "src/pages/WarehouseCheckReport.tsx",
  "src/pages/Wiki/WikiAdmin.tsx",
  "src/pages/Wiki/WikiDetail.tsx",
  "src/pages/Wiki/WikiList.tsx",
];

const workspaceRoot = "d:\\Document\\SOURCE\\email-automator-candidate-flow";

filesToUpdate.forEach((relPath) => {
  const absPath = path.join(workspaceRoot, relPath);
  if (!fs.existsSync(absPath)) {
    console.log(`File not found: ${relPath}`);
    return;
  }

  let content = fs.readFileSync(absPath, "utf8");
  let updated = false;

  // Replace className="page-container flex flex-col h-screen overflow-hidden"
  // with className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden"
  const target1 =
    'className="page-container flex flex-col h-screen overflow-hidden"';
  const replacement1 =
    'className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden"';
  if (content.includes(target1)) {
    content = content.replace(target1, replacement1);
    updated = true;
  }

  // Also check other common variations
  const target2 =
    'className="page-container flex flex-col h-screen overflow-hidden bg-slate-50/50"';
  const replacement2 =
    'className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50/50"';
  if (content.includes(target2)) {
    content = content.replace(target2, replacement2);
    updated = true;
  }

  const target3 =
    'className="page-container flex flex-col h-screen overflow-hidden bg-slate-50"';
  const replacement3 =
    'className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50"';
  if (content.includes(target3)) {
    content = content.replace(target3, replacement3);
    updated = true;
  }

  const target4 =
    'className="page-container flex flex-col h-screen overflow-hidden bg-slate-50 select-none"';
  const replacement4 =
    'className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50 select-none"';
  if (content.includes(target4)) {
    content = content.replace(target4, replacement4);
    updated = true;
  }

  if (updated) {
    fs.writeFileSync(absPath, content, "utf8");
    console.log(`Updated: ${relPath}`);
  } else {
    console.log(`No match for: ${relPath}`);
  }
});
