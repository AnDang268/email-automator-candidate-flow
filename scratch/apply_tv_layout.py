import os

# 1. Update BscInteractiveDashboard.tsx
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"

with open(bsc_path, "r", encoding="utf-8") as f:
    content = f.read()

# Locate insertion point for tvSlideIdx & tvAutoplay
marker_states = '  // Lightbox Modal state\n  const [lightboxOpen, setLightboxOpen] = useState(false);'
new_states = '''  // Lightbox Modal state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [tvSlideIdx, setTvSlideIdx] = useState(0);
  const [tvAutoplay, setTvAutoplay] = useState(true);
  const [progressKey, setProgressKey] = useState(0);

  useEffect(() => {
    if (!presentationMode || !tvAutoplay) return;
    const interval = setInterval(() => {
      setTvSlideIdx(prev => (prev + 1) % 3); // 3 slides: Scorecard, Map, Evidence
    }, 12000);
    return () => clearInterval(interval);
  }, [presentationMode, tvAutoplay]);

  useEffect(() => {
    if (tvAutoplay) {
      setProgressKey(prev => prev + 1);
    }
  }, [tvSlideIdx, tvAutoplay]);

  useEffect(() => {
    // Sync evidence active index for gallery loop
    if (presentationMode && tvSlideIdx === 2) {
      const interval = setInterval(() => {
        setActiveEvIdx(prev => prev + 1);
      }, 4000); // cycle evidence every 4s
      return () => clearInterval(interval);
    }
  }, [presentationMode, tvSlideIdx]);
'''

content = content.replace(marker_states, new_states)

