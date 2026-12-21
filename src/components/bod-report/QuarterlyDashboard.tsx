import { useState, useEffect, useRef, Fragment } from "react";
import { FormattedBulletList } from "./FormattedBulletList";
import { createPortal } from "react-dom";
import {
  exportToPdf,
  exportToPptx,
  ExportReportData,
  getExportDateStr,
} from "@/utils/reportExportHelper";
import { fetchDynamicBudgetData } from "./budgetHelper";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  Users,
  Sparkles,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
  DollarSign,
  Briefcase,
  Award,
  Target,
  RefreshCw,
  Trash2,
  Maximize2,
  Minimize2,
  ChevronLeft,
  X,
  Calendar,
  User,
  Image as ImageIcon,
  Pencil,
  Plus,
  LayoutList,
  Paperclip,
  FileText,
  Link2,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import {
  FALLBACK_KPI_DEFINITIONS,
  KPI_RESULTS_BY_QUARTER,
  MOCK_TASKS,
} from "./kpiConstants";
import { HelpTooltip } from "@/components/ui/help-tooltip";

const getQuarterRange = (p: string) => {
  if (p === "H1" || p === "Q1_Q2") return { start: 1, end: 2 };
  if (p === "H2" || p === "Q3_Q4") return { start: 3, end: 4 };
  if (p === "YEAR" || p === "ALL" || p === "Q1_Q4") return { start: 1, end: 4 };
  if (p.includes("_")) {
    const parts = p.split("_");
    const start = parseInt(parts[0].replace("Q", "")) || 1;
    const end = parseInt(parts[1].replace("Q", "")) || 1;
    return { start, end };
  }
  const q = parseInt(p.replace("Q", ""));
  return { start: q || 1, end: q || 1 };
};

const getPeriodDisplayName = (p: string) => {
  if (p === "H1" || p === "Q1_Q2") return "6 tháng đầu năm (H1)";
  if (p === "Q1_Q3") return "9 tháng đầu năm (Q1 ➔ Q3)";
  if (p === "H2" || p === "Q3_Q4") return "6 tháng cuối năm (H2)";
  if (p === "YEAR" || p === "ALL" || p === "Q1_Q4") return "Cả năm";
  if (p.includes("_")) {
    const parts = p.split("_");
    return `Quý ${parts[0].replace("Q", "")} ➔ Quý ${parts[1].replace("Q", "")}`;
  }
  return `Quý ${p.replace("Q", "")}`;
};

const getKpiQuarterlyResults = (kpiId: string, period: string) => {
  const qMap = KPI_RESULTS_BY_QUARTER[kpiId] || {};
  const { start, end } = getQuarterRange(period);

  if (start === end) {
    return qMap[`Q${start}`] || [];
  }

  const combined: string[] = [];
  for (let q = start; q <= end; q++) {
    const res = qMap[`Q${q}`] || [];
    if (res.length > 0) {
      combined.push(`Quý ${q}:`);
      combined.push(...res.map((r) => `  ${r}`));
    }
  }
  return combined;
};

const KPI_NOTES: Record<string, string> = {
  "it-kpi-1":
    "Tách ổn định & đầu tư mới. Kế hoạch tháng 11 thực thi mua bổ sung ổ cứng máy chủ; Đánh giá & rà soát bảo mật hệ thống thông tin công ty KTT, đề xuất phương án cho an toàn thông tin.",
  "it-kpi-2":
    "Tách thay thế Kami thử nghiệm cổng NPP. Đối soát công nợ CTT với MISA: đề xuất bổ sung resource kiểm thử. ZNS & đồng bộ bao/thùng: chưa thực hiện do chưa rõ nhu cầu, cần đầu ra từ Sale/Kho/Kế toán.",
  "it-kpi-3":
    "Tiếp tục Mobile App bán lẻ; Q4 nhờ Quản lý kho đánh giá tính hiệu quả vận hành. Phối hợp PP làm rõ hiện trạng LotNo & bao bì NCC.",
  "it-kpi-4":
    "Dừng phát triển ứng dụng Forecast Mua hàng in-house. Chuyển sang tiếp cận mới: Hỗ trợ team PP tham vấn giải pháp hệ thống mua hàng từ NCC và thẩm định khả thi vận hành.",
  "it-kpi-5":
    "Dừng học ML chuyên sâu (cty đã có nhân sự chuyên trách, chủ yếu trang bị kiến thức cá nhân). IT Hoàn thành khóa huấn luyện LDP; kèm cặp 1-1 cho bạn Tuấn ứng dụng AI chuyên sâu cách làm dự án với AI.",
  "it-kpi-6":
    "Đào tạo: Hoàn thành 100% chuỗi 3 buổi đào tạo AI ứng dụng cho CBNV các phòng ban; Tối ưu và cải tiến các quy trình vận hành liên quan đến các bộ phận Kinh Doanh - Kho - Kế toán (quy trình nội bộ IT & lưu trữ dữ liệu đạt 1/6).",
};

const KPI_METADATA = [
  { id: "it-kpi-1", name: "IT-1: Kiểm soát chi phí IT", weight: 0.05 },
  { id: "it-kpi-2", name: "IT-2: Cải tiến CRM & Cổng NPP", weight: 0.2 },
  { id: "it-kpi-3", name: "IT-3: App Kho & Quét LotNo", weight: 0.2 },
  { id: "it-kpi-4", name: "IT-4: Dự báo Mua hàng (ML)", weight: 0.25 },
  { id: "it-kpi-5", name: "IT-5: Đào tạo Machine Learning", weight: 0.05 },
  { id: "it-kpi-6", name: "IT-6: Tự động hóa & n8n", weight: 0.25 },
];

export const QuarterlyDashboard = (props: QuarterlyDashboardProps) => {
  return (
    <ErrorBoundary>
      <QuarterlyDashboardContent {...props} />
    </ErrorBoundary>
  );
};

interface QuarterlyDashboardProps {
  searchQuery?: string;
  expandedMode?: boolean;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportPdfTrigger?: number | { count: number; pageSize: string };
  exportPptxTrigger?: number;
  selectedYear?: string;
  setSelectedYear?: (year: string) => void;
  selectedPeriod?: string;
  setSelectedPeriod?: (period: string) => void;
  selectedDept?: "IT" | "CTY";
}

const getTaskDeliverable = (
  code: string,
  title: string,
  description: string,
) => {
  const c = code.trim();
  if (c === "1.1")
    return "File dữ liệu lịch sử 3 năm nhập/xuất/tồn (Excel, CSV)";
  if (c === "1.2")
    return "Cấu trúc kho dữ liệu database & thủ tục nạp dữ liệu hoàn chỉnh";
  if (c === "1.3") return "Mô hình học máy dự báo với độ chính xác >= 80%";
  if (c === "1.4")
    return "Quy trình/thủ tục lưu trữ tham số đầu vào XML và kết quả dự báo";
  if (c === "1.5")
    return "Dashboard hiển thị kết quả dự báo chênh lệch nhu cầu & mua hàng";
  if (c === "1.6")
    return "Tài liệu đào tạo & 100% nhân sự phòng PP sử dụng thành thạo";
  if (c === "2.1")
    return "Quy cách gen mã hàng/số lô và quy trình dán tem nhãn";
  if (c === "2.2")
    return "Quy trình số hóa quản lý số lô (tạo mới, cập nhật, truy vết)";
  if (c === "2.3")
    return "100% nhân viên kho sử dụng thành thạo App Kho quét mã";
  if (c === "2.4") return "App Kho nghiệm thu go-live vận hành chính thức";
  if (c === "3.1")
    return "Khảo sát hiện trạng, Gap Analysis bổ sung trường lý do trên CRM";
  if (c === "3.2")
    return "Cổng thông tin đặt hàng CRM dành cho NPP trên Web chạy thử";
  if (c === "3.3")
    return "Luồng ZNS gửi thông báo Zalo & cấu hình Email marketing tự động";
  if (c === "3.4")
    return "Hệ thống báo cáo đánh giá hiệu quả chăm sóc khách hàng";
  if (c === "4.1")
    return "Danh mục ưu tiên đề xuất 6 luồng tự động hóa quy trình";
  if (c === "4.2") return "6 luồng automation n8n vận hành chính thức";
  if (c === "4.3")
    return "Bộ tài liệu hướng dẫn sử dụng công cụ tự động hóa N8N";
  if (c === "4.4") return "3 lớp thực hành N8N cho các phòng ban hoàn thành";
  if (c === "5.0" || c === "5.1")
    return "Bản đề xuất lộ trình và chi phí học tập Machine Learning";
  if (c === "5.2")
    return "Chứng chỉ hoàn thành khóa học và áp dụng mô hình dự báo";
  if (c === "5.3" || c === "5.4")
    return "Báo cáo tổng kết ứng dụng ML thực tế năm 2026";

  if (description) {
    const match = description.match(/Đầu ra:\s*(.*)/i);
    if (match) return match[1];
    return description;
  }
  return "Nghiệm thu phần mềm golive thực tế";
};

