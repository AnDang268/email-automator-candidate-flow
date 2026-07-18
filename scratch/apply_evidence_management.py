import os

path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update Lucide Imports to include Trash2 and Plus
old_lucide = '''import { 
  Building2, Cpu, TrendingUp, CheckCircle2, AlertTriangle, 
  ChevronDown, ChevronRight, FolderGit2, Activity, ClipboardCheck, 
  Terminal, Copy, Database, HelpCircle, FileText, RefreshCw, Maximize2, Minimize2,
  ChevronLeft, X, Calendar, User, Image as ImageIcon
} from "lucide-react";'''

new_lucide = '''import { 
  Building2, Cpu, TrendingUp, CheckCircle2, AlertTriangle, 
  ChevronDown, ChevronRight, FolderGit2, Activity, ClipboardCheck, 
  Terminal, Copy, Database, HelpCircle, FileText, RefreshCw, Maximize2, Minimize2,
  ChevronLeft, X, Calendar, User, Image as ImageIcon, Trash2, Plus
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";'''

content = content.replace(old_lucide, new_lucide)

# 2. Update Lightbox Modal state and define convertToBase64, handleEvidenceUpload, handleEvidenceDelete
old_lightbox = '''  const [lightboxEvidences, setLightboxEvidences] = useState<any[]>([]);
  const [lightboxKpiName, setLightboxKpiName] = useState("");
  const [activeEvIdx, setActiveEvIdx] = useState(0);

  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxOpen(true);
  };'''

new_lightbox = '''  const { profile } = useAuth();
  const [lightboxEvidences, setLightboxEvidences] = useState<any[]>([]);
  const [lightboxKpiName, setLightboxKpiName] = useState("");
  const [activeEvIdx, setActiveEvIdx] = useState(0);
  const [lightboxKpiId, setLightboxKpiId] = useState<string | null>(null);

  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number, kpiId?: string) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxKpiId(kpiId || null);
    setLightboxOpen(true);
  };

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleEvidenceUpload = async (kpiId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const caption = prompt("Nhập mô tả/chú thích cho ảnh minh chứng:");
    if (caption === null) return;

    const cleanCaption = caption.trim() || "Ảnh minh chứng";
    const authorName = profile?.full_name || profile?.email || "Người dùng";
    const dateStr = new Date().toLocaleDateString("vi-VN");

    try {
      let fileUrl = "";
      const fileExt = file.name.split('.').pop();
      const fileName = `${kpiId}-${Date.now()}.${fileExt}`;
      const filePath = `evidence/${fileName}`;

      const { data, error } = await supabase.storage
        .from('company-documents')
        .upload(filePath, file, { cacheControl: '3600', upsert: true });

      if (data && !error) {
        const { data: publicUrlData } = supabase.storage
          .from('company-documents')
          .getPublicUrl(filePath);
        fileUrl = publicUrlData.publicUrl;
      } else {
        console.warn("Storage upload failed, falling back to Base64:", error?.message);
        fileUrl = await convertToBase64(file);
      }

      const newEv = {
        src: fileUrl,
        caption: cleanCaption,
        date: dateStr,
        author: authorName
      };

      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDefinitions = { ...currentDefs };

      if (!updatedDefinitions[selectedDept]) {
        updatedDefinitions[selectedDept] = [...FALLBACK_KPI_DEFINITIONS[selectedDept]];
      }

      updatedDefinitions[selectedDept] = updatedDefinitions[selectedDept].map((k: any) => {
        if (k.id === kpiId) {
          return {
            ...k,
            evidence: [...(k.evidence || []), newEv]
          };
        }
        return k;
      });

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });

      toast({
        title: "Tải lên thành công",
        description: "Bằng chứng mới đã được thêm vào KPI.",
        variant: "default"
      });
    } catch (err: any) {
      console.error("Upload evidence error:", err);
      toast({
        title: "Lỗi tải lên",
        description: err.message || "Không thể lưu bằng chứng mới.",
        variant: "destructive"
      });
    }
  };

  const handleEvidenceDelete = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;
    
    const confirmDelete = window.confirm("Bạn có chắc chắn muốn xóa ảnh minh chứng này?");
    if (!confirmDelete) return;

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDefinitions = { ...currentDefs };

      updatedDefinitions[selectedDept] = updatedDefinitions[selectedDept].map((k: any) => {
        if (k.id === lightboxKpiId) {
          const updatedEv = (k.evidence || []).filter((_: any, idx: number) => idx !== activeEvIdx);
          return {
            ...k,
            evidence: updatedEv
          };
        }
        return k;
      });

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });

      toast({
        title: "Xóa thành công",
        description: "Ảnh minh chứng đã được xóa.",
        variant: "default"
      });

      setLightboxOpen(false);
    } catch (err: any) {
      console.error("Delete evidence error:", err);
      toast({
        title: "Lỗi xóa",
        description: err.message || "Không thể xóa ảnh minh chứng.",
        variant: "destructive"
      });
    }
  };'''

content = content.replace(old_lightbox, new_lightbox)

# 3. Update the KPI evidence strip UI layout in scorecard table
old_evidence_strip = '''                              {kpi.evidence && kpi.evidence.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => openLightbox(kpi.name, kpi.evidence, 0)}
                                  className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-accent-soft text-accent border border-border hover:bg-muted text-[9px] font-bold transition-all shadow-sm cursor-pointer"
                                >
                                  <ImageIcon className="h-2.5 w-2.5" />
                                  {kpi.evidence.length} bằng chứng
                                </button>
                              )}'''

new_evidence_strip = '''<div className="flex flex-col gap-1.5 mt-2.5">
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1 font-sans">
                                    <ImageIcon className="h-3.5 w-3.5 text-accent" />
                                    Bằng chứng ({kpi.evidence?.length || 0})
                                  </span>
                                  <label className="text-[10px] font-extrabold text-accent hover:text-accent-hover cursor-pointer flex items-center gap-1 font-heading border border-accent/20 bg-accent-soft/30 hover:bg-accent-soft/60 px-2 py-0.5 rounded transition-all shadow-sm">
                                    <Plus className="h-3 w-3" />
                                    Thêm minh chứng
                                    <input 
                                      type="file" 
                                      accept="image/*" 
                                      className="hidden" 
                                      onChange={(e) => handleEvidenceUpload(kpi.id, e)} 
                                    />
                                  </label>
                                </div>
                                
                                {kpi.evidence && kpi.evidence.length > 0 ? (
                                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin mt-1">
                                    {kpi.evidence.map((ev: any, idx: number) => (
                                      <button 
                                        key={idx}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openLightbox(kpi.objective, kpi.evidence, idx, kpi.id);
                                        }}
                                        className="relative group h-12 w-20 rounded-lg overflow-hidden border border-border bg-surface shrink-0 cursor-pointer shadow-sm"
                                        title={`${ev.caption} (Đăng bởi: ${ev.author})`}
                                      >
                                        <img src={ev.src} alt={ev.caption} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[8px] text-white font-bold">Xem</div>
                                      </button>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-[10px] text-muted-foreground italic font-semibold mt-0.5 font-sans">
                                    Chưa có minh chứng — cần bổ sung
                                  </div>
                                )}
                              </div>'''

content = content.replace(old_evidence_strip, new_evidence_strip)

# 4. Update the Lightbox Modal controls to add handleEvidenceDelete button
old_lightbox_controls = '''          {/* Top Control Bar */}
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
          </div>'''

new_lightbox_controls = '''          {/* Top Control Bar */}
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
          </div>'''

content = content.replace(old_lightbox_controls, new_lightbox_controls)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Injected evidence upload/delete functionality successfully!")