# Locate insertion point for return (presentationMode) layout
marker_return = '  return (\n    <div className={`space-y-6 transition-all'
tv_layout_code = '''  // TV View layout for BscInteractiveDashboard (Samsung 75-inch, 16:9 safe frame)
  if (presentationMode) {
    const allEvidences: any[] = [];
    scorecardResult.items.forEach((k: any) => {
      if (k.evidence && k.evidence.length > 0) {
        k.evidence.forEach((ev: any) => {
          allEvidences.push({
            ...ev,
            kpiName: k.objective,
            kpiId: k.id
          });
        });
      }
    });

    return (
      <div className="fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode">
        <style>{`
          @keyframes tvTimerBar {
            from { width: 0%; }
            to { width: 100%; }
          }
          @keyframes dash {
            to {
              stroke-dashoffset: -20;
            }
          }
        `}</style>
        
        {/* TV Header */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-800">
          <div className="flex items-center gap-4">
            <img 
              src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png" 
              alt="Logo" 
              className="h-14 w-14 object-contain rounded-xl border border-slate-700 p-1 bg-slate-900 shadow-md"
            />
            <div className="text-left">
              <span className="text-[12px] font-extrabold tracking-widest text-blue-400 uppercase">KIÊN THANH TÍN</span>
              <h1 className="text-3xl font-black text-slate-100 uppercase tracking-wide">
                BẢN ĐỒ BSC & KPI PHÒNG IT
              </h1>
            </div>
          </div>

          {/* TV navigation controls */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl">
              <button 
                onClick={() => setTvSlideIdx(prev => (prev === 0 ? 2 : prev - 1))}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 border-none bg-transparent cursor-pointer"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <span className="text-sm font-bold px-3 text-slate-300">
                {tvSlideIdx === 0 ? "Bảng Điểm BSC" : tvSlideIdx === 1 ? "Bản Đồ Chiến Lược" : "Thư Viện Minh Chứng"} ({tvSlideIdx + 1}/3)
              </span>
              <button 
                onClick={() => setTvSlideIdx(prev => (prev + 1) % 3)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 border-none bg-transparent cursor-pointer"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </div>

            <button 
              onClick={() => setTvAutoplay(!tvAutoplay)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
                tvAutoplay 
                  ? "bg-blue-600 text-white border-blue-500 hover:bg-blue-700" 
                  : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800"
              }`}
            >
              {tvAutoplay ? "Dừng Tự Động" : "Bật Tự Động"}
            </button>

            <button 
              onClick={() => setPresentationMode(false)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 text-white border border-red-500 hover:bg-red-700 text-sm font-bold cursor-pointer"
            >
              <Minimize2 className="h-5 w-5" />
              Thoát Trình Chiếu
            </button>
          </div>
        </div>

        {/* TV Slide Content */}
        <div className="flex-1 flex flex-col justify-center py-8">
          
          {tvSlideIdx === 0 && (
            /* Slide 0: Bảng điểm BSC */
            <div className="grid grid-cols-2 gap-8 h-full items-center">
              {/* Left Column: KPI list (Large Cards) */}
              <div className="space-y-4 text-left">
                <span className="text-xs font-bold text-blue-400 tracking-wider uppercase">DANH SÁCH KPI PHÒNG IT</span>
                <div className="space-y-3.5">
                  {scorecardResult.items.map((kpi: any) => {
                    let ragText = "CHƯA ĐẠT";
                    let badgeColor = "bg-rose-500/20 text-rose-400 border-rose-500/30";
                    if (kpi.pct !== null) {
                      if (kpi.pct >= 95) {
                        ragText = "ĐẠT CHỈ TIÊU";
                        badgeColor = "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
                      } else if (kpi.pct >= 80) {
                        ragText = "CẢNH BÁO";
                        badgeColor = "bg-amber-500/20 text-amber-400 border-amber-500/30";
                      }
                    }
                    return (
                      <div key={kpi.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between shadow-lg">
                        <div className="space-y-1 flex-1 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              {kpi.id.toUpperCase().replace("-KPI-", "-")}
                            </span>
                            <span className="font-extrabold text-base text-slate-100">{kpi.objective}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded font-black tracking-wider border ${badgeColor}`}>
                              {ragText}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 font-medium truncate">{kpi.name}</p>
                        </div>
                        <div className="flex items-center gap-8 shrink-0">
                          <div className="text-right">
                            <span className="block text-[10px] text-slate-400 font-bold uppercase">Chỉ tiêu</span>
                            <span className="text-sm font-extrabold text-slate-200">{kpi.targetText || kpi.targetVal}</span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[10px] text-slate-400 font-bold uppercase">Tỷ trọng</span>
                            <span className="text-sm font-extrabold text-slate-200">{(kpi.weight * 100).toFixed(0)}%</span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[10px] text-slate-400 font-bold uppercase">Quy đổi</span>
                            <span className="text-sm font-extrabold text-blue-400">{(kpi.score).toFixed(2)}%</span>
                          </div>
                          <div className="text-right w-24">
                            <span className="block text-[10px] text-slate-400 font-bold uppercase">Tiến độ</span>
                            <span className={`text-3xl font-black ${kpi.pct >= 95 ? "text-emerald-400" : kpi.pct >= 80 ? "text-amber-400" : "text-rose-400"}`}>
                              {kpi.pct !== null ? `${Math.round(kpi.pct)}%` : "N/A"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Hero Score (Huge TV panel) */}
              <div className="h-full flex flex-col justify-center items-center p-8 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl relative overflow-hidden">
                <span className="text-xs font-bold text-blue-400 tracking-widest uppercase mb-4 block">ĐIỂM BSC TÍCH LŨY</span>
                <div className="text-9xl font-black text-white tracking-tighter num block">
                  {scorecardResult.bscTotalScore.toFixed(1)}%
                </div>
                <div className="mt-6">
                  <span className={`text-xl px-6 py-2 rounded-full font-black tracking-wider border shadow-md ${
                    scorecardResult.ragLabel === "Đạt yêu cầu" 
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" 
                      : scorecardResult.ragLabel === "Cảnh báo" 
                        ? "bg-amber-500/20 text-amber-400 border-amber-500/30" 
                        : "bg-rose-500/20 text-rose-400 border-rose-500/30"
                  }`}>
                    {scorecardResult.ragLabel.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-8 mt-12 w-full max-w-md pt-8 border-t border-slate-800 text-center">
                  <div>
                    <span className="block text-[11px] text-slate-400 font-bold uppercase">Tổng số KPI</span>
                    <span className="text-2xl font-black text-slate-100">{scorecardResult.items.length}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400 font-bold uppercase">Đạt chỉ tiêu</span>
                    <span className="text-2xl font-black text-emerald-400">
                      {scorecardResult.items.filter((k: any) => k.pct >= 95).length}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400 font-bold uppercase">Chưa đạt</span>
                    <span className="text-2xl font-black text-rose-400">
                      {scorecardResult.items.filter((k: any) => k.pct < 80).length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tvSlideIdx === 1 && (
            /* Slide 1: Bản đồ chiến lược (Strategic Map) optimized for TV */
            <div className="flex flex-col h-full relative">
              <span className="text-xs font-bold text-blue-400 tracking-wider uppercase mb-3 block text-left">BẢN ĐỒ CHIẾN LƯỢC IT (TỈ LỆ 100% KHÔNG CUỘN)</span>
              
              <div className="relative bg-slate-900 border border-slate-800 rounded-3xl p-6 flex-1 flex flex-col justify-center overflow-hidden shadow-2xl">
                {/* SVG connection lines */}
                <svg className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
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

                <div className="grid grid-cols-2 gap-24 relative z-20 h-full max-h-[62vh] items-center">
                  
                  {/* Left Column: Cty Goals */}
                  <div className="space-y-4 flex flex-col justify-between h-full py-2">
                    <h3 className="text-sm font-extrabold text-blue-400 uppercase tracking-widest pb-2 border-b border-slate-800 flex items-center gap-2">
                      <Building2 className="h-5 w-5" />
                      Mục tiêu Chiến lược Công ty
                    </h3>
                    <div className="space-y-2.5 flex-1 flex flex-col justify-around">
                      {COMPANY_MAP_NODES.filter(n => n.hasLink).map((node) => {
                        const isSelected = selectedMapNode === node.id;
                        return (
                          <div 
                            key={node.id}
                            id={`card-${node.id}`}
                            onClick={() => setSelectedMapNode(selectedMapNode === node.id ? null : node.id)}
                            className={`p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                              isSelected 
                                ? "bg-blue-500/20 border-blue-500 shadow-md shadow-blue-500/10 scale-[1.01]" 
                                : "bg-slate-955/60 border-slate-800 hover:border-slate-700 text-slate-300 hover:bg-slate-900/60"
                            }`}
                          >
                            <h4 className="font-extrabold text-[12px] text-slate-100">{node.name}</h4>
                            <p className="text-[10px] text-slate-400 mt-0.5">Chỉ tiêu: {node.target}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Column: IT KPIs */}
                  <div className="space-y-4 flex flex-col justify-between h-full py-2">
                    <h3 className="text-sm font-extrabold text-blue-400 uppercase tracking-widest pb-2 border-b border-slate-800 flex items-center gap-2">
                      <Cpu className="h-5 w-5" />
                      KPI & Hành động Phòng IT
                    </h3>
                    <div className="space-y-2.5 flex-1 flex flex-col justify-around">
                      {scorecardResult.items.map((kpi: any) => {
                        const isSelected = selectedMapNode === kpi.id;
                        return (
                          <div 
                            key={kpi.id}
                            id={`card-${kpi.id}`}
                            onClick={() => setSelectedMapNode(selectedMapNode === kpi.id ? null : kpi.id)}
                            className={`p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                              isSelected 
                                ? "bg-blue-500/20 border-blue-500 shadow-md shadow-blue-500/10 scale-[1.01]" 
                                : "bg-slate-955/60 border-slate-800 hover:border-slate-700 text-slate-300 hover:bg-slate-900/60"
                            }`}
                          >
                            <h4 className="font-extrabold text-[12px] text-slate-100">
                              {kpi.id.toUpperCase().replace("-KPI-", "-")}: {kpi.objective}
                            </h4>
                            <p className="text-[10px] text-slate-400 mt-0.5">Trọng số: {(kpi.weight * 100).toFixed(0)}%</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {tvSlideIdx === 2 && (
            /* Slide 2: Thư viện minh chứng (Evidence Gallery) */
            <div className="flex flex-col h-full items-center justify-center">
              <span className="text-xs font-bold text-blue-400 tracking-wider uppercase mb-3 block text-left w-full max-w-5xl">THƯ VIỆN MINH CHỨNG KPI PHÒNG IT</span>
              
              {allEvidences.length > 0 ? (
                <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-between shadow-2xl h-[65vh]">
                  {/* Active Evidence Slideshow image */}
                  <div className="relative w-full flex-1 bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800/80">
                    <img 
                      src={allEvidences[activeEvIdx % allEvidences.length].src}
                      alt={allEvidences[activeEvIdx % allEvidences.length].caption}
                      className="max-w-full max-h-[42vh] object-contain p-2"
                    />
                  </div>
                  
                  {/* Evidence Metadata & Caption */}
                  <div className="w-full text-center space-y-1.5 pt-4">
                    <span className="text-[10px] font-black text-blue-400 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full uppercase tracking-wider">
                      KPI: {allEvidences[activeEvIdx % allEvidences.length].kpiName}
                    </span>
                    <h4 className="text-lg font-extrabold text-slate-200 leading-snug">
                      {allEvidences[activeEvIdx % allEvidences.length].caption}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Người tải: {allEvidences[activeEvIdx % allEvidences.length].author} · Ngày: {allEvidences[activeEvIdx % allEvidences.length].date}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl p-16 text-center text-slate-500 italic shadow-2xl h-[65vh] flex items-center justify-center">
                  <div>
                    <ImageIcon className="h-16 w-16 text-slate-700 mx-auto mb-4" />
                    Chưa có hình ảnh minh chứng nào được tải lên cho kỳ báo cáo này.
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* TV Autoplay Countdown Bar */}
        {tvAutoplay && (
          <div 
            key={progressKey}
            className="absolute bottom-0 left-0 h-2 bg-blue-500 transition-all ease-linear"
            style={{
              width: "100%",
              animation: "tvTimerBar 12s linear forwards"
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`space-y-6 transition-all'''

