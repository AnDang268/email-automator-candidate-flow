file_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Fix the escaped template strings (\${ -> ${)
fixed_content = content.replace("\\${", "${")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(fixed_content)

print("Escapes fixed successfully!")
