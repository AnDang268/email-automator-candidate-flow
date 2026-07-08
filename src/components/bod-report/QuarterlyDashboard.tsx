import { useState, useEffect, useRef, Fragment } from "react";
import { createPortal } from "react-dom";
import { exportToPdf, exportToPptx, ExportReportData } from "@/utils/reportExportHelper";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Legend, Cell
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, AlertCircle, CheckCircle2, Clock, Users,
  ChevronRight, ChevronDown, ArrowUpRight, DollarSign, Briefcase, Award, Target, RefreshCw, Trash2,
  Maximize2, Minimize2, ChevronLeft, X, Calendar, User, Image as ImageIcon, Pencil, Plus
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { FALLBACK_KPI_DEFINITIONS } from "./BscInteractiveDashboard";

const KPI_RESULTS_BY_QUARTER: Record<string, Record<string, string[]>> = {
  "it-kpi-1": {
    "Q1": ["Tiến độ: 25% (năm)", "Đang trong ngân sách dự toán Q1", "Thực chi: 95.5M / 150M"],
    "Q2": ["Tiến độ: 50% (năm)", "Thực chi luỹ kế: 211.3M / 683.6M (đạt trong ngân sách)"]
  },
  "it-kpi-2": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Đồng bộ API CRM sang ERP cơ bản", "Cải tiến CRM cơ bản"],
    "Q2": [
      "Lũy kế: 60%",
      "Đã bật tính năng NPP cho Online thực hiện (Cần plan phối hợp)",
      "ZNS: Gửi thông tin đơn hàng bình thường. Gửi số bao/số thùng chưa triển khai do thiếu trường đồng bộ từ Kho (Chờ Misa hỗ trợ)",
      "Cải tiến luồng CRM đồng bộ sang công việc và Kho hàng, và ngược lại",
      "Xử lý AI --> CRM (Sort thứ tự hàng hóa)",
      "Xử lý tra cứu tồn kho theo đơn vị tính nhỏ nhất",
      "Bỏ lấy kho ở Kho A để check dữ liệu tồn kho đúng"
    ]
  },
  "it-kpi-3": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Chuẩn bị quy trình quét mã LotNo"],
    "Q2": ["Lũy kế: 70%", "Đã triển khai APP Kho hàng cho phiên bản WEB", "Triển khai tiếp theo Phần mobile APP vào quý sau"]
  },
  "it-kpi-4": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Nghiên cứu công cụ đặt hàng dự báo"],
    "Q2": ["Lũy kế: 60%", "Đã thực hiện APP độc lập, còn lại người dùng test & update", "BOD chuyển thành dự án AI phân tích, IT tạm dừng phát triển thêm"]
  },
  "it-kpi-5": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Tự nghiên cứu ML cơ bản"],
    "Q2": ["Lũy kế: 30%", "Mục đích dùng cho APP dự báo mua hàng", "Cty đổi hướng tiếp cận -> IT chuyển thành tự tìm hiểu cá nhân"]
  },
  "it-kpi-6": {
    "Q1": ["Tiến độ: 20% tiến độ Q1", "Tổ chức đào tạo N8N session 1"],
    "Q2": ["Lũy kế: 10%", "Đang review các workflow, task này thực hiện trong quý này"]
  }
};

const getKpiQuarterlyResults = (kpiId: string, period: string) => {
  const qMap = KPI_RESULTS_BY_QUARTER[kpiId] || {};
  if (period === "Q1" || period === "Q2" || period === "Q3" || period === "Q4") {
    return qMap[period] || [];
  }
  if (period === "H1") {
    const q1Res = qMap["Q1"] || [];
    const q2Res = qMap["Q2"] || [];
    const combined: string[] = [];
    if (q1Res.length > 0) {
      combined.push("Quý 1:");
      combined.push(...q1Res.map(r => `  ${r}`));
    }
    if (q2Res.length > 0) {
      combined.push("Quý 2:");
      combined.push(...q2Res.map(r => `  ${r}`));
    }
    return combined;
  }
  if (period === "H2") {
    const q3Res = qMap["Q3"] || [];
    const q4Res = qMap["Q4"] || [];
    const combined: string[] = [];
    if (q3Res.length > 0) {
      combined.push("Quý 3:");
      combined.push(...q3Res.map(r => `  ${r}`));
    }
    if (q4Res.length > 0) {
      combined.push("Quý 4:");
      combined.push(...q4Res.map(r => `  ${r}`));
    }
    return combined;
  }
  if (period === "YEAR" || period === "ALL") {
    const combined: string[] = [];
    ["Q1", "Q2", "Q3", "Q4"].forEach(q => {
      const res = qMap[q] || [];
      if (res.length > 0) {
        const qName = q === "Q1" ? "Quý 1:" : q === "Q2" ? "Quý 2:" : q === "Q3" ? "Quý 3:" : "Quý 4:";
        combined.push(qName);
        combined.push(...res.map(r => `  ${r}`));
      }
    });
    return combined;
  }
  return [];
};

const KPI_METADATA = [
  { id: "it-kpi-1", name: "IT-1: Kiểm soát chi phí IT", weight: 0.05 },
  { id: "it-kpi-2", name: "IT-2: Cải tiến CRM & Cổng NPP", weight: 0.20 },
  { id: "it-kpi-3", name: "IT-3: App Kho & Quét LotNo", weight: 0.20 },
  { id: "it-kpi-4", name: "IT-4: Dự báo Mua hàng (ML)", weight: 0.25 },
  { id: "it-kpi-5", name: "IT-5: Đào tạo Machine Learning", weight: 0.05 },
  { id: "it-kpi-6", name: "IT-6: Tự động hóa & n8n", weight: 0.25 }
];

