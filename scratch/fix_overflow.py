import os

app_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\App.tsx"

with open(app_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace overflow-x-hidden with overflow-x-clip in the sidebar-content-area div
content = content.replace("overflow-y-auto overflow-x-hidden", "overflow-y-auto overflow-x-clip")

with open(app_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated App.tsx successfully!")
