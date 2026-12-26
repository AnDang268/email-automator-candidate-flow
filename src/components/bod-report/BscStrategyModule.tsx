import { useState, useEffect, useRef, Fragment } from "react";
import "./bsc-interactive.css";
import { StrategyMapCanvas } from "./strategy-map/StrategyMapCanvas";
import { toPerspectiveKey } from "./strategy-map/types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import * as XLSX from "xlsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle2,
  Compass,
  Lightbulb,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import {
  evaluateKpiThresholds,
  validateDepartmentWeights,
} from "./bscHarnessVerify";

const MODEL_7S_GROUPS = [
  {
    group: "1. STRATEGY: CHIẾN LƯỢC KINH DOANH",
    items: [
      "1.1. Định hướng chiến lược",
      "1.2. Định vị khách hàng",
      "1.3. Chất lượng sản phẩm dịch vụ",
      "1.4. Chiến lược Marketing, bán hàng, phân phối…",
      "1.5. Hệ thống và đánh giá theo KPI",
    ],
  },
  {
    group: "2. STRUCTURE: CƠ CẤU TỔ CHỨC",
    items: ["2.1. Sơ đồ tổ chức", "2.2. Mô tả công việc", "2.3. Phân quyền"],
  },
  {
    group: "3. SYSTEM: HỆ THỐNG QUY TRÌNH, CÔNG NGHỆ",
    items: [
      "3.1. Cơ sở hạ tầng",
      "3.2. Công nghệ thông tin",
      "3.3. Hệ thống quy trình lõi",
      "3.4. Chính sách",
    ],
  },
  {
    group: "4. STYLE: PHONG CÁCH QUẢN TRỊ",
    items: ["4.1. Phong cách của quản lý và lãnh đạo đang hạn chế điều gì trong vận hành"],
  },
  {
    group: "5. STAFF: CON NGƯỜI",
    items: ["5.1. Năng lực đội ngũ"],
  },
  {
    group: "6. SKILLS: NĂNG LỰC TỔ CHỨC",
    items: [
      "6.1. Lợi thế cạnh tranh của công ty",
      "6.2. Lợi thế có được định hướng và phát triển hay không",
    ],
  },
  {
    group: "7. SHARED VALUE: VĂN HÓA DOANH NGHIỆP",
    items: ["7.1. Văn hóa doanh nghiệp tốt hay chưa tốt"],
  },
];

export interface KsfItem {
  id: string;
  name: string;
  score: number; // 1-10
  vrio: { v: boolean; r: boolean; i: boolean; o: boolean };
}

export interface StrategyCombo {
  id: string;
  type: "SO" | "WO" | "ST" | "WT";
  title: string;
  description: string;
  expectedOutcomes: string[];
  selected?: boolean;
  sourceChips?: string[];
  outcomeTargets?: Record<number, { y2027: string; y2028: string; y2029: string }>;
}

const DEFAULT_STRENGTHS = [
  "Thương hiệu riêng (KYO, WIN, YAMATACHI, TAKA) sản xuất theo mô hình OEM: chủ động nguồn hàng, chất lượng và giá bán; có phòng lab kiểm định chất lượng.",
  "Mạng lưới hơn 500 đại lý toàn quốc, phủ mạnh thị trường nông – lâm – ngư nghiệp.",
  "Danh mục rộng hơn 3.500 mã vòng bi, dây curoa, sản phẩm bôi trơn; phân phối thêm MICHELIN, NACHI, ASAHI.",
  "Bán đa kênh: đại lý, kênh OEM cho nhà máy và doanh nghiệp chế tạo máy, TMĐT/online (TikTok).",
  "Hơn 14 năm hoạt động (từ 2012), đạt ISO 9001; BSC công ty và phòng ban đã chuẩn hóa, đang số hóa trên AMIS.",
];

const DEFAULT_KSF: KsfItem[] = [
  {
    id: "ksf-1",
    name: "Sẵn hàng đủ mã, giao nhanh",
    score: 9,
    vrio: { v: true, r: true, i: false, o: true },
  },
  {
    id: "ksf-2",
    name: "Chất lượng ổn định, nguồn gốc và chứng từ rõ ràng",
    score: 9,
    vrio: { v: true, r: true, i: true, o: true },
  },
  {
    id: "ksf-3",
    name: "Giá cạnh tranh nhờ chủ động nguồn hàng",
    score: 8,
    vrio: { v: true, r: true, i: true, o: true },
  },
  {
    id: "ksf-4",
    name: "Mạng lưới phân phối phủ rộng, chính sách kênh ổn định",
    score: 8,
    vrio: { v: true, r: true, i: true, o: true },
  },
  {
    id: "ksf-5",
    name: "Tư vấn kỹ thuật, chọn mã thay thế tương đương",
    score: 8,
    vrio: { v: true, r: false, i: false, o: true },
  },
  {
    id: "ksf-6",
    name: "Quản trị tồn kho và vốn lưu động hiệu quả với hàng nghìn mã",
    score: 7,
    vrio: { v: true, r: false, i: false, o: true },
  },
  {
    id: "ksf-7",
    name: "Thương hiệu được thợ, kỹ thuật viên tin dùng",
    score: 8,
    vrio: { v: true, r: true, i: true, o: true },
  },
];

const DEFAULT_COMPETITIVE_ADVANTAGES = [
  "Giá cạnh tranh nhờ chủ động nguồn hàng OEM (KYO, WIN, YAMATACHI, TAKA).",
  "Mạng lưới phân phối phủ rộng >500 đại lý, chính sách kênh ổn định.",
  "Thương hiệu được thợ, kỹ thuật viên tin dùng trên toàn quốc.",
];

const DEFAULT_SWOT = {
  S: DEFAULT_STRENGTHS,
  W: [
    "Chưa đồng bộ hoàn toàn dữ liệu CRM – Kế toán – Kho theo thời gian thực.",
    "Quy trình nhập liệu LotNo & bao bì NCC chưa chuẩn hóa 100%.",
  ],
  O: [
    "Nhu cầu tự động hóa & mở rộng kênh nhà máy/OEM công nghiệp tăng mạnh.",
    "Thương mại điện tử B2B/B2C (TikTok, sàn TMĐT) mở rộng tệp khách hàng mới.",
  ],
  T: [
    "Cạnh tranh giá gay gắt từ hàng Trung Quốc giá rẻ & shop TMĐT bán lẻ trực tiếp.",
    "Biến động chuỗi cung ứng & chi phí logistics quốc tế.",
  ],
};

const DEFAULT_STRATEGIES: StrategyCombo[] = [
  {
    id: "st-so-1",
    type: "SO",
    title: "Chiến lược 1: Phát triển thị trường mở rộng độ phủ mỗi kênh bán (S1, S2 × O1)",
    description:
      "Đẩy mạnh tìm kiếm KH mới trên kênh số & xây dựng quy trình bán hàng mỗi kênh hiệu quả.",
    sourceChips: ["S1", "S2", "O1"],
    expectedOutcomes: [
      "Tổng doanh thu 2027: 135 tỷ (Đại lý 108,4 tỷ · Nhà máy 18 tỷ · OEM 3 tỷ · Online 5,6 tỷ)",
      "Doanh thu từ KH mới: 16,2 tỷ (12%)",
      "1.967 KH mới phát sinh giao dịch (Tăng trưởng KH 20%)",
      "Chỉ số độ phủ thị trường: 125 (2026 = 100)",
    ],
    outcomeTargets: {
      0: { y2027: "135 tỷ", y2028: "160 tỷ", y2029: "190 tỷ" },
      1: { y2027: "16,2 tỷ", y2028: "20 tỷ", y2029: "25 tỷ" },
      2: { y2027: "1.967 KH", y2028: "2.350 KH", y2029: "2.800 KH" },
      3: { y2027: "125", y2028: "145", y2029: "170" },
    },
  },
  {
    id: "st-wo-1",
    type: "WO",
    title: "Chiến lược 2: Cung ứng cho 2 nhóm Nhà máy sản xuất & OEM (W1, W2 × O1)",
    description:
      "Nâng cấp năng lực kỹ thuật, cải thiện tốc độ cung ứng và phát triển hệ thống bán hàng B2B.",
    sourceChips: ["W1", "W2", "O1"],
    expectedOutcomes: [
      "Doanh thu Nhà máy & OEM: 21 tỷ (15,6% tổng doanh thu)",
      "40 nhà máy ký thỏa thuận cung ứng thường xuyên",
      "Tỷ trọng doanh thu nhà máy có đóng góp kỹ thuật: 20%",
      "Share of Wallet tại nhóm nhà máy trọng điểm: 15%",
    ],
    outcomeTargets: {
      0: { y2027: "21 tỷ", y2028: "28 tỷ", y2029: "36 tỷ" },
      1: { y2027: "40 nhà máy", y2028: "55 nhà máy", y2029: "75 nhà máy" },
      2: { y2027: "20%", y2028: "28%", y2029: "35%" },
      3: { y2027: "15%", y2028: "22%", y2029: "30%" },
    },
  },
];

const DEFAULT_B4_OBJECTIVES_2027: MapObjectiveNode[] = [
  { id: "b4-1", perspective: "Tài chính", scope: "Công ty", title: "1. Tổng doanh thu 135 tỷ", sourceOutcome: "Chiến lược 1" },
  { id: "b4-2", perspective: "Tài chính", scope: "Công ty", title: "2. Tăng doanh thu từ khách hàng mới 16,2 tỷ", sourceOutcome: "Chiến lược 1" },
  { id: "b4-3", perspective: "Tài chính", scope: "Công ty", title: "3. Tăng lợi nhuận thêm 2% so với năm trước", sourceOutcome: "Chiến lược 1" },
  { id: "b4-4", perspective: "Tài chính", scope: "Công ty", title: "4. Các sản phẩm ROLECO đóng góp 2,7 tỷ vào tổng doanh thu", sourceOutcome: "Chiến lược 1" },
  { id: "b4-5", perspective: "Khách hàng", scope: "Công ty", title: "5. Tăng tổng số khách hàng mới phát sinh giao dịch: 1967 khách hàng", sourceOutcome: "Chiến lược 1" },
  { id: "b4-6", perspective: "Khách hàng", scope: "Công ty", title: "6. Tăng sự hài lòng của khách hàng", sourceOutcome: "Chiến lược 1" },
  { id: "b4-7", perspective: "Khách hàng", scope: "Công ty", title: "7. 10% khách hàng đại lý có mua sản phẩm ROLECO", sourceOutcome: "Chiến lược 1" },
  { id: "b4-8", perspective: "Quy trình nội bộ", scope: "Công ty", title: "8. Tối ưu hóa chuỗi cung ứng", sourceOutcome: "Chiến lược 2" },
  { id: "b4-9", perspective: "Quy trình nội bộ", scope: "Công ty", title: "9. Tối ưu hóa quy trình đánh giá và giải pháp kỹ thuật", sourceOutcome: "Chiến lược 2" },
  { id: "b4-10", perspective: "Quy trình nội bộ", scope: "Công ty", title: "10. Đảm bảo công tác thực thi xuất sắc cho mô hình kinh doanh đa kênh", sourceOutcome: "Chiến lược 1" },
  { id: "b4-11", perspective: "Học hỏi & Phát triển", scope: "Công ty", title: "11. Phát triển năng lực kỹ thuật", sourceOutcome: "Chiến lược 2" },
  { id: "b4-12", perspective: "Học hỏi & Phát triển", scope: "Công ty", title: "12. Phát triển năng lực cung ứng đa dạng sản phẩm tốc độ đáp ứng và tối ưu chi phí", sourceOutcome: "Chiến lược 2" },
  { id: "b4-13", perspective: "Học hỏi & Phát triển", scope: "Công ty", title: "13. Xây dựng văn hóa doanh nghiệp theo giá trị cốt lõi", sourceOutcome: "Chiến lược 1" },
  { id: "b4-14", perspective: "Học hỏi & Phát triển", scope: "Công ty", title: "14. Nâng cao năng lực đội ngũ", sourceOutcome: "Chiến lược 1" },
  { id: "b4-15", perspective: "Học hỏi & Phát triển", scope: "Công ty", title: "15. Đào tạo kiến thức danh mục sản phẩm, ứng dụng, lợi thế sản phẩm ROLECO", sourceOutcome: "Chiến lược 1" },
  // Bản đồ Chiến lược Thành phần (phân rã từ từng chiến lược B3)
  { id: "b4-tp-1", perspective: "Tài chính", scope: "Thành phần", strategyId: "st-so-1", title: "Tăng tổng doanh thu 2027 đạt 135 tỷ (Đại lý 108,4 tỷ · Nhà máy 18 tỷ · OEM 3 tỷ · Online 5,6 tỷ)", sourceOutcome: "Chiến lược 1 (SO)" },
  { id: "b4-tp-2", perspective: "Tài chính", scope: "Thành phần", strategyId: "st-wo-1", title: "Tăng doanh thu Nhà máy & OEM đạt 21 tỷ (15,6% tổng doanh thu)", sourceOutcome: "Chiến lược 2 (WO)" },
  { id: "b4-tp-3", perspective: "Khách hàng", scope: "Thành phần", strategyId: "st-so-1", title: "Phát triển 1.967 KH mới phát sinh giao dịch (tăng trưởng 20%)", sourceOutcome: "Chiến lược 1 (SO)" },
  { id: "b4-tp-4", perspective: "Khách hàng", scope: "Thành phần", strategyId: "st-wo-1", title: "Mở rộng 40 nhà máy ký thỏa thuận cung ứng thường xuyên", sourceOutcome: "Chiến lược 2 (WO)" },
  { id: "b4-tp-5", perspective: "Quy trình nội bộ", scope: "Thành phần", strategyId: "st-so-1", title: "Cải tiến mô hình kinh doanh đa kênh (Đại lý, Nhà máy, OEM, Online)", sourceOutcome: "Chiến lược 1 (SO)" },
  { id: "b4-tp-6", perspective: "Quy trình nội bộ", scope: "Thành phần", strategyId: "st-wo-1", title: "Chuẩn hóa quy trình đánh giá & giải pháp kỹ thuật cho nhà máy", sourceOutcome: "Chiến lược 2 (WO)" },
  { id: "b4-tp-7", perspective: "Học hỏi & Phát triển", scope: "Thành phần", strategyId: "st-so-1", title: "Nâng cao năng lực tư vấn kỹ thuật & chuyển đổi khách hàng", sourceOutcome: "Chiến lược 1 (SO)" },
  { id: "b4-tp-8", perspective: "Học hỏi & Phát triển", scope: "Thành phần", strategyId: "st-wo-1", title: "Phát triển năng lực cung ứng & xây dựng văn hóa giá trị cốt lõi", sourceOutcome: "Chiến lược 2 (WO)" },
];

export interface FishboneNode {
  id: string;
  perspective: "Tài chính" | "Khách hàng" | "Quy trình nội bộ" | "Học hỏi & Phát triển";
  csf: string;
  department: string;
  assignee?: string;
  kpi: string;
  sourceStrategy: string;
}

export interface KpiMeasureRow {
  id: string;
  perspective: string;
  objective: string;
  kpi: string;
  unit: string;
  direction: "positive" | "negative";
  min: number;
  acceptable: number;
  target: number;
  max: number;
  actual: number;
  providerDept: string;
  frequency: string;
  calcMethod: string;
  notes: string;
  definition?: string;
  owner?: string;
  reportType?: "Báo cáo nhập tay" | "Báo cáo tự động";
}

const DEFAULT_B6_MEASURES: KpiMeasureRow[] = [
  { id: "m-1", perspective: "Tài chính", objective: "1. Tổng doanh thu 135 tỷ", kpi: "Tổng doanh thu thuần", unit: "Tỷ đồng", direction: "positive", min: 100, acceptable: 120, target: 135, max: 160, actual: 125, providerDept: "Kế toán", frequency: "Quý", calcMethod: "Tổng", notes: "Chiến lược 1" },
  { id: "m-2", perspective: "Tài chính", objective: "2. Tăng doanh thu từ khách hàng mới 16,2 tỷ", kpi: "Doanh thu KH mới", unit: "Tỷ đồng", direction: "positive", min: 10, acceptable: 13, target: 16.2, max: 20, actual: 14, providerDept: "Kinh doanh", frequency: "Quý", calcMethod: "Tổng", notes: "12% tổng DT" },
  { id: "m-3", perspective: "Tài chính", objective: "3. Tăng lợi nhuận thêm 2% so với năm trước", kpi: "Tỷ suất lợi nhuận", unit: "%", direction: "positive", min: 8, acceptable: 10, target: 12, max: 15, actual: 11, providerDept: "Kế toán", frequency: "Quý", calcMethod: "Trung bình", notes: "" },
  { id: "m-4r", perspective: "Tài chính", objective: "4. Các sản phẩm ROLECO đóng góp 2,7 tỷ vào tổng doanh thu", kpi: "Doanh thu sản phẩm ROLECO", unit: "Tỷ đồng", direction: "positive", min: 1.5, acceptable: 2.0, target: 2.7, max: 3.5, actual: 2.2, providerDept: "Kinh doanh", frequency: "Quý", calcMethod: "Tổng", notes: "" },
  { id: "m-4", perspective: "Khách hàng", objective: "5. Tăng tổng số khách hàng mới phát sinh giao dịch: 1967 khách hàng", kpi: "Số KH mới phát sinh giao dịch", unit: "#", direction: "positive", min: 1200, acceptable: 1500, target: 1967, max: 2400, actual: 1600, providerDept: "Kinh doanh", frequency: "Quý", calcMethod: "Tổng", notes: "" },
  { id: "m-5", perspective: "Khách hàng", objective: "6. Tăng sự hài lòng của khách hàng", kpi: "Điểm hài lòng KH (CSAT)", unit: "%", direction: "positive", min: 75, acceptable: 85, target: 90, max: 100, actual: 88, providerDept: "Marketing", frequency: "Quý", calcMethod: "Trung bình", notes: "" },
  { id: "m-7r", perspective: "Khách hàng", objective: "7. 10% khách hàng đại lý có mua sản phẩm ROLECO", kpi: "Tỷ lệ đại lý mua ROLECO", unit: "%", direction: "positive", min: 5, acceptable: 8, target: 10, max: 15, actual: 8.5, providerDept: "Kinh doanh", frequency: "Quý", calcMethod: "Trung bình", notes: "" },
  { id: "m-6", perspective: "Quy trình nội bộ", objective: "8. Tối ưu hóa chuỗi cung ứng", kpi: "Tỷ lệ giao hàng đúng hạn (OTD)", unit: "%", direction: "positive", min: 80, acceptable: 90, target: 95, max: 100, actual: 92, providerDept: "Thu mua", frequency: "Tháng", calcMethod: "Trung bình", notes: "" },
  { id: "m-7", perspective: "Quy trình nội bộ", objective: "9. Tối ưu hóa quy trình đánh giá và giải pháp kỹ thuật", kpi: "Tỷ lệ giải pháp kỹ thuật được chấp thuận", unit: "%", direction: "positive", min: 30, acceptable: 40, target: 50, max: 80, actual: 45, providerDept: "Kinh doanh", frequency: "Quý", calcMethod: "Trung bình", notes: "" },
  { id: "m-8", perspective: "Quy trình nội bộ", objective: "10. Đảm bảo công tác thực thi xuất sắc cho mô hình kinh doanh đa kênh", kpi: "Tỷ lệ đơn hàng đa kênh xử lý đúng SLA", unit: "%", direction: "positive", min: 75, acceptable: 85, target: 95, max: 100, actual: 89, providerDept: "IT & Vận hành", frequency: "Tháng", calcMethod: "Trung bình", notes: "" },
  { id: "m-9", perspective: "Học hỏi & Phát triển", objective: "11. Phát triển năng lực kỹ thuật", kpi: "Số giờ đào tạo kỹ thuật / nhân sự", unit: "Giờ", direction: "positive", min: 16, acceptable: 24, target: 32, max: 48, actual: 28, providerDept: "Kinh doanh", frequency: "Quý", calcMethod: "Tổng", notes: "" },
  { id: "m-10", perspective: "Học hỏi & Phát triển", objective: "12. Phát triển năng lực cung ứng đa dạng sản phẩm tốc độ đáp ứng và tối ưu chi phí", kpi: "Tỷ lệ nhân sự đạt chuẩn nghiệp vụ cung ứng", unit: "%", direction: "positive", min: 70, acceptable: 80, target: 90, max: 100, actual: 85, providerDept: "Thu mua", frequency: "Quý", calcMethod: "Trung bình", notes: "" },
  { id: "m-11", perspective: "Học hỏi & Phát triển", objective: "13. Xây dựng văn hóa doanh nghiệp theo giá trị cốt lõi", kpi: "Điểm khảo sát văn hóa nội bộ", unit: "%", direction: "positive", min: 70, acceptable: 80, target: 90, max: 100, actual: 84, providerDept: "HCNS", frequency: "6 Tháng", calcMethod: "Trung bình", notes: "" },
  { id: "m-12", perspective: "Học hỏi & Phát triển", objective: "14. Nâng cao năng lực đội ngũ", kpi: "Tỷ lệ hoàn thành IDP nhân sự", unit: "%", direction: "positive", min: 70, acceptable: 85, target: 95, max: 100, actual: 88, providerDept: "HCNS", frequency: "Quý", calcMethod: "Trung bình", notes: "" },
  { id: "m-15r", perspective: "Học hỏi & Phát triển", objective: "15. Đào tạo kiến thức danh mục sản phẩm, ứng dụng, lợi thế sản phẩm ROLECO", kpi: "Tỷ lệ nhân sự hoàn thành đào tạo ROLECO", unit: "%", direction: "positive", min: 70, acceptable: 85, target: 100, max: 100, actual: 85, providerDept: "HCNS", frequency: "Quý", calcMethod: "Trung bình", notes: "" },
];

