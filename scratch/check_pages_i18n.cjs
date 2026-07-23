const fs = require("fs");
const path = require("path");

const pagesDir = "d:/Document/SOURCE/email-automator-candidate-flow/src/pages";

function checkDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      checkDirectory(filePath);
    } else if (filePath.endsWith(".tsx")) {
      const content = fs.readFileSync(filePath, "utf8");
      if (
        content.includes("PageHeader") &&
        !content.includes("useTranslation")
      ) {
        console.log(`Lacks i18n: ${filePath}`);
      }
    }
  }
}

checkDirectory(pagesDir);
