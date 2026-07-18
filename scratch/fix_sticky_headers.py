import os

bod_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BODReport.tsx"
with open(bod_path, "r", encoding="utf-8") as f:
    content = f.read()

# Change paddingTop in ResponsiveContainer from '24px' to '128px' to prevent content being covered by the sticky header
content = content.replace(
    "style={{ paddingTop: presentationMode ? '2rem' : '24px' }}",
    "style={{ paddingTop: presentationMode ? '2rem' : '128px' }}"
)

with open(bod_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated BODReport.tsx padding-top successfully!")