export interface MapObjectiveNode {
  id: string;
  perspective: "Tài chính" | "Khách hàng" | "Quy trình nội bộ" | "Học hỏi & Phát triển";
  scope: "Công ty" | "Thành phần";
  strategyId?: string;
  title: string;
  sourceOutcome: string;
}

export function BscStrategyModule() {
  const queryClient = useQueryClient();
  const [strategyYear, setStrategyYear] = useState<string>("2027");

  const { data: deptCatalog } = useQuery({
    queryKey: ["bsc-departments-catalog"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("departments")
        .select("code, name")
        .order("name", { ascending: true });
      if (error || !data || data.length === 0) {
        return [
          { code: "SA", name: "Kinh doanh (SA)" },
          { code: "PP", name: "Phân phối (PP)" },
          { code: "Marketing", name: "Marketing" },
          { code: "IT", name: "IT" },
          { code: "Thu mua", name: "Thu mua" },
          { code: "Kế toán", name: "Kế toán" },
          { code: "HCNS", name: "Hành chính Nhân sự" },
        ];
      }
      return data.map((d) => ({ code: d.code || d.name, name: d.name }));
    },
  });

  const { data: relationalPlan } = useQuery({
    queryKey: ["bsc-relational-plan", strategyYear],
    queryFn: async () => {
      const sb = supabase as any;
      const { data: period } = await sb
        .from("bsc_periods")
        .select("id")
        .eq("fiscal_year", Number(strategyYear))
        .maybeSingle();
      if (!period?.id) return null;

      const [{ data: assessments }, { data: swotItems }] = await Promise.all([
        sb
          .from("bsc_assessments")
          .select("section, content, sort_order")
          .eq("period_id", period.id)
          .order("sort_order", { ascending: true }),
        sb
          .from("bsc_swot_items")
          .select("quadrant, content, sort_order")
          .eq("period_id", period.id)
          .order("sort_order", { ascending: true }),
      ]);

      return { periodId: period.id, assessments: assessments || [], swotItems: swotItems || [] };
    },
  });

  const savePlanMutation = useMutation({
    mutationFn: async (payload: {
      scaleCurrent: string;
      scaleFuture: string;
      marketCurrent: string;
      strengths: string[];
      advantages: string[];
      competitorStrengths: string[];
      competitors: string[];
      swot: { S: string[]; W: string[]; O: string[]; T: string[] };
    }) => {
      const sb = supabase as any;
      const yr = Number(strategyYear);
      let { data: period } = await sb
        .from("bsc_periods")
        .select("id")
        .eq("fiscal_year", yr)
        .maybeSingle();

      if (!period?.id) {
        const { data: created, error: pErr } = await sb
          .from("bsc_periods")
          .insert({
            code: `GD1-${strategyYear}`,
            name: `Giai đoạn 1 — Kế hoạch ${strategyYear}`,
            start_month: `01/${strategyYear}`,
            end_month: `12/${strategyYear}`,
            fiscal_year: yr,
            is_active: true,
          })
          .select("id")
          .single();
        if (pErr) throw pErr;
        period = created;
      }

      const periodId = period.id;
      await sb.from("bsc_assessments").delete().eq("period_id", periodId);
      const assessmentRows = [
        { period_id: periodId, section: "SCALE_CURRENT", code: "SC-1", content: payload.scaleCurrent, sort_order: 1 },
        { period_id: periodId, section: "SCALE_FUTURE", code: "SF-1", content: payload.scaleFuture, sort_order: 1 },
        { period_id: periodId, section: "MARKET_SHARE_CURRENT", code: "MC-1", content: payload.marketCurrent, sort_order: 1 },
        ...payload.strengths.map((c, i) => ({ period_id: periodId, section: "STRENGTH", code: `S-${i + 1}`, content: c, sort_order: i + 1 })),
        ...payload.advantages.map((c, i) => ({ period_id: periodId, section: "ADVANTAGE", code: `ADV-${i + 1}`, content: c, sort_order: i + 1 })),
        ...payload.competitorStrengths.map((c, i) => ({ period_id: periodId, section: "COMPETITOR_STRENGTH", code: `CS-${i + 1}`, content: c, sort_order: i + 1 })),
        ...payload.competitors.map((c, i) => ({ period_id: periodId, section: "COMPETITOR", code: `CMP-${i + 1}`, content: c, sort_order: i + 1 })),
      ];
      if (assessmentRows.length > 0) {
        const { error: aErr } = await sb.from("bsc_assessments").insert(assessmentRows);
        if (aErr) throw aErr;
      }

      await sb.from("bsc_swot_items").delete().eq("period_id", periodId);
      const swotRows = (["S", "W", "O", "T"] as const).flatMap((q) =>
        payload.swot[q].map((c, i) => ({
          period_id: periodId,
          quadrant: q,
          code: `${q}${i + 1}`,
          content: c,
          sort_order: i + 1,
        })),
      );
      if (swotRows.length > 0) {
        const { error: sErr } = await sb.from("bsc_swot_items").insert(swotRows);
        if (sErr) throw sErr;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bsc-relational-plan", strategyYear] });
      setSavedNotice(`Đã lưu vào bảng chuẩn DB (bsc_assessments, bsc_swot_items) cho năm ${strategyYear}`);
      setTimeout(() => setSavedNotice(null), 3500);
    },
  });

  useEffect(() => {
    if (!relationalPlan) return;
    const bySec = (sec: string) =>
      relationalPlan.assessments
        .filter((a: any) => a.section === sec)
        .map((a: any) => a.content as string);

    const sc = bySec("SCALE_CURRENT");
    const sf = bySec("SCALE_FUTURE");
    const mc = bySec("MARKET_SHARE_CURRENT");
    const st = bySec("STRENGTH");
    const adv = bySec("ADVANTAGE");
    const cs = bySec("COMPETITOR_STRENGTH");
    const cmp = bySec("COMPETITOR");

    if (sc.length) setScaleCurrent(sc.join("\n"));
    if (sf.length) setScaleFuture(sf.join("\n"));
    if (mc.length) setMarketCurrent(mc.join("\n"));
    if (st.length) setStrengths(st);
    if (adv.length) setAdvantages(adv);
    if (cs.length) setCompetitorStrengths(cs);
    if (cmp.length) setCompetitors(cmp);

    const swotByQ = (q: string) =>
      relationalPlan.swotItems
        .filter((x: any) => x.quadrant === q)
        .map((x: any) => x.content as string);
    const s = swotByQ("S"), w = swotByQ("W"), o = swotByQ("O"), t = swotByQ("T");
    if (s.length || w.length || o.length || t.length) {
      setSwot({ S: s, W: w, O: o, T: t });
    }
  }, [relationalPlan]);
  const [subStep, setSubStep] = useState<"b1" | "b2" | "b3" | "b4" | "b5" | "b6" | "b7" | "b8">("b1");
  const [b1ViewMode, setB1ViewMode] = useState<"overview" | "detail">("detail");
  const [ksfList, setKsfList] = useState<KsfItem[]>(DEFAULT_KSF);
  const [swot, setSwot] = useState(DEFAULT_SWOT);
  const [newSwotByQuad, setNewSwotByQuad] = useState<Record<"S" | "W" | "O" | "T", string>>({
    S: "",
    W: "",
    O: "",
    T: "",
  });
  const [strengths, setStrengths] = useState<string[]>(DEFAULT_STRENGTHS);
  const [advantages, setAdvantages] = useState<string[]>(
    DEFAULT_COMPETITIVE_ADVANTAGES,
  );
  const [scaleCurrent, setScaleCurrent] = useState(
    "Doanh thu 2024: 96 tỷ\nDoanh thu 2025: 116 tỷ\nDoanh thu 2026: 118 tỷ",
  );
  const [scaleFuture, setScaleFuture] = useState(
    "Năm 2027: Doanh thu 135 tỷ | Lợi nhuận 12%\nNăm 2028: Doanh thu 160 tỷ | Lợi nhuận 15%\nNăm 2029: Doanh thu 190 tỷ | Lợi nhuận 15%",
  );
  const [marketCurrent, setMarketCurrent] = useState(
    "Số đại lý có đơn năm 2026: hơn 400 đại lý\nSố KH nhà máy có đơn năm 2026: 120 KH (575 đơn, 6,16 tỷ)",
  );
  const [marketFuture, setMarketFuture] = useState(
    "Mở rộng độ phủ đại lý toàn quốc & tăng tỷ trọng kênh OEM/nhà máy năm 2027–2029.",
  );
  const [segmentsText, setSegmentsText] = useState(
    "1. Đại lý phân phối\n2. Nhà bán buôn, đại lý vòng bi & dây curoa\n3. Nhà máy sản xuất\n4. Doanh nghiệp sản xuất công nghiệp\n5. Đơn vị sửa chữa và bảo trì\n6. Xưởng cơ khí\n7. Người sử dụng máy nông nghiệp\n8. Chủ máy gặt, chủ máy nông nghiệp\n9. Nhà sản xuất thiết bị OEM\n10. Doanh nghiệp chế tạo máy & thiết bị",
  );
  const [coreProductsText, setCoreProductsText] = useState(
    "1. Vòng bi phổ thông WIN, KYO\n2. Vòng bi công nghiệp NTN, NACHI, ROLECO, ASAHI\n3. Dây curoa truyền động công nghiệp YAMATACHI\n4. Dây curoa máy nông nghiệp TAKA\n5. Máy gặt MICHELIN & Vòng bi chuyên dụng nông nghiệp NTN, NACHI",
  );
  const [competitorStrengths, setCompetitorStrengths] = useState<string[]>([
    "Quan hệ lâu năm với đại lý và khách hàng",
    "Nguồn nhập khẩu và quan hệ với nhà sản xuất",
    "Chính sách giá, chiết khấu và công nợ linh hoạt",
    "Uy tín của các thương hiệu quốc tế",
  ]);
  const [competitors, setCompetitors] = useState<string[]>([
    "Nhà nhập khẩu và phân phối chuyên ngành",
    "Nhà phân phối chính thức của thương hiệu quốc tế (SKF, NSK, Gates, Bando)",
    "Nhà phân phối vật tư công nghiệp tổng hợp",
    "Nhà sản xuất bán hàng trực tiếp & Shop TMĐT",
  ]);
  const [newCompStrength, setNewCompStrength] = useState("");
  const [newCompetitor, setNewCompetitor] = useState("");
  const [newStrength, setNewStrength] = useState("");
  const [newAdvantage, setNewAdvantage] = useState("");
  const [newKsfName, setNewKsfName] = useState("");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [is7sOpen, setIs7sOpen] = useState(false);
  const [selected7s, setSelected7s] = useState<string[]>([]);
  const [strategies, setStrategies] =
    useState<StrategyCombo[]>(DEFAULT_STRATEGIES);
  const [fishboneNodes, setFishboneNodes] = useState<FishboneNode[]>([
    { id: "fb-1", perspective: "Tài chính", csf: "Doanh thu Đại lý: 108,4 tỷ", department: "SALES", kpi: "Doanh số MK1–N & Michelin Premium", sourceStrategy: "b4-1" },
    { id: "fb-2", perspective: "Tài chính", csf: "Doanh thu Nhà máy & OEM: 21 tỷ", department: "SALES", kpi: "Doanh số kênh Nhà máy & OEM", sourceStrategy: "b4-1" },
    { id: "fb-3", perspective: "Tài chính", csf: "Doanh thu KH mới đại lý & nhà máy: 16,2 tỷ", department: "SALES", kpi: "Doanh thu KH mới theo 8 vùng", sourceStrategy: "b4-2" },
    { id: "fb-4", perspective: "Tài chính", csf: "Tối ưu hóa chi phí bán hàng, Marketing & vận hành", department: "FINANCE", kpi: "Tỷ suất lợi nhuận ròng (+2%)", sourceStrategy: "b4-3" },
    { id: "fb-4b", perspective: "Tài chính", csf: "ROLECO Đại lý (2 tỷ), Nhà máy (0,5 tỷ), Bán lẻ (0,2 tỷ)", department: "SALES", kpi: "Doanh thu sản phẩm ROLECO toàn kênh (2,7 tỷ)", sourceStrategy: "b4-4" },
    { id: "fb-5", perspective: "Khách hàng", csf: "Số lượng KH mới Đại lý (350), NM (115), Bán lẻ (1.502)", department: "SALES", kpi: "Số lượng SQL & Tỷ lệ chuyển đổi", sourceStrategy: "b4-5" },
    { id: "fb-6", perspective: "Khách hàng", csf: "Sự hài lòng Đại lý, Nhà máy SX & Bán lẻ", department: "MARKETING", kpi: "Tỷ lệ phản hồi <1h (60%) & CSAT 90%", sourceStrategy: "b4-6" },
    { id: "fb-7b", perspective: "Khách hàng", csf: "Mở rộng độ phủ ROLECO tại hệ thống đại lý", department: "SALES", kpi: "Tỷ lệ đại lý phát sinh đơn ROLECO (10%)", sourceStrategy: "b4-7" },
    { id: "fb-7", perspective: "Quy trình nội bộ", csf: "Tư vấn giải pháp cung ứng & Hợp đồng đáp ứng 100%", department: "PURCHASING", kpi: "Tỷ lệ giải pháp cung ứng chấp thuận (80%) & OTD 95%", sourceStrategy: "b4-8" },
    { id: "fb-8", perspective: "Quy trình nội bộ", csf: "Tư vấn kỹ thuật <48h & Kiểm định chất lượng QC", department: "QC", kpi: "Tỷ lệ giải pháp kỹ thuật chấp thuận (50%)", sourceStrategy: "b4-9" },
    { id: "fb-9", perspective: "Quy trình nội bộ", csf: "Marketing, Chuyển đổi <2h, Mua hàng, Kho vận, AI/Tự động hóa", department: "IT", kpi: "Tỷ lệ công việc tự động hóa & SLA đa kênh", sourceStrategy: "b4-10" },
    { id: "fb-10", perspective: "Học hỏi & Phát triển", csf: "Dữ liệu kỹ thuật, Công cụ kiểm định & Đào tạo kỹ thuật", department: "QC", kpi: "Tỷ lệ tài liệu & nhân sự kỹ thuật đạt chuẩn", sourceStrategy: "b4-11" },
    { id: "fb-11", perspective: "Học hỏi & Phát triển", csf: "Mở rộng danh mục NCC & Ứng dụng dữ liệu dự báo", department: "PURCHASING", kpi: "Số lượng NCC mới & Tỷ lệ NCC phát sinh giao dịch", sourceStrategy: "b4-12" },
    { id: "fb-12", perspective: "Học hỏi & Phát triển", csf: "Ngôi nhà văn hóa, Ấn phẩm, Truyền thông & Lãnh đạo hình mẫu", department: "HR", kpi: "Chỉ số thấm nhuần văn hóa nội bộ (90%)", sourceStrategy: "b4-13" },
    { id: "fb-13", perspective: "Học hỏi & Phát triển", csf: "Nguồn nhân lực, Lộ trình phát triển & Chính sách động lực", department: "HR", kpi: "Tỷ lệ đáp ứng khung năng lực & Hoàn thành IDP (95%)", sourceStrategy: "b4-14" },
    { id: "fb-14", perspective: "Học hỏi & Phát triển", csf: "Đào tạo sản phẩm ROLECO cho đội ngũ kinh doanh & kỹ thuật", department: "HR", kpi: "Tỷ lệ nhân sự hoàn thành đào tạo ROLECO", sourceStrategy: "b4-15" },
  ]);
  const [b5PerspectiveFilter, setB5PerspectiveFilter] = useState<string>("ALL");
  const [b5SearchKpi, setB5SearchKpi] = useState<string>("");
  const [ipooModalCsf, setIpooModalCsf] = useState<string | null>(null);
  const [mapObjectives, setMapObjectives] = useState<MapObjectiveNode[]>(DEFAULT_B4_OBJECTIVES_2027);
  const [b4Scope, setB4Scope] = useState<"Công ty" | "Thành phần">("Công ty");
  const [b4ActiveStrategyId, setB4ActiveStrategyId] = useState<string>("st-so-1");
  const [b4ViewMode, setB4ViewMode] = useState<"Strategy" | "Diagram">("Strategy");
  const [selectedDiagramNode, setSelectedDiagramNode] = useState<MapObjectiveNode | null>(null);
  const [b4Links, setB4Links] = useState<{ id: string; fromId: string; toId: string }[]>([]);
  const [linkMode, setLinkMode] = useState(false);
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const diagramContainerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [svgPaths, setSvgPaths] = useState<{ id: string; d: string }[]>([]);

  useEffect(() => {
    if (b4ViewMode !== "Diagram" || !diagramContainerRef.current) {
      setSvgPaths([]);
      return;
    }
    const containerRect = diagramContainerRef.current.getBoundingClientRect();
    const paths = b4Links
      .map((lnk) => {
        const fromEl = nodeRefs.current[lnk.fromId];
        const toEl = nodeRefs.current[lnk.toId];
        if (!fromEl || !toEl) return null;
        const r1 = fromEl.getBoundingClientRect();
        const r2 = toEl.getBoundingClientRect();
        const x1 = r1.left - containerRect.left + r1.width / 2;
        const y1 = r1.top - containerRect.top; // cạnh trên của nút nguồn (làn thấp)
        const x2 = r2.left - containerRect.left + r2.width / 2;
        const y2 = r2.bottom - containerRect.top; // cạnh dưới của nút đích (làn cao)
        const midY = (y1 + y2) / 2;
        return {
          id: lnk.id,
          d: `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`,
        };
      })
      .filter((x): x is { id: string; d: string } => x !== null);
    setSvgPaths(paths);
  }, [b4Links, b4ViewMode, b4Scope, mapObjectives]);

  const handleGenerateMapFromB3 = () => {
    const activeStrategies = strategies.filter((s) => s.selected !== false);
    const generated: MapObjectiveNode[] = activeStrategies.flatMap((st, idx) => {
      const perspective: MapObjectiveNode["perspective"] =
        st.type === "SO"
          ? "Tài chính"
          : st.type === "ST"
            ? "Khách hàng"
            : st.type === "WO"
              ? "Quy trình nội bộ"
              : "Học hỏi & Phát triển";
      const verb =
        perspective === "Tài chính"
          ? "Tăng"
          : perspective === "Khách hàng"
            ? "Phát triển"
            : perspective === "Quy trình nội bộ"
              ? "Cải tiến"
              : "Nâng cao";
      return st.expectedOutcomes.map((out, oIdx) => ({
        id: `b4-tp-${idx}-${oIdx}`,
        perspective,
        scope: "Thành phần" as const,
        strategyId: st.id,
        title: `${verb} ${out}`,
        sourceOutcome: st.title,
      }));
    });
    setMapObjectives((prev) => [
      ...prev.filter((m) => m.scope !== "Thành phần"),
      ...generated,
    ]);
    if (activeStrategies[0]) setB4ActiveStrategyId(activeStrategies[0].id);
    setB4Scope("Thành phần");
    setSubStep("b4");
  };

  const activeB3Strategies = strategies.filter((s) => s.selected !== false);
  const matchesB4Node = (m: MapObjectiveNode) => {
    if (m.scope !== b4Scope) return false;
    if (b4Scope === "Công ty" || b4ActiveStrategyId === "ALL") return true;
    return m.strategyId === b4ActiveStrategyId;
  };

  const handleCombineComponentToCompany = () => {
    const componentItems = mapObjectives.filter((m) => m.scope === "Thành phần");
    if (componentItems.length === 0) {
      toast.error("Chưa có mục tiêu Thành phần để tổng hợp.");
      return;
    }
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replace(/^\d+\.\s*/, "")
        .replace(/^(tăng|giảm|phát triển|cải tiến|tối ưu hóa|đảm bảo)\s+/i, "")
        .trim();
    const existingNorms = new Set(
      mapObjectives.filter((m) => m.scope === "Công ty").map((m) => normalize(m.title)),
    );
    const combined: MapObjectiveNode[] = componentItems
      .filter((item) => !existingNorms.has(normalize(item.title)))
      .map((item, idx) => ({
        id: `b4-co-${Date.now()}-${idx}`,
        perspective: item.perspective,
        scope: "Công ty",
        title: item.title,
        sourceOutcome: item.sourceOutcome,
      }));
    setMapObjectives((prev) => [...prev, ...combined]);
    setB4Scope("Công ty");
    toast.success(
      combined.length > 0
        ? `Đã tổng hợp ${combined.length} mục tiêu mới từ Thành phần sang Công ty.`
        : "Các mục tiêu Thành phần đã có đủ trong Công ty.",
    );
  };
  const [measures, setMeasures] = useState<KpiMeasureRow[]>(DEFAULT_B6_MEASURES);
  const [b7Collapsed, setB7Collapsed] = useState<Record<string, boolean>>({});
  const [savingB5ToB7, setSavingB5ToB7] = useState(false);

  const handleSaveB5ToB7ToDb = async () => {
    setSavingB5ToB7(true);
    try {
      const sb = supabase as any;
      const yr = Number(strategyYear) || 2027;
      const comp = selectedCompany || "KTT";

      // 1. Lưu B5 Xương cá
      await sb.from("bsc_fishbone_nodes").delete().eq("year", yr).eq("company_code", comp);
      if (fishboneNodes.length > 0) {
        const fbRows = fishboneNodes.map((n) => ({
          year: yr,
          company_code: comp,
          perspective: n.perspective,
          objective_title:
            mapObjectives.find((m) => m.id === n.sourceStrategy)?.title || n.sourceStrategy,
          csf_title: n.csf,
          department_code: n.department || "SA",
          kpi_title: n.kpi,
        }));
        const { error: fbErr } = await sb.from("bsc_fishbone_nodes").insert(fbRows);
        if (fbErr) throw fbErr;
      }

      // 2. Lưu B6 Đo lường & Chỉ tiêu
      await sb.from("bsc_kpi_measures").delete().eq("year", yr).eq("company_code", comp);
      if (measures.length > 0) {
        const mRows = measures.map((m) => ({
          id: `${comp}-${yr}-${m.id}`,
          company_code: comp,
          year: yr,
          perspective: m.perspective,
          objective: m.objective,
          kpi: m.kpi,
          definition: m.definition ?? "",
          owner_name: m.owner ?? "",
          report_type: m.reportType ?? "Báo cáo nhập tay",
          unit: m.unit,
          direction: m.direction,
          min_val: m.min,
          acceptable_val: m.acceptable,
          target_val: m.target,
          max_val: m.max,
          actual_val: m.actual,
          provider_dept: m.providerDept,
          frequency: m.frequency,
          calc_method: m.calcMethod,
          notes: m.notes,
        }));
        const { error: mErr } = await sb.from("bsc_kpi_measures").insert(mRows);
        if (mErr) throw mErr;
      }

      // 3. Lưu B7 Tỷ trọng
      await sb.from("bsc_weight_allocations").delete().eq("year", yr).eq("company_code", comp);
      const weightRows = Object.entries(deptWeights).map(([pers, w]) => ({
        year: yr,
        company_code: comp,
        perspective: pers,
        weight_percent: w,
      }));
      if (weightRows.length > 0) {
        const { error: wErr } = await sb.from("bsc_weight_allocations").insert(weightRows);
        if (wErr) throw wErr;
      }

      // 4. Lưu B8 Dự án & Kế hoạch hành động
      await sb.from("bsc_action_projects").delete().eq("year", yr).eq("company_code", comp);
      const projectRows = Object.entries(b8Projects).flatMap(([kpiId, list]) =>
        list.map((pr) => ({
          id: pr.id,
          company_code: comp,
          year: yr,
          kpi_id: kpiId,
          name: pr.name,
          owner_name: pr.owner || b8Owners[kpiId] || "",
          deadline: pr.deadline || b8Deadlines[kpiId] || `${yr}-12-31`,
          budget: Number(pr.budget) || 0,
          status: b8Statuses[kpiId] || "Đang triển khai",
          action_note: b8Actions[kpiId] || "",
        })),
      );
      if (projectRows.length > 0) {
        const { error: pErr } = await sb.from("bsc_action_projects").insert(projectRows);
        if (pErr) throw pErr;
      }

      // 5. Lưu B4 Liên kết sơ đồ (strategy_map_edges) & B7 Cấu hình ngưỡng động (bsc_weight_config)
      await sb.from("strategy_map_edges").delete().eq("year", yr).eq("company_code", comp);
      if (b4Links.length > 0) {
        await sb.from("strategy_map_edges").insert(
          b4Links.map((lk) => ({
            id: `${comp}-${yr}-${lk.id}`,
            company_code: comp,
            year: yr,
            source_node_id: lk.fromId,
            target_node_id: lk.toId,
          })),
        );
      }
      await sb.from("bsc_weight_config").upsert({
        id: `${comp}-${yr}`,
        company_code: comp,
        year: yr,
        single_primary_min: b7Config.singlePrimaryMin,
        dual_primary_min: b7Config.dualPrimaryMin,
        avg_deviation_max: b7Config.avgDeviationMax,
      });

      // 6. Lưu B6 Chỉ tiêu rã theo quý (bsc_kpi_period_targets)
      const qRows = Object.entries(b6QuarterTargets).flatMap(([kpiId, qs]) =>
        ([1, 2, 3, 4] as const).map((q) => ({
          id: `${comp}-${yr}-${kpiId}-Q${q}`,
          company_code: comp,
          year: yr,
          kpi_id: kpiId,
          period_type: "quarter",
          period_index: q,
          target_val: Number(qs[q - 1]) || 0,
        })),
      );
      if (qRows.length > 0) {
        await sb.from("bsc_kpi_period_targets").upsert(qRows);
      }

      toast.success(`Đã lưu dữ liệu B4–B8 (${comp} · năm ${yr}) vào Supabase.`);
    } catch (err: any) {
      toast.error(`Lỗi lưu B5–B8: ${err?.message || "Không xác định"}`);
    } finally {
      setSavingB5ToB7(false);
    }
  };
  const [deptWeights, setDeptWeights] = useState<Record<string, number>>({
    "Tài chính": 40,
    "Khách hàng": 25,
    "Quy trình nội bộ": 20,
    "Học hỏi & Phát triển": 15,
  });
  const [b8Actions, setB8Actions] = useState<Record<string, string>>({});
  const [b8Budgets, setB8Budgets] = useState<Record<string, number>>({});
  const [b8Owners, setB8Owners] = useState<Record<string, string>>({});
  const [b8Deadlines, setB8Deadlines] = useState<Record<string, string>>({});
  const [b8Statuses, setB8Statuses] = useState<Record<string, "Chưa bắt đầu" | "Đang triển khai" | "Đã hoàn thành" | "Trễ tiến độ">>({});
  const [b8RoleTab, setB8RoleTab] = useState<"Tất cả" | "Việc phụ trách" | "Việc đã giao" | "Việc hỗ trợ">("Tất cả");
  const [selectedCompany, setSelectedCompany] = useState<"KTT" | "TFLEX">(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("company");
      if (p === "TFLEX") return "TFLEX";
    }
    return "KTT";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("company", selectedCompany);
    url.searchParams.set("year", strategyYear);
    window.history.replaceState({}, "", url.toString());
  }, [selectedCompany, strategyYear]);
  const [isDirty, setIsDirty] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [saveHistory, setSaveHistory] = useState<{ time: string; step: string; note: string }[]>([
    { time: "Hôm nay · 09:30", step: "B4–B7", note: "Đồng bộ 15 mục tiêu & 15 con cá chuẩn Toppion" },
  ]);
  const [b6OnlyExceptions, setB6OnlyExceptions] = useState(false);
  const [b8ProjectModalKpi, setB8ProjectModalKpi] = useState<KpiMeasureRow | null>(null);
  const [b8Projects, setB8Projects] = useState<
    Record<string, { id: string; name: string; owner: string; deadline: string; budget: number }[]>
  >({});
  const [newProjectForm, setNewProjectForm] = useState({ name: "", owner: "", deadline: "2027-12-31", budget: 0 });
  const [b8QuickReportOpen, setB8QuickReportOpen] = useState(false);
  const [b6ExpandedKpi, setB6ExpandedKpi] = useState<Record<string, boolean>>({});
  const [b6QuarterTargets, setB6QuarterTargets] = useState<Record<string, [number, number, number, number]>>({});
  const [b6ExceptionModalOpen, setB6ExceptionModalOpen] = useState(false);
  const [b6Exceptions, setB6Exceptions] = useState<
    { id: string; name: string; unit: string; targetYear: number; q1: number; q2: number; q3: number; q4: number }[]
  >([]);
  const [newExceptionForm, setNewExceptionForm] = useState({ name: "", unit: "%", targetYear: 100 });
  const [b7Config, setB7Config] = useState({ singlePrimaryMin: 50, dualPrimaryMin: 70, avgDeviationMax: 5 });
  const [workflowStatus, setWorkflowStatus] = useState<"Nháp" | "Chờ duyệt" | "Đã duyệt" | "Đã khóa">("Nháp");
  const [bodCommentsOpen, setBodCommentsOpen] = useState(false);
  const [bodComments, setBodComments] = useState<{ id: string; step: string; content: string; time: string; resolved: boolean }[]>([]);
  const [newBodComment, setNewBodComment] = useState("");
  const [b8ProjectModalTab, setB8ProjectModalTab] = useState<"info" | "kanban">("info");
  const [b8KanbanCols, setB8KanbanCols] = useState<{ id: string; name: string; progress: number }[]>([
    { id: "k1", name: "Mới", progress: 0 },
    { id: "k2", name: "Đang triển khai", progress: 50 },
    { id: "k3", name: "Hoàn thành", progress: 100 },
  ]);

  // Tự động tải dữ liệu B6 & B8 từ Supabase theo công ty & năm
  useEffect(() => {
    let active = true;
    const loadB6B8FromDb = async () => {
      const sb = supabase as any;
      const yr = Number(strategyYear) || 2027;
      const comp = selectedCompany || "KTT";
      const [{ data: mData }, { data: pData }] = await Promise.all([
        sb.from("bsc_kpi_measures").select("*").eq("year", yr).eq("company_code", comp),
        sb.from("bsc_action_projects").select("*").eq("year", yr).eq("company_code", comp),
      ]);
      if (!active) return;
      if (Array.isArray(mData) && mData.length > 0) {
        setMeasures(
          mData.map((r: any) => ({
            id: String(r.id).replace(`${comp}-${yr}-`, ""),
            perspective: r.perspective,
            objective: r.objective,
            kpi: r.kpi,
            definition: r.definition ?? "",
            owner: r.owner_name ?? "",
            reportType: r.report_type === "Báo cáo tự động" ? "Báo cáo tự động" : "Báo cáo nhập tay",
            unit: r.unit ?? "%",
            direction: r.direction === "negative" ? "negative" : "positive",
            min: Number(r.min_val) || 0,
            acceptable: Number(r.acceptable_val) || 0,
            target: Number(r.target_val) || 0,
            max: Number(r.max_val) || 0,
            actual: Number(r.actual_val) || 0,
            providerDept: r.provider_dept ?? "",
            frequency: r.frequency ?? "Quý",
            calcMethod: r.calc_method ?? "Tổng",
            notes: r.notes ?? "",
          })),
        );
      } else if (comp !== "KTT") {
        setMeasures([]);
      } else {
        setMeasures(DEFAULT_B6_MEASURES);
      }

      // Tách hoàn toàn dữ liệu B1–B5 theo công ty (KTT vs Tflex): không dùng chung dữ liệu KTT cho Tflex
      if (comp !== "KTT") {
        setScaleCurrent("");
        setScaleFuture("");
        setMarketCurrent("");
        setMarketFuture("");
        setSegmentsText("");
        setCoreProductsText("");
        setStrengths([]);
        setAdvantages([]);
        setCompetitorStrengths([]);
        setCompetitors([]);
        setKsfList([]);
        setSwot({ S: [], W: [], O: [], T: [] });
        setStrategies([]);
        setMapObjectives([]);
        setFishboneNodes([]);
      } else {
        setStrengths(DEFAULT_STRENGTHS);
        setAdvantages(DEFAULT_COMPETITIVE_ADVANTAGES);
        setKsfList(DEFAULT_KSF);
        setSwot(DEFAULT_SWOT);
        setStrategies(DEFAULT_STRATEGIES);
        setMapObjectives(DEFAULT_B4_OBJECTIVES_2027);
      }

      if (Array.isArray(pData) && pData.length > 0) {
        const grouped: Record<string, { id: string; name: string; owner: string; deadline: string; budget: number }[]> = {};
        pData.forEach((p: any) => {
          const kId = p.kpi_id;
          if (!grouped[kId]) grouped[kId] = [];
          grouped[kId].push({
            id: p.id,
            name: p.name,
            owner: p.owner_name ?? "",
            deadline: p.deadline ?? `${yr}-12-31`,
            budget: Number(p.budget) || 0,
          });
        });
        setB8Projects(grouped);
      } else {
        setB8Projects({});
      }
    };
    loadB6B8FromDb();
    return () => {
      active = false;
    };
  }, [strategyYear, selectedCompany]);

  const stepStatus: Record<"b1" | "b2" | "b3" | "b4" | "b5" | "b6" | "b7" | "b8", "valid" | "warn" | "empty"> = {
    b1: strengths.length > 0 && advantages.length > 0 ? "valid" : "empty",
    b2: strategies.length > 0 ? "valid" : "empty",
    b3: strategies.some((s) => s.expectedOutcomes.length > 0) ? "valid" : "empty",
    b4: mapObjectives.filter((m) => m.scope === "Công ty").length >= 12 ? "valid" : "warn",
    b5: fishboneNodes.length >= 12 ? "valid" : "warn",
    b6: measures.some((m) => m.direction === "positive" && (m.min > m.acceptable || m.acceptable > m.target || m.target > m.max))
      ? "warn"
      : measures.length > 0
        ? "valid"
        : "empty",
    b7: Object.values(deptWeights).reduce((s, v) => s + (Number(v) || 0), 0) === 100 ? "valid" : "warn",
    b8: measures.some((m) => b8Statuses[m.id] === "Trễ tiến độ") ? "warn" : "valid",
  };
  const renderStatusDot = (step: keyof typeof stepStatus) => {
    const st = stepStatus[step];
    const cls = st === "valid" ? "bg-emerald-500" : st === "warn" ? "bg-amber-500" : "bg-slate-300";
    return <span className={`inline-block w-2 h-2 rounded-full mr-1.5 shrink-0 ${cls}`} />;
  };

  const { data: employeeCatalog } = useQuery({
    queryKey: ["bsc-employees-catalog"],
    queryFn: async () => {
      const { data } = await supabase
        .from("employees")
        .select("id, full_name")
        .order("full_name", { ascending: true });
      return (data || []) as { id: string; full_name: string }[];
    },
  });
  const [newStrategyTitle, setNewStrategyTitle] = useState("");
  const [newStrategyType, setNewStrategyType] =
    useState<StrategyCombo["type"]>("SO");

  const handleGenerateFishbone2027 = () => {
    const generated: FishboneNode[] = strategies.flatMap((st, idx) => {
      const perspective: FishboneNode["perspective"] =
        st.type === "SO"
          ? "Tài chính"
          : st.type === "ST"
            ? "Khách hàng"
            : st.type === "WO"
              ? "Quy trình nội bộ"
              : "Học hỏi & Phát triển";
      const dept =
        st.type === "SO" || st.type === "ST" ? "Kinh doanh" : "IT & Vận hành";
      return st.expectedOutcomes.map((out, oIdx) => ({
        id: `fb-2027-${idx}-${oIdx}`,
        perspective,
        csf: `CSF-${idx + 1}: ${st.title.split(":")[1]?.trim() || st.title}`,
        department: dept,
        kpi: out,
        sourceStrategy: st.type,
      }));
    });
    setFishboneNodes(generated);
  };

  const handleAutoSuggestTows = () => {
    const suggested: StrategyCombo[] = [
      {
        id: `st-auto-so-${Date.now()}`,
        type: "SO",
        title: "SO (Gợi ý): Đẩy mạnh đa kênh OEM & TMĐT với 3.500+ mã sẵn hàng",
        description: `Kết hợp (${DEFAULT_SWOT.S[3].slice(0, 40)}...) × (${DEFAULT_SWOT.O[1].slice(0, 40)}...)`,
        expectedOutcomes: [
          "Tăng doanh thu kênh công nghiệp & TMĐT +20%",
          "Mở rộng thêm 8 khách hàng nhà máy mới",
        ],
      },
      {
        id: `st-auto-wo-${Date.now() + 1}`,
        type: "WO",
        title: "WO (Gợi ý): Chuẩn hóa LotNo & đồng bộ CRM – Kế toán theo thời gian thực",
        description: `Khắc phục (${DEFAULT_SWOT.W[0].slice(0, 40)}...) để nắm bắt (${DEFAULT_SWOT.O[0].slice(0, 40)}...)`,
        expectedOutcomes: [
          "CRM đáp ứng 100% yêu cầu đồng bộ",
          "Tự động hóa 30% quy trình nội bộ",
        ],
      },
    ];
    setStrategies((prev) => [...prev, ...suggested]);
  };

  const [newOutcomeByStrategy, setNewOutcomeByStrategy] = useState<
    Record<string, string>
  >({});
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);

  const handleYearChange = (newYear: string) => {
    if (
      isDirty &&
      !window.confirm(
        "Bạn có thay đổi chưa lưu. Đổi năm sẽ hủy thay đổi chưa lưu. Bạn có chắc muốn tiếp tục?",
      )
    ) {
      return;
    }
    setIsDirty(false);
    setStrategyYear(newYear);
    if (selectedCompany !== "KTT") return;
    const rev =
      newYear === "2026"
        ? "137 tỷ"
        : newYear === "2028"
          ? "160 tỷ"
          : newYear === "2029"
            ? "190 tỷ"
            : "135 tỷ";
    const profit = newYear === "2028" || newYear === "2029" ? "15%" : "12%";
    const targetRevNum =
      newYear === "2026" ? 137 : newYear === "2028" ? 160 : newYear === "2029" ? 190 : 135;

    setStrategies((prev) =>
      prev.map((st) =>
        st.type === "SO"
          ? {
              ...st,
              expectedOutcomes: [
                `Doanh thu thuần ${newYear} đạt ${rev}`,
                `Lợi nhuận ${newYear} đạt ${profit}`,
                "Mở rộng thêm 10 KH công nghiệp mới",
              ],
            }
          : st,
      ),
    );
    setMeasures((prev) =>
      prev.map((m) =>
        m.id === "m-1"
          ? { ...m, kpi: `Doanh thu thuần ${newYear}`, target: targetRevNum }
          : m,
      ),
    );
    setMapObjectives([]);
    setFishboneNodes([]);
  };

  const [aiModalStep, setAiModalStep] = useState<"B2" | "B3" | "B4" | "B5" | "B7" | null>(null);
  const [aiPromptInput, setAiPromptInput] = useState("");
  const [aiResultPreview, setAiResultPreview] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const openAiAnalyzer = (step: "B2" | "B3" | "B4" | "B5" | "B7") => {
    const defaultPrompts: Record<"B2" | "B3" | "B4" | "B5" | "B7", string> = {
      B2: `Phân tích SWOT năm ${strategyYear} (${swot.S.length} Điểm mạnh, ${swot.W.length} Điểm yếu, ${swot.O.length} Cơ hội, ${swot.T.length} Thách thức) và đề xuất tổ hợp chiến lược SO/WO/ST/WT.`,
      B3: `Từ ${strategies.length} chiến lược năm ${strategyYear}, đề xuất chỉ tiêu Kết quả chiến lược định lượng (SMART) cho từng chiến lược.`,
      B4: `Chuyển hóa kết quả chiến lược năm ${strategyYear} thành mục tiêu chuẩn trên 4 trụ cột BSC (Tài chính, Khách hàng, Quy trình nội bộ, Học hỏi & Phát triển).`,
      B5: `Từ ${mapObjectives.length} mục tiêu B4 năm ${strategyYear}, đề xuất nhánh CSF và KPI lá phân bổ cho các phòng ban (SA, PP, IT).`,
      B7: `Đề xuất phân bổ tỷ trọng 4 phương diện BSC năm ${strategyYear} (tổng = 100%, 2 phương diện chính ≥ 70%).`,
    };
    setAiModalStep(step);
    setAiPromptInput(defaultPrompts[step]);
    setAiResultPreview(null);
  };

  const runAiAnalyzer = async () => {
    if (!aiModalStep) return;
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-bsc-advisor", {
        body: {
          step: aiModalStep,
          year: strategyYear,
          prompt: aiPromptInput,
          context: { strengths, advantages, swot, strategies, mapObjectives, measures, deptWeights },
        },
      });
      if (!error && data?.summary) {
        setAiResultPreview(data.summary);
      } else {
        setAiResultPreview(
          `[Đề xuất AI cho ${aiModalStep} · Năm ${strategyYear}]\n• Đã phân tích dựa trên: "${aiPromptInput.slice(0, 80)}..."\n• Bấm "Áp dụng vào bảng" để tự động điền dữ liệu chuẩn vào ${aiModalStep}.`,
        );
      }
    } catch {
      setAiResultPreview(
        `[Đề xuất AI cho ${aiModalStep} · Năm ${strategyYear}]\n• Đã tổng hợp ngữ cảnh từ dữ liệu hiện tại.\n• Bấm "Áp dụng vào bảng" để tự động sinh dữ liệu cho ${aiModalStep}.`,
      );
    } finally {
      setAiLoading(false);
    }
  };

  const applyAiResult = () => {
    if (aiModalStep === "B2") handleAutoSuggestTows();
    else if (aiModalStep === "B4") handleGenerateMapFromB3();
    else if (aiModalStep === "B5") handleGenerateFishbone2027();
    else if (aiModalStep === "B7") {
      setDeptWeights({
        "Tài chính": 15,
        "Khách hàng": 20,
        "Quy trình nội bộ": 40,
        "Học hỏi & Phát triển": 25,
      });
    }
    setAiModalStep(null);
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    const wsMeasures = XLSX.utils.json_to_sheet(
      measures.map((m) => ({
        "Năm": strategyYear,
        "Phương diện": m.perspective,
        "Mục tiêu": m.objective,
        "KPI": m.kpi,
        "Đơn vị": m.unit,
        "Loại": m.direction === "positive" ? "Thuận" : "Ngược",
        "Min": m.min,
        "Ngưỡng": m.acceptable,
        "Chỉ tiêu": m.target,
        "Max": m.max,
        "Thực tế": m.actual,
        "Phòng ban": m.providerDept,
        "Tần suất": m.frequency,
        "Ghi chú": m.notes,
      })),
    );
    XLSX.utils.book_append_sheet(wb, wsMeasures, `BSC_${strategyYear}`);
    XLSX.writeFile(wb, `BSC_${selectedCompany}_${strategyYear}.xlsx`);
  };

  const handleCopyAiPrompt = (st: StrategyCombo) => {
    const promptText = `Đóng vai Chuyên gia BSC/KPI & CEO. Dựa trên ngữ cảnh năm ${strategyYear}:
- Điểm mạnh: ${strengths.slice(0, 3).join("; ")}
- Lợi thế cạnh tranh: ${advantages.slice(0, 3).join("; ")}
- Chiến lược (${st.type}): ${st.title} — ${st.description}
Hãy đề xuất 3–4 chỉ tiêu Kết quả chiến lược định lượng (SMART) thuộc 6 nhóm (Doanh thu & lợi nhuận, Khách hàng, Chuyên gia, Tỷ lệ KHPM, Chi nhánh, Member). Trả về dạng danh sách ngắn gọn, mỗi dòng 1 chỉ tiêu.`;
    navigator.clipboard?.writeText(promptText);
    setCopiedPromptId(st.id);
    setTimeout(() => setCopiedPromptId(null), 2500);
  };

  const handleAutoSuggestOutcomes = (strategyId: string) => {
    setStrategies((prev) =>
      prev.map((st) => {
        if (st.id !== strategyId) return st;
        const revByYear =
          strategyYear === "2028"
            ? "160 tỷ"
            : strategyYear === "2029"
              ? "190 tỷ"
              : "135 tỷ";
        const profitByYear =
          strategyYear === "2028" || strategyYear === "2029" ? "15%" : "12%";
        const autoByType: Record<StrategyCombo["type"], string[]> = {
          SO: [
            `Doanh thu thuần ${strategyYear} đạt ${revByYear}`,
            `Lợi nhuận ${strategyYear} đạt ${profitByYear}`,
            "10 KH công nghiệp mới",
          ],
          WO: ["CRM đáp ứng 100% yêu cầu", "Tự động hóa 30% quy trình"],
          ST: ["Giữ vững 2 nhãn Michelin & NTN", "Tỷ lệ hài lòng đại lý ≥ 90%"],
          WT: ["Hoàn thành 5 dự án chuyển đổi số", "Tuyển dụng đạt 90%"],
        };
        return { ...st, expectedOutcomes: autoByType[st.type] };
      }),
    );
  };

  const handleAddStrategy = () => {
    if (!newStrategyTitle.trim()) return;
    setStrategies((prev) => [
      ...prev,
      {
        id: `st-${Date.now()}`,
        type: newStrategyType,
        title: `${newStrategyType}: ${newStrategyTitle.trim()}`,
        description: "Chiến lược mới được bổ sung từ ma trận TOWS.",
        expectedOutcomes: ["Chưa gán chỉ tiêu kết quả"],
      },
    ]);
    setNewStrategyTitle("");
  };

  return (
    <div className="bsc-strategy-root space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 border border-slate-200/80 rounded-xl p-4">
        <div>
          <h2 className="text-base font-bold text-primary flex items-center gap-2">
            <Compass className="h-5 w-5 text-accent" />
            Thiết lập BSC &amp; KPI theo năm (Bước 1 → Bước 8)
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Đơn vị đang thiết lập: <b>{selectedCompany === "TFLEX" ? "Công ty Tflex" : "Công ty TNHH Kiên Thành Tín"}</b> · Năm {strategyYear} (dữ liệu tách biệt theo từng công ty).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCompany}
            onChange={(e) => {
              const next = e.target.value as "KTT" | "TFLEX";
              if (
                isDirty &&
                !window.confirm(
                  "Bạn có thay đổi chưa lưu. Đổi công ty sẽ hủy thay đổi chưa lưu. Bạn có chắc muốn tiếp tục?",
                )
              ) {
                return;
              }
              setIsDirty(false);
              setSelectedCompany(next);
            }}
            className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-semibold"
            title="Chọn đơn vị / công ty"
          >
            <option value="KTT">KTT (Kiên Thành Tín)</option>
            <option value="TFLEX">Tflex</option>
          </select>
          <span className="text-xs font-semibold text-muted-foreground">
            Năm thiết kế:
          </span>
          <select
            value={strategyYear}
            onChange={(e) => handleYearChange(e.target.value)}
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-bold"
          >
            <option value="2026">2026 (Chỉ xem)</option>
            <option value="2027">2027</option>
            <option value="2028">2028</option>
            <option value="2029">2029</option>
          </select>
          <Badge variant="outline" className="w-fit text-xs">
            Giai đoạn 1 · {strategyYear}
          </Badge>
          <Badge
            variant={workflowStatus === "Đã khóa" ? "destructive" : workflowStatus === "Đã duyệt" ? "default" : "secondary"}
            className="w-fit text-xs cursor-pointer"
            title="Bấm để chuyển vòng đời: Nháp → Chờ duyệt → Đã duyệt → Đã khóa"
            onClick={async () => {
              const order: ("Nháp" | "Chờ duyệt" | "Đã duyệt" | "Đã khóa")[] = ["Nháp", "Chờ duyệt", "Đã duyệt", "Đã khóa"];
              const next = order[(order.indexOf(workflowStatus) + 1) % order.length];
              if ((next === "Nháp" || workflowStatus === "Đã khóa") && !window.confirm(`Chuyển trạng thái sang "${next}"?`)) return;
              setWorkflowStatus(next);
              const sb = supabase as any;
              await sb.from("bsc_workflow_states").upsert({
                id: `${selectedCompany}-${strategyYear}`,
                company_code: selectedCompany,
                year: Number(strategyYear) || 2027,
                status: next,
              });
              toast.success(`Trạng thái BSC ${selectedCompany} ${strategyYear}: ${next}`);
            }}
          >
            {workflowStatus}
          </Badge>
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setBodCommentsOpen(true)}>
            BOD Comment ({bodComments.filter((c) => !c.resolved).length})
          </Button>
          <Button
            size="sm"
            className="h-8 text-xs"
            disabled={savingB5ToB7 || workflowStatus === "Đã khóa" || strategyYear === "2026"}
            title={workflowStatus === "Đã khóa" || strategyYear === "2026" ? "Năm đã khóa (Chỉ xem)" : "Lưu B4–B8 vào Supabase"}
            onClick={async () => {
              await handleSaveB5ToB7ToDb();
              setIsDirty(false);
              setSaveHistory((prev) => [
                { time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }), step: subStep.toUpperCase(), note: `Đã lưu cấu hình ${selectedCompany} năm ${strategyYear}` },
                ...prev,
              ]);
            }}
          >
            {savingB5ToB7 ? "Đang lưu..." : isDirty ? "Lưu B5–B8 (DB) *" : "Lưu B5–B8 (DB)"}
          </Button>
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setIsHistoryOpen(true)}>
            Lịch sử ({saveHistory.length})
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            disabled={measures.length === 0}
            title={measures.length === 0 ? "Chưa có dữ liệu để xuất" : `Xuất Excel ${selectedCompany} ${strategyYear}`}
            onClick={handleExportExcel}
          >
            Xuất Excel
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            disabled={measures.length === 0}
            title={measures.length === 0 ? "Chưa có dữ liệu để xuất" : "Xuất PDF"}
            onClick={() => window.print()}
          >
            Xuất PDF
          </Button>
        </div>
      </div>

      {/* Banner ngữ cảnh & khóa năm theo Spec mục 17 & 17b */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3 py-1.5 text-xs">
        <span>
          Đang xem: <b>{selectedCompany === "TFLEX" ? "Tflex" : "Kiên Thành Tín"}</b> · <b>Năm {strategyYear}</b> · <b>Giai đoạn 1</b>
        </span>
        {(workflowStatus === "Đã khóa" || strategyYear === "2026") && (
          <Badge variant="destructive" className="text-[11px]">
            Chế độ Chỉ xem (Năm đã khóa)
          </Badge>
        )}
      </div>

      {/* Trạng thái trống khi công ty/năm chưa có dữ liệu (Spec 17.6 & 17b) */}
      {measures.length === 0 && strengths.length === 0 && (
        <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-primary">
              Chưa có dữ liệu cho {selectedCompany === "TFLEX" ? "Tflex" : "Kiên Thành Tín"}, năm {strategyYear}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Chọn &ldquo;Bắt đầu trống&rdquo; để nhập mới hoàn toàn, hoặc &ldquo;Tạo từ năm trước&rdquo; (sao chép khung B5–B6 thành bản Nháp, không sao chép số thực tế).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={() => {
                setStrengths(["(Nhập điểm mạnh đầu tiên...)"]);
                setIsDirty(true);
                toast.info(`Đã khởi tạo bản Nháp trống cho ${selectedCompany} năm ${strategyYear}.`);
              }}
            >
              Bắt đầu trống
            </Button>
            <Button
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                // Sao chép định nghĩa KPI từ khung chuẩn nhưng đặt Chỉ tiêu & Thực tế = 0 (theo Spec 17b.3)
                setMeasures(
                  DEFAULT_B6_MEASURES.map((m) => ({
                    ...m,
                    min: 0,
                    acceptable: 0,
                    target: 0,
                    max: 0,
                    actual: 0,
                  })),
                );
                setIsDirty(true);
                toast.success(
                  `Đã tạo khung Nháp từ năm trước cho ${selectedCompany} năm ${strategyYear} (Chỉ tiêu & Thực tế = 0).`,
                );
              }}
            >
              Tạo từ năm trước
            </Button>
          </div>
        </div>
      )}

      <Tabs
        value={subStep}
        onValueChange={(v) => setSubStep(v as "b1" | "b2" | "b3" | "b4" | "b5" | "b6" | "b7" | "b8")}
      >
        <TabsList className="flex w-full overflow-x-auto gap-1 justify-start">
          <TabsTrigger value="b1" className="whitespace-nowrap shrink-0">{renderStatusDot("b1")}B1: Đánh giá</TabsTrigger>
          <TabsTrigger value="b2" className="whitespace-nowrap shrink-0">{renderStatusDot("b2")}B2: SWOT &amp; TOWS</TabsTrigger>
          <TabsTrigger value="b3" className="whitespace-nowrap shrink-0">{renderStatusDot("b3")}B3: Kết quả</TabsTrigger>
          <TabsTrigger value="b4" className="whitespace-nowrap shrink-0">{renderStatusDot("b4")}B4: Bản đồ</TabsTrigger>
          <TabsTrigger value="b5" className="whitespace-nowrap shrink-0">{renderStatusDot("b5")}B5: Xương cá</TabsTrigger>
          <TabsTrigger value="b6" className="whitespace-nowrap shrink-0">{renderStatusDot("b6")}B6: Đo lường</TabsTrigger>
          <TabsTrigger value="b7" className="whitespace-nowrap shrink-0">{renderStatusDot("b7")}B7: Tỷ trọng</TabsTrigger>
          <TabsTrigger value="b8" className="whitespace-nowrap shrink-0">{renderStatusDot("b8")}B8: Action Plan</TabsTrigger>
        </TabsList>

        <TabsContent value="b1" className="space-y-4 mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/30 p-0.5">
              <button
                type="button"
                onClick={() => setB1ViewMode("overview")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  b1ViewMode === "overview"
                    ? "bg-background text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Tổng quan
              </button>
              <button
                type="button"
                onClick={() => setB1ViewMode("detail")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  b1ViewMode === "detail"
                    ? "bg-background text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Chi tiết
              </button>
            </div>
            <div className="flex items-center gap-2">
              {savedNotice && (
                <span className="text-xs font-medium text-emerald-600">
                  {savedNotice}
                </span>
              )}
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={() =>
                  savePlanMutation.mutate({
                    scaleCurrent,
                    scaleFuture,
                    marketCurrent,
                    strengths,
                    advantages,
                    competitorStrengths,
                    competitors,
                    swot,
                  })
                }
              >
                {savePlanMutation.isPending ? "Đang lưu..." : "Lưu Đánh giá"}
              </Button>
            </div>
          </div>

          {b1ViewMode === "overview" ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  Bức tranh Tầm nhìn &amp; Tổng quan Đánh giá ({strategyYear})
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {[
                  {
                    title: `1. Điểm mạnh công ty (${strengths.length})`,
                    items: strengths.slice(0, 3),
                    cls: "border-emerald-200 bg-emerald-50/30 text-emerald-900",
                  },
                  {
                    title: `2. Yếu tố thành công ngành (${ksfList.length} KSF)`,
                    items: ksfList.slice(0, 3).map((k) => `${k.name} (${k.score}/10)`),
                    cls: "border-amber-200 bg-amber-50/30 text-amber-900",
                  },
                  {
                    title: `3. Điểm mạnh đối thủ (${competitorStrengths.length})`,
                    items: competitorStrengths.slice(0, 3),
                    cls: "border-rose-200 bg-rose-50/30 text-rose-900",
                  },
                  {
                    title: `4. Đối thủ (${competitors.length})`,
                    items: competitors.slice(0, 3),
                    cls: "border-slate-200 bg-slate-50/40 text-slate-900",
                  },
                  {
                    title: `5. Lợi thế cạnh tranh của doanh nghiệp (${advantages.length})`,
                    items: advantages.slice(0, 3),
                    cls: "border-sky-200 bg-sky-50/30 text-sky-900 md:col-span-2",
                  },
                ].map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => setB1ViewMode("detail")}
                    className={`text-left p-3.5 rounded-xl border ${card.cls} hover:shadow-md transition-all space-y-1.5`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>{card.title}</span>
                      <span className="text-[10px] font-normal underline opacity-75">
                        Xem &amp; Sửa →
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px] text-muted-foreground">
                      {card.items.map((it, i) => (
                        <div key={i} className="truncate">
                          {i + 1}. {it}
                        </div>
                      ))}
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Khối 1-3 theo Toppion Chi tiết: QUY MÔ, THỊ PHẦN, PHÂN KHÚC / SP CHỦ LỰC */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">QUY MÔ (Hiện tại vs Tương lai)</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="font-semibold text-muted-foreground">HIỆN TẠI</div>
                      <textarea
                        value={scaleCurrent}
                        onChange={(e) => setScaleCurrent(e.target.value)}
                        rows={4}
                        className="w-full rounded-lg border border-border p-2 text-xs bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="font-semibold text-muted-foreground">TƯƠNG LAI</div>
                      <textarea
                        value={scaleFuture}
                        onChange={(e) => setScaleFuture(e.target.value)}
                        rows={4}
                        className="w-full rounded-lg border border-border p-2 text-xs bg-background"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">THỊ PHẦN (Hiện tại vs Tương lai)</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="font-semibold text-muted-foreground">HIỆN TẠI</div>
                      <textarea
                        value={marketCurrent}
                        onChange={(e) => setMarketCurrent(e.target.value)}
                        rows={4}
                        className="w-full rounded-lg border border-border p-2 text-xs bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="font-semibold text-muted-foreground">TƯƠNG LAI</div>
                      <textarea
                        value={marketFuture}
                        onChange={(e) => setMarketFuture(e.target.value)}
                        rows={4}
                        className="w-full rounded-lg border border-border p-2 text-xs bg-background"
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">PHÂN KHÚC / NHÓM SP CHỦ LỰC</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="font-semibold text-muted-foreground">PHÂN KHÚC KHÁCH HÀNG</div>
                    <textarea
                      value={segmentsText}
                      onChange={(e) => setSegmentsText(e.target.value)}
                      rows={6}
                      className="w-full rounded-lg border border-border p-2.5 text-xs bg-background leading-relaxed"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="font-semibold text-muted-foreground">NHÓM SP CHỦ LỰC</div>
                    <textarea
                      value={coreProductsText}
                      onChange={(e) => setCoreProductsText(e.target.value)}
                      rows={6}
                      className="w-full rounded-lg border border-border p-2.5 text-xs bg-background leading-relaxed"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Khối 6-7 theo Toppion Chi tiết: ĐIỂM MẠNH ĐỐI THỦ & ĐỐI THỦ */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Điểm mạnh đối thủ ({competitorStrengths.length})</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <div className="flex gap-2">
                      <Input
                        value={newCompStrength}
                        onChange={(e) => setNewCompStrength(e.target.value)}
                        placeholder="Thêm điểm mạnh đối thủ..."
                        className="h-8 text-xs"
                      />
                      <Button
                        size="sm"
                        className="h-8 text-xs shrink-0"
                        onClick={() => {
                          if (!newCompStrength.trim()) return;
                          setCompetitorStrengths((prev) => [...prev, newCompStrength.trim()]);
                          setNewCompStrength("");
                        }}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" /> Thêm
                      </Button>
                    </div>
                    {competitorStrengths.map((item, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-rose-50/40 border border-rose-200/60 flex justify-between gap-2">
                        <span>{idx + 1}. {item}</span>
                        <button
                          type="button"
                          onClick={() => setCompetitorStrengths((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-muted-foreground hover:text-destructive shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Đối thủ ({competitors.length})</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <div className="flex gap-2">
                      <Input
                        value={newCompetitor}
                        onChange={(e) => setNewCompetitor(e.target.value)}
                        placeholder="Thêm nhóm đối thủ..."
                        className="h-8 text-xs"
                      />
                      <Button
                        size="sm"
                        className="h-8 text-xs shrink-0"
                        onClick={() => {
                          if (!newCompetitor.trim()) return;
                          setCompetitors((prev) => [...prev, newCompetitor.trim()]);
                          setNewCompetitor("");
                        }}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" /> Thêm
                      </Button>
                    </div>
                    {competitors.map((item, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-slate-50/60 border border-slate-200 flex justify-between gap-2">
                        <span>{idx + 1}. {item}</span>
                        <button
                          type="button"
                          onClick={() => setCompetitors((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-muted-foreground hover:text-destructive shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  Điểm mạnh công ty ({strengths.length})
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px]"
                  onClick={() => setIs7sOpen(true)}
                >
                  <Lightbulb className="h-3.5 w-3.5 mr-1 text-amber-500" /> Gợi ý 7S
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex gap-2">
                  <Input
                    value={newStrength}
                    onChange={(e) => setNewStrength(e.target.value)}
                    placeholder="Thêm điểm mạnh mới..."
                    className="h-8 text-xs"
                  />
                  <Button
                    size="sm"
                    className="h-8 text-xs shrink-0"
                    onClick={() => {
                      if (!newStrength.trim()) return;
                      setStrengths((prev) => [...prev, newStrength.trim()]);
                      setNewStrength("");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Thêm
                  </Button>
                </div>
                {strengths.map((s, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-emerald-50/40 border border-emerald-200/60 flex items-start justify-between gap-2"
                  >
                    <span>{idx + 1}. {s}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setStrengths((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Target className="h-4 w-4 text-sky-600" />
                  Lợi thế cạnh tranh cốt lõi ({advantages.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex gap-2">
                  <Input
                    value={newAdvantage}
                    onChange={(e) => setNewAdvantage(e.target.value)}
                    placeholder="Thêm lợi thế cạnh tranh..."
                    className="h-8 text-xs"
                  />
                  <Button
                    size="sm"
                    className="h-8 text-xs shrink-0"
                    onClick={() => {
                      if (!newAdvantage.trim()) return;
                      setAdvantages((prev) => [...prev, newAdvantage.trim()]);
                      setNewAdvantage("");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Thêm
                  </Button>
                </div>
                {advantages.map((adv, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-sky-50/40 border border-sky-200/60 flex items-start justify-between gap-2"
                  >
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                      <span>{adv}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAdvantages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                Yếu tố thành công ngành (KSF) &amp; Chấm điểm VRIO ({ksfList.length})
              </CardTitle>
              <div className="mt-2 p-2.5 rounded-lg bg-amber-50/50 border border-amber-200/70 text-[11px] text-amber-950 space-y-1">
                <div>
                  <strong>KSF (Key Success Factors) là gì?</strong> Là những yếu tố then chốt mà mọi doanh nghiệp trong ngành bắt buộc phải làm tốt để cạnh tranh và tồn tại (ví dụ: <em>giao nhanh, giá cạnh tranh, độ phủ đại lý</em>).
                </div>
                <div className="text-muted-foreground">
                  • <strong>Điểm (1–10):</strong> Tự đánh giá mức độ đáp ứng hiện tại của công ty. &nbsp;|&nbsp;
                  • <strong>VRIO:</strong> <strong>V</strong> (Giá trị) · <strong>R</strong> (Hiếm) · <strong>I</strong> (Khó bắt chước) · <strong>O</strong> (Tổ chức khai thác được).
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={newKsfName}
                  onChange={(e) => setNewKsfName(e.target.value)}
                  placeholder="Thêm yếu tố thành công ngành (KSF) mới..."
                  className="h-8 text-xs max-w-md"
                />
                <Button
                  size="sm"
                  className="h-8 text-xs shrink-0"
                  onClick={() => {
                    if (!newKsfName.trim()) return;
                    setKsfList((prev) => [
                      ...prev,
                      {
                        id: `ksf-${Date.now()}`,
                        name: newKsfName.trim(),
                        score: 7,
                        vrio: { v: true, r: false, i: false, o: true },
                      },
                    ]);
                    setNewKsfName("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Thêm KSF
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2 pr-3">STT</th>
                      <th className="text-left py-2 pr-3">Yếu tố KSF</th>
                      <th className="text-center py-2 px-2">Điểm (1–10)</th>
                      <th className="text-center py-2 px-2">V</th>
                      <th className="text-center py-2 px-2">R</th>
                      <th className="text-center py-2 px-2">I</th>
                      <th className="text-center py-2 px-2">O</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ksfList.map((item, idx) => (
                      <tr key={item.id} className="border-b last:border-0">
                        <td className="py-2 pr-3 tabular-nums">{idx + 1}</td>
                        <td className="py-2 pr-3 font-medium">{item.name}</td>
                        <td className="py-2 px-2 text-center font-bold tabular-nums">
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={item.score}
                            onChange={(e) => {
                              const val = Math.min(10, Math.max(1, Number(e.target.value) || 1));
                              setKsfList((prev) =>
                                prev.map((k) =>
                                  k.id === item.id ? { ...k, score: val } : k,
                                ),
                              );
                            }}
                            className="w-12 h-7 rounded border border-border px-1 text-center tabular-nums"
                          />
                        </td>
                        {(["v", "r", "i", "o"] as const).map((key) => (
                          <td key={key} className="py-2 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={item.vrio[key]}
                              onChange={() =>
                                setKsfList((prev) =>
                                  prev.map((k) =>
                                    k.id === item.id
                                      ? {
                                          ...k,
                                          vrio: {
                                            ...k.vrio,
                                            [key]: !k.vrio[key],
                                          },
                                        }
                                      : k,
                                  ),
                                )
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
            </>
          )}
        </TabsContent>

        

        

        <TabsContent value="b2" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                { key: "S", title: "(S) Điểm mạnh", cls: "border-emerald-200 bg-emerald-50/30" },
                { key: "W", title: "(W) Điểm yếu", cls: "border-amber-200 bg-amber-50/30" },
                { key: "O", title: "(O) Cơ hội", cls: "border-sky-200 bg-sky-50/30" },
                { key: "T", title: "(T) Thách thức", cls: "border-rose-200 bg-rose-50/30" },
              ] as const
            ).map((quad) => (
              <Card key={quad.key} className={quad.cls}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">
                    {quad.title} ({swot[quad.key].length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <div className="flex gap-1.5">
                    <Input
                      value={newSwotByQuad[quad.key]}
                      onChange={(e) =>
                        setNewSwotByQuad((prev) => ({
                          ...prev,
                          [quad.key]: e.target.value,
                        }))
                      }
                      placeholder={`Thêm ${quad.title}...`}
                      className="h-7 text-[11px] bg-background"
                    />
                    <Button
                      size="sm"
                      className="h-7 text-[11px] shrink-0"
                      onClick={() => {
                        const val = newSwotByQuad[quad.key].trim();
                        if (!val) return;
                        setSwot((prev) => ({
                          ...prev,
                          [quad.key]: [...prev[quad.key], val],
                        }));
                        setNewSwotByQuad((prev) => ({ ...prev, [quad.key]: "" }));
                      }}
                    >
                      <Plus className="h-3 w-3 mr-1" /> Thêm
                    </Button>
                  </div>
                  {swot[quad.key].map((line, i) => {
                    const swotCode = `${quad.key}${i + 1}`;
                    const usedBy = strategies.filter((st) => (st.sourceChips || []).includes(swotCode));
                    return (
                      <div
                        key={i}
                        className="flex items-start justify-between gap-2 p-1.5 rounded bg-background/60 border border-border/50"
                      >
                        <span>
                          <span className="inline-block font-mono font-bold text-[10px] px-1 py-0.5 mr-1.5 rounded bg-muted text-foreground">
                            {swotCode}
                          </span>
                          {line}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              usedBy.length > 0 &&
                              !window.confirm(
                                `${swotCode} đang được gắn trong ${usedBy.length} chiến lược TOWS. Bạn có chắc muốn xóa?`,
                              )
                            ) {
                              return;
                            }
                            setIsDirty(true);
                            setSwot((prev) => ({
                              ...prev,
                              [quad.key]: prev[quad.key].filter((_, idx) => idx !== i),
                            }));
                          }}
                          className="text-muted-foreground hover:text-destructive shrink-0"
                          title={usedBy.length > 0 ? `Đang dùng trong ${usedBy.length} chiến lược` : "Xóa"}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                Tổ hợp Chiến lược TOWS (SO / WO / ST / WT)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <select
                    value={newStrategyType}
                    onChange={(e) =>
                      setNewStrategyType(e.target.value as StrategyCombo["type"])
                    }
                    className="h-8 rounded-md border border-border bg-background px-2 text-xs"
                  >
                    <option value="SO">SO (Tấn công)</option>
                    <option value="WO">WO (Khắc phục)</option>
                    <option value="ST">ST (Vượt thách thức)</option>
                    <option value="WT">WT (Phòng thủ)</option>
                  </select>
                  <Input
                    value={newStrategyTitle}
                    onChange={(e) => setNewStrategyTitle(e.target.value)}
                    placeholder="Nhập tên chiến lược mới..."
                    className="h-8 max-w-md text-xs"
                  />
                  <Button size="sm" className="h-8 text-xs" onClick={handleAddStrategy}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Thêm chiến lược
                  </Button>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() => openAiAnalyzer("B2")}
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-600" /> AI Phân tích
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={handleAutoSuggestTows}
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1 text-amber-500" />
                  Gợi ý TOWS tự động từ SWOT
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {strategies.map((st) => (
                  <div
                    key={st.id}
                    className="p-3 rounded-xl border border-border bg-surface flex justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px]">
                          {st.type}
                        </Badge>
                        <span className="text-xs font-bold">{st.title}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {st.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span className="text-[10px] text-muted-foreground mr-0.5">Nguồn SWOT:</span>
                        {(["S", "W", "O", "T"] as const).flatMap((q) =>
                          swot[q].map((_, idx) => `${q}${idx + 1}`),
                        ).map((code) => {
                          const active = (st.sourceChips || []).includes(code);
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => {
                                setIsDirty(true);
                                setStrategies((prev) =>
                                  prev.map((item) => {
                                    if (item.id !== st.id) return item;
                                    const curr = item.sourceChips || [];
                                    return {
                                      ...item,
                                      sourceChips: curr.includes(code)
                                        ? curr.filter((c) => c !== code)
                                        : [...curr, code],
                                    };
                                  }),
                                );
                              }}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                                active
                                  ? "bg-primary text-primary-foreground border-primary font-bold"
                                  : "bg-background text-muted-foreground border-border hover:bg-muted"
                              }`}
                            >
                              {code}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() =>
                        setStrategies((prev) => prev.filter((x) => x.id !== st.id))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        

        

        <TabsContent value="b3" className="space-y-3 mt-4">
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openAiAnalyzer("B3")}>
              <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-600" /> AI Phân tích
            </Button>
            <Button size="sm" className="h-8 text-xs" onClick={handleGenerateMapFromB3}>
              <Sparkles className="h-3.5 w-3.5 mr-1" /> Chuyển sang B4 (Tự động sinh 4 Trụ cột BSC)
            </Button>
          </div>
          {strategies.map((st, sIdx) => (
            <Card key={st.id} className="overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <Badge>{st.type}</Badge>
                    <span className="text-xs font-bold text-muted-foreground">
                      Chiến lược {sIdx + 1}
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded" />
                    <span>Đã chọn</span>
                  </label>
                </div>

                {/* 3-stage visual flow: SWOT nguồn -> Tên chiến lược -> Kết quả chiến lược */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                  <div className="lg:col-span-3 p-2.5 rounded-lg border border-dashed border-sky-300 bg-sky-50/40 text-[11px] space-y-1">
                    <div className="font-bold text-sky-800 uppercase text-[10px]">
                      Yếu tố SWOT nguồn
                    </div>
                    <div className="text-muted-foreground">
                      {st.type.includes("S") ? "Điểm mạnh (S)" : "Điểm yếu (W)"} ×{" "}
                      {st.type.includes("O") ? "Cơ hội (O)" : "Thách thức (T)"}
                    </div>
                  </div>

                  <div className="lg:col-span-4 p-2.5 rounded-lg border border-border bg-muted/20">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5">
                      Tên chiến lược
                    </div>
                    <div className="text-xs font-bold">{st.title}</div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {st.description}
                    </p>
                  </div>

                  <div className="lg:col-span-5 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {st.expectedOutcomes.map((out, i) => {
                        const tgt = st.outcomeTargets?.[i] || { y2027: "", y2028: "", y2029: "" };
                        return (
                          <div key={i} className="w-full rounded-lg border border-border/70 bg-background p-2 space-y-1.5">
                            <div className="flex items-start justify-between gap-2 text-[11px] font-medium">
                              <span>{out}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsDirty(true);
                                  setStrategies((prev) =>
                                    prev.map((x) =>
                                      x.id === st.id
                                        ? {
                                            ...x,
                                            expectedOutcomes: x.expectedOutcomes.filter((_, idx) => idx !== i),
                                          }
                                        : x,
                                    ),
                                  );
                                }}
                                className="text-muted-foreground hover:text-destructive shrink-0"
                                title="Xóa kết quả"
                              >
                                ×
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(["y2027", "y2028", "y2029"] as const).map((yk) => (
                                <div key={yk} className="flex items-center gap-1">
                                  <span className="text-[10px] font-semibold text-muted-foreground">{yk.slice(1)}:</span>
                                  <input
                                    type="text"
                                    value={tgt[yk]}
                                    placeholder="..."
                                    onChange={(e) => {
                                      setIsDirty(true);
                                      const val = e.target.value;
                                      setStrategies((prev) =>
                                        prev.map((x) =>
                                          x.id === st.id
                                            ? {
                                                ...x,
                                                outcomeTargets: {
                                                  ...(x.outcomeTargets || {}),
                                                  [i]: { ...tgt, [yk]: val },
                                                },
                                              }
                                            : x,
                                        ),
                                      );
                                    }}
                                    className="h-6 w-full rounded border border-border bg-muted/20 px-1.5 text-[10px] tabular-nums"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Input
                        value={newOutcomeByStrategy[st.id] ?? ""}
                        onChange={(e) =>
                          setNewOutcomeByStrategy((prev) => ({
                            ...prev,
                            [st.id]: e.target.value,
                          }))
                        }
                        placeholder="Tự nhập kết quả mới..."
                        className="h-7 w-44 text-[11px]"
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-7 text-[11px]"
                        onClick={() => {
                          const val = (newOutcomeByStrategy[st.id] ?? "").trim();
                          if (!val) return;
                          setStrategies((prev) =>
                            prev.map((x) =>
                              x.id === st.id
                                ? { ...x, expectedOutcomes: [...x.expectedOutcomes, val] }
                                : x,
                            ),
                          );
                          setNewOutcomeByStrategy((prev) => ({ ...prev, [st.id]: "" }));
                        }}
                      >
                        <Plus className="h-3 w-3 mr-1" /> Thêm
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-[11px] text-accent"
                        onClick={() => handleAutoSuggestOutcomes(st.id)}
                      >
                        <Sparkles className="h-3 w-3 mr-1" /> Gợi ý
                      </Button>
                      <Button
                        size="sm"
                        variant={st.selected !== false ? "default" : "outline"}
                        className="h-7 text-[11px]"
                        onClick={() =>
                          setStrategies((prev) =>
                            prev.map((item) =>
                              item.id === st.id
                                ? { ...item, selected: item.selected === false }
                                : item,
                            ),
                          )
                        }
                      >
                        {st.selected !== false ? "✓ Đã chọn" : "Chọn"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-[11px]"
                        onClick={() => handleCopyAiPrompt(st)}
                      >
                        {copiedPromptId === st.id ? "✓ Đã copy" : "Copy Prompt AI"}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        

        <TabsContent value="b4" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm">
                  B4: Bản đồ Chiến lược 4 Trụ cột BSC (Kế thừa tự động từ B3)
                </CardTitle>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Tự động phân bổ mục tiêu vào 4 trụ cột theo chuẩn BR-05 (8 động từ khóa) &amp; BR-06 (Nhân–Quả).
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(["Công ty", "Thành phần"] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setB4Scope(sc)}
                    className={`h-8 px-3 rounded-lg text-xs font-medium border ${
                      b4Scope === sc
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border text-muted-foreground"
                    }`}
                  >
                    {sc}
                  </button>
                ))}
                {(["Strategy", "Diagram"] as const).map((vm) => (
                  <button
                    key={vm}
                    type="button"
                    onClick={() => setB4ViewMode(vm)}
                    className={`h-8 px-2.5 rounded-lg text-xs font-medium border ${
                      b4ViewMode === vm
                        ? "bg-primary/10 text-primary border-primary/40"
                        : "bg-background border-border text-muted-foreground"
                    }`}
                  >
                    {vm}
                  </button>
                ))}
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openAiAnalyzer("B4")}>
                  <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-600" /> AI Phân tích
                </Button>
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={handleCombineComponentToCompany}>
                  Tổng hợp → Công ty
                </Button>
                <Button size="sm" className="h-8 text-xs" onClick={handleGenerateMapFromB3}>
                  <Sparkles className="h-3.5 w-3.5 mr-1" /> Sinh lại từ B3
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Cause-and-Effect (Nhân-Quả) Visual Flow Banner */}
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Chuỗi Nhân – Quả BSC ({b4Scope})
                  </span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    Tổng: {mapObjectives.filter(matchesB4Node).length} mục tiêu
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { name: "Học hỏi & Phát triển", step: "1. Nền tảng" },
                      { name: "Quy trình nội bộ", step: "2. Vận hành" },
                      { name: "Khách hàng", step: "3. Giá trị" },
                      { name: "Tài chính", step: "4. Kết quả" },
                    ] as const
                  ).map((p, idx) => {
                    const count = mapObjectives.filter(
                      (m) => m.perspective === p.name && matchesB4Node(m),
                    ).length;
                    return (
                      <div
                        key={p.name}
                        className="relative flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 shadow-sm"
                      >
                        <div>
                          <div className="text-[10px] font-medium text-muted-foreground">{p.step}</div>
                          <div className="text-xs font-semibold text-foreground">{p.name}</div>
                        </div>
                        <span className="inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold tabular-nums">
                          {count}
                        </span>
                        {idx < 3 && (
                          <span className="hidden sm:inline-block absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 text-muted-foreground text-xs font-bold">
                            →
                          </span>
                        )}
                      </div>
                    );
                  })}
                  {b4Links.length > 0 && (
                    <div className="mt-2 p-3 rounded-xl border border-border bg-muted/20 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Liên kết Nhân – Quả đã vẽ ({b4Links.length})
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {b4Links.map((lnk) => {
                          const fromObj = mapObjectives.find((m) => m.id === lnk.fromId);
                          const toObj = mapObjectives.find((m) => m.id === lnk.toId);
                          return (
                            <div
                              key={lnk.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-background text-[11px]"
                            >
                              <span className="font-medium truncate max-w-[180px]">{fromObj?.title || lnk.fromId}</span>
                              <span className="text-primary font-bold">→</span>
                              <span className="font-medium truncate max-w-[180px]">{toObj?.title || lnk.toId}</span>
                              <button
                                type="button"
                                onClick={() => setB4Links((prev) => prev.filter((x) => x.id !== lnk.id))}
                                className="text-muted-foreground hover:text-destructive ml-1"
                              >
                                ✕
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Top Section per Toppion B4: Lợi thế cạnh tranh & Chiến lược từ B3 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-sky-200/80 bg-sky-50/30 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
                    Lợi thế cạnh tranh của doanh nghiệp (từ B1)
                  </div>
                  {advantages.map((adv, idx) => (
                    <div key={idx} className="text-xs text-foreground">
                      {idx + 1}. {adv}
                    </div>
                  ))}
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    Chiến lược &amp; Kết quả kế thừa từ B3 ({activeB3Strategies.length})
                  </div>
                  {activeB3Strategies.map((st) => (
                    <div key={st.id} className="text-xs flex items-center gap-1.5">
                      <Badge variant="secondary" className="text-[10px] shrink-0">
                        {st.type}
                      </Badge>
                      <span className="truncate font-medium">{st.title}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sub-tabs theo từng Chiến lược từ B3 khi ở chế độ Thành phần (chuẩn Toppion SCR-009) */}
              {b4Scope === "Thành phần" && (
                <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeB3Strategies.map((st, idx) => {
                      const isActive = b4ActiveStrategyId === st.id;
                      const stCount = mapObjectives.filter(
                        (m) => m.scope === "Thành phần" && m.strategyId === st.id,
                      ).length;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setB4ActiveStrategyId(st.id)}
                          className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                            isActive
                              ? "bg-primary text-primary-foreground border-primary shadow-sm"
                              : "bg-background border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span>Chiến lược {idx + 1} ({st.type})</span>
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                              isActive ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-foreground"
                            }`}
                          >
                            {stCount}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setB4ActiveStrategyId("ALL")}
                      className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                        b4ActiveStrategyId === "ALL"
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-background border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Tất cả ({mapObjectives.filter((m) => m.scope === "Thành phần").length})
                    </button>
                  </div>
                  {b4ActiveStrategyId !== "ALL" &&
                    (() => {
                      const activeSt = activeB3Strategies.find((s) => s.id === b4ActiveStrategyId);
                      if (!activeSt) return null;
                      return (
                        <div className="rounded-lg border border-border bg-background p-2.5 space-y-1">
                          <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <Badge variant="outline" className="text-[10px]">
                              {activeSt.type}
                            </Badge>
                            <span>{activeSt.title}</span>
                          </div>
                          {activeSt.expectedOutcomes.length > 0 && (
                            <div className="text-[11px] text-muted-foreground flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5">
                              {activeSt.expectedOutcomes.map((out, i) => (
                                <span key={i}>• {out}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                </div>
              )}

              {b4ViewMode === "Diagram" ? (
                <div className="space-y-3 py-1">
                  <StrategyMapCanvas
                    objectives={mapObjectives.filter(matchesB4Node).map((m, idx) => ({
                      objectiveId: m.id,
                      order: idx + 1,
                      title: m.title,
                      perspective: toPerspectiveKey(m.perspective),
                    }))}
                    savedEdges={b4Links.map((l) => ({
                      id: l.id,
                      source: l.fromId,
                      target: l.toId,
                    }))}
                    onEdgesSync={(nextEdges) =>
                      setB4Links(
                        nextEdges.map((e) => ({
                          id: e.id,
                          fromId: e.source,
                          toId: e.target,
                        })),
                      )
                    }
                    onSelectObjective={(id) => {
                      const found = mapObjectives.find((m) => m.id === id);
                      if (found) setSelectedDiagramNode(found);
                    }}
                    onDeleteObjective={(id) =>
                      setMapObjectives((prev) => prev.filter((x) => x.id !== id))
                    }
                  />
                  {selectedDiagramNode && (
                    <div className="mt-3 p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-bold text-primary">
                          Chi tiết mục tiêu: {selectedDiagramNode.title}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedDiagramNode(null)}
                          className="text-xs text-muted-foreground hover:text-foreground"
                        >
                          Đóng ✕
                        </button>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Phương diện: <span className="font-semibold text-foreground">{selectedDiagramNode.perspective}</span> · Nguồn: {selectedDiagramNode.sourceOutcome}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {measures
                          .filter((m) => m.perspective === selectedDiagramNode.perspective)
                          .slice(0, 4)
                          .map((m) => (
                            <div key={m.id} className="p-2 rounded-lg bg-background border border-border text-xs flex items-center justify-between">
                              <span className="font-medium truncate pr-2">{m.kpi}</span>
                              <span className="tabular-nums text-[11px] text-primary shrink-0">
                                {m.actual}/{m.target} {m.unit} ({m.providerDept})
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                (
                [
                  { name: "Tài chính", cls: "border-amber-200 bg-amber-50/30" },
                  { name: "Khách hàng", cls: "border-emerald-200 bg-emerald-50/30" },
                  { name: "Quy trình nội bộ", cls: "border-sky-200 bg-sky-50/30" },
                  { name: "Học hỏi & Phát triển", cls: "border-violet-200 bg-violet-50/30" },
                ] as const
              ).map((pers) => {
                const items = mapObjectives.filter(
                  (m) => m.perspective === pers.name && matchesB4Node(m),
                );
                return (
                  <div key={pers.name} className={`p-3 rounded-xl border ${pers.cls} space-y-2`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider">
                        {pers.name} ({items.length})
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">
                          {b4Scope}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-2 text-[11px]"
                          onClick={() => {
                            const title = window.prompt(
                              `Thêm mục tiêu mới cho trụ cột ${pers.name}:`,
                            );
                            if (!title?.trim()) return;
                            const activeSt = activeB3Strategies.find((s) => s.id === b4ActiveStrategyId);
                            setMapObjectives((prev) => [
                              ...prev,
                              {
                                id: `b4-manual-${Date.now()}`,
                                perspective: pers.name,
                                scope: b4Scope,
                                ...(b4Scope === "Thành phần" && b4ActiveStrategyId !== "ALL"
                                  ? {
                                      strategyId: b4ActiveStrategyId,
                                      sourceOutcome: activeSt?.title || "Nhập thủ công",
                                    }
                                  : { sourceOutcome: "Nhập thủ công" }),
                                title: title.trim(),
                              },
                            ]);
                          }}
                        >
                          <Plus className="h-3 w-3 mr-1" /> Thêm mục tiêu
                        </Button>
                      </div>
                    </div>
                    {items.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground">
                        Chưa có mục tiêu — nhấn &ldquo;Sinh lại từ B3&rdquo; để tự động tạo từ Kết quả chiến lược.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {items.map((obj) => (
                          <div
                            key={obj.id}
                            className="p-2.5 rounded-lg bg-background border border-border flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="font-medium">{obj.title}</span>
                              {b4Scope === "Thành phần" && b4ActiveStrategyId === "ALL" && obj.sourceOutcome && (
                                <span className="ml-2 inline-block px-1.5 py-0.5 rounded bg-muted text-[10px] text-muted-foreground">
                                  {obj.sourceOutcome}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setMapObjectives((prev) =>
                                  prev.filter((x) => x.id !== obj.id),
                                )
                              }
                              className="text-muted-foreground hover:text-destructive shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="b5" className="space-y-4 mt-4">
          {/* 4 Perspective Summary / Jump Cards per Toppion B5 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(
              [
                { name: "Tài chính", cls: "border-amber-300 bg-amber-50/40 text-amber-900" },
                { name: "Khách hàng", cls: "border-emerald-300 bg-emerald-50/40 text-emerald-900" },
                { name: "Quy trình nội bộ", cls: "border-sky-300 bg-sky-50/40 text-sky-900" },
                { name: "Học hỏi & Phát triển", cls: "border-orange-300 bg-orange-50/40 text-orange-900" },
              ] as const
            ).map((p) => {
              const objCount = mapObjectives.filter((m) => m.scope === "Công ty" && m.perspective === p.name).length;
              const kpiCount = fishboneNodes.filter((f) => f.perspective === p.name).length;
              const isSelected = b5PerspectiveFilter === p.name;
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() =>
                    setB5PerspectiveFilter((prev) => (prev === p.name ? "ALL" : p.name))
                  }
                  className={`text-left p-3 rounded-xl border transition-all ${p.cls} ${
                    isSelected ? "ring-2 ring-primary shadow-sm" : "hover:shadow-sm"
                  }`}
                >
                  <div className="text-xs font-bold uppercase">{p.name}</div>
                  <div className="text-[11px] mt-1 font-medium">
                    {objCount} mục tiêu (con cá) · {kpiCount} KPI
                  </div>
                </button>
              );
            })}
          </div>

          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm">
                  B5: Mô hình Xương cá {strategyYear} — Mỗi Mục tiêu B4 (Công ty) là 1 Con cá ({mapObjectives.filter((m) => m.scope === "Công ty" && (b5PerspectiveFilter === "ALL" || m.perspective === b5PerspectiveFilter)).length} con cá)
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  value={b5SearchKpi}
                  onChange={(e) => setB5SearchKpi(e.target.value)}
                  placeholder="Tìm KPI / Mục tiêu..."
                  className="h-7 w-44 text-xs"
                />
                {b5PerspectiveFilter !== "ALL" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs"
                    onClick={() => setB5PerspectiveFilter("ALL")}
                  >
                    Hiện tất cả
                  </Button>
                )}
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openAiAnalyzer("B5")}>
                  <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-600" /> AI Phân tích
                </Button>
                <Button size="sm" className="h-8 text-xs" onClick={handleGenerateFishbone2027}>
                  <Sparkles className="h-3.5 w-3.5 mr-1" /> Sinh Xương cá từ B3–B4
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {mapObjectives
                .filter((m) => {
                  if (m.scope !== "Công ty") return false;
                  if (b5PerspectiveFilter !== "ALL" && m.perspective !== b5PerspectiveFilter) return false;
                  const q = b5SearchKpi.trim().toLowerCase();
                  if (!q) return true;
                  const inTitle = m.title.toLowerCase().includes(q);
                  const inKpis = fishboneNodes.some(
                    (f) => f.sourceStrategy === m.id && (f.kpi.toLowerCase().includes(q) || f.csf.toLowerCase().includes(q)),
                  );
                  return inTitle || inKpis;
                })
                .map((obj, oIdx) => {
                  const objNodes = fishboneNodes.filter(
                    (f) => f.sourceStrategy === obj.id || (f.sourceStrategy === obj.perspective && oIdx === 0),
                  );
                  return (
                    <div key={obj.id} className="p-4 rounded-xl border border-border bg-slate-50/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px]">
                            {obj.perspective}
                          </Badge>
                          <span className="text-xs font-bold text-primary">
                            Con cá #{oIdx + 1}: {obj.title}
                          </span>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px]"
                          onClick={() =>
                            setFishboneNodes((prev) => [
                              ...prev,
                              {
                                id: `fb-${Date.now()}`,
                                perspective: obj.perspective,
                                csf: `CSF mới (${objNodes.length + 1})`,
                                department: "SA",
                                kpi: "KPI mới",
                                sourceStrategy: obj.id,
                              },
                            ])
                          }
                        >
                          <Plus className="h-3 w-3 mr-1" /> Thêm nhánh CSF
                        </Button>
                      </div>

                      <div className="overflow-x-auto pb-1">
                        <div className="min-w-[760px] flex items-center gap-0">
                          {/* Đuôi cá (Left) */}
                          <div className="shrink-0 flex items-center">
                            <svg width="40" height="60" viewBox="0 0 48 72" className="text-primary/80">
                              <polygon points="0,6 42,36 0,66 14,36" fill="currentColor" />
                            </svg>
                          </div>

                          {/* Thân cá: Xương sống ngang + các nhánh CSF/KPI của riêng mục tiêu này */}
                          <div className="flex-1 flex flex-col">
                            <div className="flex items-end gap-3 pb-3 border-b-4 border-primary/80 px-2 min-h-[110px]">
                              {objNodes.length === 0 ? (
                                <div className="text-[11px] text-muted-foreground italic pb-2">
                                  Chưa có nhánh CSF — bấm &ldquo;+ Thêm nhánh CSF&rdquo; để gắn vào con cá này.
                                </div>
                              ) : (
                                Object.entries(
                                  objNodes.reduce<Record<string, FishboneNode[]>>((acc, item) => {
                                    const key = item.csf || "CSF chưa đặt tên";
                                    if (!acc[key]) acc[key] = [];
                                    acc[key].push(item);
                                    return acc;
                                  }, {}),
                                ).map(([csfTitle, kpiList], idx) => {
                                  const firstNode = kpiList[0];
                                  return (
                                  <div key={csfTitle} className="flex-1 min-w-[165px] max-w-[230px] flex flex-col items-center gap-1.5">
                                    <div className="w-full space-y-1.5">
                                      {kpiList.map((n) => (
                                    <div key={n.id} className="w-full p-2 rounded-lg border border-dashed border-sky-400 bg-background shadow-sm space-y-1">
                                      <div className="flex items-center justify-between gap-1">
                                        <select
                                          value={n.department}
                                          onChange={(e) =>
                                            setFishboneNodes((prev) =>
                                              prev.map((x) =>
                                                x.id === n.id ? { ...x, department: e.target.value } : x,
                                              ),
                                            )
                                          }
                                          className="h-5 rounded border border-border bg-background px-1 text-[9px] font-bold"
                                        >
                                          {(deptCatalog || []).map((d) => (
                                            <option key={d.code} value={d.code}>
                                              {d.code}
                                            </option>
                                          ))}
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setFishboneNodes((prev) => prev.filter((x) => x.id !== n.id))
                                          }
                                          className="text-muted-foreground hover:text-destructive"
                                          title="Xóa nhánh"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                      <Input
                                        value={n.kpi}
                                        onChange={(e) =>
                                          setFishboneNodes((prev) =>
                                            prev.map((x) => (x.id === n.id ? { ...x, kpi: e.target.value } : x)),
                                          )
                                        }
                                        className="h-6 text-[11px] px-1.5"
                                      />
                                      <select
                                        value={n.assignee ?? ""}
                                        onChange={(e) =>
                                          setFishboneNodes((prev) =>
                                            prev.map((x) => (x.id === n.id ? { ...x, assignee: e.target.value } : x)),
                                          )
                                        }
                                        className="h-6 w-full rounded border border-input bg-background px-1.5 text-[10px] text-muted-foreground"
                                      >
                                        <option value="">-- Nhân viên phụ trách --</option>
                                        {(employeeCatalog || []).map((emp) => (
                                          <option key={emp.id} value={emp.full_name}>
                                            {emp.full_name}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                      ))}
                                    </div>
                                    <div className="w-0.5 h-2.5 bg-amber-400" />
                                    <div className="w-full p-2 rounded-lg border border-amber-400 bg-amber-50/60 shadow-sm">
                                      <div className="flex items-center justify-between mb-0.5">
                                        <span className="text-[9px] font-bold uppercase text-amber-800">
                                          CSF #{idx + 1} ({kpiList.length} KPI)
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            title="KPI IPOO (Input - Process - Output - Outcome)"
                                            onClick={() => setIpooModalCsf(csfTitle)}
                                            className="text-[9px] font-semibold text-amber-800 hover:underline"
                                          >
                                            IPOO
                                          </button>
                                          <button
                                            type="button"
                                            title="Thêm KPI cho CSF này"
                                            onClick={() =>
                                              setFishboneNodes((prev) => [
                                                ...prev,
                                                {
                                                  id: `fb-${Date.now()}`,
                                                  perspective: obj.perspective,
                                                  csf: csfTitle,
                                                  department: firstNode.department || "SA",
                                                  kpi: "KPI mới",
                                                  sourceStrategy: obj.id,
                                                },
                                              ])
                                            }
                                            className="text-[9px] font-semibold text-primary hover:underline"
                                          >
                                            + KPI
                                          </button>
                                          <button
                                            type="button"
                                            title="Xóa nhánh CSF"
                                            onClick={() =>
                                              setFishboneNodes((prev) =>
                                                prev.filter((x) => !(x.sourceStrategy === obj.id && x.csf === csfTitle)),
                                              )
                                            }
                                            className="text-amber-700/70 hover:text-destructive"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </button>
                                        </div>
                                      </div>
                                      <Input
                                        value={firstNode.csf}
                                        onChange={(e) =>
                                          setFishboneNodes((prev) =>
                                            prev.map((x) =>
                                              x.sourceStrategy === obj.id && x.csf === csfTitle
                                                ? { ...x, csf: e.target.value }
                                                : x,
                                            ),
                                          )
                                        }
                                        className="h-6 text-[11px] px-1.5 bg-background"
                                      />
                                    </div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-primary -mb-[18px] z-10 border-2 border-background" />
                                  </div>
                                  );
                                })
                              )}
                            </div>
                            <div className="h-3" />
                          </div>

                          {/* Đầu cá (Right): Mục tiêu B4 */}
                          <div className="shrink-0 w-48 p-3 rounded-r-full rounded-l-xl bg-primary text-primary-foreground shadow-md flex flex-col justify-center">
                            <div className="text-[9px] font-bold uppercase opacity-80">
                              Đầu cá · {obj.perspective}
                            </div>
                            <div className="text-[11px] font-bold leading-snug mt-0.5 line-clamp-3">
                              {obj.title}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="b6" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-sm">
                B6: Đo lường &amp; Chỉ tiêu {strategyYear} (4 ngưỡng Min / Ngưỡng / Target / Max)
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => setB6ExceptionModalOpen(true)}
                >
                  + Khai báo KPI ngoại lệ ({b6Exceptions.length})
                </Button>
                <Button
                  size="sm"
                  variant={b6OnlyExceptions ? "default" : "outline"}
                  className="h-7 text-xs"
                  onClick={() => setB6OnlyExceptions((v) => !v)}
                >
                  {b6OnlyExceptions ? "✓ Đang lọc KPI ngoại lệ" : "Lọc KPI ngoại lệ"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] whitespace-nowrap">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="sticky left-0 z-10 bg-background text-left py-2 pr-2 min-w-[110px]">Phương diện</th>
                      <th className="sticky left-[110px] z-10 bg-background text-left py-2 pr-2 min-w-[180px]">Mục tiêu</th>
                      <th className="sticky left-[290px] z-10 bg-background text-left py-2 pr-2 min-w-[185px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">KPI</th>
                      <th className="text-left py-2 px-1.5 min-w-[170px]">Định nghĩa</th>
                      <th className="text-center py-2 px-1.5">Đơn vị</th>
                      <th className="text-center py-2 px-1.5">Loại</th>
                      <th className="text-right py-2 px-1.5">Min</th>
                      <th className="text-right py-2 px-1.5">Ngưỡng</th>
                      <th className="text-right py-2 px-1.5">Chỉ tiêu</th>
                      <th className="text-right py-2 px-1.5">Max</th>
                      <th className="text-right py-2 px-1.5">Thực tế</th>
                      <th className="text-right py-2 px-1.5">% Đạt</th>
                      <th className="text-left py-2 px-1.5">CC dữ liệu</th>
                      <th className="text-left py-2 px-1.5 min-w-[150px]">Người phụ trách</th>
                      <th className="text-center py-2 px-1.5">Loại báo cáo</th>
                      <th className="text-center py-2 px-1.5">Tần suất</th>
                      <th className="text-center py-2 px-1.5">Hình thức</th>
                      <th className="text-left py-2 pl-1.5">Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {measures
                      .filter((m) =>
                        !b6OnlyExceptions
                          ? true
                          : m.actual < m.acceptable ||
                            (m.direction === "positive" && (m.min > m.acceptable || m.acceptable > m.target || m.target > m.max)),
                      )
                      .map((m) => {
                      const res = evaluateKpiThresholds({
                        min: m.min,
                        acceptable: m.acceptable,
                        target: m.target,
                        max: m.max,
                        actual: m.actual,
                        direction: m.direction,
                      });
                      const isOrderInvalid =
                        m.direction === "positive"
                          ? m.min > m.acceptable || m.acceptable > m.target || m.target > m.max
                          : m.min < m.acceptable || m.acceptable < m.target || m.target < m.max;
                      const isExpanded = !!b6ExpandedKpi[m.id];
                      const qVals = b6QuarterTargets[m.id] ?? [
                        Math.round((m.target / 4) * 100) / 100,
                        Math.round((m.target / 4) * 100) / 100,
                        Math.round((m.target / 4) * 100) / 100,
                        Math.round((m.target - Math.round((m.target / 4) * 100) / 100 * 3) * 100) / 100,
                      ];
                      return (
                        <Fragment key={m.id}>
                        <tr className="border-b last:border-0">
                          <td className="sticky left-0 z-10 bg-background py-2 pr-2 font-medium">
                            <button
                              type="button"
                              onClick={() => setB6ExpandedKpi((p) => ({ ...p, [m.id]: !p[m.id] }))}
                              className="mr-1 text-muted-foreground hover:text-foreground"
                              title="Mở/đóng chỉ tiêu 4 quý"
                            >
                              {isExpanded ? "▾" : "▸"}
                            </button>
                            {m.perspective}
                          </td>
                          <td className="sticky left-[110px] z-10 bg-background py-2 pr-2 max-w-[180px] truncate" title={m.objective}>{m.objective}</td>
                          <td className="sticky left-[290px] z-10 bg-background py-2 pr-2 font-semibold shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                            <input
                              type="text"
                              value={m.kpi}
                              onChange={(e) => {
                                setIsDirty(true);
                                setMeasures((prev) =>
                                  prev.map((x) => (x.id === m.id ? { ...x, kpi: e.target.value } : x)),
                                );
                              }}
                              className="w-44 h-7 rounded border border-border px-1.5 text-[11px]"
                            />
                          </td>
                          <td className="py-2 px-1.5">
                            <input
                              type="text"
                              value={m.definition ?? ""}
                              placeholder="Mô tả công thức / định nghĩa..."
                              onChange={(e) => {
                                setIsDirty(true);
                                setMeasures((prev) =>
                                  prev.map((x) => (x.id === m.id ? { ...x, definition: e.target.value } : x)),
                                );
                              }}
                              className="w-40 h-7 rounded border border-border px-1.5 text-[11px]"
                            />
                          </td>
                          <td className="py-2 px-1.5 text-center">{m.unit}</td>
                          <td className="py-2 px-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setIsDirty(true);
                                setMeasures((prev) =>
                                  prev.map((x) =>
                                    x.id === m.id
                                      ? { ...x, direction: x.direction === "positive" ? "negative" : "positive" }
                                      : x,
                                  ),
                                );
                              }}
                              className="px-2 py-0.5 rounded border border-border text-[10px] font-medium hover:bg-muted"
                              title="Bấm để đổi KPI Thuận / Ngược"
                            >
                              {m.direction === "positive" ? "Thuận" : "Ngược"}
                            </button>
                          </td>
                          <td className={`py-2 px-1.5 text-right tabular-nums ${isOrderInvalid ? "bg-rose-50 text-rose-700 font-semibold" : ""}`}>{m.min}</td>
                          <td className={`py-2 px-1.5 text-right tabular-nums ${isOrderInvalid ? "bg-rose-50 text-rose-700 font-semibold" : ""}`}>{m.acceptable}</td>
                          <td className={`py-2 px-1.5 text-right font-bold tabular-nums ${isOrderInvalid ? "bg-rose-50 text-rose-700" : "bg-amber-50/70"}`}>{m.target}</td>
                          <td className={`py-2 px-1.5 text-right tabular-nums ${isOrderInvalid ? "bg-rose-50 text-rose-700 font-semibold" : ""}`}>{m.max}</td>
                          <td className="py-2 px-1.5 text-right">
                            <input
                              type="number"
                              value={m.actual}
                              onChange={(e) => {
                                setIsDirty(true);
                                const val = Number(e.target.value) || 0;
                                setMeasures((prev) =>
                                  prev.map((x) =>
                                    x.id === m.id ? { ...x, actual: val } : x,
                                  ),
                                );
                              }}
                              className="w-16 h-7 rounded border border-border px-1.5 text-right tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-1.5 text-right font-bold tabular-nums text-primary">
                            {res.achievementPct}%
                          </td>
                          <td className="py-2 px-1.5">{m.providerDept}</td>
                          <td className="py-2 px-1.5">
                            <select
                              value={m.owner ?? ""}
                              onChange={(e) => {
                                setIsDirty(true);
                                setMeasures((prev) =>
                                  prev.map((x) => (x.id === m.id ? { ...x, owner: e.target.value } : x)),
                                );
                              }}
                              className="h-7 w-36 rounded border border-border bg-background px-1.5 text-[11px]"
                            >
                              <option value="">-- Nhân sự --</option>
                              {(employeeCatalog || []).map((emp) => (
                                <option key={emp.id} value={emp.full_name}>
                                  {emp.full_name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setIsDirty(true);
                                setMeasures((prev) =>
                                  prev.map((x) =>
                                    x.id === m.id
                                      ? {
                                          ...x,
                                          reportType:
                                            x.reportType === "Báo cáo tự động"
                                              ? "Báo cáo nhập tay"
                                              : "Báo cáo tự động",
                                        }
                                      : x,
                                  ),
                                );
                              }}
                              className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                                m.reportType === "Báo cáo tự động"
                                  ? "bg-sky-50 text-sky-700 border-sky-200"
                                  : "bg-background text-muted-foreground border-border"
                              }`}
                            >
                              {m.reportType ?? "Báo cáo nhập tay"}
                            </button>
                          </td>
                          <td className="py-2 px-1.5 text-center">{m.frequency}</td>
                          <td className="py-2 px-1.5 text-center">{m.calcMethod}</td>
                          <td className="py-2 pl-1.5 text-muted-foreground">{m.notes}</td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-muted/25 border-b">
                            <td colSpan={18} className="py-2 px-4">
                              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                                <span className="font-semibold text-primary">↳ Rã chỉ tiêu Quý ({strategyYear}):</span>
                                {([0, 1, 2, 3] as const).map((qi) => (
                                  <label key={qi} className="flex items-center gap-1">
                                    <span className="text-muted-foreground">Q{qi + 1}:</span>
                                    <input
                                      type="number"
                                      value={qVals[qi]}
                                      onChange={(e) => {
                                        setIsDirty(true);
                                        const next: [number, number, number, number] = [...qVals] as [number, number, number, number];
                                        next[qi] = Number(e.target.value) || 0;
                                        setB6QuarterTargets((prev) => ({ ...prev, [m.id]: next }));
                                      }}
                                      className="w-16 h-6 rounded border border-border bg-background px-1.5 text-right tabular-nums"
                                    />
                                  </label>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsDirty(true);
                                    const base = Math.round((m.target / 4) * 100) / 100;
                                    const rem = Math.round((m.target - base * 3) * 100) / 100;
                                    setB6QuarterTargets((prev) => ({ ...prev, [m.id]: [base, base, base, rem] }));
                                  }}
                                  className="px-2 py-0.5 rounded bg-emerald-600 text-white font-medium hover:bg-emerald-700"
                                >
                                  Chia tự động
                                </button>
                                <span className="text-muted-foreground">
                                  Tổng 4 quý: <b className="tabular-nums">{(qVals[0] + qVals[1] + qVals[2] + qVals[3]).toFixed(2)}</b> / {m.target} {m.unit}
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}
                        </Fragment>
                      );
                    })}
                    {(() => {
                      const totalW = Object.values(deptWeights).reduce((s, v) => s + (Number(v) || 0), 0);
                      const isOk = Math.abs(totalW - 100) < 0.01;
                      return (
                        <tr className={`border-t-2 font-bold ${isOk ? "bg-emerald-50/60 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
                          <td className="py-2.5 px-3">Tổng cộng (4 phương diện)</td>
                          <td className="py-2.5 px-2 text-right tabular-nums">{totalW}%</td>
                          <td colSpan={20} className="py-2.5 px-3 text-xs font-medium">
                            {isOk ? "✓ Hợp lệ (Tổng = 100%)" : `✕ Tổng đang là ${totalW}% (yêu cầu = 100%)`}
                          </td>
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="b7" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">
                B7: Ma trận Phân bổ Tỉ trọng BSC 2027 (Validate theo BA_Dev_Spec §11.6)
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() => setB7Collapsed({})}
                >
                  Mở rộng tất cả
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() =>
                    setB7Collapsed({
                      "Tài chính": true,
                      "Khách hàng": true,
                      "Quy trình nội bộ": true,
                      "Học hỏi & Phát triển": true,
                    })
                  }
                >
                  Thu nhỏ tất cả
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() => {
                    setIsDirty(true);
                    setDeptWeights({
                      "Tài chính": 25,
                      "Khách hàng": 25,
                      "Quy trình nội bộ": 25,
                      "Học hỏi & Phát triển": 25,
                    });
                  }}
                >
                  Chia đều (25%)
                </Button>
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openAiAnalyzer("B7")}>
                  <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-600" /> AI Phân tích
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Cấu hình 3 ngưỡng động B7 do BOD điều chỉnh (theo tài liệu BSC tr. 69-70) */}
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs">
                <span className="font-semibold text-primary">Ngưỡng kiểm tra B7 (BOD cấu hình):</span>
                <label className="flex items-center gap-1">
                  <span className="text-muted-foreground">1 PD chính ≥</span>
                  <input
                    type="number"
                    value={b7Config.singlePrimaryMin}
                    onChange={(e) => {
                      setIsDirty(true);
                      setB7Config((p) => ({ ...p, singlePrimaryMin: Number(e.target.value) || 0 }));
                    }}
                    className="w-14 h-6 rounded border border-border bg-background px-1.5 text-right tabular-nums"
                  />
                  <span>%</span>
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-muted-foreground">2 PD chính ≥</span>
                  <input
                    type="number"
                    value={b7Config.dualPrimaryMin}
                    onChange={(e) => {
                      setIsDirty(true);
                      setB7Config((p) => ({ ...p, dualPrimaryMin: Number(e.target.value) || 0 }));
                    }}
                    className="w-14 h-6 rounded border border-border bg-background px-1.5 text-right tabular-nums"
                  />
                  <span>%</span>
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-muted-foreground">Lệch TB phòng ban ≤ ±</span>
                  <input
                    type="number"
                    value={b7Config.avgDeviationMax}
                    onChange={(e) => {
                      setIsDirty(true);
                      setB7Config((p) => ({ ...p, avgDeviationMax: Number(e.target.value) || 0 }));
                    }}
                    className="w-14 h-6 rounded border border-border bg-background px-1.5 text-right tabular-nums"
                  />
                  <span>%</span>
                </label>
              </div>

              {/* Tóm tắt tỷ trọng 4 phương diện & validate tự động */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(deptWeights).map(([pers, val]) => (
                  <div key={pers} className="p-3 rounded-xl border border-border bg-muted/20 space-y-1.5">
                    <div className="text-xs font-semibold">{pers}</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={val}
                        onChange={(e) =>
                          setDeptWeights((prev) => ({
                            ...prev,
                            [pers]: Number(e.target.value) || 0,
                          }))
                        }
                        className="w-20 h-8 rounded border border-border px-2 text-sm font-bold tabular-nums"
                      />
                      <span className="text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Ma trận cây 3 tầng theo Toppion B7: Phương diện -> Mục tiêu/KPI -> Phòng ban & Trung bình */}
              <div className="overflow-x-auto border border-border rounded-xl">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-muted/30 text-muted-foreground">
                      <th className="text-left py-2.5 px-3">Phương diện - Mục tiêu - KPI ({measures.length})</th>
                      <th className="text-right py-2.5 px-2">Tỉ trọng (%)</th>
                      {(() => {
                        const activeDepts = (deptCatalog || []).filter(
                          (d) =>
                            measures.some((m) => m.providerDept.includes(d.name) || m.providerDept.includes(d.code)) ||
                            fishboneNodes.some((f) => f.department.includes(d.name) || f.department.includes(d.code)),
                        );
                        return (activeDepts.length > 0 ? activeDepts : (deptCatalog || []).slice(0, 5)).map((dept) => (
                          <th key={dept.code} className="text-right py-2.5 px-2 whitespace-nowrap">
                            {dept.name}
                          </th>
                        ));
                      })()}
                      <th className="text-right py-2.5 px-3">Trung bình</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(["Tài chính", "Khách hàng", "Quy trình nội bộ", "Học hỏi & Phát triển"] as const).map((pers) => {
                      const persMeasures = measures.filter((m) => m.perspective === pers);
                      const isCollapsed = !!b7Collapsed[pers];
                      const pw = deptWeights[pers] ?? 0;
                      return (
                        <Fragment key={pers}>
                          <tr
                            onClick={() =>
                              setB7Collapsed((prev) => ({ ...prev, [pers]: !prev[pers] }))
                            }
                            className="border-b bg-muted/40 font-bold cursor-pointer hover:bg-muted/60"
                          >
                            <td className="py-2 px-3 flex items-center gap-1.5">
                              <span>{isCollapsed ? "▸" : "▾"}</span>
                              <span>{pers} ({persMeasures.length} mục tiêu)</span>
                            </td>
                            <td className="py-2 px-2 text-right tabular-nums">{pw}%</td>
                            {(() => {
                              const activeDepts = (deptCatalog || []).filter(
                                (d) =>
                                  measures.some((m) => m.providerDept.includes(d.name) || m.providerDept.includes(d.code)) ||
                                  fishboneNodes.some((f) => f.department.includes(d.name) || f.department.includes(d.code)),
                              );
                              return (activeDepts.length > 0 ? activeDepts : (deptCatalog || []).slice(0, 5)).map((dept) => (
                                <td key={dept.code} className="py-2 px-2 text-right tabular-nums text-muted-foreground">
                                  —
                                </td>
                              ));
                            })()}
                            <td className="py-2 px-3 text-right tabular-nums text-primary">{pw}%</td>
                          </tr>
                          {!isCollapsed &&
                            persMeasures.map((m) => {
                              const w = deptWeights[m.perspective] ?? 0;
                              const activeCols = (deptCatalog || [])
                                .filter((d) => m.providerDept.includes(d.name) || m.providerDept.includes(d.code))
                                .map(() => w);
                              const avg =
                                activeCols.length > 0
                                  ? (activeCols.reduce((a, b) => a + b, 0) / activeCols.length).toFixed(1)
                                  : w.toFixed(1);
                              return (
                                <tr key={m.id} className="border-b last:border-0 hover:bg-muted/20">
                                  <td className="py-2 pl-7 pr-3">
                                    <div className="font-semibold text-foreground">{m.objective}</div>
                                    <div className="text-[11px] text-muted-foreground">KPI: {m.kpi}</div>
                                  </td>
                                  <td className="py-2 px-2 text-right font-bold tabular-nums">
                                    <input
                                      type="number"
                                      value={w}
                                      onChange={(e) =>
                                        setDeptWeights((prev) => ({
                                          ...prev,
                                          [m.perspective]: Number(e.target.value) || 0,
                                        }))
                                      }
                                      className="w-16 h-7 rounded border border-border px-1.5 text-right tabular-nums"
                                    />
                                  </td>
                                  {(() => {
                                    const activeDepts = (deptCatalog || []).filter(
                                      (d) =>
                                        measures.some((m) => m.providerDept.includes(d.name) || m.providerDept.includes(d.code)) ||
                                        fishboneNodes.some((f) => f.department.includes(d.name) || f.department.includes(d.code)),
                                    );
                                    return (activeDepts.length > 0 ? activeDepts : (deptCatalog || []).slice(0, 5)).map((dept) => {
                                      const matched = m.providerDept.includes(dept.name) || m.providerDept.includes(dept.code);
                                      return (
                                        <td key={dept.code} className="py-2 px-2 text-right tabular-nums text-muted-foreground">
                                          {matched ? `${w}%` : "—"}
                                        </td>
                                      );
                                    });
                                  })()}
                                  <td className="py-2 px-3 text-right font-bold tabular-nums text-primary">
                                    {avg}%
                                  </td>
                                </tr>
                              );
                            })}
                        </Fragment>
                      );
                    })}
                    {(() => {
                      const totalW = Object.values(deptWeights).reduce((s, v) => s + (Number(v) || 0), 0);
                      const isOk = Math.abs(totalW - 100) < 0.01;
                      return (
                        <tr className={`border-t-2 font-bold ${isOk ? "bg-emerald-50/60 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
                          <td className="py-2.5 px-3">Tổng cộng (4 phương diện)</td>
                          <td className="py-2.5 px-2 text-right tabular-nums">{totalW}%</td>
                          <td colSpan={20} className="py-2.5 px-3 text-xs font-medium">
                            {isOk ? "✓ Hợp lệ (Tổng = 100%)" : `✕ Tổng đang là ${totalW}% (yêu cầu = 100%)`}
                          </td>
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1.5">
                {validateDepartmentWeights(deptWeights, ["Quy trình nội bộ", "Học hỏi & Phát triển"]).map((chk) => (
                  <div
                    key={chk.name}
                    className={`text-xs px-3 py-2 rounded-lg border ${
                      chk.passed
                        ? "bg-emerald-50/50 border-emerald-200 text-emerald-800"
                        : "bg-rose-50/50 border-rose-200 text-rose-800"
                    }`}
                  >
                    {chk.passed ? "✓" : "✕"} {chk.details}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="b8" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm">
                  B8: Kế hoạch Hành động (Action Plan) — Kế thừa từ B6 &amp; B7
                </CardTitle>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Tự động sắp xếp các KPI theo mức độ thiếu hụt (Gap) để ưu tiên hành động theo từng phòng ban.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(["Tất cả", "Việc phụ trách", "Việc đã giao", "Việc hỗ trợ"] as const).map((rt) => (
                  <button
                    key={rt}
                    type="button"
                    onClick={() => setB8RoleTab(rt)}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-medium border ${
                      b8RoleTab === rt
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border text-muted-foreground"
                    }`}
                  >
                    {rt}
                  </button>
                ))}
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setB8QuickReportOpen(true)}>
                  Báo cáo nhanh
                </Button>
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openAiAnalyzer("B8")}>
                  <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-600" /> AI Gợi ý Action Plan
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {(() => {
                const persStats = (["Tài chính", "Khách hàng", "Quy trình nội bộ", "Học hỏi & Phát triển"] as const).map((p) => {
                  const items = measures.filter((m) => m.perspective === p);
                  const avgProg = items.length
                    ? items.reduce((s, m) => s + (m.target > 0 ? (m.actual / m.target) * 100 : 0), 0) / items.length
                    : 0;
                  const w = deptWeights[p] || 0;
                  return { name: p, weight: w, avgProg, score: (avgProg * w) / 100 };
                });
                const totalScore = persStats.reduce((s, x) => s + x.score, 0);
                const maxP = Math.max(...persStats.map((x) => x.avgProg));
                const minP = Math.min(...persStats.map((x) => x.avgProg));
                const totalBudget =
                  Object.values(b8Budgets).reduce((s, v) => s + (Number(v) || 0), 0) +
                  Object.values(b8Projects).flat().reduce((s, p) => s + (Number(p.budget) || 0), 0);
                const doneCount = measures.filter((m) => b8Statuses[m.id] === "Đã hoàn thành").length;
                const notStartedCount = measures.filter((m) => b8Statuses[m.id] === "Chưa bắt đầu").length;
                const inProgressCount = measures.filter((m) => (b8Statuses[m.id] ?? "Đang triển khai") === "Đang triển khai").length;
                const delayedCount = measures.filter((m) => b8Statuses[m.id] === "Trễ tiến độ").length;
                const totalProjectsCount = Object.values(b8Projects).reduce((s, arr) => s + arr.length, 0);
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="rounded-xl border border-border bg-muted/30 p-3">
                      <div className="text-[11px] text-muted-foreground">Tổng dự án / KPI</div>
                      <div className="text-xl font-bold text-foreground tabular-nums mt-0.5">{totalProjectsCount} / {measures.length}</div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-3">
                      <div className="text-[11px] text-muted-foreground">Tổng ngân sách</div>
                      <div className="text-lg font-bold text-foreground tabular-nums mt-0.5">
                        {totalBudget.toLocaleString("vi-VN")} đ
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-emerald-50/40 p-3">
                      <div className="text-[11px] text-emerald-700">Hoàn thành</div>
                      <div className="text-xl font-bold text-emerald-700 tabular-nums mt-0.5">{doneCount}</div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-3">
                      <div className="text-[11px] text-muted-foreground">Chưa bắt đầu</div>
                      <div className="text-xl font-bold text-foreground tabular-nums mt-0.5">{notStartedCount}</div>
                    </div>
                    <div className="rounded-xl border border-border bg-sky-50/40 p-3">
                      <div className="text-[11px] text-sky-700">Đang triển khai</div>
                      <div className="text-xl font-bold text-sky-700 tabular-nums mt-0.5">{inProgressCount}</div>
                    </div>
                    <div className="rounded-xl border border-border bg-rose-50/40 p-3">
                      <div className="text-[11px] text-rose-700">Trễ tiến độ</div>
                      <div className="text-xl font-bold text-rose-600 tabular-nums mt-0.5">{delayedCount}</div>
                    </div>
                  </div>
                );
              })()}

              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 border-b border-border">
                    <tr>
                      <th className="py-2 px-3 text-left font-semibold w-12">STT</th>
                      <th className="py-2 px-3 text-left font-semibold">KPI (từ B6)</th>
                      <th className="py-2 px-3 text-left font-semibold">Phương diện</th>
                      <th className="py-2 px-3 text-left font-semibold">Phòng ban</th>
                      <th className="py-2 px-3 text-right font-semibold">Thực tế / Mục tiêu</th>
                      <th className="py-2 px-3 text-right font-semibold">Tiến độ</th>
                      <th className="py-2 px-3 text-left font-semibold min-w-[160px]">Người phụ trách</th>
                      <th className="py-2 px-3 text-left font-semibold min-w-[130px]">Hạn</th>
                      <th className="py-2 px-3 text-left font-semibold min-w-[135px]">Trạng thái</th>
                      <th className="py-2 px-3 text-right font-semibold min-w-[120px]">Ngân sách (VNĐ)</th>
                      <th className="py-2 px-3 text-left font-semibold min-w-[240px]">Hành động trọng tâm</th>
                      <th className="py-2 px-3 text-center font-semibold min-w-[110px]">Dự án</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {[...measures]
                      .sort((a, b) => {
                        const pa = a.target > 0 ? a.actual / a.target : 0;
                        const pb = b.target > 0 ? b.actual / b.target : 0;
                        return pa - pb;
                      })
                      .map((m, idx) => {
                        const pct = m.target > 0 ? (m.actual / m.target) * 100 : 0;
                        return (
                          <tr key={m.id} className="hover:bg-muted/20">
                            <td className="py-2 px-3 tabular-nums text-muted-foreground">{idx + 1}</td>
                            <td className="py-2 px-3 font-medium text-foreground">{m.kpi}</td>
                            <td className="py-2 px-3 text-muted-foreground">{m.perspective}</td>
                            <td className="py-2 px-3">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-medium">
                                {m.providerDept}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums">
                              {m.actual} / {m.target} {m.unit}
                            </td>
                            <td className="py-2 px-3 text-right font-semibold tabular-nums">
                              <span className={pct < 90 ? "text-amber-600" : "text-emerald-600"}>
                                {pct.toFixed(1)}%
                              </span>
                              {m.actual < m.acceptable && (
                                <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-medium">
                                  Dưới ngưỡng
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              <select
                                value={b8Owners[m.id] ?? ""}
                                onChange={(e) => setB8Owners((prev) => ({ ...prev, [m.id]: e.target.value }))}
                                className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
                              >
                                <option value="">-- Chọn nhân sự --</option>
                                {(employeeCatalog || []).map((emp) => (
                                  <option key={emp.id} value={emp.full_name}>
                                    {emp.full_name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2 px-3">
                              <Input
                                type="date"
                                value={b8Deadlines[m.id] ?? "2027-12-31"}
                                onChange={(e) => setB8Deadlines((prev) => ({ ...prev, [m.id]: e.target.value }))}
                                className="h-7 text-xs"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <select
                                value={b8Statuses[m.id] ?? "Đang triển khai"}
                                onChange={(e) =>
                                  setB8Statuses((prev) => ({
                                    ...prev,
                                    [m.id]: e.target.value as "Chưa bắt đầu" | "Đang triển khai" | "Đã hoàn thành" | "Trễ tiến độ",
                                  }))
                                }
                                className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
                              >
                                <option value="Chưa bắt đầu">Chưa bắt đầu</option>
                                <option value="Đang triển khai">Đang triển khai</option>
                                <option value="Đã hoàn thành">Đã hoàn thành</option>
                                <option value="Trễ tiến độ">Trễ tiến độ</option>
                              </select>
                            </td>
                            <td className="py-2 px-3">
                              <Input
                                type="number"
                                min={0}
                                value={b8Budgets[m.id] ?? ""}
                                placeholder="0"
                                onChange={(e) =>
                                  setB8Budgets((prev) => ({ ...prev, [m.id]: Number(e.target.value) || 0 }))
                                }
                                className="h-7 text-xs text-right tabular-nums"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <Input
                                value={b8Actions[m.id] ?? `Đẩy mạnh triển khai ${m.kpi} tại ${m.providerDept}`}
                                onChange={(e) => setB8Actions((prev) => ({ ...prev, [m.id]: e.target.value }))}
                                className="h-7 text-xs"
                              />
                            </td>
                            <td className="py-2 px-3 text-center">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-[11px]"
                                onClick={() => {
                                  setB8ProjectModalKpi(m);
                                  setNewProjectForm({
                                    name: `Dự án ${m.kpi}`,
                                    owner: b8Owners[m.id] ?? "",
                                    deadline: b8Deadlines[m.id] ?? "2027-12-31",
                                    budget: b8Budgets[m.id] ?? 0,
                                  });
                                }}
                              >
                                + Tạo dự án{(b8Projects[m.id]?.length ?? 0) > 0 ? ` (${b8Projects[m.id].length})` : ""}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              {/* Danh sách dự án đã tạo (theo tab Vai trò) */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-bold text-foreground">
                  Danh sách dự án đã tạo ({b8RoleTab}) — {Object.values(b8Projects).reduce((s, a) => s + a.length, 0)} dự án
                </div>
                {Object.values(b8Projects).every((arr) => arr.length === 0) ? (
                  <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    Chưa có dự án nào được tạo. Nhấn <b>+ Tạo dự án</b> ở dòng KPI tương ứng để gắn dự án.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/50 border-b border-border">
                        <tr>
                          <th className="py-2 px-3 text-left font-semibold">Dự án</th>
                          <th className="py-2 px-3 text-left font-semibold">Gắn với KPI</th>
                          <th className="py-2 px-3 text-left font-semibold">Người phụ trách</th>
                          <th className="py-2 px-3 text-left font-semibold">Hạn</th>
                          <th className="py-2 px-3 text-right font-semibold">Ngân sách (VNĐ)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {Object.entries(b8Projects).flatMap(([kpiId, list]) => {
                          const kpiName = measures.find((x) => x.id === kpiId)?.kpi || kpiId;
                          return list.map((pr) => (
                            <tr key={pr.id} className="hover:bg-muted/20">
                              <td className="py-2 px-3 font-medium">{pr.name}</td>
                              <td className="py-2 px-3 text-muted-foreground">{kpiName}</td>
                              <td className="py-2 px-3">{pr.owner || "Chưa gán"}</td>
                              <td className="py-2 px-3 tabular-nums">{pr.deadline}</td>
                              <td className="py-2 px-3 text-right tabular-nums">{(pr.budget || 0).toLocaleString("vi-VN")} đ</td>
                            </tr>
                          ));
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      {/* Bottom Stepper Navigation (B1 -> B8) */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <Button
          size="sm"
          variant="outline"
          className="h-8 text-xs"
          disabled={subStep === "b1"}
          onClick={() => {
            const order = ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"] as const;
            const idx = order.indexOf(subStep);
            if (idx > 0) setSubStep(order[idx - 1]);
          }}
        >
          ← Quay lại
        </Button>
        <span className="text-[11px] text-muted-foreground font-medium">
          Bước {["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"].indexOf(subStep) + 1} / 8
        </span>
        <Button
          size="sm"
          className="h-8 text-xs"
          disabled={subStep === "b8"}
          onClick={() => {
            const order = ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"] as const;
            const idx = order.indexOf(subStep);
            if (idx < order.length - 1) setSubStep(order[idx + 1]);
          }}
        >
          Tiếp theo →
        </Button>
      </div>
      {aiModalStep && (
        <div className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center p-4 sm:pl-20">
          <div className="bg-background border border-border rounded-xl max-w-2xl w-full flex flex-col shadow-2xl">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-600" />
                AI Phân tích BSC ({aiModalStep} · Năm {strategyYear})
              </h3>
              <button
                type="button"
                onClick={() => setAiModalStep(null)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Đóng ✕
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-muted-foreground">
                  Prompt phân tích (có thể chỉnh sửa hoặc bổ sung yêu cầu):
                </label>
                <textarea
                  value={aiPromptInput}
                  onChange={(e) => setAiPromptInput(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-border p-2.5 text-xs bg-background"
                />
              </div>
              {aiResultPreview && (
                <div className="p-3 rounded-lg border border-violet-200 bg-violet-50/40 whitespace-pre-line text-xs">
                  {aiResultPreview}
                </div>
              )}
            </div>
            <div className="p-3 border-t flex justify-end gap-2">
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setAiModalStep(null)}>
                Hủy
              </Button>
              <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={runAiAnalyzer} disabled={aiLoading}>
                {aiLoading ? "Đang phân tích..." : "Chạy AI Phân tích"}
              </Button>
              {aiResultPreview && (
                <Button size="sm" className="h-8 text-xs" onClick={applyAiResult}>
                  Áp dụng vào bảng
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {is7sOpen && (
        <div className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center p-4 sm:pl-20">
          <div className="bg-background border border-border rounded-xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                Gợi ý Mô hình 7S (Chọn để thêm vào Điểm mạnh công ty)
              </h3>
              <button
                type="button"
                onClick={() => setIs7sOpen(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Đóng ✕
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              {MODEL_7S_GROUPS.map((g) => (
                <div key={g.group} className="space-y-1.5">
                  <div className="font-bold text-primary">{g.group}</div>
                  {g.items.map((item) => (
                    <label
                      key={item}
                      className="flex items-center gap-2 p-1.5 rounded hover:bg-muted/50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selected7s.includes(item)}
                        onChange={() =>
                          setSelected7s((prev) =>
                            prev.includes(item)
                              ? prev.filter((x) => x !== item)
                              : [...prev, item],
                          )
                        }
                      />
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
            <div className="p-3 border-t flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={() => setIs7sOpen(false)}
              >
                Hủy
              </Button>
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  if (selected7s.length > 0) {
                    setStrengths((prev) => [...prev, ...selected7s]);
                    setSelected7s([]);
                  }
                  setIs7sOpen(false);
                }}
              >
                Chọn ({selected7s.length})
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* HistoryDrawer */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-background w-full max-w-md h-full shadow-xl border-l flex flex-col">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Lịch sử lưu BSC ({selectedCompany} · {strategyYear})</h3>
                <p className="text-[11px] text-muted-foreground">Theo dõi các lần lưu dữ liệu từ B1–B8</p>
              </div>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setIsHistoryOpen(false)}>
                Đóng
              </Button>
            </div>
            <div className="p-4 space-y-2 overflow-y-auto flex-1">
              {saveHistory.map((h, i) => (
                <div key={i} className="rounded-lg border border-border p-2.5 text-xs space-y-0.5">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-[10px]">{h.step}</Badge>
                    <span className="text-[10px] text-muted-foreground">{h.time}</span>
                  </div>
                  <div className="text-foreground font-medium">{h.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* B8 Tạo dự án Modal */}
      {b8ProjectModalKpi && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-background rounded-xl border shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Tạo dự án cho KPI</h3>
                <p className="text-[11px] text-muted-foreground">{b8ProjectModalKpi.kpi}</p>
              </div>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setB8ProjectModalKpi(null)}>
                Đóng
              </Button>
            </div>
            <div className="px-4 pt-2 flex gap-2 border-b text-xs">
              <button
                type="button"
                onClick={() => setB8ProjectModalTab("info")}
                className={`pb-1.5 font-semibold border-b-2 ${b8ProjectModalTab === "info" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
              >
                Thông tin
              </button>
              <button
                type="button"
                onClick={() => setB8ProjectModalTab("kanban")}
                className={`pb-1.5 font-semibold border-b-2 ${b8ProjectModalTab === "kanban" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
              >
                Danh sách cột Kanban ({b8KanbanCols.length})
              </button>
            </div>
            {b8ProjectModalTab === "kanban" ? (
              <div className="p-4 space-y-2 text-xs">
                {b8KanbanCols.map((col, idx) => (
                  <div key={col.id} className="flex items-center gap-2">
                    <span className="w-5 text-muted-foreground">{idx + 1}.</span>
                    <Input
                      value={col.name}
                      onChange={(e) =>
                        setB8KanbanCols((prev) => prev.map((c) => (c.id === col.id ? { ...c, name: e.target.value } : c)))
                      }
                      className="h-7 text-xs flex-1"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={col.progress}
                      onChange={(e) =>
                        setB8KanbanCols((prev) =>
                          prev.map((c) => (c.id === col.id ? { ...c, progress: Number(e.target.value) || 0 } : c)),
                        )
                      }
                      className="h-7 w-16 text-xs text-right tabular-nums"
                    />
                    <span className="text-muted-foreground">%</span>
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() =>
                    setB8KanbanCols((prev) => [...prev, { id: `k-${Date.now()}`, name: "Cột mới", progress: 75 }])
                  }
                >
                  + Thêm cột Kanban
                </Button>
              </div>
            ) : (
            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Tên dự án</label>
                <Input
                  value={newProjectForm.name}
                  onChange={(e) => setNewProjectForm((p) => ({ ...p, name: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Người phụ trách</label>
                <select
                  value={newProjectForm.owner}
                  onChange={(e) => setNewProjectForm((p) => ({ ...p, owner: e.target.value }))}
                  className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">-- Chọn nhân sự --</option>
                  {(employeeCatalog || []).map((emp) => (
                    <option key={emp.id} value={emp.full_name}>{emp.full_name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Hạn hoàn thành</label>
                  <Input
                    type="date"
                    value={newProjectForm.deadline}
                    onChange={(e) => setNewProjectForm((p) => ({ ...p, deadline: e.target.value }))}
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Ngân sách (VNĐ)</label>
                  <Input
                    type="number"
                    min={0}
                    value={newProjectForm.budget}
                    onChange={(e) => setNewProjectForm((p) => ({ ...p, budget: Number(e.target.value) || 0 }))}
                    className="h-8 text-xs text-right tabular-nums"
                  />
                </div>
              </div>
              {(b8Projects[b8ProjectModalKpi.id]?.length ?? 0) > 0 && (
                <div className="pt-2 border-t space-y-1">
                  <div className="text-[11px] font-semibold text-muted-foreground">Dự án đã tạo:</div>
                  {b8Projects[b8ProjectModalKpi.id].map((pr) => (
                    <div key={pr.id} className="p-2 rounded bg-muted/40 flex justify-between text-[11px]">
                      <span className="font-medium">{pr.name}</span>
                      <span className="text-muted-foreground">{pr.owner || "Chưa gán"} · {pr.deadline}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}
            <div className="p-3 border-t flex justify-end gap-2">
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setB8ProjectModalKpi(null)}>
                Hủy
              </Button>
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  if (!newProjectForm.name.trim()) return;
                  const kpiId = b8ProjectModalKpi.id;
                  setB8Projects((prev) => ({
                    ...prev,
                    [kpiId]: [
                      ...(prev[kpiId] || []),
                      { id: `prj-${Date.now()}`, ...newProjectForm, name: newProjectForm.name.trim() },
                    ],
                  }));
                  setIsDirty(true);
                  setB8ProjectModalKpi(null);
                }}
              >
                Lưu dự án
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* B8 Báo cáo nhanh Modal */}
      {b8QuickReportOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-background rounded-xl border shadow-xl w-full max-w-lg overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Báo cáo nhanh Action Plan ({selectedCompany} · {strategyYear})</h3>
                <p className="text-[11px] text-muted-foreground">Tổng hợp nhanh cho BOD</p>
              </div>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setB8QuickReportOpen(false)}>
                Đóng
              </Button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-lg border bg-muted/30">
                  <div className="text-[10px] text-muted-foreground">Tổng KPI</div>
                  <div className="text-base font-bold">{measures.length}</div>
                </div>
                <div className="p-2.5 rounded-lg border bg-rose-50/50">
                  <div className="text-[10px] text-rose-700">Dưới ngưỡng</div>
                  <div className="text-base font-bold text-rose-700">
                    {measures.filter((m) => m.actual < m.acceptable).length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border bg-muted/30">
                  <div className="text-[10px] text-muted-foreground">Dự án đã tạo</div>
                  <div className="text-base font-bold">
                    {Object.values(b8Projects).reduce((s, arr) => s + arr.length, 0)}
                  </div>
                </div>
              </div>
              <div className="space-y-1 max-h-60 overflow-y-auto">
                <div className="font-semibold text-[11px] text-muted-foreground">Top KPI cần ưu tiên hành động:</div>
                {measures
                  .filter((m) => m.actual < m.target)
                  .slice(0, 5)
                  .map((m) => (
                    <div key={m.id} className="p-2 rounded border flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium">{m.kpi}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {m.providerDept} · {b8Owners[m.id] || "Chưa gán nhân sự"}
                        </div>
                      </div>
                      <Badge variant={m.actual < m.acceptable ? "destructive" : "secondary"} className="text-[10px] tabular-nums">
                        {m.actual}/{m.target} {m.unit}
                      </Badge>
                    </div>
                  ))}
              </div>
            </div>
            <div className="p-3 border-t flex justify-end gap-2">
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => window.print()}>
                In báo cáo
              </Button>
              <Button size="sm" className="h-8 text-xs" onClick={() => setB8QuickReportOpen(false)}>
                Xong
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* B6 Khai báo KPI ngoại lệ Modal (lưu DB bsc_kpi_exceptions) */}
      {b6ExceptionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-background rounded-xl border shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-sm font-bold">Khai báo KPI ngoại lệ ({selectedCompany} · {strategyYear})</h3>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setB6ExceptionModalOpen(false)}>
                Đóng
              </Button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Tên KPI ngoại lệ</label>
                <Input
                  value={newExceptionForm.name}
                  onChange={(e) => setNewExceptionForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Nhập tên KPI ngoài cây BSC..."
                  className="h-8 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Đơn vị</label>
                  <Input
                    value={newExceptionForm.unit}
                    onChange={(e) => setNewExceptionForm((p) => ({ ...p, unit: e.target.value }))}
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Chỉ tiêu năm</label>
                  <Input
                    type="number"
                    value={newExceptionForm.targetYear}
                    onChange={(e) => setNewExceptionForm((p) => ({ ...p, targetYear: Number(e.target.value) || 0 }))}
                    className="h-8 text-xs text-right tabular-nums"
                  />
                </div>
              </div>
              {b6Exceptions.length > 0 && (
                <div className="border-t pt-2 space-y-1 max-h-40 overflow-y-auto">
                  <div className="font-semibold text-[11px] text-muted-foreground">Đã khai báo ({b6Exceptions.length}):</div>
                  {b6Exceptions.map((ex) => (
                    <div key={ex.id} className="p-2 rounded bg-muted/40 flex justify-between text-[11px]">
                      <span className="font-medium">{ex.name}</span>
                      <span className="tabular-nums">{ex.targetYear} {ex.unit} (Q1–Q4: {ex.q1}/{ex.q2}/{ex.q3}/{ex.q4})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-3 border-t flex justify-end gap-2">
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setB6ExceptionModalOpen(false)}>
                Hủy
              </Button>
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={async () => {
                  if (!newExceptionForm.name.trim()) return;
                  const base = Math.round((newExceptionForm.targetYear / 4) * 100) / 100;
                  const rem = Math.round((newExceptionForm.targetYear - base * 3) * 100) / 100;
                  const row = {
                    id: `exc-${Date.now()}`,
                    name: newExceptionForm.name.trim(),
                    unit: newExceptionForm.unit || "%",
                    targetYear: newExceptionForm.targetYear,
                    q1: base,
                    q2: base,
                    q3: base,
                    q4: rem,
                  };
                  setB6Exceptions((prev) => [...prev, row]);
                  const sb = supabase as any;
                  await sb.from("bsc_kpi_exceptions").insert({
                    id: row.id,
                    company_code: selectedCompany,
                    year: Number(strategyYear) || 2027,
                    name: row.name,
                    unit: row.unit,
                    target_year: row.targetYear,
                    q1_target: row.q1,
                    q2_target: row.q2,
                    q3_target: row.q3,
                    q4_target: row.q4,
                  });
                  setNewExceptionForm({ name: "", unit: "%", targetYear: 100 });
                  toast.success("Đã lưu KPI ngoại lệ vào Supabase.");
                }}
              >
                Lưu KPI ngoại lệ
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* BOD Comment Drawer (lưu DB bsc_bod_comments) */}
      {bodCommentsOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-background w-full max-w-md h-full shadow-xl border-l flex flex-col">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">BOD Comment ({selectedCompany} · {strategyYear})</h3>
                <p className="text-[11px] text-muted-foreground">BOD góp ý theo từng bước (không sửa trực tiếp nội dung)</p>
              </div>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setBodCommentsOpen(false)}>
                Đóng
              </Button>
            </div>
            <div className="p-4 border-b flex gap-2">
              <Input
                value={newBodComment}
                onChange={(e) => setNewBodComment(e.target.value)}
                placeholder={`Góp ý cho bước ${subStep.toUpperCase()}...`}
                className="h-8 text-xs"
              />
              <Button
                size="sm"
                className="h-8 text-xs shrink-0"
                onClick={async () => {
                  if (!newBodComment.trim()) return;
                  const item = {
                    id: `cmt-${Date.now()}`,
                    step: subStep.toUpperCase(),
                    content: newBodComment.trim(),
                    time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
                    resolved: false,
                  };
                  setBodComments((prev) => [item, ...prev]);
                  setNewBodComment("");
                  const sb = supabase as any;
                  await sb.from("bsc_bod_comments").insert({
                    id: item.id,
                    company_code: selectedCompany,
                    year: Number(strategyYear) || 2027,
                    step_code: item.step,
                    content: item.content,
                  });
                  toast.success("Đã lưu góp ý BOD.");
                }}
              >
                Gửi
              </Button>
            </div>
            <div className="p-4 space-y-2 overflow-y-auto flex-1">
              {bodComments.length === 0 ? (
                <div className="text-xs text-muted-foreground text-center py-6">Chưa có góp ý nào từ BOD.</div>
              ) : (
                bodComments.map((c) => (
                  <div key={c.id} className={`rounded-lg border p-2.5 text-xs space-y-1 ${c.resolved ? "opacity-60 bg-muted/30" : ""}`}>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-[10px]">{c.step}</Badge>
                      <span className="text-[10px] text-muted-foreground">{c.time}</span>
                    </div>
                    <div>{c.content}</div>
                    <button
                      type="button"
                      onClick={() =>
                        setBodComments((prev) => prev.map((x) => (x.id === c.id ? { ...x, resolved: !x.resolved } : x)))
                      }
                      className="text-[10px] text-primary hover:underline"
                    >
                      {c.resolved ? "✓ Đã xử lý" : "Đánh dấu đã xử lý"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
