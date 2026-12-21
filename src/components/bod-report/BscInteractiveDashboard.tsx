import { useState, useEffect, useRef } from "react";
import { FormattedBulletList } from "./FormattedBulletList";
import {
  FALLBACK_KPI_DEFINITIONS,
  KPI_NOTES,
  KPI_RESULTS_BY_QUARTER,
} from "./kpiConstants";
import { fetchDynamicBudgetData } from "./budgetHelper";
import { createPortal } from "react-dom";
import {
  exportToPdf,
  exportToPptx,
  ExportReportData,
  getExportDateStr,
} from "@/utils/reportExportHelper";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import {
  Building2,
  Cpu,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  FolderGit2,
  Activity,
  ClipboardCheck,
  Terminal,
  Copy,
  Database,
  HelpCircle,
  FileText,
  RefreshCw,
  Maximize2,
  Minimize2,
  ChevronLeft,
  X,
  Calendar,
  User,
  Image as ImageIcon,
  Trash2,
  Plus,
  Pencil,
  DollarSign,
  LayoutGrid,
  Table2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import {
  EnhancedDialog,
  FormContainer,
  FormSection,
  FormField,
} from "@/components/ui/enhanced-dialog";
import { HelpTooltip } from "@/components/ui/help-tooltip";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface CompanyMapNode {
  id: string;
  stt: number;
  perspective: string;
  name: string;
  target: string;
  hasLink: boolean;
  /** Optional causal child/supporting node IDs from lower BSC perspectives (BR-06) */
  supportedBy?: string[];
}

// Default fallback list of Company KPIs for the Strategic Map (seeded from DB app_config key "bsc.company.map_nodes")
const DEFAULT_COMPANY_MAP_NODES: CompanyMapNode[] = [
  {
    id: "cty-kpi-1",
    stt: 1,
    perspective: "Tài chính",
    name: "CTY-1: Doanh thu thuần",
    target: "137 tỷ",
    hasLink: false,
    supportedBy: ["cty-kpi-3", "cty-kpi-4"],
  },
  {
    id: "cty-kpi-2",
    stt: 2,
    perspective: "Tài chính",
    name: "CTY-2: Doanh thu sản phẩm mới",
    target: "8 tỷ",
    hasLink: false,
    supportedBy: ["cty-kpi-4"],
  },

  {
    id: "cty-kpi-3",
    stt: 3,
    perspective: "Khách hàng",
    name: "CTY-3: Quyền phân phối Michelin & NTN",
    target: "2 nhãn",
    hasLink: false,
    supportedBy: ["cty-kpi-5", "cty-kpi-6"],
  },
  {
    id: "cty-kpi-4",
    stt: 4,
    perspective: "Khách hàng",
    name: "CTY-4: Phát triển kênh công nghiệp",
    target: "8 KH mới",
    hasLink: false,
    supportedBy: ["cty-kpi-5", "cty-kpi-6"],
  },

  {
    id: "cty-kpi-5",
    stt: 5,
    perspective: "Quy trình nội bộ",
    name: "CTY-5: Cải tiến hệ thống CRM",
    target: "CRM đáp ứng 100% yêu cầu",
    hasLink: true,
    supportedBy: ["cty-kpi-8", "cty-kpi-9"],
  },
  {
    id: "cty-kpi-6",
    stt: 6,
    perspective: "Quy trình nội bộ",
    name: "CTY-6: Tăng tự động hóa quy trình",
    target: "30% quy trình nội bộ",
    hasLink: true,
    supportedBy: ["cty-kpi-7", "cty-kpi-8"],
  },

  {
    id: "cty-kpi-7",
    stt: 7,
    perspective: "Học hỏi & Phát triển",
    name: "CTY-7: Nâng cao năng lực lãnh đạo",
    target: "5 người",
    hasLink: false,
  },
  {
    id: "cty-kpi-8",
    stt: 8,
    perspective: "Học hỏi & Phát triển",
    name: "CTY-8: Nâng cao năng lực dự án",
    target: "Thành công 5 dự án lớn",
    hasLink: true,
  },
  {
    id: "cty-kpi-9",
    stt: 9,
    perspective: "Học hỏi & Phát triển",
    name: "CTY-9: Đáp ứng đủ nguồn nhân lực",
    target: "Tuyển dụng đạt 90%",
    hasLink: false,
  },
];
// KPI_RESULTS_BY_QUARTER imported from kpiConstants.ts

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

const FALLBACK_STRATEGIC_MAPPINGS: Record<string, any> = {
  "cty-kpi-5": {
    title: "CTY-5: Cải tiến hệ thống CRM (Chỉ số Công ty - Trọng số 5%)",
    desc: "Đảm bảo hạ tầng phần mềm CRM đáp ứng 100% nhu cầu quản lý doanh nghiệp.",
    impacts: ["it-kpi-2"],
    explanation:
      "<strong>Liên kết TRỰC TIẾP (50%):</strong> <ul><li class='mt-1.5'><strong>IT-2 (Cải tiến CRM):</strong> Đây là nhiệm vụ trọng tâm hàng đầu của IT. Phòng IT trực tiếp lập trình cổng đặt hàng NPP và tích hợp các trường thông tin. Điểm số của IT-2 đóng góp 50% mức độ đạt của Công ty tại chỉ số CTY-5.</li></ul>",
    contributions: {
      "it-kpi-2": { rate: "50%" },
    },
  },
  "cty-kpi-6": {
    title:
      "CTY-6: Tăng tỷ lệ tự động hóa quy trình (Chỉ số Công ty - Trọng số 10%)",
    desc: "Mục tiêu đưa tối thiểu 30% quy trình nội bộ vận hành tự động qua n8n/RPA.",
    impacts: ["it-kpi-6"],
    explanation:
      "<strong>Liên kết TRỰC TIẾP (50%):</strong> <ul><li class='mt-1.5'><strong>IT-6 (Đào tạo & Triển khai Automation):</strong> IT tổ chức 3 lớp hướng dẫn sử dụng N8N và triển khai 6 luồng automation để tự động hóa công việc. IT hoàn thành đúng tiến độ sẽ đóng góp 50% vào chỉ số CTY-6 trên BSC Công ty.</li></ul>",
    contributions: {
      "it-kpi-6": { rate: "50%" },
    },
  },
  "cty-kpi-8": {
    title:
      "CTY-8: Nâng cao năng lực triển khai dự án (Chỉ số Công ty - Trọng số 10%)",
    desc: "Yêu cầu golive thành công tối thiểu 5 dự án trọng điểm toàn hệ thống.",
    impacts: ["it-kpi-2", "it-kpi-3", "it-kpi-4", "it-kpi-5"],
    explanation:
      "<strong>Đóng góp năng lực chuyển đổi số:</strong> <ul><li class='mt-1.5'>Trong số 5 dự án lớn toàn công ty được đăng ký năm nay, các dự án do IT chịu trách nhiệm đã chiếm **3 dự án** gồm: (1) CRM cổng đặt hàng NPP, (2) App Kho & quét nhãn LotNo, (3) Kho dữ liệu & App dự báo mua hàng (Machine Learning).</li><li class='mt-1'>Việc IT đảm bảo tiến độ triển khai các dự án này là yếu tố kiên quyết giúp Công ty đạt chỉ tiêu 5 dự án triển khai thành công.</li></ul>",
    contributions: {
      "it-kpi-2": { rate: "20%" },
      "it-kpi-3": { rate: "20%" },
      "it-kpi-4": { rate: "20%" },
      "it-kpi-5": { rate: "Hỗ trợ" },
    },
  },
  "it-kpi-1": {
    title: "IT-1: Kiểm soát hiệu quả chi phí IT (Trọng số IT: 5%)",
    desc: "Đảm bảo chi phí phát sinh ngoài ngân sách không quá 5%. Double click để xem chi tiết trên hệ thống Ngân sách IT.",
    impacts: [],
    explanation:
      "<strong>Kiểm soát chi phí IT:</strong> IT kiểm soát chặt chẽ các khoản chi hoạt động và chi mua sắm thiết bị ngoài ngân sách năm 2026 dưới 5%. Việc kiểm soát ngân sách IT giúp giữ đúng kế hoạch phân bổ tài chính chung, tránh lãng phí.",
    contributions: {},
  },
  "it-kpi-2": {
    title: "IT-2: Cải tiến hệ thống CRM (Trọng số IT: 20%)",
    desc: "Nâng cấp tính năng CRM và cổng đặt hàng NPP.",
    impacts: ["cty-kpi-5", "cty-kpi-8"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> <ul><li><strong>Đóng góp trực tiếp:</strong> Đóng góp 50% chỉ số CRM Công ty (<strong>CTY-5</strong>).</li><li><strong>Tiến độ:</strong> Đóng góp 1 dự án golive thành công đúng hạn Q2 vào <strong>CTY-8</strong>.</li></ul>",
    contributions: {
      "cty-kpi-5": { rate: "50%" },
      "cty-kpi-8": { rate: "20%" },
    },
  },
  "it-kpi-3": {
    title: "IT-3: Quản lý & Vận hành Kho (App Kho) (Trọng số IT: 20%)",
    desc: "Giải pháp tem LotNo và nghiệm thu ứng dụng kho bãi.",
    impacts: ["cty-kpi-8"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> <ul><li><strong>Tiến độ:</strong> Đóng góp 1 dự án golive thành công đúng hạn Q2 vào <strong>CTY-8</strong>.</li></ul>",
    contributions: {
      "cty-kpi-8": { rate: "20%" },
    },
  },
  "it-kpi-4": {
    title: "IT-4: Dự báo Mua hàng (Forecast App) (Trọng số IT: 25%)",
    desc: "Ứng dụng Machine Learning lập kế hoạch nhu cầu tồn kho.",
    impacts: ["cty-kpi-8"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> Đóng góp 1 dự án công nghệ chuyển đổi số chiến lược (dự báo bằng ML) hoàn thành đúng hạn Q4 vào chỉ số dự án lớn của Công ty (<strong>CTY-8</strong>).",
    contributions: {
      "cty-kpi-8": { rate: "20%" },
    },
  },
  "it-kpi-5": {
    title: "IT-5: Đào tạo Machine Learning (Trọng số IT: 5%)",
    desc: "Huấn luyện kỹ năng phân tích sâu và tự chủ công nghệ thuật toán.",
    impacts: ["cty-kpi-8"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> Nâng cao trình độ nhân sự R&D của IT, hỗ trợ triển khai thành công ứng dụng dự báo mua hàng (<strong>CTY-8</strong>).",
    contributions: {
      "cty-kpi-8": { rate: "Hỗ trợ" },
    },
  },
  "it-kpi-6": {
    title: "IT-6: Tự động hóa & Đào tạo N8N (Trọng số IT: 25%)",
    desc: "Triển khai 3 lớp hướng dẫn sử dụng N8N cho các phòng ban và 6 luồng automation tự động.",
    impacts: ["cty-kpi-6"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> Đóng góp 50% vào mục tiêu tự động hóa 30% quy trình nội bộ của toàn doanh nghiệp (<strong>CTY-6</strong>).",
    contributions: {
      "cty-kpi-6": { rate: "50%" },
    },
  },
};

// High-fidelity WBS Tasks mock list to guarantee successful, beautifully-aligned visual rendering
const MOCK_TASKS = {
  IT: {
    Q1: [
      {
        id: "mock-1",
        kpiId: "it-kpi-4",
        code: "1.1",
        title: "Thu thập dữ liệu lịch sử",
        deliverable: "Dữ liệu lịch sử 3 năm",
        owner: "IT & Vendor",
        progress: 100,
      },
      {
        id: "mock-2",
        kpiId: "it-kpi-4",
        code: "1.2",
        title: "Thiết kế và xây dựng kho dữ liệu",
        deliverable: "Database warehouse hoàn thành",
        owner: "IT & Vendor",
        progress: 100,
      },
      {
        id: "mock-3",
        kpiId: "it-kpi-3",
        code: "2.1",
        title: "Giải pháp dán tem LotNo + Mã hàng",
        deliverable: "Quy trình dán tem nhãn",
        owner: "IT & Vendor",
        progress: 100,
      },
      {
        id: "mock-4",
        kpiId: "it-kpi-3",
        code: "2.2",
        title: "Xây dựng thủ tục lưu trữ theo dõi lô",
        deliverable: "API tracking hoàn thành",
        owner: "IT & Vendor",
        progress: 100,
      },
      // Adjusted CRM Q1 tasks based on user's direct layout image: GAP analysis and Distributor Portal design
      {
        id: "mock-5",
        kpiId: "it-kpi-2",
        code: "3.1",
        title:
          "Khảo sát hiện trạng hệ thống CRM và lập Gap Analysis bổ sung trường thông tin",
        deliverable: "Bản phân tích GAP CRM hoàn thành",
        owner: "IT & Vendor",
        progress: 100,
      },
      {
        id: "mock-51",
        kpiId: "it-kpi-2",
        code: "3.2",
        title:
          "Thiết kế và xây dựng cổng thông tin đặt hàng trên CRM dành cho khách hàng NPP qua trang web",
        deliverable: "Cổng đặt hàng NPP chạy thử nghiệm thành công",
        owner: "IT & Vendor",
        progress: 100,
      },
      {
        id: "mock-6",
        kpiId: "it-kpi-6",
        code: "4.1",
        title:
          "Khảo sát nhu cầu tự động hóa và lập danh mục đề xuất 6 luồng quy trình",
        deliverable: "Danh sách 6 luồng quy trình được phê duyệt",
        owner: "IT & Vendor",
        progress: 100,
      },
      {
        id: "mock-50",
        kpiId: "it-kpi-5",
        code: "5.0",
        title: "Nghiên cứu các lộ trình và phương án tự học Machine Learning",
        deliverable: "Tài liệu phương pháp tự học hoàn thành",
        owner: "IT & Vendor",
        progress: 100,
      },
    ],
    Q2: [
      {
        id: "mock-7",
        kpiId: "it-kpi-4",
        code: "1.3",
        title: "Phát triển mô hình và thuật toán dự báo",
        deliverable: "Thuật toán ML chạy thử nghiệm",
        owner: "IT & Vendor",
        progress: 100,
      },
      {
        id: "mock-8",
        kpiId: "it-kpi-4",
        code: "1.4",
        title: "Xây dựng thủ tục lưu trữ cho lập kế hoạch nhu cầu",
        deliverable: "Thủ tục lưu trữ hoàn thành",
        owner: "IT & Vendor",
        progress: 80,
      },
      {
        id: "mock-9",
        kpiId: "it-kpi-4",
        code: "1.5",
        title: "Tạo báo cáo để hiển thị kế hoạch dự báo",
        deliverable: "Dashboard hiển thị dự báo",
        owner: "IT & Vendor",
        progress: 40,
      },
      {
        id: "mock-10",
        kpiId: "it-kpi-4",
        code: "1.6",
        title: "Kiểm thử người dùng và đào tạo nhóm lập kế hoạch",
        deliverable: "Nhóm mua hàng sử dụng thành thạo",
        owner: "IT & Vendor",
        progress: 20,
      },
      {
        id: "mock-11",
        kpiId: "it-kpi-3",
        code: "2.3",
        title: "Đào tạo nhân viên kho sử dụng APP",
        deliverable: "100% nhân viên kho sử dụng thành thạo",
        owner: "IT & Vendor",
        progress: 80,
      },
      {
        id: "mock-12",
        kpiId: "it-kpi-3",
        code: "2.4",
        title: "Chạy và giám sát giai đoạn & nghiệm thu",
        deliverable: "Hệ thống App Kho golive hoàn thành",
        owner: "IT & Vendor",
        progress: 60,
      },
      {
        id: "mock-13",
        kpiId: "it-kpi-2",
        code: "3.3",
        title:
          "Triển khai ZNS gửi thông báo qua Zalo & cấu hình Email marketing, tự động gửi Email/SMS chăm sóc khách hàng",
        deliverable:
          "Luồng ZNS/Email/SMS chăm sóc khách hàng tự động hoạt động",
        owner: "IT & Vendor",
        progress: 80,
      },
      {
        id: "mock-14",
        kpiId: "it-kpi-2",
        code: "3.4",
        title:
          "Xây dựng hệ thống báo cáo đánh giá hiệu quả Chăm sóc Khách hàng",
        deliverable: "Báo cáo đánh giá hiệu quả CSKH hoạt động chính thức",
        owner: "IT & Vendor",
        progress: 40,
      },
      {
        id: "mock-15",
        kpiId: "it-kpi-5",
        code: "5.1",
        title:
          "Tìm phương án học, lộ trình tự học Machine Learning & đề xuất chi phí học tập",
        deliverable: "Bản đề xuất phương án và chi phí học tập hoàn thành",
        owner: "IT & Vendor",
        progress: 30,
      },
      {
        id: "mock-16",
        kpiId: "it-kpi-6",
        code: "4.2",
        title:
          "Khảo sát nhu cầu và chuẩn bị kế hoạch chuyển đổi triển khai Automation sang Q3",
        deliverable: "Kế hoạch chuyển đổi và khảo sát luồng nghiệp vụ",
        owner: "IT & Vendor",
        progress: 10,
      },
      {
        id: "mock-17",
        kpiId: "it-kpi-6",
        code: "4.3",
        title: "Nghiên cứu công cụ và chuẩn bị tài liệu hướng dẫn sử dụng N8N",
        deliverable: "Bộ tài liệu đào tạo cơ bản",
        owner: "IT & Vendor",
        progress: 10,
      },
    ],
    Q3: [
      {
        id: "mock-18",
        kpiId: "it-kpi-5",
        code: "5.2",
        title:
          "Tham gia khóa học Machine Learning ứng dụng & áp dụng vào dự án thực tế",
        deliverable: "Chứng chỉ hoàn thành khóa học và áp dụng mô hình dự báo",
        owner: "IT & Vendor",
        progress: 0,
      },
      {
        id: "mock-16-rescheduled",
        kpiId: "it-kpi-6",
        code: "4.4",
        title:
          "Thiết kế, cấu hình và triển khai 6 luồng automation tự động hóa do IT và team cùng phối hợp xác định",
        deliverable: "6 luồng automation vận hành chính thức",
        owner: "IT & Vendor",
        progress: 0,
      },
      {
        id: "mock-17-rescheduled",
        kpiId: "it-kpi-6",
        code: "4.5",
        title: "Soạn thảo và hoàn thiện tài liệu hướng dẫn sử dụng N8N",
        deliverable: "Bộ tài liệu hướng dẫn sử dụng N8N hoàn thành",
        owner: "IT & Vendor",
        progress: 0,
      },
      {
        id: "mock-19",
        kpiId: "it-kpi-6",
        code: "4.6",
        title:
          "Tổ chức 3 lớp hướng dẫn thực hành về N8N cho nhân sự các phòng ban",
        deliverable: "3 lớp hướng dẫn hoàn thành & khảo sát đánh giá",
        owner: "IT & Vendor",
        progress: 0,
      },
    ],
    Q4: [
      {
        id: "mock-20",
        kpiId: "it-kpi-4",
        code: "1.7",
        title: "Vận hành chính thức & tối ưu hóa Forecast App",
        deliverable: "Hệ thống vận hành trơn tru",
        owner: "IT & Vendor",
        progress: 0,
      },
      {
        id: "mock-21",
        kpiId: "it-kpi-3",
        code: "2.5",
        title: "Nghiệm thu tổng thể & tối ưu hiệu năng App Kho",
        deliverable: "Tỷ lệ quét tem lỗi < 0.1%",
        owner: "IT & Vendor",
        progress: 0,
      },
      {
        id: "mock-22",
        kpiId: "it-kpi-2",
        code: "3.5",
        title: "Đánh giá cổng đặt hàng CRM NPP",
        deliverable: "Bản báo cáo đánh giá sự hài lòng NPP",
        owner: "IT & Vendor",
        progress: 0,
      },
      {
        id: "mock-23",
        kpiId: "it-kpi-6",
        code: "4.5",
        title: "Đánh giá & nâng cấp các luồng Automation nội bộ",
        deliverable: "Các luồng tự động hóa chạy ổn định",
        owner: "IT & Vendor",
        progress: 0,
      },
      {
        id: "mock-24",
        kpiId: "it-kpi-5",
        code: "5.3",
        title: "Tổng kết ứng dụng Machine Learning",
        deliverable: "Bản báo cáo ứng dụng ML năm 2026",
        owner: "IT & Vendor",
        progress: 0,
      },
    ],
  },
};

interface BscDashboardProps {
  searchQuery?: string;
  expandedMode?: boolean;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportPdfTrigger?: number | { count: number; pageSize: string };
  exportPptxTrigger?: number;
  initialView?: "scorecard" | "map";
  selectedYear?: string;
  setSelectedYear?: (year: string) => void;
  selectedPeriod?: string;
  setSelectedPeriod?: (period: string) => void;
  selectedDept?: "IT" | "CTY";
  setSelectedDept?: (dept: "IT" | "CTY") => void;
  defaultKpiViewMode?: "card" | "table";
  kpiViewMode?: "card" | "table";
  onKpiViewModeChange?: (mode: "card" | "table") => void;
}


const KpiNoteCell = ({
  notes,
  formulaMath,
}: {
  notes?: string;
  formulaMath?: string;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isLong = Boolean(notes && (notes.length > 70 || notes.includes("\n")));

  if (!notes && !formulaMath) {
    return <span className="text-slate-400 font-medium">—</span>;
  }

  return (
    <div className="space-y-1 text-left">
      {formulaMath && (
        <div className="font-mono text-[10px] text-rose-600 dark:text-rose-400 font-semibold mb-1">
          {formulaMath}
        </div>
      )}
      {notes && (
        <div>
          <div
            className={`text-[10px] font-semibold leading-relaxed transition-all ${
              isExpanded
                ? "whitespace-pre-line text-slate-700 dark:text-slate-300"
                : "line-clamp-2 text-slate-500"
            }`}
            title={!isExpanded ? notes : undefined}
          >
            {notes}
          </div>
          {isLong && (
            <div className="flex items-center gap-1.5 mt-1.5 print-hidden">
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-[9.5px] font-bold text-primary hover:text-primary/80 transition-colors inline-flex items-center gap-0.5 cursor-pointer select-none bg-primary/5 hover:bg-primary/10 px-1.5 py-0.5 rounded border border-primary/20"
              >
                {isExpanded ? (
                  <>
                    <span>Thu gọn</span>
                    <ChevronDown className="w-2.5 h-2.5 rotate-180 transition-transform" />
                  </>
                ) : (
                  <>
                    <span>Xem thêm</span>
                    <ChevronDown className="w-2.5 h-2.5 transition-transform" />
                  </>
                )}
              </button>

              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title="Xem toàn văn ghi chú trong khung nổi"
                    className="text-[9.5px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors inline-flex items-center gap-0.5 cursor-pointer select-none bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700"
                  >
                    <FileText className="w-2.5 h-2.5 text-blue-500" />
                    <span>Chi tiết</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-80 p-3 text-xs shadow-xl bg-surface border border-border rounded-xl z-50 font-sans text-left"
                >
                  <div className="flex items-center gap-1.5 font-bold text-primary mb-1.5 border-b border-border/80 pb-1 text-[11px] uppercase tracking-wider font-heading">
                    <FileText className="w-3.5 h-3.5 text-amber-500" />
                    Ghi chú chi tiết KPI
                  </div>
                  <div className="whitespace-pre-line text-slate-700 dark:text-slate-300 leading-relaxed text-[11px] font-medium max-h-60 overflow-y-auto">
                    {notes}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const BscInteractiveDashboard = (props: BscDashboardProps) => {
  const {
    searchQuery = "",
    expandedMode = false,
    presentationMode = false,
    setPresentationMode = () => {},
    exportPdfTrigger = 0,
    exportPptxTrigger = 0,
    initialView,
    defaultKpiViewMode = "card",
    kpiViewMode: propKpiViewMode,
    onKpiViewModeChange,
  } = props;
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // State filters
  const [activeView, setActiveView] = useState<"scorecard" | "map">(
    initialView || "scorecard",
  );
  const [localKpiViewMode, setLocalKpiViewMode] = useState<"card" | "table">(
    defaultKpiViewMode,
  );

  const kpiViewMode =
    propKpiViewMode !== undefined ? propKpiViewMode : localKpiViewMode;

  const changeKpiViewMode = (mode: "card" | "table") => {
    if (onKpiViewModeChange) {
      onKpiViewModeChange(mode);
    } else {
      setLocalKpiViewMode(mode);
    }
  };

  const [isAddKpiOpen, setIsAddKpiOpen] = useState(false);
  const [isEditKpiOpen, setIsEditKpiOpen] = useState(false);
  const [selectedEditKpi, setSelectedEditKpi] = useState<any>(null);
  const [tempContributions, setTempContributions] = useState<any[]>([]);
  const [addDeptCode, setAddDeptCode] = useState<string>("");
  const [addKpiId, setAddKpiId] = useState<string>("");
  const [addShare, setAddShare] = useState<string>("");

  useEffect(() => {
    if (initialView) {
      setActiveView(initialView);
    }
  }, [initialView]);

  useEffect(() => {
    if (defaultKpiViewMode) {
      changeKpiViewMode(defaultKpiViewMode);
    }
  }, [defaultKpiViewMode]);

  const [localDept, setLocalDept] = useState<"IT" | "CTY">("IT");
  const selectedDept = props.selectedDept ?? localDept;
  const setSelectedDept = props.setSelectedDept ?? setLocalDept;

  const [filterCompanyKpi, setFilterCompanyKpi] = useState<
    "all" | "it_contributed"
  >("all");

  const [localYear, setLocalYear] = useState<string>("2026");
  const selectedYear = props.selectedYear ?? localYear;
  const setSelectedYear = props.setSelectedYear ?? setLocalYear;

  const [localPeriod, setLocalPeriod] = useState<string>("Q1_Q2");
  const selectedPeriod = props.selectedPeriod ?? localPeriod;
  const setSelectedPeriod = props.setSelectedPeriod ?? setLocalPeriod;

  // Presentation / Fullscreen mode state (for 60-inch TVs)
  // presentationMode passed from props

  // State local lists & settings
  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);
  const [localTasks, setLocalTasks] = useState<any[]>([]);
  const [wbsQuarterFilter, setWbsQuarterFilter] = useState<
    Record<string, number | "ALL">
  >({});

  // 1. QUERY: Fetch dynamic KPI definitions and mappings from app_config (Database driven)
  const { data: configData } = useQuery({
    queryKey: ["bsc-app-config"],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value")
        .in("key", [
          "bsc.kpis.definitions",
          "bsc.strategic.mappings",
          "bsc.kpi_progress.override",
          "bsc.company.map_nodes",
        ]);

      if (error || !data) return null;

      const definitionsStr = data.find(
        (item) => item.key === "bsc.kpis.definitions",
      )?.value;
      const mappingsStr = data.find(
        (item) => item.key === "bsc.strategic.mappings",
      )?.value;
      const progressOverrideStr = data.find(
        (item) => item.key === "bsc.kpi_progress.override",
      )?.value;
      const companyMapNodesStr = data.find(
        (item) => item.key === "bsc.company.map_nodes",
      )?.value;

      return {
        definitions: definitionsStr ? JSON.parse(definitionsStr) : null,
        mappings: mappingsStr ? JSON.parse(mappingsStr) : null,
        progressOverrides: progressOverrideStr
          ? typeof progressOverrideStr === "string"
            ? JSON.parse(progressOverrideStr)
            : progressOverrideStr
          : null,
        companyMapNodes: companyMapNodesStr
          ? typeof companyMapNodesStr === "string"
            ? JSON.parse(companyMapNodesStr)
            : companyMapNodesStr
          : null,
      };
    },
  });

  const rawCompanyMapNodes = configData?.companyMapNodes;
  const companyMapNodes: CompanyMapNode[] = Array.isArray(rawCompanyMapNodes)
    ? rawCompanyMapNodes.length > 0
      ? rawCompanyMapNodes
      : DEFAULT_COMPANY_MAP_NODES
    : rawCompanyMapNodes && typeof rawCompanyMapNodes === "object"
      ? (rawCompanyMapNodes[selectedDept] ??
          rawCompanyMapNodes["CTY"] ??
          DEFAULT_COMPANY_MAP_NODES)
      : DEFAULT_COMPANY_MAP_NODES;

  // Resolve KPIs and Mappings dynamically
  const rawActiveKpis =
    configData?.definitions?.[selectedDept] ||
    FALLBACK_KPI_DEFINITIONS[selectedDept];
  const activeKpis =
    selectedDept === "CTY"
      ? filterCompanyKpi === "it_contributed"
        ? rawActiveKpis.filter(
            (k: any) =>
              k.contributions &&
              k.contributions.some((c: any) => c.deptId === "IT"),
          )
        : rawActiveKpis
      : rawActiveKpis;
  const activeMappings = configData?.mappings || FALLBACK_STRATEGIC_MAPPINGS;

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

  // 2. QUERY: Fetch all reports for the selected year (Selected dept and CTY, or all if CTY is selected)
  const { data: reports } = useQuery({
    queryKey: ["bod-reports", selectedYear, selectedDept],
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

  // 3. QUERY: Fetch dynamic IT budget details from DB (5 nguồn chi phí)
  const { data: budgetData } = useQuery({
    queryKey: ["bsc-budget-summary", selectedYear, selectedPeriod],
    refetchOnWindowFocus: false,
    queryFn: () => fetchDynamicBudgetData(selectedYear, selectedPeriod),
  });

  useEffect(() => {
    if (!reports) return;

    // Map current period tasks
    let dbTasks: any[] = [];
    const qNum = parseInt(selectedPeriod.replace("Q", ""));

    const { start, end } = getQuarterRange(selectedPeriod);
    reports.forEach((r) => {
      if (
        r.department_id === selectedDept &&
        r.quarter >= start &&
        r.quarter <= end &&
        r.tasks
      ) {
        dbTasks.push(...r.tasks);
      }
    });

    const mappedTasks = dbTasks.map((t) => {
      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";
      let taskKpiId = t.kpiId || t.kpi_id || "";
      if (!taskKpiId) {
        if (selectedDept === "IT") {
          const desc = (t.description || t.deliverable || "").toLowerCase();
          const title = (t.title || "").toLowerCase();
          if (
            desc.includes("[kpi 6") ||
            title.includes("n8n") ||
            title.includes("automation") ||
            desc.includes("n8n") ||
            desc.includes("automation")
          ) {
            taskKpiId = "it-kpi-6";
          } else if (
            desc.includes("[kpi 5") ||
            title.includes("machine learning") ||
            title.includes("ml") ||
            desc.includes("machine learning") ||
            desc.includes("ml")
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
          } else if (code) {
            if (code.startsWith("1.")) taskKpiId = "it-kpi-1";
            else if (code.startsWith("2.")) taskKpiId = "it-kpi-2";
            else if (code.startsWith("3.")) taskKpiId = "it-kpi-3";
            else if (code.startsWith("4.")) taskKpiId = "it-kpi-4";
            else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
            else if (code.startsWith("6.")) taskKpiId = "it-kpi-6";
          }
        } else {
          if (code.startsWith("1.")) taskKpiId = "cty-kpi-1";
          else if (code.startsWith("2.")) taskKpiId = "cty-kpi-2";
          else if (code.startsWith("3.")) taskKpiId = "cty-kpi-3";
          else if (code.startsWith("4.")) taskKpiId = "cty-kpi-4";
          else if (code.startsWith("5.")) taskKpiId = "cty-kpi-5";
          else if (code.startsWith("6.")) taskKpiId = "cty-kpi-6";
          else if (code.startsWith("7.")) taskKpiId = "cty-kpi-7";
          else if (code.startsWith("8.")) taskKpiId = "cty-kpi-8";
          else if (code.startsWith("9.")) taskKpiId = "cty-kpi-9";
        }
      }
      return { ...t, kpiId: taskKpiId };
    });

    // If there are no tasks in database for this period, load fallback mock tasks
    if (mappedTasks.length === 0 && selectedDept === "IT") {
      const mockPeriodTasks = MOCK_TASKS.IT[selectedPeriod] || [];
      const mockMapped = mockPeriodTasks.map((t: any) => {
        const match = t.title.match(/^(\d+\.\d+)/);
        const code = match ? match[1] : "";
        let taskKpiId = t.kpiId || t.kpi_id || "";
        if (!taskKpiId) {
          const desc = (t.description || t.deliverable || "").toLowerCase();
          const title = (t.title || "").toLowerCase();
          if (
            desc.includes("[kpi 6") ||
            title.includes("n8n") ||
            title.includes("automation") ||
            desc.includes("n8n") ||
            desc.includes("automation")
          ) {
            taskKpiId = "it-kpi-6";
          } else if (
            desc.includes("[kpi 5") ||
            title.includes("machine learning") ||
            title.includes("ml") ||
            desc.includes("machine learning") ||
            desc.includes("ml")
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
          } else if (code) {
            if (code.startsWith("1.")) taskKpiId = "it-kpi-1";
            else if (code.startsWith("2.")) taskKpiId = "it-kpi-2";
            else if (code.startsWith("3.")) taskKpiId = "it-kpi-3";
            else if (code.startsWith("4.")) taskKpiId = "it-kpi-4";
            else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
            else if (code.startsWith("6.")) taskKpiId = "it-kpi-6";
          }
        }
        return {
          id: t.id,
          title: t.title,
          description: t.deliverable,
          progress: t.progress,
          kpiId: taskKpiId,
        };
      });
      setLocalTasks(mockMapped);
    } else {
      setLocalTasks(mappedTasks);
    }
  }, [reports, selectedDept, selectedPeriod, selectedYear]);
  const [manualScores, setManualScores] = useState<
    Record<string, { actual: number | null; comment: string }>
  >({
    "it-kpi-5": { actual: null, comment: "" },
  });

  // Reference key to avoid resetting state on background query fetches
  const lastProcessedKey = useRef<string>("");

  // Map visual state
  const [selectedMapNode, setSelectedMapNode] = useState<string | null>(null);
  const [mapPaths, setMapPaths] = useState<any[]>([]);
  const mapContainerRef = useRef<HTMLDivElement>(null);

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
        `[${selectedDept}].Ban do BSC & KPI_${getExportDateStr()}.pdf`,
        `${selectedDept === "CTY" ? "Cong ty" : selectedDept} - ${getPeriodDisplayName(selectedPeriod)} ${selectedYear}`,
        pageSize as any,
      );
    }
  }, [exportPdfTrigger]);

  // Listen to parent PPTX export trigger
  useEffect(() => {
    if (exportPptxTrigger > 0) {
      const runPptxExport = async () => {
        const bscScore = scorecardResult.bscTotalScore;
        const kpiTotal = scorecardResult.items.length;
        const kpiAchieved = scorecardResult.items.filter(
          (k: any) => k.status === "achieved",
        ).length;
        const kpiWarning = scorecardResult.items.filter(
          (k: any) => k.status === "warning",
        ).length;
        const kpiMissed = scorecardResult.items.filter(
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

        const tasksDone = scorecardResult.completedTasks;
        const tasksTotal = scorecardResult.totalTasks;
        const taskCompletionPercent = scorecardResult.avgTaskProgress;

        const exportData: ExportReportData = {
          title: `Báo cáo Quý — BSC & KPI ${selectedDept === "CTY" ? "Công ty" : "Phòng IT"}`,
          subtitle: `Bản đồ & Bảng điểm BSC mục tiêu ${selectedDept === "CTY" ? "toàn Công ty" : "phòng IT"}`,
          department: selectedDept === "CTY" ? "Công ty" : "Phòng IT",
          year: parseInt(selectedYear),
          period: getPeriodDisplayName(selectedPeriod),
          metrics: {
            totalWeight: 100,
            ragLabel: scorecardResult.ragLabel,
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
          kpis: scorecardResult.items.map((k: any) => ({
            code: k.code || k.id,
            title: k.objective || k.title,
            weight: k.weight || 0,
            target: k.target || "100%",
            progress: Math.round(k.pct) || 0,
            score: k.score || 0,
            status: k.status || "missed",
            notes: k.notes || "",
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
          `ban-do-bsc-kpi-${selectedDept.toLowerCase()}-${selectedYear}-${selectedPeriod}.pptx`,
        );
      };
      runPptxExport();
    }
  }, [exportPptxTrigger]);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const { profile } = useAuth();
  const [lightboxEvidences, setLightboxEvidences] = useState<any[]>([]);
  const [lightboxKpiName, setLightboxKpiName] = useState("");
  const [activeEvIdx, setActiveEvIdx] = useState(0);
  const [lightboxKpiId, setLightboxKpiId] = useState<string | null>(null);

  // Evidence editing states
  const [isEditingEvidence, setIsEditingEvidence] = useState(false);
  const [editCaption, setEditCaption] = useState("");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreview, setEditPreview] = useState<string | null>(null);

  const openLightbox = (
    kpiName: string,
    evidence: any[],
    evidenceIdx: number,
    kpiId?: string,
  ) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxKpiId(kpiId || null);
    setIsEditingEvidence(false);
    setEditFile(null);
    setEditPreview(null);
    setLightboxOpen(true);
  };

  const handleAddKpi = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const perspective = formData.get("perspective") as string;
    const objective = formData.get("objective") as string;
    const kpiName = formData.get("kpiName") as string;
    const targetText = formData.get("targetText") as string;
    const target = parseFloat((formData.get("target") as string) || "0");
    const weightVal =
      parseFloat((formData.get("weight") as string) || "0") / 100;
    const formula = (formData.get("formula") as string) || "";
    const unit = (formData.get("unit") as string) || "";
    const responsibility = (formData.get("responsibility") as string) || "";
    const notes = (formData.get("notes") as string) || "";

    const targetYear = (formData.get("targetYear") as string) || "";
    const targetQ1 = (formData.get("targetQ1") as string) || "";
    const targetQ2 = (formData.get("targetQ2") as string) || "";
    const targetQ3 = (formData.get("targetQ3") as string) || "";
    const targetQ4 = (formData.get("targetQ4") as string) || "";

    const newKpiId = `${selectedDept.toLowerCase()}-kpi-${Date.now()}`;
    const newKpi = {
      id: newKpiId,
      perspective,
      stt:
        (configData?.definitions?.[selectedDept]?.length ||
          FALLBACK_KPI_DEFINITIONS[selectedDept]?.length ||
          0) + 1,
      objective,
      name: kpiName,
      unit,
      weight: weightVal,
      direction: "higher_better",
      formula,
      responsibility,
      notes,
      target,
      targetText,
      targetYear: targetYear || targetText,
      targetQ1,
      targetQ2,
      targetQ3,
      targetQ4,
      evidence: [],
    };

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDeptKpis = [...(currentDefs[selectedDept] || []), newKpi];
      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis,
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });
      queryClient.invalidateQueries({
        queryKey: ["bsc-app-config-action-plan"],
      });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-editor"] });
      setIsAddKpiOpen(false);
      toast({
        title: "Thêm thành công",
        description: `Chỉ số KPI "${objective}" đã được tạo.`,
        variant: "default",
      });
    } catch (err: any) {
      console.error("Add KPI error:", err);
      toast({
        title: "Lỗi thêm mới",
        description: err.message || "Không thể lưu chỉ số KPI mới.",
        variant: "destructive",
      });
    }
  };

  const handleEditKpi = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEditKpi) return;

    const formData = new FormData(e.currentTarget);

    const perspective = formData.get("perspective") as string;
    const objective = formData.get("objective") as string;
    const kpiName = formData.get("kpiName") as string;
    const targetText = formData.get("targetText") as string;
    const target = parseFloat((formData.get("target") as string) || "0");
    const weightVal =
      parseFloat((formData.get("weight") as string) || "0") / 100;
    const formula = (formData.get("formula") as string) || "";
    const unit = (formData.get("unit") as string) || "";
    const responsibility = (formData.get("responsibility") as string) || "";
    const notes = (formData.get("notes") as string) || "";

    const targetYear = (formData.get("targetYear") as string) || "";
    const targetQ1 = (formData.get("targetQ1") as string) || "";
    const targetQ2 = (formData.get("targetQ2") as string) || "";
    const targetQ3 = (formData.get("targetQ3") as string) || "";
    const targetQ4 = (formData.get("targetQ4") as string) || "";

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const deptKpis = currentDefs[selectedDept] || [];

      const updatedDeptKpis = deptKpis.map((k: any) => {
        if (k.id === selectedEditKpi.id) {
          return {
            ...k,
            perspective,
            objective,
            name: kpiName,
            unit,
            weight: weightVal,
            formula,
            responsibility,
            notes,
            target,
            targetText,
            targetYear: targetYear || targetText,
            targetQ1,
            targetQ2,
            targetQ3,
            targetQ4,
            contributions: tempContributions,
          };
        }
        return k;
      });

      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis,
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });
      queryClient.invalidateQueries({
        queryKey: ["bsc-app-config-action-plan"],
      });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-editor"] });
      setIsEditKpiOpen(false);
      setSelectedEditKpi(null);
      toast({
        title: "Cập nhật thành công",
        description: `Chỉ số KPI "${objective}" đã được cập nhật.`,
        variant: "default",
      });
    } catch (err: any) {
      console.error("Edit KPI error:", err);
      toast({
        title: "Lỗi cập nhật",
        description: err.message || "Không thể lưu thay đổi chỉ số KPI.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteKpi = async (kpiId: string) => {
    if (
      !confirm(
        "Bạn có chắc chắn muốn xóa chỉ số KPI này? Hành động này không thể hoàn tác.",
      )
    )
      return;

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDeptKpis = (currentDefs[selectedDept] || []).filter(
        (k: any) => k.id !== kpiId,
      );
      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis,
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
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
        description: "Chỉ số KPI đã được loại bỏ.",
        variant: "default",
      });
    } catch (err: any) {
      console.error("Delete KPI error:", err);
      toast({
        title: "Lỗi xóa KPI",
        description: err.message || "Không thể xóa chỉ số KPI này.",
        variant: "destructive",
      });
    }
  };

  const handleEditSave = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;

    try {
      let finalSrc = lightboxEvidences[activeEvIdx].src;

      if (editFile) {
        const fileExt = editFile.name.split(".").pop();
        const fileName = `${lightboxKpiId}-${Date.now()}.${fileExt}`;
        const filePath = `evidence/${fileName}`;

        const { data, error } = await supabase.storage
          .from("company-documents")
          .upload(filePath, editFile, { cacheControl: "3600", upsert: true });

        if (data && !error) {
          const { data: publicUrlData } = supabase.storage
            .from("company-documents")
            .getPublicUrl(filePath);
          finalSrc = publicUrlData.publicUrl;
        } else {
          console.warn(
            "Storage upload failed, falling back to Base64:",
            error?.message,
          );
          finalSrc = await convertToBase64(editFile);
        }
      }

      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDefinitions = { ...currentDefs };

      updatedDefinitions[selectedDept] = updatedDefinitions[selectedDept].map(
        (k: any) => {
          if (k.id === lightboxKpiId) {
            const updatedEv = (k.evidence || []).map((ev: any, idx: number) => {
              if (idx === activeEvIdx) {
                return {
                  ...ev,
                  src: finalSrc,
                  caption: editCaption.trim() || ev.caption,
                  date: new Date().toLocaleDateString("vi-VN"),
                  author: profile?.full_name || profile?.email || ev.author,
                };
              }
              return ev;
            });
            return { ...k, evidence: updatedEv };
          }
          return k;
        },
      );

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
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
        src: finalSrc,
        caption: editCaption.trim(),
        date: new Date().toLocaleDateString("vi-VN"),
        author:
          profile?.full_name ||
          profile?.email ||
          updatedEvList[activeEvIdx].author,
      };
      setLightboxEvidences(updatedEvList);
      setIsEditingEvidence(false);
      setEditFile(null);
      setEditPreview(null);

      toast({
        title: "Cập nhật thành công",
        description: "Thông tin minh chứng đã được chỉnh sửa.",
        variant: "default",
      });
    } catch (err: any) {
      console.error("Save edit evidence error:", err);
      toast({
        title: "Lỗi chỉnh sửa",
        description: err.message || "Không thể lưu chỉnh sửa minh chứng.",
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

      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDefinitions = { ...currentDefs };

      if (!updatedDefinitions[selectedDept]) {
        updatedDefinitions[selectedDept] = [
          ...FALLBACK_KPI_DEFINITIONS[selectedDept],
        ];
      }

      updatedDefinitions[selectedDept] = updatedDefinitions[selectedDept].map(
        (k: any) => {
          if (k.id === kpiId) {
            return {
              ...k,
              evidence: [...(k.evidence || []), newEv],
            };
          }
          return k;
        },
      );

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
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

  const handleEvidenceDelete = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;

    const confirmDelete = window.confirm(
      "Bạn có chắc chắn muốn xóa ảnh minh chứng này?",
    );
    if (!confirmDelete) return;

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDefinitions = { ...currentDefs };

      updatedDefinitions[selectedDept] = updatedDefinitions[selectedDept].map(
        (k: any) => {
          if (k.id === lightboxKpiId) {
            const updatedEv = (k.evidence || []).filter(
              (_: any, idx: number) => idx !== activeEvIdx,
            );
            return {
              ...k,
              evidence: updatedEv,
            };
          }
          return k;
        },
      );

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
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
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDefinitions = { ...currentDefs };

      updatedDefinitions[selectedDept] = updatedDefinitions[selectedDept].map(
        (k: any) => {
          if (k.id === lightboxKpiId) {
            const updatedEv = (k.evidence || []).map(
              (item: any, idx: number) => {
                if (idx === activeEvIdx) {
                  return {
                    ...item,
                    caption: newCaption.trim() || item.caption,
                    author: newAuthor.trim() || item.author,
                    date: new Date().toLocaleDateString("vi-VN"),
                  };
                }
                return item;
              },
            );
            return { ...k, evidence: updatedEv };
          }
          return k;
        },
      );

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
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

  // Query declarations moved to top of component body

  const getStrategicKpiProgress = (
    kpiId: string,
    dept: "IT" | "CTY",
  ): number => {
    // Check if there is an override in configData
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

    // Dynamic resolution of Company KPIs from contributing department KPIs
    if (dept === "CTY") {
      const ctyDefs =
        configData?.definitions?.CTY || FALLBACK_KPI_DEFINITIONS.CTY || [];
      const kpiDef = ctyDefs.find((k: any) => k.id === kpiId);
      if (kpiDef && kpiDef.contributions && kpiDef.contributions.length > 0) {
        let total = 0;
        kpiDef.contributions.forEach((contrib: any) => {
          total +=
            getStrategicKpiProgress(contrib.kpiId, contrib.deptId) *
            contrib.share;
        });
        return total;
      }

      if (kpiId === "cty-kpi-5") {
        return getStrategicKpiProgress("it-kpi-2", "IT") * 0.5;
      } else if (kpiId === "cty-kpi-6") {
        return getStrategicKpiProgress("it-kpi-6", "IT") * 0.5;
      } else if (kpiId === "cty-kpi-8") {
        return (
          ((getStrategicKpiProgress("it-kpi-2", "IT") +
            getStrategicKpiProgress("it-kpi-3", "IT") +
            getStrategicKpiProgress("it-kpi-4", "IT")) /
            3) *
          0.6
        );
      }
    }

    // Gather tasks: use localTasks if we are querying the active department (for reactivity), else read from reports
    let tasksToUse: any[] = [];
    if (dept === selectedDept) {
      tasksToUse = localTasks.filter((t) => t.kpiId === kpiId);
      if (tasksToUse.length > 0) {
        const allPlanned = tasksToUse.every((t) => (t.progress || 0) === 0);
        if (allPlanned) return 0;
        const sum = tasksToUse.reduce((acc, t) => acc + (t.progress || 0), 0);
        return sum / tasksToUse.length;
      }
    } else {
      // Read from reports
      let dbTasks: any[] = [];
      const { start, end } = getQuarterRange(selectedPeriod);
      if (reports && reports.length > 0) {
        reports.forEach((r) => {
          if (
            r.department_id === dept &&
            r.quarter >= start &&
            r.quarter <= end &&
            r.tasks
          ) {
            dbTasks.push(...r.tasks);
          }
        });
      }

      const mappedTasks = dbTasks.map((t) => {
        const match = t.title.match(/^(\d+\.\d+)/);
        const code = match ? match[1] : "";
        let taskKpiId = t.kpiId || t.kpi_id || "";
        if (!taskKpiId) {
          if (dept === "IT") {
            const desc = (t.description || t.deliverable || "").toLowerCase();
            const title = (t.title || "").toLowerCase();
            if (
              desc.includes("[kpi 6") ||
              title.includes("n8n") ||
              title.includes("automation") ||
              desc.includes("n8n") ||
              desc.includes("automation")
            ) {
              taskKpiId = "it-kpi-6";
            } else if (
              desc.includes("[kpi 5") ||
              title.includes("machine learning") ||
              title.includes("ml") ||
              desc.includes("machine learning") ||
              desc.includes("ml")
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
            } else if (code) {
              if (code.startsWith("1.")) taskKpiId = "it-kpi-1";
              else if (code.startsWith("2.")) taskKpiId = "it-kpi-2";
              else if (code.startsWith("3.")) taskKpiId = "it-kpi-3";
              else if (code.startsWith("4.")) taskKpiId = "it-kpi-4";
              else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
              else if (code.startsWith("6.")) taskKpiId = "it-kpi-6";
            }
          } else {
            if (code.startsWith("1.")) taskKpiId = "cty-kpi-1";
            else if (code.startsWith("2.")) taskKpiId = "cty-kpi-2";
            else if (code.startsWith("3.")) taskKpiId = "cty-kpi-3";
            else if (code.startsWith("4.")) taskKpiId = "cty-kpi-4";
            else if (code.startsWith("5.")) taskKpiId = "cty-kpi-5";
            else if (code.startsWith("6.")) taskKpiId = "cty-kpi-6";
            else if (code.startsWith("7.")) taskKpiId = "cty-kpi-7";
            else if (code.startsWith("8.")) taskKpiId = "cty-kpi-8";
            else if (code.startsWith("9.")) taskKpiId = "cty-kpi-9";
          }
        }
        return { ...t, kpiId: taskKpiId };
      });

      const kpiTasks = mappedTasks.filter((t) => t.kpiId === kpiId);
      if (kpiTasks.length > 0) {
        const allPlanned = kpiTasks.every((t) => (t.progress || 0) === 0);
        if (allPlanned) return 0;
        const sum = kpiTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
        return sum / kpiTasks.length;
      }
    }

    // Dynamic fallback for IT-1 budget if no tasks exist
    if (kpiId === "it-kpi-1" && dept === "IT") {
      const plan = budgetData?.totalPlanned;
      const spt = budgetData?.actualSpent;

      if (plan === undefined || plan === 0) {
        const { end } = getQuarterRange(selectedPeriod);
        let calculatedPct = 50;
        if (end === 1) calculatedPct = 25;
        else if (end === 2) calculatedPct = 50;
        else if (end === 3) calculatedPct = 75;
        else if (end === 4) calculatedPct = 100;
        return calculatedPct;
      } else {
        const os = Math.max(0, spt - plan);
        const osRate = os / plan;
        if (osRate > 0.05) return 0;

        const { end } = getQuarterRange(selectedPeriod);
        let basePct = 50;
        if (end === 1) basePct = 25;
        else if (end === 2) basePct = 50;
        else if (end === 3) basePct = 75;
        else if (end === 4) basePct = 100;

        const savingsRate = (plan - spt) / plan;
        const calculatedPct = basePct + savingsRate * 100 * (basePct / 100);
        return Math.min(100, Math.max(0, Math.round(calculatedPct)));
      }
    }

    // Default Fallbacks
    const defaultPcts: Record<string, number> = {
      "it-kpi-1": 50,
      "it-kpi-2": 88,
      "it-kpi-3": 88,
      "it-kpi-4": 100,
      "it-kpi-5": 100,
      "it-kpi-6": 100,
      "cty-kpi-1": 92,
      "cty-kpi-2": 80,
      "cty-kpi-3": 100,
      "cty-kpi-4": 50,
      "cty-kpi-5": 75,
      "cty-kpi-6": 30,
      "cty-kpi-7": 60,
      "cty-kpi-8": 80,
      "cty-kpi-9": 90,
    };

    const { end } = getQuarterRange(selectedPeriod);
    if (end === 1 || end === 2) {
      return defaultPcts[kpiId] !== undefined ? defaultPcts[kpiId] : 100;
    }
    return 0;
  };

  const getKpiFormulaTooltip = (kpiId: string): string => {
    if (selectedDept === "CTY") {
      const formulas: Record<string, string> = {
        "cty-kpi-5":
          "Đồng bộ tự động = Tiến độ thực tế của IT-2 (Cải tiến CRM) × 50% (Tỷ lệ đóng góp IT).",
        "cty-kpi-6":
          "Đồng bộ tự động = Tiến độ thực tế của IT-6 (Ứng dụng Automation) × 50% (Tỷ lệ đóng góp IT).",
        "cty-kpi-8":
          "Đồng bộ tự động = Trung bình cộng tiến độ thực tế của IT-2, IT-3 và IT-4 × 60% (Tổng tỷ lệ đóng góp của 3 dự án IT).",
      };
      return formulas[kpiId] || "Tiến độ thực tế do Công ty ghi nhận.";
    } else {
      const formulas: Record<string, string> = {
        "it-kpi-1":
          "Công thức = Mốc tiến độ theo kỳ + (Tỷ lệ tiết kiệm ngân sách × Mốc tiến độ) - Tối đa 100% (Vượt quá 5% đạt 0%).",
        "it-kpi-2":
          "Công thức = Trung bình cộng tiến độ các nhiệm vụ thuộc WBS CRM WBS.",
        "it-kpi-3":
          "Công thức = Trung bình cộng tiến độ các nhiệm vụ thuộc WBS Vận hành Kho WBS.",
        "it-kpi-4":
          "Công thức = Trung bình cộng tiến độ các nhiệm vụ thuộc WBS Mua hàng WBS.",
        "it-kpi-5":
          "Công thức = Tiến độ ghi nhận thực tế từ lớp học và nghiên cứu Machine Learning.",
        "it-kpi-6":
          "Công thức = Trung bình cộng tiến độ các nhiệm vụ thuộc WBS Đào tạo & Luồng Automation.",
      };
      return (
        formulas[kpiId] || "Trung bình cộng tiến độ của các nhiệm vụ liên kết."
      );
    }
  };

  // Calculate scores & RAG status
  const calculateScorecard = () => {
    let bscTotal = 0;
    let sumPct = 0;
    let validCount = 0;
    let completedTasks = 0;
    let totalTasks = 0;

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

    const items = activeKpis.map((kpi: any) => {
      const kpiTasks = localTasks.filter((t) => t.kpiId === kpi.id);
      let pct: number | null = null;
      let explanation = "";

      if (selectedDept === "CTY") {
        // Resolve company KPIs dynamically from contributing department KPI progress
        const getDeptProgress = (id: string, dept: string) => {
          const overrideVal = getKpiOverride(id);
          if (overrideVal !== undefined) return overrideVal;

          return getStrategicKpiProgress(id, dept as any);
        };

        if (kpi.contributions && kpi.contributions.length > 0) {
          let total = 0;
          const parts: string[] = [];
          kpi.contributions.forEach((contrib: any) => {
            const val = getDeptProgress(contrib.kpiId, contrib.deptId);
            total += val * contrib.share;
            const codeNum = contrib.kpiId
              .replace("it-kpi-", "IT-")
              .replace("cty-kpi-", "CTY-")
              .toUpperCase();
            parts.push(
              `${codeNum}: ${val.toFixed(0)}% × ${(contrib.share * 100).toFixed(0)}%`,
            );
          });
          pct = total;
          explanation = `Từ ${parts.join(" + ")} = ${pct.toFixed(1)}%`;
        } else if (kpi.id === "cty-kpi-5") {
          const itVal = getDeptProgress("it-kpi-2", "IT");
          pct = itVal * 0.5;
          explanation = `Từ IT-2: ${itVal.toFixed(0)}% × 50% = ${(itVal * 0.5).toFixed(1)}%`;
        } else if (kpi.id === "cty-kpi-6") {
          const itVal = getDeptProgress("it-kpi-6", "IT");
          pct = itVal * 0.5;
          explanation = `Từ IT-6: ${itVal.toFixed(0)}% × 50% = ${(itVal * 0.5).toFixed(1)}%`;
        } else if (kpi.id === "cty-kpi-8") {
          const it2Val = getDeptProgress("it-kpi-2", "IT");
          const it3Val = getDeptProgress("it-kpi-3", "IT");
          const it4Val = getDeptProgress("it-kpi-4", "IT");
          const avgIt = (it2Val + it3Val + it4Val) / 3;
          pct = avgIt * 0.6;
          explanation = `Từ TB(IT-2,3,4): ${avgIt.toFixed(1)}% × 60% = ${(avgIt * 0.6).toFixed(1)}%`;
        } else {
          // Other company KPIs default to manual scores or fallbacks
          const scoreEntry = manualScores[kpi.id];
          if (scoreEntry && scoreEntry.actual !== null) {
            if (kpi.direction === "lower_better") {
              pct = (kpi.target / scoreEntry.actual) * 100;
            } else {
              pct = (scoreEntry.actual / kpi.target) * 100;
            }
            pct = Math.min(100, Math.max(0, pct));
          } else {
            // If no manual score, leave it empty (null)
            pct = null;
          }
        }
      } else if (kpiTasks.length > 0) {
        // If all tasks for this KPI have progress 0 (future plan), we treat it as plan (pct = 0)
        const allPlanned = kpiTasks.every((t) => t.progress === 0);
        if (allPlanned) {
          pct = 0;
        } else {
          const sum = kpiTasks.reduce((acc, t) => acc + t.progress, 0);
          pct = sum / kpiTasks.length;
        }
        totalTasks += kpiTasks.length;
        completedTasks += kpiTasks.filter((t) => t.progress === 100).length;
      } else if (kpi.id === "it-kpi-1" && selectedDept === "IT") {
        const overrideVal = getKpiOverride("it-kpi-1");
        if (overrideVal !== undefined) {
          pct = overrideVal;
        } else {
          const plan = budgetData?.totalPlanned;
          const spt = budgetData?.actualSpent;

          if (plan === undefined || plan === 0) {
            const { end } = getQuarterRange(selectedPeriod);
            let calculatedPct = 50;
            if (end === 1) calculatedPct = 25;
            else if (end === 2) calculatedPct = 50;
            else if (end === 3) calculatedPct = 75;
            else if (end === 4) calculatedPct = 100;
            pct = calculatedPct;
          } else {
            const os = Math.max(0, spt - plan);
            const osRate = os / plan;
            if (osRate > 0.05) {
              pct = 0;
            } else {
              const { end } = getQuarterRange(selectedPeriod);
              let basePct = 50;
              if (end === 1) basePct = 25;
              else if (end === 2) basePct = 50;
              else if (end === 3) basePct = 75;
              else if (end === 4) basePct = 100;

              const savingsRate = (plan - spt) / plan;
              const calculatedPct =
                basePct + savingsRate * 100 * (basePct / 100);
              pct = Math.min(100, Math.max(0, Math.round(calculatedPct)));
            }
          }
        }
      } else {
        const scoreEntry = manualScores[kpi.id];
        if (scoreEntry && scoreEntry.actual !== null) {
          if (kpi.direction === "lower_better") {
            pct = (kpi.target / scoreEntry.actual) * 100;
          } else {
            pct = (scoreEntry.actual / kpi.target) * 100;
          }
          pct = Math.min(100, Math.max(0, pct));
        }
      }

      // General manual override check for any KPI
      const generalOverride = getKpiOverride(kpi.id);
      if (generalOverride !== undefined) {
        pct = generalOverride;
      }

      let achievementRate = pct || 0;
      let status: "achieved" | "warning" | "missed" = "missed";

      const isBudgetControl = kpi.id === "it-kpi-1";
      if (isBudgetControl) {
        const { end } = getQuarterRange(selectedPeriod);
        let periodRatio = 1.0;
        if (end === 1) periodRatio = 0.25;
        else if (end === 2) periodRatio = 0.5;
        else if (end === 3) periodRatio = 0.75;
        else if (end === 4) periodRatio = 1.0;

        const planned = budgetData?.totalPlanned;
        const spent = budgetData?.actualSpent;

        const overrideVal = getKpiOverride(kpi.id);
        const progress =
          overrideVal !== undefined
            ? overrideVal
            : (() => {
                if (planned === undefined || planned === 0)
                  return periodRatio * 100;
                const os = Math.max(0, spent - planned);
                const osRate = os / planned;
                if (osRate > 0.05) return 0;

                const savingsRate = (planned - spent) / planned;
                const basePct = periodRatio * 100;
                return Math.min(
                  100,
                  Math.max(
                    0,
                    Math.round(basePct + savingsRate * 100 * periodRatio),
                  ),
                );
              })();

        const targetProgress = periodRatio * 100;
        achievementRate =
          targetProgress > 0 ? (progress / targetProgress) * 100 : 100;

        if (achievementRate >= 85) status = "achieved";
        else if (achievementRate >= 70) status = "warning";
        else status = "missed";
      } else {
        if (achievementRate >= 85) status = "achieved";
        else if (achievementRate >= 70) status = "warning";
      }

      let itWeight = kpi.weight;

      const score = pct !== null ? pct * itWeight : 0;
      if (pct !== null) {
        bscTotal += score;
        sumPct += achievementRate;
        validCount++;
      }

      return {
        ...kpi,
        pct,
        achievementRate,
        status,
        score,
        explanation,
      };
    });

    let ragLabel = "Chưa bắt đầu";
    let ragColorClass = "text-slate-555 bg-slate-50 border-slate-200";
    let ragDotClass = "bg-slate-400";

    let maxBscScore = 100.0;

    if (validCount > 0) {
      const scaledScore = maxBscScore > 0 ? (bscTotal / maxBscScore) * 100 : 0;

      if (scaledScore >= 75) {
        ragLabel = "Đạt yêu cầu";
        ragColorClass = "text-emerald-700 bg-emerald-50 border-emerald-200/50";
        ragDotClass = "bg-emerald-500 shadow-sm animate-pulse";
      } else if (scaledScore >= 50) {
        ragLabel = "Cảnh báo";
        ragColorClass = "text-amber-700 bg-amber-50 border-amber-200/50";
        ragDotClass = "bg-amber-500 shadow-sm";
      } else {
        ragLabel = "Không đạt";
        ragColorClass = "text-rose-700 bg-rose-50 border-rose-200/50";
        ragDotClass = "bg-rose-500 shadow-sm";
      }
    }

    return {
      items,
      bscTotalScore: bscTotal,
      maxBscScore,
      avgTaskProgress:
        totalTasks > 0
          ? Math.round(
              localTasks.reduce((acc, t) => acc + t.progress, 0) / totalTasks,
            )
          : 0,
      completedTasks,
      totalTasks,
      ragLabel,
      ragColorClass,
      ragDotClass,
    };
  };

  const scorecardResult = calculateScorecard();

  const getConnectionLabel = (ctyId: string, deptKpiId: string) => {
    // 1. Try to read from activeMappings[deptKpiId]?.contributions?.[ctyId]
    const deptMapping = activeMappings[deptKpiId];
    if (deptMapping?.contributions?.[ctyId]?.rate) {
      return deptMapping.contributions[ctyId].rate;
    }

    // 2. Try to read from activeMappings[ctyId]?.contributions?.[deptKpiId]
    const ctyMapping = activeMappings[ctyId];
    if (ctyMapping?.contributions?.[deptKpiId]?.rate) {
      return ctyMapping.contributions[deptKpiId].rate;
    }

    // 3. Fallback to hardcoded IT mappings if we match it-kpi
    if (deptKpiId === "it-kpi-2") {
      if (ctyId === "cty-kpi-5") return "50%";
      if (ctyId === "cty-kpi-8") return "20%";
    }
    if (deptKpiId === "it-kpi-3") {
      if (ctyId === "cty-kpi-8") return "20%";
    }
    if (deptKpiId === "it-kpi-4" && ctyId === "cty-kpi-8") return "20%";
    if (deptKpiId === "it-kpi-5" && ctyId === "cty-kpi-8") return "Hỗ trợ";
    if (deptKpiId === "it-kpi-6" && ctyId === "cty-kpi-6") return "50%";

    // 4. Default fallback if no metadata exists
    return "Liên kết";
  };

  const mapDept = selectedDept === "CTY" ? "IT" : selectedDept;
  const mapDeptKpis =
    configData?.definitions?.[mapDept] || FALLBACK_KPI_DEFINITIONS[mapDept];

  // Dynamic KPI Contributions dictionary built from activeMappings
  const KPI_CONTRIBUTIONS: Record<string, { label: string; details: string }> =
    {};

  if (mapDeptKpis) {
    mapDeptKpis.forEach((kpi: any) => {
      const kpiId = kpi.id;
      const mapping = activeMappings[kpiId];
      const impacts = mapping?.impacts || [];
      const labels: string[] = [];
      const details = mapping?.desc || kpi.name || "";

      impacts.forEach((ctyKpiId: string) => {
        const ctyNode = companyMapNodes.find((n) => n.id === ctyKpiId);
        if (ctyNode) {
          const rate = getConnectionLabel(ctyKpiId, kpiId);
          const ctyNameShort = ctyNode.name.split(":")[0];

          if (rate === "100%") {
            labels.push(`Đóng góp 100% ${ctyNameShort}`);
          } else if (rate === "20%") {
            labels.push(`Đóng góp 20% ${ctyNameShort}`);
          } else if (rate === "Gián tiếp") {
            labels.push(`Đóng góp gián tiếp vào ${ctyNameShort}`);
          } else if (rate === "Hỗ trợ") {
            labels.push(`Hỗ trợ ${ctyNameShort}`);
          } else {
            labels.push(`Đóng góp vào ${ctyNameShort}`);
          }
        }
      });

      KPI_CONTRIBUTIONS[kpiId] = {
        label: labels.length > 0 ? labels.join(" & ") : "Liên kết chiến lược",
        details: details,
      };
    });
  }

  const getKpiContributionProgress = (
    kpiId: string,
    currentProgress: number,
  ) => {
    const contributions: string[] = [];
    const mapping = activeMappings[kpiId];
    const impacts = mapping?.impacts || [];

    impacts.forEach((ctyKpiId: string) => {
      const ctyNode = companyMapNodes.find((n) => n.id === ctyKpiId);
      if (ctyNode) {
        const ctyNameShort = ctyNode.name.split(":")[0];
        const rate = getConnectionLabel(ctyKpiId, kpiId);

        if (rate === "100%") {
          contributions.push(
            `${Math.round(currentProgress)}% vào ${ctyNameShort}`,
          );
        } else if (rate === "20%") {
          const val = currentProgress * 0.2;
          contributions.push(`${val.toFixed(1)}% vào ${ctyNameShort}`);
        } else if (rate === "Gián tiếp") {
          contributions.push(
            `${Math.round(currentProgress)}% đóng góp gián tiếp`,
          );
        } else if (rate === "Hỗ trợ") {
          contributions.push(`${Math.round(currentProgress)}% hỗ trợ`);
        } else {
          contributions.push(`${Math.round(currentProgress)}% đóng góp`);
        }
      }
    });

    if (contributions.length === 0) return "";
    return `Đóng góp thực tế: ${contributions.join(" & ")}`;
  };

  const getCompanyKpiContributors = (ctyKpiId: string) => {
    const contributors: string[] = [];

    mapDeptKpis.forEach((kpi: any) => {
      const kpiId = kpi.id;
      const hasLinkDirect = activeMappings[ctyKpiId]?.impacts?.includes(kpiId);
      const hasLinkSymmetric =
        activeMappings[kpiId]?.impacts?.includes(ctyKpiId);

      if (hasLinkDirect || hasLinkSymmetric) {
        const kpiCode = kpiId
          .toUpperCase()
          .replace(`${mapDept.toLowerCase()}-kpi-`, `${mapDept}-`);
        contributors.push(`${kpiCode} (${kpi.objective})`);
      }
    });

    if (contributors.length === 0) return null;
    return `Nhận đóng góp: ${contributors.join(", ")}`;
  };

  const getCompanyKpiReceivedProgress = (ctyKpiId: string) => {
    const getProgress = (id: string) => getStrategicKpiProgress(id, mapDept);
    const contributions: string[] = [];

    mapDeptKpis.forEach((kpi: any) => {
      const kpiId = kpi.id;
      const hasLinkDirect = activeMappings[ctyKpiId]?.impacts?.includes(kpiId);
      const hasLinkSymmetric =
        activeMappings[kpiId]?.impacts?.includes(ctyKpiId);

      if (hasLinkDirect || hasLinkSymmetric) {
        const kpiCode = kpiId
          .toUpperCase()
          .replace(`${mapDept.toLowerCase()}-kpi-`, `${mapDept}-`);
        const pct = Math.round(getProgress(kpiId));
        const rate = getConnectionLabel(ctyKpiId, kpiId);

        if (rate === "100%") {
          contributions.push(`Từ ${kpiCode}: Hoàn thành ${pct}%`);
        } else if (rate === "20%") {
          const projectContribution = pct * 0.2;
          contributions.push(
            `Từ ${kpiCode}: Đóng góp ${projectContribution.toFixed(1)}%`,
          );
        } else if (rate === "Gián tiếp") {
          contributions.push(`Từ ${kpiCode}: ${pct}% đóng góp`);
        } else if (rate === "Hỗ trợ") {
          contributions.push(`Từ ${kpiCode}: ${pct}% hỗ trợ`);
        } else {
          contributions.push(`Từ ${kpiCode}: ${pct}% đạt`);
        }
      }
    });

    if (contributions.length === 0) return null;

    // Special logic for project-based KPI (like CTY-8)
    if (ctyKpiId === "cty-kpi-8") {
      let sum = 0;
      mapDeptKpis.forEach((kpi: any) => {
        const kpiId = kpi.id;
        const rate = getConnectionLabel(ctyKpiId, kpiId);
        if (rate === "20%") {
          sum += getProgress(kpiId) * 0.2;
        }
      });
      return `Tổng đóng góp từ ${mapDept}: ${sum.toFixed(1)}% / 60%`;
    }

    return contributions.join(" & ");
  };

  const handleTaskProgressChange = (taskId: string, progress: number) => {
    setLocalTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, progress } : t)),
    );
  };

  const syncMutation = useMutation({
    mutationFn: async () => {
      // Perform a full manual save of all local tasks
      for (const t of localTasks) {
        const dbStatus =
          t.progress === 100
            ? "COMPLETED"
            : t.progress > 0
              ? "IN_PROGRESS"
              : "TODO";
        if (t.id.startsWith("mock-")) {
          let q = 1;
          const mtRecord = MOCK_TASKS.IT;
          if (mtRecord?.Q1?.some((m: any) => m.id === t.id)) q = 1;
          else if (mtRecord?.Q2?.some((m: any) => m.id === t.id)) q = 2;
          else if (mtRecord?.Q3?.some((m: any) => m.id === t.id)) q = 3;
          else if (mtRecord?.Q4?.some((m: any) => m.id === t.id)) q = 4;
          else {
            if (selectedPeriod === "Q1") q = 1;
            else if (selectedPeriod === "Q2" || selectedPeriod === "H1" || selectedPeriod === "Q1_Q2") q = 2;
            else if (selectedPeriod === "Q3" || selectedPeriod === "Q1_Q3") q = 3;
            else if (
              selectedPeriod === "Q4" ||
              selectedPeriod === "H2" ||
              selectedPeriod === "Q3_Q4" ||
              selectedPeriod === "YEAR" ||
              selectedPeriod === "Q1_Q4"
            )
              q = 4;
          }

          const dept = t.kpiId?.startsWith("cty-") ? "CTY" : selectedDept;
          const cacheRep = reports?.find(
            (r) => r.quarter === q && r.department_id === dept,
          );
          let activeRepId = cacheRep?.id || "";

          if (!activeRepId) {
            const { data: dbRep } = await supabase
              .from("bod_quarterly_reports")
              .select("id")
              .eq("year", parseInt(selectedYear))
              .eq("quarter", q)
              .eq("department_id", dept)
              .maybeSingle();
            if (dbRep?.id) {
              activeRepId = dbRep.id;
            } else {
              const { data: newRep, error: repErr } = await supabase
                .from("bod_quarterly_reports")
                .insert({
                  department_id: dept,
                  year: parseInt(selectedYear),
                  quarter: q,
                  status: "DRAFT",
                  manager_id: profile?.id || null,
                })
                .select("id")
                .single();
              if (repErr) throw repErr;
              activeRepId = newRep.id;
            }
          }

          const { error: insErr } = await supabase
            .from("bod_quarterly_tasks")
            .insert({
              report_id: activeRepId,
              title: t.title,
              description: t.deliverable || t.description || "",
              progress: t.progress,
              status: dbStatus,
            });
          if (insErr) throw insErr;
        } else {
          const { error: updErr } = await supabase
            .from("bod_quarterly_tasks")
            .update({ progress: t.progress, status: dbStatus })
            .eq("id", t.id);
          if (updErr) throw updErr;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
      queryClient.invalidateQueries({
        queryKey: ["bod-quarterly-dashboard-reports"],
      });
      queryClient.invalidateQueries({ queryKey: ["manager-bod-reports"] });
      queryClient.invalidateQueries({ queryKey: ["bod-report-detail"] });
      toast({
        title: "Đã lưu tiến độ",
        description: "Tất cả tiến độ công việc đã được lưu và đồng bộ.",
        variant: "default",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Lỗi lưu tiến độ",
        description: err.message || "Không thể lưu tiến độ công việc.",
        variant: "destructive",
      });
    },
  });

  const updateBudgetMutation = useMutation({
    mutationFn: async ({
      planned,
      spent,
      progressOverride,
    }: {
      planned: number;
      spent: number;
      progressOverride: number | null;
    }) => {
      // 1. Update budget override
      const { data: configRecord } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.budget.override")
        .maybeSingle();

      let currentVal: any = {};
      if (configRecord && configRecord.value) {
        currentVal =
          typeof configRecord.value === "string"
            ? JSON.parse(configRecord.value)
            : configRecord.value;
      }

      if (!currentVal[selectedYear]) {
        currentVal[selectedYear] = {};
      }
      currentVal[selectedYear][selectedPeriod] = { planned, spent };

      const { error: budgetError } = await supabase.from("app_config").upsert(
        {
          key: "bsc.budget.override",
          value: JSON.stringify(currentVal),
        },
        { onConflict: "key" },
      );

      if (budgetError) throw budgetError;

      // 2. Update progress override
      const { data: progressRecord } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.kpi_progress.override")
        .maybeSingle();

      let currentProgressVal: any = {};
      if (progressRecord && progressRecord.value) {
        currentProgressVal =
          typeof progressRecord.value === "string"
            ? JSON.parse(progressRecord.value)
            : progressRecord.value;
      }

      if (!currentProgressVal[selectedYear]) {
        currentProgressVal[selectedYear] = {};
      }
      if (!currentProgressVal[selectedYear][selectedPeriod]) {
        currentProgressVal[selectedYear][selectedPeriod] = {};
      }

      if (progressOverride === null) {
        delete currentProgressVal[selectedYear][selectedPeriod]["it-kpi-1"];
      } else {
        currentProgressVal[selectedYear][selectedPeriod]["it-kpi-1"] =
          progressOverride;
      }

      const { error: progressError } = await supabase.from("app_config").upsert(
        {
          key: "bsc.kpi_progress.override",
          value: JSON.stringify(currentProgressVal),
        },
        { onConflict: "key" },
      );

      if (progressError) throw progressError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bsc-budget-summary"] });
      queryClient.invalidateQueries({
        queryKey: ["bod-dashboard-budget-summary"],
      });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-dashboard"] });
      queryClient.invalidateQueries({
        queryKey: ["bsc-app-config-action-plan"],
      });
      queryClient.invalidateQueries({ queryKey: ["bsc-app-config-editor"] });
      toast({
        title: "Lưu ngân sách & tiến độ thành công",
        description:
          "Thông tin ngân sách kế hoạch, thực chi và % Đạt điều chỉnh đã được cập nhật.",
        variant: "default",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Lỗi lưu dữ liệu",
        description: err.message || "Không thể cập nhật thông tin.",
        variant: "destructive",
      });
    },
  });

  const handleTaskProgressCommit = async (taskId: string, progress: number) => {
    // 1. Update local state immediately
    setLocalTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, progress } : t)),
    );

    // 2. Perform background autosave
    try {
      const taskObj = localTasks.find((t) => t.id === taskId);
      const isCty = taskObj?.kpiId?.startsWith("cty-");
      const section = isCty ? "CTY" : "IT";
      const dbStatus =
        progress === 100 ? "COMPLETED" : progress > 0 ? "IN_PROGRESS" : "TODO";
      let activeRepId = taskObj?.report_id || "";

      if (taskId.startsWith("mock-")) {
        // Resolve quarter for mock task
        let q = 1;
        const mtRecord = MOCK_TASKS[section as "IT" | "CTY"];
        if (mtRecord?.Q1?.some((m: any) => m.id === taskId)) q = 1;
        else if (mtRecord?.Q2?.some((m: any) => m.id === taskId)) q = 2;
        else if (mtRecord?.Q3?.some((m: any) => m.id === taskId)) q = 3;
        else if (mtRecord?.Q4?.some((m: any) => m.id === taskId)) q = 4;
        else {
          if (selectedPeriod === "Q1") q = 1;
          else if (selectedPeriod === "Q2" || selectedPeriod === "H1" || selectedPeriod === "Q1_Q2") q = 2;
          else if (selectedPeriod === "Q3" || selectedPeriod === "Q1_Q3") q = 3;
          else if (
            selectedPeriod === "Q4" ||
            selectedPeriod === "H2" ||
            selectedPeriod === "Q3_Q4" ||
            selectedPeriod === "YEAR" ||
            selectedPeriod === "Q1_Q4"
          )
            q = 4;
        }

        const dept = isCty ? "CTY" : selectedDept;
        const cacheRep = reports?.find(
          (r) => r.quarter === q && r.department_id === dept,
        );

        if (cacheRep?.id) {
          activeRepId = cacheRep.id;
        } else {
          const { data: dbRep } = await supabase
            .from("bod_quarterly_reports")
            .select("id")
            .eq("year", parseInt(selectedYear))
            .eq("quarter", q)
            .eq("department_id", dept)
            .maybeSingle();

          if (dbRep?.id) {
            activeRepId = dbRep.id;
          } else {
            const { data: newRep, error: repErr } = await supabase
              .from("bod_quarterly_reports")
              .insert({
                department_id: dept,
                year: parseInt(selectedYear),
                quarter: q,
                status: "DRAFT",
                manager_id: profile?.id || null,
              })
              .select("id")
              .single();
            if (repErr) throw repErr;
            activeRepId = newRep.id;
          }
        }

        const { data: newTask, error: insErr } = await supabase
          .from("bod_quarterly_tasks")
          .insert({
            report_id: activeRepId,
            title: taskObj?.title || "",
            description: taskObj?.deliverable || taskObj?.description || "",
            progress: progress,
            status: dbStatus,
          })
          .select("id")
          .single();
        if (insErr) throw insErr;

        if (newTask?.id) {
          setLocalTasks((prev) =>
            prev.map((t) =>
              t.id === taskId ? { ...t, id: newTask.id, progress } : t,
            ),
          );
        }
      } else {
        const { error } = await supabase
          .from("bod_quarterly_tasks")
          .update({ progress: progress, status: dbStatus })
          .eq("id", taskId);
        if (error) throw error;
      }

      // Update parent report completion status
      if (activeRepId) {
        const { data: currentTasks } = await supabase
          .from("bod_quarterly_tasks")
          .select("progress")
          .eq("report_id", activeRepId);

        if (currentTasks && currentTasks.length > 0) {
          const allCompleted = currentTasks.every(
            (task) => task.progress === 100,
          );
          await supabase
            .from("bod_quarterly_reports")
            .update({ status: allCompleted ? "COMPLETED" : "DRAFT" })
            .eq("id", activeRepId);
        }
      }

      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
      queryClient.invalidateQueries({
        queryKey: ["bod-quarterly-dashboard-reports"],
      });
      queryClient.invalidateQueries({ queryKey: ["manager-bod-reports"] });
      queryClient.invalidateQueries({ queryKey: ["bod-report-detail"] });

      toast({
        title: "Tự động lưu thành công",
        description: "Tiến độ công việc đã được cập nhật.",
        variant: "default",
        duration: 2000,
      });
    } catch (err: any) {
      toast({
        title: "Lỗi tự động lưu",
        description: err.message || "Không thể tự động lưu tiến độ.",
        variant: "destructive",
      });
    }
  };

  const drawMapLines = () => {
    if (!mapContainerRef.current || activeView !== "map") {
      setMapPaths([]);
      return;
    }

    const containerRect = mapContainerRef.current.getBoundingClientRect();
    const activePaths: any[] = [];

    // Find all unique connections dynamically
    const uniquePairs = new Set<string>();
    Object.keys(activeMappings).forEach((sourceId) => {
      const relation = activeMappings[sourceId];
      const targets = relation.impacts || [];
      targets.forEach((targetId: string) => {
        const isSourceCty =
          sourceId.startsWith("cty-") ||
          companyMapNodes.some((n) => n.id === sourceId);
        const isTargetCty =
          targetId.startsWith("cty-") ||
          companyMapNodes.some((n) => n.id === targetId);

        const isSourceDept = mapDeptKpis.some((k: any) => k.id === sourceId);
        const isTargetDept = mapDeptKpis.some((k: any) => k.id === targetId);

        let ctyId = "";
        let deptKpiId = "";

        if (isSourceCty && isTargetDept) {
          ctyId = sourceId;
          deptKpiId = targetId;
        } else if (isTargetCty && isSourceDept) {
          ctyId = targetId;
          deptKpiId = sourceId;
        } else if (isSourceCty && targetId.includes(mapDept.toLowerCase())) {
          ctyId = sourceId;
          deptKpiId = targetId;
        } else if (isTargetCty && sourceId.includes(mapDept.toLowerCase())) {
          ctyId = targetId;
          deptKpiId = sourceId;
        }

        if (ctyId && deptKpiId) {
          uniquePairs.add(`${ctyId}::${deptKpiId}`);
        }
      });
    });

    uniquePairs.forEach((pair) => {
      const [ctyId, deptKpiId] = pair.split("::");
      const ctyEl = document.getElementById(`card-${ctyId}`);
      const itEl = document.getElementById(`card-${deptKpiId}`);

      if (ctyEl && itEl) {
        const ctyRect = ctyEl.getBoundingClientRect();
        const itRect = itEl.getBoundingClientRect();

        const x1 = ctyRect.right - containerRect.left;
        const y1 = ctyRect.top + ctyRect.height / 2 - containerRect.top;
        const x2 = itRect.left - containerRect.left;
        const y2 = itRect.top + itRect.height / 2 - containerRect.top;
        const midX = (x1 + x2) / 2;

        let isHighlighted = false;
        let isDimmed = false;

        if (selectedMapNode) {
          if (selectedMapNode === ctyId || selectedMapNode === deptKpiId) {
            isHighlighted = true;
          } else {
            isDimmed = true;
          }
        }

        activePaths.push({
          d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
          x1,
          y1,
          x2,
          y2,
          ctyId,
          itId: deptKpiId,
          isHighlighted,
          isDimmed,
        });
      }
    });

    setMapPaths(activePaths);
  };

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          drawMapLines();
          ticking = false;
        });
        ticking = true;
      }
    };

    drawMapLines();
    const timer = setTimeout(() => {
      drawMapLines();
    }, 100);

    window.addEventListener("resize", drawMapLines);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", drawMapLines);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [selectedMapNode, activeView, activeMappings, activeKpis]);

  const perspectives = [
    "Tài chính",
    "Khách hàng",
    "Quy trình nội bộ",
    "Học hỏi & Phát triển",
  ];

  const renderExpandedDetails = (kpi: any) => {
    const hasTasks =
      selectedDept === "IT" && localTasks.some((t) => t.kpiId === kpi.id);
    const kpiTasks = localTasks.filter((t) => t.kpiId === kpi.id);
    return (
      <div className="space-y-4 text-left">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50/60 p-4 rounded-xl border border-slate-200/50 font-sans text-xs">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Công thức đo
            </span>
            <p className="mt-1 text-primary font-semibold leading-relaxed">
              {kpi.formula || "N/A"}
            </p>
          </div>
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              ĐVT
            </span>
            <p className="mt-1 text-primary font-semibold">
              {kpi.unit || "N/A"}
            </p>
          </div>
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Trách nhiệm
            </span>
            <p className="mt-1 text-primary font-semibold">
              {kpi.responsibility ||
                (kpi.id === "it-kpi-1"
                  ? "IT"
                  : kpi.id === "it-kpi-2"
                    ? "IT & MKT & KD"
                    : kpi.id === "it-kpi-3"
                      ? "IT & KHO"
                      : kpi.id === "it-kpi-4"
                        ? "IT & PP"
                        : kpi.id === "it-kpi-5"
                          ? "IT"
                          : kpi.id === "it-kpi-6"
                            ? "IT & HR"
                            : "N/A")}
            </p>
          </div>
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Ghi chú chi tiết
            </span>
            <p className="mt-1 text-muted-foreground whitespace-pre-line leading-relaxed font-semibold">
              {kpi.notes ||
                (kpi.id === "it-kpi-1"
                  ? "Tách 2 phần: Duy trì ổn định + Đầu tư mới.\nKế hoạch tháng 11 thực thi mua bổ sung ổ cứng cho máy chủ do dung lượng sắp đầy."
                  : kpi.id === "it-kpi-2"
                    ? "- Tách thay thế Kami: Thử nghiệm cổng đại lý tự đặt hàng & tra cứu tồn cho Khách hàng mới.\n- Đối soát công nợ CTT với MISA: Chưa có phương án khả thi, có thể phải xóa số liệu, mapping nguồn dữ liệu CRM - Kế toán; đề xuất bổ sung resource để kiểm thử theo từng test case cụ thể tránh sai lệch số liệu.\n- ZNS gửi thông báo đơn hàng và đồng bộ số bao/số thùng: Chưa thực hiện do chưa đánh giá được nhu cầu có nên làm hay không (cần đầu ra từ Sale, Kho hoặc Kế toán để gửi Zalo OA; team nào cần mục tiêu này thì chủ động phối hợp)."
                    : kpi.id === "it-kpi-3"
                      ? "- Tiếp tục triển khai Mobile App cho bán lẻ; Q4 nhờ Quản lý kho trực tiếp đánh giá tính hiệu quả và mức độ phù hợp vận hành khi dùng Mobile App cho kênh đại lý.\n- Mục LotNo & chuẩn hóa bao bì với NCC: Phối hợp bộ phận Phân phối (PP) và các bên liên quan làm rõ hiện trạng."
                      : kpi.id === "it-kpi-4"
                        ? "- Tạm dừng phát triển ứng dụng Forecast Mua hàng độc lập in-house (do công ty thay đổi định hướng tiếp cận).\n- Chuyển sang hướng tiếp cận mới: Hỗ trợ team Phân phối (PP) tham vấn các giải pháp hệ thống mua hàng từ nhà cung cấp bên ngoài, đánh giá năng lực tích hợp và tính khả thi để đưa vào vận hành."
                        : kpi.id === "it-kpi-5"
                          ? "- Tạm dừng học Machine Learning chuyên sâu do công ty đã tuyển dụng nhân sự chuyên trách mảng này; chủ yếu trang bị kiến thức cá nhân.\n- IT Hoàn thành khóa huấn luyện LDP; kèm cặp 1-1 cho bạn Tuấn ứng dụng AI chuyên sâu cách làm dự án với AI."
                          : kpi.id === "it-kpi-6"
                            ? "- Đào tạo: Hoàn thành 100% chuỗi 3 buổi đào tạo AI ứng dụng cho CBNV các phòng ban (thay thế N8N do khó khả thi với CBNV phi kỹ thuật).\n- Tự động hóa & Quy trình: Tối ưu và cải tiến các quy trình vận hành liên quan đến các bộ phận Kinh Doanh - Kho - Kế toán; hỗ trợ kênh đại lý nhập trực tiếp thay vì Kami.\n- Kết quả thực hiện: Ghi nhận hoàn thành 3 buổi đào tạo AI (50%) và 1/6 quy trình tự động hóa (quy trình nội bộ IT & lưu trữ dữ liệu - 8.33%) đạt 58.3%."
                            : "N/A")}
            </p>
          </div>
        </div>

        <div
          onPaste={(e) => handleEvidencePaste(kpi.id, e)}
          tabIndex={0}
          className="flex flex-col gap-2 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 font-sans focus-within:border-blue-500/50 focus:outline-none focus:bg-blue-50/20 transition-all cursor-pointer group/evidence"
          title="Nhấp vào vùng này rồi nhấn Ctrl+V để dán ảnh minh chứng"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5 font-heading">
              <FolderGit2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Thư mục minh chứng ({kpi.evidence?.length || 0})
              <span className="text-[11px] text-slate-500 font-medium normal-case border border-slate-200 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-md ml-2 group-focus-within/evidence:border-blue-400 group-focus-within/evidence:text-blue-600 select-none transition-colors shadow-2xs">
                Ctrl + V để dán
              </span>
            </span>

            <label className="text-xs font-bold text-blue-700 hover:text-blue-800 dark:text-blue-300 cursor-pointer flex items-center gap-1.5 border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 px-3 py-1 rounded-lg transition-all shadow-2xs shrink-0 font-heading">
              <Plus className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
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
            <div className="flex flex-wrap items-center gap-3 mt-2">
              {kpi.evidence.map((ev: any, idx: number) => (
                <div
                  key={idx}
                  className="relative group h-14 w-24 rounded-lg overflow-hidden border border-border bg-surface shrink-0 cursor-pointer shadow-sm hover:ring-2 hover:ring-blue-500/40 transition-all"
                  onClick={() =>
                    openLightbox(kpi.objective, kpi.evidence, idx, kpi.id)
                  }
                  title={`${ev.caption || "Minh chứng"} (Đăng bởi: ${ev.author || "IT"})`}
                >
                  <img
                    src={ev.src}
                    alt={ev.caption || "Minh chứng"}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs text-white font-bold">
                    Xem
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic font-medium mt-1">
              Chưa có hình ảnh minh chứng. Sao chép ảnh và bấm <span className="font-bold text-slate-700 dark:text-slate-300">Ctrl + V</span> vào vùng này, hoặc bấm <span className="font-bold text-blue-600 dark:text-blue-400">+ Thêm minh chứng</span> để đính kèm.
            </p>
          )}
        </div>

        {kpi.id === "it-kpi-1" && selectedDept === "IT" && (
          <div className="space-y-3.5 text-left bg-slate-50/50 p-4 rounded-xl border border-slate-100 font-sans mt-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                <DollarSign className="h-4 w-4 text-accent" />
                Cập nhật Ngân sách & Thực chi (IT Cost Control)
              </span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const planned =
                  parseFloat(formData.get("planned") as string) * 1000000;
                const spent =
                  parseFloat(formData.get("spent") as string) * 1000000;
                const progressOverrideRaw = formData.get(
                  "progressOverride",
                ) as string;
                const progressOverride = progressOverrideRaw
                  ? parseInt(progressOverrideRaw)
                  : null;
                updateBudgetMutation.mutate({
                  planned,
                  spent,
                  progressOverride,
                });
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-end"
            >
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1 font-heading">
                  Ngân sách KH (Triệu VND)
                </label>
                <Input
                  name="planned"
                  type="number"
                  step="0.1"
                  defaultValue={
                    budgetData
                      ? (budgetData.totalPlanned / 1000000).toFixed(1)
                      : "300.0"
                  }
                  className="h-8 text-xs font-semibold font-mono"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1 font-heading">
                  Thực chi (Triệu VND)
                </label>
                <Input
                  name="spent"
                  type="number"
                  step="0.1"
                  defaultValue={
                    budgetData
                      ? (budgetData.actualSpent / 1000000).toFixed(1)
                      : "210.4"
                  }
                  className="h-8 text-xs font-semibold font-mono"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1 font-heading">
                  % Đạt điều chỉnh (BOD)
                </label>
                <Input
                  name="progressOverride"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="Tự động"
                  defaultValue={
                    configData?.progressOverrides?.[selectedYear]?.[
                      selectedPeriod
                    ]?.["it-kpi-1"] ?? ""
                  }
                  className="h-8 text-xs font-semibold font-mono placeholder:text-slate-400 placeholder:italic"
                />
              </div>
              <Button
                type="submit"
                disabled={updateBudgetMutation.isPending}
                className="h-8 text-xs gradient-navy text-white-force font-heading font-semibold"
              >
                Lưu dữ liệu
              </Button>
            </form>
          </div>
        )}

        {hasTasks && (() => {
          const getTaskQuarter = (task: any): number | null => {
            if (task.quarter) {
              const q = parseInt(String(task.quarter).replace(/\D/g, ""));
              if (!isNaN(q) && q > 0) return q;
            }
            const parentReport = reports?.find((r) => r.id === task.report_id);
            if (parentReport?.quarter) return parentReport.quarter;
            return null;
          };

          const getQuarterBadgeStyle = (q: number | null) => {
            switch (q) {
              case 1:
                return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800";
              case 2:
                return "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800";
              case 3:
                return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800";
              case 4:
                return "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800";
              default:
                return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300";
            }
          };

          const sortedKpiTasks = [...kpiTasks].sort((a, b) => {
            const qa = getTaskQuarter(a) || 99;
            const qb = getTaskQuarter(b) || 99;
            if (qa !== qb) return qa - qb;
            const codeA = a.code || a.title?.match(/^(\d+\.\d+)/)?.[1] || "";
            const codeB = b.code || b.title?.match(/^(\d+\.\d+)/)?.[1] || "";
            if (codeA && codeB)
              return codeA.localeCompare(codeB, undefined, { numeric: true });
            return (a.title || "").localeCompare(b.title || "");
          });

          const availableQuarters = Array.from(
            new Set(
              sortedKpiTasks
                .map((t) => getTaskQuarter(t))
                .filter((q): q is number => q !== null),
            ),
          ).sort((a, b) => a - b);

          const activeFilter = wbsQuarterFilter[kpi.id] ?? "ALL";
          const displayedTasks = sortedKpiTasks.filter((t) => {
            if (activeFilter === "ALL") return true;
            return getTaskQuarter(t) === activeFilter;
          });

          return (
            <div className="space-y-3.5 text-left bg-slate-50/50 p-4 rounded-xl border border-slate-100 font-sans mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 font-heading">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                    <ClipboardCheck className="h-4 w-4 text-primary" />
                    Bảng phân rã công việc WBS ({displayedTasks.length}/
                    {kpiTasks.length} nhiệm vụ)
                  </span>
                </div>

                {/* Filter pills if multiple quarters exist */}
                {availableQuarters.length > 1 && (
                  <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200/80 shadow-2xs">
                    <button
                      type="button"
                      onClick={() =>
                        setWbsQuarterFilter((prev) => ({
                          ...prev,
                          [kpi.id]: "ALL",
                        }))
                      }
                      className={`text-[11px] font-bold px-2 py-0.5 rounded transition-all ${
                        activeFilter === "ALL"
                          ? "bg-primary text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      Tất cả ({kpiTasks.length})
                    </button>
                    {availableQuarters.map((q) => {
                      const count = sortedKpiTasks.filter(
                        (t) => getTaskQuarter(t) === q,
                      ).length;
                      const isActive = activeFilter === q;
                      return (
                        <button
                          key={q}
                          type="button"
                          onClick={() =>
                            setWbsQuarterFilter((prev) => ({
                              ...prev,
                              [kpi.id]: q,
                            }))
                          }
                          className={`text-[11px] font-bold px-2 py-0.5 rounded transition-all flex items-center gap-1 ${
                            isActive
                              ? "bg-primary text-white shadow-xs"
                              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                          }`}
                        >
                          Quý {q}
                          <span
                            className={`text-[10px] px-1 py-0.2 rounded-full ${
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <Badge
                  variant="outline"
                  className="text-xs bg-background font-bold border-border text-muted-foreground px-2 py-0.5"
                >
                  Kỳ {selectedPeriod}
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {displayedTasks.map((task: any) => {
                  const quarterNum = getTaskQuarter(task);
                  const code =
                    task.code || task.title?.match(/^(\d+\.\d+)/)?.[1] || "";
                  const displayTitle =
                    code && task.title?.startsWith(code)
                      ? task.title.replace(new RegExp(`^${code}\\s*`), "")
                      : task.title;

                  return (
                    <div
                      key={task.id}
                      className="bg-surface border border-border p-3.5 rounded-xl shadow-xs flex flex-col justify-between space-y-2.5 hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="text-left font-sans">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {quarterNum && (
                              <span
                                className={`font-extrabold text-[11px] px-2 py-0.5 rounded-md border font-heading shadow-2xs ${getQuarterBadgeStyle(
                                  quarterNum,
                                )}`}
                              >
                                Quý {quarterNum}
                              </span>
                            )}
                            {code && (
                              <span className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 font-extrabold text-[11px] px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 font-mono">
                                {code}
                              </span>
                            )}
                            <span className="text-sm font-bold text-primary">
                              {displayTitle}
                            </span>
                          </div>
                          {task.deliverable && (
                            <p className="text-xs text-muted-foreground mt-1.5 font-semibold">
                              Sản phẩm bàn giao: {task.deliverable}
                            </p>
                          )}
                          {task.description && !task.deliverable && (
                            <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                              {task.description}
                            </p>
                          )}
                          {task.owner && (
                            <p className="text-xs text-muted-foreground/80 mt-0.5">
                              Phụ trách: {task.owner}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 w-60">
                        <Slider
                          value={[task.progress]}
                          min={0}
                          max={100}
                          step={5}
                          onValueChange={(vals) =>
                            handleTaskProgressChange(task.id, vals[0])
                          }
                          onValueCommit={(vals) =>
                            handleTaskProgressCommit(task.id, vals[0])
                          }
                          className="flex-1"
                        />
                        <span className="text-xs font-mono font-bold text-primary w-8 text-right font-heading">
                          {task.progress}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>
    );
  };

  const renderTableView = () => {
    const items = scorecardResult.items;

    return (
      <div className="overflow-x-auto border border-border rounded-xl shadow-sm bg-surface">
        <table className="w-full border-collapse text-left font-sans text-xs min-w-[1400px]">
          <thead className="bg-[#0f1b3d] text-white select-none font-heading text-xs">
            <tr className="border-b border-slate-800">
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider text-center border-r border-slate-800 align-middle"
                style={{ width: "120px" }}
              >
                Ngữ cảnh
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider text-center border-r border-slate-800 align-middle"
                style={{ width: "40px" }}
              >
                STT
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider border-r border-slate-800 align-middle"
                style={{ width: "230px" }}
              >
                Mục tiêu (Objectives)
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider border-r border-slate-800 align-middle"
                style={{ width: "280px" }}
              >
                KPI (Key Performance Indicator)
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider border-r border-slate-800 align-middle"
                style={{ width: "240px" }}
              >
                Công thức đo
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider text-center border-r border-slate-800 align-middle"
                style={{ width: "60px" }}
              >
                ĐVT
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider text-center border-r border-slate-800 align-middle"
                style={{ width: "60px" }}
              >
                Tỷ trọng
              </th>
              <th
                colSpan={5}
                className="p-2 font-semibold uppercase tracking-wider text-center border-r border-b border-slate-800"
                style={{ width: "200px" }}
              >
                Chỉ tiêu
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider text-center border-r border-slate-800 align-middle"
                style={{ width: "100px" }}
              >
                Trách nhiệm
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider border-r border-slate-800 align-middle"
                style={{ width: "200px" }}
              >
                Ghi chú
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider border-r border-slate-800 align-middle"
                style={{ width: "220px" }}
              >
                Kết quả
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider text-center border-r border-slate-800 align-middle"
                style={{ width: "60px" }}
              >
                Điểm
              </th>
              <th
                rowSpan={2}
                className="p-3 font-semibold uppercase tracking-wider text-center print-hidden align-middle"
                style={{ width: "80px" }}
              >
                Thao tác
              </th>
            </tr>
            <tr className="border-b border-slate-800 text-[10px] text-slate-350 font-normal">
              <th className="p-1.5 text-center border-r border-slate-800 font-normal">
                Năm
              </th>
              <th className="p-1.5 text-center border-r border-slate-800 font-normal">
                Q1
              </th>
              <th className="p-1.5 text-center border-r border-slate-800 font-normal">
                Q2
              </th>
              <th className="p-1.5 text-center border-r border-slate-800 font-normal">
                Q3
              </th>
              <th className="p-1.5 text-center font-normal border-r border-slate-800">
                Q4
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {perspectives.map((pers) => {
              const kpisInPers = items.filter(
                (k: any) => k.perspective === pers,
              );
              if (kpisInPers.length === 0) return null;

              const getPersStyles = (p: string) => {
                switch (p) {
                  case "Tài chính":
                    return "bg-emerald-500/[0.04] text-emerald-800 dark:text-emerald-400 font-bold border-r border-border";
                  case "Khách hàng":
                    return "bg-sky-500/[0.04] text-sky-800 dark:text-sky-400 font-bold border-r border-border";
                  case "Quy trình nội bộ":
                    return "bg-violet-500/[0.04] text-violet-800 dark:text-violet-400 font-bold border-r border-border";
                  default: // Học hỏi & Phát triển
                    return "bg-amber-500/[0.04] text-amber-800 dark:text-amber-400 font-bold border-r border-border";
                }
              };
              const persClass = getPersStyles(pers);
              const totalRowsInPers =
                kpisInPers.length +
                kpisInPers.filter((k: any) => expandedKpi === k.id).length;

              return kpisInPers
                .map((kpi: any, idx: number) => {
                  const isExpanded = expandedKpi === kpi.id;
                  const results = getKpiQuarterlyResults(
                    kpi.id,
                    selectedPeriod,
                  );
                  const pctVal =
                    kpi.pct !== null && kpi.pct !== undefined
                      ? Math.round(kpi.pct)
                      : 0;
                  const ragColor =
                    kpi.status === "achieved"
                      ? "text-emerald-650 dark:text-emerald-400"
                      : kpi.status === "warning"
                        ? "text-amber-650 dark:text-amber-400"
                        : "text-rose-650 dark:text-rose-400";

                  return (
                    <tr
                      key={kpi.id}
                      className="hover:bg-slate-50/50 transition-colors"
                      style={{ display: "table-row" }}
                    >
                      {idx === 0 && (
                        <td
                          rowSpan={totalRowsInPers}
                          className={`p-3 text-center align-middle font-heading ${persClass}`}
                          style={{
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.05em",
                          }}
                        >
                          {pers}
                        </td>
                      )}
                      <td className="p-3 text-center border-r border-border text-slate-500 font-mono font-medium">
                        {kpi.stt || idx + 1}
                      </td>
                      <td
                        className="p-3 border-r border-border font-heading font-extrabold text-primary"
                        style={{ fontSize: "11.5px" }}
                      >
                        {kpi.objective}
                      </td>
                      <td className="p-3 border-r border-border text-slate-700 dark:text-slate-350 leading-relaxed font-semibold">
                        {kpi.name}
                      </td>
                      <td className="p-3 border-r border-border text-slate-500 leading-normal font-medium">
                        {kpi.formula || "—"}
                      </td>
                      <td className="p-3 text-center border-r border-border text-slate-600 dark:text-slate-400 font-semibold">
                        {kpi.unit || "—"}
                      </td>
                      <td className="p-3 text-center border-r border-border font-mono font-bold text-slate-700 dark:text-slate-300">
                        {(kpi.weight * 100).toFixed(0)}%
                      </td>

                      <td className="p-2 text-center border-r border-border font-mono text-slate-600 dark:text-slate-400 font-semibold">
                        {kpi.targetYear || kpi.targetText || "—"}
                      </td>
                      <td className="p-2 text-center border-r border-border font-mono text-slate-600 dark:text-slate-400 font-semibold">
                        {kpi.targetQ1 || "—"}
                      </td>
                      <td className="p-2 text-center border-r border-border font-mono text-slate-600 dark:text-slate-400 font-semibold">
                        {kpi.targetQ2 || "—"}
                      </td>
                      <td className="p-2 text-center border-r border-border font-mono text-slate-600 dark:text-slate-400 font-semibold">
                        {kpi.targetQ3 || "—"}
                      </td>
                      <td className="p-2 text-center border-r border-border font-mono text-slate-600 dark:text-slate-400 font-semibold">
                        {kpi.targetQ4 || "—"}
                      </td>

                      <td className="p-3 text-center border-r border-border font-medium text-slate-600 dark:text-slate-400">
                        {kpi.responsibility || "IT"}
                      </td>
                      <td className="p-3 border-r border-border text-slate-500 font-medium leading-relaxed max-w-[220px] break-words">
                        <KpiNoteCell notes={kpi.notes} formulaMath={kpi.formulaMath} />
                      </td>
                      <td className="p-3 border-r border-border leading-relaxed min-w-[220px]">
                        {kpi.pct === null ? (
                          <span className="text-slate-400 font-semibold font-sans">
                            —
                          </span>
                        ) : (
                          <>
                            <div className="flex items-center gap-1.5 font-heading">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  kpi.status === "achieved"
                                    ? "bg-emerald-500"
                                    : kpi.status === "warning"
                                      ? "bg-amber-500"
                                      : "bg-rose-500"
                                }`}
                              />
                              <span
                                className={`font-bold ${ragColor} text-[13px] font-mono`}
                              >
                                {pctVal}%
                              </span>
                              <span className="text-muted-foreground text-[10px]">
                                (
                                {kpi.status === "achieved"
                                  ? "Đạt"
                                  : kpi.status === "warning"
                                    ? "Cảnh báo"
                                    : "Không đạt"}
                                )
                              </span>
                            </div>
                            {kpi.explanation && (
                              <div className="mt-1 text-[10px] font-extrabold text-accent bg-accent-soft/30 dark:bg-accent-soft/10 px-1.5 py-0.5 rounded w-fit font-sans border border-accent/20">
                                {kpi.explanation}
                              </div>
                            )}
                            {results.length > 0 && (
                              <div className="mt-1 space-y-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                {results
                                  .filter((r) => !r.trim().startsWith("Quý "))
                                  .slice(0, 3)
                                  .map((res, rIdx) => (
                                    <div
                                      key={rIdx}
                                      className="flex items-start gap-1"
                                    >
                                      <span className="text-slate-400 shrink-0">
                                        •
                                      </span>
                                      <span>{res.trim()}</span>
                                    </div>
                                  ))}
                              </div>
                            )}
                          </>
                        )}
                      </td>
                      <td className="p-3 text-center border-r border-border font-mono font-bold text-amber-600 dark:text-amber-400 text-sm">
                        {kpi.pct === null ? (
                          <span className="text-slate-400 font-semibold font-sans">
                            —
                          </span>
                        ) : (
                          <div>
                            <span>{kpi.score.toFixed(2)}%</span>
                            <span className="block text-[9px] text-muted-foreground font-sans font-semibold mt-0.5 whitespace-nowrap">
                              ({kpi.pct.toFixed(0)}% ×{" "}
                              {(kpi.weight * 100).toFixed(0)}%)
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="p-3 text-center print-hidden">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedKpi(isExpanded ? null : kpi.id)
                            }
                            className="text-slate-400 hover:text-slate-600 p-1 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                          {selectedDept !== "BOD" && (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedEditKpi(kpi);
                                  setTempContributions(kpi.contributions || []);
                                  setIsEditKpiOpen(true);
                                }}
                                className="text-primary hover:text-primary-hover p-1 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                                title="Chỉnh sửa KPI"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteKpi(kpi.id)}
                                className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Xóa KPI"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
                .reduce((acc: any[], curr: any, kIdx: number, arr: any[]) => {
                  const kpiItem = kpisInPers[kIdx];
                  const isExpanded = expandedKpi === kpiItem.id;
                  acc.push(curr);
                  if (isExpanded) {
                    acc.push(
                      <tr
                        key={`${kpiItem.id}-details`}
                        className="bg-slate-50/50 print-block"
                        style={{ display: "table-row" }}
                      >
                        <td className="print-hidden border-r border-border" />
                        <td
                          colSpan={15}
                          className="p-5 text-left border-b border-border bg-slate-50/40"
                        >
                          {renderExpandedDetails(kpiItem)}
                        </td>
                      </tr>,
                    );
                  }
                  return acc;
                }, []);
            })}
          </tbody>
        </table>
      </div>
    );
  };

  // Standard Dashboard Layout (scaled for different devices)
  return (
    <div
      ref={dashboardRef}
      className={`space-y-6 transition-all duration-300 min-h-screen bg-background border border-border shadow-sm text-foreground ${
        expandedMode || presentationMode ? "p-2 sm:p-3 pt-1.5 rounded-xl" : "p-6 rounded-2xl"
      }`}
    >
      {/* Sticky Filter Bar (departmental and period filters) */}
      <div className="card-executive p-3.5 flex flex-wrap items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl shadow-sm print-hidden">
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

        <div className="flex flex-wrap items-center gap-3 text-xs font-heading">
          {selectedDept === "IT" && (
            <button
              type="button"
              disabled={syncMutation.isPending}
              onClick={() => syncMutation.mutate()}
              className="flex items-center gap-1.5 h-9 px-4 text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-lg shadow-sm cursor-pointer transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`}
              />
              {syncMutation.isPending ? "Đang lưu..." : "Lưu tiến độ"}
            </button>
          )}

          {activeView === "scorecard" && (
            <div className="flex items-center gap-1.5 text-left">
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                Cấp báo cáo:
              </span>
              <Select
                value={selectedDept}
                onValueChange={(val) => setSelectedDept(val as any)}
              >
                <SelectTrigger className="w-[125px] h-9 text-xs font-semibold bg-surface border border-input rounded-lg px-2.5 shadow-sm text-foreground focus:ring-1 focus:ring-accent">
                  <SelectValue placeholder="Cấp báo cáo" />
                </SelectTrigger>
                <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999] font-sans">
                  {departments && departments.length > 0 ? (
                    departments.map((dept: any) => (
                      <SelectItem
                        key={dept.code}
                        value={dept.code}
                        className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        {dept.code === "CTY" ? "Công ty" : `Phòng ${dept.code}`}
                      </SelectItem>
                    ))
                  ) : (
                    <>
                      <SelectItem
                        value="IT"
                        className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        Phòng IT
                      </SelectItem>
                      <SelectItem
                        value="CTY"
                        className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                      >
                        Công ty
                      </SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          {selectedDept === "CTY" && activeView === "scorecard" && (
            <div className="flex items-center gap-1.5 text-left animate-in fade-in duration-200">
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                Phạm vi:
              </span>
              <Select
                value={filterCompanyKpi}
                onValueChange={(val) => setFilterCompanyKpi(val as any)}
              >
                <SelectTrigger className="w-[185px] h-9 text-xs font-semibold bg-surface border border-input rounded-lg px-2.5 shadow-sm text-foreground focus:ring-1 focus:ring-accent">
                  <SelectValue placeholder="Phạm vi KPI" />
                </SelectTrigger>
                <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999] font-sans">
                  <SelectItem
                    value="all"
                    className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                  >
                    Tất cả KPI Công ty (9)
                  </SelectItem>
                  <SelectItem
                    value="it_contributed"
                    className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                  >
                    Chỉ KPI có IT đóng góp (3)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-left">
            <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
              Năm:
            </span>
            <Select
              value={selectedYear}
              onValueChange={(val) => setSelectedYear(val)}
            >
              <SelectTrigger className="w-[110px] h-9 text-xs font-semibold bg-surface border border-input rounded-lg px-2.5 shadow-sm text-foreground focus:ring-1 focus:ring-accent">
                <SelectValue placeholder="Năm" />
              </SelectTrigger>
              <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999] font-sans">
                <SelectItem
                  value="2025"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Năm 2025
                </SelectItem>
                <SelectItem
                  value="2026"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Năm 2026
                </SelectItem>
                <SelectItem
                  value="2027"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Năm 2027
                </SelectItem>
                <SelectItem
                  value="2028"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Năm 2028
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5 text-left">
            <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
              Kỳ:
            </span>
            <Select
              value={selectedPeriod}
              onValueChange={(val) => setSelectedPeriod(val)}
            >
              <SelectTrigger className="w-[180px] h-9 text-xs font-semibold bg-surface border border-input rounded-lg px-2.5 shadow-sm text-foreground focus:ring-1 focus:ring-accent">
                <SelectValue placeholder="Kỳ báo cáo" />
              </SelectTrigger>
              <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999] font-sans">
                <SelectItem
                  value="Q1"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 1 (Q1)
                </SelectItem>
                <SelectItem
                  value="Q2"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 2 (Q2)
                </SelectItem>
                <SelectItem
                  value="Q3"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 3 (Q3)
                </SelectItem>
                <SelectItem
                  value="Q4"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 4 (Q4)
                </SelectItem>
                <SelectItem
                  value="Q1_Q2"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 1 ➔ Quý 2 (H1)
                </SelectItem>
                <SelectItem
                  value="Q1_Q3"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 1 ➔ Quý 3 (9 tháng)
                </SelectItem>
                <SelectItem
                  value="Q1_Q4"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 1 ➔ Quý 4 (Cả năm)
                </SelectItem>
                <SelectItem
                  value="Q2_Q3"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 2 ➔ Quý 3
                </SelectItem>
                <SelectItem
                  value="Q3_Q4"
                  className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  Quý 3 ➔ Quý 4 (H2)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {activeView === "scorecard" ? (
        // ==========================================
        // VIEW 1: BẢNG ĐIỂM BSC
        // ==========================================
        <div className={`space-y-6 animate-in fade-in duration-300`}>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-heading">
            <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="text-left">
                  <p className="eyebrow flex items-center gap-1">
                    Điểm tổng BSC
                    <HelpTooltip
                      content={
                        selectedDept === "CTY"
                          ? "Tổng điểm BSC Công ty = Tổng (% Đạt của chỉ số Công ty * Trọng số cấp Công ty)."
                          : "Tong diem BSC = Tong (% Dat * Trong so) cua tat ca cac KPI. Phan anh muc do hoan thanh chien luoc trong so."
                      }
                    />
                  </p>
                  <h3 className="text-3xl font-bold text-primary mt-1.5 num">
                    {selectedDept === "CTY"
                      ? `${scorecardResult.bscTotalScore.toFixed(2)}% / 100.00%`
                      : `${scorecardResult.bscTotalScore.toFixed(1)}%`}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-2 font-medium font-sans">
                    {selectedDept === "CTY"
                      ? "Tính theo tổng tỷ trọng KPI Công ty (100%)"
                      : `Tính theo tổng tỷ trọng KPI (${selectedDept === "IT" ? "100" : "90"}%)`}
                  </p>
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
                  <p className="eyebrow flex items-center gap-1">
                    Trạng thái hoàn thành
                    <HelpTooltip content="Danh gia RAG theo Diem tong BSC: Dat yeu cau (>=75%), Canh bao (50%-74%), Chua dat (<50%)." />
                  </p>
                  <h3 className="text-xl font-bold mt-2 text-primary flex items-center gap-2 font-heading">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        scorecardResult.ragLabel === "Đạt yêu cầu"
                          ? "bg-emerald-500"
                          : scorecardResult.ragLabel === "Cảnh báo"
                            ? "bg-amber-500"
                            : "bg-rose-500"
                      }`}
                    />
                    {scorecardResult.ragLabel}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-2 font-medium">
                    {scorecardResult.ragLabel === "Đạt yêu cầu"
                      ? "Điểm tích lũy ≥ 75% (Đạt mục tiêu đề ra)"
                      : scorecardResult.ragLabel === "Cảnh báo"
                        ? "Điểm tích lũy 50% - 74% (Cần đẩy nhanh tiến độ)"
                        : "Điểm tích lũy < 50% (Chưa đạt kỳ vọng tối thiểu)"}
                  </p>
                </div>
                <div
                  className={`px-2.5 py-1 rounded-md text-xs font-bold border shadow-sm ${
                    scorecardResult.ragLabel === "Đạt yêu cầu"
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                      : scorecardResult.ragLabel === "Cảnh báo"
                        ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                        : "bg-rose-500/10 text-rose-600 border-rose-500/20"
                  }`}
                >
                  RAG
                </div>
              </div>
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
            </div>

            <div className="card-executive relative overflow-hidden p-5 bg-surface border border-border rounded-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="text-left">
                  <p className="eyebrow flex items-center gap-1">
                    Tiến độ công việc
                    <HelpTooltip content="Ty le so dau viec con WBS da hoan thanh (tien do dat 100%) tren tong so dau viec." />
                  </p>
                  <h3 className="text-3xl font-bold text-accent mt-1.5 num">
                    {scorecardResult.avgTaskProgress}%
                  </h3>
                  <p className="text-xs text-muted-foreground mt-2 font-medium font-sans">
                    {scorecardResult.completedTasks} /{" "}
                    {scorecardResult.totalTasks} nhiệm vụ hoàn thành
                  </p>
                </div>
                <div className="p-3 bg-accent-soft text-accent rounded-xl border border-border shadow-sm">
                  <ClipboardCheck className="h-5 w-5" />
                </div>
              </div>
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
            </div>
          </div>

          {/* Grouped Collapsible Scorecard Cards */}
          <div className="space-y-6 text-left">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-primary flex items-center gap-2 font-heading">
                  <Activity className="h-4.5 w-4.5 text-accent" />
                  QUẢN LÝ KPI
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 font-sans">
                  Danh sách chi tiết mục tiêu & chỉ số BSC · Nhóm theo ngữ cảnh
                  · thu gọn / mở rộng · thêm hoặc xóa KPI
                </p>
              </div>
              <div className="flex items-center gap-3.5 print-hidden">
                {/* View Mode Switcher */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/60 w-fit rounded-lg border border-slate-200/60 dark:border-slate-700/50 font-heading">
                  <button
                    type="button"
                    onClick={() => changeKpiViewMode("card")}
                    className={`text-[11.5px] font-bold px-3 py-1 rounded-md transition-all flex items-center gap-1.5 border-none focus:outline-none cursor-pointer h-7 ${
                      kpiViewMode === "card"
                        ? "bg-white dark:bg-slate-900 text-primary dark:text-slate-100 shadow-sm border border-slate-200/50 dark:border-slate-850"
                        : "text-muted-foreground hover:text-foreground bg-transparent"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    Dạng Thẻ
                  </button>
                  <button
                    type="button"
                    onClick={() => changeKpiViewMode("table")}
                    className={`text-[11.5px] font-bold px-3 py-1 rounded-md transition-all flex items-center gap-1.5 border-none focus:outline-none cursor-pointer h-7 ${
                      kpiViewMode === "table"
                        ? "bg-white dark:bg-slate-900 text-primary dark:text-slate-100 shadow-sm border border-slate-200/50 dark:border-slate-850"
                        : "text-muted-foreground hover:text-foreground bg-transparent"
                    }`}
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    Dạng Bảng
                  </button>
                </div>

                {selectedDept === "IT" && (
                  <Button
                    onClick={() => setIsAddKpiOpen(true)}
                    className="bg-primary hover:bg-primary/95 text-slate-100 font-heading text-xs px-3 h-8 shadow-sm rounded-lg flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm KPI
                  </Button>
                )}
              </div>
            </div>

            {kpiViewMode === "card"
              ? perspectives.map((pers) => {
                  const kpisInPers = scorecardResult.items.filter(
                    (k: any) => k.perspective === pers,
                  );
                  if (kpisInPers.length === 0) return null;
                  const totalWeight =
                    kpisInPers.reduce(
                      (acc: number, curr: any) => acc + (curr.weight || 0),
                      0,
                    ) * 100;

                  const getPersStyles = (p: string) => {
                    switch (p) {
                      case "Tài chính":
                        return {
                          border:
                            "border-l-4 border-l-emerald-500 border-y-border border-r-border",
                          bg: "bg-emerald-500/[0.04] dark:bg-emerald-500/[0.02]",
                          text: "text-emerald-650 dark:text-emerald-400",
                        };
                      case "Khách hàng":
                        return {
                          border:
                            "border-l-4 border-l-sky-500 border-y-border border-r-border",
                          bg: "bg-sky-500/[0.04] dark:bg-sky-500/[0.02]",
                          text: "text-sky-650 dark:text-sky-400",
                        };
                      case "Quy trình nội bộ":
                        return {
                          border:
                            "border-l-4 border-l-violet-500 border-y-border border-r-border",
                          bg: "bg-violet-500/[0.04] dark:bg-violet-500/[0.02]",
                          text: "text-violet-650 dark:text-violet-400",
                        };
                      default: // Học hỏi & Phát triển
                        return {
                          border:
                            "border-l-4 border-l-amber-500 border-y-border border-r-border",
                          bg: "bg-amber-500/[0.04] dark:bg-amber-500/[0.02]",
                          text: "text-amber-650 dark:text-amber-400",
                        };
                    }
                  };
                  const style = getPersStyles(pers);

                  return (
                    <div key={pers} className="space-y-3">
                      <div
                        className={`border rounded-xl px-5 py-3.5 flex items-center justify-between shadow-sm transition-all ${style.border} ${style.bg}`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-xs font-black tracking-wider uppercase font-heading ${style.text}`}
                          >
                            Ngữ cảnh: {pers.toUpperCase()}
                          </span>
                          <span className="text-xs text-muted-foreground font-bold font-sans">
                            · {kpisInPers.length} chỉ số · Tổng tỷ trọng:{" "}
                            {totalWeight.toFixed(0)}%
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {kpisInPers.map((kpi: any) => {
                          const isExpanded = expandedKpi === kpi.id;
                          return (
                            <div
                              key={kpi.id}
                              className="bg-surface border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden text-left font-sans"
                            >
                              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                                {/* Left section: Collapse toggle, Code and Title */}
                                <div className="flex items-start space-x-3 w-full xl:flex-1 xl:min-w-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedKpi(isExpanded ? null : kpi.id)
                                    }
                                    className="mt-1 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="h-4.5 w-4.5" />
                                    ) : (
                                      <ChevronRight className="h-4.5 w-4.5" />
                                    )}
                                  </button>

                                  <div className="flex-1 text-left min-w-0">
                                    <div className="flex items-center flex-wrap gap-2">
                                      {/* Code badge */}
                                      <span className="bg-slate-900 text-slate-100 font-extrabold text-xs px-2.5 py-1 rounded-full uppercase tracking-wider font-heading shrink-0 text-white-force">
                                        {kpi.code ||
                                          kpi.id
                                            .replace("it-kpi-", "IT-")
                                            .toUpperCase()}
                                      </span>

                                      {/* Title & Weight Badge flow inline */}
                                      <h4 className="font-extrabold text-base text-primary font-heading inline-block">
                                        <span>{kpi.objective}</span>
                                        <span className="bg-slate-100 text-slate-600 font-bold text-xs px-2.5 py-0.5 rounded-full shrink-0 font-sans font-semibold inline-block ml-2.5 align-middle">
                                          {selectedDept === "CTY"
                                            ? `Trọng số Cty: ${(kpi.weight * 100).toFixed(0)}%`
                                            : `Tỷ trọng ${(kpi.weight * 100).toFixed(0)}%`}
                                        </span>
                                        {selectedDept === "CTY" &&
                                          (() => {
                                            const contribs =
                                              kpi.contributions || [];
                                            if (contribs.length === 0) {
                                              return (
                                                <span className="bg-slate-100 text-slate-400 font-bold text-[10px] px-2.5 py-0.5 rounded-full shrink-0 font-sans inline-block ml-2 align-middle">
                                                  Chưa liên kết đóng góp (0%)
                                                </span>
                                              );
                                            }

                                            // Group contributions by department to show a neat summary badge per department
                                            const deptShares: Record<
                                              string,
                                              number
                                            > = {};
                                            contribs.forEach((c: any) => {
                                              deptShares[c.deptId] =
                                                (deptShares[c.deptId] || 0) +
                                                c.share;
                                            });

                                            return Object.entries(
                                              deptShares,
                                            ).map(
                                              ([deptId, totalShare], cIdx) => {
                                                const contribWeight =
                                                  kpi.weight * totalShare;
                                                return (
                                                  <span
                                                    key={cIdx}
                                                    className="bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold text-[10px] px-2.5 py-0.5 rounded-full shrink-0 font-sans inline-block ml-2 align-middle border border-amber-200/30"
                                                  >
                                                    {deptId} đóng góp:{" "}
                                                    {(totalShare * 100).toFixed(
                                                      0,
                                                    )}
                                                    % (gánh{" "}
                                                    {(
                                                      contribWeight * 100
                                                    ).toFixed(1)}
                                                    % trọng số Cty)
                                                  </span>
                                                );
                                              },
                                            );
                                          })()}
                                      </h4>
                                    </div>

                                    {/* Description */}
                                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed font-semibold font-sans">
                                      {kpi.name}
                                    </p>

                                    {/* Metadata Row for easy reference during presentation - aligned column grid */}
                                    <div
                                      className={`mt-2.5 flex items-start gap-x-5 gap-y-1.5 text-xs text-slate-400 font-sans font-medium ${
                                        expandedMode
                                          ? "flex-nowrap"
                                          : "flex-wrap xl:flex-nowrap"
                                      }`}
                                    >
                                      <div className="w-[115px] xl:w-[125px] shrink-0">
                                        <span className="text-slate-400">Đơn vị tính: </span>
                                        <strong className="text-slate-600 dark:text-slate-300">
                                          {kpi.unit}
                                        </strong>
                                      </div>
                                      <div
                                        className="w-[280px] xl:w-[320px] 2xl:w-[350px] shrink-0 leading-relaxed"
                                        title={kpi.formula}
                                      >
                                        <span className="text-slate-400">Công thức: </span>
                                        <strong className="text-slate-600 dark:text-slate-300">
                                          {kpi.formula}
                                        </strong>
                                      </div>
                                      <div className="w-[110px] xl:w-[130px] shrink-0">
                                        <span className="text-slate-400">Trách nhiệm: </span>
                                        <strong className="text-slate-600 dark:text-slate-300">
                                          {kpi.responsibility || "IT"}
                                        </strong>
                                      </div>
                                      {kpi.notes ? (
                                        <div
                                          className="flex-1 min-w-[280px] text-slate-600 dark:text-slate-300 font-sans font-medium text-xs leading-relaxed"
                                        >
                                          <span className="text-slate-400 font-semibold block mb-0.5">
                                            Ghi chú:
                                          </span>
                                          <FormattedBulletList
                                            text={kpi.notes}
                                            bulletClassName="text-slate-400"
                                          />
                                        </div>
                                      ) : (
                                        <div className="flex-1 min-w-[100px]" />
                                      )}
                                    </div>

                                    {kpi.id === "it-kpi-1" && (
                                      <div className="mt-2 text-xs font-bold text-accent bg-accent-soft/70 px-2.5 py-1.5 rounded-lg border border-accent/15 w-fit font-sans flex items-center gap-1.5 shadow-sm">
                                        <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse shrink-0" />
                                        {(() => {
                                          const planned =
                                            budgetData?.totalPlanned || 1;
                                          const spent =
                                            budgetData?.actualSpent || 0;
                                          const saving =
                                            planned > spent
                                              ? ((planned - spent) / planned) *
                                                100
                                              : 0;
                                          const calculated = 60 + saving / 2;
                                          const currentPct = kpi.pct || 0;
                                          return `(*) Giải trình nhanh BOD: 60% (Mốc H1) + (${saving.toFixed(1)}% Tiết kiệm / 2) \u2248 ${Math.round(calculated)}% (Hiện tại đã chọn: ${Math.round(currentPct)}%)`;
                                        })()}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Right section: Columns of data */}
                                <div className="flex flex-wrap items-center gap-6 xl:gap-8 text-xs shrink-0 font-heading">
                                  {/* Chỉ tiêu */}
                                  <div className="text-center min-w-20">
                                    <span className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">
                                      Chỉ tiêu
                                    </span>
                                    <span className="font-extrabold text-slate-700 mt-1 block">
                                      {kpi.targetText}
                                    </span>
                                  </div>

                                  {/* % Đạt */}
                                  <div className="text-center min-w-16">
                                    <span className="text-xs text-muted-foreground flex items-center justify-center gap-0.5 font-bold uppercase tracking-wider">
                                      % Đạt
                                      <HelpTooltip
                                        content={getKpiFormulaTooltip(kpi.id)}
                                        className="h-2.5 w-2.5"
                                      />
                                    </span>
                                    <span
                                      className="font-black mt-1 block text-2xl"
                                      style={{
                                        color:
                                          kpi.pct === null
                                            ? "#94a3b8"
                                            : kpi.status === "achieved"
                                              ? "#10b981"
                                              : kpi.status === "warning"
                                                ? "#f59e0b"
                                                : "#f43f5e",
                                      }}
                                    >
                                      {kpi.pct !== null && kpi.pct !== undefined
                                        ? `${Math.round(kpi.pct)}%`
                                        : "—"}
                                    </span>
                                  </div>

                                  {/* Điểm quy đổi */}
                                  <div className="text-center min-w-16">
                                    <span className="text-xs text-muted-foreground flex items-center justify-center gap-0.5 font-bold uppercase tracking-wider">
                                      Điểm
                                      <HelpTooltip
                                        content={
                                          selectedDept === "CTY"
                                            ? "Điểm đóng góp thực tế = % Đạt * Trọng số Cty * Tỷ lệ đóng góp của IT. Điểm này cộng dồn vào Điểm tổng BSC đóng góp của IT."
                                            : "Điểm quy đổi = % Đạt * Trọng số phòng ban. Điểm này cộng dồn trực tiếp vào Điểm tổng BSC của phòng ban (Tối đa 100%)."
                                        }
                                        className="h-2.5 w-2.5"
                                      />
                                    </span>
                                    <span className="font-black text-amber-500 mt-1 block">
                                      {kpi.pct === null ? (
                                        <span className="text-slate-400 font-semibold font-sans">
                                          —
                                        </span>
                                      ) : (
                                        `${kpi.score.toFixed(2)}%`
                                      )}
                                    </span>
                                  </div>

                                  {/* Actions */}
                                  {selectedDept !== "BOD" && (
                                    <div className="text-center min-w-16 print-hidden">
                                      <span className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">
                                        Thao tác
                                      </span>
                                      <div className="flex items-center justify-center gap-1 mt-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedEditKpi(kpi);
                                            setTempContributions(
                                              kpi.contributions || [],
                                            );
                                            setIsEditKpiOpen(true);
                                          }}
                                          className="text-primary hover:text-primary-hover p-1 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                                          title="Chỉnh sửa KPI"
                                        >
                                          <Pencil className="h-4 w-4" />
                                        </button>
                                        {selectedDept === "IT" && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleDeleteKpi(kpi.id)
                                            }
                                            className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                                            title="Xóa KPI"
                                          >
                                            <Trash2 className="h-4.5 w-4.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Expanded details block */}
                              <div
                                className={`mt-5 pt-5 border-t border-slate-100 space-y-4 print-block ${
                                  isExpanded ? "block" : "hidden"
                                }`}
                              >
                                {renderExpandedDetails(kpi)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              : renderTableView()}
          </div>

          {/* Add KPI Modal */}
          <EnhancedDialog
            open={isAddKpiOpen}
            onOpenChange={setIsAddKpiOpen}
            maxWidth="3xl"
            title="Thêm chỉ số KPI mới"
            description="Tạo mục tiêu chiến lược và định nghĩa chỉ số đo lường hiệu suất BSC."
          >
            <FormContainer
              onSubmit={handleAddKpi}
              onCancel={() => setIsAddKpiOpen(false)}
              submitText="Lưu lại"
            >
              <FormSection title="Thông tin cơ bản">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Ngữ cảnh BSC">
                    <Select
                      name="perspective"
                      required
                      defaultValue="Tài chính"
                    >
                      <SelectTrigger className="w-full h-10 px-3 border border-input rounded-lg bg-background text-sm text-foreground focus:ring-1 focus:ring-accent">
                        <SelectValue placeholder="Chọn ngữ cảnh BSC" />
                      </SelectTrigger>
                      <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999] font-sans">
                        <SelectItem
                          value="Tài chính"
                          className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                        >
                          Tài chính
                        </SelectItem>
                        <SelectItem
                          value="Khách hàng"
                          className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                        >
                          Khách hàng
                        </SelectItem>
                        <SelectItem
                          value="Quy trình nội bộ"
                          className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                        >
                          Quy trình nội bộ
                        </SelectItem>
                        <SelectItem
                          value="Học hỏi & Phát triển"
                          className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                        >
                          Học hỏi & Phát triển
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormField>

                  <FormField label="Mục tiêu chiến lược (Objective)">
                    <Input
                      name="objective"
                      placeholder="VD: Nâng cao hạ tầng mạng"
                      required
                    />
                  </FormField>

                  <FormField label="Định nghĩa chỉ số KPI (Name)" fullWidth>
                    <Input
                      name="kpiName"
                      placeholder="VD: Tỷ lệ uptime thiết bị core đạt 99.9%"
                      required
                    />
                  </FormField>

                  <FormField label="Đơn vị tính">
                    <Input
                      name="unit"
                      placeholder="VD: %, Khóa học, Hệ thống"
                      required
                    />
                  </FormField>

                  <FormField label="Chỉ tiêu (Mục tiêu số lẻ)">
                    <Input
                      name="target"
                      type="number"
                      step="any"
                      placeholder="VD: 100 hoặc 8"
                      required
                    />
                  </FormField>

                  <FormField label="Chỉ tiêu hiển thị (Text)">
                    <Input
                      name="targetText"
                      placeholder="VD: 100% hoặc 8 workflow"
                      required
                    />
                  </FormField>

                  <FormField label="Trọng số KPI (%)">
                    <Input
                      name="weight"
                      type="number"
                      min="0"
                      max="100"
                      placeholder="VD: 25"
                      required
                    />
                  </FormField>

                  <FormField label="Công thức tính quy đổi">
                    <Input
                      name="formula"
                      placeholder="VD: (Số giờ hoạt động / Tổng số giờ) * 100"
                      required
                    />
                  </FormField>

                  <FormField label="Trách nhiệm thực hiện">
                    <Input name="responsibility" placeholder="VD: IT & KHO" />
                  </FormField>

                  <FormField label="Ghi chú chi tiết" fullWidth>
                    <Input
                      name="notes"
                      placeholder="Mô tả bổ sung hoặc điều khoản ngoại lệ"
                    />
                  </FormField>
                </div>
              </FormSection>

              <FormSection title="Chỉ tiêu các giai đoạn">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <FormField label="Cả Năm">
                    <Input name="targetYear" placeholder="VD: 100%" />
                  </FormField>
                  <FormField label="Quý 1">
                    <Input name="targetQ1" placeholder="VD: 100%" />
                  </FormField>
                  <FormField label="Quý 2">
                    <Input name="targetQ2" placeholder="VD: 100%" />
                  </FormField>
                  <FormField label="Quý 3">
                    <Input name="targetQ3" placeholder="VD: 100%" />
                  </FormField>
                  <FormField label="Quý 4">
                    <Input name="targetQ4" placeholder="VD: 100%" />
                  </FormField>
                </div>
              </FormSection>
            </FormContainer>
          </EnhancedDialog>

          {/* Edit KPI Modal */}
          <EnhancedDialog
            open={isEditKpiOpen}
            onOpenChange={setIsEditKpiOpen}
            maxWidth="3xl"
            title="Chỉnh sửa chỉ số KPI"
            description="Cập nhật mục tiêu chiến lược, chỉ tiêu và định nghĩa chỉ số đo lường hiệu suất BSC."
          >
            {selectedEditKpi && (
              <FormContainer
                onSubmit={handleEditKpi}
                onCancel={() => {
                  setIsEditKpiOpen(false);
                  setSelectedEditKpi(null);
                }}
                submitText="Lưu thay đổi"
              >
                <FormSection title="Thông tin cơ bản">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="Ngữ cảnh BSC">
                      <Select
                        name="perspective"
                        required
                        defaultValue={selectedEditKpi.perspective}
                      >
                        <SelectTrigger className="w-full h-10 px-3 border border-input rounded-lg bg-background text-sm text-foreground focus:ring-1 focus:ring-accent">
                          <SelectValue placeholder="Chọn ngữ cảnh BSC" />
                        </SelectTrigger>
                        <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999] font-sans">
                          <SelectItem
                            value="Tài chính"
                            className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                          >
                            Tài chính
                          </SelectItem>
                          <SelectItem
                            value="Khách hàng"
                            className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                          >
                            Khách hàng
                          </SelectItem>
                          <SelectItem
                            value="Quy trình nội bộ"
                            className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                          >
                            Quy trình nội bộ
                          </SelectItem>
                          <SelectItem
                            value="Học hỏi & Phát triển"
                            className="text-xs font-semibold py-2 px-3 rounded-md hover:bg-secondary cursor-pointer text-slate-700 dark:text-slate-200"
                          >
                            Học hỏi & Phát triển
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </FormField>

                    <FormField label="Mục tiêu chiến lược (Objective)">
                      <Input
                        name="objective"
                        defaultValue={selectedEditKpi.objective}
                        placeholder="VD: Nâng cao hạ tầng mạng"
                        required
                      />
                    </FormField>

                    <FormField label="Định nghĩa chỉ số KPI (Name)" fullWidth>
                      <Input
                        name="kpiName"
                        defaultValue={selectedEditKpi.name}
                        placeholder="VD: Tỷ lệ uptime thiết bị core đạt 99.9%"
                        required
                      />
                    </FormField>

                    <FormField label="Đơn vị tính">
                      <Input
                        name="unit"
                        defaultValue={selectedEditKpi.unit}
                        placeholder="VD: %, Khóa học, Hệ thống"
                        required
                      />
                    </FormField>

                    <FormField label="Chỉ tiêu (Mục tiêu số lẻ)">
                      <Input
                        name="target"
                        type="number"
                        step="any"
                        defaultValue={selectedEditKpi.target}
                        placeholder="VD: 100 hoặc 8"
                        required
                      />
                    </FormField>

                    <FormField label="Chỉ tiêu hiển thị (Text)">
                      <Input
                        name="targetText"
                        defaultValue={selectedEditKpi.targetText}
                        placeholder="VD: 100% hoặc 8 workflow"
                        required
                      />
                    </FormField>

                    <FormField label="Trọng số KPI (%)">
                      <Input
                        name="weight"
                        type="number"
                        min="0"
                        max="100"
                        defaultValue={Math.round(
                          (selectedEditKpi.weight || 0) * 100,
                        )}
                        placeholder="VD: 25"
                        required
                      />
                    </FormField>

                    <FormField label="Công thức tính quy đổi">
                      <Input
                        name="formula"
                        defaultValue={selectedEditKpi.formula}
                        placeholder="VD: (Số giờ hoạt động / Tổng số giờ) * 100"
                        required
                      />
                    </FormField>

                    <FormField label="Trách nhiệm thực hiện">
                      <Input
                        name="responsibility"
                        defaultValue={selectedEditKpi.responsibility}
                        placeholder="VD: IT & KHO"
                      />
                    </FormField>

                    <FormField label="Ghi chú chi tiết" fullWidth>
                      <Input
                        name="notes"
                        defaultValue={selectedEditKpi.notes}
                        placeholder="Mô tả bổ sung hoặc điều khoản ngoại lệ"
                      />
                    </FormField>
                  </div>
                </FormSection>

                <FormSection title="Chỉ tiêu các giai đoạn">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    <FormField label="Cả Năm">
                      <Input
                        name="targetYear"
                        defaultValue={
                          selectedEditKpi.targetYear ||
                          selectedEditKpi.targetText ||
                          ""
                        }
                        placeholder="VD: 100%"
                      />
                    </FormField>
                    <FormField label="Quý 1">
                      <Input
                        name="targetQ1"
                        defaultValue={selectedEditKpi.targetQ1 || ""}
                        placeholder="VD: 100%"
                      />
                    </FormField>
                    <FormField label="Quý 2">
                      <Input
                        name="targetQ2"
                        defaultValue={selectedEditKpi.targetQ2 || ""}
                        placeholder="VD: 100%"
                      />
                    </FormField>
                    <FormField label="Quý 3">
                      <Input
                        name="targetQ3"
                        defaultValue={selectedEditKpi.targetQ3 || ""}
                        placeholder="VD: 100%"
                      />
                    </FormField>
                    <FormField label="Quý 4">
                      <Input
                        name="targetQ4"
                        defaultValue={selectedEditKpi.targetQ4 || ""}
                        placeholder="VD: 100%"
                      />
                    </FormField>
                  </div>
                </FormSection>

                {selectedDept === "CTY" && (
                  <FormSection title="Liên kết đóng góp phòng ban">
                    <div className="space-y-4 text-left">
                      {/* List existing links */}
                      <div className="border border-border rounded-lg overflow-hidden">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-border">
                              <th className="p-2.5 font-bold">Bộ phận</th>
                              <th className="p-2.5 font-bold">Mã chỉ số KPI</th>
                              <th className="p-2.5 font-bold">Tỷ lệ (%)</th>
                              <th className="p-2.5 font-bold text-center">
                                Thao tác
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {tempContributions.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="p-3 text-center text-muted-foreground italic"
                                >
                                  Chưa có liên kết đóng góp nào.
                                </td>
                              </tr>
                            ) : (
                              tempContributions.map(
                                (contrib: any, idx: number) => (
                                  <tr
                                    key={idx}
                                    className="border-b border-border hover:bg-slate-50 dark:hover:bg-slate-800/30"
                                  >
                                    <td className="p-2.5 font-semibold text-primary">
                                      {contrib.deptId}
                                    </td>
                                    <td className="p-2.5 font-mono">
                                      {contrib.kpiId
                                        .replace("it-kpi-", "IT-")
                                        .replace("cty-kpi-", "CTY-")
                                        .toUpperCase()}
                                    </td>
                                    <td className="p-2.5 font-bold">
                                      {(contrib.share * 100).toFixed(0)}%
                                    </td>
                                    <td className="p-2.5 text-center">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTempContributions((prev) =>
                                            prev.filter((_, i) => i !== idx),
                                          );
                                        }}
                                        className="text-rose-500 hover:text-rose-700 font-bold p-1 rounded hover:bg-rose-50 cursor-pointer"
                                      >
                                        Xóa
                                      </button>
                                    </td>
                                  </tr>
                                ),
                              )
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Add new link form */}
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-lg border border-border flex flex-col md:flex-row gap-3 items-end">
                        <div className="flex-1 text-left">
                          <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1">
                            Bộ phận
                          </label>
                          <Select
                            value={addDeptCode}
                            onValueChange={(val) => {
                              setAddDeptCode(val);
                              setAddKpiId("");
                            }}
                          >
                            <SelectTrigger className="h-9 text-xs w-full">
                              <SelectValue placeholder="Chọn bộ phận" />
                            </SelectTrigger>
                            <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999]">
                              {departments
                                ?.filter(
                                  (d: any) =>
                                    d.code !== "CTY" && d.code !== "BOD",
                                )
                                .map((dept: any) => (
                                  <SelectItem
                                    key={dept.code}
                                    value={dept.code}
                                    className="text-xs"
                                  >
                                    {dept.code} ({dept.name})
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex-1 text-left flex flex-col">
                          <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1">
                            KPI liên kết
                          </label>
                          <Select
                            value={addKpiId}
                            onValueChange={(val) => setAddKpiId(val)}
                            disabled={!addDeptCode}
                          >
                            <SelectTrigger className="h-9 text-xs w-full">
                              <SelectValue
                                placeholder={
                                  addDeptCode
                                    ? "Chọn KPI của bộ phận"
                                    : "Vui lòng chọn bộ phận trước"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent className="bg-surface border border-border rounded-lg shadow-md z-[9999]">
                              {(() => {
                                const deptKpiDefs =
                                  configData?.definitions?.[addDeptCode] ||
                                  FALLBACK_KPI_DEFINITIONS[addDeptCode] ||
                                  [];
                                return deptKpiDefs.map((k: any) => (
                                  <SelectItem
                                    key={k.id}
                                    value={k.id}
                                    className="text-xs"
                                  >
                                    {(k.code || k.id)
                                      .replace("it-kpi-", "IT-")
                                      .toUpperCase()}
                                    : {k.objective || k.name}
                                  </SelectItem>
                                ));
                              })()}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="w-24 text-left flex flex-col">
                          <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1">
                            Đóng góp (%)
                          </label>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="VD: 50"
                            value={addShare}
                            onChange={(e) => setAddShare(e.target.value)}
                            className="h-9 text-xs"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={!addDeptCode || !addKpiId || !addShare}
                          onClick={() => {
                            const shareVal = parseFloat(addShare) / 100;
                            setTempContributions((prev) => [
                              ...prev,
                              {
                                deptId: addDeptCode,
                                kpiId: addKpiId,
                                share: shareVal,
                              },
                            ]);
                            setAddKpiId("");
                            setAddShare("");
                          }}
                          className="h-9 px-3 text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 rounded-md disabled:opacity-50 cursor-pointer"
                        >
                          Thêm liên kết
                        </button>
                      </div>
                    </div>
                  </FormSection>
                )}
              </FormContainer>
            )}
          </EnhancedDialog>
        </div>
      ) : (
        // ==========================================
        // VIEW 2: BẢN ĐỒ CHIẾN LƯỢC IT (STRATEGIC MAP)
        // ==========================================
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-surface-2 border border-border p-4 rounded-xl flex items-start space-x-3 text-left">
            <HelpCircle className="h-5 w-5 text-accent mt-0.5" />
            <div>
              <h4 className="font-bold text-primary text-sm font-heading">
                Hướng dẫn tương tác:
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed font-sans font-semibold">
                Nhấp chọn bất kỳ **Mục tiêu Công ty (Cột Trái)** hoặc **KPI của
                IT (Cột Phải)**. Hệ thống sẽ tự động vẽ đường liên kết chiến
                lược phát sáng và thuyết minh chi tiết sự tương tác điểm số ở
                bảng bên dưới.
              </p>
            </div>
          </div>

          <div
            ref={mapContainerRef}
            className="relative bg-surface-2 rounded-3xl border border-border p-8 overflow-hidden shadow-sm"
          >
            <svg className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
              <defs>
                <linearGradient
                  id="line-gradient-default"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#475569" />
                  <stop offset="100%" stopColor="#64748b" />
                </linearGradient>
                <linearGradient
                  id="line-gradient-active"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
              </defs>
              {mapPaths.map((path, idx) => {
                const label = getConnectionLabel(path.ctyId, path.itId);
                const isIndirect =
                  label === "Gián tiếp" ||
                  label === "Hỗ trợ" ||
                  label === "Hỗ trợ kỹ thuật";

                let strokeColor = "url(#line-gradient-default)";
                let strokeWidth = 2.5;
                let strokeDash = "none";
                let anim = "none";
                let filter = "none";
                let opacity = 0.5;

                const x1 = path.x1;
                const y1 = path.y1;
                const x2 = path.x2;
                const y2 = path.y2;
                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;

                if (path.isHighlighted) {
                  strokeColor = "url(#line-gradient-active)";
                  strokeWidth = 4.5;
                  strokeDash = isIndirect ? "4,4" : "8,4";
                  anim = "dash 1.2s linear infinite";
                  filter = "drop-shadow(0 0 8px rgba(37, 99, 235, 0.7))";
                  opacity = 1.0;
                } else if (path.isDimmed) {
                  opacity = 0.12;
                  strokeWidth = 1.5;
                  strokeDash = isIndirect ? "3,3" : "none";
                } else {
                  strokeDash = isIndirect ? "4,4" : "none";
                  strokeColor = isIndirect
                    ? "#94a3b8"
                    : "url(#line-gradient-default)";
                  strokeWidth = isIndirect ? 1.8 : 2.5;
                  opacity = isIndirect ? 0.35 : 0.5;
                }

                const isSelectedState = !!selectedMapNode;

                return (
                  <g key={idx}>
                    <path
                      d={path.d}
                      className="fill-none transition-all duration-300"
                      style={{
                        stroke: strokeColor,
                        strokeWidth: strokeWidth,
                        strokeDasharray: strokeDash,
                        animation: anim,
                        filter: filter,
                        opacity: opacity,
                      }}
                    />
                    {label && (
                      <g
                        className="transition-all duration-300 cursor-pointer pointer-events-auto"
                        style={{
                          opacity: path.isHighlighted
                            ? 1.0
                            : isSelectedState
                              ? 0.15
                              : 0.75,
                        }}
                        onClick={() => {
                          setSelectedMapNode(
                            selectedMapNode === path.ctyId ? null : path.ctyId,
                          );
                        }}
                      >
                        <rect
                          x={midX - (label.length * 5 + 10) / 2}
                          y={midY - 9}
                          width={label.length * 5 + 10}
                          height={18}
                          rx={9}
                          fill={path.isHighlighted ? "#1e3a5f" : "#ffffff"}
                          stroke={path.isHighlighted ? "#c9a84c" : "#cbd5e1"}
                          strokeWidth={1}
                          className="transition-all duration-300"
                        />
                        <text
                          x={midX}
                          y={midY + 3.5}
                          textAnchor="middle"
                          fontSize="9px"
                          fontWeight="bold"
                          fill={path.isHighlighted ? "#ffffff" : "#475569"}
                          className="font-sans select-none"
                        >
                          {label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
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
                    const nodes = companyMapNodes.filter(
                      (n) => n.perspective === pers,
                    );
                    const colorClass =
                      pers === "Tài chính"
                        ? "text-emerald-600"
                        : pers === "Khách hàng"
                          ? "text-accent"
                          : pers === "Quy trình nội bộ"
                            ? "text-violet-600"
                            : "text-amber-500";
                    return (
                      <div key={pers} className="space-y-2">
                        <span
                          className={`text-xs font-bold tracking-wider uppercase ${colorClass}`}
                        >
                          {pers}
                        </span>
                        <div className="grid grid-cols-1 gap-2.5 font-sans">
                          {nodes.map((node) => {
                            const isClickable = node.hasLink;
                            const isSelected = selectedMapNode === node.id;
                            const pct = getStrategicKpiProgress(node.id, "CTY");

                            const cardColorStyle = isSelected
                              ? "bg-accent-soft border-2 border-accent shadow-md shadow-accent/10 scale-[1.01] cursor-pointer"
                              : !isClickable
                                ? "border-slate-100 bg-slate-50/20 text-slate-400 opacity-45 cursor-not-allowed select-none"
                                : pct >= 85
                                  ? "border-emerald-200 bg-emerald-50/20 text-emerald-950 hover:bg-emerald-50/40 cursor-pointer"
                                  : pct >= 70
                                    ? "border-amber-200 bg-amber-50/20 text-amber-950 hover:bg-amber-50/40 cursor-pointer"
                                    : pct > 0
                                      ? "border-rose-200 bg-rose-50/20 text-rose-950 hover:bg-rose-50/40 cursor-pointer"
                                      : "bg-surface border-border text-foreground hover:bg-surface-2/60 cursor-pointer";

                            return (
                              <div
                                key={node.id}
                                id={`card-${node.id}`}
                                onClick={() =>
                                  isClickable &&
                                  setSelectedMapNode(
                                    selectedMapNode === node.id
                                      ? null
                                      : node.id,
                                  )
                                }
                                className={`p-3.5 rounded-xl transition-all border text-left flex flex-col justify-between gap-2 shadow-sm ${cardColorStyle}`}
                              >
                                <div className="flex justify-between items-start gap-3">
                                  <h4 className="font-bold text-xs font-heading leading-tight">
                                    {node.name}
                                  </h4>
                                  {node.supportedBy &&
                                    node.supportedBy.length > 0 && (
                                      <span
                                        title={`Quan hệ nhân-quả (BR-06): Bổ trợ bởi ${node.supportedBy
                                          .map((id) => {
                                            const sup = companyMapNodes.find(
                                              (n) => n.id === id,
                                            );
                                            return sup
                                              ? sup.name.split(":")[0]
                                              : id;
                                          })
                                          .join(", ")}`}
                                        className="text-[9px] font-medium text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded shrink-0"
                                      >
                                        ↑{" "}
                                        {node.supportedBy
                                          .map((id) => {
                                            const sup = companyMapNodes.find(
                                              (n) => n.id === id,
                                            );
                                            return sup
                                              ? sup.name.split(":")[0]
                                              : id;
                                          })
                                          .join(", ")}
                                      </span>
                                    )}
                                  {isClickable ? (
                                    pct > 0 ? (
                                      <span
                                        className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                                          pct >= 85
                                            ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"
                                            : pct >= 70
                                              ? "bg-amber-500/10 text-amber-700 border border-amber-500/20"
                                              : "bg-rose-500/10 text-rose-700 border border-rose-500/20"
                                        }`}
                                      >
                                        {pct >= 85
                                          ? "ĐẠT"
                                          : pct >= 70
                                            ? "CẢNH BÁO"
                                            : "Chưa đạt"}
                                      </span>
                                    ) : (
                                      <span className="text-[8px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">
                                        Chưa bắt đầu
                                      </span>
                                    )
                                  ) : (
                                    <span className="text-[8px] font-bold text-slate-400 bg-slate-100/60 px-1.5 py-0.5 rounded-md uppercase">
                                      N/A
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
                                  <span>Chỉ tiêu: {node.target}</span>
                                  <span className="font-mono text-primary">
                                    {isClickable
                                      ? `${Math.round(pct)}%`
                                      : "N/A"}
                                  </span>
                                </div>

                                {isClickable && (
                                  <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all duration-300 ${
                                        pct >= 85
                                          ? "bg-emerald-500"
                                          : pct >= 70
                                            ? "bg-amber-500"
                                            : pct > 0
                                              ? "bg-rose-500"
                                              : "bg-slate-300"
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                )}

                                {getCompanyKpiContributors(node.id) && (
                                  <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800/40 flex flex-col gap-0.5 text-[9.5px]">
                                    <span className="text-slate-400 font-medium">
                                      Đầu mối đóng góp từ IT:
                                    </span>
                                    <span className="text-accent font-bold leading-tight">
                                      {getCompanyKpiContributors(node.id)}
                                    </span>
                                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-0.5 bg-emerald-500/5 px-1.5 py-0.5 rounded border border-emerald-500/10 w-fit">
                                      {getCompanyKpiReceivedProgress(node.id)}
                                    </span>
                                  </div>
                                )}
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
                  {mapDeptKpis.map((kpi: any) => {
                    const isSelected = selectedMapNode === kpi.id;
                    const pct = getStrategicKpiProgress(kpi.id, mapDept);

                    // Determine status based on pct
                    let status: "achieved" | "warning" | "missed" = "missed";
                    if (kpi.id === "it-kpi-1") {
                      const targetProgress =
                        getQuarterRange(selectedPeriod).end * 25;
                      const achievementRate =
                        targetProgress > 0 ? (pct / targetProgress) * 100 : 100;
                      if (achievementRate >= 85) status = "achieved";
                      else if (achievementRate >= 70) status = "warning";
                    } else {
                      if (pct >= 85) status = "achieved";
                      else if (pct >= 70) status = "warning";
                    }

                    const cardColorStyle = isSelected
                      ? "bg-accent-soft border-2 border-accent shadow-md shadow-accent/10 scale-[1.01] cursor-pointer"
                      : status === "achieved"
                        ? "border-emerald-200 bg-emerald-50/20 text-emerald-950 hover:bg-emerald-50/40 cursor-pointer"
                        : status === "warning"
                          ? "border-amber-200 bg-amber-50/20 text-amber-950 hover:bg-amber-50/40 cursor-pointer"
                          : pct > 0
                            ? "border-rose-200 bg-rose-50/20 text-rose-950 hover:bg-rose-50/40 cursor-pointer"
                            : "bg-surface border-border text-foreground hover:bg-surface-2/60 cursor-pointer";

                    return (
                      <div
                        key={kpi.id}
                        id={`card-${kpi.id}`}
                        onClick={() =>
                          setSelectedMapNode(
                            selectedMapNode === kpi.id ? null : kpi.id,
                          )
                        }
                        className={`p-4 rounded-xl transition-all border text-left flex flex-col justify-between gap-2 shadow-sm ${cardColorStyle}`}
                      >
                        <div className="flex justify-between items-start gap-3">
                          <h4 className="font-bold text-xs font-heading leading-tight">
                            {kpi.id.toUpperCase().replace("-KPI-", "-")}:{" "}
                            {kpi.objective}
                          </h4>
                          <span
                            className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                              status === "achieved"
                                ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"
                                : status === "warning"
                                  ? "bg-amber-500/10 text-amber-700 border border-amber-500/20"
                                  : pct > 0
                                    ? "bg-rose-500/10 text-rose-700 border border-rose-500/20"
                                    : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {status === "achieved"
                              ? "ĐẠT"
                              : status === "warning"
                                ? "CẢNH BÁO"
                                : pct > 0
                                  ? "Chưa đạt"
                                  : "Chưa bắt đầu"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
                          <span>
                            Trọng số: {(kpi.weight * 100).toFixed(0)}%
                          </span>
                          <span className="font-mono text-primary">
                            {Math.round(pct)}%
                          </span>
                        </div>

                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              status === "achieved"
                                ? "bg-emerald-500"
                                : status === "warning"
                                  ? "bg-amber-500"
                                  : pct > 0
                                    ? "bg-rose-500"
                                    : "bg-slate-300"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        {KPI_CONTRIBUTIONS[kpi.id] && (
                          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/40 flex flex-col gap-0.5 text-[9.5px]">
                            <span className="text-slate-400 font-medium">
                              Đóng góp chiến lược:
                            </span>
                            <span className="text-accent font-bold leading-tight">
                              {KPI_CONTRIBUTIONS[kpi.id].label}
                            </span>
                            <span className="text-xs text-primary font-semibold mt-0.5 bg-slate-50 dark:bg-slate-900/50 p-1 py-0.5 rounded border border-slate-100 dark:border-slate-800/30 w-fit">
                              ⚡ {getKpiContributionProgress(kpi.id, pct)}
                            </span>
                          </div>
                        )}

                        {kpi.id === "it-kpi-1" && (
                          <span className="text-[8px] text-muted-foreground/60 italic font-semibold block mt-1">
                            *Double click card để xem chi tiết chi phí
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Legend Map */}
            <div className="absolute bottom-4 left-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-border px-3.5 py-2.5 rounded-xl shadow-md text-[10px] space-y-2 font-sans font-medium text-slate-650 dark:text-slate-400 z-30 select-none">
              <div className="font-bold text-slate-800 dark:text-slate-200 border-b border-border pb-1 mb-1 font-heading text-[10.5px]">
                Loại liên kết chiến lược
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-0.5 bg-[#475569] inline-block rounded-full"></span>
                <span>Đóng góp trực tiếp (Có tỷ lệ % quy đổi điểm)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 border-b border-dashed border-[#94a3b8] inline-block"></span>
                <span>Đóng góp gián tiếp / Hỗ trợ (Hành vi bổ trợ)</span>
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
                      __html: activeMappings[selectedMapNode].explanation,
                    }}
                  />
                </div>
              ) : (
                (() => {
                  const mapDept = selectedDept === "CTY" ? "IT" : selectedDept;
                  const mapDeptKpis =
                    configData?.definitions?.[mapDept] ||
                    FALLBACK_KPI_DEFINITIONS[mapDept];
                  const connections: {
                    ctyId: string;
                    ctyName: string;
                    deptKpiId: string;
                    deptKpiObjective: string;
                    rate: string;
                    progress: number;
                  }[] = [];
                  const uniquePairs = new Set<string>();

                  Object.keys(activeMappings).forEach((sourceId) => {
                    const relation = activeMappings[sourceId];
                    const targets = relation.impacts || [];
                    targets.forEach((targetId: string) => {
                      const isSourceCty =
                        sourceId.startsWith("cty-") ||
                        companyMapNodes.some((n) => n.id === sourceId);
                      const isTargetCty =
                        targetId.startsWith("cty-") ||
                        companyMapNodes.some((n) => n.id === targetId);

                      const isSourceDept = mapDeptKpis.some(
                        (k: any) => k.id === sourceId,
                      );
                      const isTargetDept = mapDeptKpis.some(
                        (k: any) => k.id === targetId,
                      );

                      let ctyId = "";
                      let deptKpiId = "";

                      if (isSourceCty && isTargetDept) {
                        ctyId = sourceId;
                        deptKpiId = targetId;
                      } else if (isTargetCty && isSourceDept) {
                        ctyId = targetId;
                        deptKpiId = sourceId;
                      } else if (
                        isSourceCty &&
                        targetId.includes(mapDept.toLowerCase())
                      ) {
                        ctyId = sourceId;
                        deptKpiId = targetId;
                      } else if (
                        isTargetCty &&
                        sourceId.includes(mapDept.toLowerCase())
                      ) {
                        ctyId = targetId;
                        deptKpiId = sourceId;
                      }

                      if (ctyId && deptKpiId) {
                        uniquePairs.add(`${ctyId}::${deptKpiId}`);
                      }
                    });
                  });

                  uniquePairs.forEach((pair) => {
                    const [ctyId, deptKpiId] = pair.split("::");
                    const ctyNode = companyMapNodes.find(
                      (n) => n.id === ctyId,
                    );
                    const deptKpi = mapDeptKpis.find(
                      (k: any) => k.id === deptKpiId,
                    );

                    if (ctyNode && deptKpi) {
                      const progress = getStrategicKpiProgress(
                        deptKpiId,
                        mapDept,
                      );
                      const rate = getConnectionLabel(ctyId, deptKpiId);

                      const ctyDefs =
                        configData?.definitions?.["CTY"] ||
                        FALLBACK_KPI_DEFINITIONS["CTY"];
                      const ctyDef = ctyDefs.find((k: any) => k.id === ctyId);
                      const ctyWeight = ctyDef ? ctyDef.weight : 0;

                      let rateNum = 0;
                      if (rate === "100%") rateNum = 1.0;
                      else if (rate === "20%") rateNum = 0.2;
                      else if (rate === "Gián tiếp") rateNum = 0.0;
                      else if (rate === "Hỗ trợ") rateNum = 0.0;

                      const scoreContrib = progress * ctyWeight * rateNum;

                      connections.push({
                        ctyId,
                        ctyName: ctyNode.name,
                        deptKpiId,
                        deptKpiObjective: deptKpi.objective,
                        rate,
                        progress,
                        ctyWeight,
                        scoreContrib,
                      });
                    }
                  });

                  return (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      <div className="text-xs text-muted-foreground leading-relaxed font-semibold">
                        Dưới đây là bảng tổng hợp tất cả các liên kết chiến lược
                        và tỷ lệ đóng góp từ phòng <strong>{mapDept}</strong>{" "}
                        vào các chỉ tiêu của <strong>Công ty</strong>. Nhấp chọn
                        một dòng hoặc một thẻ trên bản đồ để xem thuyết minh chi
                        tiết.
                      </div>
                      <div className="overflow-x-auto border border-border rounded-xl">
                        <table className="w-full text-left border-collapse font-sans text-xs">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-900 border-b border-border text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              <th className="p-3">
                                Mục tiêu Công ty (BSC Cty)
                              </th>
                              <th className="p-3">
                                KPI/Dự án {mapDept} đóng góp
                              </th>
                              <th className="p-3 text-center">Trọng số Cty</th>
                              <th className="p-3 text-center">
                                Tỷ lệ đóng góp
                              </th>
                              <th className="p-3 text-center">
                                Tiến độ thực tế
                              </th>
                              <th className="p-3">Đóng góp thực nhận</th>
                              <th className="p-3 text-center">
                                Điểm đóng góp BSC
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {connections.length > 0 ? (
                              connections.map((conn, idx) => {
                                const kpiCode = conn.deptKpiId
                                  .toUpperCase()
                                  .replace(
                                    `${mapDept.toLowerCase()}-kpi-`,
                                    `${mapDept}-`,
                                  );
                                const pctText = `${Math.round(conn.progress)}%`;
                                const ctyWeightText = `${Math.round(conn.ctyWeight * 100)}%`;
                                const scoreContribText = `${conn.scoreContrib.toFixed(2)}%`;

                                // Determine contribution value text
                                let receivedText = "";
                                if (conn.rate === "100%") {
                                  receivedText = `Đóng góp trọn vẹn ${pctText}`;
                                } else if (conn.rate === "20%") {
                                  receivedText = `Đóng góp ${(conn.progress * 0.2).toFixed(1)}%`;
                                } else if (conn.rate === "Gián tiếp") {
                                  receivedText = `${pctText} hiệu quả chi phí (Gián tiếp)`;
                                } else if (conn.rate === "Hỗ trợ") {
                                  receivedText = `${pctText} hỗ trợ vận hành`;
                                } else {
                                  receivedText = `${pctText} đạt`;
                                }

                                return (
                                  <tr
                                    key={idx}
                                    className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors cursor-pointer"
                                    onClick={() =>
                                      setSelectedMapNode(conn.ctyId)
                                    }
                                  >
                                    <td className="p-3 font-bold text-primary">
                                      {conn.ctyName}
                                    </td>
                                    <td className="p-3 font-semibold text-slate-700 dark:text-slate-300">
                                      <span className="text-accent font-bold font-mono mr-1.5">
                                        {kpiCode}
                                      </span>
                                      {conn.deptKpiObjective}
                                    </td>
                                    <td className="p-3 text-center font-mono font-bold text-slate-700">
                                      {ctyWeightText}
                                    </td>
                                    <td className="p-3 text-center">
                                      <span
                                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                          conn.rate === "100%"
                                            ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"
                                            : conn.rate === "20%"
                                              ? "bg-blue-500/10 text-blue-700 border border-blue-500/20"
                                              : "bg-amber-500/10 text-amber-700 border border-amber-500/20"
                                        }`}
                                      >
                                        {conn.rate}
                                      </span>
                                    </td>
                                    <td className="p-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                                      {pctText}
                                    </td>
                                    <td className="p-3 font-bold text-emerald-600 dark:text-emerald-400">
                                      {receivedText}
                                    </td>
                                    <td className="p-3 text-center font-mono font-black text-amber-600 dark:text-amber-400">
                                      {scoreContribText}
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="p-4 text-center text-muted-foreground italic"
                                >
                                  Chưa có dữ liệu cấu hình liên kết chiến lược
                                  cho phòng ban này.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for evidence viewing (Beautiful White Card layout matching Lovable demo design) */}
      {lightboxOpen && lightboxEvidences.length > 0 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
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
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold bg-amber-500 hover:bg-amber-600 text-white-force rounded-lg shadow-md transition-all focus:outline-none cursor-pointer border-none"
                    >
                      <Pencil className="h-3.5 w-3.5 text-white-force" />
                      <span className="text-white-force">Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleEvidenceDelete}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold bg-red-600 hover:bg-red-700 text-white-force rounded-lg shadow-md transition-all focus:outline-none cursor-pointer border-none"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-white-force" />
                      <span className="text-white-force">Xóa</span>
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
        </div>
      )}
    </div>
  );
};