const QuarterlyDashboardContent = (props: QuarterlyDashboardProps) => {
  const {
    searchQuery = "",
    expandedMode = false,
    presentationMode = false,
    setPresentationMode = () => {},
    exportPdfTrigger = 0,
    exportPptxTrigger = 0,
    selectedDept = "IT",
  } = props;
  const { toast } = useToast();
  const { t } = useTranslation();
  const { profile } = useAuth();

  // State filters
  const [localYear, setLocalYear] = useState<string>("2026");
  const selectedYear = props.selectedYear ?? localYear;
  const setSelectedYear = props.setSelectedYear ?? setLocalYear;

  const [localPeriod, setLocalPeriod] = useState<string>("Q1_Q2");
  const selectedPeriod = props.selectedPeriod ?? localPeriod;
  const setSelectedPeriod = props.setSelectedPeriod ?? setLocalPeriod;
  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const [localTasks, setLocalTasks] = useState<any[]>([]);
  const [wbsGroupBy, setWbsGroupBy] = useState<"none" | "quarter" | "kpi">(
    "quarter",
  );
  const [wbsStatusFilter, setWbsStatusFilter] = useState<
    "ALL" | "TODO" | "IN_PROGRESS" | "COMPLETED"
  >("ALL");
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [tempDescription, setTempDescription] = useState<string>("");
  const [isWbsModalOpen, setIsWbsModalOpen] = useState(false);
  const [selectedBscDetail, setSelectedBscDetail] = useState<{
    type: "perspective" | "status";
    value: string;
    title: string;
  } | null>(null);

  const [activeKpiId, setActiveKpiId] = useState<string | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [isEvidenceExpanded, setIsEvidenceExpanded] = useState(false);

  // Reset active KPI selected in modal when modal changes
  useEffect(() => {
    setActiveKpiId(null);
    setExpandedTaskId(null);
    setIsEvidenceExpanded(false);
  }, [selectedBscDetail]);

  const getGroupedTasks = () => {
    let filteredTasks = activeTasks;
    if (wbsStatusFilter !== "ALL") {
      filteredTasks = activeTasks.filter((t) => t.status === wbsStatusFilter);
    }

    if (wbsGroupBy === "none") {
      return [
        { key: "all", name: "Tất cả nhiệm vụ WBS", tasks: filteredTasks },
      ];
    }

    if (wbsGroupBy === "quarter") {
      const groups: Record<string, any[]> = {};
      filteredTasks.forEach((task: any, idx: number) => {
        const parentReport = reports?.find((r) => r.id === task.report_id);
        const periodText = parentReport
          ? `Quý ${parentReport.quarter}`
          : "Chưa xác định";
        if (!groups[periodText]) groups[periodText] = [];
        groups[periodText].push(task);
      });

      const sortedKeys = Object.keys(groups).sort((a, b) => a.localeCompare(b));
      return sortedKeys.map((k) => ({ key: k, name: k, tasks: groups[k] }));
    }

    if (wbsGroupBy === "kpi") {
      const groups: Record<string, any[]> = {};
      const kpiNameMap: Record<string, string> = {
        "it-kpi-1": "IT-1: Kiểm soát hiệu quả chi phí IT",
        "it-kpi-2": "IT-2: Cải tiến hệ thống CRM",
        "it-kpi-3": "IT-3: Nâng cao hiệu quả quản lý & vận hành Kho",
        "it-kpi-4": "IT-4: Nâng cao hiệu quả hoạt động mua hàng",
        "it-kpi-5": "IT-5: Nâng cao kỹ năng phân tích với Machine Learning",
        "it-kpi-6": "IT-6: Tự động hóa & Đào tạo N8N",
        "cty-kpi-1": "CTY-1: Doanh thu thuần",
        "cty-kpi-2": "CTY-2: Doanh thu sản phẩm mới",
        "cty-kpi-3": "CTY-3: Phân phối Michelin & NTN",
        "cty-kpi-4": "CTY-4: Khách hàng mới kênh công nghiệp",
        "cty-kpi-5": "CTY-5: Hệ thống CRM đáp ứng",
        "cty-kpi-6": "CTY-6: Tự động hóa 30%",
        "cty-kpi-7": "CTY-7: Nâng cao năng lực lãnh đạo",
        "cty-kpi-8": "CTY-8: Năng lực triển khai dự án",
        "cty-kpi-9": "CTY-9: Tuyển dụng nguồn lực",
      };

      filteredTasks.forEach((task: any) => {
        const match = task.title.match(/^(\d+\.\d+)/);
        const code = match ? match[1] : "";
        let kpiId = task.kpiId || task.kpi_id || "";
        if (!kpiId && code) {
          if (code.startsWith("1.")) kpiId = "it-kpi-1";
          else if (code.startsWith("2.")) kpiId = "it-kpi-2";
          else if (code.startsWith("3.")) kpiId = "it-kpi-3";
          else if (code.startsWith("4.")) kpiId = "it-kpi-4";
          else if (code.startsWith("5.")) kpiId = "it-kpi-5";
          else if (code.startsWith("6.")) kpiId = "it-kpi-6";
        }
        const kpiName = kpiNameMap[kpiId] || "Chỉ số khác / Chưa phân loại";
        if (!groups[kpiName]) groups[kpiName] = [];
        groups[kpiName].push(task);
      });

      const sortedKeys = Object.keys(groups).sort((a, b) => a.localeCompare(b));
      return sortedKeys.map((k) => ({ key: k, name: k, tasks: groups[k] }));
    }

    return [];
  };

  // 1. QUERY: Fetch dynamic KPI definitions from app_config (Database driven)
  const { data: configData } = useQuery({
    queryKey: ["bsc-app-config-dashboard"],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value")
        .in("key", ["bsc.kpis.definitions", "bsc.kpi_progress.override"]);

      if (error || !data) return null;

      const definitionsStr = data.find(
        (item) => item.key === "bsc.kpis.definitions",
      )?.value;
      const progressOverrideStr = data.find(
        (item) => item.key === "bsc.kpi_progress.override",
      )?.value;

      const definitions = definitionsStr ? JSON.parse(definitionsStr) : null;
      if (definitions) {
        definitions.progressOverrides = progressOverrideStr
          ? typeof progressOverrideStr === "string"
            ? JSON.parse(progressOverrideStr)
            : progressOverrideStr
          : null;
      }
      return definitions;
    },
  });

  // Fetch departments list from reports to show only departments with declared reports
  const { data: departments } = useQuery({
    queryKey: ["departments-list"],
    queryFn: async () => {
      const { data: reportsData, error: reportsError } = await supabase
        .from("bod_quarterly_reports")
        .select("department_id");
      if (reportsError) throw reportsError;

      const activeDeptCodes = Array.from(
        new Set(
          (reportsData || []).map((r) => r.department_id).filter(Boolean),
        ),
      );
      if (activeDeptCodes.length === 0) {
        activeDeptCodes.push("IT", "CTY"); // ensure default fallback
      }

      const { data: deptsData, error: deptsError } = await supabase
        .from("departments")
        .select("*")
        .in("code", activeDeptCodes)
        .order("sort_order");
      if (deptsError) throw deptsError;

      return deptsData || [];
    },
  });

  // 2. QUERY: Fetch dynamic quarterly reports & tasks
  const { data: reports, isLoading: isLoadingReports } = useQuery({
    queryKey: ["bod-quarterly-dashboard-reports", selectedYear, selectedDept],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      let query = supabase
        .from("bod_quarterly_reports")
        .select(
          `
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `,
        )
        .eq("year", parseInt(selectedYear));

      if (selectedDept !== "CTY") {
        query = query.in("department_id", [selectedDept, "CTY"]);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });

  // 3. QUERY: Fetch budget items & calculate spend dynamically (5 nguồn chi phí)
  const { data: budgetData } = useQuery({
    queryKey: ["bod-dashboard-budget-summary", selectedYear, selectedPeriod],
    refetchOnWindowFocus: false,
    queryFn: () => fetchDynamicBudgetData(selectedYear, selectedPeriod),
  });

  // Lightbox Modal state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxEvidences, setLightboxEvidences] = useState<any[]>([]);
  const [lightboxKpiName, setLightboxKpiName] = useState("");
  const [lightboxKpiId, setLightboxKpiId] = useState("");
  const [activeEvIdx, setActiveEvIdx] = useState(0);

  const openLightbox = (
    kpiName: string,
    evidence: any[],
    evidenceIdx: number,
    kpiId?: string,
  ) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxKpiId(kpiId || "");
    setLightboxOpen(true);
  };

  const handleEvidenceEditPrompt = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;

    const ev = lightboxEvidences[activeEvIdx];
    const newCaption = prompt(
      "Nhập mô tả/chú thích mới cho ảnh minh chứng:",
      ev.caption,
    );
    if (newCaption === null) return;

    const newAuthor = prompt(
      "Nhập tên người thực hiện/cập nhật mới:",
      ev.author || profile?.full_name || "",
    );
    if (newAuthor === null) return;

    try {
      const currentDefs = configData?.IT || FALLBACK_KPI_DEFINITIONS.IT;

      const updatedDefs = currentDefs.map((k: any) => {
        if (k.id === lightboxKpiId) {
          const updatedEv = (k.evidence || []).map((item: any, idx: number) => {
            if (idx === activeEvIdx) {
              return {
                ...item,
                caption: newCaption.trim() || item.caption,
                author: newAuthor.trim() || item.author,
                date: new Date().toLocaleDateString("vi-VN"),
              };
            }
            return item;
          });
          return { ...k, evidence: updatedEv };
        }
        return k;
      });

      const updatedConfig = {
        ...(configData || {}),
        IT: updatedDefs,
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedConfig) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });
      queryClient.invalidateQueries({
        queryKey: ["bsc-app-config-action-plan"],
      });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-editor"] });

      const updatedEvList = [...lightboxEvidences];
      updatedEvList[activeEvIdx] = {
        ...updatedEvList[activeEvIdx],
        caption: newCaption.trim() || updatedEvList[activeEvIdx].caption,
        author: newAuthor.trim() || updatedEvList[activeEvIdx].author,
        date: new Date().toLocaleDateString("vi-VN"),
      };
      setLightboxEvidences(updatedEvList);

      toast({
        title: "Cập nhật thành công",
        description: "Thông tin minh chứng đã được cập nhật.",
        variant: "default",
      });
    } catch (err: any) {
      console.error("Edit evidence error:", err);
      toast({
        title: "Lỗi cập nhật",
        description: err.message || "Không thể cập nhật thông tin minh chứng.",
        variant: "destructive",
      });
    }
  };

  const handleEvidenceDelete = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;

    const confirmDelete = window.confirm(
      "Bạn có chắc chắn muốn xóa ảnh minh chứng này?",
    );
    if (!confirmDelete) return;

    try {
      const currentDefs = configData?.IT || FALLBACK_KPI_DEFINITIONS.IT;

      const updatedDefs = currentDefs.map((k: any) => {
        if (k.id === lightboxKpiId) {
          const updatedEv = (k.evidence || []).filter(
            (_: any, idx: number) => idx !== activeEvIdx,
          );
          return { ...k, evidence: updatedEv };
        }
        return k;
      });

      const updatedConfig = {
        ...(configData || {}),
        IT: updatedDefs,
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedConfig) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });
      queryClient.invalidateQueries({
        queryKey: ["bsc-app-config-action-plan"],
      });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-editor"] });

      toast({
        title: "Xóa thành công",
        description: "Ảnh minh chứng đã được xóa.",
        variant: "default",
      });

      setLightboxOpen(false);
    } catch (err: any) {
      console.error("Delete evidence error:", err);
      toast({
        title: "Lỗi xóa",
        description: err.message || "Không thể xóa ảnh minh chứng.",
        variant: "destructive",
      });
    }
  };

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const uploadEvidenceFile = async (kpiId: string, file: File) => {
    const caption = prompt("Nhập mô tả/chú thích cho ảnh minh chứng:");
    if (caption === null) return;

    const author = prompt(
      "Nhập tên người thực hiện/cập nhật minh chứng:",
      profile?.full_name || "",
    );
    if (author === null) return;

    const cleanCaption = caption.trim() || "Ảnh minh chứng";
    const authorName =
      author.trim() ||
      profile?.full_name ||
      profile?.email ||
      "Người thực hiện";
    const dateStr = new Date().toLocaleDateString("vi-VN");

    try {
      let fileUrl = "";
      const fileExt = file.name.split(".").pop() || "png";
      const fileName = `${kpiId}-${Date.now()}.${fileExt}`;
      const filePath = `evidence/${fileName}`;

      const { data, error } = await supabase.storage
        .from("company-documents")
        .upload(filePath, file, { cacheControl: "3600", upsert: true });

      if (data && !error) {
        const { data: publicUrlData } = supabase.storage
          .from("company-documents")
          .getPublicUrl(filePath);
        fileUrl = publicUrlData.publicUrl;
      } else {
        console.warn(
          "Storage upload failed, falling back to Base64:",
          error?.message,
        );
        fileUrl = await convertToBase64(file);
      }

      const newEv = {
        src: fileUrl,
        caption: cleanCaption,
        date: dateStr,
        author: authorName,
      };

      const currentDefs = configData?.IT || FALLBACK_KPI_DEFINITIONS.IT;

      const updatedDefs = currentDefs.map((k: any) => {
        if (k.id === kpiId) {
          return {
            ...k,
            evidence: [...(k.evidence || []), newEv],
          };
        }
        return k;
      });

      const updatedConfig = {
        ...(configData || {}),
        IT: updatedDefs,
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedConfig) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });
      queryClient.invalidateQueries({
        queryKey: ["bsc-app-config-action-plan"],
      });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-editor"] });

      toast({
        title: "Tải lên thành công",
        description: "Bằng chứng mới đã được thêm vào KPI.",
        variant: "default",
      });
    } catch (err: any) {
      console.error("Upload evidence error:", err);
      toast({
        title: "Lỗi tải lên",
        description: err.message || "Không thể lưu bằng chứng mới.",
        variant: "destructive",
      });
    }
  };

  const handleEvidenceUpload = async (
    kpiId: string,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await uploadEvidenceFile(kpiId, file);
  };

  const handleEvidencePaste = async (
    kpiId: string,
    event: React.ClipboardEvent<HTMLDivElement>,
  ) => {
    const items = event.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          event.preventDefault();
          await uploadEvidenceFile(kpiId, file);
          break;
        }
      }
    }
  };

  useEffect(() => {
    let dbTasks = [];
    let fallbackTasks = [];

    const { start, end } = getQuarterRange(selectedPeriod);

    for (let q = start; q <= end; q++) {
      const qTasks = MOCK_TASKS.IT[`Q${q}`] || [];
      fallbackTasks.push(...qTasks);
    }

    if (reports && reports.length > 0) {
      reports.forEach((r) => {
        if (
          (r.department_id === "IT" || r.department_id === "CTY") &&
          r.quarter >= start &&
          r.quarter <= end &&
          r.tasks &&
          r.tasks.length > 0
        ) {
          dbTasks.push(...r.tasks);
        }
      });
    }

    // Map database tasks cleanly with KPI link matching
    const mappedDbTasks = dbTasks.map((t: any) => {
      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";

      let kpiId = t.kpi_id || t.kpiId || "";
      if (!kpiId) {
        const desc = (t.description || t.deliverable || "").toLowerCase();
        const title = (t.title || "").toLowerCase();
        if (
          desc.includes("[kpi 6") ||
          title.includes("n8n") ||
          title.includes("automation") ||
          desc.includes("n8n") ||
          desc.includes("automation")
        ) {
          kpiId = "it-kpi-6";
        } else if (
          desc.includes("[kpi 5") ||
          title.includes("machine learning") ||
          title.includes("ml") ||
          desc.includes("machine learning") ||
          desc.includes("ml")
        ) {
          kpiId = "it-kpi-5";
        } else if (desc.includes("[kpi 4")) {
          kpiId = "it-kpi-4";
        } else if (desc.includes("[kpi 3")) {
          kpiId = "it-kpi-3";
        } else if (desc.includes("[kpi 2")) {
          kpiId = "it-kpi-2";
        } else if (desc.includes("[kpi 1")) {
          kpiId = "it-kpi-1";
        } else {
          if (code.startsWith("1.")) kpiId = "it-kpi-1";
          else if (code.startsWith("2.")) kpiId = "it-kpi-2";
          else if (code.startsWith("3.")) kpiId = "it-kpi-3";
          else if (code.startsWith("4.")) kpiId = "it-kpi-4";
          else if (code.startsWith("5.")) kpiId = "it-kpi-5";
          else if (code.startsWith("6.")) kpiId = "it-kpi-6";
        }
      }

      return {
        id: t.id,
        kpiId,
        code: code || t.code || "",
        title: t.title,
        deliverable: t.description || t.deliverable || "",
        owner: t.owner || "IT & Vendor",
        progress: t.progress || 0,
        report_id: t.report_id || "",
      };
    });

    // Merge fallback tasks to ensure full dashboard representation for KPIs without DB tasks
    const mergedTasks = [...mappedDbTasks];
    fallbackTasks.forEach((ft: any) => {
      const kpiHasDbTasks = mappedDbTasks.some((dt) => dt.kpiId === ft.kpiId);
      if (!kpiHasDbTasks) {
        mergedTasks.push(ft);
      }
    });

    setLocalTasks(mergedTasks);
  }, [reports, selectedPeriod]);

  const handleTaskProgressChange = (taskId: string, progress: number) => {
    setLocalTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, progress } : t)),
    );
  };

  const handleTaskProgressCommit = async (taskId: string, progress: number) => {
    setLocalTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, progress } : t)),
    );

    try {
      const dbStatus =
        progress === 100 ? "COMPLETED" : progress > 0 ? "IN_PROGRESS" : "TODO";

      if (!taskId.startsWith("mock-")) {
        const { error } = await supabase
          .from("bod_quarterly_tasks")
          .update({ progress, status: dbStatus })
          .eq("id", taskId);
        if (error) throw error;

        queryClient.invalidateQueries({
          queryKey: ["bod-quarterly-dashboard-reports"],
        });
        queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
        queryClient.invalidateQueries({ queryKey: ["manager-bod-reports"] });

        toast({
          title: "Đã cập nhật tiến độ",
          description: `Nhiệm vụ đã được lưu: ${progress}%`,
          duration: 2000,
        });
      }
    } catch (err: any) {
      toast({
        title: "Lỗi cập nhật tiến độ",
        description: err.message || "Không thể tự động lưu tiến độ.",
        variant: "destructive",
      });
    }
  };

  const syncMutation = useMutation({
    mutationFn: async () => {
      // 1. Determine quarters involved
      const { start, end } = getQuarterRange(selectedPeriod);
      const quarters: number[] = [];
      for (let q = start; q <= end; q++) {
        quarters.push(q);
      }

      // 2. Resolve or create report ID for each quarter for IT
      const resolvedReportIds: Record<number, string> = {};
      for (const q of quarters) {
        // Look up in reports from cache
        const cacheRep = reports?.find(
          (r) => r.quarter === q && r.department_id === "IT",
        );
        if (cacheRep?.id) {
          resolvedReportIds[q] = cacheRep.id;
          continue;
        }

        // Query database just in case
        const { data: dbRep } = await supabase
          .from("bod_quarterly_reports")
          .select("id")
          .eq("year", parseInt(selectedYear))
          .eq("quarter", q)
          .eq("department_id", "IT")
          .maybeSingle();

        if (dbRep?.id) {
          resolvedReportIds[q] = dbRep.id;
        } else {
          // Create report
          const { data: newRep, error: repErr } = await supabase
            .from("bod_quarterly_reports")
            .insert({
              department_id: "IT",
              year: parseInt(selectedYear),
              quarter: q,
              status: "DRAFT",
              manager_id: profile?.id || null,
            })
            .select("id")
            .single();
          if (repErr) throw repErr;
          resolvedReportIds[q] = newRep.id;
        }
      }

      // 3. Save tasks
      for (const t of localTasks) {
        const dbStatus =
          t.progress === 100
            ? "COMPLETED"
            : t.progress > 0
              ? "IN_PROGRESS"
              : "TODO";

        if (t.id.startsWith("mock-")) {
          // Identify the quarter of the mock task
          let q = 1;
          if (MOCK_TASKS.IT.Q1?.some((m: any) => m.id === t.id)) q = 1;
          else if (MOCK_TASKS.IT.Q2?.some((m: any) => m.id === t.id)) q = 2;
          else if (MOCK_TASKS.IT.Q3?.some((m: any) => m.id === t.id)) q = 3;
          else if (MOCK_TASKS.IT.Q4?.some((m: any) => m.id === t.id)) q = 4;
          else {
            // fallback using code prefix
            q = quarters[0];
          }

          const repId = resolvedReportIds[q];
          if (!repId) continue;

          const { error: insErr } = await supabase
            .from("bod_quarterly_tasks")
            .insert({
              report_id: repId,
              title: t.title,
              description: t.description || t.deliverable || "",
              progress: t.progress,
              status: dbStatus,
            });
          if (insErr) throw insErr;
        } else {
          // Update existing database task
          const { error: updErr } = await supabase
            .from("bod_quarterly_tasks")
            .update({
              progress: t.progress,
              status: dbStatus,
              description: t.description,
            })
            .eq("id", t.id);
          if (updErr) throw updErr;
        }
      }

      // 4. Update statuses of the active reports
      for (const q of quarters) {
        const repId = resolvedReportIds[q];
        if (!repId) continue;

        // Fetch current tasks for this report
        const { data: currentTasks } = await supabase
          .from("bod_quarterly_tasks")
          .select("progress")
          .eq("report_id", repId);

        if (currentTasks && currentTasks.length > 0) {
          const allCompleted = currentTasks.every(
            (task) => task.progress === 100,
          );
          const { error: repErr } = await supabase
            .from("bod_quarterly_reports")
            .update({ status: allCompleted ? "COMPLETED" : "DRAFT" })
            .eq("id", repId);
          if (repErr) throw repErr;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["bod-quarterly-dashboard-reports", selectedYear],
      });
      toast({
        title: "Đồng bộ thành công",
        description:
          "Tiến độ công việc đã được cập nhật trực tiếp lên cơ sở dữ liệu Supabase.",
        variant: "default",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Lỗi đồng bộ",
        description:
          err.message || "Không thể đồng bộ dữ liệu lên cơ sở dữ liệu.",
        variant: "destructive",
      });
    },
  });

  const dashboardRef = useRef<HTMLDivElement>(null);

  // Listen to parent PDF export trigger
  useEffect(() => {
    const triggerCount =
      typeof exportPdfTrigger === "number"
        ? exportPdfTrigger
        : exportPdfTrigger?.count;
    const pageSize =
      typeof exportPdfTrigger === "number"
        ? "A4_LANDSCAPE"
        : exportPdfTrigger?.pageSize;

    if (triggerCount > 0 && dashboardRef.current) {
      exportToPdf(
        dashboardRef.current,
        `[${selectedDept}].Bao cao tong quan_${getExportDateStr()}.pdf`,
        `${selectedDept === "CTY" ? "Cong ty" : selectedDept} - ${getPeriodDisplayName(selectedPeriod)} ${selectedYear}`,
        pageSize as any,
      );
    }
  }, [exportPdfTrigger, selectedDept, selectedPeriod, selectedYear]);

  // Listen to parent PPTX export trigger
  useEffect(() => {
    if (exportPptxTrigger > 0) {
      const runPptxExport = async () => {
        const bscScore = kpiChartData.reduce(
          (acc: number, curr: any) => acc + (curr.score || 0),
          0,
        );
        const kpiTotal = kpiChartData.length;
        const kpiAchieved = kpiChartData.filter(
          (k: any) => k.status === "achieved",
        ).length;
        const kpiWarning = kpiChartData.filter(
          (k: any) => k.status === "warning",
        ).length;
        const kpiMissed = kpiChartData.filter(
          (k: any) => k.status === "missed",
        ).length;

        const budgetPlanValue = budgetData
          ? (budgetData.totalPlanned / 1000000).toFixed(1)
          : "0";
        const budgetActualValue = budgetData
          ? (budgetData.actualSpent / 1000000).toFixed(1)
          : "0";
        const budgetUsedPercent = budgetData
          ? (budgetData.actualSpent / (budgetData.totalPlanned || 1)) * 100
          : 0;

        const tasksDone = activeTasks.filter(
          (t: any) => t.progress === 100,
        ).length;
        const tasksTotal = activeTasks.length;
        const taskCompletionPercent =
          tasksTotal > 0 ? (tasksDone / tasksTotal) * 100 : 0;

        const ragLabelVal =
          bscScore >= 75
            ? "Đạt yêu cầu"
            : bscScore >= 50
              ? "Cảnh báo"
              : "Chưa đạt";

        const exportData: ExportReportData = {
          title: `Báo cáo Quý — BSC & KPI Phòng IT`,
          subtitle: `Chi tiết kết quả thực hiện mục tiêu chiến lược phòng IT`,
          department: "Phòng IT",
          year: parseInt(selectedYear),
          period: getPeriodDisplayName(selectedPeriod),
          metrics: {
            totalWeight: 100,
            ragLabel: ragLabelVal,
            budgetUsed: budgetUsedPercent,
            budgetPlan: budgetPlanValue,
            budgetActual: budgetActualValue,
            taskCompletion: taskCompletionPercent,
            tasksDone: tasksDone,
            tasksTotal: tasksTotal,
            bscScore: bscScore,
            kpiTotal: kpiTotal,
            kpiAchieved: kpiAchieved,
            kpiWarning: kpiWarning,
            kpiMissed: kpiMissed,
          },
          kpis: kpiChartData.map((k: any) => ({
            code: k.code || k.id,
            title: k.name || k.title,
            weight: k.weight || 0,
            target: k.target || "100%",
            progress: k.progress || 0,
            score: k.score || 0,
            status: k.status || "missed",
            notes: KPI_NOTES[k.id] || k.notes || "",
          })),
          budgetItems: budgetData
            ? budgetData.items.map((item: any) => ({
                name: item.name,
                budget: Math.round(item.planned / 1000000),
                actual: Math.round(item.spent / 1000000),
              }))
            : [],
        };

        await exportToPptx(
          exportData,
          `tong-quan-bsc-kpi-${selectedDept.toLowerCase()}-${selectedYear}-${selectedPeriod}.pptx`,
        );
      };
      runPptxExport();
    }
  }, [exportPptxTrigger]);
  // ESC key to exit presentation mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && presentationMode) {
        setPresentationMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [presentationMode]);

  const qNum = parseInt(selectedPeriod.replace("Q", ""));
  const activeReport = reports?.find(
    (r) => r.quarter === qNum && r.department_id === selectedDept,
  );
  const dbTasks = activeReport?.tasks || [];
  const activeTasks = localTasks;

  const resolvedKpis =
    selectedDept === "CTY"
      ? configData?.CTY || FALLBACK_KPI_DEFINITIONS.CTY
      : configData?.[selectedDept] ||
        FALLBACK_KPI_DEFINITIONS[selectedDept] ||
        [];

  const getKpiOverride = (kpiId: string) => {
    const overrides = configData?.progressOverrides;
    if (
      overrides &&
      overrides[selectedYear] &&
      overrides[selectedYear][selectedPeriod]
    ) {
      const val = overrides[selectedYear][selectedPeriod][kpiId];
      if (val !== undefined && val !== null) {
        return val;
      }
    }
    return undefined;
  };

  // Generic helper to resolve progress for any KPI in any department
  const resolveKpiProgressFromDb = (kpiId: string, dept: string): number => {
    const overrideVal = getKpiOverride(kpiId);
    if (overrideVal !== undefined) return overrideVal;

    // Gather tasks for this KPI from reports
    const deptReports =
      reports?.filter((r: any) => r.department_id === dept) || [];
    const { start, end } = getQuarterRange(selectedPeriod);
    const activeDeptReports = deptReports.filter(
      (r: any) => r.quarter >= start && r.quarter <= end,
    );

    const dbTasks: any[] = [];
    activeDeptReports.forEach((r: any) => {
      if (r.tasks && r.tasks.length > 0) {
        dbTasks.push(...r.tasks);
      }
    });

    // If active dept, we can also look at localTasks state (which holds modifications before sync)
    let tasksToUse = dbTasks;
    if (dept === selectedDept && localTasks.length > 0) {
      tasksToUse = localTasks;
    }

    const relatedTasks = tasksToUse.filter((t: any) => {
      let taskKpiId = t.kpiId || t.kpi_id;
      if (!taskKpiId && dept === "IT") {
        const desc = (t.description || t.deliverable || "").toLowerCase();
        const title = (t.title || "").toLowerCase();
        if (
          desc.includes("[kpi 6") ||
          title.includes("n8n") ||
          title.includes("automation")
        ) {
          taskKpiId = "it-kpi-6";
        } else if (
          desc.includes("[kpi 5") ||
          title.includes("machine learning") ||
          title.includes("ml")
        ) {
          taskKpiId = "it-kpi-5";
        } else if (desc.includes("[kpi 4")) {
          taskKpiId = "it-kpi-4";
        } else if (desc.includes("[kpi 3")) {
          taskKpiId = "it-kpi-3";
        } else if (desc.includes("[kpi 2")) {
          taskKpiId = "it-kpi-2";
        } else if (desc.includes("[kpi 1")) {
          taskKpiId = "it-kpi-1";
        } else {
          const match = t.title.match(/^(\d+\.\d+)/);
          const code = match ? match[1] : "";
          if (code) {
            if (code.startsWith("1.")) taskKpiId = "it-kpi-1";
            else if (code.startsWith("2.")) taskKpiId = "it-kpi-2";
            else if (code.startsWith("3.")) taskKpiId = "it-kpi-3";
            else if (code.startsWith("4.")) taskKpiId = "it-kpi-4";
            else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
            else if (code.startsWith("6.")) taskKpiId = "it-kpi-6";
          }
        }
      }
      return taskKpiId === kpiId;
    });

    if (relatedTasks.length > 0) {
      const sum = relatedTasks.reduce(
        (acc: number, t: any) => acc + (t.progress || 0),
        0,
      );
      return sum / relatedTasks.length;
    }

    // Dynamic fallback for IT-1 budget if no tasks exist
    if (kpiId === "it-kpi-1" && dept === "IT") {
      const plan = budgetData?.totalPlanned;
      const spt = budgetData?.actualSpent;
      if (plan === undefined || plan === 0) {
        const { end } = getQuarterRange(selectedPeriod);
        return end === 1 ? 25 : end === 2 ? 50 : end === 3 ? 75 : 100;
      } else {
        const os = Math.max(0, spt - plan);
        const osRate = os / plan;
        if (osRate > 0.05) return 0;
        const { end } = getQuarterRange(selectedPeriod);
        const basePct = end === 1 ? 25 : end === 2 ? 50 : end === 3 ? 75 : 100;
        const savingsRate = (plan - spt) / plan;
        return Math.min(
          100,
          Math.max(
            0,
            Math.round(basePct + savingsRate * 100 * (basePct / 100)),
          ),
        );
      }
    }

    return 0;
  };

  const kpiChartData = resolvedKpis.map((kpi: any) => {
    let progress: number | null = null;
    const overrideVal = getKpiOverride(kpi.id);

    if (overrideVal !== undefined) {
      progress = overrideVal;
    } else if (selectedDept === "CTY") {
      if (kpi.contributions && kpi.contributions.length > 0) {
        let total = 0;
        kpi.contributions.forEach((contrib: any) => {
          total +=
            resolveKpiProgressFromDb(contrib.kpiId, contrib.deptId) *
            contrib.share;
        });
        progress = total;
      } else if (kpi.id === "cty-kpi-5") {
        progress = resolveKpiProgressFromDb("it-kpi-2", "IT") * 0.5;
      } else if (kpi.id === "cty-kpi-6") {
        progress = resolveKpiProgressFromDb("it-kpi-6", "IT") * 0.5;
      } else if (kpi.id === "cty-kpi-8") {
        const it2 = resolveKpiProgressFromDb("it-kpi-2", "IT");
        const it3 = resolveKpiProgressFromDb("it-kpi-3", "IT");
        const it4 = resolveKpiProgressFromDb("it-kpi-4", "IT");
        progress = ((it2 + it3 + it4) / 3) * 0.6;
      } else {
        progress = null;
      }
    } else {
      progress = resolveKpiProgressFromDb(kpi.id, selectedDept);
    }

    let achievementRate = progress;
    let status: "achieved" | "warning" | "missed" = "missed";

    if (progress !== null) {
      if (selectedDept === "IT" && kpi.id === "it-kpi-1") {
        const { end } = getQuarterRange(selectedPeriod);
        const targetProgress =
          end === 1 ? 25 : end === 2 ? 50 : end === 3 ? 75 : 100;
        achievementRate =
          targetProgress > 0 ? (progress / targetProgress) * 100 : 100;

        if (achievementRate >= 85) status = "achieved";
        else if (achievementRate >= 70) status = "warning";
        else status = "missed";
      } else {
        if (progress >= 85) status = "achieved";
        else if (progress >= 70) status = "warning";
      }
    }

    return {
      id: kpi.id,
      name: kpi.name,
      objective: kpi.objective,
      progress: progress,
      achievementRate,
      status,
      weightText: `${(kpi.weight * 100).toFixed(0)}%`,
      weight: kpi.weight,
      evidence: kpi.evidence || [],
      weightedScore: progress !== null ? progress * kpi.weight : 0,
      targetVal: kpi.targetText || kpi.targetYear || kpi.targetVal,
    };
  });

  const perspectiveDefs =
    selectedDept === "CTY"
      ? [
          { name: "Tài chính", maxWeight: 45, kpiCount: 2 },
          { name: "Khách hàng", maxWeight: 10, kpiCount: 2 },
          { name: "Quy trình nội bộ", maxWeight: 15, kpiCount: 2 },
          { name: "Học hỏi & Phát triển", maxWeight: 30, kpiCount: 3 },
        ]
      : [
          { name: "Tài chính", maxWeight: 5, kpiCount: 1 },
          { name: "Khách hàng", maxWeight: 20, kpiCount: 1 },
          { name: "Quy trình nội bộ", maxWeight: 45, kpiCount: 2 },
          { name: "Học hỏi & Phát triển", maxWeight: 30, kpiCount: 2 },
        ];

  // Calculate perspectives breakdown dynamically
  const perspectives = perspectiveDefs.map((p) => {
    const kpis = kpiChartData.filter((k: any) => {
      const definition = resolvedKpis.find((rk: any) => rk.id === k.id);
      return (
        definition?.perspective === p.name ||
        definition?.perspective?.replace("Ngữ cảnh ", "") === p.name
      );
    });

    const achieved = kpis.reduce(
      (sum: number, k: any) =>
        sum + (k.progress !== null ? k.progress * k.weight : 0),
      0,
    );
    const progressRate = p.maxWeight > 0 ? (achieved / p.maxWeight) * 100 : 0;

    let RAG = "Chưa đạt";
    let RAGColor = "text-danger bg-danger-soft border-danger-soft/20";
    if (progressRate >= 85) {
      RAG = "Đạt";
      RAGColor = "text-success bg-success-soft border-success-soft/30";
    } else if (progressRate >= 70) {
      RAG = "Cảnh báo";
      RAGColor = "text-warning bg-warning-soft border-warning-soft/30";
    }

    return {
      ...p,
      achieved,
      progressRate,
      RAG,
      RAGColor,
    };
  });

  const totalBscWeighted = kpiChartData.reduce(
    (acc, k) => acc + (k.progress !== null ? k.progress * k.weight : 0),
    0,
  );

  const totalTasks = activeTasks.length;
  const completedTasks = activeTasks.filter(
    (t: any) => t.progress === 100,
  ).length;
  const taskPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Dynamic Highlights based on Selected Department
  let highlightTitle = "Nâng cao hiệu quả quản lý & vận hành";
  let highlightValue = 0;
  let highlightKpiCode = "—";
  let highlightWeight = "0%";

  let riskTitle = "Chưa ghi nhận rủi ro lớn";
  let riskValue = 0;
  let riskKpiCode = "—";
  let riskWeight = "0%";
  let riskGap = 0;

  let blockerCount = 0;
  let blockerText = "Không có rủi ro nghiêm trọng";
  let blockerSubText = "Tiến độ đạt yêu cầu";

  if (selectedDept === "CTY") {
    const cty3 = kpiChartData.find((k) => k.id === "cty-kpi-3");
    highlightTitle =
      cty3 && cty3.progress !== null
        ? cty3.name
        : "Đạt quyền phân phối Michelin & NTN";
    highlightValue = cty3 && cty3.progress !== null ? cty3.progress : 0;
    highlightKpiCode = "CTY-3";
    highlightWeight = "5%";

    const cty6 = kpiChartData.find((k) => k.id === "cty-kpi-6");
    riskTitle =
      cty6 && cty6.progress !== null
        ? cty6.name
        : "30% quy trình nội bộ được tự động hóa";
    riskValue = cty6 && cty6.progress !== null ? cty6.progress : 0;
    riskKpiCode = "CTY-6";
    riskWeight = "10%";
    riskGap = 30 - riskValue;

    blockerCount = kpiChartData.filter(
      (k: any) => k.progress !== null && k.progress < 85,
    ).length;
    blockerText = `${blockerCount} chỉ số cần cải thiện tiến độ`;
    blockerSubText = "Cần tăng cường hỗ trợ liên phòng ban";
  } else if (selectedDept === "IT") {
    const isQ3OrLater =
      selectedPeriod === "Q3" ||
      selectedPeriod === "Q1_Q3" ||
      selectedPeriod === "Q4" ||
      selectedPeriod === "Q3_Q4" ||
      selectedPeriod === "Q1_Q4" ||
      selectedPeriod === "YEAR";

    if (isQ3OrLater) {
      // Dynamic computation for IT
      const validKpis = kpiChartData.filter((k: any) => k.progress !== null);
      const sortedByProgress = [...validKpis].sort((a, b) => b.progress! - a.progress!);
      const sortedByWeightedGap = [...validKpis].sort(
        (a, b) => (100 - b.progress!) * b.weight - (100 - a.progress!) * a.weight
      );

      if (sortedByProgress.length > 0) {
        const topKpi = sortedByProgress[0];
        highlightTitle = topKpi.objective || topKpi.name;
        highlightValue = topKpi.progress || 0;
        const kpiIndex = kpiChartData.findIndex((k) => k.id === topKpi.id) + 1;
        highlightKpiCode = `IT-${kpiIndex}`;
        highlightWeight = `${(topKpi.weight * 100).toFixed(0)}%`;
      }

      if (sortedByWeightedGap.length > 0) {
        const worstKpi = sortedByWeightedGap[0];
        riskTitle = worstKpi.objective || worstKpi.name;
        riskValue = worstKpi.progress || 0;
        const kpiIndex = kpiChartData.findIndex((k) => k.id === worstKpi.id) + 1;
        riskKpiCode = `IT-${kpiIndex}`;
        riskWeight = `${(worstKpi.weight * 100).toFixed(0)}%`;
        riskGap = 100 - riskValue;
      }

      blockerCount = kpiChartData.filter(
        (k: any) => k.progress !== null && k.progress < 85,
      ).length;
      blockerText = `${blockerCount} KPI cần cải thiện hoặc điều chỉnh`;
      blockerSubText = "Cần rà soát và hỗ trợ tháo gỡ";
    } else {
      const it3 = kpiChartData.find((k) => k.id === "it-kpi-3");
      highlightTitle =
        it3 && it3.progress !== null
          ? it3.name
          : "Launching APP kho đúng thời hạn";
      highlightValue = it3 && it3.progress !== null ? it3.progress : 0;
      highlightKpiCode = "IT-3";
      highlightWeight = "20%";

      const it6 = kpiChartData.find((k) => k.id === "it-kpi-6");
      riskTitle =
        it6 && it6.progress !== null
          ? it6.name
          : "Tổ chức đào tạo AI ứng dụng cho CBNV & triển khai Automation";
      riskValue = it6 && it6.progress !== null ? it6.progress : 0;
      riskKpiCode = "IT-6";
      riskWeight = "25%";
      riskGap = 100 - riskValue;

      blockerCount = kpiChartData.filter(
        (k: any) => k.progress !== null && k.progress < 85,
      ).length;
      blockerText = `${blockerCount} KPI cần cải thiện hoặc điều chỉnh`;
      blockerSubText = "Cần rà soát và hỗ trợ tháo gỡ";
    }
  } else {
    // Generic adaptive logic for other departments (HR, SALES, etc.)
    const sortedByProgress = [...kpiChartData]
      .filter((k) => k.progress !== null)
      .sort((a, b) => b.progress! - a.progress!);
    const sortedByGap = [...kpiChartData]
      .filter((k) => k.progress !== null)
      .sort((a, b) => 100 - a.progress! - (100 - b.progress!));

    if (sortedByProgress.length > 0) {
      const topKpi = sortedByProgress[0];
      highlightTitle = topKpi.objective || topKpi.name;
      highlightValue = topKpi.progress || 0;
      const kpiIndex = kpiChartData.findIndex((k) => k.id === topKpi.id) + 1;
      highlightKpiCode = `${selectedDept}-${kpiIndex}`;
      highlightWeight = `${(topKpi.weight * 100).toFixed(0)}%`;
    }

    if (sortedByGap.length > 0) {
      const worstKpi = sortedByGap[0];
      riskTitle = worstKpi.objective || worstKpi.name;
      riskValue = worstKpi.progress || 0;
      const kpiIndex = kpiChartData.findIndex((k) => k.id === worstKpi.id) + 1;
      riskKpiCode = `${selectedDept}-${kpiIndex}`;
      riskWeight = `${(worstKpi.weight * 100).toFixed(0)}%`;
      riskGap = 100 - riskValue;
    }

    blockerCount = kpiChartData.filter(
      (k: any) => k.progress !== null && k.progress < 85,
    ).length;
    blockerText =
      blockerCount > 0
        ? `${blockerCount} KPI cần cải thiện`
        : "Không có rủi ro nghiêm trọng";
    blockerSubText =
      blockerCount > 0
        ? "Cần rà soát và hỗ trợ tháo gỡ"
        : "Tiến độ đạt yêu cầu";
  }

  const isQ3OrLater =
    selectedPeriod === "Q3" ||
    selectedPeriod === "Q1_Q3" ||
    selectedPeriod === "Q4" ||
    selectedPeriod === "Q3_Q4" ||
    selectedPeriod === "Q1_Q4" ||
    selectedPeriod === "YEAR";

  const executiveNotes =
    selectedDept === "CTY"
      ? [
          {
            code: "CTY-1",
            label: "Tổng doanh thu thuần",
            note: "Doanh thu lũy kế đạt 92% kế hoạch năm, cần bứt phá doanh số Sp mới trong nửa cuối năm.",
          },
          {
            code: "CTY-3",
            label: "Phân phối chính thức",
            note: "Hoàn thành ký kết hợp đồng phân phối chính thức cho Michelin và NTN vượt tiến độ.",
          },
          {
            code: "CTY-5",
            label: "Cải tiến CRM",
            note: "CRM đáp ứng 60% yêu cầu, đang chờ Misa đồng bộ dữ liệu bao/thùng từ Kho.",
          },
          {
            code: "CTY-6",
            label: "Tự động hóa",
            note: "Triển khai dời sang Q3, hiện đang hoàn thành khảo sát 6 luồng quy trình ưu tiên.",
          },
          {
            code: "CTY-8",
            label: "Dự án thành công",
            note: "Tỷ lệ dự án thành công (đạt 36%) chịu ảnh hưởng do thay đổi scope dự án AI mua hàng.",
          },
          {
            code: "CTY-9",
            label: "Nguồn nhân lực",
            note: "Tỷ lệ đáp ứng tuyển dụng đạt 90%, IDP của nhóm Leaders đang triển khai đào tạo.",
          },
        ]
      : selectedDept === "IT"
        ? isQ3OrLater
          ? [
              {
                code: "IT-1",
                label: "Kiểm soát chi phí IT",
                note:
                  budgetData && budgetData.totalPlanned > 0
                    ? `Ngân sách còn dư ${((budgetData.totalPlanned - budgetData.actualSpent) / 1000000).toFixed(1)}M — ${budgetData.actualSpent <= budgetData.totalPlanned ? "Đạt trong ngân sách kỳ" : "Cảnh báo vượt ngân sách kỳ"}; đã rà soát bản quyền tài sản số trình BOD, dự toán mua sắm ổ cứng Server vào tháng 11 và đánh giá, rà soát an toàn thông tin hệ thống KTT.`
                    : "Đạt trong ngân sách kỳ; đã rà soát bản quyền tài sản số trình BOD, lên kế hoạch mua sắm ổ cứng Server vào tháng 11 và đánh giá an toàn thông tin hệ thống KTT.",
              },
              {
                code: "IT-2",
                label: "Cải tiến CRM",
                note: "Thử nghiệm thay thế Kami cho Khách hàng mới. Về đồng bộ công nợ CTT với MISA: Hiện chưa có phương án khả thi, cần bổ sung resource để mapping nguồn dữ liệu CRM - Kế toán (có thể phải xóa/reset số liệu cũ) và kiểm thử từng test case cụ thể tránh sai lệch số liệu.",
              },
              {
                code: "IT-3",
                label: "App Kho & Vận hành",
                note: "Quy trình 1 điểm nhập LotNo đạt 85%, Mobile App bán lẻ đạt 60%. Q4 nhờ Quản lý kho đánh giá tính hiệu quả & phù hợp vận hành khi dùng Mobile App cho kênh đại lý; chủ động phối hợp PP rà soát hiện trạng LotNo & bao bì NCC (hiện chưa nắm rõ tiến độ đi đến đâu).",
              },
              {
                code: "IT-4",
                label: "App dự báo mua hàng",
                note: "Scope change: Tạm dừng phát triển in-house theo định hướng BOD, chuyển sang hỗ trợ tham vấn chuyên môn và đánh giá giải pháp từ vendor.",
              },
              {
                code: "IT-5",
                label: "LDP & Kèm cặp AI",
                note: "IT Hoàn thành khóa huấn luyện LDP; kèm cặp 1-1 cho bạn Tuấn ứng dụng AI chuyên sâu cách làm dự án với AI.",
              },
              {
                code: "IT-6",
                label: "Đào tạo AI & Tự động hóa",
                note: "Hoàn thành 100% chuỗi 3 buổi đào tạo AI ứng dụng cho CBNV các phòng ban; Tối ưu và cải tiến các quy trình vận hành liên quan đến các bộ phận Kinh Doanh - Kho - Kế toán.",
              },
            ]
          : [
              {
                code: "IT-1",
                label: "Kiểm soát chi phí IT",
                note:
                  budgetData && budgetData.totalPlanned > 0
                    ? `Ngân sách còn dư ${((budgetData.totalPlanned - budgetData.actualSpent) / 1000000).toFixed(1)}M — ${budgetData.actualSpent <= budgetData.totalPlanned ? "Đạt trong ngân sách kỳ" : "Cảnh báo vượt ngân sách kỳ"}.`
                    : "Ngân sách còn dư 472.3M — cần rà soát các hạng mục Cloud, Camera, Zoom.",
              },
              {
                code: "IT-2",
                label: "Cải tiến CRM",
                note: "Blocker: chờ Misa phát triển trường số bao/số thùng để đồng bộ Kho ↔ CRM.",
              },
              {
                code: "IT-3",
                label: "App Kho & Vận hành",
                note: "Cần Kho phối hợp UAT bản mobile để đóng KPI.",
              },
              {
                code: "IT-4",
                label: "App dự báo mua hàng",
                note: "Scope change: BOD chuyển hướng sang dự án AI phân tích — IT không phát triển thêm.",
              },
              {
                code: "IT-5",
                label: "Phân tích data/ML",
                note: "Scope change: Cty đổi hướng tiếp cận — IT chuyển thành task tự nghiên cứu cá nhân.",
              },
              {
                code: "IT-6",
                label: "Tự động hóa & N8N",
                note: "Rủi ro lớn nhất — trọng số 25% nhưng mới 20%. Quyết định dời kế hoạch triển khai và đào tạo tập trung sang Q3.",
              },
            ]
        : kpiChartData.map((k: any, idx: number) => {
            return {
              code: `${selectedDept}-${k.stt || idx + 1}`,
              label: k.objective || k.name,
              note:
                k.notes ||
                `Không có rào cản hay ghi chú đặc biệt cho chỉ số này.`,
            };
          });

  // Gap Chart Data: Stacked horizontal bars (Score vs Gap)
  const gapChartData = kpiChartData
    .map((k: any) => {
      const maxVal = k.weight * 100;
      const scoreVal = k.weight * (k.progress !== null ? k.progress : 0);
      const gapVal = maxVal - scoreVal;

      // Determine color based on perspective
      let fill = "var(--primary)";
      const definition = resolvedKpis.find((rk: any) => rk.id === k.id);
      const p = definition?.perspective || "";
      if (p === "Tài chính") fill = "#35C7C0";
      else if (p === "Khách hàng") fill = "#7DD3FC";
      else if (p === "Quy trình nội bộ") fill = "#A78BFA";
      else if (p === "Học hỏi & Phát triển") fill = "#FB923C";

      return {
        code:
          k.code ||
          k.id
            .replace("it-kpi-", "IT-")
            .replace("cty-kpi-", "CTY-")
            .toUpperCase(),
        score: parseFloat(scoreVal.toFixed(1)),
        gap: parseFloat(gapVal.toFixed(1)),
        max: maxVal,
        fill,
      };
    })
    .sort((a, b) => {
      const numA = parseInt(a.code.replace(/\D/g, "") || "0", 10);
      const numB = parseInt(b.code.replace(/\D/g, "") || "0", 10);
      if (numA !== numB) return numA - numB;
      return a.code.localeCompare(b.code, undefined, { numeric: true });
    });

  // Radar Chart Data: Relative performance per perspective
  const radarChartData = perspectives.map((p) => ({
    subject: `${p.name} (${p.progressRate.toFixed(0)}%)`,
    A: parseFloat(p.progressRate.toFixed(1)),
    fullMark: 100,
  }));

  // KPI status lists for tooltip display on hover
  // KPI status lists for tooltip display on hover
  const achievedKpisList = kpiChartData
    .filter(
      (k: any) => typeof k.progress === "number" && k.status === "achieved",
    )
    .map(
      (k: any) =>
        `${k.code || k.id.replace(`${selectedDept.toLowerCase()}-kpi-`, `${selectedDept}-`).replace("it-kpi-", "IT-").replace("cty-kpi-", "CTY-").toUpperCase()} (${(k.progress as number).toFixed(0)}%)`,
    )
    .join(", ");
  const warningKpisList = kpiChartData
    .filter(
      (k: any) => typeof k.progress === "number" && k.status === "warning",
    )
    .map(
      (k: any) =>
        `${k.code || k.id.replace(`${selectedDept.toLowerCase()}-kpi-`, `${selectedDept}-`).replace("it-kpi-", "IT-").replace("cty-kpi-", "CTY-").toUpperCase()} (${(k.progress as number).toFixed(0)}%)`,
    )
    .join(", ");

  const missedKpisList = kpiChartData
    .filter((k: any) => typeof k.progress === "number" && k.status === "missed")
    .map(
      (k: any) =>
        `${k.code || k.id.replace(`${selectedDept.toLowerCase()}-kpi-`, `${selectedDept}-`).replace("it-kpi-", "IT-").replace("cty-kpi-", "CTY-").toUpperCase()} (${(k.progress as number).toFixed(0)}%)`,
    )
    .join(", ");

  // Dynamically resolve contribution data for CTY view
  const resolvedContributionsChartData = (() => {
    const ctyKpisWithContrib = resolvedKpis.filter(
      (k: any) => k.contributions && k.contributions.length > 0,
    );
    if (ctyKpisWithContrib.length > 0) {
      return ctyKpisWithContrib.map((kpi: any) => {
        let actualVal = 0;
        let maxVal = 0;
        const contribKpisStr: string[] = [];
        kpi.contributions.forEach((contrib: any) => {
          actualVal +=
            resolveKpiProgressFromDb(contrib.kpiId, contrib.deptId) *
            contrib.share;
          maxVal += contrib.share * 100;
          const kpiCode = contrib.kpiId
            .replace("it-kpi-", "IT-")
            .replace("cty-kpi-", "CTY-")
            .toUpperCase();
          contribKpisStr.push(`${contrib.deptId}-${kpiCode}`);
        });

        return {
          name: `${kpi.objective || kpi.name} (${kpi.id.toUpperCase().replace("CTY-KPI-", "CTY-")})`,
          max: maxVal,
          actual: parseFloat(actualVal.toFixed(1)),
          gap: parseFloat(Math.max(0, maxVal - actualVal).toFixed(1)),
          itKpis: contribKpisStr.join(", "),
        };
      });
    }

    // Default Fallback (for retrocompatibility with original mockups)
    return [
      {
        name: "CRM (CTY-5)",
        max: 50,
        actual: parseFloat(
          (resolveKpiProgressFromDb("it-kpi-2", "IT") * 0.5).toFixed(1),
        ),
        gap: parseFloat(
          Math.max(
            0,
            50 - resolveKpiProgressFromDb("it-kpi-2", "IT") * 0.5,
          ).toFixed(1),
        ),
        itKpis: "IT-2 (CRM & NPP)",
      },
      {
        name: "Tự động hóa (CTY-6)",
        max: 50,
        actual: parseFloat(
          (resolveKpiProgressFromDb("it-kpi-6", "IT") * 0.5).toFixed(1),
        ),
        gap: parseFloat(
          Math.max(
            0,
            50 - resolveKpiProgressFromDb("it-kpi-6", "IT") * 0.5,
          ).toFixed(1),
        ),
        itKpis: "IT-6 (Automation & n8n)",
      },
      {
        name: "Dự án (CTY-8)",
        max: 60,
        actual: parseFloat(
          (
            ((resolveKpiProgressFromDb("it-kpi-2", "IT") +
              resolveKpiProgressFromDb("it-kpi-3", "IT") +
              resolveKpiProgressFromDb("it-kpi-4", "IT")) /
              3) *
            0.6
          ).toFixed(1),
        ),
        gap: parseFloat(
          Math.max(
            0,
            60 -
              ((resolveKpiProgressFromDb("it-kpi-2", "IT") +
                resolveKpiProgressFromDb("it-kpi-3", "IT") +
                resolveKpiProgressFromDb("it-kpi-4", "IT")) /
                3) *
                0.6,
          ).toFixed(1),
        ),
        itKpis: "IT-2, IT-3, IT-4",
      },
    ];
  })();

  const itContributionData = resolvedContributionsChartData;

  const disbursementRate =
    budgetData && budgetData.totalPlanned > 0
      ? parseFloat(
          ((budgetData.actualSpent / budgetData.totalPlanned) * 100).toFixed(1),
        )
      : 0;

  let targetPct = 100;
  if (selectedPeriod === "YEAR") {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const selYear = parseInt(selectedYear);
    if (selYear === currentYear) {
      if (currentMonth <= 3) targetPct = 25;
      else if (currentMonth <= 6) targetPct = 50;
      else if (currentMonth <= 9) targetPct = 75;
      else targetPct = 100;
    }
  }

  // Calculate Achievement Rate against period expected target
  const achievementRate =
    targetPct > 0 ? (totalBscWeighted / targetPct) * 100 : 100;

  let ragLabel = "Chưa có tiến độ";
  let ragBadgeClass = "bg-slate-800/40 text-slate-400 border-slate-700";
  if (kpiChartData.length > 0) {
    const scoreVal = totalBscWeighted;
    if (scoreVal >= 80) {
      ragLabel = "Đạt yêu cầu";
      ragBadgeClass =
        "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 glow-success";
    } else if (scoreVal >= 45) {
      ragLabel = "Cảnh báo";
      ragBadgeClass =
        "bg-amber-500/10 text-amber-400 border-amber-500/20 glow-warning";
    } else {
      ragLabel = "Chưa đạt";
      ragBadgeClass =
        "bg-rose-500/10 text-rose-400 border-rose-500/20 glow-danger";
    }
  }

  return (
    <div
      ref={dashboardRef}
      className={`space-y-6 transition-all duration-300 min-h-screen bg-background border border-border shadow-sm text-foreground ${
        expandedMode || presentationMode ? "p-2 sm:p-3 pt-1.5 rounded-xl" : "p-6 rounded-2xl"
      }`}
    >
      {/* Sticky minimal Filter Bar */}
      <div className="card-executive p-3.5 flex flex-wrap items-center gap-6 text-foreground bg-surface border border-border rounded-xl shadow-sm print-hidden">
        <div className="flex items-center gap-1.5 font-heading">
          <span className="eyebrow block">BỘ LỌC TỔNG QUAN:</span>
        </div>

        <div className="flex items-center gap-6 font-heading">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
              Năm báo cáo:
            </span>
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
            <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
              Kỳ báo cáo:
            </span>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm animate-in"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
              <option value="Q1_Q2">Quý 1 ➔ Quý 2 (H1)</option>
              <option value="Q1_Q3">Quý 1 ➔ Quý 3 (9 tháng)</option>
              <option value="Q1_Q4">Quý 1 ➔ Quý 4 (Cả năm)</option>
              <option value="Q2_Q3">Quý 2 ➔ Quý 3</option>
              <option value="Q3_Q4">Quý 3 ➔ Quý 4 (H2)</option>
            </select>
          </div>

          {selectedPeriod !== "YEAR" && (
            <button
              type="button"
              disabled={syncMutation.isPending}
              onClick={() => syncMutation.mutate()}
              className="flex items-center gap-1.5 h-8 px-4 text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-lg shadow-sm cursor-pointer transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ml-2"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`}
              />
              {syncMutation.isPending ? "Đang lưu..." : "Lưu tiến độ"}
            </button>
          )}
        </div>
      </div>

      {/* SECTION 0: EXECUTIVE INSIGHTS HERO BANNER */}
      <div
        className="rounded-3xl p-6 md:p-8 shadow-2xl text-left relative overflow-hidden transition-all duration-300"
        style={{
          background:
            "var(--theme-hero-bg, linear-gradient(to bottom right, #0a192f, #0f2a4a, #172a45))",
          borderColor: "var(--theme-hero-border, rgba(245, 158, 11, 0.25))",
          borderWidth: "1px",
        }}
      >
        {/* Background Subtle Light Effect */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Left Block: BSC Score Display */}
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs md:text-sm font-bold tracking-widest uppercase flex items-center gap-2 font-heading insights-white-text">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Bảng điểm BSC & KPI
            </span>
            <div className="flex items-baseline gap-4">
              <span className="text-6xl md:text-7xl font-black tracking-tighter num block font-heading insights-white-text">
                {totalBscWeighted.toFixed(1)}%
              </span>
              <span
                className="px-3.5 py-1.5 rounded-full text-xs font-black tracking-wider uppercase border shadow-md"
                style={{
                  color:
                    ragLabel === "Đạt yêu cầu"
                      ? "#34d399"
                      : ragLabel === "Cảnh báo"
                        ? "#fbbf24"
                        : "#f87171",
                  borderColor:
                    ragLabel === "Đạt yêu cầu"
                      ? "rgba(52, 211, 153, 0.4)"
                      : ragLabel === "Cảnh báo"
                        ? "rgba(251, 191, 36, 0.4)"
                        : "rgba(248, 113, 113, 0.4)",
                  backgroundColor:
                    ragLabel === "Đạt yêu cầu"
                      ? "rgba(52, 211, 153, 0.1)"
                      : ragLabel === "Cảnh báo"
                        ? "rgba(251, 191, 36, 0.1)"
                        : "rgba(248, 113, 113, 0.1)",
                }}
              >
                {ragLabel === "Đạt yêu cầu" ? "ĐẠT" : ragLabel.toUpperCase()}
              </span>
            </div>

            {/* Gold Progress Bar */}
            <div className="space-y-2">
              <div
                className="h-3 w-full overflow-hidden rounded-full border transition-all duration-300"
                style={{
                  backgroundColor:
                    "var(--theme-hero-progress-bg, rgba(15, 23, 42, 0.6))",
                  borderColor: "var(--theme-hero-border, #1e293b)",
                }}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-600 transition-all shadow-[0_0_8px_rgba(245,158,11,0.5)]"
                  style={{ width: `${totalBscWeighted}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs font-bold uppercase font-heading insights-muted-text">
                <span>Khởi đầu</span>
                <span>Mục tiêu 100%</span>
              </div>
            </div>

            <p className="text-sm md:text-base font-semibold leading-relaxed insights-light-text">
              {selectedDept === "CTY" ? (
                <span>
                  Điểm hiện tại <strong>{totalBscWeighted.toFixed(1)}%</strong>{" "}
                  là tổng hợp điểm số từ các chỉ số được phòng ban (IT) liên kết
                  đóng góp. Các KPI thuộc Kinh doanh, Mua hàng, HCNS đang chờ
                  nạp số liệu thực hiện.
                </span>
              ) : (
                <span>
                  Còn {(100 - totalBscWeighted).toFixed(1)} điểm để về đích 100%.
                  Tập trung khắc phục{" "}
                  {
                    kpiChartData.filter(
                      (k: any) => k.progress !== null && k.progress < 85,
                    ).length
                  }{" "}
                  KPI đang chậm tiến độ.
                </span>
              )}
            </p>
          </div>

          {/* Right Block: 3 Column Insights Grid */}
          <div
            className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 gap-5 border-t lg:border-t-0 lg:border-l pt-6 lg:pt-0 lg:pl-8 transition-all duration-300"
            style={{
              borderColor: "var(--theme-hero-divider, rgba(51, 65, 85, 0.5))",
            }}
          >
            <div className="space-y-3 text-left">
              <span
                className="text-xs font-bold uppercase tracking-widest block font-heading"
                style={{ color: "#34d399" }}
              >
                ★ Điểm sáng
              </span>
              <div className="text-3xl md:text-4xl font-black num font-heading insights-white-text">
                {highlightValue.toFixed(0)}%
              </div>
              <p className="text-xs md:text-sm font-bold leading-snug insights-light-text">
                {highlightTitle}
              </p>
              <p className="text-xs font-semibold insights-muted-text">
                {highlightKpiCode} · Trọng số {highlightWeight}
              </p>
            </div>

            <div className="space-y-3 text-left">
              <span
                className="text-xs font-bold uppercase tracking-widest block font-heading"
                style={{ color: "#f87171" }}
              >
                ▲ Rủi ro lớn nhất
              </span>
              <div className="text-3xl md:text-4xl font-black num font-heading insights-white-text">
                {riskValue.toFixed(0)}%
              </div>
              <p className="text-xs md:text-sm font-bold leading-snug insights-light-text">
                {riskTitle}
              </p>
              <p className="text-xs font-bold" style={{ color: "#f87171" }}>
                {riskKpiCode} · Trọng số {riskWeight} · Gap {riskGap.toFixed(1)}{" "}
                điểm
              </p>
            </div>

            <div className="space-y-3 text-left">
              <span
                className="text-xs font-bold uppercase tracking-widest block font-heading"
                style={{ color: "#fbbf24" }}
              >
                ◆ Blocker & Thay đổi
              </span>
              <div className="text-3xl md:text-4xl font-black num font-heading insights-white-text">
                {blockerCount}
              </div>
              <p className="text-xs md:text-sm font-bold leading-snug insights-light-text">
                {blockerText}
              </p>
              <p className="text-xs font-semibold insights-muted-text">
                {blockerSubText}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Block: Ghi chú điều hành (Executive Notes) */}
        <div
          className="mt-8 pt-6 border-t transition-all duration-300"
          style={{
            borderColor: "var(--theme-hero-divider, rgba(51, 65, 85, 0.5))",
          }}
        >
          <div
            className="flex items-center gap-2 mb-4 text-xs md:text-sm font-bold uppercase tracking-wider font-heading"
            style={{ color: "#fbbf24" }}
          >
            <AlertTriangle className="h-4.5 w-4.5 text-amber-400" />
            Ghi chú & Blocker chi tiết
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3.5 text-xs md:text-sm font-semibold insights-muted-text">
            {executiveNotes.map((note) => (
              <div key={note.code} className="flex items-start gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5"></span>
                <div>
                  <span className="font-bold insights-white-text">
                    {note.code} ({note.label}):
                  </span>{" "}
                  {note.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 0.5: PHÂN RÃ THEO NGỮ CẢNH BSC */}
      <div className="space-y-4 text-left font-sans">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-heading">
          Phân rã theo ngữ cảnh BSC (Perspective Breakdown)
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {perspectives.map((p) => (
            <div
              key={p.name}
              onClick={() =>
                setSelectedBscDetail({
                  type: "perspective",
                  value: p.name,
                  title: `Ngữ cảnh BSC: ${p.name}`,
                })
              }
              className="card-executive p-4 bg-surface border border-border rounded-xl space-y-3 hover:border-accent/45 hover:shadow-md hover:scale-[1.015] active:scale-[0.995] transition-all cursor-pointer select-none"
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block font-heading">
                      {p.name}
                    </span>
                    <HelpTooltip
                      content={`Điểm đạt được = Tổng (Tiến độ KPI * Trọng số KPI trong ngữ cảnh). Tỷ lệ hoàn thành = Điểm đạt được / Trọng số tối đa của ngữ cảnh. Ngưỡng RAG của ngữ cảnh: Đạt >= 85%, Cảnh báo >= 70%, Chưa đạt < 70%.`}
                      className="h-3 w-3 text-muted-foreground animate-pulse"
                    />
                  </div>
                  <span className="text-lg font-black text-primary mt-1 block font-mono">
                    {p.achieved.toFixed(1)} / {p.maxWeight.toFixed(1)}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold tracking-wide uppercase border ${p.RAGColor}`}
                >
                  {p.RAG}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all ${
                      p.progressRate >= 85
                        ? "bg-emerald-500"
                        : p.progressRate >= 70
                          ? "bg-amber-500"
                          : "bg-rose-500"
                    }`}
                    style={{ width: `${p.progressRate}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground font-semibold">
                  <span>
                    {p.kpiCount} KPI · Trọng số {p.maxWeight}%
                  </span>
                  <span className="font-bold font-mono">
                    {p.progressRate.toFixed(0)}% hoàn thành
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 1: TỔNG QUAN KẾT QUẢ */}
      <div
        className={`grid gap-5 sm:grid-cols-2 ${selectedDept === "CTY" ? "xl:grid-cols-3" : "xl:grid-cols-4"} font-heading`}
      >
        <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-left w-full">
              <div className="flex items-center gap-1.5">
                <p className="eyebrow">Điểm BSC tích lũy</p>
                <HelpTooltip
                  content="Tổng điểm tích lũy BSC = Tổng (Tiến độ KPI * Trọng số KPI). Phản ánh mức độ hoàn thành toàn bộ mục tiêu chiến lược của phòng IT."
                  className="h-3.5 w-3.5 text-muted-foreground animate-pulse"
                />
              </div>
              <p className="mt-2 font-display text-3xl font-bold tracking-tight text-primary num">
                {totalBscWeighted.toFixed(1)}%
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-600"
                  style={{ width: `${totalBscWeighted}%` }}
                ></div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground font-sans font-semibold">
                Còn {(100 - totalBscWeighted).toFixed(1)}% để về đích · Đạt{" "}
                {
                  kpiChartData.filter(
                    (k: any) => k.progress !== null && k.progress >= 85,
                  ).length
                }
                /{kpiChartData.length} KPI
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary shadow-sm shrink-0">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
        </div>

        <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-left">
              <div className="flex items-center gap-1.5">
                <p className="eyebrow">Trạng thái chỉ số KPI</p>
                <HelpTooltip
                  content="Số lượng KPI đạt mục tiêu (Đạt), ở mức rủi ro (Cảnh báo), hoặc chưa đạt tiến độ tối thiểu (Chưa đạt) trong kỳ này."
                  className="h-3.5 w-3.5 text-muted-foreground animate-pulse"
                />
              </div>
              <p className="mt-2.5 font-display text-lg font-bold tracking-tight text-primary font-heading flex flex-wrap items-center gap-2 select-none">
                <span
                  onClick={() =>
                    setSelectedBscDetail({
                      type: "status",
                      value: "achieved",
                      title: "Chỉ số RAG: Đạt mục tiêu",
                    })
                  }
                  className="text-success hover:bg-emerald-500/20 hover:scale-[1.03] cursor-pointer transition-all active:scale-95 flex items-center gap-1.5 bg-emerald-500/10 px-2.5 py-0.5 rounded-full text-xs font-black border border-emerald-500/25"
                >
                  {kpiChartData.filter((k) => k.status === "achieved").length}{" "}
                  Đạt
                </span>
                <span
                  onClick={() =>
                    setSelectedBscDetail({
                      type: "status",
                      value: "warning",
                      title: "Chỉ số RAG: Cảnh báo / Rủi ro",
                    })
                  }
                  className="text-warning hover:bg-amber-500/20 hover:scale-[1.03] cursor-pointer transition-all active:scale-95 flex items-center gap-1.5 bg-amber-500/10 px-2.5 py-0.5 rounded-full text-xs font-black border border-amber-500/25"
                >
                  {kpiChartData.filter((k) => k.status === "warning").length}{" "}
                  Cảnh báo
                </span>
                <span
                  onClick={() =>
                    setSelectedBscDetail({
                      type: "status",
                      value: "missed",
                      title: "Chỉ số RAG: Chưa đạt tiến độ",
                    })
                  }
                  className="text-danger hover:bg-rose-500/20 hover:scale-[1.03] cursor-pointer transition-all active:scale-95 flex items-center gap-1.5 bg-rose-500/10 px-2.5 py-0.5 rounded-full text-xs font-black border border-rose-500/25"
                >
                  {kpiChartData.filter((k) => k.status === "missed").length}{" "}
                  Chưa đạt
                </span>
              </p>
              <p className="mt-2 text-xs text-muted-foreground font-sans">
                Bấm vào các trạng thái để xem chi tiết chỉ số.
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary shadow-sm">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
        </div>

        {selectedDept === "IT" && (
          <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-1.5">
                  <p className="eyebrow">Giải ngân ngân sách IT</p>
                  <HelpTooltip
                    content="Tỷ lệ giải ngân ngân sách = Thực chi / Ngân sách kế hoạch. Sai số phát sinh ngoài ngân sách mục tiêu dưới 5%."
                    className="h-3.5 w-3.5 text-muted-foreground animate-pulse"
                  />
                </div>
                <p className="mt-2 font-display text-3xl font-bold tracking-tight text-primary num">
                  {disbursementRate}%
                </p>
                <p className="mt-2 text-xs text-muted-foreground font-sans font-semibold">
                  Thực chi:{" "}
                  {(budgetData ? budgetData.actualSpent / 1000000 : 0).toFixed(
                    1,
                  )}
                  M/
                  {(budgetData ? budgetData.totalPlanned / 1000000 : 0).toFixed(
                    1,
                  )}
                  M ·{" "}
                  <span className="text-emerald-600 dark:text-emerald-450 font-bold">
                    Còn dư{" "}
                    {(budgetData
                      ? (budgetData.totalPlanned - budgetData.actualSpent) /
                        1000000
                      : 0
                    ).toFixed(1)}
                    M
                  </span>
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent shadow-sm">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${disbursementRate}%` }}
              ></div>
            </div>
            <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
          </div>
        )}

        <div
          onClick={() => setIsWbsModalOpen(true)}
          className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl cursor-pointer hover:shadow-md transition-all active:scale-[0.99] group"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-left">
              <div className="flex items-center gap-1.5">
                <p className="eyebrow">Hoàn thành Task WBS</p>
                <HelpTooltip
                  content="Tỷ lệ số đầu việc thuộc WBS đã hoàn thành (tiến độ đạt 100%) trên tổng số đầu việc. Bấm vào để xem danh sách chi tiết các nhiệm vụ."
                  className="h-3.5 w-3.5 text-muted-foreground animate-pulse"
                />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-primary num">
                {taskPct}%
              </p>
              <p className="mt-2 text-xs text-muted-foreground font-sans group-hover:text-primary transition-colors flex items-center gap-1">
                {completedTasks} / {totalTasks} nhiệm vụ hoàn thành
                {selectedDept === "CTY" && (
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                    (từ IT đóng góp)
                  </span>
                )}
                <span className="text-[10px] text-accent underline opacity-0 group-hover:opacity-100 transition-all font-semibold font-sans">
                  (Xem chi tiết)
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-soft text-success shadow-sm group-hover:bg-success group-hover:text-white transition-all">
              <Briefcase className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-success transition-all"
              style={{ width: `${taskPct}%` }}
            ></div>
          </div>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
        </div>
      </div>

      {/* SECTION 2: BIỂU ĐỒ TRỰC QUAN */}
      {/* BSC Overview: Radar Chart 4 trục + 4 Đồng hồ góc nhìn (Gauge Charts) */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border/60">
          <div>
            <p className="eyebrow">BSC Overview</p>
            <h3 className="mt-0.5 font-display text-lg font-semibold text-primary font-heading">
              Cân bằng 4 Góc nhìn BSC (Radar &amp; Gauge)
            </h3>
          </div>
          <Badge variant="outline" className="w-fit text-xs font-medium">
            {getPeriodDisplayName(selectedPeriod)}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-5 items-center">
          {/* Left: Radar Chart 4 trục */}
          <div className="lg:col-span-7 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="78%" data={radarChartData}>
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                />
                <Radar
                  name="Hiệu suất (%)"
                  dataKey="A"
                  stroke="#0284c7"
                  fill="#0ea5e9"
                  fillOpacity={0.3}
                  strokeWidth={2.5}
                />
                <Tooltip
                  formatter={(value: number) => [`${value}%`, "Hoàn thành"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--surface)",
                    fontSize: "12px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Right: Phân tích cân bằng 4 góc nhìn (không trùng lặp 4 card trên) */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {(() => {
              const sorted = [...perspectives].sort(
                (a, b) => b.progressRate - a.progressRate,
              );
              const strongest = sorted[0];
              const weakest = sorted[sorted.length - 1];
              const spread =
                strongest && weakest
                  ? Math.max(0, strongest.progressRate - weakest.progressRate)
                  : 0;

              return (
                <>
                  <div className="p-3.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                      Góc nhìn dẫn đầu
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-sm font-bold text-foreground">
                        {strongest?.name ?? "—"}
                      </span>
                      <span className="text-base font-extrabold text-emerald-600 tabular-nums">
                        {strongest ? `${strongest.progressRate.toFixed(0)}%` : "—"}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-amber-200/80 bg-amber-50/40">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                      Góc nhìn cần ưu tiên cải thiện
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-sm font-bold text-foreground">
                        {weakest?.name ?? "—"}
                      </span>
                      <span className="text-base font-extrabold text-amber-600 tabular-nums">
                        {weakest ? `${weakest.progressRate.toFixed(0)}%` : "—"}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-border bg-muted/20 flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      Độ lệch cân bằng (Max − Min)
                    </span>
                    <span className="text-sm font-bold text-foreground tabular-nums">
                      {spread.toFixed(1)}%
                    </span>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        {/* Radial Bsc Total Circle Chart (Col-span 2) */}
        <div className="xl:col-span-2">
          <div className="card-executive p-6 h-full flex flex-col bg-surface border border-border rounded-xl">
            <div className="flex items-start justify-between">
              <div className="text-left">
                <p className="eyebrow">Điểm tổng BSC</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">
                  Kỳ {getPeriodDisplayName(selectedPeriod)} {selectedYear} ·{" "}
                  {selectedDept === "CTY" ? "Công ty" : "Phòng IT"}
                </h3>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold border ${
                  totalBscWeighted >= 80
                    ? "bg-success-soft text-success border-success-soft/30"
                    : totalBscWeighted >= 45
                      ? "bg-warning-soft text-warning border-warning-soft/30"
                      : "bg-danger-soft text-danger border-danger-soft/20"
                }`}
              >
                {totalBscWeighted >= 80
                  ? "ĐẠT MỤC TIÊU"
                  : totalBscWeighted >= 45
                    ? "CẢNH BÁO"
                    : "CHƯA ĐẠT"}
              </span>
            </div>

            <div className="flex-1 mt-6 flex flex-col sm:flex-row items-center gap-6 justify-center">
              <div className="relative h-[140px] w-[140px] shrink-0">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke="hsl(var(--muted))"
                    strokeWidth="10"
                  ></circle>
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
                      <stop
                        offset="100%"
                        stopColor="hsl(var(--sidebar-primary))"
                      ></stop>
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-bold text-primary num">
                    {totalBscWeighted.toFixed(2)}%
                  </span>
                  <span className="text-xs text-muted-foreground font-semibold">
                    tổng KPI
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 w-full">
                <div
                  className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2 cursor-help hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  title={`Danh sách KPI: ${kpiChartData
                    .map((k: any, idx: number) => {
                      const stt = k.stt || idx + 1;
                      const prefix =
                        selectedDept === "CTY" ? "CTY" : selectedDept;
                      return `${prefix}-${stt}`;
                    })
                    .join(", ")}`}
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>{" "}
                    Số KPI
                  </span>
                  <span className="font-display text-sm font-bold text-primary num">
                    {kpiChartData.length}
                  </span>
                </div>
                <div
                  className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2 cursor-help hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  title={
                    achievedKpisList
                      ? `KPI đạt chỉ tiêu: ${achievedKpisList}`
                      : "Không có KPI nào đạt chỉ tiêu"
                  }
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-success"></span>{" "}
                    Đạt chỉ tiêu
                  </span>
                  <span className="font-display text-sm font-bold text-primary num border-b border-dashed border-success/30">
                    {kpiChartData.filter((k) => k.status === "achieved").length}
                  </span>
                </div>
                <div
                  className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2 cursor-help hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  title={
                    warningKpisList
                      ? `KPI cảnh báo: ${warningKpisList}`
                      : "Không có KPI nào ở mức cảnh báo"
                  }
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-warning"></span>{" "}
                    Cảnh báo
                  </span>
                  <span className="font-display text-sm font-bold text-primary num border-b border-dashed border-warning/30">
                    {kpiChartData.filter((k) => k.status === "warning").length}
                  </span>
                </div>
                <div
                  className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2 cursor-help hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  title={
                    missedKpisList
                      ? `KPI chưa đạt: ${missedKpisList}`
                      : "Không có KPI nào chưa đạt"
                  }
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-destructive"></span>{" "}
                    Chưa đạt
                  </span>
                  <span className="font-display text-sm font-bold text-primary num border-b border-dashed border-destructive/30">
                    {kpiChartData.filter((k) => k.status === "missed").length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Chart 2: Budget Spent vs Planned (Col-span 3) for IT / Gap Chart for CTY */}
        <div className="xl:col-span-3">
          {selectedDept === "CTY" ? (
            /* Render Gap Chart here in SECTION 2 for CTY */
            <div className="card-executive p-6 h-full bg-surface border border-border rounded-xl">
              <div className="flex items-start justify-between">
                <div className="text-left">
                  <p className="eyebrow">Điểm kéo giảm KPI</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">
                    Điểm đạt được vs. điểm còn thiếu, theo KPI
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground font-sans">
                    Mỗi thanh đại diện cho tổng điểm tối đa của KPI đó (theo
                    trọng số). Phần có màu thể hiện điểm số đã đạt, phần xám
                    nhạt thể hiện điểm còn thiếu.
                  </p>
                </div>
              </div>
              <div className="mt-5 h-[380px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={gapChartData}
                    layout="vertical"
                    margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      type="number"
                      domain={[0, 40]}
                      ticks={[0, 10, 20, 30, 40]}
                      tick={{ fontSize: 10 }}
                      stroke="var(--border)"
                    />
                    <YAxis
                      dataKey="code"
                      type="category"
                      tick={{ fontSize: 10, fontWeight: "bold" }}
                      stroke="var(--border)"
                      width={75}
                      tickFormatter={(value) => {
                        const kpi = kpiChartData.find((k) => {
                          const rkCode =
                            k.code ||
                            k.id
                              .replace("it-kpi-", "IT-")
                              .replace("cty-kpi-", "CTY-")
                              .toUpperCase();
                          return rkCode === value;
                        });
                        return kpi
                          ? kpi.progress !== null
                            ? `${value} (${kpi.progress.toFixed(0)}%)`
                            : `${value} (—)`
                          : value;
                      }}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const kpiCode = label;
                          const kpiDef = resolvedKpis.find((rk: any) => {
                            const rkCode =
                              rk.code ||
                              rk.id
                                .replace("it-kpi-", "IT-")
                                .replace("cty-kpi-", "CTY-")
                                .toUpperCase();
                            return rkCode === kpiCode;
                          });
                          const kpiName = kpiDef ? kpiDef.name : "";
                          const kpiObj = kpiDef ? kpiDef.objective : "";

                          const scoreVal = payload[0].value;
                          const gapVal = payload[1] ? payload[1].value : 0;
                          const totalVal =
                            (scoreVal as number) + (gapVal as number);
                          const progressPct =
                            totalVal > 0
                              ? Math.round(
                                  ((scoreVal as number) / totalVal) * 100,
                                )
                              : 0;

                          return (
                            <div className="card-executive p-3 bg-white dark:bg-slate-900 border border-border rounded-lg shadow-md font-sans text-xs max-w-sm">
                              <p className="font-bold text-primary font-heading border-b border-border pb-1 mb-1.5 flex items-center justify-between gap-4">
                                <span>
                                  {kpiCode}: {kpiObj || kpiName}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  Trọng số {totalVal}%
                                </span>
                              </p>
                              <div className="space-y-1 font-semibold text-left">
                                <div className="flex justify-between items-center text-emerald-605 dark:text-emerald-400 gap-4">
                                  <span>Đã đạt:</span>
                                  <span className="font-mono">
                                    {scoreVal} điểm ({progressPct}%)
                                  </span>
                                </div>
                                <div className="flex justify-between items-center text-slate-500 gap-4">
                                  <span>Còn thiếu:</span>
                                  <span className="font-mono">
                                    {gapVal} điểm ({100 - progressPct}%)
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      height={32}
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{
                        fontSize: "11px",
                        fontWeight: "600",
                        paddingBottom: "10px",
                      }}
                      formatter={(value) => {
                        if (value === "score") return "Điểm đạt được";
                        if (value === "gap") return "Điểm còn thiếu";
                        return value;
                      }}
                    />
                    <Bar
                      dataKey="score"
                      stackId="a"
                      name="score"
                      fill="#3b6fa0"
                    >
                      {gapChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                    <Bar
                      dataKey="gap"
                      stackId="a"
                      name="gap"
                      radius={[0, 4, 4, 0]}
                      fill="#cbd5e1"
                    >
                      {gapChartData.map((entry, index) => (
                        <Cell
                          key={`cell-gap-${index}`}
                          fill="rgba(148, 163, 184, 0.25)"
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            /* Render Budget Chart here for IT */
            <div className="card-executive p-6 h-full bg-surface border border-border rounded-xl">
              <div className="flex items-start justify-between">
                <div className="text-left">
                  <p className="eyebrow">Cơ cấu ngân sách IT</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">
                    Dự toán vs Thực chi lũy kế
                  </h3>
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
              <div className="mt-5 h-[380px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[...(budgetData?.items || [])].sort(
                      (a, b) => b.planned - a.planned,
                    )}
                    layout="vertical"
                    margin={{ top: 10, right: 10, left: 10, bottom: 10 }}
                  >
                    <defs>
                      <linearGradient
                        id="budgetPlanned"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="0"
                      >
                        <stop
                          offset="0%"
                          stopColor="#cbd5e1"
                          stopOpacity={0.8}
                        />
                        <stop
                          offset="100%"
                          stopColor="#94a3b8"
                          stopOpacity={0.8}
                        />
                      </linearGradient>
                      <linearGradient
                        id="budgetSpent"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="0"
                      >
                        <stop
                          offset="0%"
                          stopColor="hsl(var(--primary) / 0.7)"
                        />
                        <stop offset="100%" stopColor="hsl(var(--primary))" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      type="number"
                      stroke="var(--border)"
                      tick={{ fill: "#64748b", fontSize: 10 }}
                      tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`}
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      stroke="var(--border)"
                      tick={{
                        fill: "#0f1b3d",
                        fontSize: 10,
                        fontWeight: "bold",
                      }}
                      width={130}
                      tickFormatter={(val) =>
                        val.length > 20 ? `${val.substring(0, 18)}...` : val
                      }
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          const plan = data.planned || 0;
                          const spent = data.spent || 0;
                          const diff = plan - spent;
                          const isUnder = diff >= 0;

                          return (
                            <div className="card-executive p-3.5 bg-white dark:bg-slate-900 border border-border rounded-xl shadow-lg font-sans text-xs max-w-sm">
                              <p className="font-extrabold text-primary font-heading border-b border-border pb-1.5 mb-2 text-left">
                                {data.name}
                              </p>
                              <div className="space-y-1.5 text-left font-semibold">
                                <div className="flex justify-between items-center text-slate-500 gap-6">
                                  <span>Dự toán cấp:</span>
                                  <span className="font-mono">
                                    {(plan / 1000000).toFixed(1)}M VNĐ
                                  </span>
                                </div>
                                <div className="flex justify-between items-center text-accent gap-6">
                                  <span>Thực chi:</span>
                                  <span className="font-mono">
                                    {(spent / 1000000).toFixed(1)}M VNĐ
                                  </span>
                                </div>
                                <div
                                  className={`flex justify-between items-center border-t border-dashed border-border pt-1.5 mt-1.5 gap-6 ${
                                    isUnder ? "text-success" : "text-danger"
                                  }`}
                                >
                                  <span>
                                    {isUnder ? "Còn dư:" : "Vượt mức:"}
                                  </span>
                                  <span className="font-mono font-bold">
                                    {(Math.abs(diff) / 1000000).toFixed(1)}M VNĐ
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar
                      dataKey="planned"
                      name="Dự toán cấp"
                      fill="url(#budgetPlanned)"
                      barSize={10}
                      radius={[0, 3, 3, 0]}
                    />
                    <Bar
                      dataKey="spent"
                      name="Thực chi"
                      fill="url(#budgetSpent)"
                      barSize={10}
                      radius={[0, 3, 3, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 3: BIỂU ĐỒ PHÂN TÍCH CHUYÊN SÂU */}
      <div className="grid gap-5 lg:grid-cols-2 text-left font-sans">
        {selectedDept === "IT" ? (
          <>
            {/* Card 1: Gap Chart */}
            <div className="card-executive p-6 bg-surface border border-border rounded-xl">
              <div className="flex items-start justify-between">
                <div className="text-left">
                  <p className="eyebrow">Điểm kéo giảm KPI</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">
                    Điểm đạt được vs. điểm còn thiếu, theo KPI
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground font-sans">
                    Mỗi thanh đại diện cho tổng điểm tối đa của KPI đó (theo
                    trọng số). Phần có màu thể hiện điểm số đã đạt, phần xám
                    nhạt thể hiện điểm còn thiếu.
                  </p>
                </div>
              </div>
              <div className="mt-5 h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={gapChartData}
                    layout="vertical"
                    margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      type="number"
                      domain={[0, 25]}
                      ticks={[0, 5, 10, 15, 20, 25]}
                      tick={{ fontSize: 10 }}
                      stroke="var(--border)"
                    />
                    <YAxis
                      dataKey="code"
                      type="category"
                      tick={{ fontSize: 10, fontWeight: "bold" }}
                      stroke="var(--border)"
                      width={75}
                      tickFormatter={(value) => {
                        const kpi = kpiChartData.find((k) => {
                          const rkCode =
                            k.code ||
                            k.id
                              .replace("it-kpi-", "IT-")
                              .replace("cty-kpi-", "CTY-")
                              .toUpperCase();
                          return rkCode === value;
                        });
                        return kpi
                          ? kpi.progress !== null
                            ? `${value} (${kpi.progress.toFixed(0)}%)`
                            : `${value} (—)`
                          : value;
                      }}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const kpiCode = label;
                          const kpiDef = resolvedKpis.find((rk: any) => {
                            const rkCode =
                              rk.code ||
                              rk.id
                                .replace("it-kpi-", "IT-")
                                .replace("cty-kpi-", "CTY-")
                                .toUpperCase();
                            return rkCode === kpiCode;
                          });
                          const kpiName = kpiDef ? kpiDef.name : "";
                          const kpiObj = kpiDef ? kpiDef.objective : "";

                          const scoreVal = payload[0].value;
                          const gapVal = payload[1] ? payload[1].value : 0;
                          const totalVal =
                            (scoreVal as number) + (gapVal as number);
                          const progressPct =
                            totalVal > 0
                              ? Math.round(
                                  ((scoreVal as number) / totalVal) * 100,
                                )
                              : 0;

                          return (
                            <div className="card-executive p-3 bg-white dark:bg-slate-900 border border-border rounded-lg shadow-md font-sans text-xs max-w-sm">
                              <p className="font-bold text-primary font-heading border-b border-border pb-1 mb-1.5 flex items-center justify-between gap-4">
                                <span>
                                  {kpiCode}: {kpiObj || kpiName}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  Trọng số {totalVal}%
                                </span>
                              </p>
                              <div className="space-y-1 font-semibold text-left">
                                <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-450 gap-4">
                                  <span>Đã đạt:</span>
                                  <span className="font-mono">
                                    {scoreVal} điểm ({progressPct}%)
                                  </span>
                                </div>
                                <div className="flex justify-between items-center text-slate-500 gap-4">
                                  <span>Còn thiếu:</span>
                                  <span className="font-mono">
                                    {gapVal} điểm ({100 - progressPct}%)
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      height={32}
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{
                        fontSize: "11px",
                        fontWeight: "600",
                        paddingBottom: "10px",
                      }}
                      formatter={(value) => {
                        if (value === "score") return "Điểm đạt được";
                        if (value === "gap") return "Điểm còn thiếu";
                        return value;
                      }}
                    />
                    <Bar
                      dataKey="score"
                      stackId="a"
                      name="score"
                      fill="#3b6fa0"
                    >
                      {gapChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                    <Bar
                      dataKey="gap"
                      stackId="a"
                      name="gap"
                      radius={[0, 4, 4, 0]}
                      fill="#cbd5e1"
                    >
                      {gapChartData.map((entry, index) => (
                        <Cell
                          key={`cell-gap-${index}`}
                          fill="rgba(148, 163, 184, 0.25)"
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Card 2: Radar Chart */}
            <div className="card-executive p-6 bg-surface border border-border rounded-xl">
              <div className="flex items-start justify-between">
                <div className="text-left">
                  <p className="eyebrow">Hiệu suất tương đối</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">
                    Hiệu suất tương đối theo ngữ cảnh
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground font-sans">
                    So sánh nhanh tỷ lệ hoàn thành trung bình của 4 ngữ cảnh
                    trên biểu đồ Radar.
                  </p>
                </div>
              </div>
              <div className="mt-5 h-[300px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    cx="50%"
                    cy="50%"
                    outerRadius="75%"
                    data={radarChartData}
                  >
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{
                        fontSize: 10,
                        fill: "var(--muted-foreground)",
                        fontWeight: "semibold",
                      }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fontSize: 9 }}
                    />
                    <Radar
                      name="Hiệu suất"
                      dataKey="A"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary))"
                      fillOpacity={0.15}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          const cleanSubject = data.subject.split(" (")[0];
                          return (
                            <div className="card-executive p-3 bg-white dark:bg-slate-900 border border-border rounded-lg shadow-md font-sans text-xs">
                              <p className="font-bold text-primary font-heading border-b border-border pb-1 mb-1.5">
                                {cleanSubject}
                              </p>
                              <div className="flex justify-between items-center text-accent font-semibold gap-4">
                                <span>Hiệu suất trung bình:</span>
                                <span className="font-mono">{data.A}%</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Card 1: Radar Chart */}
            <div className="card-executive p-6 bg-surface border border-border rounded-xl">
              <div className="flex items-start justify-between">
                <div className="text-left">
                  <p className="eyebrow">Hiệu suất tương đối</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">
                    Hiệu suất tương đối theo ngữ cảnh
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground font-sans">
                    So sánh nhanh tỷ lệ hoàn thành trung bình của 4 ngữ cảnh
                    trên biểu đồ Radar.
                  </p>
                </div>
              </div>
              <div className="mt-5 h-[300px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    cx="50%"
                    cy="50%"
                    outerRadius="75%"
                    data={radarChartData}
                  >
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{
                        fontSize: 10,
                        fill: "var(--muted-foreground)",
                        fontWeight: "semibold",
                      }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fontSize: 9 }}
                    />
                    <Radar
                      name="Hiệu suất"
                      dataKey="A"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary))"
                      fillOpacity={0.15}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          const cleanSubject = data.subject.split(" (")[0];
                          return (
                            <div className="card-executive p-3 bg-white dark:bg-slate-900 border border-border rounded-lg shadow-md font-sans text-xs">
                              <p className="font-bold text-primary font-heading border-b border-border pb-1 mb-1.5">
                                {cleanSubject}
                              </p>
                              <div className="flex justify-between items-center text-accent font-semibold gap-4">
                                <span>Hiệu suất trung bình:</span>
                                <span className="font-mono">{data.A}%</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Card 2: IT Contribution to Company KPIs Chart */}
            <div className="card-executive p-6 bg-surface border border-border rounded-xl">
              <div className="flex items-start justify-between">
                <div className="text-left">
                  <p className="eyebrow">Đóng góp của IT</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">
                    Đóng góp & Tiến độ IT trong KPI Công ty
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground font-sans">
                    Biểu thị tỷ lệ điểm đóng góp tối đa và thực tế của các chỉ
                    số IT vào các mục tiêu chiến lược của Công ty.
                  </p>
                </div>
              </div>
              <div className="mt-5 h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={itContributionData}
                    layout="vertical"
                    margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      type="number"
                      domain={[0, 60]}
                      ticks={[0, 10, 20, 30, 40, 50, 60]}
                      tick={{ fontSize: 10 }}
                      stroke="var(--border)"
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      tick={{ fontSize: 10, fontWeight: "bold" }}
                      stroke="var(--border)"
                      width={140}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          const actualVal = data.actual;
                          const gapVal = data.gap;
                          const maxVal = data.max;
                          const progressPct =
                            maxVal > 0
                              ? Math.round((actualVal / maxVal) * 100)
                              : 0;

                          return (
                            <div className="card-executive p-3 bg-white dark:bg-slate-900 border border-border rounded-lg shadow-md font-sans text-xs max-w-sm text-left">
                              <p className="font-bold text-primary font-heading border-b border-border pb-1 mb-1.5 flex items-center justify-between gap-4">
                                <span>{label}</span>
                                <span className="text-[10px] text-muted-foreground">
                                  Đóng góp tối đa {maxVal}%
                                </span>
                              </p>
                              <div className="space-y-1 font-semibold">
                                <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-450 gap-4">
                                  <span>IT đã đạt:</span>
                                  <span className="font-mono">
                                    {actualVal}% ({progressPct}% của IT)
                                  </span>
                                </div>
                                <div className="flex justify-between items-center text-slate-500 gap-4">
                                  <span>IT còn thiếu:</span>
                                  <span className="font-mono">
                                    {gapVal}% ({100 - progressPct}%)
                                  </span>
                                </div>
                                <div className="border-t border-dashed border-border pt-1 mt-1 text-[10px] text-muted-foreground font-sans">
                                  Liên kết chỉ số: {data.itKpis}
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      height={32}
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{
                        fontSize: "11px",
                        fontWeight: "600",
                        paddingBottom: "10px",
                      }}
                      formatter={(value) => {
                        if (value === "actual") return "Điểm IT đóng góp";
                        if (value === "gap") return "Điểm còn thiếu từ IT";
                        return value;
                      }}
                    />
                    <Bar
                      dataKey="actual"
                      stackId="a"
                      name="actual"
                      fill="#3b6fa0"
                    >
                      {itContributionData.map((entry, index) => {
                        const pct =
                          entry.max > 0 ? (entry.actual / entry.max) * 100 : 0;
                        let fill = "#f43f5e";
                        if (pct >= 85) fill = "#10b981";
                        else if (pct >= 70) fill = "#f59e0b";
                        return <Cell key={`cell-${index}`} fill={fill} />;
                      })}
                    </Bar>
                    <Bar
                      dataKey="gap"
                      stackId="a"
                      name="gap"
                      radius={[0, 4, 4, 0]}
                      fill="rgba(148, 163, 184, 0.25)"
                    >
                      {itContributionData.map((entry, index) => (
                        <Cell
                          key={`cell-gap-${index}`}
                          fill="rgba(148, 163, 184, 0.25)"
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>

      {/* SECTION 3: BAN ĐIỀU HÀNH INSIGHTS LOG */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl space-y-4 text-left font-sans">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-heading">
            Phân tích chuyên sâu & Khuyến nghị (Insights)
          </h3>
          <span className="text-xs text-muted-foreground font-medium font-sans">
            Tự động phân tích từ số liệu KPI thực tế
          </span>
        </div>

        <div className="divide-y divide-border">
          {(() => {
            const insightsList: Array<{
              tag: "risk" | "win" | "watch";
              title: string;
              text: string;
            }> = [];

            // Helper to get notes for KPI from definition or constants
            const getKpiNote = (k: any) => {
              const definition = resolvedKpis.find((rk: any) => rk.id === k.id);
              return (
                definition?.notes ||
                definition?.notesText ||
                KPI_NOTES[k.id] ||
                ""
              );
            };

            // 1. RỦI RO LỚN NHẤT: Find KPI with progress < 70% and highest weighted shortfall
            const riskKpi = [...kpiChartData]
              .filter((k: any) => k.progress !== null && k.progress < 85)
              .sort((a, b) => {
                const shortfallA = (1 - (a.progress || 0) / 100) * a.weight;
                const shortfallB = (1 - (b.progress || 0) / 100) * b.weight;
                return shortfallB - shortfallA;
              })[0];

            if (riskKpi) {
              const code = riskKpi.id
                .toUpperCase()
                .replace("IT-KPI-", "IT-")
                .replace("CTY-KPI-", "CTY-");
              const shortfallPoints =
                (1 - (riskKpi.progress || 0) / 100) * riskKpi.weight * 100;
              const totalShortfall = 100 - (totalBscWeighted || 0);
              const shortfallPercent =
                totalShortfall > 0
                  ? (shortfallPoints / totalShortfall) * 100
                  : 0;
              const note = getKpiNote(riskKpi);

              insightsList.push({
                tag: "risk",
                title: "RỦI RO LỚN NHẤT",
                headline: `${code} ${riskKpi.objective || riskKpi.name} chỉ mới đạt ${(riskKpi.progress || 0).toFixed(0)}% so với chỉ tiêu nhưng có trọng số lớn (${(riskKpi.weight * 100).toFixed(0)}%) — tương đương hụt ${shortfallPoints.toFixed(1)} điểm BSC, chiếm ${shortfallPercent.toFixed(0)}% tổng số điểm còn thiếu toàn phòng.`,
                text: `${code} ${riskKpi.objective || riskKpi.name} chỉ mới đạt ${(riskKpi.progress || 0).toFixed(0)}%`,
                note: note || undefined,
              });
            }

            // 2. ĐIỂM SÁNG LỚN: Find KPI with highest progress
            const winKpis = [...kpiChartData]
              .filter((k: any) => k.progress !== null && k.progress >= 70)
              .sort((a, b) => (b.progress || 0) - (a.progress || 0));

            if (winKpis.length > 0) {
              const winKpi = winKpis[0];
              const code = winKpi.id
                .toUpperCase()
                .replace("IT-KPI-", "IT-")
                .replace("CTY-KPI-", "CTY-");
              const note = getKpiNote(winKpi);
              insightsList.push({
                tag: "win",
                title: "ĐIỂM SÁNG LỚN",
                headline: `${code} ${winKpi.objective || winKpi.name} đạt ${(winKpi.progress || 0).toFixed(0)}% tiến độ thực tế:`,
                text: `${code} ${winKpi.objective || winKpi.name} đạt ${(winKpi.progress || 0).toFixed(0)}% tiến độ thực tế`,
                note: note || "Bám sát kế hoạch đề ra.",
              });
            }

            // 3. CẦN THEO DÕI: Identify other KPIs with specific notes (Scope Change, Blocker, etc.)
            const otherWatchKpis = kpiChartData.filter((k: any) => {
              if (riskKpi && k.id === riskKpi.id) return false;
              if (winKpis.length > 0 && k.id === winKpis[0].id) return false;
              const note = getKpiNote(k).toLowerCase();
              return (
                note.includes("blocker") ||
                note.includes("scope change") ||
                note.includes("chậm") ||
                note.includes("ngân sách") ||
                note.includes("rủi ro")
              );
            });

            otherWatchKpis.forEach((k: any) => {
              const code = k.id
                .toUpperCase()
                .replace("IT-KPI-", "IT-")
                .replace("CTY-KPI-", "CTY-");
              const note = getKpiNote(k);
              insightsList.push({
                tag: "watch",
                title: "CẦN THEO DÕI",
                headline: `${code} ${k.objective || k.name}`,
                text: `${code} ${k.objective || k.name}`,
                note: note || undefined,
              });
            });

            // Fallback watch list items if list is short
            if (insightsList.length < 4) {
              kpiChartData
                .filter(
                  (k: any) =>
                    k.progress !== null &&
                    k.progress < 85 &&
                    k.id !== (riskKpi?.id || ""),
                )
                .slice(0, 2)
                .forEach((k: any) => {
                  const code = k.id
                    .toUpperCase()
                    .replace("IT-KPI-", "IT-")
                    .replace("CTY-KPI-", "CTY-");
                  insightsList.push({
                    tag: "watch",
                    title: "CẦN THEO DÕI",
                    headline: `${code} ${k.objective || k.name} hiện đạt ${(k.progress || 0).toFixed(0)}%, cần thúc đẩy tiến độ hoàn thành.`,
                    text: `${code} ${k.objective || k.name} hiện đạt ${(k.progress || 0).toFixed(0)}%, cần thúc đẩy tiến độ hoàn thành.`,
                  });
                });
            }

            return insightsList;
          })().map((insight, idx) => (
            <div
              key={idx}
              className="py-4 first:pt-0 last:pb-0 flex items-start gap-4 text-left"
            >
              <span
                className={`text-xs font-extrabold tracking-wider px-2.5 py-1 rounded-lg border uppercase shrink-0 font-heading ${
                  insight.tag === "risk"
                    ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                    : insight.tag === "win"
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                      : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                }`}
              >
                {insight.title}
              </span>
              <div className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed font-medium flex-1">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {insight.headline || insight.text}
                </div>
                {insight.note && (
                  <div className="mt-1">
                    <FormattedBulletList
                      text={insight.note}
                      bulletClassName="text-amber-500/70"
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal for evidence viewing (Beautiful White Card layout matching Lovable demo design) */}
      {lightboxOpen &&
        lightboxEvidences.length > 0 &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
            <div className="bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100 max-w-6xl w-full rounded-[24px] p-6 shadow-2xl relative flex flex-col gap-4 font-sans select-none border border-slate-100 dark:border-slate-800 max-h-[95vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex justify-between items-start pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-sans">
                    BẰNG CHỨNG KPI
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 mt-1 font-heading">
                    {lightboxKpiId
                      ? lightboxKpiId.toUpperCase().replace("-KPI-", "-")
                      : ""}{" "}
                    · {lightboxKpiName}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-400 bg-slate-50 border border-slate-100 dark:bg-slate-850 dark:border-slate-800 dark:text-slate-300 px-2.5 py-0.5 rounded font-mono">
                    {activeEvIdx + 1}/{lightboxEvidences.length}
                  </span>

                  {lightboxKpiId && (
                    <>
                      <button
                        type="button"
                        onClick={handleEvidenceEditPrompt}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold bg-amber-500 hover:bg-amber-600 text-white rounded-lg shadow-md transition-all focus:outline-none cursor-pointer border-none"
                        style={{ color: "#ffffff" }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={handleEvidenceDelete}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-md transition-all focus:outline-none cursor-pointer border-none"
                        style={{ color: "#ffffff" }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-all cursor-pointer border-none bg-transparent"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Image display container */}
              <div className="relative w-full aspect-video md:aspect-[16/10] bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex items-center justify-center shadow-inner group">
                <img
                  src={lightboxEvidences[activeEvIdx].src}
                  alt={lightboxEvidences[activeEvIdx].caption}
                  className="w-auto h-auto max-w-full max-h-[65vh] object-contain p-2 darkreader-keep"
                  style={{ filter: "none" }}
                />

                {/* Prev / Next controls */}
                {lightboxEvidences.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveEvIdx((prev) =>
                          prev === 0 ? lightboxEvidences.length - 1 : prev - 1,
                        )
                      }
                      className="absolute left-4 p-2.5 rounded-full bg-white/90 border border-slate-200 dark:bg-slate-900/90 dark:border-slate-800 dark:text-slate-350 dark:hover:text-white dark:hover:bg-slate-900 text-slate-600 hover:text-slate-900 hover:bg-white shadow-lg transition-all cursor-pointer z-20 flex items-center justify-center"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveEvIdx((prev) =>
                          prev === lightboxEvidences.length - 1 ? 0 : prev + 1,
                        )
                      }
                      className="absolute right-4 p-2.5 rounded-full bg-white/90 border border-slate-200 dark:bg-slate-900/90 dark:border-slate-800 dark:text-slate-350 dark:hover:text-white dark:hover:bg-slate-900 text-slate-600 hover:text-slate-900 hover:bg-white shadow-lg transition-all cursor-pointer z-20 flex items-center justify-center"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Caption & Metadata */}
              <div className="text-left space-y-1.5 py-1">
                <h4 className="text-base font-extrabold text-slate-800 dark:text-slate-150 leading-snug font-sans">
                  {lightboxEvidences[activeEvIdx].caption}
                </h4>
                <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 font-semibold font-sans">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                    Ngày cập nhật: {lightboxEvidences[activeEvIdx].date}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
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
                      <img
                        src={ev.src}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}

      {/* WBS Tasks List Lightbox Modal */}
      {isWbsModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setIsWbsModalOpen(false)}
          >
            <div
              className="bg-surface border border-border w-full max-w-3xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-left font-sans animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-border p-5 bg-slate-50 dark:bg-slate-900/20">
                <div className="text-left">
                  <h3 className="text-base font-bold text-primary flex items-center gap-2 font-heading">
                    <Briefcase className="h-4.5 w-4.5 text-accent" />
                    Danh sách nhiệm vụ WBS Phòng IT ({activeTasks.length} nhiệm
                    vụ)
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Đang xem kỳ:{" "}
                    <strong className="text-slate-750 dark:text-slate-350">
                      {getPeriodDisplayName(selectedPeriod)} {selectedYear}
                    </strong>{" "}
                    · Đã hoàn thành {completedTasks}/{totalTasks} nhiệm vụ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWbsModalOpen(false)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-full transition-colors border-none bg-transparent"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Group 1: Chưa hoàn thành */}
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold text-rose-500 uppercase tracking-wider flex items-center gap-1.5 font-heading">
                    <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                    Nhiệm vụ chưa hoàn thành ({totalTasks - completedTasks})
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeTasks.filter((t) => t.progress < 100).length ===
                    0 ? (
                      <div className="col-span-2 text-xs text-muted-foreground italic py-4 text-center bg-slate-50 dark:bg-slate-800/20 rounded-lg">
                        Không có nhiệm vụ nào chưa hoàn thành
                      </div>
                    ) : (
                      activeTasks
                        .filter((t) => t.progress < 100)
                        .map((t) => {
                          const kpiMap: Record<string, string> = {
                            "it-kpi-1": "IT-1",
                            "it-kpi-2": "IT-2",
                            "it-kpi-3": "IT-3",
                            "it-kpi-4": "IT-4",
                            "it-kpi-5": "IT-5",
                            "it-kpi-6": "IT-6",
                          };
                          const kpiCode = kpiMap[t.kpiId || t.kpi_id] || "IT";
                          return (
                            <div
                              key={t.id}
                              className="bg-slate-50/50 dark:bg-slate-900/30 border border-border p-3.5 rounded-xl flex flex-col justify-between gap-2.5"
                            >
                              <div className="text-left">
                                <div className="flex items-center gap-1.5">
                                  <span className="bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-extrabold text-[10px] px-1.5 py-0.5 rounded-md font-heading uppercase shrink-0">
                                    {kpiCode}
                                  </span>
                                  <span
                                    className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate"
                                    title={t.title}
                                  >
                                    {t.title}
                                  </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-2 font-semibold font-sans">
                                  Sản phẩm:{" "}
                                  {t.deliverable || t.description || "N/A"}
                                </p>
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium font-sans">
                                <span>
                                  Phụ trách:{" "}
                                  <strong className="text-slate-700 dark:text-slate-350">
                                    {t.owner}
                                  </strong>
                                </span>
                                <span className="font-mono font-bold text-rose-500 bg-rose-500/5 px-1.5 py-0.5 rounded">
                                  {t.progress}%
                                </span>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>

                {/* Group 2: Đã hoàn thành */}
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold text-emerald-500 uppercase tracking-wider flex items-center gap-1.5 font-heading">
                    <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                    Nhiệm vụ đã hoàn thành ({completedTasks})
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeTasks.filter((t) => t.progress === 100).length ===
                    0 ? (
                      <div className="col-span-2 text-xs text-muted-foreground italic py-4 text-center bg-slate-50 dark:bg-slate-800/20 rounded-lg">
                        Chưa có nhiệm vụ nào hoàn thành
                      </div>
                    ) : (
                      activeTasks
                        .filter((t) => t.progress === 100)
                        .map((t) => {
                          const kpiMap: Record<string, string> = {
                            "it-kpi-1": "IT-1",
                            "it-kpi-2": "IT-2",
                            "it-kpi-3": "IT-3",
                            "it-kpi-4": "IT-4",
                            "it-kpi-5": "IT-5",
                            "it-kpi-6": "IT-6",
                          };
                          const kpiCode = kpiMap[t.kpiId || t.kpi_id] || "IT";
                          return (
                            <div
                              key={t.id}
                              className="bg-slate-50/50 dark:bg-slate-900/30 border border-border p-3.5 rounded-xl flex flex-col justify-between gap-2.5 opacity-80"
                            >
                              <div className="text-left">
                                <div className="flex items-center gap-1.5">
                                  <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-extrabold text-[10px] px-1.5 py-0.5 rounded-md font-heading uppercase shrink-0">
                                    {kpiCode}
                                  </span>
                                  <span
                                    className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate line-through"
                                    title={t.title}
                                  >
                                    {t.title}
                                  </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-2 font-semibold font-sans">
                                  Sản phẩm:{" "}
                                  {t.deliverable || t.description || "N/A"}
                                </p>
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium font-sans">
                                <span>
                                  Phụ trách:{" "}
                                  <strong className="text-slate-700 dark:text-slate-350">
                                    {t.owner}
                                  </strong>
                                </span>
                                <span className="font-mono font-bold text-emerald-600 bg-emerald-500/5 px-1.5 py-0.5 rounded">
                                  100%
                                </span>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="border-t border-border p-4 bg-slate-50 dark:bg-slate-900/20 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsWbsModalOpen(false)}
                  className="bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 font-heading text-xs px-4 h-9 rounded-lg cursor-pointer border-none"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {selectedBscDetail &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setSelectedBscDetail(null)}
          >
            <div
              className="bg-surface border border-border w-full max-w-6xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-left font-sans animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-border p-5 bg-slate-50 dark:bg-slate-900/20">
                <div className="flex items-center gap-3">
                  <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-xl shrink-0">
                    <Target className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-base font-bold text-primary flex items-center gap-2 font-heading">
                      {selectedBscDetail.title}
                    </h3>
                    {(() => {
                      const filtered = kpiChartData.filter((k: any) => {
                        if (selectedBscDetail.type === "perspective") {
                          const definition = resolvedKpis.find(
                            (rk: any) => rk.id === k.id,
                          );
                          return (
                            definition?.perspective === selectedBscDetail.value
                          );
                        } else {
                          return k.status === selectedBscDetail.value;
                        }
                      });
                      const totalWeight = Math.round(
                        filtered.reduce(
                          (sum: number, k: any) => sum + k.weight,
                          0,
                        ) * 100,
                      );
                      return (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Đang xem kỳ:{" "}
                          <strong className="text-slate-750 dark:text-slate-350">
                            {getPeriodDisplayName(selectedPeriod)}{" "}
                            {selectedYear}
                          </strong>{" "}
                          · Tìm thấy {filtered.length} chỉ số · Tổng trọng số{" "}
                          {totalWeight}%
                        </p>
                      );
                    })()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBscDetail(null)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-full transition-colors border-none bg-transparent"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/50 dark:bg-slate-900/10">
                {(() => {
                  const filtered = kpiChartData.filter((k: any) => {
                    if (selectedBscDetail.type === "perspective") {
                      const definition = resolvedKpis.find(
                        (rk: any) => rk.id === k.id,
                      );
                      return (
                        definition?.perspective === selectedBscDetail.value
                      );
                    } else {
                      return k.status === selectedBscDetail.value;
                    }
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="text-center py-8 text-muted-foreground text-sm font-semibold italic flex-1 flex items-center justify-center">
                        Không có chỉ số nào trong danh mục này.
                      </div>
                    );
                  }

                  // Dynamic calculations for summary top area
                  const totalWeightSum = filtered.reduce(
                    (sum: number, k: any) => sum + k.weight,
                    0,
                  );
                  const weightedProgressSum = filtered.reduce(
                    (sum: number, k: any) =>
                      sum + (k.progress !== null ? k.progress * k.weight : 0),
                    0,
                  );
                  const avgProgress =
                    totalWeightSum > 0
                      ? Math.round(weightedProgressSum / totalWeightSum)
                      : 0;

                  let avgRagText = "Chưa đạt";
                  let avgRagColor =
                    "bg-rose-500/10 text-rose-500 border-rose-500/25";
                  if (avgProgress >= 85) {
                    avgRagText = "Đạt";
                    avgRagColor =
                      "bg-emerald-500/10 text-emerald-550 border-emerald-500/25";
                  } else if (avgProgress >= 70) {
                    avgRagText = "Cảnh báo";
                    avgRagColor =
                      "bg-amber-500/10 text-amber-600 border-amber-500/25";
                  }

                  // Helper to resolve active selection
                  const currentActiveKpiId =
                    activeKpiId &&
                    filtered.some((k: any) => k.id === activeKpiId)
                      ? activeKpiId
                      : filtered[0]?.id;
                  const selectedKpi = filtered.find(
                    (k: any) => k.id === currentActiveKpiId,
                  );

                  // Helper: Get task attachments from system database
                  const getTaskAttachments = (task: any) => {
                    return (
                      task.attachments || task.evidence || task.files || []
                    );
                  };

                  // Helper: Get task due date
                  const getTaskDueDate = (task: any) => {
                    return task.due_date || task.deadline || "";
                  };

                  // Helper: Get tasks for KPI from system database
                  const getTasksForKpi = (kpiId: string) => {
                    return localTasks.filter(
                      (t: any) => t.kpiId === kpiId || t.kpi_id === kpiId,
                    );
                  };

                  // Helper: Get KPI evidence from system database
                  const getKpiEvidence = (kpi: any) => {
                    return kpi.evidence || [];
                  };

                  return (
                    <div className="flex-1 flex flex-col overflow-hidden">
                      {/* Top Summary Progress area */}
                      <div className="bg-white dark:bg-slate-900 border-b border-border py-3 px-5 text-left shrink-0 flex items-center justify-between gap-6">
                        <div className="flex-1 flex items-center gap-4">
                          <div className="shrink-0 flex items-center gap-2">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block font-heading">
                              TỔNG TIẾN ĐỘ NGỮ CẢNH
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${avgRagColor}`}
                            >
                              {avgRagText}
                            </span>
                          </div>
                          <div className="flex-1 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 shadow-inner">
                            <div
                              className={`h-full rounded-full transition-all ${
                                avgProgress >= 85
                                  ? "bg-emerald-500"
                                  : avgProgress >= 70
                                    ? "bg-amber-500"
                                    : "bg-rose-500"
                              }`}
                              style={{ width: `${avgProgress}%` }}
                            ></div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 flex items-center gap-2">
                          <span className="text-xl font-black text-slate-850 dark:text-slate-100 num">
                            {avgProgress}%
                          </span>
                          <HelpTooltip
                            content={`Bình quân trọng số của ${filtered.length} KPI = Σ(Tiến độ KPI x Trọng số KPI) / Σ Trọng số của các KPI trong ngữ cảnh này.`}
                            className="h-3.5 w-3.5 text-slate-400 cursor-help"
                          />
                        </div>
                      </div>

                      {/* Split Pane content area */}
                      <div className="flex-1 flex overflow-hidden divide-x divide-slate-150 dark:divide-slate-800">
                        {/* Left Column: Compact KPI list */}
                        <div className="w-1/3 overflow-y-auto p-5 space-y-3.5 bg-slate-50/20 dark:bg-slate-900/5">
                          {filtered.map((k: any) => {
                            const isSelected = k.id === currentActiveKpiId;
                            const definition = resolvedKpis.find(
                              (rk: any) => rk.id === k.id,
                            );
                            const kpiTasks = getTasksForKpi(k.id);
                            const kpiEvidence = getKpiEvidence(k);
                            const isNullProgress = k.progress === null;
                            const ragColor = isNullProgress
                              ? "bg-slate-100 text-slate-500 border-slate-200"
                              : k.status === "achieved"
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/25"
                                : k.status === "warning"
                                  ? "bg-amber-500/10 text-amber-600 border-amber-500/25"
                                  : "bg-rose-500/10 text-rose-600 border-rose-500/25";
                            const ragText = isNullProgress
                              ? "Chưa có số liệu"
                              : k.status === "achieved"
                                ? "Đạt"
                                : k.status === "warning"
                                  ? "Cảnh báo"
                                  : "Chưa đạt";

                            return (
                              <div
                                key={k.id}
                                onClick={() => setActiveKpiId(k.id)}
                                className={`p-4 rounded-xl border text-left cursor-pointer transition-all duration-150 select-none space-y-2.5 ${
                                  isSelected
                                    ? "border-accent bg-accent-soft/20 dark:bg-accent-soft/10 shadow-sm ring-1 ring-accent/10"
                                    : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/35 hover:bg-slate-50/60"
                                }`}
                              >
                                <div className="flex justify-between items-center gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-extrabold text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350">
                                      {definition?.code ||
                                        k.id
                                          .toUpperCase()
                                          .replace("-KPI-", "-")}
                                    </span>
                                    <span
                                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${ragColor}`}
                                    >
                                      {ragText}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 font-sans">
                                    {(k.weight * 100).toFixed(0)}%
                                  </span>
                                </div>

                                <h4 className="text-base font-black text-slate-900 dark:text-slate-50 font-heading line-clamp-2 leading-snug">
                                  {definition?.objective ||
                                    k.objective ||
                                    k.name}
                                </h4>

                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-850">
                                    <div
                                      className={`h-full rounded-full transition-all ${
                                        isNullProgress
                                          ? "bg-slate-300"
                                          : k.status === "achieved"
                                            ? "bg-emerald-500"
                                            : k.status === "warning"
                                              ? "bg-amber-500"
                                              : "bg-rose-500"
                                      }`}
                                      style={{
                                        width: `${!isNullProgress ? k.progress : 0}%`,
                                      }}
                                    ></div>
                                  </div>
                                  <span className="text-[10px] font-black text-slate-700 dark:text-slate-350 num shrink-0">
                                    {!isNullProgress
                                      ? `${(k.progress || 0).toFixed(0)}%`
                                      : "—"}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-450 pt-1 border-t border-slate-100 dark:border-slate-800/80 font-sans">
                                  <Paperclip className="h-3.5 w-3.5 shrink-0" />
                                  <span>{kpiEvidence.length} minh chứng</span>
                                  <span className="mx-1 select-none text-slate-300">
                                    •
                                  </span>
                                  <span>{kpiTasks.length} nhiệm vụ</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Right Column: KPI Details */}
                        <div className="w-2/3 overflow-y-auto p-5 space-y-5">
                          {selectedKpi &&
                            (() => {
                              const definition = resolvedKpis.find(
                                (rk: any) => rk.id === selectedKpi.id,
                              );
                              const isNullProgress =
                                selectedKpi.progress === null;
                              const ragText = isNullProgress
                                ? "Chưa có số liệu"
                                : selectedKpi.status === "achieved"
                                  ? "Đạt"
                                  : selectedKpi.status === "warning"
                                    ? "Cảnh báo"
                                    : "Chưa đạt";
                              const ragColor = isNullProgress
                                ? "bg-slate-100 text-slate-500 border-slate-200"
                                : selectedKpi.status === "achieved"
                                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/25"
                                  : selectedKpi.status === "warning"
                                    ? "bg-amber-500/10 text-amber-600 border-amber-500/25"
                                    : "bg-rose-500/10 text-rose-600 border-rose-500/25";

                              const kpiTasks = getTasksForKpi(selectedKpi.id);
                              const kpiEvidence = getKpiEvidence(selectedKpi);
                              const completedTasksCount = kpiTasks.filter(
                                (t: any) => t.progress === 100,
                              ).length;

                              return (
                                <div className="space-y-6 font-sans">
                                  {/* Header selected KPI info */}
                                  <div className="flex justify-between items-start gap-3 border-b border-slate-150 dark:border-slate-850 pb-3">
                                    <div className="text-left flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-extrabold text-[10px] px-2 py-0.5 rounded bg-slate-905 text-white dark:bg-slate-850 text-slate-700 dark:text-slate-350 font-heading">
                                          {definition?.code ||
                                            selectedKpi.id
                                              .toUpperCase()
                                              .replace("-KPI-", "-")}
                                        </span>
                                        <span
                                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${ragColor}`}
                                        >
                                          {ragText}
                                        </span>
                                      </div>
                                      <h4 className="text-base font-black text-slate-900 dark:text-slate-50 font-heading mt-2 leading-snug">
                                        {definition?.objective ||
                                          selectedKpi.objective ||
                                          selectedKpi.name}
                                      </h4>
                                      <p className="text-xs text-muted-foreground leading-relaxed mt-1 font-semibold">
                                        {selectedKpi.name}
                                      </p>
                                    </div>
                                    <div className="text-right shrink-0 flex gap-4 items-center">
                                      <div>
                                        <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider font-heading">
                                          Trọng số
                                        </span>
                                        <span className="text-xs font-black text-slate-700 dark:text-slate-300">
                                          {(selectedKpi.weight * 100).toFixed(
                                            0,
                                          )}
                                          %
                                        </span>
                                      </div>
                                      <div className="border-l border-slate-200 dark:border-slate-800 pl-4">
                                        <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider font-heading">
                                          Điểm đóng góp BSC
                                        </span>
                                        <span className="text-xs font-black text-amber-600 dark:text-amber-450 font-sans">
                                          {!isNullProgress
                                            ? `${(selectedKpi.progress * selectedKpi.weight).toFixed(1)}%`
                                            : "—"}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Progress bar */}
                                  <div className="space-y-1.5">
                                    <div className="flex justify-between text-xs font-bold text-slate-650 dark:text-slate-300">
                                      <span>Tiến độ thực tế</span>
                                      <span>
                                        {!isNullProgress
                                          ? `${selectedKpi.progress.toFixed(0)}%`
                                          : "—"}
                                      </span>
                                    </div>
                                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 relative">
                                      <div
                                        className={`h-full rounded-full transition-all ${
                                          isNullProgress
                                            ? "bg-slate-300"
                                            : selectedKpi.status === "achieved"
                                              ? "bg-emerald-500"
                                              : selectedKpi.status === "warning"
                                                ? "bg-amber-500"
                                                : "bg-rose-500"
                                        }`}
                                        style={{
                                          width: `${!isNullProgress ? selectedKpi.progress : 0}%`,
                                        }}
                                      ></div>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground italic font-medium font-sans leading-relaxed mt-0.5">
                                      {!isNullProgress
                                        ? `Tự tính từ trung bình % của ${kpiTasks.length} nhiệm vụ · Điểm đóng góp BSC: ${selectedKpi.progress.toFixed(0)}% (tiến độ) × ${(selectedKpi.weight * 100).toFixed(0)}% (trọng số) = ${(selectedKpi.progress * selectedKpi.weight).toFixed(1)}%`
                                        : "Chưa có số liệu thực tế cập nhật hoặc chỉ số chưa được liên kết nhiệm vụ."}
                                    </p>
                                  </div>

                                  {/* Operation notes (Ghi chú) */}
                                  {(definition?.notes ||
                                    definition?.notesText) && (
                                    <div className="text-xs text-muted-foreground bg-slate-50 dark:bg-slate-900/40 p-3.5 rounded-xl leading-relaxed font-semibold">
                                      <strong className="text-slate-600 dark:text-slate-400">
                                        Ghi chú vận hành:
                                      </strong>
                                      <p className="mt-1 font-sans font-medium text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                                        {definition.notes ||
                                          definition.notesText}
                                      </p>
                                    </div>
                                  )}

                                  {/* MINH CHỨNG KPI Section (Collapsible) */}
                                  <div className="space-y-2.5 text-left border-t border-slate-150 dark:border-slate-850 pt-4">
                                    <div
                                      className="flex items-center justify-between cursor-pointer select-none group/title"
                                      onClick={() =>
                                        setIsEvidenceExpanded(
                                          !isEvidenceExpanded,
                                        )
                                      }
                                    >
                                      <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block font-heading flex items-center gap-1.5 group-hover/title:text-slate-700 dark:group-hover/title:text-slate-300 transition-colors">
                                        <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                                        MINH CHỨNG KPI ({kpiEvidence.length})
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <label
                                          className="text-[10px] font-extrabold text-accent hover:text-accent-hover cursor-pointer flex items-center gap-0.5 border border-accent/20 bg-accent-soft/30 hover:bg-accent-soft/60 px-2 py-0.5 rounded transition-all shadow-sm shrink-0 font-heading"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <Plus className="h-3 w-3" />
                                          Thêm
                                          <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) =>
                                              handleEvidenceUpload(
                                                selectedKpi.id,
                                                e,
                                              )
                                            }
                                          />
                                        </label>
                                        <ChevronDown
                                          className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isEvidenceExpanded ? "rotate-180" : ""}`}
                                        />
                                      </div>
                                    </div>

                                    {isEvidenceExpanded && (
                                      <div
                                        className="focus-within:border-accent/40 focus:outline-none transition-all space-y-2 animate-in fade-in duration-150"
                                        onPaste={(e) =>
                                          handleEvidencePaste(selectedKpi.id, e)
                                        }
                                        tabIndex={0}
                                      >
                                        {kpiEvidence.length > 0 ? (
                                          <div className="flex flex-wrap gap-2 pt-1.5">
                                            {kpiEvidence.map(
                                              (ev: any, idx: number) => (
                                                <div
                                                  key={idx}
                                                  className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2 shadow-xs hover:border-slate-350 dark:hover:border-slate-700 transition-colors cursor-pointer select-none shrink-0"
                                                  onClick={(e) => {
                                                    if (ev.src !== "#") {
                                                      e.stopPropagation();
                                                      openLightbox(
                                                        definition?.objective ||
                                                          selectedKpi.objective ||
                                                          selectedKpi.name,
                                                        kpiEvidence,
                                                        idx,
                                                        selectedKpi.id,
                                                      );
                                                    }
                                                  }}
                                                  title={`${ev.caption} (${ev.size || "1.2 MB"} · ${ev.author || "IT Admin"})`}
                                                >
                                                  {(() => {
                                                    const isImage =
                                                      ev.src &&
                                                      (ev.src
                                                        .toLowerCase()
                                                        .endsWith(".png") ||
                                                        ev.src
                                                          .toLowerCase()
                                                          .endsWith(".jpg") ||
                                                        ev.src
                                                          .toLowerCase()
                                                          .endsWith(".jpeg") ||
                                                        ev.src
                                                          .toLowerCase()
                                                          .endsWith(".webp") ||
                                                        ev.src
                                                          .toLowerCase()
                                                          .endsWith(".gif") ||
                                                        ev.src.includes(
                                                          "storage/v1/object/public",
                                                        ));

                                                    if (isImage) {
                                                      return (
                                                        <div className="h-6 w-6 rounded border border-slate-200 dark:border-slate-850 overflow-hidden shrink-0 bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
                                                          <img
                                                            src={ev.src}
                                                            alt={ev.caption}
                                                            className="h-full w-full object-cover"
                                                          />
                                                        </div>
                                                      );
                                                    }
                                                    return (
                                                      <FileText className="h-3.5 w-3.5 text-accent shrink-0" />
                                                    );
                                                  })()}
                                                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-heading max-w-[150px] truncate">
                                                    {ev.caption}
                                                  </span>
                                                  <span className="text-[9px] text-slate-400 font-semibold shrink-0">
                                                    {ev.size || "1.2 MB"}
                                                  </span>
                                                </div>
                                              ),
                                            )}
                                          </div>
                                        ) : (
                                          <p className="text-[10px] text-muted-foreground italic font-medium py-1">
                                            Chưa có minh chứng. Bạn có thể chọn
                                            file hoặc dán (Ctrl+V) tại đây.
                                          </p>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {/* NHIỆM VỤ Section */}
                                  <div className="space-y-4 text-left border-t border-slate-150 dark:border-slate-850 pt-4">
                                    <div className="flex justify-between items-center">
                                      <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block font-heading">
                                        NHIỆM VỤ ({kpiTasks.length})
                                      </span>
                                      <span className="text-[10px] font-bold text-slate-650 dark:text-slate-400 font-sans">
                                        Hoàn thành: {completedTasksCount}/
                                        {kpiTasks.length}
                                      </span>
                                    </div>

                                    {kpiTasks.length === 0 ? (
                                      <p className="text-xs text-muted-foreground italic font-medium py-2">
                                        Chưa có nhiệm vụ cụ thể.
                                      </p>
                                    ) : (
                                      <div className="space-y-3.5">
                                        {kpiTasks.map((t: any) => {
                                          const isCompleted =
                                            t.progress === 100;
                                          const taskAttachments =
                                            getTaskAttachments(t);
                                          const isTaskExpanded =
                                            expandedTaskId === t.id;

                                          return (
                                            <div
                                              key={t.id}
                                              className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-left space-y-3 shadow-sm hover:shadow-md transition-all cursor-pointer select-none"
                                              onClick={() =>
                                                setExpandedTaskId(
                                                  isTaskExpanded ? null : t.id,
                                                )
                                              }
                                            >
                                              {/* Task Title & Progress */}
                                              <div className="flex justify-between items-start gap-3">
                                                <div className="flex items-start gap-2 flex-1">
                                                  <div className="mt-0.5 shrink-0">
                                                    {isCompleted ? (
                                                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                                                    ) : (
                                                      <TrendingUp className="h-4.5 w-4.5 text-accent" />
                                                    )}
                                                  </div>
                                                  <span
                                                    className={`text-sm font-bold leading-relaxed text-slate-900 dark:text-slate-100 ${
                                                      isCompleted
                                                        ? "line-through text-slate-450 font-semibold"
                                                        : ""
                                                    }`}
                                                  >
                                                    {t.title}
                                                  </span>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                  <span
                                                    className={`text-xs font-black ${
                                                      isCompleted
                                                        ? "text-emerald-500"
                                                        : "text-slate-800 dark:text-slate-200"
                                                    }`}
                                                  >
                                                    {t.progress}%
                                                  </span>
                                                  <ChevronDown
                                                    className={`h-3.5 w-3.5 text-slate-450 transition-transform duration-250 ${isTaskExpanded ? "rotate-180" : ""}`}
                                                  />
                                                </div>
                                              </div>

                                              {/* Task Progress Bar */}
                                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                <div
                                                  className={`h-full rounded-full transition-all ${
                                                    isCompleted
                                                      ? "bg-emerald-500"
                                                      : "bg-accent"
                                                  }`}
                                                  style={{
                                                    width: `${t.progress}%`,
                                                  }}
                                                ></div>
                                              </div>

                                              {/* Expandable Task details */}
                                              {isTaskExpanded && (
                                                <div className="space-y-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 animate-in fade-in duration-150">
                                                  {/* Task Metadata line */}
                                                  <div className="flex items-center gap-3.5 text-[10px] text-slate-500 dark:text-slate-450 font-sans">
                                                    {getTaskDueDate(t) && (
                                                      <div className="flex items-center gap-1.5">
                                                        <Clock className="h-3.5 w-3.5" />
                                                        <span>
                                                          Hạn:{" "}
                                                          {getTaskDueDate(t)}
                                                        </span>
                                                      </div>
                                                    )}
                                                    <div className="flex items-center gap-1.5">
                                                      <Paperclip className="h-3.5 w-3.5" />
                                                      <span>
                                                        {taskAttachments.length}{" "}
                                                        minh chứng
                                                      </span>
                                                    </div>
                                                  </div>

                                                  {/* Task Attachments lists nested */}
                                                  {taskAttachments.length >
                                                    0 && (
                                                    <div
                                                      className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 p-2.5 space-y-2"
                                                      onClick={(e) =>
                                                        e.stopPropagation()
                                                      }
                                                    >
                                                      {taskAttachments.map(
                                                        (
                                                          att: any,
                                                          attIdx: number,
                                                        ) => (
                                                          <div
                                                            key={attIdx}
                                                            className="flex justify-between items-center text-[10px] font-semibold text-slate-650 dark:text-slate-350 hover:text-accent transition-colors cursor-pointer"
                                                          >
                                                            <div className="flex items-center gap-1.5 truncate pr-2">
                                                              {att.type ===
                                                              "file" ? (
                                                                <FileText className="h-3.5 w-3.5 text-accent/80 shrink-0" />
                                                              ) : (
                                                                <Link2 className="h-3.5 w-3.5 text-accent/80 shrink-0" />
                                                              )}
                                                              <span className="truncate">
                                                                {att.name}
                                                              </span>
                                                            </div>
                                                            <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium shrink-0">
                                                              {att.sizeOrUrl}
                                                            </span>
                                                          </div>
                                                        ),
                                                      )}
                                                    </div>
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-border p-4 bg-slate-50 dark:bg-slate-900/20 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedBscDetail(null)}
                  className="bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 font-heading text-xs px-4 h-9 rounded-lg cursor-pointer border-none"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