const MOCK_TASKS: Record<string, Record<string, any[]>> = {
  IT: {
    Q1: [
      { id: "mock-1", kpiId: "it-kpi-4", code: "1.1", title: "1.1 Thu thập dữ liệu lịch sử", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: các file nhập xuất tồn liên quan đến lịch sử (file excel, csv). Phụ trách: IT & PP & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-2", kpiId: "it-kpi-4", code: "1.2", title: "1.2 Thiết kế và xây dựng kho dữ liệu", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: cấu trúc kho dữ liệu với các bảng chính/phụ, thủ tục tự động nạp dữ liệu hoàn chỉnh (database). Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-3", kpiId: "it-kpi-3", code: "2.1", title: "2.1 Giải pháp dán tem LotNo + Mã hàng", description: "[KPI 3 - Quản lý Kho] Đầu ra: gen code mã hàng + số lô, dán lên thùng hàng để scan. Phụ trách: IT + Kho.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-4", kpiId: "it-kpi-3", code: "2.2", title: "2.2 Xây dựng thủ tục lưu trữ theo dõi lô", description: "[KPI 3 - Quản lý Kho] Đầu ra: thủ tục quản lý số lô: tạo mới, cập nhật, truy vết, báo cáo. Phụ trách: Kho.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-5", kpiId: "it-kpi-2", code: "3.1", title: "3.1 Khảo sát hiện trạng hệ thống CRM và lập Gap Analysis bổ sung trường thông tin lý do", description: "[KPI 2 - CRM] Đầu ra: làm việc với bộ phận Sale online, để check các hạng mục. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-51", kpiId: "it-kpi-2", code: "3.2", title: "3.2 Thiết kế và xây dựng cổng thông tin đặt hàng trên CRM dành cho khách hàng NPP qua trang web", description: "[KPI 2 - CRM] Đầu ra: check kết quả khi xuất dữ liệu cho Team Sale online. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-6", kpiId: "it-kpi-6", code: "4.1", title: "4.1 Khảo sát nhu cầu tự động hóa và lập danh mục đề xuất 6 luồng quy trình", description: "[KPI 6 - Automation] Đầu ra: danh sách ưu tiên với flow thực hiện, điểm nỗ lực. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-50", kpiId: "it-kpi-5", code: "5.0", title: "5.0 Nghiên cứu các lộ trình và phương án tự học Machine Learning", description: "[KPI 5 - Machine Learning] Đầu ra: tài liệu phương pháp tự học hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 }
    ],
    Q2: [
      { id: "mock-7", kpiId: "it-kpi-4", code: "1.3", title: "1.3 Phát triển mô hình và thuật toán dự báo", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: mô hình học máy với độ chính xác >= 80% trên dữ liệu kiểm tra. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-8", kpiId: "it-kpi-4", code: "1.4", title: "1.4 Xây dựng thủ tục lưu trữ cho lập kế hoạch nhu cầu", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: bộ thủ tục với tham số đầu vào XML, xuất kết quả dự báo. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-9", kpiId: "it-kpi-4", code: "1.5", title: "1.5 Tạo báo cáo để hiển thị kế hoạch dự báo", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: bảng điều khiển tương tác với các chỉ số chính xác dự báo, chênh lệch nhu cầu, yêu cầu nguyên vật liệu. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-10", kpiId: "it-kpi-4", code: "1.6", title: "1.6 Kiểm thử người dùng và đào tạo nhóm lập kế hoạch", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: tài liệu đào tạo, 100% nhân viên lập kế hoạch được đào tạo, hệ thống được chấp nhận. Phụ trách: IT & PP.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-11", kpiId: "it-kpi-3", code: "2.3", title: "2.3 Đào tạo nhân viên kho sử dụng APP", description: "[KPI 3 - Quản lý Kho] Đầu ra: nhân viên kho được đào tạo và biết sử dụng (5 người) và có thể training lại. Phụ trách: Quản lý Kho.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-12", kpiId: "it-kpi-3", code: "2.4", title: "2.4 Chạy và giám sát giai đoạn & nghiệm thu", description: "[KPI 3 - Quản lý Kho] Đầu ra: hệ thống hoạt động với bảng điều khiển giám sát. Phụ trách: Nhóm vận hành (Kho, IT, Kế toán, Sales).", owner: "IT & Vendor", progress: 100 },
      { id: "mock-13", kpiId: "it-kpi-2", code: "3.3", title: "3.3 Triển khai ZNS gửi thông báo qua Zalo & cấu hình Email marketing, tự động gửi Email/SMS chăm sóc khách hàng", description: "[KPI 2 - CRM] Đầu ra: Luồng ZNS/Email/SMS chăm sóc khách hàng tự động hoạt động. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-14", kpiId: "it-kpi-2", code: "3.4", title: "3.4 Xây dựng hệ thống báo cáo đánh giá hiệu quả Chăm sóc Khách hàng", description: "[KPI 2 - CRM] Đầu ra: Báo cáo đánh giá hiệu quả CSKH hoạt động chính thức. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-15", kpiId: "it-kpi-5", code: "5.1", title: "5.1 Tìm phương án học, lộ trình tự học Machine Learning & đề xuất chi phí học tập", description: "[KPI 5 - Machine Learning] Đầu ra: Bản đề xuất phương án và chi phí học tập hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-16", kpiId: "it-kpi-6", code: "4.2", title: "4.2 Thiết kế, cấu hình và triển khai 6 luồng automation tự động hóa do IT và team cùng phối hợp xác định", description: "[KPI 6 - Automation] Đầu ra: 5 flow thực hiện. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-17", kpiId: "it-kpi-6", code: "4.3", title: "4.3 Soạn thảo tài liệu và chuẩn bị chương trình hướng dẫn sử dụng N8N", description: "[KPI 6 - Automation] Đầu ra: Bộ tài liệu hướng dẫn sử dụng N8N hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 }
    ],
    Q3: [
      { id: "mock-18", kpiId: "it-kpi-5", code: "5.2", title: "5.2 Tham gia khóa học Machine Learning ứng dụng & áp dụng vào dự án thực tế", description: "[KPI 5 - Machine Learning] Đầu ra: Chứng chỉ hoàn thành khóa học và áp dụng mô hình dự báo. Phụ trách: IT.", owner: "IT & Vendor", progress: 0 },
      { id: "mock-19", kpiId: "it-kpi-6", code: "4.4", title: "4.4 Tổ chức 3 lớp hướng dẫn thực hành về N8N cho nhân sự các phòng ban", description: "[KPI 6 - Automation] Đầu ra: 4 buổi đào tạo (Q1, Q2, Q3, Q4) >= 30% nhân viên có thể tự quy trình đơn giản. Phụ trách: IT.", owner: "IT & Vendor", progress: 0 }
    ],
    Q4: []
  }
};

export const QuarterlyDashboard = (props: QuarterlyDashboardProps) => {
  return (
    <ErrorBoundary>
      <QuarterlyDashboardContent {...props} />
    </ErrorBoundary>
  );
};

interface QuarterlyDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportPdfTrigger?: number | { count: number; pageSize: "A4_LANDSCAPE" | "A4_PORTRAIT" | "A3_PORTRAIT" | "A2_PORTRAIT" | "AUTO_FIT" };
  exportPptxTrigger?: number;
}

const getTaskDeliverable = (code: string, title: string, description: string) => {
  const c = code.trim();
  if (c === "1.1") return "File dữ liệu lịch sử 3 năm nhập/xuất/tồn (Excel, CSV)";
  if (c === "1.2") return "Cấu trúc kho dữ liệu database & thủ tục nạp dữ liệu hoàn chỉnh";
  if (c === "1.3") return "Mô hình học máy dự báo với độ chính xác >= 80%";
  if (c === "1.4") return "Quy trình/thủ tục lưu trữ tham số đầu vào XML và kết quả dự báo";
  if (c === "1.5") return "Dashboard hiển thị kết quả dự báo chênh lệch nhu cầu & mua hàng";
  if (c === "1.6") return "Tài liệu đào tạo & 100% nhân sự phòng PP sử dụng thành thạo";
  if (c === "2.1") return "Quy cách gen mã hàng/số lô và quy trình dán tem nhãn";
  if (c === "2.2") return "Quy trình số hóa quản lý số lô (tạo mới, cập nhật, truy vết)";
  if (c === "2.3") return "100% nhân viên kho sử dụng thành thạo App Kho quét mã";
  if (c === "2.4") return "App Kho nghiệm thu go-live vận hành chính thức";
  if (c === "3.1") return "Khảo sát hiện trạng, Gap Analysis bổ sung trường lý do trên CRM";
  if (c === "3.2") return "Cổng thông tin đặt hàng CRM dành cho NPP trên Web chạy thử";
  if (c === "3.3") return "Luồng ZNS gửi thông báo Zalo & cấu hình Email marketing tự động";
  if (c === "3.4") return "Hệ thống báo cáo đánh giá hiệu quả chăm sóc khách hàng";
  if (c === "4.1") return "Danh mục ưu tiên đề xuất 6 luồng tự động hóa quy trình";
  if (c === "4.2") return "6 luồng automation n8n vận hành chính thức";
  if (c === "4.3") return "Bộ tài liệu hướng dẫn sử dụng công cụ tự động hóa N8N";
  if (c === "4.4") return "3 lớp thực hành N8N cho các phòng ban hoàn thành";
  if (c === "5.0" || c === "5.1") return "Bản đề xuất lộ trình và chi phí học tập Machine Learning";
  if (c === "5.2") return "Chứng chỉ hoàn thành khóa học và áp dụng mô hình dự báo";
  if (c === "5.3" || c === "5.4") return "Báo cáo tổng kết ứng dụng ML thực tế năm 2026";
  
  if (description) {
    const match = description.match(/Đầu ra:\s*(.*)/i);
    if (match) return match[1];
    return description;
  }
  return "Nghiệm thu phần mềm golive thực tế";
};

const QuarterlyDashboardContent = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportPdfTrigger = 0,
  exportPptxTrigger = 0
}: QuarterlyDashboardProps) => {
  const { toast } = useToast();
  const { t } = useTranslation();
  const { profile } = useAuth();
  
  // State filters
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Q2");
  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const [localTasks, setLocalTasks] = useState<any[]>([]);
  const [wbsGroupBy, setWbsGroupBy] = useState<"none" | "quarter" | "kpi">("quarter");
  const [wbsStatusFilter, setWbsStatusFilter] = useState<"ALL" | "TODO" | "IN_PROGRESS" | "COMPLETED">("ALL");
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [tempDescription, setTempDescription] = useState<string>("");

  const getGroupedTasks = () => {
    let filteredTasks = activeTasks;
    if (wbsStatusFilter !== "ALL") {
      filteredTasks = activeTasks.filter(t => t.status === wbsStatusFilter);
    }

    if (wbsGroupBy === "none") {
      return [{ key: "all", name: "Tất cả nhiệm vụ WBS", tasks: filteredTasks }];
    }
    
    if (wbsGroupBy === "quarter") {
      const groups: Record<string, any[]> = {};
      filteredTasks.forEach((task: any, idx: number) => {
        const parentReport = reports?.find(r => r.id === task.report_id);
        const periodText = parentReport ? `Quý ${parentReport.quarter}` : "Chưa xác định";
        if (!groups[periodText]) groups[periodText] = [];
        groups[periodText].push(task);
      });
      
      const sortedKeys = Object.keys(groups).sort((a, b) => a.localeCompare(b));
      return sortedKeys.map(k => ({ key: k, name: k, tasks: groups[k] }));
    }
    
    if (wbsGroupBy === "kpi") {
      const groups: Record<string, any[]> = {};
      const kpiNameMap: Record<string, string> = {
        "it-kpi-1": "IT-1: Kiểm soát hiệu quả chi phí IT",
        "it-kpi-2": "IT-2: Cải tiến hệ thống CRM",
        "it-kpi-3": "IT-3: Nâng cao hiệu quả quản lý & vận hành Kho",
        "it-kpi-4": "IT-4: Nâng cao hiệu quả hoạt động mua hàng",
        "it-kpi-5": "IT-5: Nâng cao kỹ năng phân tích với Machine Learning",
        "it-kpi-6": "IT-6: Tự động hóa & Đào tạo N8N"
      };
      
      filteredTasks.forEach((task: any) => {
        const match = task.title.match(/^(\d+\.\d+)/);
        const code = match ? match[1] : "";
        let kpiId = task.kpiId || task.kpi_id || "";
        if (!kpiId && code) {
          if (code.startsWith("1.")) kpiId = "it-kpi-4";
          else if (code.startsWith("2.")) kpiId = "it-kpi-3";
          else if (code.startsWith("3.")) kpiId = "it-kpi-2";
          else if (code.startsWith("4.")) kpiId = "it-kpi-6";
          else if (code.startsWith("5.")) kpiId = "it-kpi-5";
        }
        const kpiName = kpiNameMap[kpiId] || "Chỉ số khác / Chưa phân loại";
        if (!groups[kpiName]) groups[kpiName] = [];
        groups[kpiName].push(task);
      });
      
      const sortedKeys = Object.keys(groups).sort((a, b) => a.localeCompare(b));
      return sortedKeys.map(k => ({ key: k, name: k, tasks: groups[k] }));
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
        .eq("key", "bsc.kpis.definitions")
        .maybeSingle();
        
      if (error || !data) return null;
      return JSON.parse(data.value);
    }
  });

  // 2. QUERY: Fetch IT quarterly reports & tasks
  const { data: reports, isLoading: isLoadingReports } = useQuery({
    queryKey: ['bod-quarterly-dashboard-reports', selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bod_quarterly_reports')
        .select(`
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `)
        .eq('department_id', 'IT')
        .eq('year', parseInt(selectedYear));
      
      if (error) throw error;
      return data || [];
    }
  });

  // 3. QUERY: Fetch budget items & calculate spend dynamically
  // 3. QUERY: Fetch budget items & calculate spend dynamically
  const { data: budgetData } = useQuery({
    queryKey: ["bod-dashboard-budget-summary", selectedYear, selectedPeriod],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      // Fetch manual overrides if any
      const { data: configRecord } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.budget.override")
        .maybeSingle();
      
      let overridePlan = null;
      let overrideSpent = null;
      if (configRecord && configRecord.value) {
        const val = typeof configRecord.value === 'string' ? JSON.parse(configRecord.value) : configRecord.value;
        if (val && val[selectedYear]) {
          const yearVal = val[selectedYear];
          if (yearVal[selectedPeriod]) {
            overridePlan = yearVal[selectedPeriod].planned;
            overrideSpent = yearVal[selectedPeriod].spent;
          } else if (yearVal.planned !== undefined && yearVal.spent !== undefined) {
            if (selectedPeriod === "YEAR" || selectedPeriod === "ALL") {
              overridePlan = yearVal.planned;
              overrideSpent = yearVal.spent;
            }
          }
        }
      }

      const { data: items } = await supabase
        .from("budget_items")
        .select("*")
        .eq("year", parseInt(selectedYear));
      
      let dbPlanned = 0;
      let dbSpent = 0;
      let itemsList = [] as any[];

      if (items && items.length > 0) {
        const itemIds = items.map(i => i.id);
        const [prRes, assetRes, resRes, maintRes] = await Promise.all([
          supabase.from("purchase_requests").select("total_estimated_cost, status, budget_item_id").in("budget_item_id", itemIds),
          supabase.from("assets").select("purchase_price, quantity, budget_item_id").in("budget_item_id", itemIds),
          supabase.from("user_resources").select("purchase_price, quantity, budget_item_id").in("budget_item_id", itemIds),
          supabase.from("asset_maintenance_logs").select("cost, budget_item_id").in("budget_item_id", itemIds)
        ]);

        dbPlanned = items.reduce((acc, i) => acc + (i.planned_amount || 0), 0);
        const prSpent = (prRes.data || []).filter(pr => pr.status === "COMPLETED" || pr.status === "APPROVED").reduce((acc, pr) => acc + (pr.total_estimated_cost || 0), 0);
        const assetSpent = (assetRes.data || []).reduce((acc, a) => acc + ((a.purchase_price || 0) * (a.quantity || 1)), 0);
        const resSpent = (resRes.data || []).reduce((acc, r) => acc + ((r.purchase_price || 0) * (r.quantity || 1)), 0);
        const maintSpent = (maintRes.data || []).reduce((acc, m) => acc + (m.cost || 0), 0);
        dbSpent = prSpent + assetSpent + resSpent + maintSpent;

        itemsList = items.map(item => {
          const prs = (prRes.data || []).filter(pr => pr.budget_item_id === item.id && (pr.status === "COMPLETED" || pr.status === "APPROVED"));
          const assets = (assetRes.data || []).filter(a => a.budget_item_id === item.id);
          const resources = (resRes.data || []).filter(r => r.budget_item_id === item.id);
          const maints = (maintRes.data || []).filter(m => m.budget_item_id === item.id);
          const spent = prs.reduce((acc, p) => acc + (p.total_estimated_cost || 0), 0) +
                        assets.reduce((acc, a) => acc + ((a.purchase_price || 0) * (a.quantity || 1)), 0) +
                        resources.reduce((acc, r) => acc + ((r.purchase_price || 0) * (r.quantity || 1)), 0) +
                        maints.reduce((acc, m) => acc + (m.cost || 0), 0);
          return {
            name: item.name,
            planned: item.planned_amount || 0,
            spent: spent
          };
        });
      }

      // Default period budget values
      let totalPlanned = 683605598;
      let actualSpent = 211300000;

      if (selectedPeriod === "Q1") {
        totalPlanned = 150000000;
        actualSpent = 95500000;
      } else if (selectedPeriod === "Q2") {
        totalPlanned = 150000000;
        actualSpent = 115800000;
      } else if (selectedPeriod === "H1") {
        totalPlanned = 300000000;
        actualSpent = 211300000;
      } else if (selectedPeriod === "Q3") {
        totalPlanned = 183600000;
        actualSpent = 0;
      } else if (selectedPeriod === "Q4") {
        totalPlanned = 200000000;
        actualSpent = 0;
      } else if (selectedPeriod === "H2") {
        totalPlanned = 383600000;
        actualSpent = 0;
      } else {
        if (dbPlanned > 0) totalPlanned = dbPlanned;
        if (dbSpent > 0) actualSpent = dbSpent;
      }

      // Apply overrides if any
      if (overridePlan !== null) totalPlanned = overridePlan;
      if (overrideSpent !== null) actualSpent = overrideSpent;

      return {
        totalPlanned,
        actualSpent,
        items: itemsList.length > 0 ? itemsList : [
          { name: "Chi phi IT van hanh (uoc tinh)", planned: totalPlanned, spent: actualSpent }
        ]
      };
    }
  });

  // Lightbox Modal state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxEvidences, setLightboxEvidences] = useState<any[]>([]);
  const [lightboxKpiName, setLightboxKpiName] = useState("");
  const [lightboxKpiId, setLightboxKpiId] = useState("");
  const [activeEvIdx, setActiveEvIdx] = useState(0);

  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number, kpiId?: string) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxKpiId(kpiId || "");
    setLightboxOpen(true);
  };

  const handleEvidenceEditPrompt = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;
    
    const ev = lightboxEvidences[activeEvIdx];
    const newCaption = prompt("Nhập mô tả/chú thích mới cho ảnh minh chứng:", ev.caption);
    if (newCaption === null) return;
    
    const newAuthor = prompt("Nhập tên người thực hiện/cập nhật mới:", ev.author || profile?.full_name || "");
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
                date: new Date().toLocaleDateString("vi-VN")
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
        IT: updatedDefs 
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedConfig) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });

      const updatedEvList = [...lightboxEvidences];
      updatedEvList[activeEvIdx] = {
        ...updatedEvList[activeEvIdx],
        caption: newCaption.trim() || updatedEvList[activeEvIdx].caption,
        author: newAuthor.trim() || updatedEvList[activeEvIdx].author,
        date: new Date().toLocaleDateString("vi-VN")
      };
      setLightboxEvidences(updatedEvList);

      toast({
        title: "Cập nhật thành công",
        description: "Thông tin minh chứng đã được cập nhật.",
        variant: "default"
      });
    } catch (err: any) {
      console.error("Edit evidence error:", err);
      toast({
        title: "Lỗi cập nhật",
        description: err.message || "Không thể cập nhật thông tin minh chứng.",
        variant: "destructive"
      });
    }
  };

  const handleEvidenceDelete = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;
    
    const confirmDelete = window.confirm("Bạn có chắc chắn muốn xóa ảnh minh chứng này?");
    if (!confirmDelete) return;

    try {
      const currentDefs = configData?.IT || FALLBACK_KPI_DEFINITIONS.IT;
      
      const updatedDefs = currentDefs.map((k: any) => {
        if (k.id === lightboxKpiId) {
          const updatedEv = (k.evidence || []).filter((_: any, idx: number) => idx !== activeEvIdx);
          return { ...k, evidence: updatedEv };
        }
        return k;
      });

      const updatedConfig = { 
        ...(configData || {}), 
        IT: updatedDefs 
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedConfig) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });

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
  };

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const uploadEvidenceFile = async (kpiId: string, file: File) => {
    const caption = prompt("Nhập mô tả/chú thích cho ảnh minh chứng:");
    if (caption === null) return;

    const author = prompt("Nhập tên người thực hiện/cập nhật minh chứng:", profile?.full_name || "");
    if (author === null) return;

    const cleanCaption = caption.trim() || "Ảnh minh chứng";
    const authorName = author.trim() || profile?.full_name || profile?.email || "Người thực hiện";
    const dateStr = new Date().toLocaleDateString("vi-VN");

    try {
      let fileUrl = "";
      const fileExt = file.name.split('.').pop() || 'png';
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

      const currentDefs = configData?.IT || FALLBACK_KPI_DEFINITIONS.IT;
      
      const updatedDefs = currentDefs.map((k: any) => {
        if (k.id === kpiId) {
          return {
            ...k,
            evidence: [...(k.evidence || []), newEv]
          };
        }
        return k;
      });

      const updatedConfig = { 
        ...(configData || {}), 
        IT: updatedDefs 
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedConfig) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });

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

  const handleEvidenceUpload = async (kpiId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await uploadEvidenceFile(kpiId, file);
  };

  const handleEvidencePaste = async (kpiId: string, event: React.ClipboardEvent<HTMLDivElement>) => {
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

    if (selectedPeriod === "YEAR") {
      fallbackTasks = [
        ...(MOCK_TASKS.IT.Q1 || []),
        ...(MOCK_TASKS.IT.Q2 || []),
        ...(MOCK_TASKS.IT.Q3 || []),
        ...(MOCK_TASKS.IT.Q4 || [])
      ];

      if (reports && reports.length > 0) {
        reports.forEach(r => {
          if (r.tasks && r.tasks.length > 0) {
            dbTasks.push(...r.tasks);
          }
        });
      }
    } else if (selectedPeriod === "H1") {
      fallbackTasks = [
        ...(MOCK_TASKS.IT.Q1 || []),
        ...(MOCK_TASKS.IT.Q2 || [])
      ];

      if (reports && reports.length > 0) {
        reports.forEach(r => {
          if ((r.quarter === 1 || r.quarter === 2) && r.tasks && r.tasks.length > 0) {
            dbTasks.push(...r.tasks);
          }
        });
      }
    } else if (selectedPeriod === "H2") {
      fallbackTasks = [
        ...(MOCK_TASKS.IT.Q3 || []),
        ...(MOCK_TASKS.IT.Q4 || [])
      ];

      if (reports && reports.length > 0) {
        reports.forEach(r => {
          if ((r.quarter === 3 || r.quarter === 4) && r.tasks && r.tasks.length > 0) {
            dbTasks.push(...r.tasks);
          }
        });
      }
    } else {
      const qNum = parseInt(selectedPeriod.replace("Q", ""));
      const activeReport = reports?.find(r => r.quarter === qNum);
      dbTasks = activeReport?.tasks || [];
      fallbackTasks = MOCK_TASKS.IT[selectedPeriod] || [];
    }

    // Map database tasks cleanly with KPI link matching
    const mappedDbTasks = dbTasks.map((t: any) => {
      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";
      
      let kpiId = "";
      if (code.startsWith("1.")) kpiId = "it-kpi-4";
      else if (code.startsWith("2.")) kpiId = "it-kpi-3";
      else if (code.startsWith("3.")) kpiId = "it-kpi-2";
      else if (code.startsWith("4.")) kpiId = "it-kpi-6";
      else if (code.startsWith("5.")) kpiId = "it-kpi-5";
      else if (t.kpi_id || t.kpiId) kpiId = t.kpi_id || t.kpiId;

      return {
        id: t.id,
        kpiId,
        code: code || t.code || "",
        title: t.title,
        deliverable: t.description || t.deliverable || "",
        owner: t.owner || "IT & Vendor",
        progress: t.progress || 0,
        report_id: t.report_id || ""
      };
    });

    // Merge fallback tasks to ensure full dashboard representation for KPIs without DB tasks
    const mergedTasks = [...mappedDbTasks];
    fallbackTasks.forEach((ft: any) => {
      const kpiHasDbTasks = mappedDbTasks.some(dt => dt.kpiId === ft.kpiId);
      if (!kpiHasDbTasks) {
        mergedTasks.push(ft);
      }
    });

    setLocalTasks(mergedTasks);
  }, [reports, selectedPeriod]);

  const handleTaskProgressChange = (taskId: string, progress: number) => {
    setLocalTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, progress } : t)
    );
  };

  const handleTaskProgressCommit = (taskId: string, progress: number) => {
    setLocalTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, progress } : t)
    );
  };

  const syncMutation = useMutation({
    mutationFn: async () => {
      // 1. Determine quarters involved
      let quarters: number[] = [];
      if (selectedPeriod === "YEAR") {
        quarters = [1, 2, 3, 4];
      } else if (selectedPeriod === "H1") {
        quarters = [1, 2];
      } else if (selectedPeriod === "H2") {
        quarters = [3, 4];
      } else {
        quarters = [parseInt(selectedPeriod.replace("Q", ""))];
      }

      // 2. Resolve or create report ID for each quarter for IT
      const resolvedReportIds: Record<number, string> = {};
      for (const q of quarters) {
        // Look up in reports from cache
        const cacheRep = reports?.find(r => r.quarter === q && r.department_id === "IT");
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
              manager_id: profile?.id || null
            })
            .select("id")
            .single();
          if (repErr) throw repErr;
          resolvedReportIds[q] = newRep.id;
        }
      }

      // 3. Save tasks
      for (const t of localTasks) {
        const dbStatus = t.progress === 100 ? "COMPLETED" : (t.progress > 0 ? "IN_PROGRESS" : "TODO");
        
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
              status: dbStatus
            });
          if (insErr) throw insErr;
        } else {
          // Update existing database task
          const { error: updErr } = await supabase
            .from("bod_quarterly_tasks")
            .update({ progress: t.progress, status: dbStatus, description: t.description })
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
          const allCompleted = currentTasks.every(task => task.progress === 100);
          const { error: repErr } = await supabase
            .from("bod_quarterly_reports")
            .update({ status: allCompleted ? "COMPLETED" : "DRAFT" })
            .eq("id", repId);
          if (repErr) throw repErr;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bod-quarterly-dashboard-reports", selectedYear] });
      toast({
        title: "Đồng bộ thành công",
        description: "Tiến độ công việc đã được cập nhật trực tiếp lên cơ sở dữ liệu Supabase.",
        variant: "default"
      });
    },
    onError: (err: any) => {
      toast({
        title: "Lỗi đồng bộ",
        description: err.message || "Không thể đồng bộ dữ liệu lên cơ sở dữ liệu.",
        variant: "destructive"
      });
    }
  });

  // Presentation / Fullscreen mode state (for 60-inch TVs)
