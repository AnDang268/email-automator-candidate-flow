import os

path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace the Lightbox modal code block exactly
old_block = '''      {/* Lightbox Modal for evidence viewing */}
      {lightboxOpen && lightboxEvidences.length > 0 && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-955/95 backdrop-blur-md animate-in fade-in duration-200">
          {/* Top Control Bar */}
          <div className="absolute top-0 inset-x-0 h-16 flex items-center justify-between px-6 bg-gradient-to-b from-slate-900/80 to-transparent">
            <div className="text-left font-heading">
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest font-sans">Thư viện minh chứng KPI</span>
              <h4 className="text-sm font-bold text-slate-100">{lightboxKpiName}</h4>
            </div>
            
            <div className="flex items-center gap-3">
              {lightboxKpiId && (
                <button
                  onClick={handleEvidenceDelete}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-red-650 hover:bg-red-700 text-white border border-red-650 rounded-lg shadow-sm cursor-pointer transition-colors focus:outline-none"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa bằng chứng
                </button>
              )}
              
              <button
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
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
      )}'''

new_block = '''      {/* Lightbox Modal for evidence viewing (Beautiful White Card layout matching Lovable demo design) */}
      {lightboxOpen && lightboxEvidences.length > 0 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white text-slate-800 max-w-4xl w-full rounded-[24px] p-6 shadow-2xl relative flex flex-col gap-4 font-sans select-none border border-slate-100 max-h-[95vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-start pb-3 border-b border-slate-100">
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-sans">
                  BẰNG CHỨNG KPI
                </span>
                <h3 className="text-sm font-extrabold text-slate-800 mt-1 font-heading">
                  {lightboxKpiId ? lightboxKpiId.toUpperCase().replace("-KPI-", "-") : ""} · {lightboxKpiName}
                </h3>
              </div>
              
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-400 bg-slate-50 border border-slate-100 px-2.5 py-0.5 rounded font-mono">
                  {activeEvIdx + 1}/{lightboxEvidences.length}
                </span>
                
                {lightboxKpiId && (
                  <button
                    type="button"
                    onClick={handleEvidenceDelete}
                    className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold bg-red-50 text-red-650 border border-red-100 hover:bg-red-100 rounded-lg shadow-sm transition-all focus:outline-none cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Xóa
                  </button>
                )}
                
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-all cursor-pointer border-none bg-transparent"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Image display container */}
            <div className="relative w-full aspect-video md:aspect-[16/10] bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden flex items-center justify-center shadow-inner group">
              <img
                src={lightboxEvidences[activeEvIdx].src}
                alt={lightboxEvidences[activeEvIdx].caption}
                className="max-w-full max-h-[50vh] object-contain p-2"
              />

              {/* Prev / Next controls */}
              {lightboxEvidences.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveEvIdx(prev => (prev === 0 ? lightboxEvidences.length - 1 : prev - 1))}
                    className="absolute left-4 p-2.5 rounded-full bg-white/90 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white shadow-lg transition-all cursor-pointer z-20 flex items-center justify-center"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveEvIdx(prev => (prev === lightboxEvidences.length - 1 ? 0 : prev + 1))}
                    className="absolute right-4 p-2.5 rounded-full bg-white/90 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white shadow-lg transition-all cursor-pointer z-20 flex items-center justify-center"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Caption & Metadata */}
            <div className="text-left space-y-1.5 py-1">
              <h4 className="text-base font-extrabold text-slate-800 leading-snug font-sans">
                {lightboxEvidences[activeEvIdx].caption}
              </h4>
              <div className="flex items-center gap-4 text-[11px] text-slate-500 font-semibold font-sans">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Ngày cập nhật: {lightboxEvidences[activeEvIdx].date}
                </span>
                <span className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  Đăng bởi: {lightboxEvidences[activeEvIdx].author}
                </span>
              </div>
            </div>

            {/* Thumbnail Navigator */}
            {lightboxEvidences.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 mt-1 border-t border-slate-100 pt-3 scrollbar-thin">
                {lightboxEvidences.map((ev, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveEvIdx(idx)}
                    className={`h-12 w-20 rounded-lg overflow-hidden border transition-all cursor-pointer flex-shrink-0 ${
                      idx === activeEvIdx
                        ? "border-amber-500 ring-2 ring-amber-500/20 opacity-100 scale-105"
                        : "border-slate-200 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={ev.src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}'''

content = content.replace(old_block, new_block)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Redesigned Lightbox Modal successfully!")
