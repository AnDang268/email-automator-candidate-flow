file_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

for idx in range(250, 275):
    if idx < len(lines):
        print(f"{idx+1}: {lines[idx]}", end="")
