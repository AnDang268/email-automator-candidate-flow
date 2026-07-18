import os

bod_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BODReport.tsx"
with open(bod_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace header background class
content = content.replace(
    'bg-background/95 backdrop-blur-sm transition-all duration-300 w-auto text-left',
    'bg-white dark:bg-[#0B192C] transition-all duration-300 w-full text-left'
)
content = content.replace(
    'bg-background/95 backdrop-blur-sm transition-all duration-300 w-full text-left',
    'bg-white dark:bg-[#0B192C] transition-all duration-300 w-full text-left'
)

# Replace title color
content = content.replace(
    'text-lg font-semibold leading-tight text-primary',
    'text-lg font-semibold leading-tight text-slate-900 dark:text-slate-100'
)

# Replace page background
content = content.replace(
    '<div className="w-full min-h-screen bg-background">',
    '<div className="w-full min-h-screen bg-slate-50/40 dark:bg-[#060D17]">'
)

with open(bod_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated BODReport.tsx styles for Lovable aesthetic successfully!")
