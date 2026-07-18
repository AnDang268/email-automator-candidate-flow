import os

# 1. Update src/pages/BODReport.tsx
bod_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BODReport.tsx"
with open(bod_path, "r", encoding="utf-8") as f:
    bod = f.read()

# Replace fixed header with sticky header in BODReport.tsx
old_header = '          <header className={`fixed top-0 right-0 left-0 ${sidebarExpanded ? \'lg:left-72\' : \'lg:left-16\'} z-40 border-b border-border bg-background/95 backdrop-blur-sm transition-all duration-300 w-auto text-left`}>'
new_header = '          <header className="sticky top-0 z-40 border-b border-border bg-background transition-all duration-300 w-full text-left">'

bod = bod.replace(old_header, new_header)

# Replace ResponsiveContainer padding-top from 150px to pt-6
old_container = """        <ResponsiveContainer 
          className="max-w-[1480px] px-6 lg:px-10 pb-8"
          style={{ paddingTop: presentationMode ? '2rem' : '150px' }}
        >"""

new_container = """        <ResponsiveContainer 
          className="max-w-[1480px] px-6 lg:px-10 pb-8"
          style={{ paddingTop: presentationMode ? '2rem' : '24px' }}
        >"""

bod = bod.replace(old_container, new_container)

with open(bod_path, "w", encoding="utf-8") as f:
    f.write(bod)

print("Updated BODReport.tsx header structure to sticky top-0 and padding-top to 24px successfully!")


# 2. Update BscInteractiveDashboard.tsx filter bar to be non-sticky
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"
with open(bsc_path, "r", encoding="utf-8") as f:
    bsc = f.read()

# Replace sticky filter bar with normal filter bar in BscInteractiveDashboard.tsx
old_bsc_filter = 'className="card-executive p-3.5 flex flex-wrap items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl sticky z-30 shadow-sm backdrop-blur-md" style={{ top: presentationMode ? "2rem" : "108px" }}'
new_bsc_filter = 'className="card-executive p-3.5 flex flex-wrap items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl shadow-sm"'

bsc = bsc.replace(old_bsc_filter, new_bsc_filter)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(bsc)

print("Updated BscInteractiveDashboard.tsx filter bar to be non-sticky successfully!")


# 3. Update QuarterlyDashboard.tsx filter bar to be non-sticky
qd_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(qd_path, "r", encoding="utf-8") as f:
    qd = f.read()

# Replace sticky filter bar with normal filter bar in QuarterlyDashboard.tsx
old_qd_filter = 'className="card-executive p-3.5 flex flex-wrap items-center gap-6 text-foreground bg-surface border border-border rounded-xl sticky z-30 shadow-sm backdrop-blur-md" style={{ top: presentationMode ? "2rem" : "108px" }}'
new_qd_filter = 'className="card-executive p-3.5 flex flex-wrap items-center gap-6 text-foreground bg-surface border border-border rounded-xl shadow-sm"'

qd = qd.replace(old_qd_filter, new_qd_filter)

with open(qd_path, "w", encoding="utf-8") as f:
    f.write(qd)

print("Updated QuarterlyDashboard.tsx filter bar to be non-sticky successfully!")
