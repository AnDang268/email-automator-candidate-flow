import os

# 1. Update BscInteractiveDashboard.tsx
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"
with open(bsc_path, "r", encoding="utf-8") as f:
    bsc = f.read()

# Replace top-[142px] with inline style
bsc = bsc.replace(
    'className="card-executive p-3.5 flex flex-wrap items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl sticky top-[142px] z-30 shadow-sm backdrop-blur-md"',
    'className="card-executive p-3.5 flex flex-wrap items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl sticky z-30 shadow-sm backdrop-blur-md" style={{ top: presentationMode ? "2rem" : "108px" }}'
)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(bsc)

print("Updated BscInteractiveDashboard.tsx sticky style successfully!")


# 2. Update QuarterlyDashboard.tsx
qd_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(qd_path, "r", encoding="utf-8") as f:
    qd = f.read()

# Replace top-[142px] with inline style
qd = qd.replace(
    'className="card-executive p-3.5 flex flex-wrap items-center gap-6 text-foreground bg-surface border border-border rounded-xl sticky top-[142px] z-30 shadow-sm backdrop-blur-md"',
    'className="card-executive p-3.5 flex flex-wrap items-center gap-6 text-foreground bg-surface border border-border rounded-xl sticky z-30 shadow-sm backdrop-blur-md" style={{ top: presentationMode ? "2rem" : "108px" }}'
)

with open(qd_path, "w", encoding="utf-8") as f:
    f.write(qd)

print("Updated QuarterlyDashboard.tsx sticky style successfully!")
