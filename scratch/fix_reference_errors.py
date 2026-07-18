# Update QuarterlyDashboard.tsx props and signature
q_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(q_path, "r", encoding="utf-8") as f:
    q = f.read()

# 1. Update wrapper to pass props
q = q.replace(
    """export const QuarterlyDashboard = () => {
  return (
    <ErrorBoundary>
      <QuarterlyDashboardContent />
    </ErrorBoundary>
  );
};""",
    """export const QuarterlyDashboard = (props: QuarterlyDashboardProps) => {
  return (
    <ErrorBoundary>
      <QuarterlyDashboardContent {...props} />
    </ErrorBoundary>
  );
};"""
)

# 2. Update interface props
q = q.replace(
    """interface QuarterlyDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportTrigger?: number;
}""",
    """interface QuarterlyDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportPdfTrigger?: number;
  exportPptxTrigger?: number;
}"""
)

# 3. Update component signature
q = q.replace(
    """const QuarterlyDashboardContent = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportTrigger = 0
}: QuarterlyDashboardProps) => {""",
    """const QuarterlyDashboardContent = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportPdfTrigger = 0,
  exportPptxTrigger = 0
}: QuarterlyDashboardProps) => {"""
)

with open(q_path, "w", encoding="utf-8") as f:
    f.write(q)

print("Fixed QuarterlyDashboard.tsx signatures!")


# Update BscInteractiveDashboard.tsx props and signature
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"
with open(bsc_path, "r", encoding="utf-8") as f:
    bsc = f.read()

# 1. Update interface props
bsc = bsc.replace(
    """interface BscDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportTrigger?: number;
}""",
    """interface BscDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportPdfTrigger?: number;
  exportPptxTrigger?: number;
}"""
)

# 2. Update component signature
bsc = bsc.replace(
    """export const BscInteractiveDashboard = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportTrigger = 0
}: BscDashboardProps) => {""",
    """export const BscInteractiveDashboard = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportPdfTrigger = 0,
  exportPptxTrigger = 0
}: BscDashboardProps) => {"""
)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(bsc)

print("Fixed BscInteractiveDashboard.tsx signatures!")