content = content.replace(marker_return, tv_layout_code)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated BscInteractiveDashboard.tsx successfully!")


# 2. Update QuarterlyDashboard.tsx
q_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"

with open(q_path, "r", encoding="utf-8") as f:
    q_content = f.read()

# Locate insertion point for tvSlideIdx & tvAutoplay
q_marker_states = '  // Presentation / Fullscreen mode state (for 60-inch TVs)\n  const [presentationMode, setPresentationMode] = useState(false);'
q_new_states = '''  // Presentation / Fullscreen mode state (for 60-inch TVs)
  const [presentationMode, setPresentationMode] = useState(false);
  const [tvSlideIdx, setTvSlideIdx] = useState(0);
  const [tvAutoplay, setTvAutoplay] = useState(true);
  const [progressKey, setProgressKey] = useState(0);

  useEffect(() => {
    if (!presentationMode || !tvAutoplay) return;
    const interval = setInterval(() => {
      setTvSlideIdx(prev => (prev + 1) % 3); // 3 slides: Summary, Charts, Evidence
    }, 12000);
    return () => clearInterval(interval);
  }, [presentationMode, tvAutoplay]);

  useEffect(() => {
    if (tvAutoplay) {
      setProgressKey(prev => prev + 1);
    }
  }, [tvSlideIdx, tvAutoplay]);

  useEffect(() => {
    // Sync evidence active index for gallery loop
    if (presentationMode && tvSlideIdx === 2) {
      const interval = setInterval(() => {
        setActiveEvIdx(prev => prev + 1);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [presentationMode, tvSlideIdx]);
'''

