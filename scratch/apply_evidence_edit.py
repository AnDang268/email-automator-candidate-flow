import os

dash_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(dash_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add ChevronDown to lucide-react imports
content = content.replace(
    "  ChevronRight, ArrowUpRight, DollarSign, Briefcase, Award, Target,",
    "  ChevronRight, ChevronDown, ArrowUpRight, DollarSign, Briefcase, Award, Target,"
)

# 2. Add expandedKpi state at the start of QuarterlyDashboardContent
content = content.replace(
    '  // State filters\n  const [selectedYear, setSelectedYear] = useState<string>("2026");\n  const [selectedPeriod, setSelectedPeriod] = useState<string>("Q2");',
    '  // State filters\n  const [selectedYear, setSelectedYear] = useState<string>("2026");\n  const [selectedPeriod, setSelectedPeriod] = useState<string>("Q2");\n  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);'
)

# 3. Add onClick handler to row header and prepend ChevronRight/ChevronDown icon
target_card_header = """              <div key={idx} className="rounded-xl border border-border bg-surface-2 p-4 transition-all hover:border-accent/40 hover:shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="rounded-md gradient-navy px-2 py-0.5 font-display text-xs font-semibold text-primary-foreground">
                      {displayId}
                    </span>"""

replacement_card_header = """              <div key={idx} className="rounded-xl border border-border bg-surface-2 p-4 transition-all hover:border-accent/40 hover:shadow-sm">
                <div 
                  className="flex flex-wrap items-center justify-between gap-3 cursor-pointer select-none" 
                  onClick={() => setExpandedKpi(expandedKpi === kpi.id ? null : kpi.id)}
                >
                  <div className="flex items-center gap-3">
                    {expandedKpi === kpi.id ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <span className="rounded-md gradient-navy px-2 py-0.5 font-display text-xs font-semibold text-primary-foreground">
                      {displayId}
                    </span>"""

content = content.replace(target_card_header, replacement_card_header)

# 4. Wrap evidence section with conditional check: expandedKpi === kpi.id
target_evidence = """                {/* Evidence Thumbnails Strip inside card-executive items */}
                {kpi.evidence && kpi.evidence.length > 0 && ("""

replacement_evidence = """                {/* Evidence Thumbnails Strip inside card-executive items */}
                {expandedKpi === kpi.id && kpi.evidence && kpi.evidence.length > 0 && ("""

content = content.replace(target_evidence, replacement_evidence)

with open(dash_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated QuarterlyDashboard.tsx collapsible evidence successfully!")
