import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { exportToPdf, exportToPptx, ExportReportData } from "@/utils/reportExportHelper";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { 
  Building2, Cpu, TrendingUp, CheckCircle2, AlertTriangle, 
  ChevronDown, ChevronRight, FolderGit2, Activity, ClipboardCheck, 
  Terminal, Copy, Database, HelpCircle, FileText, RefreshCw, Maximize2, Minimize2,
  ChevronLeft, X, Calendar, User, Image as ImageIcon, Trash2, Plus, Pencil, DollarSign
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

// Full List of 12 Company KPIs for the Strategic Map (displays complete corporate goals sequentially)
const COMPANY_MAP_NODES = [
  { id: "cty-kpi-1", stt: 1, perspective: "Tài chính", name: "CTY-1: Doanh thu thuần", target: "137 tỷ", hasLink: false },
  { id: "cty-kpi-2", stt: 2, perspective: "Tài chính", name: "CTY-2: Tăng tỷ lệ lợi nhuận", target: "15%", hasLink: true },
  { id: "cty-kpi-3", stt: 3, perspective: "Tài chính", name: "CTY-3: Doanh thu sản phẩm mới", target: "8 tỷ", hasLink: false },
  
  { id: "cty-kpi-4", stt: 4, perspective: "Khách hàng", name: "CTY-4: Quyền phân phối Michelin & NTN", target: "2 nhãn", hasLink: false },
  { id: "cty-kpi-5", stt: 5, perspective: "Khách hàng", name: "CTY-5: Tăng doanh thu bình quân KH", target: "Tăng trưởng +10%", hasLink: true },
  { id: "cty-kpi-6", stt: 6, perspective: "Khách hàng", name: "CTY-6: Phát triển kênh công nghiệp", target: "8 KH mới", hasLink: false },
  { id: "cty-kpi-7", stt: 7, perspective: "Khách hàng", name: "CTY-7: Tăng chất lượng hàng giao nhà máy", target: "Đạt 98%", hasLink: true },
  
  { id: "cty-kpi-8", stt: 8, perspective: "Quy trình nội bộ", name: "CTY-8: Cải tiến hệ thống CRM", target: "CRM đáp ứng 100% yêu cầu", hasLink: true },
  { id: "cty-kpi-9", stt: 9, perspective: "Quy trình nội bộ", name: "CTY-9: Tăng tự động hóa quy trình", target: "30% quy trình nội bộ", hasLink: true },
  
  { id: "cty-kpi-10", stt: 10, perspective: "Học hỏi & Phát triển", name: "CTY-10: Nâng cao năng lực lãnh đạo", target: "5 người", hasLink: false },
  { id: "cty-kpi-11", stt: 11, perspective: "Học hỏi & Phát triển", name: "CTY-11: Nâng cao năng lực dự án", target: "Thành công 5 dự án lớn", hasLink: true },
  { id: "cty-kpi-12", stt: 12, perspective: "Học hỏi & Phát triển", name: "CTY-12: Đáp ứng đủ nguồn nhân lực", target: "Tuyển dụng đạt 90%", hasLink: false }
];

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

// Backup hardcoded fallback definitions (in case database config is missing)
const KPI_NOTES: Record<string, string> = {
  "it-kpi-1": "Ngân sách còn dư 472.3M — cần rà soát các hạng mục Cloud, Camera, Zoom.",
  "it-kpi-2": "Blocker: chờ Misa phát triển trường số bao/số thùng để đồng bộ Kho ↔ CRM.",
  "it-kpi-3": "Cần Kho phối hợp UAT bản mobile để đóng KPI.",
  "it-kpi-4": "Scope change: BOD chuyển hướng sang dự án AI phân tích — IT không phát triển thêm.",
  "it-kpi-5": "Scope change: Cty đổi hướng tiếp cận — IT chuyển thành task tự nghiên cứu cá nhân.",
  "it-kpi-6": "Rủi ro lớn nhất — trọng số 25% nhưng mới 10%. Cần khởi động ngay."
};

export const FALLBACK_KPI_DEFINITIONS = {
  IT: [
    { id: "it-kpi-1", perspective: "Tài chính", stt: 1, objective: "Kiểm soát hiệu quả chi phí IT", name: "Chi phí ngoài ngân sách IT năm 2026 không vượt quá 5%", unit: "%", weight: 0.05, direction: "lower_better", formula: "((CP thực tế - CP ngân sách) / CP ngân sách) * 100", target: 0.05, targetText: "5%", responsibility: "IT", notes: "tách: ổn định + đầu tư mới" },
    { id: "it-kpi-2", perspective: "Khách hàng", stt: 2, objective: "Cải tiến hệ thống CRM", name: "Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành", unit: "%", weight: 0.20, direction: "higher_better", formula: "Các tính năng thực tế của CRM so với yêu cầu", target: 1.0, targetText: "100%", responsibility: "IT & MKT & KD", notes: "- ZNS gửi thông báo qua Zalo cho khách hàng\n- Cổng thông tin đặt hàng trên CRM dành cho NPP\n- Email marketing / Tự động gửi Email/SMS chăm sóc KH\n- Báo cáo hiệu quả chăm sóc KH" },
    { id: "it-kpi-3", perspective: "Quy trình nội bộ", stt: 3, objective: "Nâng cao hiệu quả quản lý & vận hành Kho", name: "Launching APP kho đúng thời hạn", unit: "Thời gian", weight: 0.20, direction: "higher_better", formula: "Thời gian launching", target: 1.0, targetText: "Đạt Q2", responsibility: "IT & KHO", notes: "Launching APP kho đúng thời hạn" },
    { id: "it-kpi-4", perspective: "Quy trình nội bộ", stt: 4, objective: "Nâng cao hiệu quả hoạt động mua hàng", name: "Phát triển & triển khai APP dự báo mua hàng", unit: "Ứng dụng", weight: 0.25, direction: "higher_better", formula: "Hoàn thành đặt hàng & PP đưa vào sử dụng", target: 1.0, targetText: "1 (Q4)", responsibility: "IT & PP", notes: "Chi phí APP" },
    { id: "it-kpi-5", perspective: "Học hỏi & Phát triển", stt: 5, objective: "Nâng cao kỹ năng phân tích với Machine Learning", name: "Nâng cao năng lực phân tích data", unit: "Khóa học", weight: 0.05, direction: "higher_better", formula: "Số lượng khóa học hoàn thành", target: 1.0, targetText: "1 khóa", responsibility: "IT", notes: "Chi phí khóa học (nếu có)\nDùng để phân tích APP và phân tích project" },
    { id: "it-kpi-6", perspective: "Học hỏi & Phát triển", stt: 6, objective: "Nâng cao năng lực ứng dụng Automation cho đội ngũ", name: "Tổ chức đào tạo N8N & triển khai Automation", unit: "Số lượng", weight: 0.25, direction: "higher_better", formula: ">=3 sessions; >=6 automations", target: 6.0, targetText: "3 sessions/6 auto", responsibility: "IT & HR", notes: "- IT không chịu trách nhiệm thay thế hoặc thực hiện nghiệp vụ thay cho phòng ban.\n- Yêu cầu các bộ phận phối hợp test/nghiệm thu." }
  ],
  CTY: [
    { id: "cty-kpi-1", perspective: "Tài chính", stt: 1, objective: "Doanh thu thuần", name: "Tổng doanh thu thuần", unit: "Tỷ đồng", weight: 0.40, direction: "higher_better", formula: "Doanh thu thực đạt đến 31/12/2026", target: 137, targetText: "137 tỷ" },
    { id: "cty-kpi-2", perspective: "Tài chính", stt: 2, objective: "Tăng tỷ lệ lợi nhuận", name: "Tỷ lệ lợi nhuận/ doanh thu", unit: "%", weight: 0.00, direction: "higher_better", formula: "Lợi nhuận trước thuế/ Tổng doanh thu", target: 15, targetText: "15%" },
    { id: "cty-kpi-3", perspective: "Tài chính", stt: 3, objective: "Tăng doanh thu sp mới", name: "Doanh thu các sản phẩm mới (thời gian thương mại hóa <12 tháng)", unit: "Tỷ đồng", weight: 0.05, direction: "higher_better", formula: "Doanh thu thực đạt đến 31/12/2026", target: 8, targetText: "8 tỷ" },
    { id: "cty-kpi-4", perspective: "Khách hàng", stt: 4, objective: "Quyền phân phối", name: "Đạt được quyền phân phối chính thức cho Michelin và NTN", unit: "Nhãn", weight: 0.05, direction: "higher_better", formula: "Số lượng nhãn đạt yêu cầu", target: 2, targetText: "2 nhãn" },
    { id: "cty-kpi-5", perspective: "Khách hàng", stt: 5, objective: "Tăng doanh thu bình quân mỗi KH", name: "Tỷ lệ tăng Doanh thu bình quân khách hàng theo kênh", unit: "%", weight: 0.00, direction: "higher_better", formula: "Doanh thu bình quân KH 2026/2025", target: 10, targetText: "10%" },
    { id: "cty-kpi-6", perspective: "Khách hàng", stt: 6, objective: "Phát triển thị kênh công nghiệp", name: "Số lượng KH mới nhóm nhà máy gia công chế tạo máy", unit: "Số KH", weight: 0.05, direction: "higher_better", formula: "Số lượng KH mở mới duy trì trên 3 tháng", target: 8, targetText: "8 KH" },
    { id: "cty-kpi-7", perspective: "Khách hàng", stt: 7, objective: "Tăng chất lượng sản phẩm cung cấp", name: "Tỷ lệ sản phẩm đạt chuẩn được giao cho KH nhà máy", unit: "%", weight: 0.00, direction: "higher_better", formula: "Tỷ lệ SP đạt chuẩn/Tổng số SP giao", target: 0.98, targetText: "98%" },
    { id: "cty-kpi-8", perspective: "Quy trình nội bộ", stt: 8, objective: "Cải tiến hệ thống CRM", name: "Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành", unit: "%", weight: 0.05, direction: "higher_better", formula: "Các tính năng thực tế CRM so với yêu cầu", target: 1.0, targetText: "100%" },
    { id: "cty-kpi-9", perspective: "Quy trình nội bộ", stt: 9, objective: "Tăng tỷ lệ tự động hóa quy trình", name: "30% quy trình nội bộ được tự động hóa", unit: "%", weight: 0.10, direction: "higher_better", formula: "Tỷ lệ quy trình tự động hóa/Tổng số", target: 0.30, targetText: "30%" },
    { id: "cty-kpi-10", perspective: "Học hỏi & Phát triển", stt: 10, objective: "Nâng cao năng lực lãnh đạo", name: "Số lượng Leaders xây dựng IDP và đào tạo Leadership", unit: "Số lượng", weight: 0.10, direction: "higher_better", formula: "Số lượng thực tế", target: 5, targetText: "5 người" },
    { id: "cty-kpi-11", perspective: "Học hỏi & Phát triển", stt: 11, objective: "Nâng cao năng lực triển khai dự án", name: "Số lượng các DA được triển khai thành công", unit: "Số lượng", weight: 0.10, direction: "higher_better", formula: "Số lượng thực tế", target: 5, targetText: "5 DA" },
    { id: "cty-kpi-12", perspective: "Học hỏi & Phát triển", stt: 12, objective: "Đáp ứng đủ nguồn nhân lực", name: "Tỷ lệ đáp ứng nhân sự theo yêu cầu", unit: "%", weight: 0.10, direction: "higher_better", formula: "Số lượng tuyển mới đạt thử việc/Kế hoạch", target: 0.90, targetText: "90%" }
  ]
};

const FALLBACK_STRATEGIC_MAPPINGS = {
  "cty-kpi-2": {
    title: "CTY-2: Tăng tỷ lệ lợi nhuận (Chỉ số Công ty)",
    desc: "Mục tiêu tối ưu hóa tỷ lệ lợi nhuận/ doanh thu trên 15%.",
    impacts: ["it-kpi-1"],
    explanation: "<strong>Liên kết gián tiếp:</strong> <ul><li class='mt-1.5'><strong>IT-1 (Kiểm soát chi phí IT):</strong> IT kiểm soát chặt chẽ các khoản chi hoạt động và chi mua sắm thiết bị ngoài ngân sách năm 2026 dưới 5%. Việc kiểm soát ngân sách IT giúp giữ đúng kế hoạch phân bổ tài chính chung, tránh lãng phí, đóng góp vào mục tiêu tỷ suất lợi nhuận 15% của toàn doanh nghiệp.</li></ul>"
  },
  "cty-kpi-5": {
    title: "CTY-5: Tăng doanh thu bình quân mỗi KH (Chỉ số Công ty)",
    desc: "Tăng trưởng doanh số bán lẻ/phân phối trên từng khách hàng +10%.",
    impacts: ["it-kpi-2"],
    explanation: "<strong>Liên kết hỗ trợ kinh doanh:</strong> <ul><li class='mt-1.5'><strong>IT-2 (Cải tiến CRM):</strong> Hệ thống CRM được IT bổ sung tính năng quản trị lý do phễu online, đồng bộ luồng dữ liệu mua hàng và triển khai các kênh ZNS Zalo/SMS/Email tự động. Điều này giúp các phòng Sales chăm sóc khách hàng cá nhân hóa, gợi ý mua thêm, trực tiếp nâng giá trị giỏ hàng bình quân.</li></ul>"
  },
  "cty-kpi-7": {
    title: "CTY-7: Tăng chất lượng hàng giao nhà máy (Chỉ số Công ty)",
    desc: "Đạt tỷ lệ sản phẩm đạt chuẩn giao cho nhà máy chế tạo > 98%.",
    impacts: ["it-kpi-3"],
    explanation: "<strong>Liên kết chất lượng Logistics:</strong> <ul><li class='mt-1.5'><strong>IT-3 (App Kho & LotNo):</strong> Giải pháp dán mã LotNo theo lô hàng và launching App Kho cho phép nhân viên quét mã vạch kiểm tra tức thì khi xuất kho. Việc này loại bỏ hoàn toàn các lỗi thủ công như giao nhầm chủng loại, nhầm số lô, nhầm số lượng cho đối tác nhà máy.</li></ul>"
  },
  "cty-kpi-8": {
    title: "CTY-8: Cải tiến hệ thống CRM (Chỉ số Công ty - Trọng số 5%)",
    desc: "Đảm bảo hạ tầng phần mềm CRM đáp ứng 100% nhu cầu quản lý doanh nghiệp.",
    impacts: ["it-kpi-2"],
    explanation: "<strong>Liên kết TRỰC TIẾP (100%):</strong> <ul><li class='mt-1.5'><strong>IT-2 (Cải tiến CRM):</strong> Đây là nhiệm vụ trọng tâm hàng đầu của IT. Phòng IT trực tiếp lập trình cổng đặt hàng NPP và tích hợp các trường thông tin. Điểm số của IT-2 quyết định 100% mức độ đạt của Công ty tại chỉ số CTY-8.</li></ul>"
  },
  "cty-kpi-9": {
    title: "CTY-9: Tăng tỷ lệ tự động hóa quy trình (Chỉ số Công ty - Trọng số 10%)",
    desc: "Mục tiêu đưa tối thiểu 30% quy trình nội bộ vận hành tự động qua n8n/RPA.",
    impacts: ["it-kpi-6"],
    explanation: "<strong>Liên kết TRỰC TIẾP (100%):</strong> <ul><li class='mt-1.5'><strong>IT-6 (Đào tạo & Triển khai Automation):</strong> IT tổ chức 3 lớp hướng dẫn sử dụng N8N và triển khai 6 luồng automation để tự động hóa công việc. IT hoàn thành đúng tiến độ sẽ trực tiếp mang lại 10% điểm số tổng của chỉ số CTY-9 trên BSC Công ty.</li></ul>"
  },
  "cty-kpi-11": {
    title: "CTY-11: Nâng cao năng lực triển khai dự án (Chỉ số Công ty - Trọng số 10%)",
    desc: "Yêu cầu golive thành công tối thiểu 5 dự án trọng điểm toàn hệ thống.",
    impacts: ["it-kpi-2", "it-kpi-3", "it-kpi-4", "it-kpi-5"],
    explanation: "<strong>Đóng góp năng lực chuyển đổi số:</strong> <ul><li class='mt-1.5'>Trong số 5 dự án lớn toàn công ty được đăng ký năm nay, các dự án do IT chịu trách nhiệm đã chiếm **3 dự án** gồm: (1) CRM cổng đặt hàng NPP, (2) App Kho & quét nhãn LotNo, (3) Kho dữ liệu & App dự báo mua hàng (Machine Learning).</li><li class='mt-1'>Việc IT đảm bảo tiến độ triển khai các dự án này là yếu tố kiên quyết giúp Công ty đạt chỉ tiêu 5 dự án triển khai thành công.</li></ul>"
  },
  "it-kpi-1": {
    title: "IT-1: Kiểm soát hiệu quả chi phí IT (Trọng số IT: 5%)",
    desc: "Đảm bảo chi phí phát sinh ngoài ngân sách không quá 5%. Double click để xem chi tiết trên hệ thống Ngân sách IT.",
    impacts: ["cty-kpi-2"],
    explanation: "<strong>Tác động lên Công ty:</strong> Hỗ trợ tối ưu hóa ngân sách vận hành, trực tiếp cải thiện biên lợi nhuận (<strong>CTY-2: Tăng tỷ lệ lợi nhuận</strong>)."
  },
  "it-kpi-2": {
    title: "IT-2: Cải tiến hệ thống CRM (Trọng số IT: 20%)",
    desc: "Nâng cấp tính năng CRM và cổng đặt hàng NPP.",
    impacts: ["cty-kpi-8", "cty-kpi-5", "cty-kpi-11"],
    explanation: "<strong>Tác động lên Công ty:</strong> <ul><li><strong>Đóng góp trực tiếp:</strong> Đạt 100% chỉ số CRM Công ty (<strong>CTY-8</strong>).</li><li><strong>Hỗ trợ kinh doanh:</strong> Thúc đẩy gửi tin nhắn thông báo tự động (Zalo ZNS) nâng cao doanh thu khách hàng (<strong>CTY-5</strong>) và đóng góp 1 dự án thành công vào chỉ tiêu dự án lớn (<strong>CTY-11</strong>).</li></ul>"
  },
  "it-kpi-3": {
    title: "IT-3: Quản lý & Vận hành Kho (App Kho) (Trọng số IT: 20%)",
    desc: "Giải pháp tem LotNo và nghiệm thu ứng dụng kho bãi.",
    impacts: ["cty-kpi-7", "cty-kpi-11"],
    explanation: "<strong>Tác động lên Công ty:</strong> <ul><li><strong>Chất lượng Logistics:</strong> Giảm tỷ lệ giao sai hàng dưới 2% giao cho nhà máy (<strong>CTY-7</strong>).</li><li><strong>Tiến độ:</strong> Đóng góp 1 dự án golive thành công đúng hạn Q2 vào <strong>CTY-11</strong>.</li></ul>"
  },
  "it-kpi-4": {
    title: "IT-4: Dự báo Mua hàng (Forecast App) (Trọng số IT: 25%)",
    desc: "Ứng dụng Machine Learning lập kế hoạch nhu cầu tồn kho.",
    impacts: ["cty-kpi-11"],
    explanation: "<strong>Tác động lên Công ty:</strong> Đóng góp 1 dự án công nghệ chuyển đổi số chiến lược (dự báo bằng ML) hoàn thành đúng hạn Q4 vào chỉ số dự án lớn của Công ty (<strong>CTY-11</strong>)."
  },
  "it-kpi-5": {
    title: "IT-5: Đào tạo Machine Learning (Trọng số IT: 5%)",
    desc: "Huấn luyện kỹ năng phân tích sâu và tự chủ công nghệ thuật toán.",
    impacts: ["cty-kpi-11"],
    explanation: "<strong>Tác động lên Công ty:</strong> Nâng cao trình độ nhân sự R&D của IT, hỗ trợ triển khai thành công ứng dụng dự báo mua hàng (<strong>CTY-11</strong>)."
  },
  "it-kpi-6": {
    title: "IT-6: Tự động hóa & Đào tạo N8N (Trọng số IT: 25%)",
    desc: "Triển khai 3 lớp hướng dẫn sử dụng N8N cho các phòng ban và 6 luồng automation tự động.",
    impacts: ["cty-kpi-9"],
    explanation: "<strong>Tác động lên Công ty:</strong> Đóng góp trực tiếp 100% vào mục tiêu tự động hóa 30% quy trình nội bộ của toàn doanh nghiệp (<strong>CTY-9</strong>)."
  }
};

// High-fidelity WBS Tasks mock list to guarantee successful, beautifully-aligned visual rendering
const MOCK_TASKS = {
  IT: {
    Q1: [
      { id: "mock-1", kpiId: "it-kpi-4", code: "1.1", title: "Thu thập dữ liệu lịch sử", deliverable: "Dữ liệu lịch sử 3 năm", owner: "IT & Vendor", progress: 100 },
      { id: "mock-2", kpiId: "it-kpi-4", code: "1.2", title: "Thiết kế và xây dựng kho dữ liệu", deliverable: "Database warehouse hoàn thành", owner: "IT & Vendor", progress: 100 },
      { id: "mock-3", kpiId: "it-kpi-3", code: "2.1", title: "Giải pháp dán tem LotNo + Mã hàng", deliverable: "Quy trình dán tem nhãn", owner: "IT & Vendor", progress: 100 },
      { id: "mock-4", kpiId: "it-kpi-3", code: "2.2", title: "Xây dựng thủ tục lưu trữ theo dõi lô", deliverable: "API tracking hoàn thành", owner: "IT & Vendor", progress: 100 },
      // Adjusted CRM Q1 tasks based on user's direct layout image: GAP analysis and Distributor Portal design
      { id: "mock-5", kpiId: "it-kpi-2", code: "3.1", title: "Khảo sát hiện trạng hệ thống CRM và lập Gap Analysis bổ sung trường thông tin", deliverable: "Bản phân tích GAP CRM hoàn thành", owner: "IT & Vendor", progress: 100 },
      { id: "mock-51", kpiId: "it-kpi-2", code: "3.2", title: "Thiết kế và xây dựng cổng thông tin đặt hàng trên CRM dành cho khách hàng NPP qua trang web", deliverable: "Cổng đặt hàng NPP chạy thử nghiệm thành công", owner: "IT & Vendor", progress: 100 },
      { id: "mock-6", kpiId: "it-kpi-6", code: "4.1", title: "Khảo sát nhu cầu tự động hóa và lập danh mục đề xuất 6 luồng quy trình", deliverable: "Danh sách 6 luồng quy trình được phê duyệt", owner: "IT & Vendor", progress: 100 },
      { id: "mock-50", kpiId: "it-kpi-5", code: "5.0", title: "Nghiên cứu các lộ trình và phương án tự học Machine Learning", deliverable: "Tài liệu phương pháp tự học hoàn thành", owner: "IT & Vendor", progress: 100 }
    ],
    Q2: [
      { id: "mock-7", kpiId: "it-kpi-4", code: "1.3", title: "Phát triển mô hình và thuật toán dự báo", deliverable: "Thuật toán ML chạy thử nghiệm", owner: "IT & Vendor", progress: 100 },
      { id: "mock-8", kpiId: "it-kpi-4", code: "1.4", title: "Xây dựng thủ tục lưu trữ cho lập kế hoạch nhu cầu", deliverable: "Thủ tục lưu trữ hoàn thành", owner: "IT & Vendor", progress: 80 },
      { id: "mock-9", kpiId: "it-kpi-4", code: "1.5", title: "Tạo báo cáo để hiển thị kế hoạch dự báo", deliverable: "Dashboard hiển thị dự báo", owner: "IT & Vendor", progress: 40 },
      { id: "mock-10", kpiId: "it-kpi-4", code: "1.6", title: "Kiểm thử người dùng và đào tạo nhóm lập kế hoạch", deliverable: "Nhóm mua hàng sử dụng thành thạo", owner: "IT & Vendor", progress: 20 },
      { id: "mock-11", kpiId: "it-kpi-3", code: "2.3", title: "Đào tạo nhân viên kho sử dụng APP", deliverable: "100% nhân viên kho sử dụng thành thạo", owner: "IT & Vendor", progress: 80 },
      { id: "mock-12", kpiId: "it-kpi-3", code: "2.4", title: "Chạy và giám sát giai đoạn & nghiệm thu", deliverable: "Hệ thống App Kho golive hoàn thành", owner: "IT & Vendor", progress: 60 },
      { id: "mock-13", kpiId: "it-kpi-2", code: "3.3", title: "Triển khai ZNS gửi thông báo qua Zalo & cấu hình Email marketing, tự động gửi Email/SMS chăm sóc khách hàng", deliverable: "Luồng ZNS/Email/SMS chăm sóc khách hàng tự động hoạt động", owner: "IT & Vendor", progress: 80 },
      { id: "mock-14", kpiId: "it-kpi-2", code: "3.4", title: "Xây dựng hệ thống báo cáo đánh giá hiệu quả Chăm sóc Khách hàng", deliverable: "Báo cáo đánh giá hiệu quả CSKH hoạt động chính thức", owner: "IT & Vendor", progress: 40 },
      { id: "mock-15", kpiId: "it-kpi-5", code: "5.1", title: "Tìm phương án học, lộ trình tự học Machine Learning & đề xuất chi phí học tập", deliverable: "Bản đề xuất phương án và chi phí học tập hoàn thành", owner: "IT & Vendor", progress: 30 },
      { id: "mock-16", kpiId: "it-kpi-6", code: "4.2", title: "Thiết kế, cấu hình và triển khai 6 luồng automation tự động hóa do IT và team cùng phối hợp xác định", deliverable: "6 luồng automation vận hành chính thức", owner: "IT & Vendor", progress: 10 },
      { id: "mock-17", kpiId: "it-kpi-6", code: "4.3", title: "Soạn thảo tài liệu và chuẩn bị chương trình hướng dẫn sử dụng N8N", deliverable: "Bộ tài liệu hướng dẫn sử dụng N8N hoàn thành", owner: "IT & Vendor", progress: 10 }
    ],
    Q3: [
      { id: "mock-18", kpiId: "it-kpi-5", code: "5.2", title: "Tham gia khóa học Machine Learning ứng dụng & áp dụng vào dự án thực tế", deliverable: "Chứng chỉ hoàn thành khóa học và áp dụng mô hình dự báo", owner: "IT & Vendor", progress: 0 },
      { id: "mock-19", kpiId: "it-kpi-6", code: "4.4", title: "Tổ chức 3 lớp hướng dẫn thực hành về N8N cho nhân sự các phòng ban", deliverable: "3 lớp hướng dẫn hoàn thành & khảo sát đánh giá", owner: "IT & Vendor", progress: 0 }
    ],
    Q4: [
      { id: "mock-20", kpiId: "it-kpi-4", code: "1.7", title: "Vận hành chính thức & tối ưu hóa Forecast App", deliverable: "Hệ thống vận hành trơn tru", owner: "IT & Vendor", progress: 0 },
      { id: "mock-21", kpiId: "it-kpi-3", code: "2.5", title: "Nghiệm thu tổng thể & tối ưu hiệu năng App Kho", deliverable: "Tỷ lệ quét tem lỗi < 0.1%", owner: "IT & Vendor", progress: 0 },
      { id: "mock-22", kpiId: "it-kpi-2", code: "3.5", title: "Đánh giá cổng đặt hàng CRM NPP", deliverable: "Bản báo cáo đánh giá sự hài lòng NPP", owner: "IT & Vendor", progress: 0 },
      { id: "mock-23", kpiId: "it-kpi-6", code: "4.5", title: "Đánh giá & nâng cấp các luồng Automation nội bộ", deliverable: "Các luồng tự động hóa chạy ổn định", owner: "IT & Vendor", progress: 0 },
      { id: "mock-24", kpiId: "it-kpi-5", code: "5.3", title: "Tổng kết ứng dụng Machine Learning", deliverable: "Bản báo cáo ứng dụng ML năm 2026", owner: "IT & Vendor", progress: 0 }
    ]
  }
};

interface BscDashboardProps {
  searchQuery?: string;
  presentationMode?: boolean;
  setPresentationMode?: (val: boolean) => void;
  exportPdfTrigger?: number | { count: number; pageSize: "A4_LANDSCAPE" | "A4_PORTRAIT" | "A3_PORTRAIT" | "A2_PORTRAIT" | "AUTO_FIT" };
  exportPptxTrigger?: number;
  initialView?: "scorecard" | "map";
}

export const BscInteractiveDashboard = ({
  searchQuery = "",
  presentationMode = false,
  setPresentationMode = () => {},
  exportPdfTrigger = 0,
  exportPptxTrigger = 0,
  initialView
}: BscDashboardProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // State filters
  const [activeView, setActiveView] = useState<"scorecard" | "map">(initialView || "scorecard");
  const [isAddKpiOpen, setIsAddKpiOpen] = useState(false);

  useEffect(() => {
    if (initialView) {
      setActiveView(initialView);
    }
  }, [initialView]);
  const [selectedDept, setSelectedDept] = useState<"IT" | "CTY">("IT");
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Q2");

  // Presentation / Fullscreen mode state (for 60-inch TVs)
// presentationMode passed from props

  // State local lists & settings
  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);
  const [localTasks, setLocalTasks] = useState<any[]>([]);

  useEffect(() => {
    if (!reports) return;
    
    // Map current period tasks
    let dbTasks: any[] = [];
    const qNum = parseInt(selectedPeriod.replace("Q", ""));
    
    if (selectedPeriod === "YEAR") {
      reports.forEach(r => {
        if (r.department_id === selectedDept && r.tasks) {
          dbTasks.push(...r.tasks);
        }
      });
    } else if (selectedPeriod === "H1") {
      reports.forEach(r => {
        if (r.department_id === selectedDept && (r.quarter === 1 || r.quarter === 2) && r.tasks) {
          dbTasks.push(...r.tasks);
        }
      });
    } else if (selectedPeriod === "H2") {
      reports.forEach(r => {
        if (r.department_id === selectedDept && (r.quarter === 3 || r.quarter === 4) && r.tasks) {
          dbTasks.push(...r.tasks);
        }
      });
    } else {
      const activeReport = reports.find(r => r.department_id === selectedDept && r.quarter === qNum);
      dbTasks = activeReport?.tasks || [];
    }

    const mappedTasks = dbTasks.map(t => {
      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";
      let taskKpiId = t.kpiId || "";
      if (!taskKpiId && code) {
        if (selectedDept === "IT") {
          if (code.startsWith("1.")) taskKpiId = "it-kpi-4";
          else if (code.startsWith("2.")) taskKpiId = "it-kpi-3";
          else if (code.startsWith("3.")) taskKpiId = "it-kpi-2";
          else if (code.startsWith("4.")) taskKpiId = "it-kpi-6";
          else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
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
          else if (code.startsWith("10.")) taskKpiId = "cty-kpi-10";
          else if (code.startsWith("11.")) taskKpiId = "cty-kpi-11";
          else if (code.startsWith("12.")) taskKpiId = "cty-kpi-12";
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
        let taskKpiId = "";
        if (code) {
          if (code.startsWith("1.")) taskKpiId = "it-kpi-4";
          else if (code.startsWith("2.")) taskKpiId = "it-kpi-3";
          else if (code.startsWith("3.")) taskKpiId = "it-kpi-2";
          else if (code.startsWith("4.")) taskKpiId = "it-kpi-6";
          else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
        }
        return {
          id: t.id,
          title: t.title,
          description: t.deliverable,
          progress: t.progress,
          kpiId: taskKpiId
        };
      });
      setLocalTasks(mockMapped);
    } else {
      setLocalTasks(mappedTasks);
    }
  }, [reports, selectedDept, selectedPeriod, selectedYear]);
  const [manualScores, setManualScores] = useState<Record<string, { actual: number | null; comment: string }>>({
    "it-kpi-5": { actual: null, comment: "" }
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
    const triggerCount = typeof exportPdfTrigger === "number" ? exportPdfTrigger : exportPdfTrigger?.count;
    const pageSize = typeof exportPdfTrigger === "number" ? "A4_LANDSCAPE" : exportPdfTrigger?.pageSize;
    
    if (triggerCount > 0 && dashboardRef.current) {
      exportToPdf(
        dashboardRef.current, 
        `ban-do-bsc-kpi-it-${selectedYear}-${selectedPeriod}.pdf`, 
        `${selectedDept} - ${selectedPeriod} ${selectedYear}`,
        pageSize as any
      );
    }
  }, [exportPdfTrigger]);

  // Listen to parent PPTX export trigger
  useEffect(() => {
    if (exportPptxTrigger > 0) {
      const runPptxExport = async () => {
        const bscScore = scorecardResult.bscTotalScore;
        const kpiTotal = scorecardResult.items.length;
        const kpiAchieved = scorecardResult.items.filter((k: any) => k.status === "achieved").length;
        const kpiWarning = scorecardResult.items.filter((k: any) => k.status === "warning").length;
        const kpiMissed = scorecardResult.items.filter((k: any) => k.status === "missed").length;
        
        const budgetPlanValue = budgetData ? (budgetData.totalPlanned / 1000000).toFixed(1) : "0";
        const budgetActualValue = budgetData ? (budgetData.actualSpent / 1000000).toFixed(1) : "0";
        const budgetUsedPercent = budgetData ? (budgetData.actualSpent / (budgetData.totalPlanned || 1)) * 100 : 0;
        
        const tasksDone = scorecardResult.completedTasks;
        const tasksTotal = scorecardResult.totalTasks;
        const taskCompletionPercent = scorecardResult.avgTaskProgress;

        const exportData: ExportReportData = {
          title: `Báo cáo Quý — BSC & KPI Phòng IT`,
          subtitle: `Bản đồ & Bảng điểm BSC mục tiêu phòng IT`,
          department: "Phòng IT",
          year: parseInt(selectedYear),
          period: selectedPeriod,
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
            kpiMissed: kpiMissed
          },
          kpis: scorecardResult.items.map((k: any) => ({
            code: k.code || k.id,
            title: k.objective || k.title,
            weight: k.weight || 0,
            target: k.target || "100%",
            progress: Math.round(k.pct) || 0,
            score: k.score || 0,
            status: k.status || "missed"
          })),
          budgetItems: budgetData ? budgetData.items.map((item: any) => ({
            name: item.name,
            budget: Math.round(item.planned / 1000000),
            actual: Math.round(item.spent / 1000000)
          })) : []
        };
        
        await exportToPptx(exportData, `ban-do-bsc-kpi-it-${selectedYear}-${selectedPeriod}.pptx`);
      };
      runPptxExport();
    }
  }, [exportPptxTrigger]);
  // Lightbox Modal state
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

  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number, kpiId?: string) => {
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
    const target = parseFloat(formData.get("target") as string || "0");
    const weightVal = parseFloat(formData.get("weight") as string || "0") / 100;
    const formula = formData.get("formula") as string || "";
    const unit = formData.get("unit") as string || "";
    const responsibility = formData.get("responsibility") as string || "";
    const notes = formData.get("notes") as string || "";

    const newKpiId = `${selectedDept.toLowerCase()}-kpi-${Date.now()}`;
    const newKpi = {
      id: newKpiId,
      perspective,
      stt: (configData?.definitions?.[selectedDept]?.length || FALLBACK_KPI_DEFINITIONS[selectedDept]?.length || 0) + 1,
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
      evidence: []
    };

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDeptKpis = [...(currentDefs[selectedDept] || []), newKpi];
      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      setIsAddKpiOpen(false);
      toast({
        title: "Thêm thành công",
        description: `Chỉ số KPI "${objective}" đã được tạo.`,
        variant: "default"
      });
    } catch (err: any) {
      console.error("Add KPI error:", err);
      toast({
        title: "Lỗi thêm mới",
        description: err.message || "Không thể lưu chỉ số KPI mới.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteKpi = async (kpiId: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa chỉ số KPI này? Hành động này không thể hoàn tác.")) return;

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDeptKpis = (currentDefs[selectedDept] || []).filter((k: any) => k.id !== kpiId);
      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      toast({
        title: "Xóa thành công",
        description: "Chỉ số KPI đã được loại bỏ.",
        variant: "default"
      });
    } catch (err: any) {
      console.error("Delete KPI error:", err);
      toast({
        title: "Lỗi xóa KPI",
        description: err.message || "Không thể xóa chỉ số KPI này.",
        variant: "destructive"
      });
    }
  };

  const handleEditSave = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;

    try {
      let finalSrc = lightboxEvidences[activeEvIdx].src;

      if (editFile) {
        const fileExt = editFile.name.split('.').pop();
        const fileName = `${lightboxKpiId}-${Date.now()}.${fileExt}`;
        const filePath = `evidence/${fileName}`;

        const { data, error } = await supabase.storage
          .from('company-documents')
          .upload(filePath, editFile, { cacheControl: '3600', upsert: true });

        if (data && !error) {
          const { data: publicUrlData } = supabase.storage
            .from('company-documents')
            .getPublicUrl(filePath);
          finalSrc = publicUrlData.publicUrl;
        } else {
          console.warn("Storage upload failed, falling back to Base64:", error?.message);
          finalSrc = await convertToBase64(editFile);
        }
      }

      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDefinitions = { ...currentDefs };

      updatedDefinitions[selectedDept] = updatedDefinitions[selectedDept].map((k: any) => {
        if (k.id === lightboxKpiId) {
          const updatedEv = (k.evidence || []).map((ev: any, idx: number) => {
            if (idx === activeEvIdx) {
              return {
                ...ev,
                src: finalSrc,
                caption: editCaption.trim() || ev.caption,
                date: new Date().toLocaleDateString("vi-VN"),
                author: profile?.full_name || profile?.email || ev.author
              };
            }
            return ev;
          });
          return { ...k, evidence: updatedEv };
        }
        return k;
      });

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });

      const updatedEvList = [...lightboxEvidences];
      updatedEvList[activeEvIdx] = {
        ...updatedEvList[activeEvIdx],
        src: finalSrc,
        caption: editCaption.trim(),
        date: new Date().toLocaleDateString("vi-VN"),
        author: profile?.full_name || profile?.email || updatedEvList[activeEvIdx].author
      };
      setLightboxEvidences(updatedEvList);
      setIsEditingEvidence(false);
      setEditFile(null);
      setEditPreview(null);

      toast({
        title: "Cập nhật thành công",
        description: "Thông tin minh chứng đã được chỉnh sửa.",
        variant: "default"
      });
    } catch (err: any) {
      console.error("Save edit evidence error:", err);
      toast({
        title: "Lỗi chỉnh sửa",
        description: err.message || "Không thể lưu chỉnh sửa minh chứng.",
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
  };

  const handleEvidenceEditPrompt = async () => {
    if (!lightboxKpiId || lightboxEvidences.length === 0) return;
    
    const ev = lightboxEvidences[activeEvIdx];
    const newCaption = prompt("Nhập mô tả/chú thích mới cho ảnh minh chứng:", ev.caption);
    if (newCaption === null) return;
    
    const newAuthor = prompt("Nhập tên người thực hiện/cập nhật mới:", ev.author || profile?.full_name || "");
    if (newAuthor === null) return;

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDefinitions = { ...currentDefs };

      updatedDefinitions[selectedDept] = updatedDefinitions[selectedDept].map((k: any) => {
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

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });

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

  // 1. QUERY: Fetch dynamic KPI definitions and mappings from app_config (Database driven)
  const { data: configData } = useQuery({
    queryKey: ["bsc-app-config"],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value")
        .in("key", ["bsc.kpis.definitions", "bsc.strategic.mappings"]);
        
      if (error || !data) return null;
      
      const definitionsStr = data.find(item => item.key === "bsc.kpis.definitions")?.value;
      const mappingsStr = data.find(item => item.key === "bsc.strategic.mappings")?.value;
      
      return {
        definitions: definitionsStr ? JSON.parse(definitionsStr) : null,
        mappings: mappingsStr ? JSON.parse(mappingsStr) : null
      };
    }
  });

  // Resolve KPIs and Mappings dynamically
  const activeKpis = configData?.definitions?.[selectedDept] || FALLBACK_KPI_DEFINITIONS[selectedDept];
  const activeMappings = configData?.mappings || FALLBACK_STRATEGIC_MAPPINGS;

  // 2. QUERY: Fetch all reports for the selected year (IT and CTY)
  const { data: reports } = useQuery({
    queryKey: ["bod-reports", selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bod_quarterly_reports")
        .select(`
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `)
        .in("department_id", ["IT", "CTY"])
        .eq("year", parseInt(selectedYear));
      
      if (error) throw error;
      return data || [];
    }
  });

  // 3. QUERY: Fetch dynamic IT budget details from DB
  // 3. QUERY: Fetch dynamic IT budget details from DB
  const { data: budgetData } = useQuery({
    queryKey: ["bsc-budget-summary", selectedYear, selectedPeriod],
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
      let warnings = [] as any[];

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

      const overspent = Math.max(0, actualSpent - totalPlanned);

      return {
        totalPlanned,
        actualSpent,
        overspent,
        items: itemsList.length > 0 ? itemsList : [
          { name: "Chi phi IT van hanh (uoc tinh)", planned: totalPlanned, spent: actualSpent }
        ],
        warnings: []
      };
    }
  });

  // Calculate scores & RAG status
  const calculateScorecard = () => {
    let bscTotal = 0;
    let sumPct = 0;
    let validCount = 0;
    let completedTasks = 0;
    let totalTasks = 0;

    const items = activeKpis.map((kpi: any) => {
      const kpiTasks = localTasks.filter(t => t.kpiId === kpi.id);
      let pct: number | null = null;

      if (selectedDept === "CTY") {
        // Resolve company KPIs dynamically from IT KPI progress if they are linked
        const getItProgress = (id: string) => {
          const itKpiTasks = localTasks.filter(t => t.kpiId === id);
          if (id === "it-kpi-1") {
            const overspentRate = budgetData ? (budgetData.overspent / (budgetData.totalPlanned || 1)) : 0;
            const isOk = overspentRate <= 0.05;
            let calculatedPct = 50; // Q2 default
            if (selectedPeriod === "Q1") calculatedPct = 25;
            else if (selectedPeriod === "Q3") calculatedPct = 75;
            else if (selectedPeriod === "Q4") calculatedPct = 100;
            return isOk ? calculatedPct : 0;
          }
          if (itKpiTasks.length > 0) {
            const allPlanned = itKpiTasks.every(t => t.progress === 0);
            if (allPlanned) return 0;
            return itKpiTasks.reduce((acc, t) => acc + t.progress, 0) / itKpiTasks.length;
          }
          // Default fallbacks for IT KPIs if no tasks are loaded
          const defaultPcts: Record<string, number> = {
            "it-kpi-1": 50,
            "it-kpi-2": 88,
            "it-kpi-3": 88,
            "it-kpi-4": 100,
            "it-kpi-5": 100,
            "it-kpi-6": 100
          };
          return defaultPcts[id] || 100;
        };

        if (kpi.id === "cty-kpi-2") {
          pct = getItProgress("it-kpi-1");
        } else if (kpi.id === "cty-kpi-5") {
          pct = getItProgress("it-kpi-2");
        } else if (kpi.id === "cty-kpi-7") {
          pct = getItProgress("it-kpi-3");
        } else if (kpi.id === "cty-kpi-8") {
          pct = getItProgress("it-kpi-2");
        } else if (kpi.id === "cty-kpi-9") {
          pct = getItProgress("it-kpi-6");
        } else if (kpi.id === "cty-kpi-11") {
          pct = (getItProgress("it-kpi-2") + getItProgress("it-kpi-3") + getItProgress("it-kpi-4")) / 3;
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
            // Fallback default CTY percentages
            const defaultCtyPcts: Record<string, number> = {
              "cty-kpi-1": 92,
              "cty-kpi-3": 80,
              "cty-kpi-4": 100,
              "cty-kpi-6": 50,
              "cty-kpi-10": 60,
              "cty-kpi-12": 90
            };
            pct = defaultCtyPcts[kpi.id] !== undefined ? defaultCtyPcts[kpi.id] : 0;
          }
        }
      } else if (kpi.id === "it-kpi-1" && selectedDept === "IT") {
        const planned = budgetData?.totalPlanned || 1;
        const spent = budgetData?.actualSpent || 0;
        const overspent = Math.max(0, spent - planned);
        const overspentRate = overspent / planned;
        const isOk = overspentRate <= 0.05;
        
        let calculatedPct = 50; // Q2 default
        if (selectedPeriod === "Q1") calculatedPct = 25;
        else if (selectedPeriod === "Q3") calculatedPct = 75;
        else if (selectedPeriod === "Q4" || selectedPeriod === "H2" || selectedPeriod === "YEAR") calculatedPct = 100;
        
        pct = isOk ? calculatedPct : 0;
      } else if (kpiTasks.length > 0) {
        // If all tasks for this KPI have progress 0 (future plan), we treat it as plan (pct = 0)
        const allPlanned = kpiTasks.every(t => t.progress === 0);
        if (allPlanned) {
          pct = 0;
        } else {
          const sum = kpiTasks.reduce((acc, t) => acc + t.progress, 0);
          pct = sum / kpiTasks.length;
        }
        totalTasks += kpiTasks.length;
        completedTasks += kpiTasks.filter(t => t.progress === 100).length;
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

      let achievementRate = pct || 0;

      const score = pct !== null ? (pct * kpi.weight) : 0;
      if (pct !== null) {
        bscTotal += score;
        sumPct += achievementRate;
        validCount++;
      }

      return {
        ...kpi,
        pct,
        score
      };
    });

    let ragLabel = "Chưa bắt đầu";
    let ragColorClass = "text-slate-555 bg-slate-50 border-slate-200";
    let ragDotClass = "bg-slate-400";
    
    if (validCount > 0) {
      if (bscTotal >= 75) {
        ragLabel = "Đạt yêu cầu";
        ragColorClass = "text-emerald-700 bg-emerald-50 border-emerald-200/50";
        ragDotClass = "bg-emerald-500 shadow-sm animate-pulse";
      } else if (bscTotal >= 50) {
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
      avgTaskProgress: totalTasks > 0 ? Math.round(localTasks.reduce((acc, t) => acc + t.progress, 0) / totalTasks) : 0,
      completedTasks,
      totalTasks,
      ragLabel,
      ragColorClass,
      ragDotClass
    };
  };

  const scorecardResult = calculateScorecard();

  const getStrategicKpiProgress = (kpiId: string, dept: "IT" | "CTY") => {
    let dbTasks: any[] = [];
    const qNum = parseInt(selectedPeriod.replace("Q", ""));
    
    if (selectedPeriod === "YEAR") {
      if (reports && reports.length > 0) {
        reports.forEach(r => {
          if (r.department_id === dept && r.tasks && r.tasks.length > 0) {
            dbTasks.push(...r.tasks);
          }
        });
      }
    } else if (selectedPeriod === "H1") {
      if (reports && reports.length > 0) {
        reports.forEach(r => {
          if (r.department_id === dept && (r.quarter === 1 || r.quarter === 2) && r.tasks && r.tasks.length > 0) {
            dbTasks.push(...r.tasks);
          }
        });
      }
    } else if (selectedPeriod === "H2") {
      if (reports && reports.length > 0) {
        reports.forEach(r => {
          if (r.department_id === dept && (r.quarter === 3 || r.quarter === 4) && r.tasks && r.tasks.length > 0) {
            dbTasks.push(...r.tasks);
          }
        });
      }
    } else {
      const activeReport = reports?.find(r => r.department_id === dept && r.quarter === qNum);
      dbTasks = activeReport?.tasks || [];
    }

    const mappedTasks = dbTasks.map(t => {
      const match = t.title.match(/^(\d+\.\d+)/);
      const code = match ? match[1] : "";
      let taskKpiId = t.kpiId || "";
      if (!taskKpiId && code) {
        if (dept === "IT") {
          if (code.startsWith("1.")) taskKpiId = "it-kpi-4";
          else if (code.startsWith("2.")) taskKpiId = "it-kpi-3";
          else if (code.startsWith("3.")) taskKpiId = "it-kpi-2";
          else if (code.startsWith("4.")) taskKpiId = "it-kpi-6";
          else if (code.startsWith("5.")) taskKpiId = "it-kpi-5";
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
          else if (code.startsWith("10.")) taskKpiId = "cty-kpi-10";
          else if (code.startsWith("11.")) taskKpiId = "cty-kpi-11";
          else if (code.startsWith("12.")) taskKpiId = "cty-kpi-12";
        }
      }
      return { ...t, kpiId: taskKpiId };
    });

    const kpiTasks = mappedTasks.filter(t => t.kpiId === kpiId);
    
    if (kpiId === "it-kpi-1" && dept === "IT") {
      let periodRatio = 1.0;
      if (selectedPeriod === "Q1") periodRatio = 0.25;
      else if (selectedPeriod === "Q2" || selectedPeriod === "H1") periodRatio = 0.50;
      else if (selectedPeriod === "Q3") periodRatio = 0.75;
      
      const overspentRate = budgetData ? (budgetData.overspent / (budgetData.totalPlanned || 1)) : 0;
      return overspentRate <= 0.05 ? (periodRatio * 100) : 0;
    }

    if (kpiTasks.length > 0) {
      const sum = kpiTasks.reduce((acc, t) => acc + (t.progress || 0), 0);
      return sum / kpiTasks.length;
    }

    if (selectedPeriod === "Q1" || selectedPeriod === "Q2" || selectedPeriod === "H1") {
      const defaultPcts: Record<string, number> = {
        "cty-kpi-1": 92,
        "cty-kpi-2": 100,
        "cty-kpi-3": 80,
        "cty-kpi-4": 100,
        "cty-kpi-5": 70,
        "cty-kpi-6": 50,
        "cty-kpi-7": 98,
        "cty-kpi-8": 100,
        "cty-kpi-9": 100,
        "cty-kpi-10": 60,
        "cty-kpi-11": 80,
        "cty-kpi-12": 90
      };
      if (dept === "CTY") return defaultPcts[kpiId] || 0;
      return 100;
    }
    
    return 0;
  };

  const KPI_CONTRIBUTIONS: Record<string, { label: string; details: string }> = {
    "it-kpi-1": {
      label: "Đóng góp gián tiếp vào CTY-2 (Tăng lợi nhuận)",
      details: "Tối ưu ngân sách vận hành của phòng IT dưới 5% sai số."
    },
    "it-kpi-2": {
      label: "Đóng góp 100% CTY-8 (CRM) & 20% CTY-11 (Dự án lớn)",
      details: "Quyết định 100% chỉ số CRM và đóng góp 1 dự án lớn cho Công ty."
    },
    "it-kpi-3": {
      label: "Đóng góp 100% CTY-7 (Logistics) & 20% CTY-11 (Dự án lớn)",
      details: "Đảm bảo chất lượng giao hàng nhà máy và đóng góp 1 dự án lớn."
    },
    "it-kpi-4": {
      label: "Đóng góp 20% CTY-11 (Dự án lớn)",
      details: "Hoàn thành 1 dự án Machine Learning dự báo mua hàng."
    },
    "it-kpi-5": {
      label: "Hỗ trợ gián tiếp CTY-11 thông qua IT-4",
      details: "Đào tạo kỹ năng R&D để phát triển thành công thuật toán ML."
    },
    "it-kpi-6": {
      label: "Đóng góp 100% CTY-9 (Tự động hóa quy trình)",
      details: "Đào tạo N8N & triển khai 6 luồng tự động hóa cho doanh nghiệp."
    }
  };

  const getKpiContributionProgress = (kpiId: string, currentProgress: number) => {
    if (kpiId === "it-kpi-1") {
      return `${Math.round(currentProgress)}% đóng góp hiệu quả chi phí`;
    }
    if (kpiId === "it-kpi-2") {
      const cty8Contribution = currentProgress;
      const cty11Contribution = currentProgress * 0.2;
      return `Đóng góp thực tế: ${Math.round(cty8Contribution)}% vào CTY-8 & ${cty11Contribution.toFixed(1)}% vào CTY-11`;
    }
    if (kpiId === "it-kpi-3") {
      const cty7Contribution = currentProgress;
      const cty11Contribution = currentProgress * 0.2;
      return `Đóng góp thực tế: ${Math.round(cty7Contribution)}% vào CTY-7 & ${cty11Contribution.toFixed(1)}% vào CTY-11`;
    }
    if (kpiId === "it-kpi-4") {
      const cty11Contribution = currentProgress * 0.2;
      return `Đóng góp thực tế: ${cty11Contribution.toFixed(1)}% vào CTY-11 (Dự án lớn)`;
    }
    if (kpiId === "it-kpi-5") {
      const supportValue = currentProgress;
      return `Hỗ trợ R&D: ${Math.round(supportValue)}% năng lực thuật toán`;
    }
    if (kpiId === "it-kpi-6") {
      const cty9Contribution = currentProgress;
      return `Đóng góp thực tế: ${Math.round(cty9Contribution)}% vào CTY-9 (Automation)`;
    }
    return "";
  };

  const getCompanyKpiContributors = (ctyKpiId: string) => {
    if (ctyKpiId === "cty-kpi-2") return "Nhận đóng góp: IT-1 (Kiểm soát chi phí)";
    if (ctyKpiId === "cty-kpi-5") return "Nhận đóng góp: IT-2 (CRM ZNS)";
    if (ctyKpiId === "cty-kpi-7") return "Nhận đóng góp: IT-3 (App Kho & LotNo)";
    if (ctyKpiId === "cty-kpi-8") return "Nhận đóng góp trực tiếp: IT-2 (CRM - 100%)";
    if (ctyKpiId === "cty-kpi-9") return "Nhận đóng góp trực tiếp: IT-6 (Automation - 100%)";
    if (ctyKpiId === "cty-kpi-11") return "Nhận đóng góp: IT-2, IT-3, IT-4 (Chiếm 3/5 dự án - 60%)";
    return null;
  };

  const getCompanyKpiReceivedProgress = (ctyKpiId: string) => {
    const getProgress = (id: string) => getStrategicKpiProgress(id, "IT");
    
    if (ctyKpiId === "cty-kpi-2") {
      return `Từ IT-1: ${Math.round(getProgress("it-kpi-1"))}% đóng góp`;
    }
    if (ctyKpiId === "cty-kpi-5") {
      return `Từ IT-2: ${Math.round(getProgress("it-kpi-2"))}% hỗ trợ`;
    }
    if (ctyKpiId === "cty-kpi-7") {
      return `Từ IT-3: ${Math.round(getProgress("it-kpi-3"))}% đạt`;
    }
    if (ctyKpiId === "cty-kpi-8") {
      return `Từ IT-2: Hoàn thành ${Math.round(getProgress("it-kpi-2"))}%`;
    }
    if (ctyKpiId === "cty-kpi-9") {
      return `Từ IT-6: Hoàn thành ${Math.round(getProgress("it-kpi-6"))}%`;
    }
    if (ctyKpiId === "cty-kpi-11") {
      const sum = (getProgress("it-kpi-2") + getProgress("it-kpi-3") + getProgress("it-kpi-4")) * 0.2;
      return `Tổng đóng góp từ IT: ${sum.toFixed(1)}% / 60%`;
    }
    return null;
  };

  const handleTaskProgressChange = (taskId: string, progress: number) => {
    setLocalTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, progress } : t)
    );
  };

  const syncMutation = useMutation({
    mutationFn: async () => {
      // Perform a full manual save of all local tasks
      for (const t of localTasks) {
        const dbStatus = t.progress === 100 ? "COMPLETED" : (t.progress > 0 ? "IN_PROGRESS" : "TODO");
        if (t.id.startsWith("mock-")) {
          let q = 1;
          const mtRecord = MOCK_TASKS.IT;
          if (mtRecord?.Q1?.some((m: any) => m.id === t.id)) q = 1;
          else if (mtRecord?.Q2?.some((m: any) => m.id === t.id)) q = 2;
          else if (mtRecord?.Q3?.some((m: any) => m.id === t.id)) q = 3;
          else if (mtRecord?.Q4?.some((m: any) => m.id === t.id)) q = 4;
          else {
            if (selectedPeriod === "Q1") q = 1;
            else if (selectedPeriod === "Q2" || selectedPeriod === "H1") q = 2;
            else if (selectedPeriod === "Q3") q = 3;
            else if (selectedPeriod === "Q4" || selectedPeriod === "H2" || selectedPeriod === "YEAR") q = 4;
          }
          
          const dept = t.kpiId?.startsWith("cty-") ? "CTY" : selectedDept;
          const cacheRep = reports?.find(r => r.quarter === q && r.department_id === dept);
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
                  manager_id: profile?.id || null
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
              status: dbStatus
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
      queryClient.invalidateQueries({ queryKey: ["bod-quarterly-dashboard-reports"] });
      toast({
        title: "Đã lưu tiến độ",
        description: "Tất cả tiến độ công việc đã được lưu và đồng bộ.",
        variant: "default"
      });
    },
    onError: (err: any) => {
      toast({
        title: "Lỗi lưu tiến độ",
        description: err.message || "Không thể lưu tiến độ công việc.",
        variant: "destructive"
      });
    }
  });

  const updateBudgetMutation = useMutation({
    mutationFn: async ({ planned, spent }: { planned: number; spent: number }) => {
      const { data: configRecord } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.budget.override")
        .maybeSingle();

      let currentVal: any = {};
      if (configRecord && configRecord.value) {
        currentVal = typeof configRecord.value === 'string' ? JSON.parse(configRecord.value) : configRecord.value;
      }

      if (!currentVal[selectedYear]) {
        currentVal[selectedYear] = {};
      }
      currentVal[selectedYear][selectedPeriod] = { planned, spent };

      const { error } = await supabase
        .from("app_config")
        .upsert({
          key: "bsc.budget.override",
          value: JSON.stringify(currentVal)
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bsc-budget-summary"] });
      queryClient.invalidateQueries({ queryKey: ["bod-dashboard-budget-summary"] });
      toast({
        title: "Lưu ngân sách thành công",
        description: "Thông tin ngân sách kế hoạch và thực chi đã được cập nhật.",
        variant: "default"
      });
    },
    onError: (err: any) => {
      toast({
        title: "Lỗi lưu ngân sách",
        description: err.message || "Không thể cập nhật ngân sách.",
        variant: "destructive"
      });
    }
  });

  const handleTaskProgressCommit = async (taskId: string, progress: number) => {
    // 1. Update local state immediately
    setLocalTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, progress } : t)
    );

    // 2. Perform background autosave
    try {
      const taskObj = localTasks.find(t => t.id === taskId);
      const isCty = taskObj?.kpiId?.startsWith("cty-");
      const section = isCty ? "CTY" : "IT";
      const dbStatus = progress === 100 ? "COMPLETED" : (progress > 0 ? "IN_PROGRESS" : "TODO");
      let activeRepId = taskObj?.report_id || "";

      if (taskId.startsWith("mock-")) {
        // Resolve quarter for mock task
        let q = 1;
        const mtRecord = MOCK_TASKS[section as "IT"|"CTY"];
        if (mtRecord?.Q1?.some((m: any) => m.id === taskId)) q = 1;
        else if (mtRecord?.Q2?.some((m: any) => m.id === taskId)) q = 2;
        else if (mtRecord?.Q3?.some((m: any) => m.id === taskId)) q = 3;
        else if (mtRecord?.Q4?.some((m: any) => m.id === taskId)) q = 4;
        else {
          if (selectedPeriod === "Q1") q = 1;
          else if (selectedPeriod === "Q2" || selectedPeriod === "H1") q = 2;
          else if (selectedPeriod === "Q3") q = 3;
          else if (selectedPeriod === "Q4" || selectedPeriod === "H2" || selectedPeriod === "YEAR") q = 4;
        }

        const dept = isCty ? "CTY" : selectedDept;
        const cacheRep = reports?.find(r => r.quarter === q && r.department_id === dept);
        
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
                manager_id: profile?.id || null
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
            status: dbStatus
          })
          .select("id")
          .single();
        if (insErr) throw insErr;
        
        if (newTask?.id) {
          setLocalTasks(prev => 
            prev.map(t => t.id === taskId ? { ...t, id: newTask.id, progress } : t)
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
          const allCompleted = currentTasks.every(task => task.progress === 100);
          await supabase
            .from("bod_quarterly_reports")
            .update({ status: allCompleted ? "COMPLETED" : "DRAFT" })
            .eq("id", activeRepId);
        }
      }

      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
      queryClient.invalidateQueries({ queryKey: ["bod-quarterly-dashboard-reports"] });
      
      toast({
        title: "Tự động lưu thành công",
        description: "Tiến độ công việc đã được cập nhật.",
        variant: "default",
        duration: 2000
      });
    } catch (err: any) {
      toast({
        title: "Lỗi tự động lưu",
        description: err.message || "Không thể tự động lưu tiến độ.",
        variant: "destructive"
      });
    }
  };

  const drawMapLines = () => {
    if (!mapContainerRef.current || activeView !== "map" || !selectedMapNode) {
      setMapPaths([]);
      return;
    }

    const containerRect = mapContainerRef.current.getBoundingClientRect();
    const isCtyNode = selectedMapNode.startsWith("cty-");
    const relation = activeMappings[selectedMapNode];

    if (!relation) return;

    const activePaths: any[] = [];
    const targets = relation.impacts || [];

    targets.forEach((targetId: string) => {
      const ctyId = isCtyNode ? selectedMapNode : targetId;
      const itId = isCtyNode ? targetId : selectedMapNode;

      const ctyEl = document.getElementById(`card-${ctyId}`);
      const itEl = document.getElementById(`card-${itId}`);

      if (ctyEl && itEl) {
        const ctyRect = ctyEl.getBoundingClientRect();
        const itRect = itEl.getBoundingClientRect();

        const x1 = ctyRect.right - containerRect.left;
        const y1 = ctyRect.top + ctyRect.height / 2 - containerRect.top;
        const x2 = itRect.left - containerRect.left;
        const y2 = itRect.top + itRect.height / 2 - containerRect.top;
        const midX = (x1 + x2) / 2;

        activePaths.push({
          d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
          active: true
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
    window.addEventListener("resize", drawMapLines);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("resize", drawMapLines);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [selectedMapNode, activeView, activeMappings]);

  const perspectives = ["Tài chính", "Khách hàng", "Quy trình nội bộ", "Học hỏi & Phát triển"];

  // TV View layout for BscInteractiveDashboard (Samsung 75-inch, 16:9 safe frame)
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

    return createPortal(
      <div className="fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode">
        <style>{`
          .tv-mode {
            font-size: 1.55vw !important;
          }
          @media (max-aspect-ratio: 16/9) {
            .tv-mode {
              font-size: 2.7vh !important;
            }
          }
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
                  ? "bg-accent text-white border-accent/20 hover:opacity-90" 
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
                <div className="grid grid-cols-2 gap-3.5">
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
                        <div className="flex items-center gap-5 shrink-0">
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
                              {kpi.pct !== null ? `${kpi.pct !== null && kpi.pct !== undefined ? `${Math.round(kpi.pct)}%` : "0%"}` : "N/A"}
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
      </div>,
      document.body
    );
  }

  return (
    <div ref={dashboardRef} className={`space-y-6 transition-all duration-300 min-h-screen bg-background p-6 rounded-2xl border border-border shadow-sm text-foreground ${
      presentationMode 
        ? "fixed inset-0 z-50 overflow-y-auto p-12 bg-background" 
        : ""
    }`}>
      
{/* Sticky Filter Bar (departmental and period filters) */}
      <div className="card-executive p-3.5 flex flex-wrap items-center justify-between gap-4 text-foreground bg-surface border border-border rounded-xl shadow-sm">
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
              <RefreshCw className={`h-3.5 w-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`} />
              {syncMutation.isPending ? "Đang lưu..." : "Lưu tiến độ"}
            </button>
          )}

          {activeView === "scorecard" && (
            <div className="flex items-center gap-1.5 text-left">
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Cấp báo cáo:</span>
              <select 
                value={selectedDept} 
                onChange={(e) => setSelectedDept(e.target.value as any)} 
                className="bg-surface text-foreground border border-input rounded-lg h-9 px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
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
              className="bg-surface text-foreground border border-input rounded-lg h-9 px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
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
              className="bg-surface text-foreground border border-input rounded-lg h-9 px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-accent font-semibold cursor-pointer shadow-sm"
            >
              <option value="Q1">Quý 1</option>
              <option value="Q2">Quý 2</option>
              <option value="H1">6 tháng đầu năm (H1)</option>
              <option value="Q3">Quý 3</option>
              <option value="Q4">Quý 4</option>
              <option value="H2">6 tháng cuối năm (H2)</option>
              <option value="YEAR">Cả năm</option>
            </select>
          </div>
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
                  <p className="eyebrow flex items-center gap-1">
                    Điểm tổng BSC
                    <HelpTooltip content="Tong diem BSC = Tong (% Dat * Trong so) cua tat ca cac KPI. Phan anh muc do hoan thanh chien luoc trong so." />
                  </p>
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
                  <p className="eyebrow flex items-center gap-1">
                    Trạng thái hoàn thành
                    <HelpTooltip content="Danh gia RAG theo Diem tong BSC: Dat yeu cau (>=75%), Canh bao (50%-74%), Chua dat (<50%)." />
                  </p>
                  <h3 className="text-xl font-bold mt-2 text-primary flex items-center gap-2 font-heading">
                    <span className={`h-2.5 w-2.5 rounded-full ${
                      scorecardResult.ragLabel === "Đạt yêu cầu" ? "bg-emerald-500" : 
                      scorecardResult.ragLabel === "Cảnh báo" ? "bg-amber-500" : "bg-rose-500"
                    }`} />
                    {scorecardResult.ragLabel}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-2 font-medium">Đánh giá theo điểm chiến lược BSC</p>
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
                  <p className="eyebrow flex items-center gap-1">
                    Tiến độ công việc
                    <HelpTooltip content="Ty le so dau viec con WBS da hoan thanh (tien do dat 100%) tren tong so dau viec." />
                  </p>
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

          {/* Grouped Collapsible Scorecard Cards */}
          <div className="space-y-6 text-left">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-primary flex items-center gap-2 font-heading">
                  <Activity className="h-4.5 w-4.5 text-accent" />
                  QUẢN LÝ KPI
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5 font-sans">
                  Danh sách chi tiết mục tiêu & chỉ số BSC · Nhóm theo ngữ cảnh · thu gọn / mở rộng · thêm hoặc xóa KPI
                </p>
              </div>
              <Button 
                onClick={() => setIsAddKpiOpen(true)}
                className="bg-primary hover:bg-primary/95 text-slate-100 font-heading text-xs px-3 h-8 shadow-sm rounded-lg flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm KPI
              </Button>
            </div>

            {perspectives.map((pers) => {
              const kpisInPers = scorecardResult.items.filter((k: any) => k.perspective === pers);
              if (kpisInPers.length === 0) return null;
              const totalWeight = kpisInPers.reduce((acc: number, curr: any) => acc + (curr.weight || 0), 0) * 100;

              const getPersStyles = (p: string) => {
                switch(p) {
                  case "Tài chính":
                    return {
                      border: "border-l-4 border-l-emerald-500 border-y-border border-r-border",
                      bg: "bg-emerald-500/[0.04] dark:bg-emerald-500/[0.02]",
                      text: "text-emerald-650 dark:text-emerald-400"
                    };
                  case "Khách hàng":
                    return {
                      border: "border-l-4 border-l-sky-500 border-y-border border-r-border",
                      bg: "bg-sky-500/[0.04] dark:bg-sky-500/[0.02]",
                      text: "text-sky-650 dark:text-sky-400"
                    };
                  case "Quy trình nội bộ":
                    return {
                      border: "border-l-4 border-l-violet-500 border-y-border border-r-border",
                      bg: "bg-violet-500/[0.04] dark:bg-violet-500/[0.02]",
                      text: "text-violet-650 dark:text-violet-400"
                    };
                  default: // Học hỏi & Phát triển
                    return {
                      border: "border-l-4 border-l-amber-500 border-y-border border-r-border",
                      bg: "bg-amber-500/[0.04] dark:bg-amber-500/[0.02]",
                      text: "text-amber-650 dark:text-amber-400"
                    };
                }
              };
              const style = getPersStyles(pers);

              return (
                <div key={pers} className="space-y-3">
                  <div className={`border rounded-xl px-5 py-3.5 flex items-center justify-between shadow-sm transition-all ${style.border} ${style.bg}`}>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-black tracking-wider uppercase font-heading ${style.text}`}>
                        Ngữ cảnh: {pers.toUpperCase()}
                      </span>
                      <span className="text-xs text-muted-foreground font-bold font-sans">
                        · {kpisInPers.length} chỉ số · Tổng tỷ trọng: {totalWeight.toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {kpisInPers.map((kpi: any) => {
                      const isExpanded = expandedKpi === kpi.id;
                      const hasTasks = selectedDept === "IT" && localTasks.some(t => t.kpiId === kpi.id);
                      const kpiTasks = localTasks.filter(t => t.kpiId === kpi.id);
                      return (
                        <div key={kpi.id} className="bg-surface border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden text-left font-sans">
                          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                            
                            {/* Left section: Collapse toggle, Code and Title */}
                            <div className="flex items-start space-x-3 flex-1 min-w-0">
                              <button 
                                type="button"
                                onClick={() => setExpandedKpi(isExpanded ? null : kpi.id)}
                                className="mt-1 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                              >
                                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                              </button>
                              
                              <div className="flex-1 text-left min-w-0">
                                <div className="flex items-center flex-wrap gap-2">
                                  {/* Code badge */}
                                  <span 
                                    className="bg-slate-900 text-slate-100 font-extrabold text-xs px-2.5 py-1 rounded-full uppercase tracking-wider font-heading shrink-0 text-white-force"
                                  >
                                    {kpi.code || kpi.id.replace("it-kpi-", "IT-").toUpperCase()}
                                  </span>
                                  
                                  {/* Title */}
                                  <h4 className="font-extrabold text-base text-primary font-heading truncate">
                                    {kpi.objective}
                                  </h4>

                                  {/* Weight Badge */}
                                  <span className="bg-slate-100 text-slate-600 font-bold text-[10px] px-2.5 py-0.5 rounded-full shrink-0">
                                    Tỷ trọng {(kpi.weight * 100).toFixed(0)}%
                                  </span>
                                </div>
                                
                                {/* Description */}
                                <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed font-semibold font-sans">
                                  {kpi.name}
                                </p>

                                {/* Metadata Row for easy reference during presentation */}
                                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-400 font-sans font-medium">
                                  <span>Đơn vị tính: <strong className="text-slate-600 dark:text-slate-300">{kpi.unit}</strong></span>
                                  <span>Công thức: <strong className="text-slate-600 dark:text-slate-300">{kpi.formula}</strong></span>
                                  <span>Trách nhiệm: <strong className="text-slate-600 dark:text-slate-300">{kpi.responsibility || "IT"}</strong></span>
                                  {kpi.notes && (
                                    <span className="truncate max-w-[320px] lg:max-w-[450px]" title={kpi.notes}>
                                      Ghi chú: <strong className="text-slate-600 dark:text-slate-300">{kpi.notes.replace(/\n/g, " | ")}</strong>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Right section: Columns of data */}
                            <div className="flex flex-wrap items-center gap-6 xl:gap-8 text-xs shrink-0 font-heading">
                              
                              {/* Chỉ tiêu */}
                              <div className="text-center min-w-20">
                                <span className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">Chỉ tiêu</span>
                                <span className="font-extrabold text-slate-700 mt-1 block">{kpi.targetText}</span>
                              </div>

                              {/* Tiến độ thực tế & bar */}
                              <div className="text-left w-48 font-sans">
                                <span className="text-xs text-muted-foreground block font-bold uppercase tracking-wider font-heading">Tiến độ</span>
                                <div className="mt-1.5 space-y-1">
                                  <div className="text-xs font-bold text-slate-700 truncate">
                                    {kpi.id === "it-kpi-1" && selectedDept === "IT" ? (
                                      (() => {
                                        const planned = budgetData?.totalPlanned || 1;
                                        const spent = budgetData?.actualSpent || 0;
                                        let effText = "";
                                        if (spent <= planned) {
                                          const savedRate = ((planned - spent) / planned) * 100;
                                          effText = savedRate > 0 ? ` (Tiết kiệm ${savedRate.toFixed(1)}%)` : " (Đạt dự toán)";
                                        } else {
                                          const overspentRate = ((spent - planned) / planned) * 100;
                                          effText = ` (Vượt dự toán ${overspentRate.toFixed(1)}%)`;
                                        }
                                        return `Thực chi: ${(spent / 1000000).toFixed(1)}M / ${(planned / 1000000).toFixed(1)}M${effText}`;
                                      })()
                                    ) : kpiTasks.length > 0 ? (
                                      `${kpiTasks.filter((t: any) => t.progress === 100).length}/${kpiTasks.length} nhiệm vụ hoàn thành`
                                    ) : (
                                      kpi.pct !== null && kpi.pct !== undefined ? `Đạt ${kpi.pct.toFixed(0)}%` : "Chưa bắt đầu"
                                    )}
                                  </div>
                                  <Progress 
                                    value={kpi.pct || 0} 
                                    className={`h-1.5 bg-muted rounded-full ${
                                      kpi.pct >= 95 ? "[&>div]:bg-emerald-500" :
                                      kpi.pct >= 80 ? "[&>div]:bg-amber-500" : "[&>div]:bg-rose-500"
                                    }`}
                                  />
                                </div>
                              </div>

                              {/* % Đạt */}
                              <div className="text-center min-w-16">
                                <span className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">% Đạt</span>
                                <span className={`font-black mt-1 block text-2xl ${
                                  kpi.pct >= 95 ? "text-emerald-600" :
                                  kpi.pct >= 80 ? "text-amber-500" : "text-rose-500"
                                }`}>
                                  {kpi.pct !== null && kpi.pct !== undefined ? `${Math.round(kpi.pct)}%` : "0%"}
                                </span>
                              </div>

                              {/* Kết quả */}
                              {selectedDept === "IT" && (
                                <div className="text-left w-72 lg:w-96 font-sans">
                                  <span className="text-xs text-muted-foreground block font-bold uppercase tracking-wider font-heading">Kết quả</span>
                                  <div className="mt-1.5 space-y-1 max-h-[85px] overflow-y-auto pr-1">
                                    {(() => {
                                      const results = getKpiQuarterlyResults(kpi.id, selectedPeriod);
                                      if (results.length === 0) {
                                        return <span className="text-[10px] text-slate-400 italic">Chưa có kết quả ghi nhận</span>;
                                      }
                                      return results.map((res, idx) => {
                                        const isHeader = res.trim().startsWith("Quý ");
                                        if (isHeader) {
                                          return (
                                            <div key={idx} className="text-[10px] text-accent font-bold mt-1.5 first:mt-0 font-heading">
                                              {res.trim()}
                                            </div>
                                          );
                                        }
                                        return (
                                          <div key={idx} className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold flex items-start gap-1 leading-normal pl-2">
                                            <span className="text-accent shrink-0 select-none">•</span>
                                            <span>{res.trim()}</span>
                                          </div>
                                        );
                                      });
                                    })()}
                                  </div>
                                </div>
                              )}

                              {/* Điểm quy đổi */}
                              <div className="text-center min-w-16">
                                <span className="text-[10px] text-muted-foreground flex items-center justify-center gap-0.5 font-bold uppercase tracking-wider">
                                  Điểm
                                  <HelpTooltip content="Diem quy doi = % Dat * Trong so KPI. Diem nay cong don truc tiep vao Diem tong BSC." className="h-2.5 w-2.5" />
                                </span>
                                <span className="font-black text-amber-500 mt-1 block">{(kpi.score).toFixed(2)}%</span>
                              </div>

                              {/* Actions */}
                              <div className="text-center min-w-10">
                                <span className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">Thao tác</span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteKpi(kpi.id)}
                                  className="mt-1 text-rose-500 hover:text-rose-700 cursor-pointer p-1 rounded hover:bg-rose-50 transition-colors"
                                >
                                  <Trash2 className="h-4.5 w-4.5" />
                                </button>
                              </div>

                            </div>
                          </div>

                          {/* Expanded evidence and tasks section */}
                          {isExpanded && (
                            <div className="mt-5 pt-5 border-t border-slate-100 space-y-4">
                               {/* Excel KPI Template details */}
                               <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50/60 p-4 rounded-xl border border-slate-200/50 font-sans text-xs">
                                 <div>
                                   <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Công thức đo</span>
                                   <p className="mt-1 text-primary font-semibold leading-relaxed">
                                     {kpi.formula || "N/A"}
                                   </p>
                                 </div>
                                 <div>
                                   <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">ĐVT</span>
                                   <p className="mt-1 text-primary font-semibold">
                                     {kpi.unit || "N/A"}
                                   </p>
                                 </div>
                                 <div>
                                   <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Trách nhiệm</span>
                                   <p className="mt-1 text-primary font-semibold">
                                     {kpi.responsibility || (
                                       kpi.id === "it-kpi-1" ? "IT" :
                                       kpi.id === "it-kpi-2" ? "IT & MKT & KD" :
                                       kpi.id === "it-kpi-3" ? "IT & KHO" :
                                       kpi.id === "it-kpi-4" ? "IT & PP" :
                                       kpi.id === "it-kpi-5" ? "IT" :
                                       kpi.id === "it-kpi-6" ? "IT & HR" : "N/A"
                                     )}
                                   </p>
                                 </div>
                                 <div>
                                   <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Ghi chú chi tiết</span>
                                   <p className="mt-1 text-muted-foreground whitespace-pre-line leading-relaxed font-semibold">
                                     {kpi.notes || (
                                       kpi.id === "it-kpi-1" ? "tách: ổn định + đầu tư mới" :
                                       kpi.id === "it-kpi-2" ? "- ZNS gửi thông báo qua Zalo cho khách hàng\n- Cổng thông tin đặt hàng trên CRM dành cho NPP\n- Email marketing / Tự động gửi Email/SMS chăm sóc KH\n- Báo cáo hiệu quả chăm sóc KH" :
                                       kpi.id === "it-kpi-3" ? "Launching APP kho đúng thời hạn" :
                                       kpi.id === "it-kpi-4" ? "Chi phí APP" :
                                       kpi.id === "it-kpi-5" ? "Chi phí khóa học (nếu có)\nDùng để phân tích APP và phân tích project" :
                                       kpi.id === "it-kpi-6" ? "- IT không chịu trách nhiệm thay thế hoặc thực hiện nghiệp vụ thay cho phòng ban.\n- Yêu cầu các bộ phận phối hợp test/nghiệm thu." : "N/A"
                                     )}
                                   </p>
                                 </div>
                               </div>

                               <div 
                                 onPaste={(e) => handleEvidencePaste(kpi.id, e)}
                                 tabIndex={0}
                                 className="flex flex-col gap-2 bg-slate-50/50 p-4 rounded-xl border border-slate-100 font-sans focus-within:border-accent/40 focus:outline-none focus:bg-accent-soft/5 transition-all cursor-pointer group/evidence"
                                 title="Nhấp vào vùng này rồi nhấn Ctrl+V để dán ảnh minh chứng"
                               >
                                 <div className="flex items-center justify-between">
                                   <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                     <FolderGit2 className="h-4 w-4 text-accent" />
                                     Thư mục minh chứng ({kpi.evidence?.length || 0})
                                     <span className="text-[9px] text-slate-400 font-normal normal-case border border-slate-200/60 bg-slate-100 px-1.5 py-0.5 rounded ml-2 group-focus-within/evidence:border-accent/30 group-focus-within/evidence:text-accent select-none transition-colors">Ctrl + V để dán</span>
                                   </span>
                                   
                                   <label className="text-[10px] font-extrabold text-accent hover:text-accent-hover cursor-pointer flex items-center gap-1 border border-accent/20 bg-accent-soft/30 hover:bg-accent-soft/60 px-3 py-1 rounded-lg transition-all shadow-sm shrink-0 font-heading">
                                     <Plus className="h-3.5 w-3.5" />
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
                                         className="relative group h-14 w-24 rounded-lg overflow-hidden border border-border bg-surface shrink-0 cursor-pointer shadow-sm"
                                         onClick={() => openLightbox(kpi.objective, kpi.evidence, idx, kpi.id)}
                                         title={`${ev.caption} (Đăng bởi: ${ev.author})`}
                                       >
                                         <img src={ev.src} alt={ev.caption} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                                         <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[9px] text-white font-bold">Xem</div>
                                       </div>
                                     ))}
                                   </div>
                                 ) : (
                                   <p className="text-[11px] text-muted-foreground italic font-medium mt-1">
                                     Chưa có hình ảnh minh chứng được tải lên. Sao chép ảnh và Ctrl+V vào vùng này để dán.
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
                                      const planned = parseFloat(formData.get("planned") as string) * 1000000;
                                      const spent = parseFloat(formData.get("spent") as string) * 1000000;
                                      updateBudgetMutation.mutate({ planned, spent });
                                    }}
                                    className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
                                  >
                                    <div>
                                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 font-heading">
                                        Ngân sách Kế hoạch (Triệu VND)
                                      </label>
                                      <Input 
                                        name="planned" 
                                        type="number" 
                                        step="0.1"
                                        defaultValue={budgetData ? (budgetData.totalPlanned / 1000000).toFixed(1) : "683.6"}
                                        className="h-8 text-xs font-semibold font-mono"
                                        required 
                                      />
                                    </div>
                                    <div>
                                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1 font-heading">
                                        Chi phí Thực tế (Triệu VND)
                                      </label>
                                      <Input 
                                        name="spent" 
                                        type="number" 
                                        step="0.1"
                                        defaultValue={budgetData ? (budgetData.actualSpent / 1000000).toFixed(1) : "210.4"}
                                        className="h-8 text-xs font-semibold font-mono"
                                        required 
                                      />
                                    </div>
                                    <Button 
                                      type="submit" 
                                      disabled={updateBudgetMutation.isPending}
                                      className="h-8 text-xs gradient-navy text-white-force font-heading font-semibold"
                                    >
                                      Lưu ngân sách
                                    </Button>
                                  </form>
                                </div>
                              )}

                              {/* WBS Tasks block */}
                              {hasTasks && (
                                <div className="space-y-3.5 text-left bg-slate-50/50 p-4 rounded-xl border border-slate-100 font-sans mt-4">
                                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                    <span className="text-xs font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-sans">
                                      <ClipboardCheck className="h-4 w-4 text-accent" />
                                      Bảng phân rã công việc WBS ({kpiTasks.length} nhiệm vụ)
                                    </span>
                                    <Badge variant="outline" className="text-[10px] bg-background font-bold border-border text-muted-foreground px-2 py-0.5 font-heading">
                                      Kỳ {selectedPeriod}
                                    </Badge>
                                  </div>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                    {kpiTasks.map((task: any) => {
                                      const parentReport = reports?.find(r => r.id === task.report_id);
                                      const quarterText = parentReport ? `Quý ${parentReport.quarter}` : "";

                                      return (
                                        <div key={task.id} className="bg-surface border border-border p-3.5 rounded-xl shadow-xs flex flex-col justify-between space-y-2.5">
                                          <div className="flex items-start justify-between gap-4">
                                            <div className="text-left font-sans">
                                              <div className="flex items-center gap-2">
                                                <span className="bg-slate-100 text-slate-700 font-extrabold text-[10px] px-1.5 py-0.5 rounded-md font-heading">
                                                  {task.code}
                                                </span>
                                                {quarterText && (
                                                  <span className="bg-accent-soft text-accent font-extrabold text-[10px] px-1.5 py-0.5 rounded-md font-heading">
                                                    {quarterText}
                                                  </span>
                                                )}
                                                <span className="text-sm font-bold text-primary">{task.title}</span>
                                              </div>
                                            <p className="text-xs text-muted-foreground mt-1.5 font-semibold">Sản phẩm bàn giao: {task.deliverable}</p>
                                            <p className="text-[10px] text-muted-foreground/80 mt-0.5">Phụ trách: {task.owner}</p>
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
                                    )})}
                                  </div>
                                </div>
                              )}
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

          {/* Add KPI Modal */}
          <EnhancedDialog
            open={isAddKpiOpen}
            onOpenChange={setIsAddKpiOpen}
            title="Thêm chỉ số KPI mới"
            description="Tạo mục tiêu chiến lược và định nghĩa chỉ số đo lường hiệu suất BSC."
          >
            <FormContainer onSubmit={handleAddKpi}>
              <FormSection title="Thông tin cơ bản">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Ngữ cảnh BSC">
                    <select 
                      name="perspective" 
                      required 
                      className="w-full h-10 px-3 border border-input rounded-lg bg-background text-sm outline-none focus:border-accent"
                    >
                      <option value="Tài chính">Tài chính</option>
                      <option value="Khách hàng">Khách hàng</option>
                      <option value="Quy trình nội bộ">Quy trình nội bộ</option>
                      <option value="Học hỏi & Phát triển">Học hỏi & Phát triển</option>
                    </select>
                  </FormField>
                  
                  <FormField label="Mục tiêu chiến lược (Objective)">
                    <Input name="objective" placeholder="VD: Nâng cao hạ tầng mạng" required />
                  </FormField>

                  <FormField label="Định nghĩa chỉ số KPI (Name)">
                    <Input name="kpiName" placeholder="VD: Tỷ lệ uptime thiết bị core đạt 99.9%" required />
                  </FormField>

                  <FormField label="Đơn vị tính">
                    <Input name="unit" placeholder="VD: %, Khóa học, Hệ thống" required />
                  </FormField>

                  <FormField label="Chỉ tiêu (Mục tiêu số lẻ)">
                    <Input name="target" type="number" step="any" placeholder="VD: 100 hoặc 8" required />
                  </FormField>

                  <FormField label="Chỉ tiêu hiển thị (Text)">
                    <Input name="targetText" placeholder="VD: 100% hoặc 8 workflow" required />
                  </FormField>

                  <FormField label="Trọng số KPI (%)">
                    <Input name="weight" type="number" min="0" max="100" placeholder="VD: 25" required />
                  </FormField>

                  <FormField label="Công thức tính quy đổi">
                    <Input name="formula" placeholder="VD: (Số giờ hoạt động / Tổng số giờ) * 100" required />
                  </FormField>

                  <FormField label="Trách nhiệm thực hiện">
                    <Input name="responsibility" placeholder="VD: IT & KHO" />
                  </FormField>

                  <FormField label="Ghi chú chi tiết">
                    <Input name="notes" placeholder="Mô tả bổ sung hoặc điều khoản ngoại lệ" />
                  </FormField>
                </div>
              </FormSection>
              
              <div className="flex justify-end space-x-3 mt-6">
                <Button type="button" variant="outline" onClick={() => setIsAddKpiOpen(false)}>Hủy</Button>
                <Button type="submit">Lưu lại</Button>
              </div>
            </FormContainer>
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
                            const pct = getStrategicKpiProgress(node.id, "CTY");
                            
                            const cardColorStyle = isSelected
                              ? "bg-accent-soft border-2 border-accent shadow-md shadow-accent/10 scale-[1.01] cursor-pointer"
                              : !isClickable
                                ? "border-slate-100 bg-slate-50/35 text-slate-500 hover:border-slate-300"
                                : pct >= 95
                                  ? "border-emerald-200 bg-emerald-50/20 text-emerald-950 hover:bg-emerald-50/40 cursor-pointer"
                                  : pct >= 80
                                    ? "border-amber-200 bg-amber-50/20 text-amber-950 hover:bg-amber-50/40 cursor-pointer"
                                    : pct > 0
                                      ? "border-rose-200 bg-rose-50/20 text-rose-950 hover:bg-rose-50/40 cursor-pointer"
                                      : "bg-surface border-border text-foreground hover:bg-surface-2/60 cursor-pointer";

                            return (
                              <div 
                                key={node.id}
                                id={`card-${node.id}`}
                                onClick={() => isClickable && setSelectedMapNode(selectedMapNode === node.id ? null : node.id)}
                                className={`p-3.5 rounded-xl transition-all border text-left flex flex-col justify-between gap-2 shadow-sm ${cardColorStyle}`}
                              >
                                <div className="flex justify-between items-start gap-3">
                                  <h4 className="font-bold text-xs font-heading leading-tight">{node.name}</h4>
                                  {pct > 0 ? (
                                    <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                                      pct >= 95 ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20" :
                                      pct >= 80 ? "bg-amber-500/10 text-amber-700 border border-amber-500/20" :
                                      "bg-rose-500/10 text-rose-700 border border-rose-500/20"
                                    }`}>
                                      {pct >= 95 ? "ĐẠT" : pct >= 80 ? "CẢNH BÁO" : "Yếu"}
                                    </span>
                                  ) : (
                                    <span className="text-[8px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">
                                      Chưa đạt
                                    </span>
                                  )}
                                </div>
                                
                                <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold">
                                  <span>Chỉ tiêu: {node.target}</span>
                                  <span className="font-mono text-primary">{Math.round(pct)}%</span>
                                </div>

                                <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      pct >= 95 ? "bg-emerald-500" :
                                      pct >= 80 ? "bg-amber-500" : pct > 0 ? "bg-rose-500" : "bg-slate-300"
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>

                                {getCompanyKpiContributors(node.id) && (
                                  <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800/40 flex flex-col gap-0.5 text-[9.5px]">
                                    <span className="text-slate-400 font-medium">Đầu mối đóng góp từ IT:</span>
                                    <span className="text-accent font-bold leading-tight">
                                      {getCompanyKpiContributors(node.id)}
                                    </span>
                                    <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5 bg-emerald-500/5 px-1.5 py-0.5 rounded border border-emerald-500/10 w-fit">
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
                  {activeKpis.map((kpi: any) => {
                    const isSelected = selectedMapNode === kpi.id;
                    const pct = getStrategicKpiProgress(kpi.id, "IT");
                    
                    const cardColorStyle = isSelected
                      ? "bg-accent-soft border-2 border-accent shadow-md shadow-accent/10 scale-[1.01] cursor-pointer"
                      : pct >= 95
                        ? "border-emerald-200 bg-emerald-50/20 text-emerald-950 hover:bg-emerald-50/40 cursor-pointer"
                        : pct >= 80
                          ? "border-amber-200 bg-amber-50/20 text-amber-950 hover:bg-amber-50/40 cursor-pointer"
                          : pct > 0
                            ? "border-rose-200 bg-rose-50/20 text-rose-950 hover:bg-rose-50/40 cursor-pointer"
                            : "bg-surface border-border text-foreground hover:bg-surface-2/60 cursor-pointer";

                    return (
                      <div 
                        key={kpi.id}
                        id={`card-${kpi.id}`}
                        onClick={() => setSelectedMapNode(selectedMapNode === kpi.id ? null : kpi.id)}
                        className={`p-4 rounded-xl transition-all border text-left flex flex-col justify-between gap-2 shadow-sm ${cardColorStyle}`}
                      >
                        <div className="flex justify-between items-start gap-3">
                          <h4 className="font-bold text-xs font-heading leading-tight">
                            {kpi.id.toUpperCase().replace("-KPI-", "-")}: {kpi.objective}
                          </h4>
                          <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                            pct >= 95 ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20" :
                            pct >= 80 ? "bg-amber-500/10 text-amber-700 border border-amber-500/20" :
                            pct > 0 ? "bg-rose-500/10 text-rose-700 border border-rose-500/20" :
                            "bg-slate-100 text-slate-500"
                          }`}>
                            {pct >= 95 ? "ĐẠT" : pct >= 80 ? "CẢNH BÁO" : pct > 0 ? "Yếu" : "Chưa đạt"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold">
                          <span>Trọng số: {(kpi.weight * 100).toFixed(0)}%</span>
                          <span className="font-mono text-primary">{Math.round(pct)}%</span>
                        </div>

                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-300 ${
                              pct >= 95 ? "bg-emerald-500" :
                              pct >= 80 ? "bg-amber-500" : pct > 0 ? "bg-rose-500" : "bg-slate-300"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        {KPI_CONTRIBUTIONS[kpi.id] && (
                          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/40 flex flex-col gap-0.5 text-[9.5px]">
                            <span className="text-slate-400 font-medium">Đóng góp chiến lược:</span>
                            <span className="text-accent font-bold leading-tight">
                              {KPI_CONTRIBUTIONS[kpi.id].label}
                            </span>
                            <span className="text-[9px] text-primary font-semibold mt-0.5 bg-slate-50 dark:bg-slate-900/50 p-1 py-0.5 rounded border border-slate-100 dark:border-slate-800/30 w-fit">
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
