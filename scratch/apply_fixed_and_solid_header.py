import os

bod_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BODReport.tsx"
with open(bod_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update the header class to be fixed with solid white/dark background, z-50, and sidebar responsive offset
target_header = """        {!presentationMode && (
          <header className="sticky top-0 z-40 border-b border-border bg-background transition-all duration-300 w-full text-left">"""

replacement_header = """        {!presentationMode && (
          <header className={`fixed top-0 right-0 left-0 ${sidebarExpanded ? 'lg:left-72' : 'lg:left-16'} z-50 border-b border-border bg-white dark:bg-[#0B192C] transition-all duration-300 w-auto text-left shadow-sm`}>"""

content = content.replace(target_header, replacement_header)

with open(bod_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated BODReport.tsx header styling to fixed solid z-50 successfully!")
