import re

file_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace return statement block
split_marker = """    } else {
      ragLabel = "Không đạt";
      ragBadgeClass = "bg-rose-500/10 text-rose-400 border-rose-500/20 glow-danger";
    }
  }

  return ("""

parts = content.split(split_marker)
if len(parts) != 2:
    # Try with single quotes or different formatting in case it differs slightly
    print(f"Error: split marker not found or found multiple times: {len(parts)}")
    # Let's inspect the file content around ragBadgeClass
    match = re.search(r'ragBadgeClass = "bg-rose-500/10[^"]+".*?\n\s*\}\n\s*\}\n\s*return \(', content, re.DOTALL)
    if match:
        print("Found matching regex pattern!")
        split_marker = match.group(0)[:-8] # remove 'return (' from the end
        parts = content.split(split_marker + "return (")
        print(f"Parts count with regex split: {len(parts)}")
    else:
        print("Regex pattern not found either.")
        exit(1)

new_return_block = """
    <div className={`space-y-6 transition-all duration-300 min-h-screen bg-background p-6 rounded-2xl border border-border shadow-sm text-foreground ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12 bg-background" 
        : ""
    }`}>
      
      {/* Control bar for quarterly reporting presentation */}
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
      </div>

      {/* SECTION 1: TỔNG QUAN KẾT QUẢ */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4 font-heading">
        <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-left">
              <p className="eyebrow">Điểm BSC tích lũy</p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-primary num">{totalBscWeighted.toFixed(1)}%</p>
              <p className="mt-2 text-xs text-muted-foreground font-sans">Trọng số quy đổi tổng viễn cảnh</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary shadow-sm">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
        </div>

        <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-left">
              <p className="eyebrow">Đánh giá RAG</p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-primary num">{ragLabel}</p>
              <p className="mt-2 text-xs text-muted-foreground font-sans">Đánh giá theo % hoàn thành trung bình</p>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold text-xs shadow-sm ${
              ragLabel === "Đạt yêu cầu" ? "bg-success-soft text-success" : 
              ragLabel === "Cảnh báo" ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger"
            }`}>
              <span className="text-[10px] tracking-wider">RAG</span>
            </div>
          </div>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
        </div>

        <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-left">
              <p className="eyebrow">Giải ngân ngân sách IT</p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-primary num">{disbursementRate}%</p>
              <p className="mt-2 text-xs text-muted-foreground font-sans">Thực chi {(budgetData ? budgetData.actualSpent / 1000000 : 0).toFixed(1)}M / {(budgetData ? budgetData.totalPlanned / 1000000 : 0).toFixed(1)}M</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent shadow-sm">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${disbursementRate}%` }}></div>
          </div>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
        </div>

        <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-left">
              <p className="eyebrow">Hoàn thành Task WBS</p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-primary num">{taskPct}%</p>
              <p className="mt-2 text-xs text-muted-foreground font-sans">{completedTasks} / {totalTasks} nhiệm vụ hoàn thành</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-soft text-success shadow-sm">
              <Briefcase className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-success transition-all" style={{ width: `${taskPct}%` }}></div>
          </div>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
        </div>
      </div>

      {/* SECTION 2: BIỂU ĐỒ TRỰC QUAN */}
      <div className="grid gap-6 xl:grid-cols-5">
        
        {/* Radial Bsc Total Circle Chart (Col-span 2) */}
        <div className="xl:col-span-2">
          <div className="card-executive p-6 h-full flex flex-col justify-between bg-surface border border-border rounded-xl">
            <div className="flex items-start justify-between">
              <div className="text-left">
                <p className="eyebrow">Điểm tổng BSC</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">Kỳ cả năm {selectedYear} · Phòng IT</h3>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                totalBscWeighted >= 90 ? "bg-success-soft text-success" : 
                totalBscWeighted >= 75 ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger"
              }`}>
                {totalBscWeighted >= 90 ? "ĐẠT MỤC TIÊU" : totalBscWeighted >= 75 ? "CẢNH BÁO" : "CHƯA ĐẠT"}
              </span>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 justify-center">
              <div className="relative h-[140px] w-[140px] shrink-0">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle cx="60" cy="60" r="54" fill="none" stroke="hsl(var(--muted))" strokeWidth="10"></circle>
                  <circle 
                    cx="60" 
                    cy="60" 
                    r="54" 
                    fill="none" 
                    stroke="url(#navyGold)" 
                    strokeWidth="10" 
                    strokeLinecap="round" 
                    strokeDasharray={`${339.292 * (totalBscWeighted / 100)} 339.292`}
                  ></circle>
                  <defs>
                    <linearGradient id="navyGold" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))"></stop>
                      <stop offset="100%" stopColor="hsl(var(--sidebar-primary))"></stop>
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-bold text-primary num">{totalBscWeighted.toFixed(2)}%</span>
                  <span className="text-[10px] text-muted-foreground font-semibold">tổng KPI</span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 w-full">
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-primary"></span> Số KPI</span>
                  <span className="font-display text-sm font-bold text-primary num">6</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-success"></span> Đạt chỉ tiêu</span>
                  <span className="font-display text-sm font-bold text-primary num">
                    {kpiChartData.filter(k => k.progress >= 95).length}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-warning"></span> Cảnh báo</span>
                  <span className="font-display text-sm font-bold text-primary num">
                    {kpiChartData.filter(k => k.progress >= 80 && k.progress < 95).length}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-destructive"></span> Chưa đạt</span>
                  <span className="font-display text-sm font-bold text-primary num">
                    {kpiChartData.filter(k => k.progress < 80).length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Chart 2: Budget Spent vs Planned (Col-span 3) */}
        <div className="xl:col-span-3">
          <div className="card-executive p-6 h-full bg-surface border border-border rounded-xl">
            <div className="flex items-start justify-between">
              <div className="text-left">
                <p className="eyebrow">Cơ cấu ngân sách IT</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">Dự toán vs Thực chi lũy kế</h3>
              </div>
              <div className="flex items-center gap-4 text-xs font-sans font-semibold">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-300"></span>
                  Dự toán cấp
                </span>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-sm bg-accent"></span>
                  Thực chi
                </span>
              </div>
            </div>
            <div className="mt-5 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetData?.items || []} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                  <defs>
                    <linearGradient id="budgetPlanned" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#cbd5e1" stopOpacity={0.8} />
                      <stop offset="100%" stopColor="#94a3b8" stopOpacity={0.8} />
                    </linearGradient>
                    <linearGradient id="budgetSpent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#437eb9" />
                      <stop offset="100%" stopColor="#1e40af" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: "#64748b", fontSize: 9 }} tickFormatter={(val) => val.length > 15 ? `${val.substring(0, 15)}...` : val} />
                  <YAxis stroke="#94a3b8" tick={{ fill: "#64748b", fontSize: 10 }} tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', color: '#0f172a', fontSize: '11px' }}
                    formatter={(value: any) => [`${(value / 1000000).toFixed(1)} triệu đ`]}
                  />
                  <Bar dataKey="planned" name="Dự toán cấp" fill="url(#budgetPlanned)" barSize={14} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="spent" name="Thực chi lũy kế" fill="url(#budgetSpent)" barSize={14} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

      </div>

      {/* Chart 1: Progress by KPI */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl">
        <div className="flex items-start justify-between">
          <div className="text-left">
            <p className="eyebrow">Tiến độ KPI</p>
            <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">Biểu đồ tiến độ theo chỉ số KPI</h3>
            <p className="mt-1 text-sm text-muted-foreground font-sans">Tỷ lệ hoàn thành nhiệm vụ theo từng mục tiêu chiến lược của IT</p>
          </div>
        </div>
        <div className="mt-5 h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={kpiChartData} layout="vertical" margin={{ left: 5, right: 20, top: 10, bottom: 10 }}>
              <defs>
                <linearGradient id="barGradientBlue" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#437eb9" />
                  <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
                <linearGradient id="barGradientGreen" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#00a159" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <linearGradient id="barGradientAmber" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#e99b2a" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
              <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" tick={{ fill: "#64748b", fontSize: 10 }} />
              <YAxis 
                dataKey="name" 
                type="category" 
                tick={{ fontSize: 9, fontWeight: 600, fill: "#0f172a" }}
                width={130}
                stroke="#94a3b8"
              />
              <Tooltip 
                cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', color: '#0f172a', fontSize: '11px' }}
              />
              <Bar dataKey="progress" radius={[0, 4, 4, 0]} barSize={16}>
                {kpiChartData.map((entry, idx) => (
                  <Cell 
                    key={`cell-${idx}`} 
                    fill={entry.progress >= 95 ? 'url(#barGradientGreen)' : entry.progress >= 80 ? 'url(#barGradientAmber)' : 'url(#barGradientBlue)'} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SECTION 3: KẾT QUẢ THEO KPI */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl text-left font-sans">
        <div className="pb-3 border-b border-border">
          <p className="eyebrow">Bảng kết quả</p>
          <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">Kết quả đánh giá theo tiêu chí KPI</h3>
          <p className="mt-1 text-sm text-muted-foreground font-sans">Bảng điểm và phân hạng thực hiện chi tiết cho 6 chỉ số cốt lõi</p>
        </div>
        <div className="mt-4 space-y-3">
          {kpiChartData.map((kpi, idx) => {
            const displayId = `IT-${idx+1}`;
            return (
              <div key={idx} className="rounded-xl border border-border bg-surface-2 p-4 transition-all hover:border-accent/40 hover:shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="rounded-md gradient-navy px-2 py-0.5 font-display text-xs font-semibold text-primary-foreground">
                      {displayId}
                    </span>
                    <h4 className="font-display text-sm font-semibold text-primary">{kpi.objective}</h4>
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                      Tỷ trọng: {kpi.weightText}
                    </span>
                  </div>
                  <span className={`rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide border ${
                    kpi.progress >= 95 
                      ? "bg-success-soft text-success border-success-soft/30" 
                      : kpi.progress >= 80 
                        ? "bg-warning-soft text-warning border-warning-soft/30" 
                        : "bg-danger-soft text-danger border-danger-soft/30"
                  }`}>
                    {kpi.progress >= 95 ? "ĐẠT CHỈ TIÊU" : kpi.progress >= 80 ? "CẦN CẢI THIỆN" : "DỰ THẢO / CHƯA ĐẠT"}
                  </span>
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto] items-center">
                  <div className="w-full">
                    <div className="flex items-center justify-between text-xs text-muted-foreground font-sans font-semibold">
                      <span className="truncate">{kpi.name}</span>
                      <span className="num font-display font-bold text-primary">{kpi.progress}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div 
                        className={`h-full rounded-full transition-all ${
                          kpi.progress >= 95 ? "bg-success" : kpi.progress >= 80 ? "bg-warning" : "bg-accent"
                        }`} 
                        style={{ width: `${kpi.progress}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-sans font-semibold">
                    <div className="text-right">
                      <p className="eyebrow">Chỉ tiêu</p>
                      <p className="font-display font-semibold text-primary num">{kpi.targetVal || "100%"}</p>
                    </div>
                    <div className="text-right">
                      <p className="eyebrow">Điểm quy đổi</p>
                      <p className="font-display font-semibold text-gold num">{kpi.weightedScore.toFixed(2)}%</p>
                    </div>
                  </div>
                </div>

                {/* Evidence Thumbnails Strip inside card-executive items */}
                {kpi.evidence && kpi.evidence.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-dashed border-border">
                    <div className="flex items-center justify-between mb-2.5">
                      <p className="eyebrow flex items-center gap-1.5">
                        <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        Bằng chứng ({kpi.evidence.length})
                      </p>
                      <button 
                        onClick={() => openLightbox(kpi.name, kpi.evidence, 0)}
                        className="text-[11px] font-bold text-accent hover:underline cursor-pointer"
                      >
                        Xem tất cả →
                      </button>
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-thin">
                      {kpi.evidence.map((ev: any, evIdx: number) => (
                        <button 
                          key={evIdx} 
                          onClick={() => openLightbox(kpi.name, kpi.evidence, evIdx)}
                          className="group relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface transition-all hover:border-accent hover:shadow-md hover:-translate-y-0.5 text-left cursor-pointer"
                          style={{ width: "132px" }}
                        >
                          <img 
                            src={ev.src} 
                            alt={ev.caption} 
                            loading="lazy" 
                            className="h-[82px] w-full object-cover"
                          />
                          <div className="p-2">
                            <p className="text-[10.5px] font-semibold text-primary line-clamp-2 leading-snug font-sans">
                              {ev.caption}
                            </p>
                            <p className="mt-0.5 text-[9px] text-muted-foreground flex items-center gap-1 font-sans">
                              <Calendar className="h-2.5 w-2.5 text-muted-foreground" />
                              {ev.date}
                            </p>
                          </div>
                          <span className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors"></span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 4: CHI TIẾT KẾT QUẢ CỦA KPI */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl text-left overflow-hidden">
        <div className="pb-3 border-b border-border">
          <p className="eyebrow">Nhiệm vụ WBS</p>
          <h3 className={`font-display text-lg font-semibold text-primary mt-1 font-heading`}>Chi tiết đầu ra và tiến độ công việc WBS</h3>
          <p className="text-xs text-muted-foreground font-sans mt-0.5">Danh sách các nhiệm vụ cụ thể được giao cùng đầu ra cam kết thực hiện trong Quý</p>
        </div>
        <div className="overflow-x-auto mt-4">
          <table className={`w-full text-left border-collapse ${presentationMode ? "text-sm" : "text-xs"}`}>
            <thead>
              <tr className="bg-surface-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-border">
                <th className={`px-4 py-3 w-16 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Mã</th>
                <th className={`px-4 py-3 w-64 ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Nhiệm vụ (Task Title)</th>
                <th className={`px-4 py-3 ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Đầu ra cam kết (Deliverables)</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Người phụ trách</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Tiến độ (%)</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs text-foreground font-semibold font-sans">
              {activeTasks.length > 0 ? (
                activeTasks.map((task: any, idx: number) => {
                  const match = task.title.match(/^(\\d+\\.\\d+)/);
                  const code = match ? match[1] : `1.\${idx+1}`;
                  const title = task.title.replace(/^(\\d+\\.\\d+)\\s*/, "");

                  return (
                    <tr key={task.id} className="hover:bg-muted/40 transition-colors">
                      <td className={`px-4 py-3.5 text-center font-bold text-primary bg-primary-soft/30 border-r border-border \${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                        {code}
                      </td>
                      <td className={`px-4 py-3.5 font-bold text-primary font-heading \${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                        {title}
                      </td>
                      <td className={`px-4 py-3.5 text-muted-foreground leading-relaxed font-sans \${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                        {task.description || "Nghiệm thu phần mềm golive thực tế"}
                      </td>
                      <td className={`px-4 py-3.5 text-center text-muted-foreground \${presentationMode ? "md:px-6 md:py-5" : ""}`}>
                        Phòng IT & Vendor
                      </td>
                      <td className={`px-4 py-3.5 text-center font-mono font-bold text-primary \${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                        {task.progress}%
                      </td>
                      <td className={`px-4 py-3.5 text-center \${presentationMode ? "md:px-6 md:py-5" : ""}`}>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase tracking-wider \${
                          task.progress === 100 
                            ? "bg-success-soft text-success border-success-soft/30" 
                            : task.progress > 0 
                              ? "bg-warning-soft text-warning border-warning-soft/30" 
                              : "bg-muted text-muted-foreground border-border"
                        }`}>
                          {task.progress === 100 ? "Completed" : task.progress > 0 ? "In Progress" : "Todo"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground italic">
                    Chưa có đầu việc con WBS nào được định nghĩa cho năm và kỳ báo cáo này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* LIGHTBOX MODAL */}
      {lightboxOpen && lightboxEvidences.length > 0 && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-200">
          <div className="relative max-w-5xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col md:flex-row shadow-2xl h-[90vh] md:h-[75vh]">
            
            {/* Main view area */}
            <div className="flex-1 bg-black flex items-center justify-center p-4 relative group">
              <img 
                src={lightboxEvidences[activeEvIdx].src} 
                alt={lightboxEvidences[activeEvIdx].caption} 
                className="max-h-full max-w-full object-contain rounded-md select-none transition-all duration-300"
              />
              
              {/* Floating controls */}
              {lightboxEvidences.length > 1 && (
                <>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveEvIdx((prev) => (prev === 0 ? lightboxEvidences.length - 1 : prev - 1));
                    }}
                    className="absolute left-4 p-2.5 rounded-full bg-slate-900/60 hover:bg-slate-900 text-slate-200 hover:text-white border border-slate-800 backdrop-blur cursor-pointer select-none transition-all"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveEvIdx((prev) => (prev === lightboxEvidences.length - 1 ? 0 : prev + 1));
                    }}
                    className="absolute right-4 p-2.5 rounded-full bg-slate-900/60 hover:bg-slate-900 text-slate-200 hover:text-white border border-slate-800 backdrop-blur cursor-pointer select-none transition-all"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            {/* Sidebar Details Panel */}
            <div className="w-full md:w-80 bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 p-6 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex justify-between items-start mb-6">
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
                    Bằng chứng {activeEvIdx + 1}/{lightboxEvidences.length}
                  </span>
                  <button 
                    onClick={() => setLightboxOpen(false)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-4 text-left font-sans">
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Chỉ số KPI liên quan</span>
                    <h4 className="text-sm font-bold text-slate-100 mt-1 leading-snug">{lightboxKpiName}</h4>
                  </div>

                  <div className="pt-3 border-t border-slate-850">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Mô tả bằng chứng</span>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed font-semibold">
                      {lightboxEvidences[activeEvIdx].caption}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-850 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <User className="h-3.5 w-3.5 text-slate-500" />
                      <span>Đăng bởi: <strong>{lightboxEvidences[activeEvIdx].author}</strong></span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      <span>Ngày cập nhật: {lightboxEvidences[activeEvIdx].date}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Thumbnail Navigator */}
              {lightboxEvidences.length > 1 && (
                <div className="mt-8 pt-4 border-t border-slate-850">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block text-left mb-3">Tất cả hình ảnh ({lightboxEvidences.length})</span>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                    {lightboxEvidences.map((ev, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveEvIdx(idx)}
                        className={`relative flex-shrink-0 h-12 w-12 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          idx === activeEvIdx 
                            ? "border-blue-500 scale-95 shadow-md" 
                            : "border-slate-800 hover:border-slate-700 opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img src={ev.src} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
      
    </div>
"""

parts[1] = new_return_block
new_content = parts[0] + split_marker + parts[1]

with open(file_path, "w", encoding="utf-8") as f:
    f.write(new_content)

print("QuarterlyDashboard.tsx redesigned successfully with regex split!")