q_content = q_content.replace(q_marker_states, q_new_states)

# Locate insertion point for return (presentationMode) layout in QuarterlyDashboardContent
q_marker_return = '  return (\n    <div className={`space-y-6 transition-all'
q_tv_layout_code = '''  // TV View layout for QuarterlyDashboard (Samsung 75-inch, 16:9 safe frame)
  if (presentationMode) {
    const allEvidences: any[] = [];
    kpiChartData.forEach((k: any) => {
      if (k.evidence && k.evidence.length > 0) {
        k.evidence.forEach((ev: any) => {
          allEvidences.push({
            ...ev,
            kpiName: k.objective,
            kpiId: k.id
          });
        });
      }
    });

    return (
      <div className="fixed inset-0 z-50 bg-slate-955 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode">
        <style>{`
          @keyframes tvTimerBar {
            from { width: 0%; }
            to { width: 100%; }
          }
        `}</style>
        
        {/* TV Header */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-800">
          <div className="flex items-center gap-4">
            <img 
              src="https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png" 
              alt="Logo" 
              className="h-14 w-14 object-contain rounded-xl border border-slate-700 p-1 bg-slate-900 shadow-md"
            />
            <div className="text-left">
              <span className="text-[12px] font-extrabold tracking-widest text-blue-400 uppercase">KIÊN THANH TÍN</span>
              <h1 className="text-3xl font-black text-slate-100 uppercase tracking-wide">
                BÁO CÁO TỔNG QUAN BSC PHÒNG IT
              </h1>
            </div>
          </div>

          {/* TV navigation controls */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl">
              <button 
                onClick={() => setTvSlideIdx(prev => (prev === 0 ? 2 : prev - 1))}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 border-none bg-transparent cursor-pointer"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <span className="text-sm font-bold px-3 text-slate-300">
                {tvSlideIdx === 0 ? "Tổng Quan Thẻ Điểm" : tvSlideIdx === 1 ? "Biểu Đồ Tiến Độ" : "Thư Viện Minh Chứng"} ({tvSlideIdx + 1}/3)
              </span>
              <button 
                onClick={() => setTvSlideIdx(prev => (prev + 1) % 3)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 border-none bg-transparent cursor-pointer"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </div>

            <button 
              onClick={() => setTvAutoplay(!tvAutoplay)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
                tvAutoplay 
                  ? "bg-blue-600 text-white border-blue-500 hover:bg-blue-700" 
                  : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800"
              }`}
            >
              {tvAutoplay ? "Dừng Tự Động" : "Bật Tự Động"}
            </button>

            <button 
              onClick={() => setPresentationMode(false)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-650 text-white border border-red-600 hover:bg-red-700 text-sm font-bold cursor-pointer"
            >
              <Minimize2 className="h-5 w-5" />
              Thoát Trình Chiếu
            </button>
          </div>
        </div>

        {/* TV Slide Content */}
        <div className="flex-1 flex flex-col justify-center py-8">
          
          {tvSlideIdx === 0 && (
            /* Slide 0: Executive Overview */
            <div className="grid grid-cols-2 gap-8 h-full items-center">
              {/* Left Side: Summary Cards */}
              <div className="grid grid-cols-2 gap-6 text-left">
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl shadow-xl flex flex-col justify-between h-44">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">GIẢI NGÂN NGÂN SÁCH IT</span>
                  <div className="text-5xl font-black text-slate-100 mt-2 block num">
                    {disbursementRate.toFixed(1)}%
                  </div>
                  <p className="text-xs text-slate-500 font-semibold mt-2">
                    Thực chi: {budgetData ? (budgetData.actualSpent / 1000000).toFixed(1) : "0"}M / {budgetData ? (budgetData.totalPlanned / 1000000).toFixed(1) : "0"}M
                  </p>
                </div>

                <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl shadow-xl flex flex-col justify-between h-44">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">TIẾN ĐỘ TASK WBS</span>
                  <div className="text-5xl font-black text-slate-100 mt-2 block num">
                    {taskPct}%
                  </div>
                  <p className="text-xs text-slate-500 font-semibold mt-2">
                    Hoàn thành: {completedTasks} / {totalTasks} nhiệm vụ
                  </p>
                </div>

                <div className="col-span-2 p-6 bg-slate-900 border border-slate-800 rounded-3xl shadow-xl flex items-center justify-between h-36">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">PHÂN BỔ TRẠNG THÁI KPI</span>
                    <p className="text-xs text-slate-500 mt-1">Đánh giá nhanh hệ số RAG của 6 chỉ tiêu</p>
                  </div>
                  <div className="flex gap-8 items-center">
                    <div className="text-center">
                      <span className="block text-2xl font-black text-emerald-400">
                        {kpiChartData.filter((k: any) => k.progress >= 95).length}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Đạt chỉ tiêu</span>
                    </div>
                    <div className="text-center">
                      <span className="block text-2xl font-black text-amber-400">
                        {kpiChartData.filter((k: any) => k.progress >= 80 && k.progress < 95).length}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Cảnh báo</span>
                    </div>
                    <div className="text-center">
                      <span className="block text-2xl font-black text-rose-400">
                        {kpiChartData.filter((k: any) => k.progress < 80).length}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Chưa đạt</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side: Hero BSC score */}
              <div className="h-full flex flex-col justify-center items-center p-8 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl relative overflow-hidden">
                <span className="text-xs font-bold text-blue-400 tracking-widest uppercase mb-4 block">ĐIỂM BSC TÍCH LŨY</span>
                <div className="text-9xl font-black text-white tracking-tighter num block">
                  {totalBscWeighted.toFixed(1)}%
                </div>
                <div className="mt-6">
                  <span className={`text-xl px-6 py-2 rounded-full font-black tracking-wider border shadow-md ${
                    ragLabel === "Đạt yêu cầu" 
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" 
                      : ragLabel === "Cảnh báo" 
                        ? "bg-amber-500/20 text-amber-400 border-amber-500/30" 
                        : "bg-rose-500/20 text-rose-400 border-rose-500/30"
                  }`}>
                    {ragLabel.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          )}

          {tvSlideIdx === 1 && (
            /* Slide 1: Recharts Bar Chart of KPIs with TV layout styling */
            <div className="flex flex-col h-full justify-center">
              <span className="text-xs font-bold text-blue-400 tracking-wider uppercase mb-3 block text-left">BIỂU ĐỒ ĐÁNH GIÁ TIẾN ĐỘ KPI PHÒNG IT</span>
              
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex-1 flex items-center justify-center shadow-2xl min-h-[50vh]">
                <ResponsiveContainer width="100%" height={380}>
                  <BarChart 
                    data={kpiChartData} 
                    layout="vertical"
                    margin={{ top: 20, right: 40, left: 140, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis 
                      type="number" 
                      domain={[0, 100]} 
                      stroke="#94a3b8" 
                      fontSize={14}
                      tickFormatter={(val) => `${val}%`}
                    />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      stroke="#94a3b8" 
                      fontSize={12}
                      width={130}
                    />
                    <Tooltip 
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                    />
                    <Bar dataKey="progress" radius={[0, 6, 6, 0]} barSize={24}>
                      {kpiChartData.map((entry, idx) => (
                        <Cell 
                          key={`cell-${idx}`} 
                          fill={entry.progress >= 95 ? '#10b981' : entry.progress >= 80 ? '#f59e0b' : '#3b82f6'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {tvSlideIdx === 2 && (
            /* Slide 2: Evidence gallery loop */
            <div className="flex flex-col h-full items-center justify-center">
              <span className="text-xs font-bold text-blue-400 tracking-wider uppercase mb-3 block text-left w-full max-w-5xl">THƯ VIỆN MINH CHỨNG KPI PHÒNG IT</span>
              
              {allEvidences.length > 0 ? (
                <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-between shadow-2xl h-[65vh]">
                  <div className="relative w-full flex-1 bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800/80">
                    <img 
                      src={allEvidences[activeEvIdx % allEvidences.length].src}
                      alt={allEvidences[activeEvIdx % allEvidences.length].caption}
                      className="max-w-full max-h-[42vh] object-contain p-2"
                    />
                  </div>
                  
                  <div className="w-full text-center space-y-1.5 pt-4">
                    <span className="text-[10px] font-black text-blue-400 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full uppercase tracking-wider">
                      KPI: {allEvidences[activeEvIdx % allEvidences.length].kpiName}
                    </span>
                    <h4 className="text-lg font-extrabold text-slate-200 leading-snug">
                      {allEvidences[activeEvIdx % allEvidences.length].caption}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Người tải: {allEvidences[activeEvIdx % allEvidences.length].author} · Ngày: {allEvidences[activeEvIdx % allEvidences.length].date}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl p-16 text-center text-slate-500 italic shadow-2xl h-[65vh] flex items-center justify-center">
                  <div>
                    <ImageIcon className="h-16 w-16 text-slate-700 mx-auto mb-4" />
                    Chưa có hình ảnh minh chứng nào được tải lên cho kỳ báo cáo này.
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* TV Autoplay Countdown Bar */}
        {tvAutoplay && (
          <div 
            key={progressKey}
            className="absolute bottom-0 left-0 h-2 bg-blue-500 transition-all ease-linear"
            style={{
              width: "100%",
              animation: "tvTimerBar 12s linear forwards"
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`space-y-6 transition-all'''

q_content = q_content.replace(q_marker_return, q_tv_layout_code)

with open(q_path, "w", encoding="utf-8") as f:
    f.write(q_content)

print("Updated QuarterlyDashboard.tsx successfully!")
