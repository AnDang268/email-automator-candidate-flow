import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  ClipboardCheck,
  AlertCircle,
  Save,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
  Zap,
  Target,
  BookOpen,
  AlertTriangle,
  ChevronRight,
  DollarSign,
  Users,
  MessageSquare,
  ListPlus,
  Trash2,
  Plus,
  Layers,
  Loader2,
  Check,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { FALLBACK_KPI_DEFINITIONS, MOCK_TASKS } from "./kpiConstants";
import { FormattedBulletList } from "./FormattedBulletList";
import { fetchDynamicBudgetData, getQuarterRange } from "./budgetHelper";
import { exportToPdf, getExportDateStr } from "@/utils/reportExportHelper";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

interface ActionPlanDashboardProps {
  selectedYear: string;
  selectedPeriod: string;
  expandedMode?: boolean;
  showAllSectionsForPrint?: boolean;
  selectedDept?: string;
  exportPdfTrigger?: number | { count: number; pageSize: string };
}

const AutoResizeTextarea = ({
  value,
  onChange,
  onBlur,
  placeholder,
  className,
}: any) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  };

  useEffect(() => {
    adjustHeight();
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => {
        onChange(e);
        adjustHeight();
      }}
      onBlur={onBlur}
      placeholder={placeholder}
      className={className}
      rows={1}
      style={{ overflowY: "hidden", resize: "none" }}
    />
  );
};

