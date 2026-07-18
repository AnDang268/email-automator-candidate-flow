import os

dash_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(dash_path, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("bg-slate-955", "bg-slate-950")

with open(dash_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Fixed bg-slate-955 to bg-slate-950 successfully!")
