import os

# 1. Update BODReport.tsx
bod_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BODReport.tsx"

with open(bod_path, "r", encoding="utf-8") as f:
    bod_content = f.read()

# Modify imports in BODReport.tsx
old_bod_imports = '''import { 
  BarChart3, 
  FileText, 
  History, 
  Plus, 
  LayoutDashboard, 
  ClipboardCheck,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  Users
} from "lucide-react";'''

new_bod_imports = '''import { 
  BarChart3, 
  FileText, 
  History, 
  Plus, 
  LayoutDashboard, 
  ClipboardCheck,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  Users,
  Search,
  Download
} from "lucide-react";'''

bod_content = bod_content.replace(old_bod_imports, new_bod_imports)

# Modify state definitions and return block in BODReport.tsx
old_bod_state_marker = '''  const { profile } = useAuth();
  const { can } = usePermissions();
  const [activeTab, setActiveTab] = useState("bsc");
  const { t } = useTranslation();

  // Determine available tabs based on permissions
  const showDashboard = can.viewBODReport() || can.manageBODFeedback();
  const showManagerView = can.addBODReport() || can.editBODReport();

  return (
    <ResponsiveContainer>
      <div className="flex flex-col space-y-6">
        <PageHeader 
          title={t('reports.bodTitle')} 
          description={t('reports.bodDesc')}
          icon={<BarChart3 className="h-8 w-8 text-purple-600" />}
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 lg:w-[550px]">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4" />
              {t('reports.overview')}
            </TabsTrigger>
            <TabsTrigger value="bsc" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Bản đồ BSC & KPI
            </TabsTrigger>
            <TabsTrigger value="manage" className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4" />
              {t('reports.manage')}
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              {t('reports.history')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-6">
            {showDashboard ? (
              <QuarterlyDashboard />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                <h3 className="text-xl font-semibold">{t('reports.restrictedAccess')}</h3>
                <p className="text-muted-foreground mt-2">{t('reports.restrictedBODDesc')}</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="bsc" className="mt-6">
            <BscInteractiveDashboard />
          </TabsContent>'''

new_bod_state_marker = '''  const { profile } = useAuth();
  const { can } = usePermissions();
  const [activeTab, setActiveTab] = useState("bsc");
  const { t } = useTranslation();
  
  // Sticky search & control states (shared with child dashboards)
  const [searchQuery, setSearchQuery] = useState("");
  const [presentationMode, setPresentationMode] = useState(false);
  const [exportTrigger, setExportTrigger] = useState(0);

  // Determine available tabs based on permissions
  const showDashboard = can.viewBODReport() || can.manageBODFeedback();
  const showManagerView = can.addBODReport() || can.editBODReport();

  return (
    <ResponsiveContainer className="max-w-7xl">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        
        {/* Sticky Header & Tabs Container (Hides in full-screen TV presentation mode) */}
        {!presentationMode && (
          <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm pt-6 pb-4 border-b border-border space-y-4 text-left">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest block font-sans">
                  EXECUTIVE REPORTING
                </span>
                <h1 className="text-2xl font-black text-primary tracking-tight font-heading uppercase">
                  Báo cáo Quý — BSC & KPI Phòng IT
                </h1>
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                {/* Search Input */}
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm KPI, chỉ số, phòng ban..."
                    className="pl-9 pr-4 h-10 w-full bg-surface border border-border rounded-lg text-sm focus:border-accent focus:outline-none"
                  />
                </div>

                {/* Export Button */}
                <button
                  type="button"
                  onClick={() => setExportTrigger(prev => prev + 1)}
                  className="inline-flex items-center gap-2 rounded-lg bg-surface border border-border text-foreground hover:bg-surface-2 px-4 h-10 text-sm font-semibold shadow-sm cursor-pointer font-heading transition-colors"
                >
                  <Download className="h-4 w-4" />
                  Xuất báo cáo
                </button>

                {/* Presentation Mode Button */}
                <button 
                  type="button"
                  onClick={() => setPresentationMode(true)}
                  className="inline-flex items-center gap-2 rounded-lg gradient-navy text-primary-foreground px-4 h-10 text-sm font-medium shadow-sm hover:opacity-95 cursor-pointer font-heading transition-opacity"
                >
                  <TrendingUp className="h-4 w-4" />
                  Trình chiếu TV
                </button>
              </div>
            </div>

            <TabsList className="grid w-full grid-cols-4 lg:w-[550px]">
              <TabsTrigger value="dashboard" className="flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4" />
                {t('reports.overview')}
              </TabsTrigger>
              <TabsTrigger value="bsc" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Bản đồ BSC & KPI
              </TabsTrigger>
              <TabsTrigger value="manage" className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4" />
                {t('reports.manage')}
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <History className="h-4 w-4" />
                {t('reports.history')}
              </TabsTrigger>
            </TabsList>
          </div>
        )}

        <div className="pt-6">
          <TabsContent value="dashboard" className="mt-0">
            {showDashboard ? (
              <QuarterlyDashboard 
                searchQuery={searchQuery}
                presentationMode={presentationMode}
                setPresentationMode={setPresentationMode}
                exportTrigger={exportTrigger}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-xl border border-slate-200">
                <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                <h3 className="text-xl font-semibold">{t('reports.restrictedAccess')}</h3>
                <p className="text-muted-foreground mt-2">{t('reports.restrictedBODDesc')}</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="bsc" className="mt-0">
            <BscInteractiveDashboard 
              searchQuery={searchQuery}
              presentationMode={presentationMode}
              setPresentationMode={setPresentationMode}
              exportTrigger={exportTrigger}
            />
          </TabsContent>'''