export const ActionPlanDashboard = ({
  selectedYear,
  selectedPeriod,
  expandedMode = false,
  showAllSectionsForPrint = false,
  selectedDept = "IT",
  exportPdfTrigger = 0,
}: ActionPlanDashboardProps) => {
  const dashboardRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedQuarterFilter, setSelectedQuarterFilter] =
    useState<string>("3");
  const [selectedKpiFilter, setSelectedKpiFilter] = useState<string>("ALL");
  const [activeSubTab, setActiveSubTab] = useState<"gaps" | "roadmap">("gaps");

  // Automatically select the nearest upcoming quarter when period changes
  useEffect(() => {
    if (selectedPeriod === "Q1") {
      setSelectedQuarterFilter("2");
    } else if (
      selectedPeriod === "Q2" ||
      selectedPeriod === "H1" ||
      selectedPeriod === "Q1_Q2"
    ) {
      setSelectedQuarterFilter("3");
    } else if (selectedPeriod === "Q3" || selectedPeriod === "Q1_Q3") {
      setSelectedQuarterFilter("4");
    } else {
      setSelectedQuarterFilter("4");
    }
  }, [selectedPeriod]);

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

    if (triggerCount && triggerCount > 0 && dashboardRef.current) {
      exportToPdf(
        dashboardRef.current,
        `[${selectedDept}].Ke hoach hanh dong_${getExportDateStr()}.pdf`,
        `${selectedDept === "CTY" ? "Cong ty" : selectedDept} - ${selectedPeriod} ${selectedYear}`,
        pageSize as any,
      );
    }
  }, [exportPdfTrigger, selectedDept, selectedPeriod, selectedYear]);
  const [improvementNotes, setImprovementNotes] = useState<string>("");
  const [kpiRescueNotes, setKpiRescueNotes] = useState<Record<string, string>>(
    {},
  );
  const [kpiDetails, setKpiDetails] = useState<
    Record<string, { root_cause: string; recovery_plan: string }>
  >({});

  // Comprehensive default values for IT KPIs
  const getKpiDefaults = (kpiId: string) => {
    const isQ3OrLater =
      selectedPeriod === "Q3" ||
      selectedPeriod === "Q1_Q3" ||
      selectedPeriod === "Q4" ||
      selectedPeriod === "Q3_Q4" ||
      selectedPeriod === "Q1_Q4" ||
      selectedPeriod === "YEAR";

    if (isQ3OrLater) {
      const q3Defaults: Record<
        string,
        { root_cause: string; recovery_plan: string; action_note: string }
      > = {
        "it-kpi-1": {
          root_cause:
            "Chi phí bản quyền tài sản số cần được rà soát tối ưu định kỳ; đồng thời dung lượng ổ cứng lưu trữ Server nội bộ sắp chạm ngưỡng cảnh báo cần bổ sung; cần rà soát an toàn thông tin toàn hệ thống.",
          recovery_plan:
            "- Rà soát toàn bộ tài sản số và trình tờ trình xin chỉ thị BOD trong Q3.\n- Hoàn tất thủ tục dự toán và thực thi mua sắm, lắp đặt bổ sung ổ cứng cho hệ thống Server vào tháng 11.\n- Đánh giá & rà soát bảo mật hệ thống thông tin công ty KTT, đề xuất phương án cho bảo mật, an toàn thông tin.\n- Tổng kết quyết toán thực chi ngân sách năm 2026 trong Q4.",
          action_note:
            "Kiểm soát ngân sách không vượt trần cho phép; ưu tiên mua sắm ổ cứng Server vào tháng 11 đảm bảo an toàn dữ liệu và thực hiện đánh giá & rà soát bảo mật hệ thống thông tin công ty KTT, đề xuất phương án cho bảo mật, an toàn thông tin.",
        },
        "it-kpi-2": {
          root_cause:
            "Chưa có phương án kỹ thuật khả thi để tự động đối soát công nợ cổng CTT với MISA do kế toán chỉ hạch toán từ phiếu xuất kho; nguy cơ lệch dữ liệu cũ cao, có thể phải xóa/reset số liệu.",
          recovery_plan:
            "- Thử nghiệm cổng đặt hàng cho Khách hàng mới thay thế Kami trong Q3.\n- Bổ sung resource phối hợp rà soát mapping nguồn dữ liệu CRM - Kế toán, kiểm thử chi tiết theo từng test case cụ thể trong Q4 để thực tế không sai số liệu.",
          action_note:
            "Cần bổ sung resource làm việc theo từng test case cụ thể đối soát công nợ CTT; ưu tiên giải pháp Kami cho Khách hàng mới.",
        },
        "it-kpi-3": {
          root_cause:
            "Quy trình 1 điểm nhập LotNo đạt 85%, Mobile App bán lẻ đạt 60%; hiện tại IT đang không nắm rõ tiến độ chuẩn hóa bao bì và LotNo với NCC đi đến đâu do thiếu kết nối từ bộ phận PP.",
          recovery_plan:
            "- Q4: Nhờ Quản lý kho trực tiếp đánh giá tính hiệu quả và mức độ phù hợp vận hành khi dùng Mobile App cho kênh đại lý.\n- Chủ động phối hợp Bộ phận Phân phối (PP) và các bên liên quan rà soát hiện trạng LotNo & chuẩn hóa bao bì với NCC.\n- Tiếp tục hoàn thiện tính năng tồn kho tối đa tối thiểu.",
          action_note:
            "Nhờ Quản lý kho thẩm định vận hành Mobile App cho kênh đại lý và phối hợp PP làm rõ tiến độ LotNo NCC.",
        },
        "it-kpi-4": {
          root_cause:
            "BOD thay đổi định hướng tiếp cận: Tạm dừng phát triển ứng dụng Forecast Mua hàng độc lập để chuyển sang tìm kiếm giải pháp chuyên dụng từ nhà cung cấp bên ngoài.",
          recovery_plan:
            "- Q3: Hỗ trợ team Phân phối (PP) tham vấn các giải pháp hệ thống mua hàng từ nhà cung cấp, đánh giá khả thi để đưa vào vận hành.\n- Q4: Phối hợp team PP và Nhà cung cấp đánh giá thử nghiệm tính khả thi giải pháp mua hàng để chuẩn bị đưa vào vận hành.",
          action_note:
            "Hỗ trợ team PP tham vấn hệ thống mua hàng, đánh giá tính khả thi kỹ thuật và vận hành.",
        },
        "it-kpi-5": {
          root_cause:
            "- Tạm dừng tự nghiên cứu Machine Learning do công ty đã tuyển dụng nhân sự chuyên trách.\n- Chuyển dịch trọng tâm sang: IT Hoàn thành khóa huấn luyện LDP; kèm cặp 1-1 cho bạn Tuấn ứng dụng AI chuyên sâu cách làm dự án với AI.",
          recovery_plan:
            "- IT Hoàn thành khóa huấn luyện nâng cao kỹ năng LDP trong Q3.\n- Kèm cặp 1-1 cho bạn Tuấn ứng dụng AI chuyên sâu cách làm dự án với AI.",
          action_note:
            "- IT Hoàn thành khóa huấn luyện LDP.\n- Kèm cặp 1-1 cho bạn Tuấn ứng dụng AI chuyên sâu cách làm dự án với AI.",
        },
        "it-kpi-6": {
          root_cause:
            "Khảo sát thực tế cho thấy nhu cầu ứng dụng thực tế của CBNV cần các công cụ trực quan, dễ áp dụng ngay; IT đã chuyển dịch trọng tâm từ tự động hóa chuyên sâu sang chuỗi 3 buổi đào tạo AI ứng dụng thực tế cho CBNV các phòng ban.",
          recovery_plan:
            "- Đã hoàn thành 100% chuỗi 3 buổi đào tạo AI ứng dụng cho CBNV các phòng ban.\n- Quý 4: Dồn toàn bộ nguồn lực tập trung hỗ trợ kỹ thuật và chuẩn hóa luồng cho kênh đại lý khi chuyển sang dùng nhập trực tiếp thay vì Kami; Tối ưu và cải tiến các quy trình vận hành liên quan đến các bộ phận Kinh Doanh - Kho - Kế toán.",
          action_note:
            "Hoàn thành 100% chuỗi 3 buổi đào tạo AI ứng dụng cho CBNV các phòng ban; Tối ưu và cải tiến các quy trình vận hành liên quan đến các bộ phận Kinh Doanh - Kho - Kế toán.",
        },
      };
      return (
        q3Defaults[kpiId] || { root_cause: "", recovery_plan: "", action_note: "" }
      );
    }

    const defaults: Record<
      string,
      { root_cause: string; recovery_plan: string; action_note: string }
    > = {
      "it-kpi-1": {
        root_cause:
          "Chi phí bản quyền phần mềm (Google Workspace, Zoom, Cloud Server) phát sinh tăng do mở rộng nhân sự đột xuất trong Q2. Chưa tối ưu hóa các tài khoản không còn sử dụng.",
        recovery_plan:
          "- Rà soát và thu hồi các tài khoản Google Workspace/Zoom nhàn rỗi trong tháng 7.\n- Đàm phán lại hợp đồng mua sắm Cloud với đối tác để nhận ưu đãi thanh toán năm (tiết kiệm ~15%).",
        action_note:
          "Yêu cầu rà soát chặt chẽ và cắt giảm tối thiểu 10% chi phí bản quyền dư thừa trước ngày 15/8.",
      },
      "it-kpi-2": {
        root_cause:
          "Misa chậm trễ hỗ trợ kết nối API đồng bộ trường số bao/số thùng khiến tiến độ kết nối CRM - ERP bị gián đoạn.",
        recovery_plan:
          "- Làm việc với Trưởng bộ phận hỗ trợ kỹ thuật của Misa để đẩy nhanh tiến độ bàn giao API.\n- Chạy thử nghiệm luồng gửi thông báo đơn hàng qua Zalo với các trường thông tin hiện hữu.",
        action_note:
          "Yêu cầu bám sát Misa hàng tuần và báo cáo tiến độ trực tiếp cho BOD vào thứ Sáu.",
      },
      "it-kpi-3": {
        root_cause:
          "Thiếu thiết bị quét LotNo chuyên dụng trong giai đoạn đầu dẫn đến việc kiểm thử thực địa bị kéo dài.",
        recovery_plan:
          "- Đơn vị cung cấp cam kết bàn giao đủ thiết bị quét LotNo trước 15/7.\n- Tổ chức UAT song song giữa quét bằng điện thoại và thiết bị chuyên dụng.",
        action_note:
          "Ưu tiên golive tính năng quét LotNo cơ bản trước ngày 30/7.",
      },
      "it-kpi-4": {
        root_cause:
          "Dữ liệu mua hàng lịch sử thu thập được có nhiều sai lệch và thiếu sót, mất thêm thời gian làm sạch.",
        recovery_plan:
          "- Phối hợp với phòng Mua hàng để xác minh thủ công các điểm dữ liệu dị thường.\n- Hoàn thành thiết kế Dashboard hiển thị kết quả dự báo nháp trong tháng 8.",
        action_note:
          "Nhờ phòng Mua hàng cử 1 chuyên viên phối hợp làm sạch dữ liệu trong 2 tuần.",
      },
      "it-kpi-5": {
        root_cause:
          "Tập trung quá nhiều nhân lực vào dự án App Kho và cải tiến CRM khiến thời gian nghiên cứu các giải pháp dự báo hàng tồn kho bằng AI bị co hẹp. Hình thức tự nghiên cứu cá nhân chưa đạt hiệu quả cao.",
        recovery_plan:
          "- Liên kết với trung tâm đào tạo bên ngoài để cấp chứng chỉ AI cơ bản cho 2 kỹ sư chính.\n- Lồng ghép mô hình ML thử nghiệm trực tiếp vào Forecast App trong bản cập nhật Q4.",
        action_note:
          "Cần tập trung tối đa nguồn lực hoàn thành UAT App Kho trước khi phân bổ thời gian cho nghiên cứu ML.",
      },
      "it-kpi-6": {
        root_cause:
          "Chậm trễ khởi động Q2 do chưa phân bổ đủ thời gian cho đội ngũ tự học và chuẩn bị giáo trình n8n. Quá trình thu thập luồng automation từ các phòng ban gặp rào cản về mô tả nghiệp vụ.",
        recovery_plan:
          "- Tổ chức 3 buổi workshop đào tạo n8n tập trung cho IT và Key Users phòng ban trong Q3.\n- Thuê ngoài vendor thiết kế 2 luồng quy trình phức tạp để rút ngắn thời gian golive.",
        action_note:
          "Cử 1 kỹ sư IT đầu mối trực tiếp ngồi làm việc cùng các phòng ban để thu thập và tối ưu hóa luồng nghiệp vụ.",
      },
    };
    return (
      defaults[kpiId] || { root_cause: "", recovery_plan: "", action_note: "" }
    );
  };

  // Helpers to get root causes, recovery plans, and notes dynamically
  const getRootCause = (kpiId: string) => {
    if (kpiDetails[kpiId]?.root_cause) {
      return kpiDetails[kpiId].root_cause;
    }
    return getKpiDefaults(kpiId).root_cause;
  };

  const getRecoveryPlan = (kpiId: string) => {
    if (kpiDetails[kpiId]?.recovery_plan) {
      return kpiDetails[kpiId].recovery_plan;
    }
    return getKpiDefaults(kpiId).recovery_plan;
  };

  const getKpiNote = (kpiId: string) => {
    if (kpiRescueNotes[kpiId] !== undefined) {
      return kpiRescueNotes[kpiId];
    }
    return getKpiDefaults(kpiId).action_note;
  };

  const getDefaultImprovementNotes = () => {
    if (
      selectedPeriod === "Q2" ||
      selectedPeriod === "H1" ||
      selectedPeriod === "Q1_Q2"
    ) {
      return "Ưu tiên tối đa giải pháp App Kho & LotNo để go-live trong tháng 7. Đối với CRM, bám sát hỗ trợ từ Misa để giải quyết dứt điểm đồng bộ. Team IT phân công 1 nhân sự hỗ trợ thu thập flow nghiệp vụ để triển khai n8n trong Q3. BOD phê duyệt thuê ngoài đối tác thiết kế 2 luồng quy trình tự động hóa phức tạp.";
    } else if (selectedPeriod === "Q3" || selectedPeriod === "Q1_Q3") {
      return "Quý 4 tập trung vào các KPI chưa hoàn thành và nhiệm vụ trọng tâm:\n- Dồn nguồn lực IT phối hợp cùng team Kinh doanh và Phân phối tập trung hỗ trợ cho kênh đại lý khi chuyển sang dùng nhập trực tiếp thay vì Kami.\n- Tối ưu và cải tiến các quy trình vận hành liên quan đến các bộ phận Kinh Doanh - Kho - Kế toán.\n- Với App Kho, làm việc với Quản lý kho để đánh giá lại tính hiệu quả và sự phù hợp vận hành khi dùng Mobile App cho kênh đại lý có nên triển khai hay không.";
    }
    return "";
  };

  const handleDetailChange = (
    kpiId: string,
    field: "root_cause" | "recovery_plan",
    value: string,
  ) => {
    setKpiDetails((prev) => ({
      ...prev,
      [kpiId]: {
        ...prev[kpiId],
        ...kpiDetails[kpiId],
        [field]: value,
      },
    }));
  };

  const handleRescueNoteChange = (kpiId: string, val: string) => {
    setKpiRescueNotes((prev) => ({
      ...prev,
      [kpiId]: val,
    }));
  };

  // 1. QUERY: Fetch dynamic KPI definitions & overrides from app_config
  const { data: configKpis } = useQuery({
    queryKey: ["bsc-app-config-action-plan"],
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
      const progressOverrides = progressOverrideStr
        ? typeof progressOverrideStr === "string"
          ? JSON.parse(progressOverrideStr)
          : progressOverrideStr
        : null;

      return {
        definitions,
        progressOverrides,
      };
    },
  });

  // 2. QUERY: Fetch budget items & calculate spend dynamically (5 nguồn chi phí, lọc theo kỳ)
  const { data: budgetData } = useQuery({
    queryKey: [
      "bod-dashboard-budget-summary-action",
      selectedYear,
      selectedPeriod,
    ],
    refetchOnWindowFocus: false,
    queryFn: () => fetchDynamicBudgetData(selectedYear, selectedPeriod),
  });

  // 3. QUERY: Fetch quarterly reports & tasks dynamically
  const { data: reports } = useQuery({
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
        query = query.eq("department_id", selectedDept);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });

  // 4. QUERY: Fetch Action Plan notes from app_config
  const { data: actionPlanConfig, refetch: refetchNotes } = useQuery({
    queryKey: ["bsc-action-plan-config", selectedYear, selectedPeriod],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.action_plan.notes")
        .maybeSingle();

      if (error) throw error;
      return data || null;
    },
  });

  // Load notes dynamically when config data finishes fetching
  useEffect(() => {
    if (actionPlanConfig?.value) {
      try {
        const val =
          typeof actionPlanConfig.value === "string"
            ? JSON.parse(actionPlanConfig.value)
            : actionPlanConfig.value;
        const periodData = val?.[selectedYear]?.[selectedPeriod];
        if (periodData) {
          setImprovementNotes(periodData.improvement_notes || "");
          setKpiRescueNotes(periodData.kpi_notes || {});
          setKpiDetails(periodData.kpi_details || {});
        } else {
          setImprovementNotes("");
          setKpiRescueNotes({});
          setKpiDetails({});
        }
      } catch (e) {
        console.error("Error parsing action plan config JSON:", e);
      }
    } else {
      setImprovementNotes("");
      setKpiRescueNotes({});
      setKpiDetails({});
    }
  }, [actionPlanConfig, selectedYear, selectedPeriod]);

  // 5. MUTATION: Save notes dynamically to app_config
  const saveNotesMutation = useMutation({
    mutationFn: async () => {
      // Fetch fresh value first to avoid overriding other years/periods
      const { data: currentRecord } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "bsc.action_plan.notes")
        .maybeSingle();

      let val: Record<string, any> = {};
      if (currentRecord?.value) {
        val =
          typeof currentRecord.value === "string"
            ? JSON.parse(currentRecord.value)
            : currentRecord.value;
      }

      if (!val[selectedYear]) val[selectedYear] = {};
      val[selectedYear][selectedPeriod] = {
        improvement_notes: improvementNotes,
        kpi_notes: kpiRescueNotes,
        kpi_details: kpiDetails,
      };

      const { error } = await supabase.from("app_config").upsert(
        {
          key: "bsc.action_plan.notes",
          value: val,
        },
        { onConflict: "key" },
      );

      if (error) throw error;
      return val;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bsc-action-plan-config"] });
      refetchNotes();
      toast({
        title: "Thành công",
        description: "Kế hoạch hành động đã được lưu lại thành công.",
      });
    },
    onError: (err) => {
      console.error(err);
      toast({
        title: "Lỗi",
        description: "Không thể lưu kế hoạch hành động.",
        variant: "destructive",
      });
    },
  });

  // States & handlers for converting recovery plan into WBS tasks
  const [wbsModalOpen, setWbsModalOpen] = useState(false);
  const [wbsModalKpi, setWbsModalKpi] = useState<any>(null);
  const [wbsModalQuarter, setWbsModalQuarter] = useState<number>(3);
  const [wbsModalTasks, setWbsModalTasks] = useState<
    { id: string; title: string; selected: boolean }[]
  >([]);
  const [newTaskInput, setNewTaskInput] = useState<string>("");

  const handleOpenWbsModal = (kpi: any, recoveryPlanText: string) => {
    const rawLines = (recoveryPlanText || "")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const cleanedLines = rawLines
      .map((line) =>
        line
          .replace(/^[-*•]\s*/, "")
          .replace(/^\d+[\.\)]\s*/, "")
          .trim(),
      )
      .filter((line) => line.length > 3);

    let defaultQ = 3;
    if (selectedPeriod === "Q3" || selectedPeriod === "Q1_Q3") {
      defaultQ = 4;
    } else if (selectedPeriod === "Q1") {
      defaultQ = 2;
    }

    setWbsModalKpi(kpi);
    setWbsModalQuarter(defaultQ);
    setWbsModalTasks(
      cleanedLines.map((t, idx) => ({
        id: `task-${Date.now()}-${idx}`,
        title: t,
        selected: true,
      })),
    );
    setNewTaskInput("");
    setWbsModalOpen(true);
  };

  const createWbsMutation = useMutation({
    mutationFn: async () => {
      if (!wbsModalKpi) return [];
      const selectedTasks = wbsModalTasks.filter(
        (t) => t.selected && t.title.trim().length > 0,
      );
      if (selectedTasks.length === 0) {
        throw new Error("Vui lòng chọn ít nhất 1 đầu việc để tạo WBS.");
      }

      const deptId =
        !selectedDept || selectedDept === "CTY" ? "IT" : selectedDept;

      // Find target quarterly report
      let targetReport = reports?.find(
        (r: any) =>
          r.quarter === wbsModalQuarter &&
          r.year === parseInt(selectedYear) &&
          (r.department_id === deptId || selectedDept === "CTY"),
      );

      // If report doesn't exist, create it
      if (!targetReport) {
        const { data: newReport, error: repError } = await supabase
          .from("bod_quarterly_reports")
          .insert([
            {
              year: parseInt(selectedYear),
              quarter: wbsModalQuarter,
              department_id: deptId,
              status: "DRAFT",
              executive_summary: "",
            },
          ])
          .select()
          .single();

        if (repError) throw repError;
        targetReport = newReport;
      }

      const tasksToInsert = selectedTasks.map((t) => ({
        report_id: targetReport.id,
        quarter: wbsModalQuarter,
        title: t.title.trim(),
        status: "TODO",
        progress: 0,
        kpi_id: wbsModalKpi.id,
        description: `Kế hoạch khôi phục hành động từ chỉ số ${wbsModalKpi.code}: ${wbsModalKpi.name}`,
      }));

      const { data, error } = await supabase
        .from("bod_quarterly_tasks")
        .insert(tasksToInsert)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["bod-quarterly-dashboard-reports"],
      });
      queryClient.invalidateQueries({ queryKey: ["bod-reports"] });
      queryClient.invalidateQueries({ queryKey: ["bod-report-detail"] });
      queryClient.invalidateQueries({ queryKey: ["manager-bod-reports"] });
      toast({
        title: "Tạo WBS thành công!",
        description: `Đã thêm ${data?.length || 0} nhiệm vụ WBS con vào Quý ${wbsModalQuarter} cho chỉ số ${wbsModalKpi?.code}.`,
      });
      setWbsModalOpen(false);
    },
    onError: (err: any) => {
      toast({
        title: "Lỗi tạo WBS",
        description: err.message || "Không thể tạo nhiệm vụ WBS.",
        variant: "destructive",
      });
    },
  });

  // Calculate KPI progress dynamically based on selectedYear and selectedPeriod
  const getKpiChartData = () => {
    const fallbackTasksList: any[] = [];
    const { start, end } = getQuarterRange(selectedPeriod);
    if (selectedPeriod === "YEAR") {
      fallbackTasksList.push(
        ...(MOCK_TASKS.IT.Q1 || []),
        ...(MOCK_TASKS.IT.Q2 || []),
        ...(MOCK_TASKS.IT.Q3 || []),
        ...(MOCK_TASKS.IT.Q4 || []),
      );
    } else {
      for (let q = start; q <= end; q++) {
        fallbackTasksList.push(...(MOCK_TASKS.IT[`Q${q}`] || []));
      }
    }

    let dbTasksThisPeriod: any[] = [];
    if (reports) {
      reports.forEach((r) => {
        if (r.quarter >= start && r.quarter <= end && r.tasks) {
          r.tasks.forEach((t: any) => {
            dbTasksThisPeriod.push({
              ...t,
              quarter: r.quarter,
            });
          });
        }
      });
    }

    const mappedDbTasks = dbTasksThisPeriod.map((t: any) => {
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
        ...t,
        kpiId,
        code: code || t.code || "",
        progress: t.progress || 0,
      };
    });

    const activeTasks = [...mappedDbTasks];
    fallbackTasksList.forEach((ft: any) => {
      const kpiHasDbTasks = mappedDbTasks.some((dt) => dt.kpiId === ft.kpiId);
      if (!kpiHasDbTasks) {
        activeTasks.push({
          ...ft,
          progress: ft.progress || 0,
        });
      }
    });

    const resolvedKpis =
      configKpis?.definitions?.[selectedDept] ||
      FALLBACK_KPI_DEFINITIONS[selectedDept] ||
      [];

    const getKpiOverride = (kpiId: string) => {
      const overrides = configKpis?.progressOverrides;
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

    return resolvedKpis.map((kpi: any) => {
      const relatedTasks = activeTasks.filter((t) => t.kpiId === kpi.id);
      let progress = 0;
      const isBudgetKpi = kpi.id === "it-kpi-1";

      const overrideVal = getKpiOverride(kpi.id);
      if (overrideVal !== undefined) {
        progress = overrideVal;
      } else if (relatedTasks.length > 0) {
        progress =
          relatedTasks.reduce((acc, t) => acc + (t.progress || 0), 0) /
          relatedTasks.length;
      } else if (isBudgetKpi) {
        const plan = budgetData?.totalPlanned;
        const spt = budgetData?.actualSpent;

        if (plan === undefined || plan === 0) {
          let calculatedPct = 50;
          if (selectedPeriod === "Q1") calculatedPct = 25;
          else if (selectedPeriod === "Q3" || selectedPeriod === "Q1_Q3") calculatedPct = 75;
          else if (
            selectedPeriod === "Q4" ||
            selectedPeriod === "H2" ||
            selectedPeriod === "YEAR"
          )
            calculatedPct = 100;
          progress = calculatedPct;
        } else {
          const os = Math.max(0, spt - plan);
          const osRate = os / plan;
          if (osRate > 0.05) {
            progress = 0;
          } else {
            let basePct = 50;
            if (selectedPeriod === "Q1") basePct = 25;
            else if (selectedPeriod === "Q3" || selectedPeriod === "Q1_Q3") basePct = 75;
            else if (
              selectedPeriod === "Q4" ||
              selectedPeriod === "H2" ||
              selectedPeriod === "YEAR"
            )
              basePct = 100;

            const savingsRate = (plan - spt) / plan;
            const calculatedPct = basePct + savingsRate * 100 * (basePct / 100);
            progress = Math.min(100, Math.max(0, Math.round(calculatedPct)));
          }
        }
      }

      return {
        id: kpi.id,
        code: kpi.code || kpi.id.replace("it-kpi-", "IT-").toUpperCase(),
        name: kpi.name,
        objective: kpi.objective,
        progress,
        weight: kpi.weight,
        perspective: kpi.perspective,
      };
    });
  };

  const currentKpiChartData = getKpiChartData();
  const laggingKpis = currentKpiChartData.filter((k: any) => k.progress < 85);

  // Group lagging KPIs by perspective
  const groupLaggingKpisByPerspective = () => {
    const groups: Record<string, any[]> = {};
    laggingKpis.forEach((kpi: any) => {
      const p = kpi.perspective || "Quy trình nội bộ";
      let key = "Quy trình nội bộ";
      if (p.includes("Tài chính")) key = "Tài chính";
      else if (p.includes("Khách hàng")) key = "Khách hàng";
      else if (p.includes("Học hỏi") || p.includes("Phát triển"))
        key = "Học hỏi & Phát triển";

      if (!groups[key]) groups[key] = [];
      groups[key].push(kpi);
    });
    return groups;
  };

  const groupedLaggingKpis = groupLaggingKpisByPerspective();

  const perspectiveMeta: Record<
    string,
    {
      label: string;
      icon: any;
      colorClass: string;
      borderClass: string;
      textClass: string;
      bgClass: string;
    }
  > = {
    "Tài chính": {
      label: "Khía cạnh Tài chính",
      icon: DollarSign,
      colorClass:
        "bg-blue-600 dark:bg-blue-600/20 text-white dark:text-blue-400",
      borderClass: "border-l-blue-500",
      textClass: "text-blue-500",
      bgClass: "bg-blue-50/20 dark:bg-blue-950/5",
    },
    "Khách hàng": {
      label: "Khía cạnh Khách hàng",
      icon: Users,
      colorClass:
        "bg-teal-600 dark:bg-teal-600/20 text-white dark:text-teal-400",
      borderClass: "border-l-teal-500",
      textClass: "text-teal-500",
      bgClass: "bg-teal-50/20 dark:bg-teal-950/5",
    },
    "Quy trình nội bộ": {
      label: "Khía cạnh Quy trình nội bộ",
      icon: Zap,
      colorClass:
        "bg-amber-600 dark:bg-amber-600/20 text-white dark:text-amber-400",
      borderClass: "border-l-amber-500",
      textClass: "text-amber-500",
      bgClass: "bg-amber-50/20 dark:bg-amber-950/5",
    },
    "Học hỏi & Phát triển": {
      label: "Khía cạnh Học hỏi & Phát triển",
      icon: BookOpen,
      colorClass:
        "bg-purple-600 dark:bg-purple-600/20 text-white dark:text-purple-400",
      borderClass: "border-l-purple-500",
      textClass: "text-purple-500",
      bgClass: "bg-purple-50/20 dark:bg-purple-950/5",
    },
  };

  const getPerspectiveMeta = (perspectiveName: string) => {
    const name = perspectiveName || "Quy trình nội bộ";
    if (name.includes("Tài chính")) return perspectiveMeta["Tài chính"];
    if (name.includes("Khách hàng")) return perspectiveMeta["Khách hàng"];
    if (name.includes("Quy trình")) return perspectiveMeta["Quy trình nội bộ"];
    if (name.includes("Học hỏi"))
      return perspectiveMeta["Học hỏi & Phát triển"];
    return perspectiveMeta["Quy trình nội bộ"];
  };

  // Extract WBS tasks for upcoming quarters roadmap (Q3/Q4 tasks relative to selected periods)
  const allDbTasks: any[] = [];
  if (reports) {
    reports.forEach((r) => {
      if (r.tasks) {
        r.tasks.forEach((t: any) => {
          allDbTasks.push({
            ...t,
            quarter: r.quarter,
          });
        });
      }
    });
  }

  // Filter tasks based on selected quarter & selected KPI
  const filteredFutureTasks = allDbTasks
    .filter((t) => {
      let matchesQuarter = false;
      if (selectedQuarterFilter === "ALL") {
        // Show Q2, Q3, and Q4 tasks based on period
        if (selectedPeriod === "Q1") {
          matchesQuarter =
            t.quarter === 2 || t.quarter === 3 || t.quarter === 4;
        } else {
          matchesQuarter = t.quarter === 3 || t.quarter === 4;
        }
      } else {
        matchesQuarter = t.quarter === parseInt(selectedQuarterFilter);
      }

      let matchesKpi = false;
      if (selectedKpiFilter === "ALL") {
        matchesKpi = true;
      } else {
        let taskKpiId = t.kpi_id || t.kpiId;
        if (!taskKpiId) {
          const match = (t.title || "").match(/^(\d+)\./);
          if (match) {
            const p = match[1];
            if (p === "1") taskKpiId = "it-kpi-1";
            else if (p === "2") taskKpiId = "it-kpi-2";
            else if (p === "3") taskKpiId = "it-kpi-3";
            else if (p === "4") taskKpiId = "it-kpi-4";
            else if (p === "5") taskKpiId = "it-kpi-5";
            else if (p === "6") taskKpiId = "it-kpi-6";
          }
        }
        if (!taskKpiId) {
          const title = (t.title || "").toLowerCase();
          if (title.includes("n8n") || title.includes("automation"))
            taskKpiId = "it-kpi-6";
          else if (title.includes("machine learning") || title.includes("ml") || title.includes("ldp"))
            taskKpiId = "it-kpi-5";
          else if (title.includes("app kho") || title.includes("qr") || title.includes("kho c") || (title.includes("bán lẻ") && title.includes("kho")) || (title.includes("bán lẻ") && title.includes("app")))
            taskKpiId = "it-kpi-3";
          else if (title.includes("forecast") || title.includes("mua hàng"))
            taskKpiId = "it-kpi-4";
          else if (title.includes("crm") || title.includes("npp") || title.includes("kami"))
            taskKpiId = "it-kpi-2";
          else if (title.includes("bản quyền") || title.includes("chi phí"))
            taskKpiId = "it-kpi-1";
        }
        matchesKpi = taskKpiId === selectedKpiFilter;
      }

      return matchesQuarter && matchesKpi;
    })
    .sort((a, b) => {
      if (a.quarter !== b.quarter) return a.quarter - b.quarter;
      return a.title.localeCompare(b.title);
    });

  const getUpcomingQuarters = () => {
    if (selectedPeriod === "Q1") {
      return [
        { value: "2", label: "Quý 2 (Gần nhất)" },
        { value: "3", label: "Quý 3" },
        { value: "4", label: "Quý 4" },
        { value: "ALL", label: "Tất cả quý tới" },
      ];
    } else if (
      selectedPeriod === "Q2" ||
      selectedPeriod === "H1" ||
      selectedPeriod === "Q1_Q2"
    ) {
      return [
        { value: "3", label: "Quý 3 (Gần nhất)" },
        { value: "4", label: "Quý 4" },
        { value: "ALL", label: "Cả Q3 & Q4" },
      ];
    } else if (selectedPeriod === "Q3" || selectedPeriod === "Q1_Q3") {
      return [{ value: "4", label: "Quý 4 (Gần nhất)" }];
    } else {
      return [{ value: "4", label: "Quý 4" }];
    }
  };

  const groupTasksByKpi = (tasksList: any[]) => {
    const groups: Record<string, any[]> = {};
    tasksList.forEach((t) => {
      let mappedKpiId = t.kpi_id || t.kpiId;
      if (!mappedKpiId) {
        const match = (t.title || "").match(/^(\d+)\./);
        if (match) {
          const p = match[1];
          if (p === "1") mappedKpiId = "it-kpi-1";
          else if (p === "2") mappedKpiId = "it-kpi-2";
          else if (p === "3") mappedKpiId = "it-kpi-3";
          else if (p === "4") mappedKpiId = "it-kpi-4";
          else if (p === "5") mappedKpiId = "it-kpi-5";
          else if (p === "6") mappedKpiId = "it-kpi-6";
        }
      }
      if (!mappedKpiId) {
        const title = (t.title || "").toLowerCase();
        if (title.includes("n8n") || title.includes("automation"))
          mappedKpiId = "it-kpi-6";
        else if (title.includes("machine learning") || title.includes("ml") || title.includes("ldp"))
          mappedKpiId = "it-kpi-5";
        else if (title.includes("app kho") || title.includes("qr") || title.includes("kho c") || (title.includes("bán lẻ") && title.includes("kho")) || (title.includes("bán lẻ") && title.includes("app")))
          mappedKpiId = "it-kpi-3";
        else if (title.includes("forecast") || title.includes("mua hàng"))
          mappedKpiId = "it-kpi-4";
        else if (title.includes("crm") || title.includes("npp") || title.includes("kami"))
          mappedKpiId = "it-kpi-2";
        else if (title.includes("bản quyền") || title.includes("chi phí"))
          mappedKpiId = "it-kpi-1";
      }
      const kpiKey = mappedKpiId || "other";
      if (!groups[kpiKey]) groups[kpiKey] = [];
      groups[kpiKey].push(t);
    });
    return groups;
  };

  const getKpiInfo = (kpiId: string) => {
    const fallbackKpis = FALLBACK_KPI_DEFINITIONS[selectedDept] || [];
    const dbKpis = configKpis?.definitions?.[selectedDept] || [];
    const allKpis = [...dbKpis, ...fallbackKpis];
    const kpi = allKpis.find((k) => k.id === kpiId);
    if (kpi) {
      return {
        code:
          kpi.code ||
          kpiId
            .replace(`${selectedDept.toLowerCase()}-kpi-`, `${selectedDept}-`)
            .replace("it-kpi-", "IT-")
            .replace("cty-kpi-", "CTY-")
            .toUpperCase(),
        name: kpi.objective || kpi.name || "Chỉ số bộ phận",
      };
    }
    return {
      code: kpiId
        .replace(`${selectedDept.toLowerCase()}-kpi-`, `${selectedDept}-`)
        .replace("it-kpi-", "IT-")
        .replace("cty-kpi-", "CTY-")
        .toUpperCase(),
      name: "Nhiệm vụ hỗ trợ chung",
    };
  };

  const groupedTasks = groupTasksByKpi(filteredFutureTasks);

  const { data: b8ActionProjects = [] } = useQuery({
    queryKey: ["action-plan-b8-projects"],
    queryFn: async () => {
      const sb = supabase as any;
      const { data } = await sb
        .from("bsc_action_projects")
        .select("*")
        .order("updated_at", { ascending: false });
      return Array.isArray(data) ? data : [];
    },
  });

  return (
    <div ref={dashboardRef} className="space-y-6 text-left">
      {b8ActionProjects.length > 0 && (
        <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-primary uppercase">
              Dự án đồng bộ từ Thiết lập BSC (B8) — {b8ActionProjects.length} dự án
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {b8ActionProjects.slice(0, 6).map((p: any) => (
              <div key={p.id} className="rounded-lg border border-border bg-background p-2.5 text-xs space-y-1">
                <div className="font-semibold text-foreground">{p.name}</div>
                <div className="text-[11px] text-muted-foreground flex justify-between">
                  <span>{p.company_code} · {p.year} · {p.owner_name || "Chưa gán"}</span>
                  <span className="tabular-nums font-medium">{p.deadline}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Sub tabs switcher - Hidden during PDF export */}
      {!showAllSectionsForPrint && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3 print-hidden">
          <button
            type="button"
            onClick={() => setActiveSubTab("gaps")}
            className={`flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider font-extrabold rounded-lg transition-all border border-solid cursor-pointer font-sans ${
              activeSubTab === "gaps"
                ? "bg-slate-900 border-slate-900 text-white dark:bg-white dark:border-white dark:text-slate-900 shadow-sm"
                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900"
            }`}
          >
            <AlertTriangle className="h-4 w-4 text-amber-500 animate-pulse" />
            Phân tích khoảng lệch (Lagging KPIs)
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("roadmap")}
            className={`flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider font-extrabold rounded-lg transition-all border border-solid cursor-pointer font-sans ${
              activeSubTab === "roadmap"
                ? "bg-slate-900 border-slate-900 text-white dark:bg-white dark:border-white dark:text-slate-900 shadow-sm"
                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900"
            }`}
          >
            <TrendingUp className="h-4 w-4 text-blue-500" />
            Kế hoạch tương lai (WBS Roadmap)
          </button>
        </div>
      )}

      {(showAllSectionsForPrint || activeSubTab === "gaps") && (
        /* SECTION 1: LAGGING KPIS & GAPS ACCORDION */
          <div className="card-executive p-6 bg-surface border border-border rounded-xl">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="text-left font-sans">
                <span className="eyebrow uppercase tracking-widest text-slate-500 text-xs">
                  Phân tích khoảng lệch
                </span>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-1 font-heading">
                  Đánh giá điểm yếu & Giải pháp cứu vãn (Lagging KPIs)
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Phân tích nguyên nhân & giải pháp khôi phục các chỉ số chưa
                  đạt mục tiêu tính đến hết kỳ **{selectedPeriod}** (Bạn có thể
                  soạn thảo, chỉnh sửa trực tiếp nguyên nhân và giải pháp bên
                  dưới).
                </p>
              </div>
              <span className="flex items-center gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-extrabold text-xs px-2.5 py-1 rounded-full font-heading">
                <AlertTriangle className="h-3.5 w-3.5" />
                {laggingKpis.length} LAGGING KPIS
              </span>
            </div>

            <div className="mt-5 space-y-6.5 font-sans">
              {Object.keys(groupedLaggingKpis).length === 0 ? (
                <div className="text-center py-10 bg-slate-50/50 dark:bg-slate-900/10 border border-border border-dashed rounded-xl text-sm text-muted-foreground italic">
                  Không có chỉ số lagging KPI nào dưới 85% trong kỳ này. Hiệu
                  suất rất tốt!
                </div>
              ) : (
                Object.keys(groupedLaggingKpis).map((perspectiveKey) => {
                  const meta = getPerspectiveMeta(perspectiveKey);
                  const Icon = meta.icon;
                  const kpis = groupedLaggingKpis[perspectiveKey];

                  return (
                    <div key={perspectiveKey} className="space-y-4 text-left">
                      {/* Perspective Divider / Header */}
                      <div className="flex items-center gap-2.5 pb-2 border-b border-slate-150/70 dark:border-slate-800">
                        <div
                          className={`p-1.5 rounded-lg shadow-sm ${meta.colorClass}`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-extrabold uppercase tracking-widest text-slate-700 dark:text-slate-350 font-heading">
                          {meta.label}
                        </span>
                        <span className="text-xs font-bold text-slate-400 font-sans ml-1">
                          ({kpis.length} chỉ số hụt)
                        </span>
                      </div>

                      {/* KPIs List */}
                      <div className="space-y-4.5">
                        {kpis.map((kpi: any) => {
                          const rootCause = getRootCause(kpi.id);
                          const recoveryPlan = getRecoveryPlan(kpi.id);
                          const kpiNote = getKpiNote(kpi.id);
                          const gapPoints = kpi.weight * (100 - kpi.progress);

                          const progressSeverityColor =
                            kpi.progress < 30
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20";

                          return (
                            <div
                              key={kpi.id}
                              className={`border border-border border-l-4 ${meta.borderClass} rounded-xl p-4 bg-glass-card shadow-xs hover:shadow-sm transition-all flex flex-col gap-3`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-extrabold text-[10px] px-2 py-0.5 rounded-md font-heading uppercase shrink-0 ${progressSeverityColor}`}
                                  >
                                    {kpi.code} ({kpi.progress.toFixed(0)}% Tiến
                                    độ)
                                  </span>
                                  <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 font-heading">
                                    {kpi.objective || kpi.name}
                                  </h4>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <span className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 font-extrabold text-[11px] px-2.5 py-1 rounded-full font-sans uppercase shrink-0">
                                    Hụt -{gapPoints.toFixed(1)} điểm BSC
                                  </span>
                                  <span className="bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350 font-bold text-[10px] px-2 py-0.5 rounded">
                                    Trọng số {(kpi.weight * 100).toFixed(0)}%
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-col md:flex-row gap-4 text-sm font-sans w-full">
                                <div className="flex-1 flex flex-col gap-1.5 text-left bg-slate-50/30 dark:bg-slate-900/10 p-3 rounded-lg border border-slate-100/50 dark:border-slate-900/30">
                                  <label className="block font-extrabold text-slate-500 uppercase tracking-widest text-[11px]">
                                    {expandedMode
                                      ? "Nguyên nhân chính:"
                                      : "Nguyên nhân chính (Nhấp để sửa):"}
                                  </label>
                                  {expandedMode ? (
                                    <div className="w-full text-sm font-semibold text-slate-700 dark:text-slate-355 min-h-[90px] leading-relaxed text-left">
                                      <FormattedBulletList text={rootCause} />
                                    </div>
                                  ) : (
                                    <AutoResizeTextarea
                                      value={rootCause}
                                      onChange={(e) =>
                                        handleDetailChange(
                                          kpi.id,
                                          "root_cause",
                                          e.target.value,
                                        )
                                      }
                                      onBlur={() => saveNotesMutation.mutate()}
                                      placeholder="Nhập nguyên nhân chính tại đây..."
                                      className="w-full text-sm font-semibold text-slate-700 dark:text-slate-350 p-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-none min-h-[90px] leading-relaxed"
                                    />
                                  )}
                                </div>
                                <div className="flex-1 flex flex-col gap-1.5 text-left bg-slate-50/30 dark:bg-slate-900/10 p-3 rounded-lg border border-slate-100/50 dark:border-slate-900/30">
                                  <label className="block font-extrabold text-accent uppercase tracking-widest text-[11px] flex items-center gap-1">
                                    <Zap className="h-3.5 w-3.5 text-accent animate-pulse" />
                                    {expandedMode
                                      ? "Kế hoạch khôi phục hành động (Q3 & Q4):"
                                      : "Kế hoạch khôi phục hành động (Q3 & Q4 - Nhấp để sửa):"}
                                  </label>
                                  {expandedMode ? (
                                    <div className="w-full text-sm font-semibold text-slate-700 dark:text-slate-355 min-h-[90px] leading-relaxed text-left">
                                      <FormattedBulletList text={recoveryPlan} bulletClassName="text-accent" />
                                    </div>
                                  ) : (
                                    <AutoResizeTextarea
                                      value={recoveryPlan}
                                      onChange={(e) =>
                                        handleDetailChange(
                                          kpi.id,
                                          "recovery_plan",
                                          e.target.value,
                                        )
                                      }
                                      onBlur={() => saveNotesMutation.mutate()}
                                      placeholder="Nhập kế hoạch khôi phục chi tiết tại đây..."
                                      className="w-full text-sm font-semibold text-slate-700 dark:text-slate-350 p-2.5 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-none min-h-[90px] leading-relaxed"
                                    />
                                  )}
                                </div>
                              </div>

                              {/* Executive Callout Note Area */}
                              {expandedMode && kpiNote && kpiNote.trim() && (
                                <div className="w-full bg-amber-500/5 dark:bg-amber-500/[0.02] border-l-2 border-l-amber-500/70 p-3.5 rounded-r-lg mt-2 text-left animate-fade-in">
                                  <label className="block text-[10px] font-extrabold text-amber-600 uppercase tracking-widest mb-1.5">
                                    Ý kiến chỉ đạo & Hành động (BOD / Action
                                    Notes:
                                  </label>
                                  <div className="text-sm font-semibold text-slate-755 dark:text-slate-300 min-h-[40px] leading-relaxed font-medium">
                                    <FormattedBulletList text={kpiNote} bulletClassName="text-amber-500" />
                                  </div>
                                </div>
                              )}

                              {!expandedMode && (
                                <div className="w-full mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/60 pt-2">
                                  <Dialog>
                                    <DialogTrigger asChild>
                                      <button
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                                          kpiNote && kpiNote.trim()
                                            ? "bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 border-amber-500/25 shadow-sm"
                                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                                        }`}
                                      >
                                        <MessageSquare className="h-3.5 w-3.5" />
                                        {kpiNote && kpiNote.trim()
                                          ? "Sửa ý kiến chỉ đạo của BOD"
                                          : "Thêm ý kiến chỉ đạo của BOD"}
                                        {kpiNote && kpiNote.trim() && (
                                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping inline-block" />
                                        )}
                                      </button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-lg bg-surface border border-border p-6 rounded-xl font-sans text-left">
                                      <DialogHeader>
                                        <DialogTitle className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 uppercase tracking-wide font-heading">
                                          <MessageSquare className="h-5 w-5 text-amber-500" />
                                          Ý kiến chỉ đạo của BOD: {kpi.code}
                                        </DialogTitle>
                                        <DialogDescription className="text-xs text-muted-foreground mt-1">
                                          Nhập ý kiến chỉ đạo và hành động cụ
                                          thể từ BOD cho mục
                                          tiêu này.
                                        </DialogDescription>
                                      </DialogHeader>

                                      <div className="py-4">
                                        <AutoResizeTextarea
                                          value={kpiNote}
                                          onChange={(e) =>
                                            handleRescueNoteChange(
                                              kpi.id,
                                              e.target.value,
                                            )
                                          }
                                          onBlur={() =>
                                            saveNotesMutation.mutate()
                                          }
                                          placeholder={`Nhập ý kiến chỉ đạo cứu vãn cụ thể cho KPI ${kpi.code} tại đây...`}
                                          className="w-full text-sm font-semibold text-slate-750 dark:text-slate-300 p-3 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-none min-h-[140px] leading-relaxed"
                                          autoFocus
                                        />
                                      </div>

                                      <DialogFooter className="sm:justify-end gap-2 border-t border-border pt-4">
                                        <DialogClose asChild>
                                          <button
                                            onClick={() =>
                                              saveNotesMutation.mutate()
                                            }
                                            className="px-4 py-2 text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors shadow-sm"
                                          >
                                            Lưu & Đóng
                                          </button>
                                        </DialogClose>
                                      </DialogFooter>
                                    </DialogContent>
                                  </Dialog>

                                  {recoveryPlan && recoveryPlan.trim() && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenWbsModal(kpi, recoveryPlan)
                                      }
                                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:shadow cursor-pointer"
                                      title="Tự động bóc tách các gạch đầu dòng giải pháp thành công việc WBS cho Quý 3/4"
                                    >
                                      <ListPlus className="h-3.5 w-3.5" />
                                      Tạo WBS Quý 3/4 từ giải pháp này
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      {(showAllSectionsForPrint || activeSubTab === "roadmap") && (
        /* SECTION 2: Q3/Q4 TASK ROADMAP */
        <div className="card-executive p-6 bg-surface border border-border rounded-xl">
          <div className="flex flex-wrap items-center justify-between border-b border-border pb-3 gap-3">
            <div className="text-left font-sans">
              <span className="eyebrow uppercase tracking-widest text-slate-500 text-xs">
                Kế hoạch tương lai
              </span>
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-1 font-heading">
                {selectedQuarterFilter === "4"
                  ? "Lộ trình nhiệm vụ WBS Quý 4 (Trọng tâm hoàn thành các mục tiêu còn lại)"
                  : "Lộ trình nhiệm vụ WBS còn lại (Quý 3 & Quý 4)"}
              </h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                {selectedQuarterFilter === "4"
                  ? "Danh sách các công việc trọng tâm Quý 4 (bỏ qua các chỉ số đã đạt ≥ 80%, dồn lực hoàn thành các KPI còn lại)."
                  : "Danh sách chi tiết các công việc tương lai được đồng bộ trực tiếp từ cơ sở dữ liệu WBS phòng IT."}
              </p>
            </div>

            {/* Controls / Filters */}
            <div className="flex flex-wrap items-center gap-3 print-hidden">
              {/* Quarter Filter */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-border">
                {getUpcomingQuarters().map((q) => (
                  <button
                    key={q.value}
                    onClick={() => setSelectedQuarterFilter(q.value)}
                    className={`px-2.5 py-1 text-[10px] font-extrabold rounded-md cursor-pointer transition-all border-none ${
                      selectedQuarterFilter === q.value
                        ? "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              {/* KPI Filter */}
              <select
                value={selectedKpiFilter}
                onChange={(e) => setSelectedKpiFilter(e.target.value)}
                className="text-[10px] font-extrabold border border-border bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer"
              >
                <option value="ALL">Tất cả chỉ số</option>
                <option value="it-kpi-1">IT-1 (Chi phí)</option>
                <option value="it-kpi-2">IT-2 (CRM)</option>
                <option value="it-kpi-3">IT-3 (App Kho)</option>
                <option value="it-kpi-4">IT-4 (Forecast App)</option>
                <option value="it-kpi-5">IT-5 (Machine Learning)</option>
                <option value="it-kpi-6">IT-6 (Automation)</option>
              </select>
            </div>
          </div>

          {/* Task Grid */}
          <div className="mt-5">
            {filteredFutureTasks.length === 0 ? (
              <div className="text-center py-10 bg-slate-50/55 dark:bg-slate-900/10 border border-border border-dashed rounded-xl font-sans text-xs text-muted-foreground italic">
                Không tìm thấy nhiệm vụ nào tương lai phù hợp với bộ lọc đã
                chọn.
              </div>
            ) : (
              <div className="space-y-6">
                {Object.keys(groupedTasks).map((kpiId) => {
                  const kpiInfo = getKpiInfo(kpiId);
                  const tasksInGroup = groupedTasks[kpiId];

                  // Color tag for grouping headers to align with the perspective colors
                  const meta = getPerspectiveMeta(
                    kpiId === "it-kpi-1"
                      ? "Tài chính"
                      : kpiId === "it-kpi-2"
                        ? "Khách hàng"
                        : kpiId === "it-kpi-5" || kpiId === "it-kpi-6"
                          ? "Học hỏi & Phát triển"
                          : "Quy trình nội bộ",
                  );
                  const borderLeftColor = meta.borderClass;

                  return (
                    <div
                      key={kpiId}
                      className={`space-y-3 pl-3 border-l-2 ${borderLeftColor}`}
                    >
                      {/* KPI header for grouping */}
                      <div className="flex flex-wrap items-center gap-2 text-left">
                        <span className="bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-350 font-extrabold text-[10px] px-2 py-0.5 rounded font-heading uppercase shrink-0">
                          {kpiInfo.code}
                        </span>
                        <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100 font-heading">
                          {kpiInfo.name}
                        </span>
                        <span className="text-xs text-muted-foreground font-semibold">
                          ({tasksInGroup.length} nhiệm vụ)
                        </span>
                      </div>

                      {/* Task Grid inside this KPI Group */}
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {tasksInGroup.map((t) => {
                          return (
                            <div
                              key={t.id}
                              className={`bg-surface border border-border/80 p-4 rounded-xl flex flex-col justify-between gap-3 shadow-xs hover:border-slate-350 dark:hover:border-slate-750 transition-all font-sans relative overflow-hidden ${
                                tasksInGroup.length === 1 ? "sm:col-span-2" : ""
                              }`}
                            >
                              <div className="text-left space-y-2">
                                <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                                  <span
                                    className={`font-extrabold text-[9px] px-1.5 py-0.5 rounded-md font-heading uppercase ${
                                      t.quarter === 2
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
                                        : t.quarter === 3
                                          ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
                                          : "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                                    }`}
                                  >
                                    Quý {t.quarter}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground font-semibold">
                                    {t.owner || "IT Department"}
                                  </span>
                                </div>
                                <h4
                                  className="text-sm font-extrabold text-slate-850 dark:text-slate-100 leading-snug line-clamp-2"
                                  title={t.title}
                                >
                                  {t.title}
                                </h4>
                                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
                                  Sản phẩm bàn giao:{" "}
                                  {t.description || t.deliverable || "N/A"}
                                </p>
                              </div>

                              <div className="flex items-center justify-between text-xs text-slate-500 font-medium border-t border-slate-100 dark:border-slate-800 pt-2 font-sans mt-auto">
                                <span>
                                  Phụ trách:{" "}
                                  <strong className="text-slate-700 dark:text-slate-300">
                                    {t.owner || "IT Team"}
                                  </strong>
                                </span>
                                <span className="flex items-center gap-1 font-extrabold text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350 px-1.5 py-0.5 rounded font-heading uppercase">
                                  Kế hoạch
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {(showAllSectionsForPrint || activeSubTab === "gaps") && (
        /* SECTION 3: INTERACTIVE STRATEGIC NOTES BUILDER */
        <div className="card-executive p-6 bg-surface border border-border rounded-xl space-y-4">
          <div className="font-sans text-left space-y-2">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">
                Kết luận Điểm cần cải thiện & Phân công trách nhiệm:
              </label>
              {!expandedMode && (
                <button
                  type="button"
                  disabled={saveNotesMutation.isPending}
                  onClick={() => saveNotesMutation.mutate()}
                  className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-heading text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all border-none disabled:opacity-50 print-hidden shadow-sm"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saveNotesMutation.isPending ? "Đang lưu..." : "Lưu kế hoạch"}
                </button>
              )}
            </div>
            {expandedMode ? (
              <div className="w-full text-sm font-semibold text-slate-700 dark:text-slate-300 p-3.5 rounded-xl border border-border/80 bg-slate-100/40 dark:bg-slate-900/25 min-h-[120px] leading-relaxed text-left">
                <FormattedBulletList
                  text={
                    improvementNotes ||
                    getDefaultImprovementNotes() ||
                    "Chưa có kết luận chỉ đạo chiến lược cho kỳ này."
                  }
                  bulletClassName="text-slate-500"
                />
              </div>
            ) : (
              <AutoResizeTextarea
                value={improvementNotes}
                onChange={(e: any) => setImprovementNotes(e.target.value)}
                onBlur={() => saveNotesMutation.mutate()}
                placeholder="Ví dụ: Tập trung hoàn thành 100% App Kho trong Q3. Điều phối 1 nhân sự ML hỗ trợ team Automation lập trình n8n..."
                className="w-full text-sm font-semibold text-slate-700 dark:text-slate-300 p-3.5 rounded-xl border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-accent min-h-[120px] leading-relaxed"
              />
            )}
          </div>
        </div>
      )}

      {/* DIALOG: Tự động chuyển giải pháp thành WBS */}
      <Dialog open={wbsModalOpen} onOpenChange={setWbsModalOpen}>
        <DialogContent className="sm:max-w-xl bg-surface border border-border p-6 rounded-xl font-sans text-left max-h-[90vh] flex flex-col">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                {wbsModalKpi?.code}
              </span>
              <span className="text-xs font-semibold text-muted-foreground truncate">
                {wbsModalKpi?.name}
              </span>
            </div>
            <DialogTitle className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <ListPlus className="h-5 w-5 text-emerald-600" />
              Chuyển Giải Pháp Thành WBS Con
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Các gạch đầu dòng giải pháp đã được tự động bóc tách thành công việc con. Bạn có thể chọn quý, chỉnh sửa nội dung hoặc tick chọn các công việc cần tạo.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-1">
            {/* Chọn quý mục tiêu */}
            <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-lg border border-border flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Tạo công việc cho:
              </label>
              <div className="flex items-center gap-1.5">
                {[2, 3, 4].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setWbsModalQuarter(q)}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      wbsModalQuarter === q
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-surface hover:bg-slate-200 text-slate-600 border border-border"
                    }`}
                  >
                    Quý {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Danh sách nhiệm vụ trích xuất */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>
                  Danh sách nhiệm vụ (
                  {wbsModalTasks.filter((t) => t.selected).length}/
                  {wbsModalTasks.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const allSelected = wbsModalTasks.every((t) => t.selected);
                    setWbsModalTasks((prev) =>
                      prev.map((t) => ({ ...t, selected: !allSelected })),
                    );
                  }}
                  className="text-xs text-emerald-600 hover:underline cursor-pointer"
                >
                  {wbsModalTasks.every((t) => t.selected)
                    ? "Bỏ chọn tất cả"
                    : "Chọn tất cả"}
                </button>
              </div>

              {wbsModalTasks.length === 0 ? (
                <div className="p-4 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                  Không tìm thấy gạch đầu dòng nào trong giải pháp. Bạn có thể thêm thủ công bên dưới.
                </div>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {wbsModalTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-all ${
                        task.selected
                          ? "bg-emerald-500/5 border-emerald-500/30"
                          : "bg-surface border-border opacity-60"
                      }`}
                    >
                      <Checkbox
                        checked={task.selected}
                        onCheckedChange={(checked) => {
                          setWbsModalTasks((prev) =>
                            prev.map((t) =>
                              t.id === task.id
                                ? { ...t, selected: !!checked }
                                : t,
                            ),
                          );
                        }}
                        className="mt-1"
                      />
                      <input
                        type="text"
                        value={task.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setWbsModalTasks((prev) =>
                            prev.map((t) =>
                              t.id === task.id ? { ...t, title: val } : t,
                            ),
                          );
                        }}
                        className="flex-1 text-xs font-semibold bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded px-1.5 py-0.5 text-slate-800 dark:text-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setWbsModalTasks((prev) =>
                            prev.filter((t) => t.id !== task.id),
                          );
                        }}
                        className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                        title="Xóa dòng này"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Thêm nhanh một nhiệm vụ mới */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="+ Thêm đầu việc nhanh..."
                  value={newTaskInput}
                  onChange={(e) => setNewTaskInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newTaskInput.trim()) {
                      e.preventDefault();
                      setWbsModalTasks((prev) => [
                        ...prev,
                        {
                          id: `task-${Date.now()}`,
                          title: newTaskInput.trim(),
                          selected: true,
                        },
                      ]);
                      setNewTaskInput("");
                    }
                  }}
                  className="flex-1 text-xs px-3 py-2 rounded-lg border border-border bg-surface focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newTaskInput.trim()) {
                      setWbsModalTasks((prev) => [
                        ...prev,
                        {
                          id: `task-${Date.now()}`,
                          title: newTaskInput.trim(),
                          selected: true,
                        },
                      ]);
                      setNewTaskInput("");
                    }
                  }}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-all cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setWbsModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={
                createWbsMutation.isPending ||
                wbsModalTasks.filter((t) => t.selected && t.title.trim())
                  .length === 0
              }
              onClick={() => createWbsMutation.mutate()}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow disabled:opacity-50 cursor-pointer"
            >
              {createWbsMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang tạo WBS...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Xác nhận tạo{" "}
                  {
                    wbsModalTasks.filter((t) => t.selected && t.title.trim())
                      .length
                  }{" "}
                  WBS vào Quý {wbsModalQuarter}
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