// presentationMode passed from props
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


  const dashboardRef = useRef<HTMLDivElement>(null);

  // Listen to parent PDF export trigger
  useEffect(() => {
    const triggerCount = typeof exportPdfTrigger === "number" ? exportPdfTrigger : exportPdfTrigger?.count;
    const pageSize = typeof exportPdfTrigger === "number" ? "A4_LANDSCAPE" : exportPdfTrigger?.pageSize;
    
    if (triggerCount > 0 && dashboardRef.current) {
      exportToPdf(
        dashboardRef.current, 
        `tong-quan-bsc-kpi-it-${selectedYear}-${selectedPeriod}.pdf`, 
        `IT - ${selectedPeriod} ${selectedYear}`,
        pageSize as any
      );
    }
  }, [exportPdfTrigger]);

  // Listen to parent PPTX export trigger
  useEffect(() => {
    if (exportPptxTrigger > 0) {
      const runPptxExport = async () => {
        const bscScore = kpiChartData.reduce((acc: number, curr: any) => acc + (curr.score || 0), 0);
        const kpiTotal = kpiChartData.length;
        const kpiAchieved = kpiChartData.filter((k: any) => k.status === "achieved").length;
        const kpiWarning = kpiChartData.filter((k: any) => k.status === "warning").length;
        const kpiMissed = kpiChartData.filter((k: any) => k.status === "missed").length;
        
        const budgetPlanValue = budgetData ? (budgetData.totalPlanned / 1000000).toFixed(1) : "0";
        const budgetActualValue = budgetData ? (budgetData.actualSpent / 1000000).toFixed(1) : "0";
        const budgetUsedPercent = budgetData ? (budgetData.actualSpent / (budgetData.totalPlanned || 1)) * 100 : 0;
        
        const tasksDone = activeTasks.filter((t: any) => t.progress === 100).length;
        const tasksTotal = activeTasks.length;
        const taskCompletionPercent = tasksTotal > 0 ? (tasksDone / tasksTotal) * 100 : 0;
        
        const ragLabelVal = bscScore >= 75 ? "Đạt yêu cầu" : bscScore >= 50 ? "Cảnh báo" : "Chưa đạt";

        const exportData: ExportReportData = {
          title: `Báo cáo Quý — BSC & KPI Phòng IT`,
          subtitle: `Chi tiết kết quả thực hiện mục tiêu chiến lược phòng IT`,
          department: "Phòng IT",
          year: parseInt(selectedYear),
          period: selectedPeriod,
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
            kpiMissed: kpiMissed
          },
          kpis: kpiChartData.map((k: any) => ({
            code: k.code || k.id,
            title: k.name || k.title,
            weight: k.weight || 0,
            target: k.target || "100%",
            progress: k.progress || 0,
            score: k.score || 0,
            status: k.status || "missed"
          })),
          budgetItems: budgetData ? budgetData.items.map((item: any) => ({
            name: item.name,
            budget: Math.round(item.planned / 1000000),
            actual: Math.round(item.spent / 1000000)
          })) : []
        };
        
        await exportToPptx(exportData, `tong-quan-bsc-kpi-it-${selectedYear}-${selectedPeriod}.pptx`);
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
  const activeReport = reports?.find(r => r.quarter === qNum);
  const dbTasks = activeReport?.tasks || [];
  const activeTasks = localTasks;

  const resolvedKpis = configData?.IT || FALLBACK_KPI_DEFINITIONS.IT;

  const kpiChartData = resolvedKpis.map((kpi: any) => {
    let kpiId = kpi.id;
    const relatedTasks = activeTasks.filter((t: any) => {
      const taskKpiId = t.kpi_id || t.kpiId;
      if (taskKpiId === kpiId) return true;

      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";
      if (kpiId === "it-kpi-4" && code.startsWith("1.")) return true;
      if (kpiId === "it-kpi-3" && code.startsWith("2.")) return true;
      if (kpiId === "it-kpi-2" && code.startsWith("3.")) return true;
      if (kpiId === "it-kpi-5" && code.startsWith("5.")) return true;
      if (kpiId === "it-kpi-6" && code.startsWith("4.")) return true;
      return false;
    });

    let progress = 0;
    if (kpi.id === "it-kpi-1") {
      const overspent = budgetData ? Math.max(0, budgetData.actualSpent - budgetData.totalPlanned) : 0;
      const overspentRate = budgetData ? (overspent / (budgetData.totalPlanned || 1)) : 0;
      const isOk = overspentRate <= 0.05;
      
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      const selYear = parseInt(selectedYear);
      
      let calculatedPct = 0;
      if (selYear < currentYear) {
        if (selectedPeriod === "Q1") calculatedPct = 25;
        else if (selectedPeriod === "Q2" || selectedPeriod === "H1") calculatedPct = 50;
        else if (selectedPeriod === "Q3") calculatedPct = 75;
        else calculatedPct = 100;
      } else if (selYear === currentYear) {
        const isQ1Completed = currentMonth > 3;
        const isQ2Completed = currentMonth > 6;
        const isQ3Completed = currentMonth > 9;
        
        if (selectedPeriod === "Q1") calculatedPct = isQ1Completed ? 25 : 0;
        else if (selectedPeriod === "Q2") calculatedPct = isQ2Completed ? 50 : 0;
        else if (selectedPeriod === "Q3") calculatedPct = isQ3Completed ? 75 : 0;
        else if (selectedPeriod === "Q4") calculatedPct = 0;
        else if (selectedPeriod === "H1") calculatedPct = isQ2Completed ? 50 : 0;
        else if (selectedPeriod === "H2") calculatedPct = 0;
        else if (selectedPeriod === "YEAR") {
          if (isQ3Completed) calculatedPct = 75;
          else if (isQ2Completed) calculatedPct = 50;
          else if (isQ1Completed) calculatedPct = 25;
          else calculatedPct = 0;
        }
      }
      
      progress = isOk ? 100 : 0;
    } else if (kpi.id === "it-kpi-5") {
      progress = relatedTasks.length > 0 
        ? Math.round(relatedTasks.reduce((acc: number, t: any) => acc + (t.progress || 0), 0) / relatedTasks.length)
        : 0;
    } else if (relatedTasks.length > 0) {
      progress = Math.round(relatedTasks.reduce((acc: number, t: any) => acc + (t.progress || 0), 0) / relatedTasks.length);
    }

    return {
      id: kpi.id,
      name: kpi.name,
      objective: kpi.objective,
      progress: progress,
      weightText: `${(kpi.weight * 100).toFixed(0)}%`,
      weight: kpi.weight,
      evidence: kpi.evidence || [],
      weightedScore: progress * kpi.weight,
      targetVal: kpi.targetText || kpi.targetVal
    };
  });

  const totalTasks = activeTasks.length;
  const completedTasks = activeTasks.filter((t: any) => t.progress === 100).length;
  const taskPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalBscWeighted = parseFloat(kpiChartData.reduce((acc, k) => acc + (k.progress * k.weight), 0).toFixed(1));

  const disbursementRate = budgetData && budgetData.totalPlanned > 0 
    ? parseFloat(((budgetData.actualSpent / budgetData.totalPlanned) * 100).toFixed(1)) 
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
  const achievementRate = targetPct > 0 ? (totalBscWeighted / targetPct) * 100 : 100;

  let ragLabel = "Chưa có tiến độ";
  let ragBadgeClass = "bg-slate-800/40 text-slate-400 border-slate-700";
  if (kpiChartData.length > 0) {
    if (achievementRate >= 75) {
      ragLabel = "Đạt yêu cầu";
      ragBadgeClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 glow-success";
    } else if (achievementRate >= 50) {
      ragLabel = "Cảnh báo";
      ragBadgeClass = "bg-amber-500/10 text-amber-400 border-amber-500/20 glow-warning";
    } else {
      ragLabel = "Không đạt";
      ragBadgeClass = "bg-rose-500/10 text-rose-400 border-rose-500/20 glow-danger";
    }
  }

  // TV View layout for QuarterlyDashboard (Samsung 75-inch, 16:9 safe frame)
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

    return createPortal(
      <div className="fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode">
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
                  ? "bg-accent text-white border-accent/20 hover:opacity-90" 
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
    <div ref={dashboardRef} className={`space-y-6 transition-all duration-300 min-h-screen bg-background p-6 rounded-2xl border border-border shadow-sm text-foreground ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12 bg-background" 
        : ""
    }`}>
      
{/* Sticky minimal Filter Bar */}
      <div className="card-executive p-3.5 flex flex-wrap items-center gap-6 text-foreground bg-surface border border-border rounded-xl shadow-sm">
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
              className="bg-surface text-foreground border border-input rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer shadow-sm animate-in"
            >
              <option value="Q1">Quý 1 (Q1)</option>
              <option value="Q2">Quý 2 (Q2)</option>
              <option value="H1">6 tháng đầu năm (H1)</option>
              <option value="Q3">Quý 3 (Q3)</option>
              <option value="Q4">Quý 4 (Q4)</option>
              <option value="H2">6 tháng cuối năm (H2)</option>
              <option value="YEAR">Tất cả (Cả năm)</option>
            </select>
          </div>
          
          {selectedPeriod !== "YEAR" && (
            <button 
              type="button"
              disabled={syncMutation.isPending}
              onClick={() => syncMutation.mutate()}
              className="flex items-center gap-1.5 h-8 px-4 text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-lg shadow-sm cursor-pointer transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ml-2"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`} />
              {syncMutation.isPending ? "Đang lưu..." : "Lưu tiến độ"}
            </button>
          )}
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
              <p className={`mt-2 font-display text-3xl font-bold tracking-tight num ${
                ragLabel === "Đạt yêu cầu" ? "text-success" : 
                ragLabel === "Cảnh báo" ? "text-warning" : "text-danger"
              }`}>{ragLabel}</p>
              <p className="mt-2 text-xs text-muted-foreground font-sans">Đánh giá theo điểm chiến lược BSC</p>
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
                <h3 className="mt-1 font-display text-lg font-semibold text-primary font-heading">
                  Kỳ {selectedPeriod === "YEAR" ? "Cả năm" : selectedPeriod === "H1" ? "6 tháng đầu năm (H1)" : selectedPeriod === "H2" ? "6 tháng cuối năm (H2)" : `Quý ${selectedPeriod.replace("Q", "")}`} {selectedYear} · Phòng IT
                </h3>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
                achievementRate >= 85 ? "bg-success-soft text-success border-success-soft/30" : 
                achievementRate >= 70 ? "bg-warning-soft text-warning border-warning-soft/30" : "bg-danger-soft text-danger border-danger-soft/20"
              }`}>
                {achievementRate >= 85 ? "ĐẠT MỤC TIÊU" : achievementRate >= 70 ? "CẢNH BÁO" : "CHƯA ĐẠT"}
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
                    {kpiChartData.filter(k => k.progress >= 85).length}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-warning"></span> Cảnh báo</span>
                  <span className="font-display text-sm font-bold text-primary num">
                    {kpiChartData.filter(k => k.progress >= 70 && k.progress < 85).length}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-destructive"></span> Chưa đạt</span>
                  <span className="font-display text-sm font-bold text-primary num">
                    {kpiChartData.filter(k => k.progress < 70).length}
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
                    <span 
                      className="rounded-md gradient-navy px-2 py-0.5 font-display text-xs font-semibold text-white-force"
                      style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}
                    >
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

                {/* Kết quả */}
                {true && (
                  <div className="mt-3 bg-slate-50/80 dark:bg-slate-900/40 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/60">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider font-heading mb-1.5">Kết quả</p>
                    <div className="space-y-1">
                      {(() => {
                        const results = getKpiQuarterlyResults(kpi.id, selectedPeriod);
                        if (results.length === 0) {
                          return <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">Chưa có kết quả ghi nhận</span>;
                        }
                        return results.map((res, idx) => {
                          const isHeader = res.trim().startsWith("Quý ");
                          if (isHeader) {
                            return (
                              <div key={idx} className="text-[11px] text-accent font-bold mt-1.5 first:mt-0 font-heading">
                                {res.trim()}
                              </div>
                            );
                          }
                          return (
                            <div key={idx} className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold flex items-start gap-1 leading-normal pl-2">
                              <span className="text-accent shrink-0 select-none">•</span>
                              <span>{res.trim()}</span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}

                {/* Evidence Thumbnails Strip inside card-executive items */}
                {expandedKpi === kpi.id && (
                  <div className="mt-4 pt-4 border-t border-dashed border-border space-y-4">
                    <div 
                      onPaste={(e) => handleEvidencePaste(kpi.id, e)}
                      tabIndex={0}
                      className="mt-4 pt-4 border-t border-dashed border-border space-y-4 focus-within:bg-accent-soft/5 focus:outline-none p-2 rounded-lg transition-colors group/evidence"
                      title="Nhấp vào đây và nhấn Ctrl+V để dán ảnh minh chứng"
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <p className="eyebrow flex items-center gap-1.5 font-bold">
                          <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />
                          Bằng chứng ({kpi.evidence?.length || 0})
                          <span className="text-[9px] text-slate-400 font-normal normal-case border border-slate-200/60 bg-slate-100 px-1.5 py-0.5 rounded ml-2 group-focus-within/evidence:border-accent/30 group-focus-within/evidence:text-accent select-none transition-colors">Ctrl + V để dán</span>
                        </p>
                        <div className="flex items-center gap-3">
                          <label className="text-[10px] font-extrabold text-accent hover:text-accent-hover cursor-pointer flex items-center gap-1 border border-accent/20 bg-accent-soft/30 hover:bg-accent-soft/60 px-2.5 py-0.5 rounded-lg transition-all shadow-sm shrink-0 font-heading">
                            <Plus className="h-3 w-3" />
                            Thêm minh chứng
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => handleEvidenceUpload(kpi.id, e)} 
                            />
                          </label>
                          {kpi.evidence && kpi.evidence.length > 0 && (
                            <button 
                              onClick={() => openLightbox(kpi.name, kpi.evidence, 0, kpi.id)}
                              className="text-[11px] font-bold text-accent hover:underline cursor-pointer"
                            >
                              Xem tất cả →
                            </button>
                          )}
                        </div>
                      </div>

                      {kpi.evidence && kpi.evidence.length > 0 ? (
                        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-thin">
                          {kpi.evidence.map((ev: any, evIdx: number) => (
                            <button 
                              key={evIdx} 
                              onClick={() => openLightbox(kpi.name, kpi.evidence, evIdx, kpi.id)}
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
                      ) : (
                        <p className="text-[11px] text-muted-foreground italic">Chưa có hình ảnh minh chứng được tải lên. Sao chép ảnh và Ctrl+V vào vùng này để dán.</p>
                      )}
                    </div>

                    {/* WBS Tasks block with sliders inside the card */}
                    {(() => {
                      const kpiTasks = localTasks.filter((t: any) => {
                        const taskKpiId = t.kpi_id || t.kpiId;
                        if (taskKpiId === kpi.id) return true;

                        const match = t.title.match(/^(\d+\.\d+)/);
                        const code = match ? match[1] : "";
                        if (kpi.id === "it-kpi-4" && code.startsWith("1.")) return true;
                        if (kpi.id === "it-kpi-3" && code.startsWith("2.")) return true;
                        if (kpi.id === "it-kpi-2" && code.startsWith("3.")) return true;
                        if (kpi.id === "it-kpi-5" && code.startsWith("5.")) return true;
                        if (kpi.id === "it-kpi-6" && code.startsWith("4.")) return true;
                        return false;
                      });

                      if (kpiTasks.length === 0) return null;

                      return (
                        <div className="space-y-3.5 text-left bg-slate-50/50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 font-sans mt-4">
                          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                              <Briefcase className="h-4 w-4 text-accent" />
                              Bảng phân rã công việc WBS ({kpiTasks.length} nhiệm vụ)
                            </span>
                            <span className="text-[9px] font-bold text-muted-foreground uppercase">
                              Kỳ {selectedPeriod === "YEAR" ? "Cả năm" : selectedPeriod}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {kpiTasks.map((task: any) => (
                              <div key={task.id} className="bg-surface border border-border p-3.5 rounded-xl shadow-xs flex flex-col justify-between space-y-2.5">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="text-left font-sans">
                                    <div className="flex items-center gap-2">
                                      <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-extrabold text-[9px] px-1.5 py-0.5 rounded-md font-heading">
                                        {task.code}
                                      </span>
                                      <span className="text-xs font-bold text-primary">{task.title.replace(/^(\d+\.\d+)\s*/, "")}</span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground mt-1.5 font-semibold">Sản phẩm bàn giao: {task.description || "Nghiệm thu phần mềm golive thực tế"}</p>
                                    <p className="text-[9px] text-muted-foreground/80 mt-0.5">Phụ trách: {task.owner || "Phòng IT & Vendor"}</p>
                                  </div>
                                </div>
                                
                                <div className="flex items-center space-x-3 w-full">
                                  <Slider 
                                    value={[task.progress]} 
                                    min={0} 
                                    max={100} 
                                    step={5} 
                                    onValueChange={(vals) => handleTaskProgressChange(task.id, vals[0])}
                                    onValueCommit={(vals) => handleTaskProgressCommit(task.id, vals[0])}
                                    className="flex-1 accent-accent cursor-pointer" 
                                  />
                                  <span className="text-xs num font-bold text-accent w-8 text-right font-heading">
                                    {task.progress}%
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 4: CHI TIẾT KẾT QUẢ CỦA KPI */}
      <div className="card-executive p-6 bg-surface border border-border rounded-xl text-left overflow-hidden">
        <div className="pb-3 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="eyebrow">Nhiệm vụ WBS</p>
            <h3 className={`font-display text-lg font-semibold text-primary mt-1 font-heading`}>Chi tiết đầu ra và tiến độ công việc WBS</h3>
            <p className="text-xs text-muted-foreground font-sans mt-0.5">Danh sách các nhiệm vụ cụ thể được giao cùng đầu ra cam kết thực hiện trong Quý</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-4 shrink-0 font-sans text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Trạng thái:</span>
              <select
                value={wbsStatusFilter}
                onChange={(e) => setWbsStatusFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <option value="ALL">Tất cả</option>
                <option value="TODO">Chưa thực hiện (TODO)</option>
                <option value="IN_PROGRESS">Đang thực hiện (IN PROGRESS)</option>
                <option value="COMPLETED">Đã hoàn thành (COMPLETED)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">Gom nhóm:</span>
              <select
                value={wbsGroupBy}
                onChange={(e) => setWbsGroupBy(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <option value="none">Không gom nhóm</option>
                <option value="quarter">Theo Quý</option>
                <option value="kpi">Theo KPI chính</option>
              </select>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto mt-4">
          <table className={`w-full text-left border-collapse ${presentationMode ? "text-sm" : "text-xs"}`}>
            <thead>
              <tr className="bg-surface-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-border">
                <th className={`px-4 py-3 w-16 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Mã</th>
                <th className={`px-4 py-3 w-20 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Kỳ/Quý</th>
                <th className={`px-4 py-3 w-64 ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Nhiệm vụ (Task Title)</th>
                <th className={`px-4 py-3 ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Đầu ra cam kết (Deliverables)</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Người phụ trách</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Tiến độ (%)</th>
                <th className={`px-4 py-3 w-28 text-center ${presentationMode ? "md:px-6 md:py-4" : ""}`}>Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs text-foreground font-semibold font-sans">
              {(() => {
                const grouped = getGroupedTasks();
                const totalCount = grouped.reduce((sum, g) => sum + g.tasks.length, 0);
                if (totalCount === 0) {
                  return (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground italic">
                        Chưa có đầu việc con WBS nào được định nghĩa cho năm và kỳ báo cáo này.
                      </td>
                    </tr>
                  );
                }
                
                return grouped.map((group) => (
                  <Fragment key={group.key}>
                    {/* Render Group Header Row if not "none" */}
                    {wbsGroupBy !== "none" && group.tasks.length > 0 && (
                      <tr className="bg-slate-50/50 dark:bg-slate-800/25 border-b border-border">
                        <td colSpan={7} className="px-4 py-2.5 font-bold text-accent text-xs font-heading">
                          📁 {group.name} ({group.tasks.length} nhiệm vụ)
                        </td>
                      </tr>
                    )}
                    {group.tasks.map((task: any, idx: number) => {
                      const match = task.title.match(/^(\d+\.\d+)/);
                      const code = match ? match[1] : `1.${idx+1}`;
                      const title = task.title.replace(/^(\d+\.\d+)\s*/, "");
                      const parentReport = reports?.find(r => r.id === task.report_id);
                      const periodText = parentReport ? `Quý ${parentReport.quarter}` : "N/A";
                      
                      return (
                        <tr key={task.id} className="hover:bg-muted/40 transition-colors">
                          <td className={`px-4 py-3.5 text-center font-bold text-primary bg-primary-soft/30 border-r border-border ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                            {code}
                          </td>
                          <td className={`px-4 py-3.5 text-center font-semibold text-slate-650 bg-slate-50/50 border-r border-border ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                            {periodText}
                          </td>
                          <td className={`px-4 py-3.5 font-bold text-primary font-heading ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                            {title}
                          </td>
                          <td className={`px-4 py-3.5 text-muted-foreground leading-relaxed font-sans ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                            {editingTask === task.id ? (
                              <input
                                type="text"
                                value={tempDescription}
                                onChange={(e) => setTempDescription(e.target.value)}
                                onBlur={() => {
                                  setLocalTasks(prev => prev.map(t => t.id === task.id ? { ...t, description: tempDescription } : t));
                                  setEditingTask(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    setLocalTasks(prev => prev.map(t => t.id === task.id ? { ...t, description: tempDescription } : t));
                                    setEditingTask(null);
                                  }
                                }}
                                className="w-full bg-slate-50 border border-slate-350 rounded px-2 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-accent"
                                autoFocus
                              />
                            ) : (
                              <div 
                                className="cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded transition-all flex justify-between items-center gap-1 group/item"
                                onClick={() => {
                                  setEditingTask(task.id);
                                  setTempDescription(task.description || getTaskDeliverable(code, title, ""));
                                }}
                                title="Click để sửa"
                              >
                                <span>{task.description || getTaskDeliverable(code, title, "")}</span>
                                <Pencil className="h-3 w-3 text-slate-350 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                              </div>
                            )}
                          </td>
                          <td className={`px-4 py-3.5 text-center text-muted-foreground ${presentationMode ? "md:px-6 md:py-5" : ""}`}>
                            Phòng IT & Vendor
                          </td>
                          <td className={`px-4 py-3.5 text-center num font-bold text-primary ${presentationMode ? "md:px-6 md:py-5 text-sm" : ""}`}>
                            {task.progress}%
                          </td>
                          <td className={`px-4 py-3.5 text-center ${presentationMode ? "md:px-6 md:py-5" : ""}`}>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase tracking-wider ${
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
                    })}
                  </Fragment>
                ));
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lightbox Modal for evidence viewing (Beautiful White Card layout matching Lovable demo design) */}
      {lightboxOpen && lightboxEvidences.length > 0 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100 max-w-6xl w-full rounded-[24px] p-6 shadow-2xl relative flex flex-col gap-4 font-sans select-none border border-slate-100 dark:border-slate-800 max-h-[95vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-start pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-sans">
                  BẰNG CHỨNG KPI
                </span>
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 mt-1 font-heading">
                  {lightboxKpiId ? lightboxKpiId.toUpperCase().replace("-KPI-", "-") : ""} · {lightboxKpiName}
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
                      style={{ color: '#ffffff' }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={handleEvidenceDelete}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-md transition-all focus:outline-none cursor-pointer border-none"
                      style={{ color: '#ffffff' }}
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
                style={{ filter: 'none' }}
              />

              {/* Prev / Next controls */}
              {lightboxEvidences.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveEvIdx(prev => (prev === 0 ? lightboxEvidences.length - 1 : prev - 1))}
                    className="absolute left-4 p-2.5 rounded-full bg-white/90 border border-slate-200 dark:bg-slate-900/90 dark:border-slate-800 dark:text-slate-350 dark:hover:text-white dark:hover:bg-slate-900 text-slate-600 hover:text-slate-900 hover:bg-white shadow-lg transition-all cursor-pointer z-20 flex items-center justify-center"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveEvIdx(prev => (prev === lightboxEvidences.length - 1 ? 0 : prev + 1))}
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
              <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 font-semibold font-sans">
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
                    <img src={ev.src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      
    </div>
  );
};