bod_content = bod_content.replace(old_bod_state_marker, new_bod_state_marker)

with open(bod_path, "w", encoding="utf-8") as f:
    f.write(bod_content)

print("Updated BODReport.tsx successfully!")


# 2. Update QuarterlyDashboard.tsx
q_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"

with open(q_path, "r", encoding="utf-8") as f:
    q_content = f.read()

# Update component declaration to accept props
old_q_decl = 'const QuarterlyDashboardContent = () => {'
new_q_decl = '''interface QuarterlyDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportTrigger?: number;
}

const QuarterlyDashboardContent = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportTrigger = 0
}: QuarterlyDashboardProps) => {'''

q_content = q_content.replace(old_q_decl, new_q_decl)

# Update states (use prop instead of local states)
q_content = q_content.replace('  const [presentationMode, setPresentationMode] = useState(false);', '// presentationMode passed from props')

# Add useEffect for export trigger in QuarterlyDashboardContent
q_effect_code = '''  // Listen to parent PDF export trigger
  useEffect(() => {
    if (exportTrigger > 0) {
      handlePdfExport();
    }
  }, [exportTrigger]);'''

q_content = q_content.replace('  // ESC key to exit presentation mode', q_effect_code + '\n  // ESC key to exit presentation mode')

# Redesign control bar to be sticky and minimal
old_q_control_bar = '''      {/* Control bar for quarterly reporting presentation */}
      <div className="card-executive p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl">
        <div className="flex items-center gap-3 text-left font-heading">
          <img 
            src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png" 
            alt="Kiên Thanh Tín Logo" 
            className="h-9 w-9 object-contain rounded-lg border border-border p-0.5 bg-surface shadow-sm"
          />
          <div>
            <p className="eyebrow">Executive Reporting</p>
            <h1 className="font-display text-lg font-semibold leading-tight text-primary">
              Báo cáo Quý — BSC & KPI Phòng IT
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-left font-heading">
            <span className="eyebrow block mb-0.5">Năm báo cáo</span>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm"
            >
              <option value="2025">Năm 2025</option>
              <option value="2026">Năm 2026</option>
              <option value="2027">Năm 2027</option>
              <option value="2028">Năm 2028</option>
            </select>
          </div>

          <div className="text-left font-heading">
            <span className="eyebrow block mb-0.5">Kỳ báo cáo</span>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
            </select>
          </div>

          {/* Presentation Mode Button */}
          <button 
            type="button"
            onClick={() => setPresentationMode(!presentationMode)}
            className="inline-flex items-center gap-2 rounded-lg gradient-navy text-primary-foreground px-4 h-10 text-sm font-medium shadow-sm hover:opacity-95 cursor-pointer font-heading"
          >
            {presentationMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {presentationMode ? "Thoát trình chiếu" : "Trình chiếu TV"}
          </button>
        </div>
      </div>'''

new_q_control_bar = '''{/* Sticky minimal Filter Bar */}
      <div className="card-executive p-3.5 flex flex-wrap items-center gap-6 text-foreground bg-surface/90 border border-border rounded-xl sticky top-[136px] z-30 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-1.5 font-heading">
          <span className="eyebrow block">BỘ LỌC TỔNG QUAN:</span>
        </div>
        
        <div className="flex items-center gap-6 font-heading">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Năm báo cáo:</span>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm"
            >
              <option value="2025">Năm 2025</option>
              <option value="2026">Năm 2026</option>
              <option value="2027">Năm 2027</option>
              <option value="2028">Năm 2028</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Kỳ báo cáo:</span>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
            </select>
          </div>
        </div>
      </div>'''

q_content = q_content.replace(old_q_control_bar, new_q_control_bar)

with open(q_path, "w", encoding="utf-8") as f:
    f.write(q_content)

print("Updated QuarterlyDashboard.tsx successfully!")


# 3. Update BscInteractiveDashboard.tsx
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"

with open(bsc_path, "r", encoding="utf-8") as f:
    bsc_content = f.read()

# Update component declaration to accept props
old_bsc_decl = 'export const BscInteractiveDashboard = () => {'
new_bsc_decl = '''interface BscDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportTrigger?: number;
}

export const BscInteractiveDashboard = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportTrigger = 0
}: BscDashboardProps) => {'''

