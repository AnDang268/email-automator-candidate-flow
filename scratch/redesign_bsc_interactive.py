import re

file_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace return statement block
split_marker = '  const perspectives = ["Tài chính", "Khách hàng", "Quy trình nội bộ", "Học hỏi & Phát triển"];'

parts = content.split(split_marker)
if len(parts) != 2:
    print(f"Error: Split marker not found or found multiple times. Count: {len(parts)}")
    exit(1)

new_return_block = """

  return (
    <div className={`space-y-6 transition-all duration-300 min-h-screen bg-background p-6 rounded-2xl border border-border shadow-sm text-foreground ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12 bg-background" 
        : ""
    }`}>
      
      {/* Filters & Control bar with perfectly aligned inputs & buttons */}
      <div className="card-executive p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl">
        <div className="flex items-center gap-3 text-left">
          <img 
            src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png" 
            alt="Kiên Thanh Tín Logo" 
            className="h-8 w-8 object-contain rounded-lg border border-border p-0.5 bg-surface shadow-sm"
          />
          <div className="hidden lg:flex flex-col text-left mr-2 font-heading">
            <span className="text-[10px] font-bold tracking-wider text-primary uppercase">Kiên Thanh Tín</span>
            <span className="text-[8px] text-muted-foreground font-medium font-sans">BSC & KPI Dashboard</span>
          </div>
        </div>

        <div className="flex bg-surface-2 p-1 rounded-lg border border-border w-fit text-left h-9 items-center font-heading">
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
            Bảng điểm BSC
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

        {/* Aligned Top-Right Controls */}
        <div className="flex flex-wrap items-end gap-3 justify-end font-heading">
          {activeView === "scorecard" && (
            <div className="flex flex-col text-left">
              <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider mb-1">Cấp báo cáo</span>
              <select 
                value={selectedDept} 
                onChange={(e) => setSelectedDept(e.target.value as any)} 
                className="bg-surface text-foreground border border-input rounded-lg h-9 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
              >
                <option value="IT">Phòng IT (Mục tiêu IT)</option>
                <option value="CTY">Công ty (Mục tiêu Chung)</option>
              </select>
            </div>
          )}
          
          <div className="flex flex-col text-left">
            <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider mb-1">Năm báo cáo</span>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg h-9 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
            >
              <option value="2025">Năm 2025</option>
              <option value="2026">Năm 2026</option>
              <option value="2027">Năm 2027</option>
              <option value="2028">Năm 2028</option>
            </select>
          </div>

          <div className="flex flex-col text-left">
            <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider mb-1">Kỳ báo cáo</span>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)} 
              className="bg-surface text-foreground border border-input rounded-lg h-9 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
              <option value="YEAR">Cả năm (YEAR)</option>
            </select>
          </div>

          {selectedDept === "IT" && (
            <button 
              type="button"
              disabled={syncMutation.isPending}
              onClick={() => syncMutation.mutate()}
              className="flex items-center gap-1.5 h-9 px-4 text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-lg shadow-sm cursor-pointer transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed font-heading"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`} />
              {syncMutation.isPending ? "Đang lưu..." : "Lưu tiến độ"}
            </button>
          )}

          {/* Presentation Mode Button */}
          <button 
            type="button"
            onClick={() => setPresentationMode(!presentationMode)}
            className="flex items-center gap-1.5 h-9 px-4 text-xs font-bold bg-surface hover:bg-surface-2 text-accent border border-border rounded-lg shadow-sm cursor-pointer transition-colors focus:outline-none"
          >
            {presentationMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {presentationMode ? "Thoát trình chiếu" : "Trình chiếu TV"}
          </button>
        </div>
      </div>

      {activeView === "scorecard" ? (
        // ==========================================
        // VIEW 1: BẢNG ĐIỂM BSC
        // ==========================================
        <div className={`space-y-6 animate-in fade-in duration-300 ${presentationMode ? "scale-[1.03] origin-top" : ""}`}>
          
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-heading">
            <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="text-left">
                  <p className="eyebrow">Điểm tổng BSC</p>
                  <h3 className="text-3xl font-bold text-primary mt-1.5 num">
                    {scorecardResult.bscTotalScore.toFixed(2)}%
                  </h3>
                  <p className="text-xs text-muted-foreground mt-2 font-medium font-sans">Tính theo tổng tỷ trọng KPI ({selectedDept === "IT" ? "100" : "90"}%)</p>
                </div>
                <div className="h-12 w-12 rounded-xl border border-border flex items-center justify-center font-bold text-primary bg-primary-soft text-xs shadow-sm">
                  {selectedDept}
                </div>
              </div>
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
            </div>

            <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="text-left font-sans">
                  <p className="eyebrow">Trạng thái hoàn thành</p>
                  <h3 className="text-xl font-bold mt-2 text-primary flex items-center gap-2 font-heading">
                    <span className={`h-2.5 w-2.5 rounded-full ${
                      scorecardResult.ragLabel === "Đạt yêu cầu" ? "bg-emerald-500" : 
                      scorecardResult.ragLabel === "Cảnh báo" ? "bg-amber-500" : "bg-rose-500"
                    }`} />
                    {scorecardResult.ragLabel}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-2 font-medium">Đánh giá theo % hoàn thành trung bình</p>
                </div>
                <div className={`px-2.5 py-1 rounded-md text-[10px] font-bold border shadow-sm ${
                  scorecardResult.ragLabel === "Đạt yêu cầu" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : 
                  scorecardResult.ragLabel === "Cảnh báo" ? "bg-amber-500/10 text-amber-600 border-amber-500/20" : "bg-rose-500/10 text-rose-600 border-rose-500/20"
                }`}>
                  RAG
                </div>
              </div>
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
            </div>

            <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="text-left">
                  <p className="eyebrow">Tiến độ công việc</p>
                  <h3 className="text-3xl font-bold text-accent mt-1.5 num">
                    {scorecardResult.avgTaskProgress}%
                  </h3>
                  <p className="text-xs text-muted-foreground mt-2 font-medium font-sans">
                    {scorecardResult.completedTasks} / {scorecardResult.totalTasks} nhiệm vụ hoàn thành
                  </p>
                </div>
                <div className="p-3 bg-accent-soft text-accent rounded-xl border border-border shadow-sm">
                  <ClipboardCheck className="h-5 w-5" />
                </div>
              </div>
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
            </div>
          </div>

          {/* Table Card */}
          <div className="card-executive bg-surface border border-border shadow-sm overflow-hidden rounded-xl text-left">
            <div className="bg-surface-2 border-b border-border py-4 px-6 flex flex-row items-center justify-between">
              <div className="text-left font-heading">
                <h3 className="text-sm font-bold text-primary flex items-center gap-2">
                  <Activity className="h-4.5 w-4.5 text-accent" />
                  Mục tiêu & Chỉ số BSC
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5 font-sans">
                  Kỳ {selectedPeriod === "YEAR" ? "Cả năm" : selectedPeriod} / Năm {selectedYear} • {selectedDept === "IT" ? "Phòng Công nghệ thông tin" : "Ban Giám đốc"}
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className={`w-full text-left border-collapse ${presentationMode ? "text-sm" : "text-xs"}`}>
                <thead>
                  <tr className="bg-surface-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-border">
                    <th className="px-4 py-3 w-28">Viễn cảnh</th>
                    <th className="px-4 py-3">Mục tiêu & Chỉ số</th>
                    <th className="px-4 py-3 w-20 text-center">Tỷ trọng</th>
                    <th className="px-4 py-3 w-28 text-center">Chỉ tiêu</th>
                    <th className="px-4 py-3 w-48 text-center">Tiến độ thực tế</th>
                    <th className="px-4 py-3 w-24 text-center">% Đạt</th>
                    <th className="px-4 py-3 w-24 text-center">Điểm quy đổi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-xs text-foreground font-semibold font-sans">
                  {scorecardResult.items.map((kpi: any) => {
                    const hasTasks = selectedDept === "IT" && localTasks.some(t => t.kpiId === kpi.id);
                    const kpiTasks = localTasks.filter(t => t.kpiId === kpi.id);
                    const isExpanded = expandedKpi === kpi.id;

                    // A KPI's tasks are considered 'future plan' if selectedPeriod is not Q1 and all tasks are 0% progress
                    const isFuturePlan = selectedPeriod !== "Q1" && kpiTasks.length > 0 && kpiTasks.every(t => t.progress === 0);

                    return (
                      <>
                        <tr key={kpi.id} className="hover:bg-muted/40 border-b border-border transition-colors">
                          <td className="px-4 py-4 font-bold text-muted-foreground border-r border-border align-top text-left">
                            {kpi.perspective}
                          </td>
                          <td className="px-4 py-4 align-top text-left">
                            <div className="font-bold text-primary font-heading">{kpi.objective}</div>
                            <div className="text-[11px] text-foreground mt-1 leading-relaxed font-semibold">
                              {kpi.name}
                              {kpi.evidence && kpi.evidence.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => openLightbox(kpi.name, kpi.evidence, 0)}
                                  className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-accent-soft text-accent border border-border hover:bg-muted text-[9px] font-bold transition-all shadow-sm cursor-pointer"
                                >
                                  <ImageIcon className="h-2.5 w-2.5" />
                                  {kpi.evidence.length} bằng chứng
                                </button>
                              )}
                            </div>
                            <div className="text-[10px] text-muted-foreground mt-1.5 font-mono italic font-bold">Công thức: {kpi.formula}</div>
                          </td>
                          <td className="px-4 py-4 text-center font-bold text-primary align-top bg-surface-2/65">
                            {(kpi.weight * 100).toFixed(0)}%
                          </td>
                          <td className="px-4 py-4 text-center font-semibold text-muted-foreground align-top">
                            {kpi.targetText}
                          </td>
                          <td className="px-4 py-4 text-center align-top">
                            {kpi.id === "it-kpi-1" && selectedDept === "IT" ? (
                              <div 
                                onDoubleClick={() => window.open('/budget', '_blank')} 
                                className="space-y-1 cursor-pointer select-none text-left bg-surface border border-border p-2.5 rounded-xl hover:bg-surface-2/60 transition-colors shadow-sm" 
                                title="Đúp chuột để xem chi tiết Ngân sách IT"
                              >
                                <div className="flex justify-between text-[10px] text-muted-foreground font-bold">
                                  <span>Thực chi: {budgetData ? (budgetData.actualSpent / 1000000).toFixed(1) : "0"}M / {budgetData ? (budgetData.totalPlanned / 1000000).toFixed(1) : "0"}M</span>
                                  <span className="text-accent font-bold">{budgetData?.disbursementRate}%</span>
                                </div>
                                <Progress value={budgetData?.disbursementRate || 0} className="h-1.5 bg-muted border border-border rounded-full [&>div]:bg-accent" />
                                <div className="text-[9px] text-emerald-600 flex items-center gap-1 mt-1 font-semibold">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600 animate-pulse" />
                                  Vượt chi: {budgetData ? ((budgetData.overspent / (budgetData.totalPlanned || 1)) * 100).toFixed(2) : "0"}% / 5% (Đạt)
                                </div>
                              </div>
                            ) : hasTasks ? (
                              <button 
                                type="button"
                                onClick={() => setExpandedKpi(isExpanded ? null : kpi.id)}
                                className="flex items-center justify-between w-full h-8 px-3 border border-border text-foreground text-xs font-semibold rounded-lg bg-surface hover:bg-surface-2 transition-colors cursor-pointer focus:outline-none shadow-sm"
                              >
                                <span>
                                  {isFuturePlan 
                                    ? `0/${kpiTasks.length} Tasks (Kế hoạch)` 
                                    : `${kpiTasks.filter(t => t.progress === 100).length}/${kpiTasks.length} Tasks (${Math.round(kpi.pct || 0)}%)`
                                  }
                                </span>
                                {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                              </button>
                            ) : (
                              <div className="flex items-center justify-center">
                                <div className="flex items-center bg-surface border border-border rounded-lg px-2.5 py-1.5 shadow-sm">
                                  <span className="text-[10px] font-semibold text-muted-foreground mr-1">Nhập:</span>
                                  <input 
                                    type="text" 
                                    value={manualScores[kpi.id]?.actual ?? ""}
                                    onChange={(e) => {
                                      const val = e.target.value ? parseFloat(e.target.value) : null;
                                      setManualScores(prev => ({
                                        ...prev,
                                        [kpi.id]: { ...prev[kpi.id], actual: val }
                                      }));
                                    }}
                                    className="w-10 h-6 text-center bg-surface text-foreground border border-input rounded font-bold text-xs focus:outline-none focus:border-accent" 
                                    placeholder="-" 
                                  />
                                  <span className="text-[9px] text-muted-foreground font-mono font-bold ml-1.5">{kpi.unit}</span>
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 text-center font-bold align-top">
                            {isFuturePlan ? (
                              <span className="text-muted-foreground font-bold bg-surface-2 px-2 py-0.5 rounded border border-border text-[10px] shadow-sm uppercase tracking-wide">Kế hoạch</span>
                            ) : kpi.pct !== null ? (
                              <span className={kpi.pct >= 95 ? "text-emerald-600" : kpi.pct >= 80 ? "text-amber-500" : "text-rose-500"}>
                                {kpi.pct.toFixed(1)}%
                              </span>
                            ) : (
                              <span className="text-muted-foreground font-medium">-</span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-center font-bold text-accent align-top bg-surface-2/65">
                            {isFuturePlan ? (
                              <span className="text-muted-foreground font-medium">-</span>
                            ) : kpi.pct !== null ? (
                              `${kpi.score.toFixed(2)}%`
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>

                        {/* Expanded Tasks Rows */}
                        {hasTasks && isExpanded && (
                          <tr className="bg-surface-2/30 border-t border-b border-border">
                            <td colSpan={7} className="p-4">
                              <div className="bg-surface border border-border rounded-xl p-4 space-y-3 shadow-sm">
                                <h4 className="text-xs font-bold text-primary uppercase tracking-widest flex items-center gap-1.5 text-left mb-1 font-heading">
                                  <FolderGit2 className="h-4 w-4 text-accent" />
                                  Kế hoạch hành động chi tiết:
                                </h4>
                                <div className="divide-y divide-border space-y-4">
                                  {kpiTasks.map((task) => (
                                    <div key={task.id} className="pt-3 first:pt-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                      <div className="flex-1 space-y-1 text-left">
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs font-bold text-primary bg-primary-soft border border-border rounded px-1.5 py-0.5 font-mono">[{task.code}]</span>
                                          <span className="font-semibold text-foreground text-sm font-sans">{task.title}</span>
                                          <Badge 
                                            variant="outline" 
                                            className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                                              task.progress === 100 
                                                ? "bg-success-soft text-success border-success-soft/30" 
                                                : task.progress > 0 
                                                  ? "bg-warning-soft text-warning border-warning-soft/30" 
                                                  : "bg-surface-2 text-muted-foreground border-border"
                                            }`}
                                          >
                                            {task.progress === 100 ? "COMPLETED" : task.progress > 0 ? "IN_PROGRESS" : "PLAN"}
                                          </Badge>
                                        </div>
                                        <div className="text-xs text-muted-foreground font-sans">
                                          <strong className="text-primary font-heading">Đầu ra:</strong> {task.deliverable}
                                        </div>
                                      </div>
                                      
                                      <div className="flex items-center space-x-3 w-60">
                                        <Slider 
                                          value={[task.progress]} 
                                          min={0} 
                                          max={100} 
                                          step={5} 
                                          onValueChange={(vals) => handleTaskProgressChange(task.id, vals[0])}
                                          onValueCommit={(vals) => handleTaskProgressCommit(task.id, vals[0])}
                                          className="flex-1 accent-accent" 
                                        />
                                        <span className="text-xs font-mono font-bold text-accent w-8 text-right font-heading">
                                          {task.progress}%
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        // ==========================================
        // VIEW 2: BẢN ĐỒ CHIẾN LƯỢC IT (STRATEGIC MAP)
        // ==========================================
        <div className="space-y-6 animate-in fade-in duration-300">
          
          <div className="bg-surface-2 border border-border p-4 rounded-xl flex items-start space-x-3 text-left">
            <HelpCircle className="h-5 w-5 text-accent mt-0.5" />
            <div>
              <h4 className="font-bold text-primary text-sm font-heading">Hướng dẫn tương tác:</h4>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed font-sans font-semibold">
                Nhấp chọn bất kỳ **Mục tiêu Công ty (Cột Trái)** hoặc **KPI của IT (Cột Phải)**. 
                Hệ thống sẽ tự động vẽ đường liên kết chiến lược phát sáng và thuyết minh chi tiết sự tương tác điểm số ở bảng bên dưới.
              </p>
            </div>
          </div>

          <div 
            ref={mapContainerRef} 
            className="relative bg-surface-2 rounded-3xl border border-border p-8 overflow-hidden shadow-sm"
          >
            <svg className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
              <defs>
                <linearGradient id="line-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              {mapPaths.map((path, idx) => (
                <path 
                  key={idx} 
                  d={path.d} 
                  className="stroke-[url(#line-gradient)] stroke-[3px] fill-none"
                  style={{
                    strokeDasharray: "6,4",
                    animation: "dash 1.5s linear infinite",
                    filter: "drop-shadow(0 0 5px rgba(59, 130, 246, 0.6))"
                  }}
                />
              ))}
            </svg>

            <style>{`
              @keyframes dash {
                to {
                  stroke-dashoffset: -20;
                }
              }
            `}</style>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-32 relative z-20 font-heading">
              
              {/* Left Column: All 12 Corporate Goals displayed in sequential order */}
              <div className="space-y-6">
                <h3 className="text-base font-bold text-primary flex items-center gap-2 pb-3 border-b border-border text-left">
                  <Building2 className="text-accent h-5 w-5" />
                  BSC Cấp Công ty
                </h3>

                <div className="space-y-6 text-left">
                  {perspectives.map((pers) => {
                    const nodes = COMPANY_MAP_NODES.filter(n => n.perspective === pers);
                    const colorClass = pers === "Tài chính" ? "text-emerald-600" :
                                       pers === "Khách hàng" ? "text-accent" :
                                       pers === "Quy trình nội bộ" ? "text-violet-600" : "text-amber-500";
                    return (
                      <div key={pers} className="space-y-2">
                        <span className={`text-[9px] font-bold tracking-wider uppercase ${colorClass}`}>{pers}</span>
                        <div className="grid grid-cols-1 gap-2.5 font-sans">
                          {nodes.map((node) => {
                            const isClickable = node.hasLink;
                            const isSelected = selectedMapNode === node.id;
                            return (
                              <div 
                                key={node.id}
                                id={`card-${node.id}`}
                                onClick={() => isClickable && setSelectedMapNode(selectedMapNode === node.id ? null : node.id)}
                                className={`p-3 rounded-xl transition-all border text-left ${
                                  !isClickable 
                                    ? "bg-muted/30 border-border text-muted-foreground opacity-40 cursor-default" 
                                    : isSelected 
                                      ? "bg-accent-soft border-2 border-accent shadow-md shadow-accent/10 scale-[1.01] cursor-pointer" 
                                      : "bg-surface border border-border hover:border-accent hover:shadow-md cursor-pointer text-foreground hover:bg-surface-2/60"
                                }`}
                              >
                                <h4 className={`font-bold text-xs font-heading ${!isClickable ? "text-muted-foreground" : "text-primary"}`}>{node.name}</h4>
                                <p className={`text-[10px] mt-1 ${!isClickable ? "text-muted-foreground/60" : "text-muted-foreground font-semibold"}`}>Chỉ tiêu: {node.target}</p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: IT KPIs */}
              <div className="space-y-6">
                <h3 className="text-base font-bold text-primary flex items-center gap-2 pb-3 border-b border-border text-left">
                  <Cpu className="text-accent h-5 w-5" />
                  KPI & Hành động IT
                </h3>

                <div className="space-y-4 text-left font-sans">
                  {activeKpis.map((kpi: any) => (
                    <div 
                      key={kpi.id}
                      id={`card-${kpi.id}`}
                      onClick={() => setSelectedMapNode(selectedMapNode === kpi.id ? null : kpi.id)}
                      className={`p-4 rounded-xl cursor-pointer transition-all border text-left ${
                        selectedMapNode === kpi.id 
                          ? "bg-accent-soft border-2 border-accent shadow-md shadow-accent/10 scale-[1.01]" 
                          : "bg-surface border border-border hover:border-accent hover:shadow-md hover:bg-surface-2/60"
                      }`}
                    >
                      <h4 className="font-bold text-primary text-xs font-heading">{kpi.id.toUpperCase().replace("-KPI-", "-")}: {kpi.objective}</h4>
                      <p className="text-[10px] text-muted-foreground mt-1.5 font-semibold">Trọng số: {(kpi.weight * 100).toFixed(0)}% {kpi.id === "it-kpi-1" && "| *Double click để xem chi tiết"}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>

          {/* Explanation panel */}
          <div className="card-executive p-6 bg-surface border border-border rounded-xl text-left shadow-sm">
            <div className="pb-3 border-b border-border flex items-center gap-2">
              <FileText className="h-4.5 w-4.5 text-accent" />
              <h3 className="text-sm font-bold text-primary font-heading">
                Thuyết minh liên kết chiến lược
              </h3>
            </div>
            <div className="pt-4 text-left font-sans">
              {selectedMapNode && activeMappings[selectedMapNode] ? (
                <div className="space-y-2">
                  <h5 className="font-bold text-accent text-sm font-heading">
                    {activeMappings[selectedMapNode].title}
                  </h5>
                  <p className="text-xs text-muted-foreground leading-relaxed font-semibold">
                    {activeMappings[selectedMapNode].desc}
                  </p>
                  <div 
                    className="text-xs text-foreground pt-2 border-t border-border leading-relaxed font-semibold"
                    dangerouslySetInnerHTML={{
                      __html: activeMappings[selectedMapNode].explanation
                    }}
                  />
                </div>
              ) : (
                <div className="text-xs text-muted-foreground italic py-4 text-center">
                  Vui lòng bấm chọn một mục tiêu ở bản đồ phía trên để xem chi tiết lý trình và mối quan hệ đóng góp giữa Công ty và Phòng IT.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for evidence viewing */}
      {lightboxOpen && lightboxEvidences.length > 0 && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-955/95 backdrop-blur-md animate-in fade-in duration-200">
          {/* Top Control Bar */}
          <div className="absolute top-0 inset-x-0 h-16 flex items-center justify-between px-6 bg-gradient-to-b from-slate-900/80 to-transparent">
            <div className="text-left font-heading">
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest font-sans">Thư viện minh chứng KPI</span>
              <h4 className="text-sm font-bold text-slate-100">{lightboxKpiName}</h4>
            </div>
            <button
              onClick={() => setLightboxOpen(false)}
              className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Main Content Area */}
          <div className="w-full max-w-5xl px-4 flex flex-col items-center justify-center gap-4 mt-12">
            <div className="relative w-full aspect-video md:aspect-[21/9] bg-slate-955/40 rounded-2xl border border-slate-800/80 overflow-hidden flex items-center justify-center shadow-2xl">
              <img
                src={lightboxEvidences[activeEvIdx].src}
                alt={lightboxEvidences[activeEvIdx].caption}
                className="max-w-full max-h-full object-contain"
              />

              {/* Prev / Next controls */}
              {lightboxEvidences.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveEvIdx(prev => (prev === 0 ? lightboxEvidences.length - 1 : prev - 1))}
                    className="absolute left-4 p-3 rounded-full bg-slate-900/80 border border-slate-800/80 text-slate-400 hover:text-slate-100 hover:bg-slate-800/90 transition-all cursor-pointer z-20"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    onClick={() => setActiveEvIdx(prev => (prev === lightboxEvidences.length - 1 ? 0 : prev + 1))}
                    className="absolute right-4 p-3 rounded-full bg-slate-900/80 border border-slate-800/80 text-slate-400 hover:text-slate-100 hover:bg-slate-800/90 transition-all cursor-pointer z-20"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            {/* Evidence Metadata & Caption */}
            <div className="w-full max-w-2xl text-center space-y-2">
              <p className="text-slate-200 text-sm font-semibold leading-relaxed font-sans">
                {lightboxEvidences[activeEvIdx].caption}
              </p>
              <div className="flex justify-center items-center gap-4 text-xs text-slate-500 font-sans">
                <span className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-blue-450" />
                  {lightboxEvidences[activeEvIdx].author}
                </span>
                <span className="h-3 w-px bg-slate-850" />
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-blue-450" />
                  {lightboxEvidences[activeEvIdx].date}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Thumbnail Strip Indicator */}
          {lightboxEvidences.length > 1 && (
            <div className="absolute bottom-6 flex justify-center gap-2 max-w-full overflow-x-auto px-4 py-2 bg-slate-900/30 border border-slate-800/50 backdrop-blur rounded-2xl">
              {lightboxEvidences.map((ev, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveEvIdx(idx)}
                  className={`h-12 w-20 rounded-lg overflow-hidden border transition-all cursor-pointer flex-shrink-0 ${
                    idx === activeEvIdx
                      ? "border-blue-500 ring-2 ring-blue-500/20 opacity-100 scale-105"
                      : "border-slate-800 opacity-50 hover:opacity-100"
                  }`}
                >
                  <img src={ev.src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
"""

parts[1] = new_return_block
new_content = parts[0] + split_marker + parts[1]

with open(file_path, "w", encoding="utf-8") as f:
    f.write(new_content)

print("BscInteractiveDashboard.tsx redesigned successfully to Light Theme!")