bsc_content = bsc_content.replace(old_bsc_decl, new_bsc_decl)

# Update states (use prop instead of local states)
bsc_content = bsc_content.replace('  const [presentationMode, setPresentationMode] = useState(false);', '// presentationMode passed from props')
bsc_content = bsc_content.replace('  const [searchQuery, setSearchQuery] = useState("");', '// searchQuery passed from props')

# Add useEffect for export trigger in BscInteractiveDashboard
bsc_effect_code = '''  // Listen to parent PDF export trigger
  useEffect(() => {
    if (exportTrigger > 0) {
      handlePdfExport();
    }
  }, [exportTrigger]);'''

bsc_content = bsc_content.replace('  // Lightbox Modal state', bsc_effect_code + '\n  // Lightbox Modal state')

# Redesign control bar to be sticky and minimal
old_bsc_control_bar = '''      {/* Control bar for Bsc interactive dashboard */}
      <div className="card-executive p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl">
        <div className="flex items-center gap-3 text-left font-heading">
          <img 
            src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png" 
            alt="Kiên Thanh Tín Logo" 
            className="h-9 w-9 object-contain rounded-lg border border-border p-0.5 bg-surface shadow-sm"
          />
          <div>
            <p className="eyebrow">Executive Reporting</p>
            <h1 className="font-display text-lg font-semibold leading-tight text-primary">
              Báo cáo Quý — BSC & KPI Phòng IT
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-left font-heading">
            <span className="eyebrow block mb-0.5">Năm báo cáo</span>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm"
            >
              <option value="2025">Năm 2025</option>
              <option value="2026">Năm 2026</option>
              <option value="2027">Năm 2027</option>
              <option value="2028">Năm 2028</option>
            </select>
          </div>

          <div className="text-left font-heading">
            <span className="eyebrow block mb-0.5">Kỳ báo cáo</span>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
            </select>
          </div>

          {/* Presentation Mode Button */}
          <button 
            type="button"
            onClick={() => setPresentationMode(!presentationMode)}
            className="inline-flex items-center gap-2 rounded-lg gradient-navy text-primary-foreground px-4 h-10 text-sm font-medium shadow-sm hover:opacity-95 cursor-pointer font-heading"
          >
            {presentationMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {presentationMode ? "Thoát trình chiếu" : "Trình chiếu TV"}
          </button>
        </div>
      </div>'''

new_bsc_control_bar = '''{/* Sticky Filter Bar (departmental and period filters) */}
      <div className="card-executive p-3 flex flex-wrap items-center justify-between gap-4 text-foreground bg-surface/90 border border-border rounded-xl sticky top-[136px] z-30 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-2">
          {/* View Toggle Buttons */}
          <button 
            type="button"
            onClick={() => setActiveView("scorecard")}
            className={`text-xs font-semibold px-4 py-1.5 rounded-md transition-all flex items-center gap-1.5 border-none focus:outline-none h-7 cursor-pointer ${
              activeView === "scorecard" 
                ? "bg-surface text-primary border border-border shadow-sm" 
                : "text-muted-foreground hover:text-foreground bg-transparent"
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Bảng điểm KPI
          </button>
          
          <button 
            type="button"
            onClick={() => setActiveView("map")}
            className={`text-xs font-semibold px-4 py-1.5 rounded-md transition-all flex items-center gap-1.5 border-none focus:outline-none h-7 cursor-pointer ${
              activeView === "map" 
                ? "bg-surface text-primary border border-border shadow-sm" 
                : "text-muted-foreground hover:text-foreground bg-transparent"
            }`}
          >
            <FolderGit2 className="h-3.5 w-3.5" />
            Bản đồ Chiến lược
          </button>
        </div>

        <div className="flex items-center gap-4 font-heading">
          {/* Department Selection (only for scorecard view) */}
          {activeView === "scorecard" && (
            <div className="flex items-center gap-1.5 text-left">
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Cấp báo cáo:</span>
              <select 
                value={selectedDept} 
                onChange={(e) => setSelectedDept(e.target.value as any)} 
                className="bg-surface text-foreground border border-input rounded-lg h-8 px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
              >
                <option value="IT">Phòng IT</option>
                <option value="CTY">Công ty</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-left">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Năm:</span>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg h-8 px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
            >
              <option value="2025">Năm 2025</option>
              <option value="2026">Năm 2026</option>
              <option value="2027">Năm 2027</option>
              <option value="2028">Năm 2028</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-left">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Kỳ:</span>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg h-8 px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
            >
              <option value="Q1">Q1</option>
              <option value="Q2">Q2</option>
              <option value="Q3">Q3</option>
              <option value="Q4">Q4</option>
            </select>
          </div>
        </div>
      </div>'''

bsc_content = bsc_content.replace(old_bsc_control_bar, new_bsc_control_bar)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(bsc_content)

print("Updated BscInteractiveDashboard.tsx successfully!")
