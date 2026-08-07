import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Copy,
  ExternalLink,
  Save,
  ChevronLeft,
  BarChart3,
  Settings,
  ClipboardList,
  Check,
  Eye,
  Download,
  FileText,
  FileSpreadsheet,
  Sparkles,
  Brain,
  Loader2,
  Paintbrush,
  Palette,
  Upload,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  SurveyService,
  Survey,
  SurveyQuestion,
  SurveyResponse,
} from "@/services/surveyService";
import { PageHeader } from "@/components/ui/responsive-layout";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Helper to identify if a metric/question is negative (where lower score is better)
const checkIsNegativeMetric = (text: string): boolean => {
  const t = text.toLowerCase();
  // "ít lỗi" or "ổn định" means higher score is better (positive metric)
  if (t.includes("ít lỗi") || t.includes("ổn định")) {
    return false;
  }
  return t.includes("lỗi") || t.includes("sự cố") || t.includes("ảnh hưởng");
};

// Helper to identify duplicate or redundant column fields
const isDuplicateQuestion = (title: string): boolean => {
  const t = title.toLowerCase().trim();
  return (
    t === "họ tên" ||
    t === "họ và tên" ||
    t === "bộ phận" ||
    t === "phòng ban" ||
    t === "bộ phận/nhóm kinh doanh" ||
    t === "bộ phận / nhóm kinh doanh" ||
    t.includes("nhân viên đánh giá") ||
    t.includes("họ và tên nhân viên") ||
    t.includes("họ tên nhân viên")
  );
};

// Helper to extract actual respondent department dynamically from raw answers
const HISTORICAL_QUESTION_ID_MAP: Record<string, string> = {
  "4a9addb6-aa4a-4f8a-9865-3976f4d6e32f": "Họ và tên nhân viên đánh giá",
  "25d3ab83-f25d-47f5-a430-03d1be012fff": "Bộ phận / nhóm kinh doanh",
  "fd2ddbfe-7fbc-4567-9c4e-5ee086da6ff6": "Anh/chị đã sử dụng AI Agent này bao lâu?",
  "50f7cd4d-664d-4bdd-8aeb-ed6d18cd3e4d": "Anh/chị đã sử dụng AI Agent này bao lâu?",
  "8701dfe3-7630-4ae3-baa6-0295f6ef29b5": "Tần suất sử dụng để tạo đơn hàng",
  "28af64d3-eabe-4feb-90dd-adfd290f93d8": "AI Agent giúp ích cụ thể ở điểm nào? (chọn tất cả đáp ứng đúng)",
  "e6972d39-6403-4cd9-a4ae-beea6b4262ca": "Ước tính bao nhiêu % khối lượng công việc tạo đơn hàng hiện nay do AI Agent đảm nhiệm",
  "68b898b5-e3bd-48b7-97f7-e6ea510f5ad1": "Nếu ngày mai AI Agent này bị gỡ bỏ hoàn toàn, anh/chị sẽ...",
  "750d3e8e-67b1-4064-8e44-4b15d4453b53": "Lý do cho lựa chọn trên",
  "42d4e307-6146-410c-9797-1e9e97d830a7": "Nếu phải quay lại làm thủ công 100%, thời gian xử lý đơn hàng của anh/chị sẽ",
  "4fc4a756-860d-4eae-81b5-17710b2d0fea": "Loại lỗi anh/chị từng gặp (chọn tất cả đáp ứng đúng)",
  "1854c8d6-8ff0-4429-a78e-e5cbd91733f6": "Tần suất gặp lỗi (bất kỳ loại nào ở trên)",
  "1d41591b-7f81-435a-8a66-7286bfd921bf": "Khi lỗi xảy ra, mức độ ảnh hưởng đến đơn hàng / khách hàng thực tế",
  "6737a714-91b7-4b99-b824-00c16aa821c4": "Anh/chị có muốn tiếp tục sử dụng AI Agent này không?",
  "b55f8fa8-a373-4014-92d7-07a1d4e0265e": "Độ chính xác khi AI xử lý đơn hàng từ ảnh/file",
  "6efbb26d-17ee-44e9-8019-b9b5edd9852c": "Tốc độ xử lý đơn hàng",
  "bf6c85f2-cea4-4b76-9ad2-f8bf40d50c29": "Độ ổn định / ít lỗi khi sử dụng",
  "9d6e8bf9-1dbc-45b0-93f9-28bbdbf188e6": "Mức độ dễ sử dụng",
  "60accc11-1dd7-45f5-a5c7-f730e6df0ca8": "Mức độ hữu ích tổng thể trong công việc hằng ngày",
  "dd9f0815-d53c-4457-b3c1-394338348e1c": "Vấn đề anh/chị gặp phải thường xuyên nhất",
  "fb9649a4-feba-4271-911a-b28e2b04bff5": "Đề xuất cải tiến"
};

const getResponseAnswer = (r: any, qId: string, qTitle: string): any => {
  if (!r || !r.answers) return undefined;
  if (r.answers[qId] !== undefined && r.answers[qId] !== null) {
    return r.answers[qId];
  }
  const oldId = Object.keys(r.answers).find((key) => {
    const mappedTitle = HISTORICAL_QUESTION_ID_MAP[key];
    return mappedTitle && mappedTitle.toLowerCase() === qTitle.toLowerCase();
  });
  if (oldId && r.answers[oldId] !== undefined && r.answers[oldId] !== null) {
    return r.answers[oldId];
  }
  return undefined;
};

const getRespondentDept = (r: any, questions?: any[]): string => {
  if (questions) {
    const deptQuestion = questions.find((q) => {
      const t = q.title.toLowerCase();
      return (
        (t.includes("phòng ban") || t.includes("bộ phận") || t.includes("nhóm")) &&
        !t.includes("công việc")
      );
    });
    if (deptQuestion) {
      const val = getResponseAnswer(r, deptQuestion.id || "", deptQuestion.title);
      if (val) return String(val);
    }
  }
  return r.respondent_info?.department || "";
};

// Helper to extract actual respondent name dynamically from raw answers
const getRespondentName = (r: any, questions?: any[]): string => {
  if (questions) {
    const nameQuestion = questions.find((q) => {
      const t = q.title.toLowerCase();
      return t.includes("họ và tên") || t.includes("họ tên") || t === "tên";
    });
    if (nameQuestion) {
      const val = getResponseAnswer(r, nameQuestion.id || "", nameQuestion.title);
      if (val) return String(val);
    }
  }
  return r.respondent_info?.name || r.respondent_info?.employee_name || "Nặc danh";
};

const SurveyBuilder: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<string>("design");
  const [filterType, setFilterType] = useState<string>("all");
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"summary" | "pivot">("summary");
  const [selectedResponse, setSelectedResponse] =
    useState<SurveyResponse | null>(null);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>(null);

  const getSurveyTypeLabel = (type?: string) => {
    const labels: Record<string, string> = {
      ai_agent: "Đánh giá AI Agent",
      employee_opinion: "Khảo sát nhân viên",
      process_eval: "Đánh giá quy trình",
      service_quality: "Chất lượng dịch vụ",
      kpi_eval: "Hiệu suất (KPIs)",
      other: "Khảo sát chung",
    };
    return labels[type || ""] || "Khảo sát chung";
  };

  // Local state for survey under edit
  const [surveyTitle, setSurveyTitle] = useState<string>("");
  const [surveyDesc, setSurveyDesc] = useState<string>("");
  const [surveySettings, setSurveySettings] = useState<Survey["settings"]>({
    duplicate_check: "none",
    paging: "all",
    questions_per_page: 2,
    survey_type: "other",
  });
  const [isPublished, setIsPublished] = useState<boolean>(true);
  const [questions, setQuestions] = useState<Omit<SurveyQuestion, "id">[]>([]);
  const [customSectionActive, setCustomSectionActive] = useState<
    Record<number, boolean>
  >({});

  // Get active BOD theme color
  const getBODPrimaryColor = (): string => {
    try {
      const stored = localStorage.getItem("bod-report-theme-config");
      if (stored) {
        const config = JSON.parse(stored);
        const colors: Record<string, string> = {
          "Đỏ Kiên Thành Tín": "#9F0000",
          "Xám tối giản": "#334155",
          "Xanh lam": "#0f1b3d",
          "Xanh lục bảo": "#064e3b",
          "Xanh chàm": "#312e81",
        };
        if (config.primaryColor && colors[config.primaryColor]) {
          return colors[config.primaryColor];
        }
      }
    } catch (e) {
      console.error("Error reading BOD theme config:", e);
    }
    return "#0f1b3d"; // Default
  };

  const activeBODColor = getBODPrimaryColor();

  // AI Insights States
  const [aiReport, setAiReport] = useState<{
    content: string;
    generated_at: string;
  } | null>(null);
  const [isGeneratingAiReport, setIsGeneratingAiReport] =
    useState<boolean>(false);
  const [aiStep, setAiStep] = useState<string>("");
  const [customApiKey, setCustomApiKey] = useState<string>("");
  const [systemGeminiKey, setSystemGeminiKey] = useState<string>("");
  const [systemGeminiModel, setSystemGeminiModel] =
    useState<string>("gemini-2.5-flash");

  // Fetch active companies (for branding settings)
  const { data: companies } = useQuery({
    queryKey: ["companies_branding"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("company_info")
        .select("*")
        .eq("is_active", true);
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch all surveys (for list view)
  const { data: surveys, isLoading: loadingList } = useQuery<Survey[]>({
    queryKey: ["surveys"],
    queryFn: SurveyService.fetchSurveys,
    enabled: !id,
  });

  // Fetch single survey (for builder view)
  const { data: currentSurvey, isLoading: loadingSurvey } = useQuery<Survey>({
    queryKey: ["survey", id],
    queryFn: () => SurveyService.fetchSurveyById(id!),
    enabled: !!id,
  });

  // Fetch survey questions
  const { data: dbQuestions, isLoading: loadingQuestions } = useQuery<
    SurveyQuestion[]
  >({
    queryKey: ["survey_questions", id],
    queryFn: () => SurveyService.fetchQuestions(id!),
    enabled: !!id,
  });

  // Fetch survey responses
  const { data: responses, isLoading: loadingResponses } = useQuery<
    SurveyResponse[]
  >({
    queryKey: ["survey_responses", id],
    queryFn: () => SurveyService.fetchResponses(id!),
    enabled: !!id && (activeTab === "responses" || activeTab === "respondents"),
  });

  // Sync DB survey to local state
  useEffect(() => {
    if (currentSurvey) {
      setSurveyTitle(currentSurvey.title);
      setSurveyDesc(currentSurvey.description || "");
      setSurveySettings(currentSurvey.settings);
      setIsPublished(currentSurvey.is_published);
      if (currentSurvey.settings?.ai_report) {
        setAiReport(currentSurvey.settings.ai_report);
      } else {
        setAiReport(null);
      }
    }
  }, [currentSurvey]);

  // Sync DB questions to local state
  useEffect(() => {
    if (dbQuestions) {
      setQuestions(dbQuestions);
    }
  }, [dbQuestions]);

  // Load system AI configuration from app_config on mount
  useEffect(() => {
    const fetchSystemConfig = async () => {
      try {
        const { data, error } = await supabase
          .from("app_config")
          .select("key, value, encrypted_value, is_encrypted")
          .in("key", ["ai.gemini.api_key", "ai.gemini.model"]);

        if (!error && data) {
          const configMap = new Map(
            data.map((row) => {
              const val =
                row.is_encrypted && row.encrypted_value
                  ? row.encrypted_value
                  : row.value;
              return [row.key, val];
            }),
          );
          setSystemGeminiKey(String(configMap.get("ai.gemini.api_key") || ""));
          setSystemGeminiModel(
            String(configMap.get("ai.gemini.model") || "gemini-2.5-flash"),
          );
        }
      } catch (err) {
        console.error("Error loading system AI config:", err);
      }
    };
    fetchSystemConfig();
  }, []);

  // Mutations
  const createMutation = useMutation({
    mutationFn: SurveyService.createSurvey,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["surveys"] });
      toast.success("Đã tạo khảo sát mới thành công!");
      navigate(`/surveys/${data.id}`);
    },
    onError: (error) => toast.error("Lỗi tạo khảo sát: " + error.message),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!id) return;

      // Sync active BOD theme config to survey settings on save
      let updatedSettings = { ...surveySettings };
      try {
        const storedTheme = localStorage.getItem("bod-report-theme-config");
        if (storedTheme) {
          const config = JSON.parse(storedTheme);
          updatedSettings = {
            ...updatedSettings,
            font_family: config.fontFamily || undefined,
            base_font_size: config.baseFontSize || undefined,
            border_radius: config.borderRadius || undefined,
          };
        }
      } catch (err) {
        console.error("Error reading BOD theme config during save:", err);
      }

      await SurveyService.updateSurvey(id, {
        title: surveyTitle,
        description: surveyDesc,
        settings: updatedSettings,
        is_published: isPublished,
      });
      await SurveyService.saveQuestions(id, questions);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["survey", id] });
      qc.invalidateQueries({ queryKey: ["survey_questions", id] });
      toast.success("Đã lưu thiết lập khảo sát thành công!");
    },
    onError: (error) => toast.error("Lỗi khi lưu: " + error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: SurveyService.deleteSurvey,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["surveys"] });
      toast.success("Đã xóa khảo sát thành công!");
      navigate("/surveys");
    },
    onError: (error) => toast.error("Lỗi xóa khảo sát: " + error.message),
  });

  const deleteResponseMutation = useMutation({
    mutationFn: SurveyService.deleteResponse,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["survey_responses", id] });
      qc.invalidateQueries({ queryKey: ["surveys"] });
      toast.success("Đã xóa phản hồi thành công!");
    },
    onError: (error) => toast.error("Lỗi xóa phản hồi: " + error.message),
  });

  const resetMutation = useMutation({
    mutationFn: SurveyService.resetResponses,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["survey_responses", id] });
      qc.invalidateQueries({ queryKey: ["surveys"] });
      toast.success("Đã xóa sạch toàn bộ phản hồi khảo sát!");
    },
    onError: (error) => toast.error("Lỗi xóa phản hồi: " + error.message),
  });

  const handleGenerateAiReport = async () => {
    const keyToUse = customApiKey.trim() || systemGeminiKey.trim();
    if (!keyToUse) {
      toast.error("Vui lòng thiết lập API Key của Gemini để chạy phân tích!");
      return;
    }

    if (!dbQuestions || dbQuestions.length === 0) {
      toast.error("Không tìm thấy câu hỏi khảo sát để phân tích.");
      return;
    }

    if (!responses || responses.length === 0) {
      toast.error("Không tìm thấy phản hồi nào để phân tích.");
      return;
    }

    setIsGeneratingAiReport(true);
    setAiStep("Tổng hợp dữ liệu khảo sát...");

    try {
      // 1. Format questions structure
      const formattedQs = dbQuestions
        .map((q, idx) => {
          return `Q${idx + 1}: ${q.title} | Loại câu hỏi: ${q.type} | Phân nhóm: ${q.section_title || "Chung"}`;
        })
        .join("\n");

      // 2. Format responses data
      const formattedResps = responses
        .map((r, idx) => {
          const answersStr = dbQuestions
            .map((q) => {
              const ans = getResponseAnswer(r, q.id || "", q.title);
              const displayVal = Array.isArray(ans)
                ? ans.join(", ")
                : String(ans || "Chưa trả lời");
              return `  - ${q.title}: ${displayVal}`;
            })
            .join("\n");

          return `Respondent #${idx + 1} (${r.respondent_info?.name || "Nặc danh"} - Bộ phận: ${r.respondent_info?.department || "Không xác định"}):
${answersStr}
  - Thời gian gửi: ${new Date(r.submitted_at).toLocaleString("vi-VN")}
`;
        })
        .join("\n---\n");

      setAiStep("Đang kết nối API và truyền dữ liệu phân tích...");

      const promptText = `Bạn là một chuyên gia phân tích dữ liệu và tư vấn quyết định cấp cao (Senior Data Analyst & Decision Scientist).
Nhiệm vụ của bạn là phân tích báo cáo khảo sát một cách hoàn toàn khách quan, không cảm tính, dựa hoàn toàn vào dữ liệu thực tế được cung cấp dưới đây.

THÔNG TIN KHẢO SÁT:
Tiêu đề: ${surveyTitle}
Mô tả: ${surveyDesc}
Ngưỡng điểm đạt: ${(surveySettings?.passing_threshold ?? 3.5).toFixed(1)}/5.0

CẤU TRÚC CÂU HỎI KHẢO SÁT:
${formattedQs}

TẬP HỢP TOÀN BỘ CÂU TRẢ LỜI CỦA NGƯỜI THAM GIA:
${formattedResps}

YÊU CẦU:
Báo cáo phân tích phải được viết bằng tiếng Việt, cấu trúc rõ ràng, mạch lạc bằng định dạng Markdown tiêu chuẩn (sử dụng dấu thăng # cho tiêu đề, ** cho in đậm, dấu gạch đầu dòng cho danh sách, v.v.). Báo cáo phải bao gồm đầy đủ 5 phần sau:

1. 📊 **TỔNG QUAN CHỈ SỐ (EXECUTIVE SUMMARY)**:
   - Tóm tắt tổng thể về quy mô cuộc khảo sát (tổng số người tham gia, cơ cấu phòng ban).
   - Đánh giá tổng quan về chỉ số hài lòng trung bình (Overall Average Score) và chỉ số NPS (nếu có câu hỏi NPS).

2. 📈 **PHÂN TÍCH ĐỊNH LƯỢNG THEO TIÊU CHÍ (QUANTITATIVE ANALYSIS)**:
   - Chỉ ra các tiêu chí (Section) đạt điểm cao nhất (Điểm mạnh cốt lõi).
   - Chỉ ra các tiêu chí có điểm trung bình thấp dưới ngưỡng đạt (Điểm yếu/Rủi ro cần khắc phục ngay).

3. 💬 **PHÂN TÍCH ĐỊNH TÍNH & Ý KIẾN TỰ DO (QUALITATIVE HIGHLIGHTS)**:
   - Tổng hợp, phân loại các ý kiến đóng góp tự do của nhân viên thành các nhóm chủ đề chính.
   - Trích dẫn các phản hồi tiêu biểu hoặc các cảnh báo rủi ro quan trọng từ nhân viên.

4. 💡 **CÁC INSIGHT CHÌA KHÓA (CORE INSIGHTS)**:
   - Đưa ra tối thiểu 3 phát hiện sâu sắc đằng sau các số liệu (các mối tương quan, nguyên nhân tiềm ẩn hoặc mẫu hành vi đằng sau kết quả thấp).

5. 🎯 **ĐỀ XUẤT RA QUYẾT ĐỊNH & HÀNH ĐỘNG (DECISION-MAKING PROPOSAL)**:
   - Đưa ra các hành động cụ thể, khách quan, không cảm tính, kèm mức độ ưu tiên (Cao/Trung bình/Thấp).
   - Mỗi đề xuất cần chỉ rõ dựa trên dữ liệu hoặc ý kiến nào từ khảo sát.

Hãy viết báo cáo phân tích chuyên sâu, sắc sảo, không dùng từ ngữ chung chung, chỉ tập trung giải quyết vấn đề của cuộc khảo sát này.`;

      setAiStep(
        "Chuyên gia AI đang phân tích dữ liệu và thiết lập báo cáo... (Có thể mất 10-15 giây)",
      );

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${systemGeminiModel}:generateContent?key=${keyToUse}`;
      const apiResponse = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: promptText }],
            },
          ],
          generationConfig: {
            temperature: 0.15,
          },
        }),
      });

      if (!apiResponse.ok) {
        const errData = await apiResponse.json().catch(() => ({}));
        throw new Error(
          errData.error?.message || `API Error (HTTP ${apiResponse.status})`,
        );
      }

      const resJson = await apiResponse.json();
      const reportContent = resJson.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!reportContent) {
        throw new Error(
          "Không thể trích xuất nội dung báo cáo từ phản hồi AI.",
        );
      }

      setAiStep("Đang lưu trữ báo cáo phân tích vào cơ sở dữ liệu...");

      const newReport = {
        content: reportContent,
        generated_at: new Date().toISOString(),
      };

      const updatedSettings = {
        ...surveySettings,
        ai_report: newReport,
      };

      await SurveyService.updateSettings(id!, updatedSettings);
      setSurveySettings(updatedSettings);
      setAiReport(newReport);

      toast.success("Đã hoàn thành phân tích AI thành công!");
    } catch (err) {
      console.error("AI Analysis error:", err);
      toast.error("Lỗi phân tích AI: " + (err as Error).message);
    } finally {
      setIsGeneratingAiReport(false);
      setAiStep("");
    }
  };

  // Builder handlers
  const handleAddQuestion = () => {
    const newQ: Omit<SurveyQuestion, "id"> = {
      survey_id: id || "",
      title: "Câu hỏi mới",
      hint: "",
      type: "text",
      options: [],
      required: false,
      sort_order: questions.length + 1,
      section_title:
        questions.length > 0
          ? questions[questions.length - 1].section_title
          : "Phần A",
    };
    setQuestions([...questions, newQ]);
  };

  const handleUpdateQuestion = (
    index: number,
    fields: Partial<SurveyQuestion>,
  ) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], ...fields };
    setQuestions(updated);
  };

  const handleDeleteQuestion = (index: number) => {
    const updated = questions
      .filter((_, idx) => idx !== index)
      .map((q, idx) => ({
        ...q,
        sort_order: idx + 1,
      }));
    setQuestions(updated);
  };

  const handleMoveQuestion = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === questions.length - 1) return;

    const targetIdx = direction === "up" ? index - 1 : index + 1;
    const updated = [...questions];

    // Swap
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;

    // Fix sort orders
    const reordered = updated.map((q, idx) => ({
      ...q,
      sort_order: idx + 1,
    }));

    setQuestions(reordered);
  };

  const handleAddOption = (qIndex: number) => {
    const q = questions[qIndex];
    const opts = Array.isArray(q.options) ? [...q.options] : [];
    opts.push(`Tùy chọn ${opts.length + 1}`);
    handleUpdateQuestion(qIndex, { options: opts });
  };

  const handleUpdateOption = (
    qIndex: number,
    optIndex: number,
    value: string,
  ) => {
    const q = questions[qIndex];
    const opts = Array.isArray(q.options) ? [...q.options] : [];
    opts[optIndex] = value;
    handleUpdateQuestion(qIndex, { options: opts });
  };

  const handleDeleteOption = (qIndex: number, optIndex: number) => {
    const q = questions[qIndex];
    const opts = Array.isArray(q.options) ? [...q.options] : [];
    const filtered = opts.filter((_, idx) => idx !== optIndex);
    handleUpdateQuestion(qIndex, { options: filtered });
  };

  const copyPublicLink = () => {
    const publicUrl = `${window.location.origin}/survey/take/${id}`;
    navigator.clipboard.writeText(publicUrl);
    toast.success("Đã copy đường dẫn khảo sát công khai!");
  };

  const handleExportData = async () => {
    if (!sortedResps || sortedResps.length === 0 || !dbQuestions) return;

    toast.info("Đang tạo tệp Excel định dạng...");

    try {
      // Import exceljs dynamically to keep bundle size small
      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Kết quả khảo sát");

      const hasLikert = dbQuestions.some((q) => q.type === "likert");

      // Header row
      const headers = [
        "STT",
        ...dbQuestions.map((q) => q.title),
        "Email",
        "Số điện thoại",
      ];
      if (hasLikert) {
        headers.push("Tổng điểm Likert", "Điểm trung bình Likert");
      }
      headers.push("Thời gian gửi");

      // Add and format the header row
      const headerRow = worksheet.addRow(headers);
      headerRow.height = 32;
      headerRow.eachCell((cell) => {
        cell.font = {
          name: "Arial",
          size: 10,
          bold: true,
          color: { argb: "FFFFFFFF" },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF0F1B3D" }, // Primary theme navy blue
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: "center",
          wrapText: true,
        };
        cell.border = {
          top: { style: "thin", color: { argb: "FF1E293B" } },
          left: { style: "thin", color: { argb: "FF1E293B" } },
          bottom: { style: "medium", color: { argb: "FF1E293B" } },
          right: { style: "thin", color: { argb: "FF1E293B" } },
        };
      });

      // Data rows
      sortedResps.forEach((r, idx) => {
        const rowData: any[] = [
          idx + 1,
        ];

        dbQuestions.forEach((q) => {
          const val = getResponseAnswer(r, q.id || "", q.title);
          if (val === undefined || val === null) {
            rowData.push("");
          } else if (Array.isArray(val)) {
            rowData.push(val.join(", "));
          } else {
            rowData.push(val.toString());
          }
        });

        rowData.push(
          r.email || "",
          r.phone || "",
        );

        if (hasLikert) {
          const likertQs = dbQuestions.filter((q) => q.type === "likert");
          let sum = 0;
          let count = 0;
          likertQs.forEach((q) => {
            const ans = getResponseAnswer(r, q.id || "", q.title);
            const val = parseInt(ans);
            if (!isNaN(val)) {
              sum += val;
              count++;
            }
          });
          const average = count > 0 ? (sum / count).toFixed(2) : "0.00";
          const totalPossible = count * 5;
          rowData.push(`${sum}/${totalPossible}`, parseFloat(average));
        }

        rowData.push(new Date(r.submitted_at).toLocaleString("vi-VN"));

        const dataRow = worksheet.addRow(rowData);
        dataRow.height = 24; // breathable row height

        // Format cells
        dataRow.eachCell((cell, colNumber) => {
          cell.font = { name: "Arial", size: 10 };
          cell.border = {
            top: { style: "thin", color: { argb: "FFE2E8F0" } },
            left: { style: "thin", color: { argb: "FFE2E8F0" } },
            bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
            right: { style: "thin", color: { argb: "FFE2E8F0" } },
          };

          const isSttCol = colNumber === 1;
          const isTimeCol = colNumber === headers.length;
          const isEmailOrPhoneCol = colNumber === 2 + dbQuestions.length || colNumber === 3 + dbQuestions.length;
          const isLikertSumCol = hasLikert && colNumber === 4 + dbQuestions.length;
          const isLikertAvgCol = hasLikert && colNumber === 5 + dbQuestions.length;

          // Alignments based on columns
          if (isSttCol || isTimeCol || isEmailOrPhoneCol || isLikertSumCol) {
            cell.alignment = { vertical: "middle", horizontal: "center" };
          } else if (isLikertAvgCol) {
            cell.alignment = { vertical: "middle", horizontal: "right" };
            cell.numFmt = "0.00";
          } else {
            cell.alignment = {
              vertical: "middle",
              horizontal: "left",
              wrapText: true,
            };
          }

          // Apply Excel style conditional formatting for Likert and NPS scores
          if (colNumber >= 2 && colNumber < 2 + dbQuestions.length) {
            const q = dbQuestions[colNumber - 2];
            if (q.type === "likert" || q.type === "nps") {
              const num = parseInt(cell.value ? cell.value.toString() : "");
              if (!isNaN(num)) {
                let cellBgColor = "";
                let cellFontColor = "";

                if (q.type === "likert") {
                  const isNegative =
                    checkIsNegativeMetric(q.title) ||
                    checkIsNegativeMetric(q.section_title || "");
                  if (isNegative) {
                    if (num <= 2) {
                      cellBgColor = "FFE6F4EA"; // Light Green
                      cellFontColor = "FF137333"; // Dark Green
                    } else if (num >= 4) {
                      cellBgColor = "FFFCE8E6"; // Light Red
                      cellFontColor = "FFC5221F"; // Dark Red
                    } else {
                      cellBgColor = "FFFEF7E0"; // Light Yellow
                      cellFontColor = "FFB06000"; // Dark Yellow
                    }
                  } else {
                    if (num >= 4) {
                      cellBgColor = "FFE6F4EA"; // Light Green
                      cellFontColor = "FF137333"; // Dark Green
                    } else if (num <= 2) {
                      cellBgColor = "FFFCE8E6"; // Light Red
                      cellFontColor = "FFC5221F"; // Dark Red
                    } else {
                      cellBgColor = "FFFEF7E0"; // Light Yellow
                      cellFontColor = "FFB06000"; // Dark Yellow
                    }
                  }
                } else {
                  // NPS
                  if (num >= 9) {
                    cellBgColor = "FFE6F4EA";
                    cellFontColor = "FF137333";
                  } else if (num <= 6) {
                    cellBgColor = "FFFCE8E6";
                    cellFontColor = "FFC5221F";
                  } else {
                    cellBgColor = "FFFEF7E0";
                    cellFontColor = "FFB06000";
                  }
                }

                if (cellBgColor && cellFontColor) {
                  cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: cellBgColor },
                  };
                  cell.font = {
                    name: "Arial",
                    size: 10,
                    bold: true,
                    color: { argb: cellFontColor },
                  };
                }
              }
            }
          }
        });
      });

      // Autofit Column Widths
      worksheet.columns.forEach((column) => {
        let maxLen = 0;
        column.eachCell({ includeEmpty: true }, (cell) => {
          const valStr = cell.value ? cell.value.toString() : "";
          if (valStr.length > maxLen) {
            maxLen = valStr.length;
          }
        });
        column.width = Math.min(Math.max(maxLen + 4, 12), 40);
      });

      // Write buffer and download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Ket_qua_khao_sat_${id}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("Xuất tệp Excel thành công!");
    } catch (error) {
      console.error("Export Excel failed:", error);
      toast.error("Lỗi xuất Excel. Vui lòng thử lại!");
    }
  };

  // Export executive summary report as PDF
  const handleExportPDF = async () => {
    const element = document.getElementById("survey-pdf-report-root");
    if (!element) return;

    // Show the printable element temporarily
    element.style.display = "block";
    toast.info("Đang tạo tệp báo cáo PDF tổng hợp...");

    try {
      // Import libraries dynamically
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");

      // Temporarily remove overflow scroll tags to prevent clipping as per pdf-html-export rules
      const originalStyles: {
        el: any;
        className: string;
        styleOverflow: string;
        styleOverflowX: string;
      }[] = [];
      const overflowElms = element.querySelectorAll(
        ".overflow-x-auto, .overflow-y-auto, [class*='overflow-']",
      );

      overflowElms.forEach((el: any) => {
        originalStyles.push({
          el,
          className: el.className,
          styleOverflow: el.style.overflow,
          styleOverflowX: el.style.overflowX,
        });
        el.classList.remove(
          "overflow-x-auto",
          "overflow-y-auto",
          "overflow-auto",
          "overflow-hidden",
        );
        el.style.overflow = "visible";
        el.style.overflowX = "visible";
      });

      // Render canvas
      const canvas = await html2canvas(element, {
        scale: 2, // High resolution
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
      });

      // Restore original styles
      originalStyles.forEach((item) => {
        if (item.el) {
          item.el.className = item.className;
          item.el.style.overflow = item.styleOverflow;
          item.el.style.overflowX = item.styleOverflowX;
        }
      });

      // Calculate A4 size
      const imgData = canvas.toDataURL("image/png");
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // Positional args for jsPDF compatibility
      const pdf = new jsPDF("p", "mm", "a4");

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`Bao_cao_tong_hop_khao_sat_${id}.pdf`);
      toast.success("Đã xuất báo cáo PDF thành công!");
    } catch (err) {
      console.error("PDF Export Error:", err);
      toast.error("Lỗi khi xuất PDF: " + (err as Error).message);
    } finally {
      // Hide back the printable element
      element.style.display = "none";
    }
  };

  // Compile analytics for responses
  const getQuestionAnalytics = (q: SurveyQuestion) => {
    if (!filteredResps || filteredResps.length === 0) return null;

    if (q.type === "radio" || q.type === "checkbox" || q.type === "select") {
      const counts: Record<string, number> = {};
      const optionsArray = Array.isArray(q.options) ? q.options : [];
      optionsArray.forEach((opt) => {
        counts[opt] = 0;
      });

      filteredResps.forEach((r) => {
        const ans = getResponseAnswer(r, q.id || "", q.title);
        if (ans) {
          const arr = Array.isArray(ans) ? ans : [ans];
          arr.forEach((val) => {
            counts[val] = (counts[val] || 0) + 1;
          });
        }
      });

      return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }

    if (q.type === "likert") {
      const scores = filteredResps
        .map((r) => parseInt(getResponseAnswer(r, q.id || "", q.title)))
        .filter((v) => !isNaN(v));
      const avg =
        scores.length > 0
          ? scores.reduce((a, b) => a + b, 0) / scores.length
          : 0;

      const distribution: Record<number, number> = {
        1: 0,
        2: 0,
        3: 0,
        4: 0,
        5: 0,
      };
      scores.forEach((s) => {
        if (s >= 1 && s <= 5) distribution[s]++;
      });

      return { average: avg, totalCount: scores.length, distribution };
    }

    if (q.type === "nps") {
      const scores = filteredResps
        .map((r) => parseInt(getResponseAnswer(r, q.id || "", q.title)))
        .filter((v) => !isNaN(v));

      const distribution: Record<number, number> = {};
      for (let i = 0; i <= 10; i++) distribution[i] = 0;
      scores.forEach((s) => {
        if (s >= 0 && s <= 10) distribution[s]++;
      });

      if (scores.length === 0)
        return {
          score: 0,
          promoters: 0,
          passives: 0,
          detractors: 0,
          total: 0,
          distribution,
        };
      const promoters = scores.filter((v) => v >= 9).length;
      const detractors = scores.filter((v) => v <= 6).length;
      const score = Math.round(
        ((promoters - detractors) / scores.length) * 100,
      );
      return {
        score,
        promoters: Math.round((promoters / scores.length) * 100),
        detractors: Math.round((detractors / scores.length) * 100),
        passives: Math.round(
          ((scores.length - promoters - detractors) / scores.length) * 100,
        ),
        total: scores.length,
        distribution,
      };
    }

    if (q.type === "text" || q.type === "paragraph") {
      return filteredResps
        .map((r) => ({
          name:
            r.respondent_info.name ||
            r.respondent_info.employee_name ||
            "Nặc danh",
          dept: r.respondent_info.department || "",
          text: getResponseAnswer(r, q.id || "", q.title),
        }))
        .filter((r) => r.text);
    }

    return null;
  };

  // Get performance metrics by section/criteria using filtered responses
  const getCriteriaPerformance = () => {
    if (!filteredResps || filteredResps.length === 0 || !dbQuestions) return [];

    // Group Likert questions by section
    const sectionMap: Record<
      string,
      { sum: number; count: number; qIds: string[] }
    > = {};

    dbQuestions.forEach((q) => {
      if (q.type === "likert") {
        const sec = q.section_title || "Chưa phân nhóm";
        if (!sectionMap[sec]) {
          sectionMap[sec] = { sum: 0, count: 0, qIds: [] };
        }
        sectionMap[sec].qIds.push(q.id || "");
      }
    });

    // Sum answers
    filteredResps.forEach((r) => {
      Object.entries(sectionMap).forEach(([sec, data]) => {
        data.qIds.forEach((qId) => {
          const q = dbQuestions.find(item => item.id === qId);
          const ans = q ? getResponseAnswer(r, qId, q.title) : r.answers[qId];
          const val = parseInt(ans);
          if (!isNaN(val)) {
            data.sum += val;
            data.count++;
          }
        });
      });
    });

    const globalThreshold = surveySettings?.passing_threshold ?? 3.5;

    return Object.entries(sectionMap)
      .map(([name, data]) => {
        const avg = data.count > 0 ? data.sum / data.count : 0;
        const customThreshold = surveySettings?.section_thresholds?.[name];
        const threshold =
          customThreshold !== undefined && customThreshold !== null
            ? customThreshold
            : globalThreshold;
        const isNegative = checkIsNegativeMetric(name);
        const isPassed = isNegative ? avg <= threshold : avg >= threshold;
        const status = isPassed ? "ĐẠT" : "KHÔNG ĐẠT";
        return {
          name,
          average: avg,
          status,
          totalScores: data.count,
        };
      })
      .filter((item) => item.totalScores > 0);
  };

  // Calculate unique existing section titles
  const existingSections = Array.from(
    new Set(
      questions
        .map((q) => q.section_title)
        .filter((title): title is string => !!title),
    ),
  );

  // Calculate unique existing departments and filtered responses list
  const uniqueDepts = Array.from(
    new Set(
      responses
        ?.map((r) => getRespondentDept(r, dbQuestions))
        .filter((d): d is string => !!d),
    ),
  ).sort();

  const filteredResps = responses
    ? responses.filter(
        (r) =>
          selectedDept === "all" ||
          getRespondentDept(r, dbQuestions) === selectedDept,
      )
    : [];

  // Compute sorted responses based on sortColumn and sortDirection
  const sortedResps = [...filteredResps];
  if (sortColumn && sortDirection) {
    sortedResps.sort((a, b) => {
      let valA: any = "";
      let valB: any = "";

      if (sortColumn === "email") {
        valA = a.email || "";
        valB = b.email || "";
      } else if (sortColumn === "phone") {
        valA = a.phone || "";
        valB = b.phone || "";
      } else if (sortColumn === "submitted_at") {
        valA = new Date(a.submitted_at).getTime();
        valB = new Date(b.submitted_at).getTime();
      } else if (sortColumn === "likert_score") {
        // Average Likert score
        const getAvgLikert = (r: any) => {
          const likertQs = dbQuestions?.filter((q) => q.type === "likert") || [];
          let sum = 0, count = 0;
          likertQs.forEach((q) => {
            const val = parseInt(getResponseAnswer(r, q.id || "", q.title));
            if (!isNaN(val)) { sum += val; count++; }
          });
          return count > 0 ? sum / count : 0;
        };
        valA = getAvgLikert(a);
        valB = getAvgLikert(b);
      } else if (sortColumn === "name") {
        valA = getRespondentName(a, dbQuestions);
        valB = getRespondentName(b, dbQuestions);
      } else if (sortColumn === "department") {
        valA = getRespondentDept(a, dbQuestions);
        valB = getRespondentDept(b, dbQuestions);
      } else {
        // It's a question ID
        const q = dbQuestions?.find((item) => item.id === sortColumn);
        const valA_raw = q ? getResponseAnswer(a, q.id, q.title) : a.answers[sortColumn];
        const valB_raw = q ? getResponseAnswer(b, q.id, q.title) : b.answers[sortColumn];
        if (Array.isArray(valA_raw)) valA = valA_raw.join(", ");
        else valA = valA_raw !== undefined && valA_raw !== null ? String(valA_raw) : "";
        
        if (Array.isArray(valB_raw)) valB = valB_raw.join(", ");
        else valB = valB_raw !== undefined && valB_raw !== null ? String(valB_raw) : "";
      }

      // Perform comparison with Vietnamese localeCompare support
      if (typeof valA === "string" && typeof valB === "string") {
        return sortDirection === "asc"
          ? valA.localeCompare(valB, "vi")
          : valB.localeCompare(valA, "vi");
      } else {
        if (valA < valB) return sortDirection === "asc" ? -1 : 1;
        if (valA > valB) return sortDirection === "asc" ? 1 : -1;
        return 0;
      }
    });
  }

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else {
        setSortColumn(null);
        setSortDirection(null);
      }
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  const renderSortIndicator = (column: string) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="w-3 ml-1 inline text-slate-300 transition-colors group-hover:text-slate-400" />;
    }
    if (sortDirection === "asc") {
      return <ArrowUp className="w-3 ml-1 inline text-blue-600 font-bold" />;
    }
    return <ArrowDown className="w-3 ml-1 inline text-blue-600 font-bold" />;
  };

  // --- RENDERS ---

  // 1. Survey List View
  if (!id) {
    const filteredSurveys = (surveys ?? []).filter(
      (s) =>
        filterType === "all" ||
        (s.settings?.survey_type || "other") === filterType,
    );

    return (
      <div className="bod-report-theme-root min-h-screen bg-slate-50/50 p-6 flex-1">
        <PageHeader
          title="Quản lý Khảo sát"
          description="Thiết kế các cuộc khảo sát ý kiến nhân viên giống Google Forms và phân tích kết quả"
          badge="SURVEYS"
          actions={
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md"
              onClick={() =>
                createMutation.mutate({
                  title: "Khảo sát ý kiến nhân viên mới",
                  description: "Nhập mô tả ngắn cho cuộc khảo sát này...",
                  settings: {
                    duplicate_check: "email",
                    paging: "pagination",
                    questions_per_page: 2,
                    survey_type: "other",
                  },
                  is_published: false,
                })
              }
            >
              <Plus className="w-4 h-4 mr-2" />
              Tạo khảo sát
            </Button>
          }
        />

        {/* Filtering Row */}
        <div className="flex justify-between items-center gap-4 bg-white p-4 border border-slate-200 rounded-lg mt-6 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-500">
              Lọc theo loại:
            </span>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[200px] h-9 bg-slate-50 border-slate-200">
                <SelectValue placeholder="Tất cả các loại" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả các loại</SelectItem>
                <SelectItem value="ai_agent">Đánh giá AI Agent</SelectItem>
                <SelectItem value="employee_opinion">
                  Khảo sát nhân viên
                </SelectItem>
                <SelectItem value="process_eval">Đánh giá quy trình</SelectItem>
                <SelectItem value="service_quality">
                  Chất lượng dịch vụ
                </SelectItem>
                <SelectItem value="kpi_eval">Hiệu suất (KPIs)</SelectItem>
                <SelectItem value="other">Khảo sát chung</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Hiển thị: <strong>{filteredSurveys.length}</strong> /{" "}
            {(surveys ?? []).length} khảo sát
          </span>
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center h-64 mt-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--global-theme-primary,#0f1b3d)] mr-2"></div>
            <span>Đang tải danh sách...</span>
          </div>
        ) : filteredSurveys.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
            {filteredSurveys.map((survey) => (
              <Card
                key={survey.id}
                className="border border-slate-200 hover:shadow-md transition-shadow"
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-1.5">
                      <span
                        className={`text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded ${
                          survey.is_published
                            ? "bg-green-100 text-green-800"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {survey.is_published ? "Hoạt động" : "Bản nháp"}
                      </span>
                      <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded">
                        {getSurveyTypeLabel(survey.settings?.survey_type)}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 font-mono">
                      {new Date(survey.created_at).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <CardTitle className="text-lg font-bold text-[var(--global-theme-primary,#0f1b3d)] mt-2 line-clamp-1">
                    {survey.title}
                  </CardTitle>
                  <CardDescription className="line-clamp-2 min-h-[40px]">
                    {survey.description || "Chưa có mô tả."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 border-t border-slate-100 mt-4 flex items-center justify-between py-3">
                  <span className="text-xs font-medium text-slate-600">
                    Phản hồi:{" "}
                    <strong className="text-[var(--global-theme-primary,#0f1b3d)] text-sm font-mono">
                      {survey.response_count}
                    </strong>
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-800 hover:border-slate-300"
                      onClick={() => navigate(`/surveys/${survey.id}`)}
                    >
                      Thiết kế
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => {
                        if (
                          confirm(
                            "Bạn có chắc chắn muốn xóa cuộc khảo sát này cùng toàn bộ câu hỏi và phản hồi liên quan?",
                          )
                        ) {
                          deleteMutation.mutate(survey.id);
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white border rounded-xl mt-6">
            <ClipboardList className="mx-auto h-12 w-12 text-slate-400 mb-3" />
            <h3 className="text-lg font-bold text-[var(--global-theme-primary,#0f1b3d)]">
              Chưa có khảo sát nào
            </h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
              Bắt đầu tạo cuộc khảo sát đầu tiên của bạn để thu thập ý kiến từ
              nhân viên kinh doanh.
            </p>
          </div>
        )}
      </div>
    );
  }

  // 2. Survey Builder/Editor View
  return (
    <div className="bod-report-theme-root min-h-screen bg-slate-50/50 p-6 flex-1 flex flex-col">
      <PageHeader
        title="Trình thiết kế Khảo sát"
        description={surveyTitle}
        badge="BUILDER"
        breadcrumbs={[
          { label: "Khảo sát", href: "/surveys" },
          { label: "Trình thiết kế", href: `/surveys/${id}` },
        ]}
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-800 hover:border-slate-300"
              onClick={() => navigate("/surveys")}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Danh sách
            </Button>
            <Button
              variant="outline"
              className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-800 hover:border-slate-300"
              onClick={copyPublicLink}
              disabled={!isPublished}
            >
              <Eye className="w-4 h-4 mr-2" />
              Xem link công khai
            </Button>
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
            >
              <Save className="w-4 h-4 mr-2" />
              {saveMutation.isPending ? "Đang lưu..." : "Lưu thiết lập"}
            </Button>
          </div>
        }
      />

      {loadingSurvey || loadingQuestions ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--global-theme-primary,#0f1b3d)] mr-2"></div>
          <span>Đang tải thông tin khảo sát...</span>
        </div>
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="survey-builder-tabs mt-4 flex-1 flex flex-col"
        >
          <TabsList className="grid w-full max-w-3xl grid-cols-5 bg-slate-200/80">
            <TabsTrigger value="design">Thiết kế</TabsTrigger>
            <TabsTrigger value="settings">Cài đặt</TabsTrigger>
            <TabsTrigger value="responses">Thống kê kết quả</TabsTrigger>
            <TabsTrigger value="respondents">Danh sách phản hồi</TabsTrigger>
            <TabsTrigger
              value="ai_insights"
              className="flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-600 animate-pulse" />
              Báo cáo & Insight AI
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: DESIGN (BUILDER) */}
          <TabsContent value="design" className="space-y-6 mt-4 flex-1">
            {/* Header Settings Card */}
            <Card className="border border-slate-200">
              <CardHeader className="pb-4">
                <CardTitle className="text-[var(--global-theme-primary,#0f1b3d)] font-bold">
                  Thông tin chung khảo sát
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="s-title">Tiêu đề khảo sát</Label>
                  <Input
                    id="s-title"
                    value={surveyTitle}
                    onChange={(e) => setSurveyTitle(e.target.value)}
                    className="text-lg font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="s-desc">Mô tả khảo sát</Label>
                  <Textarea
                    id="s-desc"
                    value={surveyDesc}
                    onChange={(e) => setSurveyDesc(e.target.value)}
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Questions List */}
            <div className="space-y-4">
              {questions.map((q, qIdx) => (
                <Card
                  key={qIdx}
                  className="border border-slate-200 relative group"
                >
                  <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <span className="text-xs uppercase tracking-widest text-[#1e3a5f] font-bold">
                      Câu hỏi {qIdx + 1}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleMoveQuestion(qIdx, "up")}
                        disabled={qIdx === 0}
                      >
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleMoveQuestion(qIdx, "down")}
                        disabled={qIdx === questions.length - 1}
                      >
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleDeleteQuestion(qIdx)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-3">
                      {/* Question Title */}
                      <div className="md:col-span-2 space-y-2">
                        <Label>Nội dung câu hỏi</Label>
                        <Input
                          value={q.title}
                          onChange={(e) =>
                            handleUpdateQuestion(qIdx, {
                              title: e.target.value,
                            })
                          }
                        />
                      </div>
                      {/* Question Type */}
                      <div className="space-y-2">
                        <Label>Loại câu hỏi</Label>
                        <Select
                          value={q.type}
                          onValueChange={(val: any) => {
                            const defaults: Record<string, any> = {
                              radio: ["Có", "Không"],
                              checkbox: ["Lựa chọn 1", "Lựa chọn 2"],
                              select: ["Lựa chọn 1", "Lựa chọn 2"],
                              likert: {
                                min_label: "Rất kém",
                                max_label: "Rất tốt",
                                min_value: 1,
                                max_value: 5,
                              },
                              nps: {
                                min_label: "Chắc chắn không",
                                max_label: "Chắc chắn có",
                                min_value: 0,
                                max_value: 10,
                              },
                            };
                            handleUpdateQuestion(qIdx, {
                              type: val,
                              options: defaults[val] || null,
                            });
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">
                              Nhập văn bản ngắn (Text)
                            </SelectItem>
                            <SelectItem value="paragraph">
                              Nhập văn bản dài (Paragraph)
                            </SelectItem>
                            <SelectItem value="radio">
                              Chọn một (Radio Pill)
                            </SelectItem>
                            <SelectItem value="checkbox">
                              Chọn nhiều (Checkboxes)
                            </SelectItem>
                            <SelectItem value="select">
                              Chọn từ danh sách (Dropdown)
                            </SelectItem>
                            <SelectItem value="likert">
                              Thang điểm 1-5 (Likert)
                            </SelectItem>
                            <SelectItem value="nps">
                              Chỉ số giới thiệu 0-10 (NPS)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {/* Hint text */}
                      <div className="space-y-2">
                        <Label>Gợi ý nhập liệu (nếu có)</Label>
                        <Input
                          value={q.hint || ""}
                          onChange={(e) =>
                            handleUpdateQuestion(qIdx, {
                              hint: e.target.value || null,
                            })
                          }
                          placeholder="Nhận xét ví dụ..."
                        />
                      </div>
                      {/* Section Heading Group */}
                      <div className="space-y-2">
                        <Label>Nhóm câu hỏi (Phân trang)</Label>
                        {customSectionActive[qIdx] ||
                        !existingSections.includes(q.section_title || "") ? (
                          <div className="flex gap-2">
                            <Input
                              value={q.section_title || ""}
                              onChange={(e) =>
                                handleUpdateQuestion(qIdx, {
                                  section_title: e.target.value || null,
                                })
                              }
                              placeholder="VD: Phần B: Tính ổn định & Tốc độ"
                              className="flex-1"
                            />
                            {existingSections.length > 0 && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="border-slate-200 text-slate-600 hover:bg-slate-50"
                                onClick={() =>
                                  setCustomSectionActive((prev) => ({
                                    ...prev,
                                    [qIdx]: false,
                                  }))
                                }
                              >
                                Chọn nhóm cũ
                              </Button>
                            )}
                          </div>
                        ) : (
                          <Select
                            value={q.section_title || ""}
                            onValueChange={(val) => {
                              if (val === "__new__") {
                                setCustomSectionActive((prev) => ({
                                  ...prev,
                                  [qIdx]: true,
                                }));
                                handleUpdateQuestion(qIdx, {
                                  section_title: "",
                                });
                              } else {
                                handleUpdateQuestion(qIdx, {
                                  section_title: val,
                                });
                              }
                            }}
                          >
                            <SelectTrigger className="bg-white">
                              <SelectValue placeholder="Chọn nhóm câu hỏi..." />
                            </SelectTrigger>
                            <SelectContent>
                              {existingSections.map((sec, sIdx) => (
                                <SelectItem key={sIdx} value={sec}>
                                  {sec}
                                </SelectItem>
                              ))}
                              <SelectItem
                                value="__new__"
                                className="text-blue-600 font-medium"
                              >
                                + Tạo nhóm mới...
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>

                    {/* Question Specific options (Multiple choice options / Likert Labels) */}
                    {(q.type === "radio" ||
                      q.type === "checkbox" ||
                      q.type === "select") && (
                      <div className="space-y-2 bg-slate-50 p-4 rounded border border-slate-100">
                        <div className="flex items-center justify-between mb-2">
                          <Label className="block font-semibold text-slate-700">
                            Các tùy chọn lựa chọn
                          </Label>
                          <Select
                            onValueChange={(val) => {
                              const templates: Record<string, string[]> = {
                                yes_no: ["Có", "Không"],
                                true_false: ["Đúng", "Sai"],
                                satisfaction: [
                                  "Rất hài lòng",
                                  "Hài lòng",
                                  "Bình thường",
                                  "Không hài lòng",
                                  "Rất không hài lòng",
                                ],
                                agreement: [
                                  "Rất đồng ý",
                                  "Đồng ý",
                                  "Bình thường",
                                  "Không đồng ý",
                                  "Rất không đồng ý",
                                ],
                              };
                              if (templates[val]) {
                                handleUpdateQuestion(qIdx, {
                                  options: templates[val],
                                });
                              }
                            }}
                          >
                            <SelectTrigger className="h-7 text-xs max-w-[160px] bg-white border-slate-200">
                              <SelectValue placeholder="Chọn mẫu nhanh..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="yes_no">Có / Không</SelectItem>
                              <SelectItem value="true_false">
                                Đúng / Sai
                              </SelectItem>
                              <SelectItem value="satisfaction">
                                Mức độ hài lòng
                              </SelectItem>
                              <SelectItem value="agreement">
                                Mức độ đồng ý
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          {(Array.isArray(q.options) ? q.options : []).map(
                            (opt, oIdx) => (
                              <div
                                key={oIdx}
                                className="flex items-center gap-2"
                              >
                                <Input
                                  value={opt}
                                  onChange={(e) =>
                                    handleUpdateOption(
                                      qIdx,
                                      oIdx,
                                      e.target.value,
                                    )
                                  }
                                  className="h-8 bg-white"
                                />
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-red-600"
                                  onClick={() => handleDeleteOption(qIdx, oIdx)}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            ),
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-800 hover:border-slate-300"
                            onClick={() => handleAddOption(qIdx)}
                          >
                            <Plus className="w-3.5 h-3.5 mr-1" /> Thêm tùy chọn
                          </Button>
                        </div>
                      </div>
                    )}

                    {(q.type === "likert" || q.type === "nps") && (
                      <div className="grid gap-4 md:grid-cols-2 bg-slate-50 p-4 rounded border border-slate-100">
                        <div className="space-y-2">
                          <Label>Nhãn mô tả điểm thấp nhất</Label>
                          <Input
                            value={q.options?.min_label || ""}
                            onChange={(e) =>
                              handleUpdateQuestion(qIdx, {
                                options: {
                                  ...q.options,
                                  min_label: e.target.value,
                                },
                              })
                            }
                            placeholder="VD: Rất kém"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Nhãn mô tả điểm cao nhất</Label>
                          <Input
                            value={q.options?.max_label || ""}
                            onChange={(e) =>
                              handleUpdateQuestion(qIdx, {
                                options: {
                                  ...q.options,
                                  max_label: e.target.value,
                                },
                              })
                            }
                            placeholder="VD: Rất tốt"
                          />
                        </div>
                      </div>
                    )}

                    {/* Question Illustration Image */}
                    <div className="grid gap-4 md:grid-cols-3 items-end border-t border-slate-100 pt-3">
                      <div className="md:col-span-2 space-y-2">
                        <Label className="text-slate-700 font-medium">
                          🖼️ Hình ảnh minh họa (URL)
                        </Label>
                        <Input
                          value={q.image_url || ""}
                          onChange={(e) =>
                            handleUpdateQuestion(qIdx, {
                              image_url: e.target.value || null,
                            })
                          }
                          placeholder="Nhập link ảnh (https://...) hoặc tải file lên ở bên cạnh"
                          className="bg-white border-slate-200"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-700 font-medium">
                          Tải ảnh lên
                        </Label>
                        <div className="flex gap-2">
                          <Input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            id={`file-upload-${qIdx}`}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;

                              toast.info("Đang tải hình ảnh lên...");
                              try {
                                const fileExt = file.name.split(".").pop();
                                const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
                                const filePath = `survey_images/${id || "temp"}/${fileName}`;

                                const { error: uploadError } =
                                  await supabase.storage
                                    .from("company-documents")
                                    .upload(filePath, file, { upsert: true });

                                if (uploadError) throw uploadError;

                                const { data: urlData } = supabase.storage
                                  .from("company-documents")
                                  .getPublicUrl(filePath);

                                handleUpdateQuestion(qIdx, {
                                  image_url: urlData.publicUrl,
                                });
                                toast.success("Tải ảnh lên thành công!");
                              } catch (uploadErr) {
                                console.error("Upload error:", uploadErr);
                                toast.error(
                                  "Không thể tải ảnh lên: " +
                                    (uploadErr as Error).message,
                                );
                              }
                            }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5"
                            onClick={() =>
                              document
                                .getElementById(`file-upload-${qIdx}`)
                                ?.click()
                            }
                          >
                            <Upload className="w-4 h-4" /> Chọn file
                          </Button>
                          {q.image_url && (
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              onClick={() =>
                                handleUpdateQuestion(qIdx, { image_url: null })
                              }
                              title="Xóa ảnh"
                              className="shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    {q.image_url && (
                      <div className="relative inline-block border rounded-lg p-2 bg-slate-50 max-w-xs group animate-in fade-in duration-200">
                        <img
                          src={q.image_url}
                          alt="Preview"
                          className="h-24 w-auto object-contain rounded"
                          onError={(e) => {
                            // If load fails, hide broken img preview
                            (e.target as HTMLImageElement).src =
                              "/logo-ktt-do.png";
                          }}
                        />
                        <button
                          type="button"
                          className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-0.5 hover:bg-red-700 shadow-sm"
                          onClick={() =>
                            handleUpdateQuestion(qIdx, { image_url: null })
                          }
                          title="Xóa ảnh"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Question Settings (Required) */}
                    <div className="flex items-center gap-2 pt-2">
                      <Switch
                        id={`req-${qIdx}`}
                        checked={q.required}
                        onCheckedChange={(checked) =>
                          handleUpdateQuestion(qIdx, { required: checked })
                        }
                      />
                      <Label htmlFor={`req-${qIdx}`}>
                        Bắt buộc người dùng phải điền câu này
                      </Label>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Add Question Button */}
            <Button
              variant="outline"
              className="w-full border-dashed border-slate-300 py-6 text-slate-600 hover:bg-slate-50 hover:text-slate-700 hover:border-slate-400"
              onClick={handleAddQuestion}
            >
              <Plus className="w-4 h-4 mr-2" />
              Thêm câu hỏi mới
            </Button>
          </TabsContent>

          {/* TAB 2: SETTINGS */}
          <TabsContent value="settings" className="space-y-6 mt-4 flex-1">
            <Card className="border border-slate-200">
              <CardHeader>
                <CardTitle className="text-[var(--global-theme-primary,#0f1b3d)]">
                  Cấu hình quy tắc & Phân trang
                </CardTitle>
                <CardDescription>
                  Thiết lập kiểm tra trùng lắp và cấu hình hiển thị khảo sát
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Published status toggle */}
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded border border-slate-100">
                  <div className="space-y-0.5">
                    <Label className="text-base font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                      Trạng thái khảo sát
                    </Label>
                    <p className="text-sm text-slate-500">
                      Mở link để người dùng có thể bắt đầu khảo sát
                    </p>
                  </div>
                  <Switch
                    checked={isPublished}
                    onCheckedChange={setIsPublished}
                  />
                </div>

                {/* Duplicate checks settings */}
                <div className="space-y-2">
                  <Label>Kiểm tra trùng khi gửi phiếu</Label>
                  <Select
                    value={surveySettings.duplicate_check}
                    onValueChange={(val: any) =>
                      setSurveySettings({
                        ...surveySettings,
                        duplicate_check: val,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">
                        Không kiểm tra (cho phép điền nhiều lần)
                      </SelectItem>
                      <SelectItem value="email">
                        Chặn trùng theo địa chỉ Email
                      </SelectItem>
                      <SelectItem value="phone">
                        Chặn trùng theo Số điện thoại
                      </SelectItem>
                      <SelectItem value="both">
                        Chặn trùng theo Email hoặc Số điện thoại
                      </SelectItem>
                      <SelectItem value="all">
                        Chặn trùng theo tổ hợp: Email + Họ tên + SĐT
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-400 mt-1">
                    * Lưu ý: Khi bật chặn trùng, khách vãng lai cần cung cấp
                    thông tin tương ứng ở bước nhập liệu, hệ thống tự đối chiếu
                    và chặn trước khi lưu gửi.
                  </p>
                </div>

                {/* Survey Type Settings */}
                <div className="space-y-2">
                  <Label htmlFor="survey-type">Loại khảo sát (Phân loại)</Label>
                  <Select
                    value={surveySettings.survey_type || "other"}
                    onValueChange={(val) =>
                      setSurveySettings({ ...surveySettings, survey_type: val })
                    }
                  >
                    <SelectTrigger className="max-w-xs bg-white">
                      <SelectValue placeholder="Chọn loại khảo sát..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ai_agent">
                        Đánh giá AI Agent
                      </SelectItem>
                      <SelectItem value="employee_opinion">
                        Khảo sát nhân viên
                      </SelectItem>
                      <SelectItem value="process_eval">
                        Đánh giá quy trình / sự cố
                      </SelectItem>
                      <SelectItem value="service_quality">
                        Khảo sát chất lượng dịch vụ
                      </SelectItem>
                      <SelectItem value="kpi_eval">Hiệu suất (KPIs)</SelectItem>
                      <SelectItem value="other">Khác (Chung)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-400 mt-1">
                    * Phân loại khảo sát giúp quản lý và lọc danh sách khảo sát
                    dễ dàng hơn ở màn hình chính.
                  </p>
                </div>

                {/* Pagination Settings */}
                <div className="space-y-2">
                  <Label>Cấu hình chia màn hình (Phân trang)</Label>
                  <Select
                    value={surveySettings.paging}
                    onValueChange={(val: any) =>
                      setSurveySettings({ ...surveySettings, paging: val })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        Hiển thị toàn bộ câu hỏi trên 1 trang duy nhất
                      </SelectItem>
                      <SelectItem value="pagination">
                        Phân trang tự động (Số câu chỉ định mỗi trang)
                      </SelectItem>
                      <SelectItem value="section">
                        Phân trang theo tiêu đề nhóm câu hỏi (Phần A, Phần B...)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {surveySettings.paging === "pagination" && (
                  <div className="space-y-2 pl-4 border-l-2 border-[var(--global-theme-primary,#0f1b3d)]">
                    <Label htmlFor="q-per-page">
                      Số câu hỏi hiển thị trên mỗi màn hình
                    </Label>
                    <Input
                      id="q-per-page"
                      type="number"
                      min={1}
                      max={10}
                      value={surveySettings.questions_per_page}
                      onChange={(e) =>
                        setSurveySettings({
                          ...surveySettings,
                          questions_per_page: parseInt(e.target.value) || 2,
                        })
                      }
                      className="max-w-xs"
                    />
                  </div>
                )}

                {/* Passing threshold settings */}
                <div className="space-y-2">
                  <Label htmlFor="passing-threshold">
                    Ngưỡng điểm đánh giá Đạt (Likert 1-5)
                  </Label>
                  <Input
                    id="passing-threshold"
                    type="number"
                    min={1.0}
                    max={5.0}
                    step={0.1}
                    value={surveySettings.passing_threshold ?? 3.5}
                    onChange={(e) =>
                      setSurveySettings({
                        ...surveySettings,
                        passing_threshold: parseFloat(e.target.value) || 3.5,
                      })
                    }
                    className="max-w-xs"
                  />
                  <p className="text-xs text-slate-400 mt-1">
                    * Các tiêu chí có điểm trung bình từ ngưỡng này trở lên sẽ
                    được tự động xếp loại là ĐẠT.
                  </p>
                </div>

                {/* Custom Section Thresholds */}
                {(() => {
                  const likertQs =
                    questions?.filter((q) => q.type === "likert") || [];
                  const sections = Array.from(
                    new Set(
                      likertQs.map((q) => q.section_title || "Tiêu chí chung"),
                    ),
                  );
                  if (sections.length === 0) return null;

                  return (
                    <div className="space-y-3 pt-4 border-t border-slate-100 max-w-md">
                      <Label className="text-sm font-semibold text-slate-700">
                        Ngưỡng điểm đạt riêng cho từng Phần
                      </Label>
                      <p className="text-xs text-slate-400">
                        * Thiết lập ngưỡng điểm đạt riêng cho từng phần khảo sát
                        (1.0 đến 5.0). Nếu để trống, hệ thống sẽ sử dụng ngưỡng
                        điểm chung phía trên.
                      </p>
                      <div className="space-y-3 mt-2">
                        {sections.map((secName) => {
                          const currentVal =
                            surveySettings.section_thresholds?.[secName] ?? "";
                          return (
                            <div
                              key={secName}
                              className="flex items-center justify-between gap-4"
                            >
                              <span
                                className="text-xs font-semibold text-slate-600 truncate max-w-[260px]"
                                title={secName}
                              >
                                {secName}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Input
                                  type="number"
                                  min={1.0}
                                  max={5.0}
                                  step={0.1}
                                  placeholder={`${(surveySettings.passing_threshold ?? 3.5).toFixed(1)} (Chung)`}
                                  value={currentVal}
                                  onChange={(e) => {
                                    const val =
                                      e.target.value === ""
                                        ? null
                                        : parseFloat(e.target.value);
                                    const nextThresholds = {
                                      ...surveySettings.section_thresholds,
                                    };
                                    if (val === null || isNaN(val)) {
                                      delete nextThresholds[secName];
                                    } else {
                                      nextThresholds[secName] = val;
                                    }
                                    setSurveySettings({
                                      ...surveySettings,
                                      section_thresholds: nextThresholds,
                                    });
                                  }}
                                  className="w-24 h-8 text-xs font-semibold"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Copy Link Interface */}
                {/* Theme Color Picker settings (BOD Sync & Custom) */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold text-slate-700">
                      Màu sắc chủ đạo giao diện khảo sát
                    </Label>

                    {/* Sync BOD Theme Action */}
                    <Button
                      type="button"
                      onClick={() => {
                        setSurveySettings((prev) => ({
                          ...prev,
                          theme_color: activeBODColor,
                        }));
                        toast.success(
                          `Đồng bộ màu sắc với thiết kế BOD thành công (${activeBODColor})!`,
                        );
                      }}
                      className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 h-7 text-[10px] px-2 rounded flex items-center gap-1 transition-all"
                    >
                      <Paintbrush
                        className="w-3 h-3 animate-pulse"
                        style={{ color: activeBODColor }}
                      />
                      Đồng bộ thiết kế BOD (
                      {activeBODColor === "#9F0000"
                        ? "Đỏ KTT"
                        : activeBODColor === "#334155"
                          ? "Xám tối giản"
                          : activeBODColor === "#0f1b3d"
                            ? "Xanh lam"
                            : activeBODColor === "#064e3b"
                              ? "Xanh lục"
                              : "Xanh chàm"}
                      )
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    {[
                      {
                        name: "Xanh lam (BOD)",
                        hex: "#0f1b3d",
                        label: "Xanh lam (Navy)",
                      },
                      {
                        name: "Đỏ Kiên Thành Tín (BOD)",
                        hex: "#9F0000",
                        label: "Đỏ Kiên Thành Tín",
                      },
                      {
                        name: "Xanh lục bảo (BOD)",
                        hex: "#064e3b",
                        label: "Xanh lục bảo",
                      },
                      {
                        name: "Xanh chàm (BOD)",
                        hex: "#312e81",
                        label: "Xanh chàm",
                      },
                      {
                        name: "Xám tối giản (BOD)",
                        hex: "#334155",
                        label: "Xám tối giản",
                      },
                    ].map((color) => (
                      <button
                        key={color.hex}
                        type="button"
                        onClick={() =>
                          setSurveySettings((prev) => ({
                            ...prev,
                            theme_color: color.hex,
                          }))
                        }
                        className="w-8 h-8 rounded-full border-2 transition-all relative flex items-center justify-center hover:scale-105"
                        style={{
                          backgroundColor: color.hex,
                          borderColor:
                            (surveySettings?.theme_color ?? "#0f1b3d") ===
                            color.hex
                              ? "#000000"
                              : "transparent",
                          boxShadow:
                            (surveySettings?.theme_color ?? "#0f1b3d") ===
                            color.hex
                              ? "0 0 0 2px #ffffff, 0 0 0 4px #0f1b3d"
                              : "none",
                        }}
                        title={color.label}
                      >
                        {(surveySettings?.theme_color ?? "#0f1b3d") ===
                          color.hex && <Check className="w-4 h-4 text-white" />}
                      </button>
                    ))}

                    {/* Custom Color Picker */}
                    {(() => {
                      const isCustomColorSelected =
                        surveySettings?.theme_color &&
                        ![
                          "#0f1b3d",
                          "#9F0000",
                          "#064e3b",
                          "#312e81",
                          "#334155",
                        ].includes(surveySettings.theme_color);

                      return (
                        <div className="relative flex items-center">
                          <button
                            type="button"
                            onClick={() => {
                              document
                                .getElementById("custom-theme-color-input")
                                ?.click();
                            }}
                            className="w-8 h-8 rounded-full border-2 transition-all relative flex items-center justify-center hover:scale-105"
                            style={{
                              background:
                                "linear-gradient(135deg, #ff007f 0%, #7f00ff 50%, #00f0ff 100%)",
                              borderColor: isCustomColorSelected
                                ? "#000000"
                                : "transparent",
                              boxShadow: isCustomColorSelected
                                ? "0 0 0 2px #ffffff, 0 0 0 4px #0f1b3d"
                                : "none",
                            }}
                            title="Màu tùy chọn tự do"
                          >
                            <Palette className="w-4 h-4 text-white drop-shadow-sm" />
                          </button>
                          <input
                            id="custom-theme-color-input"
                            type="color"
                            value={surveySettings?.theme_color || "#0f1b3d"}
                            onChange={(e) =>
                              setSurveySettings((prev) => ({
                                ...prev,
                                theme_color: e.target.value,
                              }))
                            }
                            className="sr-only absolute w-0 h-0"
                          />
                          {isCustomColorSelected && (
                            <span className="ml-2 text-xs font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {surveySettings?.theme_color}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <p className="text-xs text-slate-400">
                    * Chọn màu chủ đạo đồng bộ với bảng màu thiết kế BOD hoặc tự
                    chọn màu tùy chỉnh phù hợp.
                  </p>
                </div>

                {/* Associated Company Selector & Logo Color extraction */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex flex-col gap-0.5">
                    <Label className="text-sm font-semibold text-slate-700">
                      Công ty liên kết (Branding & Setting mẫu)
                    </Label>
                    <p className="text-xs text-slate-400">
                      Liên kết khảo sát với công ty để áp dụng logo và thiết lập
                      màu mẫu riêng.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-4 items-center">
                    <Select
                      value={surveySettings?.company_id || "none"}
                      onValueChange={(val) => {
                        const companyId = val === "none" ? undefined : val;
                        // Find company code
                        const selectedComp = companies?.find(
                          (c: any) => c.id === companyId,
                        );
                        setSurveySettings((prev) => ({
                          ...prev,
                          company_id: companyId,
                          company_code: selectedComp?.code || undefined,
                        }));

                        // Auto apply company color theme if it has one
                        if (companyId && companies) {
                          const company = companies.find(
                            (c: any) => c.id === companyId,
                          );
                          if (company?.color_theme) {
                            setSurveySettings((prev) => ({
                              ...prev,
                              company_id: companyId,
                              company_code: company.code,
                              theme_color: company.color_theme,
                            }));
                            toast.success(
                              `Đã tự động áp dụng màu thương hiệu mẫu của ${company.company_name} (${company.color_theme})`,
                            );
                          }
                        }
                      }}
                    >
                      <SelectTrigger className="w-56 bg-white text-xs h-9">
                        <SelectValue placeholder="Chọn công ty..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none" className="text-xs">
                          Không liên kết (Mặc định hệ thống)
                        </SelectItem>
                        {companies?.map((company: any) => (
                          <SelectItem
                            key={company.id}
                            value={company.id}
                            className="text-xs"
                          >
                            {company.company_name} ({company.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {surveySettings?.company_id &&
                      companies &&
                      (() => {
                        const selectedCompany = companies.find(
                          (c: any) => c.id === surveySettings.company_id,
                        );
                        if (!selectedCompany) return null;

                        const logoUrl =
                          selectedCompany.company_logo_url ||
                          selectedCompany.logo_url;
                        const themeColor =
                          selectedCompany.color_theme || "#0f1b3d";

                        // Dynamic color extraction function
                        const handleExtractColorFromLogo = async () => {
                          if (!logoUrl) {
                            toast.error("Công ty chưa thiết lập Logo!");
                            return;
                          }

                          toast.info("Đang phân tích màu sắc logo...");

                          // Safe mapping to prevent CORS on default domain
                          const getLocalSafeUrl = (url: string) => {
                            if (url.includes("kienthanhtin.com")) {
                              return "/logo-ktt-do.png";
                            }
                            return url;
                          };

                          const img = new Image();
                          img.crossOrigin = "Anonymous";
                          img.src = getLocalSafeUrl(logoUrl);

                          img.onload = () => {
                            try {
                              const canvas = document.createElement("canvas");
                              const ctx = canvas.getContext("2d");
                              if (!ctx) {
                                setSurveySettings((prev) => ({
                                  ...prev,
                                  theme_color: themeColor,
                                }));
                                toast.success(
                                  `Không thể phân tích, áp dụng màu thiết lập mẫu: ${themeColor}`,
                                );
                                return;
                              }

                              canvas.width = 10;
                              canvas.height = 10;
                              ctx.drawImage(img, 0, 0, 10, 10);
                              const data = ctx.getImageData(0, 0, 10, 10).data;

                              let rSum = 0,
                                gSum = 0,
                                bSum = 0,
                                count = 0;
                              for (let i = 0; i < data.length; i += 4) {
                                const r = data[i];
                                const g = data[i + 1];
                                const b = data[i + 2];
                                const a = data[i + 3];

                                if (a < 50) continue; // transparent

                                // Filter out close to white/black
                                const isWhite = r > 240 && g > 240 && b > 240;
                                const isBlack = r < 20 && g < 20 && b < 20;
                                if (isWhite || isBlack) continue;

                                rSum += r;
                                gSum += g;
                                bSum += b;
                                count++;
                              }

                              let extractedColor = themeColor;
                              if (count > 0) {
                                const rAvg = Math.round(rSum / count);
                                const gAvg = Math.round(gSum / count);
                                const bAvg = Math.round(bSum / count);
                                const toHex = (c: number) =>
                                  c.toString(16).padStart(2, "0");
                                extractedColor = `#${toHex(rAvg)}${toHex(gAvg)}${toHex(bAvg)}`;
                              }

                              setSurveySettings((prev) => ({
                                ...prev,
                                theme_color: extractedColor,
                              }));
                              toast.success(
                                `Đã trích xuất màu thành công từ logo: ${extractedColor}`,
                              );
                            } catch (err) {
                              console.error("CORS error, falling back:", err);
                              setSurveySettings((prev) => ({
                                ...prev,
                                theme_color: themeColor,
                              }));
                              toast.success(
                                `Sử dụng màu thiết lập mẫu: ${themeColor}`,
                              );
                            }
                          };

                          img.onerror = () => {
                            setSurveySettings((prev) => ({
                              ...prev,
                              theme_color: themeColor,
                            }));
                            toast.success(
                              `Sử dụng màu thiết lập mẫu: ${themeColor}`,
                            );
                          };
                        };

                        return (
                          <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-lg border border-slate-100 animate-in fade-in duration-200">
                            {logoUrl ? (
                              <img
                                src={logoUrl}
                                alt="Logo"
                                className="h-8 max-w-[80px] object-contain bg-white p-1 border rounded shadow-sm"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    "/logo-ktt-do.png";
                                }}
                              />
                            ) : (
                              <div className="h-8 w-8 rounded bg-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                                No Logo
                              </div>
                            )}

                            <div className="flex flex-col gap-0.5">
                              <span
                                className="text-[11px] font-bold text-slate-700 truncate max-w-[120px]"
                                title={selectedCompany.company_name}
                              >
                                {selectedCompany.company_name}
                              </span>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSurveySettings((prev) => ({
                                      ...prev,
                                      theme_color: themeColor,
                                    }));
                                    toast.success(
                                      `Đã áp dụng màu thiết lập mẫu: ${themeColor}`,
                                    );
                                  }}
                                  className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 h-5 text-[9px] px-1.5 rounded flex items-center gap-0.5"
                                >
                                  <div
                                    className="w-2 h-2 rounded-full border border-slate-300"
                                    style={{ backgroundColor: themeColor }}
                                  />
                                  Mẫu
                                </button>
                                <button
                                  type="button"
                                  onClick={handleExtractColorFromLogo}
                                  className="border border-slate-200 bg-white text-indigo-600 hover:bg-indigo-50/30 h-5 text-[9px] px-1.5 rounded flex items-center gap-0.5"
                                >
                                  <Sparkles className="w-2.5 h-2.5" />
                                  Lấy màu
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                  </div>
                </div>

                {/* Background Image Picker settings */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <Label className="text-sm font-semibold text-slate-700">
                    Hình nền giao diện khảo sát
                  </Label>

                  {/* Preset Background Options */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    {[
                      {
                        name: "Mặc định",
                        value: "",
                        preview: "bg-slate-50 border border-slate-200",
                      },
                      {
                        name: "Xanh - Tím",
                        value:
                          "linear-gradient(135deg, #e0eafc 0%, #cfdef3 100%)",
                        preview:
                          "bg-gradient-to-br from-[#e0eafc] to-[#cfdef3]",
                      },
                      {
                        name: "Hồng - Cam",
                        value:
                          "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
                        preview:
                          "bg-gradient-to-br from-[#ffecd2] to-[#fcb69f]",
                      },
                      {
                        name: "Văn phòng",
                        value:
                          "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=600",
                        preview: "bg-cover bg-center",
                        style: {
                          backgroundImage:
                            "url('https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=100')",
                        },
                      },
                      {
                        name: "Mềm mại",
                        value:
                          "https://images.unsplash.com/photo-1557683316-973673baf926?q=80&w=600",
                        preview: "bg-cover bg-center",
                        style: {
                          backgroundImage:
                            "url('https://images.unsplash.com/photo-1557683316-973673baf926?q=80&w=100')",
                        },
                      },
                      {
                        name: "Đa giác",
                        value:
                          "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?q=80&w=600",
                        preview: "bg-cover bg-center",
                        style: {
                          backgroundImage:
                            "url('https://images.unsplash.com/photo-1508739773434-c26b3d09e071?q=80&w=100')",
                        },
                      },
                    ].map((bg) => (
                      <button
                        key={bg.name}
                        type="button"
                        onClick={() =>
                          setSurveySettings((prev) => ({
                            ...prev,
                            background_image: bg.value,
                          }))
                        }
                        className="h-12 rounded-lg border-2 transition-all relative flex items-center justify-center overflow-hidden hover:scale-105 shadow-sm"
                        style={{
                          borderColor:
                            (surveySettings?.background_image ?? "") ===
                            bg.value
                              ? "#0f1b3d"
                              : "transparent",
                          boxShadow:
                            (surveySettings?.background_image ?? "") ===
                            bg.value
                              ? "0 0 0 2px #ffffff, 0 0 0 4px #0f1b3d"
                              : "none",
                        }}
                      >
                        {/* Background preview inside button */}
                        <div
                          className={`absolute inset-0 z-0 ${bg.preview}`}
                          style={bg.style}
                        />
                        <span className="relative z-10 text-[10px] font-bold text-slate-800 bg-white/80 px-1.5 py-0.5 rounded shadow-sm">
                          {bg.name}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Custom Background URL input */}
                  <div className="space-y-1.5 max-w-lg">
                    <Label
                      htmlFor="custom-bg-url"
                      className="text-xs text-slate-500 font-medium"
                    >
                      Hoặc dán đường dẫn hình nền tùy chỉnh của riêng bạn:
                    </Label>
                    <Input
                      id="custom-bg-url"
                      type="text"
                      placeholder="https://example.com/your-background-image.jpg"
                      value={surveySettings?.background_image || ""}
                      onChange={(e) =>
                        setSurveySettings((prev) => ({
                          ...prev,
                          background_image: e.target.value,
                        }))
                      }
                      className="bg-white"
                    />
                  </div>

                  <p className="text-xs text-slate-400 mt-1">
                    * Cấu hình này sẽ được áp dụng làm nền. Hệ thống tự động làm
                    mờ sâu và giảm độ sáng (Ambient Blur Overlay) để đảm bảo độ
                    tương phản đọc chữ chuyên nghiệp nhất.
                  </p>
                </div>

                {isPublished && (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded text-[var(--global-theme-primary,#0f1b3d)]">
                    <Label className="font-bold block mb-1">
                      Đường dẫn khảo sát công khai
                    </Label>
                    <p className="text-sm text-slate-600 mb-2">
                      Sao chép link này gửi cho người khảo sát (họ không cần tài
                      khoản đăng nhập):
                    </p>
                    <div className="flex gap-2">
                      <Input
                        value={`${window.location.origin}/survey/take/${id}`}
                        readOnly
                        className="bg-white"
                      />
                      <Button
                        variant="outline"
                        className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-800 hover:border-slate-300"
                        onClick={copyPublicLink}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-800 hover:border-slate-300"
                        onClick={() =>
                          window.open(`/survey/take/${id}`, "_blank")
                        }
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Email Auto-response settings */}
            <Card className="border border-slate-200 mt-6">
              <CardHeader>
                <CardTitle className="text-[var(--global-theme-primary,#0f1b3d)] flex items-center gap-2">
                  <span>📧 Gửi Email Phản Hồi Tự Động</span>
                </CardTitle>
                <CardDescription>
                  Cấu hình tự động gửi email cám ơn và xác nhận khi người thực
                  hiện hoàn thành khảo sát
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded border border-slate-100">
                  <div className="space-y-0.5">
                    <Label className="text-base font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                      Tự động gửi email
                    </Label>
                    <p className="text-sm text-slate-500">
                      Gửi mail cám ơn kèm nội dung phản hồi cho người đánh giá
                    </p>
                  </div>
                  <Switch
                    checked={
                      surveySettings?.email_notifications?.enabled || false
                    }
                    onCheckedChange={(val) => {
                      const prevEmailNotif =
                        surveySettings?.email_notifications || {
                          enabled: false,
                          subject: "",
                          content: "",
                        };
                      let sub = prevEmailNotif.subject;
                      let cnt = prevEmailNotif.content;
                      if (val && !sub && !cnt) {
                        sub = `Cảm ơn bạn đã hoàn thành khảo sát: {{survey_title}}`;
                        cnt = `Xin chào {{respondent_name}},\n\nCảm ơn bạn đã dành thời gian hoàn thành phiếu khảo sát "{{survey_title}}".\n\nÝ kiến đóng góp của bạn đã được ghi nhận vào hệ thống.\n\nTrân trọng,\nBan Nhân sự.`;
                      }
                      setSurveySettings({
                        ...surveySettings,
                        email_notifications: {
                          ...prevEmailNotif,
                          enabled: val,
                          subject: sub,
                          content: cnt,
                        },
                      });
                    }}
                    style={
                      {
                        backgroundColor: surveySettings?.email_notifications
                          ?.enabled
                          ? surveySettings.theme_color || "#0f1b3d"
                          : undefined,
                      } as React.CSSProperties
                    }
                  />
                </div>

                {surveySettings?.email_notifications?.enabled && (
                  <div className="space-y-4 pt-2 animate-in fade-in slide-in-from-top-1 duration-200">
                    <div className="space-y-2">
                      <Label htmlFor="email-subject">Tiêu đề email</Label>
                      <Input
                        id="email-subject"
                        type="text"
                        placeholder="Cảm ơn bạn đã hoàn thành khảo sát"
                        value={
                          surveySettings?.email_notifications?.subject || ""
                        }
                        onChange={(e) => {
                          const prev = surveySettings?.email_notifications || {
                            enabled: true,
                            subject: "",
                            content: "",
                          };
                          setSurveySettings({
                            ...surveySettings,
                            email_notifications: {
                              ...prev,
                              subject: e.target.value,
                            },
                          });
                        }}
                        className="bg-white"
                        style={{
                          borderColor: surveySettings.theme_color
                            ? `${surveySettings.theme_color}40`
                            : undefined,
                        }}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email-content">
                        Nội dung email phản hồi (Markdown/Text)
                      </Label>
                      <Textarea
                        id="email-content"
                        placeholder="Nội dung chi tiết..."
                        rows={6}
                        value={
                          surveySettings?.email_notifications?.content || ""
                        }
                        onChange={(e) => {
                          const prev = surveySettings?.email_notifications || {
                            enabled: true,
                            subject: "",
                            content: "",
                          };
                          setSurveySettings({
                            ...surveySettings,
                            email_notifications: {
                              ...prev,
                              content: e.target.value,
                            },
                          });
                        }}
                        className="bg-white font-mono text-sm"
                        style={{
                          borderColor: surveySettings.theme_color
                            ? `${surveySettings.theme_color}40`
                            : undefined,
                        }}
                      />
                      <div className="p-3 bg-slate-50 rounded border border-slate-100 text-xs text-slate-500 space-y-1">
                        <p className="font-bold text-slate-700">
                          Các biến có thể sử dụng (hệ thống sẽ tự động thay thế
                          khi gửi):
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          <li>
                            <code>{"{{respondent_name}}"}</code>: Tên của người
                            điền khảo sát (nếu có câu hỏi Họ và tên)
                          </li>
                          <li>
                            <code>{"{{survey_title}}"}</code>: Tiêu đề của khảo
                            sát
                          </li>
                          <li>
                            <code>{"{{respondent_department}}"}</code>: Bộ phận
                            / phòng ban của người điền
                          </li>
                          <li>
                            <code>{"{{submitted_at}}"}</code>: Thời gian gửi
                            phản hồi
                          </li>
                        </ul>
                        <p className="text-slate-400 mt-1">
                          * Lưu ý: Phần chữ ký chính thức của công ty và logo sẽ
                          tự động được thêm vào cuối email (sau phần "Trân
                          trọng,").
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: RESPONSES (RESULTS) */}
          <TabsContent value="responses" className="space-y-6 mt-4 flex-1">
            {loadingResponses ? (
              <div className="flex items-center justify-center h-48">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--global-theme-primary,#0f1b3d)] mr-2"></div>
                <span>Đang tải danh sách kết quả phản hồi...</span>
              </div>
            ) : responses && responses.length > 0 ? (
              <>
                {/* Department filter row */}
                <div className="bg-white p-4 border border-slate-200 rounded-lg flex flex-wrap justify-between items-center gap-4 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-500">
                      Lọc theo Phòng ban:
                    </span>
                    <Select
                      value={selectedDept}
                      onValueChange={setSelectedDept}
                    >
                      <SelectTrigger className="w-[180px] bg-slate-50 border-slate-200">
                        <SelectValue placeholder="Tất cả phòng ban" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả phòng ban</SelectItem>
                        {uniqueDepts.map((d) => (
                          <SelectItem key={d} value={d}>
                            {d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="text-xs text-slate-500 font-mono">
                    Số phiếu được lọc:{" "}
                    <strong className="text-[var(--global-theme-primary,#0f1b3d)] text-sm">
                      {filteredResps.length}
                    </strong>{" "}
                    / {responses.length} phản hồi
                  </div>
                </div>

                {/* Total Stats Banner */}
                <div className="grid gap-4 md:grid-cols-3">
                  <Card className="border border-slate-200 bg-primary text-primary-foreground">
                    <CardContent className="pt-6">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#c9a84c]">
                        Số phản hồi
                      </span>
                      <div className="text-4xl font-bold font-mono mt-1">
                        {filteredResps.length}
                      </div>
                      <p className="text-xs text-slate-300 mt-2">
                        Tổng số lượt nhân viên tham gia khảo sát
                      </p>
                    </CardContent>
                  </Card>

                  {/* NPS score if NPS question exists */}
                  {(() => {
                    const npsQ = dbQuestions?.find((q) => q.type === "nps");
                    if (!npsQ) return null;
                    const stats = getQuestionAnalytics(npsQ) as any;
                    if (!stats) return null;

                    return (
                      <Card key={npsQ.id} className="border border-slate-200">
                        <CardContent className="pt-6">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                            Chỉ số giới thiệu (NPS)
                          </span>
                          <div className="text-4xl font-bold font-mono mt-1 text-[var(--global-theme-primary,#0f1b3d)]">
                            {stats.score}
                          </div>
                          <p className="text-xs text-slate-500 mt-2">
                            Promoters: {stats.promoters}% | Detractors:{" "}
                            {stats.detractors}%
                          </p>
                        </CardContent>
                      </Card>
                    );
                  })()}

                  <Card className="border border-slate-200">
                    <CardContent className="pt-6">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        Lưu trữ kết quả
                      </span>
                      <div className="mt-3 flex flex-col gap-2">
                        <Button
                          variant="outline"
                          className="w-full text-[var(--global-theme-primary,#0f1b3d)]"
                          onClick={handleExportData}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Xuất dữ liệu Excel/CSV
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full text-slate-800 border-slate-200 hover:bg-slate-50"
                          onClick={handleExportPDF}
                        >
                          <FileText className="w-4 h-4 mr-2 text-red-600" />
                          Xuất Báo cáo Tổng hợp (PDF)
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 hover:border-red-300"
                          onClick={() => {
                            if (
                              confirm(
                                "CẢNH BÁO: Hành động này sẽ XÓA SẠCH TOÀN BỘ PHẢN HỒI của cuộc khảo sát này và không thể phục hồi. Bạn có chắc chắn muốn tiếp tục?",
                              )
                            ) {
                              resetMutation.mutate(id!);
                            }
                          }}
                          disabled={resetMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          {resetMutation.isPending
                            ? "Đang xóa..."
                            : "Xóa sạch kết quả (Reset)"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Criteria / KPI Performance Card */}
                {(() => {
                  const criteriaPerformance = getCriteriaPerformance();
                  if (criteriaPerformance.length === 0) return null;

                  return (
                    <Card className="border border-slate-200 mt-6">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                          Đánh giá hiệu suất theo tiêu chí (Ngưỡng đạt: $
                          {(surveySettings?.passing_threshold ?? 3.5).toFixed(
                            1,
                          )}{" "}
                          / 5.0)
                        </CardTitle>
                        <CardDescription>
                          Tổng hợp kết quả đánh giá trung bình và trạng thái ĐẠT
                          / KHÔNG ĐẠT theo từng phần khảo sát
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {criteriaPerformance.map((c, idx) => (
                            <div
                              key={idx}
                              className="p-4 border border-slate-100 rounded-lg bg-slate-50/50 flex flex-col justify-between"
                            >
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                  Tiêu chí
                                </span>
                                <h4
                                  className="text-sm font-bold text-slate-800 line-clamp-1 mt-0.5"
                                  title={c.name}
                                >
                                  {c.name}
                                </h4>
                              </div>
                              <div className="flex items-end justify-between mt-4">
                                <div>
                                  <span className="text-2xl font-mono font-bold text-slate-800">
                                    {c.average.toFixed(2)}
                                  </span>
                                  <span className="text-xs text-slate-400">
                                    {" "}
                                    / 5.0
                                  </span>
                                </div>
                                <span
                                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                    c.status === "ĐẠT"
                                      ? "bg-green-100 text-green-800 border border-green-200"
                                      : "bg-red-100 text-red-800 border border-red-200"
                                  }`}
                                >
                                  {c.status}
                                </span>
                              </div>
                              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${c.status === "ĐẠT" ? "bg-green-500" : "bg-red-500"}`}
                                  style={{ width: `${(c.average / 5) * 100}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })()}

                {/* Individual Criteria Performance Matrix Table */}
                {(() => {
                  const likertQs =
                    dbQuestions?.filter((q) => q.type === "likert") || [];
                  const criteriaNames = Array.from(
                    new Set(
                      likertQs.map((q) => q.section_title || "Tiêu chí chung"),
                    ),
                  );
                  if (
                    criteriaNames.length === 0 ||
                    !filteredResps ||
                    filteredResps.length === 0
                  )
                    return null;
                  const threshold = surveySettings?.passing_threshold ?? 3.5;

                  return (
                    <Card className="border border-slate-200 mt-6 overflow-hidden bg-white shadow-sm">
                      <CardHeader className="pb-3 bg-slate-50/50 border-b">
                        <CardTitle className="text-sm font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                          Bảng tổng hợp điểm tiêu chí theo từng cán bộ nhân viên
                        </CardTitle>
                        <CardDescription>
                          Điểm số trung bình và trạng thái ĐẠT / KHÔNG ĐẠT của
                          từng người đối với mỗi tiêu chí (Ngưỡng đạt:{" "}
                          {threshold.toFixed(1)})
                        </CardDescription>
                      </CardHeader>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200">
                              <th
                                className="py-3 px-4 w-[180px] cursor-pointer hover:bg-slate-100 select-none group"
                                onClick={() => handleSort("name")}
                              >
                                Họ và tên {renderSortIndicator("name")}
                              </th>
                              <th
                                className="py-3 px-4 w-[130px] border-r cursor-pointer hover:bg-slate-100 select-none group"
                                onClick={() => handleSort("department")}
                              >
                                Phòng ban {renderSortIndicator("department")}
                              </th>
                              {criteriaNames.map((name, idx) => (
                                <th
                                  key={idx}
                                  className="py-3 px-4 border-r max-w-[200px] truncate"
                                  title={name}
                                >
                                  {name}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {sortedResps.map((r) => (
                              <tr key={r.id} className="hover:bg-slate-50/50">
                                <td className="py-2.5 px-4 font-semibold text-[var(--global-theme-primary,#0f1b3d)] truncate">
                                  {getRespondentName(r, dbQuestions)}
                                </td>
                                <td className="py-2.5 px-4 text-slate-600 border-r truncate">
                                  {getRespondentDept(r, dbQuestions) || "-"}
                                </td>
                                {criteriaNames.map((critName, idx) => {
                                  const qsInCriteria = likertQs.filter(
                                    (q) =>
                                      (q.section_title || "Tiêu chí chung") ===
                                      critName,
                                  );
                                  let sum = 0;
                                  let count = 0;
                                  qsInCriteria.forEach((q) => {
                                    const ans = getResponseAnswer(r, q.id || "", q.title);
                                    const val = parseInt(ans);
                                    if (!isNaN(val)) {
                                      sum += val;
                                      count++;
                                    }
                                  });
                                  const avg = count > 0 ? sum / count : 0;
                                  const customThreshold =
                                    surveySettings?.section_thresholds?.[
                                      critName
                                    ];
                                  const sectionThreshold =
                                    customThreshold !== undefined &&
                                    customThreshold !== null
                                      ? customThreshold
                                      : threshold;
                                  const isNegative =
                                    checkIsNegativeMetric(critName);
                                  const isPassed = isNegative
                                    ? avg <= sectionThreshold
                                    : avg >= sectionThreshold;
                                  const displayVal =
                                    count > 0 ? `${avg.toFixed(2)}` : "-";
                                  const cellBg =
                                    count > 0
                                      ? isPassed
                                        ? "bg-green-50 text-green-700"
                                        : "bg-red-50 text-red-700"
                                      : "";

                                  return (
                                    <td
                                      key={idx}
                                      className={`py-2.5 px-4 border-r font-semibold ${cellBg}`}
                                    >
                                      {count > 0 ? (
                                        <div className="flex items-center justify-between gap-2">
                                          <span>{displayVal}</span>
                                          <span
                                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                              isPassed
                                                ? "bg-green-100 text-green-800"
                                                : "bg-red-100 text-red-800"
                                            }`}
                                          >
                                            {isPassed ? "ĐẠT" : "K.ĐẠT"}
                                          </span>
                                        </div>
                                      ) : (
                                        "-"
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  );
                })()}

                {/* Analytical Charts for each question */}
                <h3 className="text-base font-bold text-[var(--global-theme-primary,#0f1b3d)] mt-6">
                  Phân tích chi tiết từng câu hỏi
                </h3>
                <div className="space-y-6">
                  {dbQuestions?.map((q, qIdx) => {
                    const stats = getQuestionAnalytics(q);
                    if (!stats) return null;

                    return (
                      <Card key={q.id} className="border border-slate-200">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                            {qIdx + 1}. {q.title}
                          </CardTitle>
                          {q.hint && (
                            <CardDescription>{q.hint}</CardDescription>
                          )}
                        </CardHeader>
                        <CardContent>
                          {/* Radio & Checkbox distributions */}
                          {(q.type === "radio" ||
                            q.type === "checkbox" ||
                            q.type === "select") &&
                            Array.isArray(stats) && (
                              <div className="mt-3 space-y-3.5">
                                {stats.map((item: any, itemIdx) => {
                                  const total = filteredResps.length;
                                  const percent =
                                    total > 0 ? (item.value / total) * 100 : 0;
                                  return (
                                    <div key={itemIdx} className="space-y-1.5">
                                      <div className="flex justify-between items-start text-xs font-semibold gap-4">
                                        <span className="text-slate-700 break-words">
                                          {item.name}
                                        </span>
                                        <span className="text-slate-500 font-mono shrink-0">
                                          {item.value} ({percent.toFixed(0)}%)
                                        </span>
                                      </div>
                                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                                        <div
                                          className="bg-[#3b6fa0] h-full rounded-full transition-all"
                                          style={{ width: `${percent}%` }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                          {/* Likert Scale ratings */}
                          {q.type === "likert" &&
                            (stats as any).average !== undefined && (
                              <div className="mt-2 space-y-4">
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-slate-500">
                                    Điểm số trung bình:
                                  </span>
                                  <span className="text-lg font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                                    {(stats as any).average.toFixed(2)} / 5
                                  </span>
                                </div>
                                <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                                  <div
                                    className="bg-[#3b6fa0] h-full rounded-full"
                                    style={{
                                      width: `${((stats as any).average / 5) * 100}%`,
                                    }}
                                  />
                                </div>
                                <div className="flex justify-between text-[10px] text-slate-400">
                                  <span>
                                    {q.options?.min_label || "Rất kém"}
                                  </span>
                                  <span>
                                    {q.options?.max_label || "Rất tốt"}
                                  </span>
                                </div>

                                {/* Sum Group by Score */}
                                <div className="grid grid-cols-5 gap-2 mt-4 pt-3 border-t border-slate-100 text-center">
                                  {[1, 2, 3, 4, 5].map((score) => {
                                    const count =
                                      (stats as any).distribution?.[score] || 0;
                                    const percent =
                                      (stats as any).totalCount > 0
                                        ? Math.round(
                                            (count /
                                              (stats as any).totalCount) *
                                              100,
                                          )
                                        : 0;
                                    return (
                                      <div
                                        key={score}
                                        className="p-2 bg-slate-50/50 rounded border border-slate-100 flex flex-col justify-between"
                                      >
                                        <div className="text-[10px] font-bold text-slate-500">
                                          {score} Sao
                                        </div>
                                        <div className="text-base font-mono font-bold text-slate-800 mt-1">
                                          {count}
                                        </div>
                                        <div className="text-[9px] text-slate-400 mt-0.5">
                                          {percent}%
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                          {/* NPS Breakdown */}
                          {q.type === "nps" &&
                            (stats as any).score !== undefined && (
                              <div className="mt-4 space-y-4">
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-slate-500">
                                    Điểm NPS:
                                  </span>
                                  <span className="text-lg font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                                    {(stats as any).score > 0
                                      ? `+${(stats as any).score}`
                                      : (stats as any).score}
                                  </span>
                                </div>
                                <div className="h-4 flex rounded overflow-hidden">
                                  <div
                                    className="bg-red-500 text-white text-[9px] flex items-center justify-center font-bold"
                                    style={{
                                      width: `${(stats as any).detractors}%`,
                                    }}
                                  >
                                    {(stats as any).detractors > 10 &&
                                      `Detractors: ${(stats as any).detractors}%`}
                                  </div>
                                  <div
                                    className="bg-yellow-500 text-white text-[9px] flex items-center justify-center font-bold"
                                    style={{
                                      width: `${(stats as any).passives}%`,
                                    }}
                                  >
                                    {(stats as any).passives > 10 &&
                                      `Passives: ${(stats as any).passives}%`}
                                  </div>
                                  <div
                                    className="bg-green-500 text-white text-[9px] flex items-center justify-center font-bold"
                                    style={{
                                      width: `${(stats as any).promoters}%`,
                                    }}
                                  >
                                    {(stats as any).promoters > 10 &&
                                      `Promoters: ${(stats as any).promoters}%`}
                                  </div>
                                </div>
                                <div className="flex justify-between text-[10px] text-slate-400">
                                  <span>
                                    {q.options?.min_label || "Chắc chắn không"}{" "}
                                    (0-6)
                                  </span>
                                  <span>Passives (7-8)</span>
                                  <span>
                                    {q.options?.max_label || "Chắc chắn có"}{" "}
                                    (9-10)
                                  </span>
                                </div>

                                {/* Sum Group by Score */}
                                <div className="grid grid-cols-11 gap-1 mt-4 pt-3 border-t border-slate-100 text-center">
                                  {Array.from({ length: 11 }, (_, i) => i).map(
                                    (score) => {
                                      const count =
                                        (stats as any).distribution?.[score] ||
                                        0;
                                      const percent =
                                        (stats as any).total > 0
                                          ? Math.round(
                                              (count / (stats as any).total) *
                                                100,
                                            )
                                          : 0;

                                      let colorClass =
                                        "bg-slate-50/50 border-slate-100 text-slate-600";
                                      if (count > 0) {
                                        if (score >= 9)
                                          colorClass =
                                            "bg-green-50 border-green-200 text-green-800 font-bold";
                                        else if (score >= 7)
                                          colorClass =
                                            "bg-yellow-50 border-yellow-200 text-yellow-800 font-bold";
                                        else
                                          colorClass =
                                            "bg-red-50 border-red-200 text-red-800 font-bold";
                                      }

                                      return (
                                        <div
                                          key={score}
                                          className={`p-1 border rounded flex flex-col justify-between min-h-[50px] ${colorClass}`}
                                        >
                                          <div className="text-[9px] opacity-70">
                                            {score}
                                          </div>
                                          <div className="text-sm font-mono mt-0.5">
                                            {count}
                                          </div>
                                          <div className="text-[8px] opacity-60 mt-0.5">
                                            {percent}%
                                          </div>
                                        </div>
                                      );
                                    },
                                  )}
                                </div>
                              </div>
                            )}

                          {/* Text/Paragraph responses */}
                          {(q.type === "text" || q.type === "paragraph") &&
                            Array.isArray(stats) && (
                              <div className="max-h-60 overflow-y-auto space-y-3 mt-2 divide-y divide-slate-100 pr-2">
                                {stats.map((fb: any, fbIdx: number) => (
                                  <div key={fbIdx} className="pt-3 first:pt-0">
                                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                                      <span className="font-bold text-[#1e3a5f]">
                                        {fb.name}
                                      </span>
                                      <span>{fb.dept}</span>
                                    </div>
                                    <p className="text-sm text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-100">
                                      {fb.text}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="text-center py-16 bg-white border border-slate-200 rounded-xl mt-4">
                <BarChart3 className="mx-auto h-12 w-12 text-slate-400 mb-3" />
                <h3 className="text-lg font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                  Chưa có phản hồi nào
                </h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
                  Khảo sát này chưa nhận được câu trả lời nào từ nhân viên. Hãy
                  chia sẻ đường dẫn khảo sát để bắt đầu thu thập dữ liệu.
                </p>
              </div>
            )}
          </TabsContent>

          {/* TAB 4: RESPONDENTS SPREADSHEET */}
          <TabsContent value="respondents" className="space-y-4 mt-4 flex-1">
            {loadingResponses ? (
              <div className="flex items-center justify-center h-48">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--global-theme-primary,#0f1b3d)] mr-2"></div>
                <span>Đang tải danh sách phản hồi...</span>
              </div>
            ) : responses && responses.length > 0 ? (
              <>
                {/* View Mode Toggle Card */}
                <div className="bg-white p-4 border border-slate-200 rounded-lg flex flex-wrap justify-between items-center gap-4 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-500">
                      Chế độ xem báo cáo:
                    </span>
                    <div className="flex bg-slate-100 p-1 rounded-md">
                      <button
                        onClick={() => setViewMode("summary")}
                        className={`px-3 py-1 text-xs font-semibold rounded transition-all ${viewMode === "summary" ? "bg-white text-[var(--global-theme-primary,#0f1b3d)] shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                      >
                        Tóm tắt điểm số
                      </button>
                      <button
                        onClick={() => setViewMode("pivot")}
                        className={`px-3 py-1 text-xs font-semibold rounded transition-all ${viewMode === "pivot" ? "bg-white text-[var(--global-theme-primary,#0f1b3d)] shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                      >
                        Bảng Pivot (Excel Matrix)
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-xs text-slate-500 font-mono">
                      Đang hiển thị:{" "}
                      <strong className="text-[var(--global-theme-primary,#0f1b3d)]">
                        {filteredResps.length}
                      </strong>{" "}
                      dòng x{" "}
                      <strong className="text-[var(--global-theme-primary,#0f1b3d)]">
                        {dbQuestions?.filter(
                          (q) => !isDuplicateQuestion(q.title),
                        ).length || 0}
                      </strong>{" "}
                      cột câu hỏi
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExportData}
                      className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 text-xs font-bold h-8"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 mr-1" />
                      Xuất Excel
                    </Button>
                  </div>
                </div>

                {viewMode === "pivot" ? (
                  <Card className="border border-slate-200 overflow-hidden bg-white shadow-sm">
                    <CardHeader className="pb-3 bg-slate-50/50 border-b">
                      <CardTitle className="text-sm font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                        Ma trận kết quả khảo sát (Pivot Table)
                      </CardTitle>
                      <CardDescription>
                        Bảng tổng hợp đa chiều: Dòng là từng Người khảo sát, Cột
                        là Nội dung câu hỏi. Tế bào hiển thị kết quả trả lời chi
                        tiết. Cuộn ngang để xem tất cả câu hỏi.
                      </CardDescription>
                    </CardHeader>
                    <div className="overflow-x-auto max-h-[650px] overflow-y-auto">
                      <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
                        <thead>
                          <tr className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 sticky top-0 z-20">
                            <th
                              className="py-3 px-4 w-[160px] sticky left-0 bg-slate-50 z-30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] border-r cursor-pointer hover:bg-slate-100 select-none group"
                              onClick={() => handleSort("name")}
                            >
                              Họ và tên {renderSortIndicator("name")}
                            </th>
                            <th
                              className="py-3 px-4 w-[130px] sticky left-[160px] bg-slate-50 z-30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] border-r cursor-pointer hover:bg-slate-100 select-none group"
                              onClick={() => handleSort("department")}
                            >
                              Phòng ban {renderSortIndicator("department")}
                            </th>
                            <th
                              className="py-3 px-4 w-[180px] border-r cursor-pointer hover:bg-slate-100 select-none group"
                              onClick={() => handleSort("email")}
                            >
                              Email {renderSortIndicator("email")}
                            </th>
                            <th
                              className="py-3 px-4 w-[120px] border-r cursor-pointer hover:bg-slate-100 select-none group"
                              onClick={() => handleSort("phone")}
                            >
                              Số điện thoại {renderSortIndicator("phone")}
                            </th>
                            {(
                              dbQuestions?.filter(
                                (q) => !isDuplicateQuestion(q.title),
                              ) || []
                            ).map((q, idx) => (
                              <th
                                key={q.id}
                                className="py-3 px-3 w-[220px] border-r text-xs font-semibold lowercase first-letter:uppercase truncate cursor-pointer hover:bg-slate-100 select-none group"
                                onClick={() => handleSort(q.id || "")}
                                title={`Câu hỏi ${idx + 1}: ${q.title}`}
                              >
                                Q{idx + 1}: {q.title} {renderSortIndicator(q.id || "")}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {sortedResps.map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50/50">
                              {/* Sticky frozen pane columns */}
                              <td
                                className="py-2.5 px-4 font-semibold text-[var(--global-theme-primary,#0f1b3d)] sticky left-0 bg-white z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] truncate border-r cursor-pointer hover:underline hover:text-blue-600"
                                onClick={() => setSelectedResponse(r)}
                                title="Click để xem chi tiết phiếu câu hỏi"
                              >
                                {getRespondentName(r, dbQuestions)}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600 sticky left-[160px] bg-white z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] truncate border-r">
                                {getRespondentDept(r, dbQuestions) || "-"}
                              </td>
                              <td className="py-2.5 px-4 text-slate-500 font-mono truncate border-r">
                                {r.email || "-"}
                              </td>
                              <td className="py-2.5 px-4 text-slate-500 font-mono truncate border-r">
                                {r.phone || "-"}
                              </td>

                              {/* Dynamic survey questions answers */}
                              {(
                                dbQuestions?.filter(
                                  (q) => !isDuplicateQuestion(q.title),
                                ) || []
                              ).map((q) => {
                                const ans = getResponseAnswer(r, q.id || "", q.title);
                                let displayVal = "-";
                                let cellBg = "";

                                if (ans !== undefined && ans !== null) {
                                  displayVal = Array.isArray(ans)
                                    ? ans.join(", ")
                                    : ans.toString();
                                }

                                // Excel style conditional formatting for Likert and NPS scores
                                if (q.type === "likert" || q.type === "nps") {
                                  const num = parseInt(displayVal);
                                  if (!isNaN(num)) {
                                    if (q.type === "likert") {
                                      const isNegative =
                                        checkIsNegativeMetric(q.title) ||
                                        checkIsNegativeMetric(
                                          q.section_title || "",
                                        );
                                      if (isNegative) {
                                        if (num <= 2)
                                          cellBg =
                                            "bg-green-50 text-green-700 font-semibold";
                                        else if (num >= 4)
                                          cellBg =
                                            "bg-red-50 text-red-700 font-semibold";
                                        else
                                          cellBg =
                                            "bg-yellow-50 text-yellow-700 font-semibold";
                                      } else {
                                        if (num >= 4)
                                          cellBg =
                                            "bg-green-50 text-green-700 font-semibold";
                                        else if (num <= 2)
                                          cellBg =
                                            "bg-red-50 text-red-700 font-semibold";
                                        else
                                          cellBg =
                                            "bg-yellow-50 text-yellow-700 font-semibold";
                                      }
                                    } else {
                                      if (num >= 9)
                                        cellBg =
                                          "bg-green-50 text-green-700 font-semibold";
                                      else if (num <= 6)
                                        cellBg =
                                          "bg-red-50 text-red-700 font-semibold";
                                      else
                                        cellBg =
                                          "bg-yellow-50 text-yellow-700 font-semibold";
                                    }
                                  }
                                }

                                return (
                                  <td
                                    key={q.id}
                                    className={`py-2.5 px-3 border-r truncate text-slate-700 ${cellBg}`}
                                    title={displayVal}
                                    style={{
                                      width: "220px",
                                      maxWidth: "220px",
                                    }}
                                  >
                                    {displayVal}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                ) : (
                  <Card className="border border-slate-200 overflow-hidden bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-sm font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                        Danh sách phản hồi chi tiết
                      </CardTitle>
                      <CardDescription>
                        Xem chi tiết từng phiếu khảo sát và điểm tổng hợp tương
                        ứng
                      </CardDescription>
                    </CardHeader>
                    <div className="overflow-x-auto max-h-[650px] overflow-y-auto">
                      <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
                        <thead>
                          <tr className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 sticky top-0 z-20">
                            <th className="py-3 px-4 w-[60px] text-center border-r">
                              STT
                            </th>
                            {(dbQuestions || []).map((q, idx) => (
                              <th
                                key={q.id}
                                className="py-3 px-4 w-[200px] border-r text-[10px] font-bold uppercase truncate cursor-pointer hover:bg-slate-100 select-none group"
                                onClick={() => handleSort(q.id || "")}
                                title={`Câu hỏi ${idx + 1}: ${q.title}`}
                              >
                                {q.title} {renderSortIndicator(q.id || "")}
                              </th>
                            ))}
                            <th
                              className="py-3 px-4 w-[160px] border-r cursor-pointer hover:bg-slate-100 select-none group"
                              onClick={() => handleSort("email")}
                            >
                              Email {renderSortIndicator("email")}
                            </th>
                            <th
                              className="py-3 px-4 w-[125px] border-r cursor-pointer hover:bg-slate-100 select-none group"
                              onClick={() => handleSort("phone")}
                            >
                              Số điện thoại {renderSortIndicator("phone")}
                            </th>
                            {dbQuestions?.some((q) => q.type === "likert") && (
                              <th
                                className="py-3 px-4 w-[150px] border-r cursor-pointer hover:bg-slate-100 select-none group"
                                onClick={() => handleSort("likert_score")}
                              >
                                Điểm số (Likert) {renderSortIndicator("likert_score")}
                              </th>
                            )}
                            <th
                              className="py-3 px-4 w-[140px] border-r cursor-pointer hover:bg-slate-100 select-none group"
                              onClick={() => handleSort("submitted_at")}
                            >
                              Thời gian gửi {renderSortIndicator("submitted_at")}
                            </th>
                            <th className="py-3 px-4 w-[100px] text-right sticky right-0 bg-slate-50 z-10 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                              Thao tác
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {sortedResps.map((r, rowIdx) => {
                            // Calculate Likert score
                            const likertQs =
                              dbQuestions?.filter((q) => q.type === "likert") ||
                              [];
                            let sum = 0;
                            let count = 0;
                            likertQs.forEach((q) => {
                              const ans = getResponseAnswer(r, q.id || "", q.title);
                              const val = parseInt(ans);
                              if (!isNaN(val)) {
                                sum += val;
                                count++;
                              }
                            });
                            const totalPossible = count * 5;
                            const scoreDisplay =
                              count > 0
                                ? `${sum}/${totalPossible} (TB: ${(sum / count).toFixed(2)}/5)`
                                : "-";

                            return (
                              <tr key={r.id} className="hover:bg-slate-50/50">
                                <td className="py-2.5 px-4 font-mono text-center border-r text-slate-500">
                                  {rowIdx + 1}
                                </td>
                                {(dbQuestions || []).map((q) => {
                                  const val = getResponseAnswer(r, q.id || "", q.title);
                                  let displayVal = "-";
                                  if (val !== undefined && val !== null) {
                                    displayVal = Array.isArray(val)
                                      ? val.join(", ")
                                      : String(val);
                                  }
                                  return (
                                    <td
                                      key={q.id}
                                      className="py-2.5 px-4 border-r truncate text-slate-600"
                                      title={displayVal}
                                    >
                                      {displayVal}
                                    </td>
                                  );
                                })}
                                <td className="py-2.5 px-4 border-r text-slate-600 font-mono">
                                  {r.email || "-"}
                                </td>
                                <td className="py-2.5 px-4 border-r text-slate-600 font-mono">
                                  {r.phone || "-"}
                                </td>
                                {dbQuestions?.some((q) => q.type === "likert") && (
                                  <td className="py-2.5 px-4 border-r font-mono font-bold text-slate-700">
                                    {scoreDisplay}
                                  </td>
                                )}
                                <td className="py-2.5 px-4 border-r text-slate-500 font-mono">
                                  {new Date(r.submitted_at).toLocaleString(
                                    "vi-VN",
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-right sticky right-0 bg-white hover:bg-slate-50/50 z-10 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)] flex items-center justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                    onClick={() => setSelectedResponse(r)}
                                    title="Xem chi tiết câu trả lời"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => {
                                      if (
                                        confirm(
                                          "Bạn có chắc chắn muốn xóa phản hồi này?",
                                        )
                                      ) {
                                        deleteResponseMutation.mutate(r.id);
                                      }
                                    }}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                )}
              </>
            ) : (
              <div className="text-center py-16 bg-white border border-slate-200 rounded-xl mt-4">
                <BarChart3 className="mx-auto h-12 w-12 text-slate-400 mb-3" />
                <h3 className="text-lg font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                  Chưa có phản hồi nào
                </h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
                  Khảo sát này chưa nhận được câu trả lời nào từ nhân viên.
                </p>
              </div>
            )}
          </TabsContent>

          {/* TAB 5: AI INSIGHTS & REPORT */}
          <TabsContent value="ai_insights" className="space-y-6 mt-4 flex-1">
            {isGeneratingAiReport ? (
              <Card className="border border-slate-200 py-16 text-center bg-white shadow-sm flex flex-col items-center justify-center min-h-[350px]">
                <Loader2 className="h-12 w-12 text-[#0f1b3d] animate-spin mb-4" />
                <h3 className="text-lg font-bold text-[#0f1b3d]">
                  Chuyên gia AI đang phân tích dữ liệu...
                </h3>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <span className="inline-block w-2.5 h-2.5 bg-yellow-500 rounded-full animate-ping" />
                  <p className="text-sm font-medium text-slate-500 animate-pulse">
                    {aiStep}
                  </p>
                </div>
              </Card>
            ) : !responses || responses.length === 0 ? (
              <div className="text-center py-16 bg-white border border-slate-200 rounded-xl mt-4">
                <Brain className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                <h3 className="text-lg font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                  Chưa đủ dữ liệu để phân tích AI
                </h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
                  Cần có ít nhất 1 phiếu phản hồi khảo sát được gửi lên để kích
                  hoạt tính năng phân tích và lập báo cáo insight tự động.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* AI Configuration Status Panel */}
                {!aiReport && (
                  <Card className="border border-slate-200 shadow-sm bg-white overflow-hidden">
                    <CardHeader className="pb-4 bg-slate-50/50 border-b">
                      <div className="flex items-center gap-2">
                        <Brain className="w-5 h-5 text-[var(--global-theme-primary,#0f1b3d)]" />
                        <CardTitle className="text-base font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                          Hệ thống phân tích & Lập báo cáo tự động bằng AI
                        </CardTitle>
                      </div>
                      <CardDescription className="mt-1">
                        Hệ thống sẽ tổng hợp số liệu định lượng (Likert, NPS),
                        phân loại ý kiến đóng góp định tính của toàn bộ người
                        khảo sát để đưa ra các insight chìa khóa và đề xuất
                        quyết định hành động khách quan.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-6">
                      {/* API Key configuration info if missing */}
                      {!systemGeminiKey && (
                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-3">
                          <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                            Cấu hình API Key (Tạm thời)
                          </h4>
                          <p className="text-xs text-amber-700">
                            Chưa tìm thấy Gemini API Key trong hệ thống. Để thực
                            hiện phân tích ngay, vui lòng dán Gemini API Key của
                            bạn vào bên dưới:
                          </p>
                          <Input
                            type="password"
                            placeholder="AIzaSy..."
                            value={customApiKey}
                            onChange={(e) => setCustomApiKey(e.target.value)}
                            className="bg-white border-amber-300 text-slate-800 text-xs"
                          />
                          <p className="text-[10px] text-amber-600">
                            * Lưu ý: API Key dán tạm thời này chỉ được lưu trữ
                            trong bộ nhớ tạm của trình duyệt hiện tại và sẽ
                            không bị lưu lại trong cơ sở dữ liệu.
                          </p>
                        </div>
                      )}

                      <div className="flex flex-col items-center justify-center py-8 bg-slate-50/50 border border-dashed rounded-lg">
                        <Sparkles className="w-12 h-12 text-yellow-600 mb-3 animate-pulse" />
                        <h4 className="font-bold text-slate-800 text-sm">
                          Phân tích sẵn sàng cho {responses.length} phản hồi
                        </h4>
                        <p className="text-xs text-slate-500 max-w-md text-center mt-1.5 mb-6">
                          Dữ liệu khảo sát bao gồm {dbQuestions?.length || 0}{" "}
                          cột câu hỏi và các phản hồi tự do sẽ được mã hóa và
                          chuyển sang mô hình chuyên gia AI để lập báo cáo.
                        </p>
                        <Button
                          onClick={handleGenerateAiReport}
                          className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm px-6 py-2 shadow-md flex items-center gap-2"
                        >
                          <Brain className="w-4 h-4" />
                          Bắt đầu phân tích & Đề xuất Insight
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* AI Analysis Report Card */}
                {aiReport && (
                  <Card className="border border-slate-200 shadow-md bg-white overflow-hidden">
                    <CardHeader className="pb-4 bg-slate-50/50 border-b flex flex-row flex-wrap justify-between items-center gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Brain className="w-5 h-5 text-[var(--global-theme-primary,#0f1b3d)]" />
                          <CardTitle className="text-base font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                            Báo cáo Phân tích Khảo sát & Insight Đề xuất Quyết
                            định
                          </CardTitle>
                        </div>
                        <CardDescription className="text-xs">
                          Báo cáo được chuyên gia AI lập lúc:{" "}
                          {new Date(aiReport.generated_at).toLocaleString(
                            "vi-VN",
                          )}
                        </CardDescription>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(aiReport.content);
                            toast.success(
                              "Đã sao chép nội dung báo cáo AI vào bộ nhớ tạm!",
                            );
                          }}
                          className="border-slate-200 text-slate-700 hover:bg-slate-50 text-xs"
                        >
                          <Copy className="w-3.5 h-3.5 mr-1" />
                          Sao chép báo cáo
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const printWin = window.open("", "_blank");
                            if (printWin) {
                              printWin.document.write(`
                                <html>
                                  <head>
                                    <title>Báo cáo Phân tích AI - ${surveyTitle}</title>
                                    <style>
                                      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; padding: 40px; color: #334155; }
                                      h1, h2, h3, h4 { color: #0f1b3d; }
                                      h1 { border-bottom: 2px solid #0f1b3d; padding-bottom: 8px; }
                                      h2 { border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-top: 30px; }
                                      ul, ol { padding-left: 20px; }
                                      blockquote { border-left: 4px solid #f59e0b; padding-left: 16px; font-style: italic; color: #475569; background-color: #f8fafc; padding: 12px; margin: 16px 0; }
                                      strong { color: #0f1b3d; }
                                      .meta { font-size: 12px; color: #64748b; margin-bottom: 30px; }
                                    </style>
                                  </head>
                                  <body>
                                    <h1>Báo cáo Phân tích Khảo sát: ${surveyTitle}</h1>
                                    <div class="meta">Được khởi tạo tự động bằng AI vào lúc: ${new Date(aiReport.generated_at).toLocaleString("vi-VN")}</div>
                                    <div>${aiReport.content.replace(/\\n/g, "<br>").replace(/\\*\\*(.*?)\\*\\*/g, "<strong>$1</strong>")}</div>
                                    <script>window.print();</script>
                                  </body>
                                </html>
                              `);
                              printWin.document.close();
                            }
                          }}
                          className="border-slate-200 text-slate-700 hover:bg-slate-50 text-xs"
                        >
                          <FileText className="w-3.5 h-3.5 mr-1 text-red-600" />
                          Xuất Bản In / PDF
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleGenerateAiReport}
                          className="border-slate-200 text-yellow-700 hover:bg-amber-50 text-xs font-semibold"
                        >
                          <Sparkles
                            className="w-3.5 h-3.5 mr-1 text-yellow-600 animate-spin"
                            style={{ animationDuration: "3s" }}
                          />
                          Phân tích lại
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6 md:p-8 bg-slate-50/20 max-h-[70vh] overflow-y-auto border-b">
                      {renderMarkdown(aiReport.content)}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* HIDDEN PRINTABLE EXECUTIVE REPORT */}
      <div
        id="survey-pdf-report-root"
        style={{
          display: "none",
          width: "900px",
          backgroundColor: "#ffffff",
          color: "#0f1b3d",
          padding: "50px 60px",
          fontFamily:
            "'DM Sans', 'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Header Block */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "3px solid #0f1b3d",
            paddingBottom: "20px",
          }}
        >
          <div>
            <img
              src="/logo-ktt-do.png"
              alt="Kiên Thành Tín Logo"
              style={{ height: "45px", objectFit: "contain" }}
            />
          </div>
          <div style={{ textAlign: "right" }}>
            <span
              style={{
                fontSize: "10px",
                fontWeight: "bold",
                letterSpacing: "0.1em",
                color: "#c9a84c",
                textTransform: "uppercase",
              }}
            >
              Báo cáo nội bộ
            </span>
            <div
              style={{ fontSize: "11px", color: "#555555", marginTop: "4px" }}
            >
              Ngày xuất: {new Date().toLocaleDateString("vi-VN")}
            </div>
          </div>
        </div>

        {/* Report Title */}
        <div
          style={{
            marginTop: "40px",
            marginBottom: "30px",
            textAlign: "center",
          }}
        >
          <h1
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: "26px",
              fontWeight: "bold",
              textTransform: "uppercase",
              color: "#0f1b3d",
              margin: 0,
            }}
          >
            Báo cáo tổng hợp kết quả khảo sát
          </h1>
          <p
            style={{
              fontSize: "16px",
              fontWeight: "600",
              color: "#3b6fa0",
              marginTop: "8px",
              marginBottom: 0,
            }}
          >
            {surveyTitle || "Khảo sát ý kiến nhân viên"}
          </p>
          <div
            style={{
              width: "80px",
              height: "4px",
              backgroundColor: "#c9a84c",
              margin: "15px auto 0 auto",
              borderRadius: "2px",
            }}
          ></div>
        </div>

        {/* Survey Info Summary Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr",
            gap: "30px",
            backgroundColor: "#f8fafc",
            padding: "25px",
            borderRadius: "8px",
            border: "1px solid #e2e8f0",
            marginBottom: "30px",
          }}
        >
          <div>
            <h3
              style={{
                fontSize: "13px",
                fontWeight: "bold",
                color: "#1e3a5f",
                textTransform: "uppercase",
                margin: "0 0 10px 0",
              }}
            >
              Mô tả cuộc khảo sát
            </h3>
            <p
              style={{
                fontSize: "13px",
                color: "#475569",
                lineHeight: "1.6",
                margin: 0,
              }}
            >
              {surveyDesc || "Chưa có mô tả chi tiết."}
            </p>
          </div>
          <div
            style={{
              borderLeft: "1px solid #cbd5e1",
              paddingLeft: "25px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div>
              <span
                style={{ fontSize: "11px", color: "#64748b", display: "block" }}
              >
                Phân loại:
              </span>
              <strong style={{ fontSize: "13px", color: "#0f1b3d" }}>
                {getSurveyTypeLabel(surveySettings.survey_type)}
              </strong>
            </div>
            <div>
              <span
                style={{ fontSize: "11px", color: "#64748b", display: "block" }}
              >
                Tổng số phản hồi:
              </span>
              <strong style={{ fontSize: "13px", color: "#0f1b3d" }}>
                {filteredResps.length} nhân viên
              </strong>
            </div>
            <div>
              <span
                style={{ fontSize: "11px", color: "#64748b", display: "block" }}
              >
                Ngưỡng đạt tiêu chí:
              </span>
              <strong style={{ fontSize: "13px", color: "#0f1b3d" }}>
                {(surveySettings.passing_threshold ?? 3.5).toFixed(1)} / 5.0
              </strong>
            </div>
          </div>
        </div>

        {/* Section 1: KPI Summary */}
        <div style={{ marginBottom: "40px" }}>
          <h2
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: "16px",
              fontWeight: "bold",
              textTransform: "uppercase",
              color: "#0f1b3d",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "8px",
              marginBottom: "15px",
            }}
          >
            1. Đánh giá hiệu suất theo tiêu chí (KPIs)
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "15px",
            }}
          >
            {getCriteriaPerformance().map((c, idx) => (
              <div
                key={idx}
                style={{
                  padding: "15px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "6px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  backgroundColor: "#fafbfc",
                }}
              >
                <div>
                  <h4
                    style={{
                      fontSize: "13px",
                      fontWeight: "bold",
                      color: "#334155",
                      margin: 0,
                    }}
                  >
                    {c.name}
                  </h4>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                    marginTop: "15px",
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: "18px",
                        fontWeight: "bold",
                        color: "#0f1b3d",
                      }}
                    >
                      {c.average.toFixed(2)}
                    </span>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      {" "}
                      / 5.0
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: "bold",
                      padding: "3px 8px",
                      borderRadius: "12px",
                      backgroundColor:
                        c.status === "ĐẠT" ? "#dcfce7" : "#fee2e2",
                      color: c.status === "ĐẠT" ? "#15803d" : "#b91c1c",
                      border: `1px solid ${c.status === "ĐẠT" ? "#bbf7d0" : "#fecaca"}`,
                    }}
                  >
                    {c.status}
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: "4px",
                    backgroundColor: "#e2e8f0",
                    borderRadius: "2px",
                    overflow: "hidden",
                    marginTop: "8px",
                  }}
                >
                  <div
                    style={{
                      width: `${(c.average / 5) * 100}%`,
                      height: "100%",
                      backgroundColor:
                        c.status === "ĐẠT" ? "#22c55e" : "#ef4444",
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Detailed Questions Breakdown */}
        <div style={{ marginBottom: "40px" }}>
          <h2
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: "16px",
              fontWeight: "bold",
              textTransform: "uppercase",
              color: "#0f1b3d",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "8px",
              marginBottom: "20px",
            }}
          >
            2. Kết quả chi tiết từng câu hỏi đánh giá
          </h2>
          <div
            style={{ display: "flex", flexDirection: "column", gap: "25px" }}
          >
            {dbQuestions
              ?.filter(
                (q) =>
                  q.type === "likert" ||
                  q.type === "nps" ||
                  q.type === "radio" ||
                  q.type === "checkbox" ||
                  q.type === "select",
              )
              .map((q, qIdx) => {
                const stats = getQuestionAnalytics(q) as any;
                if (!stats) return null;

                return (
                  <div
                    key={q.id}
                    style={{
                      padding: "15px 20px",
                      border: "1px solid #e2e8f0",
                      borderRadius: "6px",
                    }}
                  >
                    <h4
                      style={{
                        fontSize: "13px",
                        fontWeight: "bold",
                        color: "#0f1b3d",
                        margin: "0 0 12px 0",
                      }}
                    >
                      {qIdx + 1}. {q.title}
                    </h4>

                    {/* Likert rendering */}
                    {q.type === "likert" && (
                      <div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "5px",
                          }}
                        >
                          <span style={{ fontSize: "11px", color: "#64748b" }}>
                            Điểm trung bình:
                          </span>
                          <strong
                            style={{ fontSize: "14px", color: "#0f1b3d" }}
                          >
                            {stats.average.toFixed(2)} / 5.0
                          </strong>
                        </div>
                        <div
                          style={{
                            width: "100%",
                            height: "5px",
                            backgroundColor: "#e2e8f0",
                            borderRadius: "3px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${(stats.average / 5) * 100}%`,
                              height: "100%",
                              backgroundColor: "#3b6fa0",
                            }}
                          ></div>
                        </div>
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(5, 1fr)",
                            gap: "10px",
                            marginTop: "15px",
                          }}
                        >
                          {[1, 2, 3, 4, 5].map((score) => {
                            const count = stats.distribution?.[score] || 0;
                            const pct =
                              stats.totalCount > 0
                                ? Math.round((count / stats.totalCount) * 100)
                                : 0;
                            return (
                              <div
                                key={score}
                                style={{
                                  textAlign: "center",
                                  padding: "8px",
                                  backgroundColor: "#f8fafc",
                                  border: "1px solid #e2e8f0",
                                  borderRadius: "4px",
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: "10px",
                                    color: "#64748b",
                                    fontWeight: "bold",
                                  }}
                                >
                                  {score} Sao
                                </div>
                                <div
                                  style={{
                                    fontSize: "14px",
                                    fontWeight: "bold",
                                    color: "#0f1b3d",
                                    marginTop: "4px",
                                  }}
                                >
                                  {count}
                                </div>
                                <div
                                  style={{ fontSize: "9px", color: "#94a3b8" }}
                                >
                                  {pct}%
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* NPS rendering */}
                    {q.type === "nps" && (
                      <div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "8px",
                          }}
                        >
                          <span style={{ fontSize: "11px", color: "#64748b" }}>
                            Chỉ số giới thiệu (NPS):
                          </span>
                          <strong
                            style={{ fontSize: "15px", color: "#0f1b3d" }}
                          >
                            {stats.score > 0 ? `+${stats.score}` : stats.score}
                          </strong>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            marginTop: "12px",
                          }}
                        >
                          {Object.entries(stats.distribution).map(
                            ([score, count]: [string, any]) => {
                              const numScore = parseInt(score);
                              const pct =
                                stats.total > 0
                                  ? Math.round((count / stats.total) * 100)
                                  : 0;
                              let bg = "#f8fafc";
                              let border = "#e2e8f0";
                              if (count > 0) {
                                if (numScore >= 9) {
                                  bg = "#dcfce7";
                                  border = "#bbf7d0";
                                } else if (numScore >= 7) {
                                  bg = "#fef9c3";
                                  border = "#fef08a";
                                } else {
                                  bg = "#fee2e2";
                                  border = "#fecaca";
                                }
                              }
                              return (
                                <div
                                  key={score}
                                  style={{
                                    flex: 1,
                                    textAlign: "center",
                                    padding: "4px",
                                    backgroundColor: bg,
                                    border: `1px solid ${border}`,
                                    borderRadius: "4px",
                                  }}
                                >
                                  <div
                                    style={{
                                      fontSize: "9px",
                                      color: "#475569",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    {score}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "11px",
                                      fontWeight: "bold",
                                      color: "#0f1b3d",
                                    }}
                                  >
                                    {count}
                                  </div>
                                </div>
                              );
                            },
                          )}
                        </div>
                      </div>
                    )}

                    {/* Radio / Checkbox / Select rendering */}
                    {(q.type === "radio" ||
                      q.type === "checkbox" ||
                      q.type === "select") && (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        {Array.isArray(stats) &&
                          stats.map((item: any, itemIdx: number) => {
                            const total = stats.reduce(
                              (acc: number, curr: any) => acc + curr.value,
                              0,
                            );
                            const pct =
                              total > 0
                                ? Math.round((item.value / total) * 100)
                                : 0;
                            return (
                              <div key={itemIdx}>
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    fontSize: "11px",
                                    color: "#475569",
                                    marginBottom: "3px",
                                  }}
                                >
                                  <span>{item.name}</span>
                                  <strong>
                                    {item.value} ({pct}%)
                                  </strong>
                                </div>
                                <div
                                  style={{
                                    width: "100%",
                                    height: "5px",
                                    backgroundColor: "#e2e8f0",
                                    borderRadius: "2.5px",
                                    overflow: "hidden",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: `${pct}%`,
                                      height: "100%",
                                      backgroundColor: "#3b6fa0",
                                    }}
                                  ></div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>

        {/* Section 3: Text Comments / Feedback */}
        <div>
          <h2
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: "16px",
              fontWeight: "bold",
              textTransform: "uppercase",
              color: "#0f1b3d",
              borderBottom: "1px solid #e2e8f0",
              paddingBottom: "8px",
              marginBottom: "15px",
            }}
          >
            3. Ý kiến đóng góp & đề xuất của cán bộ nhân viên
          </h2>
          <div
            style={{ display: "flex", flexDirection: "column", gap: "15px" }}
          >
            {dbQuestions
              ?.filter((q) => q.type === "text" || q.type === "paragraph")
              .slice(0, 3)
              .map((q, qIdx) => {
                const comments = getQuestionAnalytics(q) as any[];
                if (!comments || comments.length === 0) return null;

                return (
                  <div
                    key={q.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "6px",
                      padding: "15px",
                    }}
                  >
                    <h4
                      style={{
                        fontSize: "12px",
                        fontWeight: "bold",
                        color: "#1e3a5f",
                        textTransform: "uppercase",
                        margin: "0 0 10px 0",
                      }}
                    >
                      {q.title}
                    </h4>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      {comments.map((c, cIdx) => (
                        <div
                          key={cIdx}
                          style={{
                            padding: "10px",
                            backgroundColor: "#f8fafc",
                            borderLeft: "3px solid #c9a84c",
                            borderRadius: "0 4px 4px 0",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "10px",
                              color: "#64748b",
                              marginBottom: "4px",
                            }}
                          >
                            <strong>{c.name}</strong>
                            <span>{c.dept || "Chưa phân bộ phận"}</span>
                          </div>
                          <p
                            style={{
                              fontSize: "12px",
                              color: "#334155",
                              margin: 0,
                              lineHeight: "1.5",
                            }}
                          >
                            {c.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Footer Page Signatures */}
        <div
          style={{
            marginTop: "60px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "40px",
            textAlign: "center",
            fontSize: "13px",
          }}
        >
          <div>
            <span style={{ fontStyle: "italic", color: "#64748b" }}>
              Người lập báo cáo
            </span>
            <div style={{ height: "60px" }}></div>
            <strong style={{ color: "#0f1b3d", display: "block" }}>
              Bộ phận IT / Nhân sự
            </strong>
          </div>
          <div>
            <span style={{ fontStyle: "italic", color: "#64748b" }}>
              Ban Giám Đốc phê duyệt
            </span>
            <div style={{ height: "60px" }}></div>
            <strong style={{ color: "#0f1b3d", display: "block" }}>
              Kiên Thành Tín BOD
            </strong>
          </div>
        </div>
      </div>

      {/* RESPONSE DETAILS MODAL */}
      {selectedResponse && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[99999] p-4 transition-all">
          <Card className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white border border-slate-200 shadow-2xl rounded-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <CardHeader className="bg-slate-50/50 border-b pb-4 flex flex-row justify-between items-center">
              <div>
                <CardTitle className="text-base font-bold text-[var(--global-theme-primary,#0f1b3d)]">
                  Chi tiết phiếu khảo sát của nhân viên
                </CardTitle>
                <CardDescription className="text-xs">
                  Gửi lúc:{" "}
                  {new Date(selectedResponse.submitted_at).toLocaleString(
                    "vi-VN",
                  )}
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-slate-500 hover:text-slate-800"
                onClick={() => setSelectedResponse(null)}
              >
                ✕
              </Button>
            </CardHeader>

            <CardContent className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Respondent info details */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-100 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Họ và tên nhân viên:
                  </span>
                  <strong className="text-slate-800 text-sm">
                    {selectedResponse.respondent_info.name || "Nặc danh"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Bộ phận / Nhóm công tác:
                  </span>
                  <strong className="text-slate-800 text-sm">
                    {selectedResponse.respondent_info.department || "-"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Địa chỉ Email:
                  </span>
                  <span className="font-mono text-slate-700">
                    {selectedResponse.email || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Số điện thoại:
                  </span>
                  <span className="font-mono text-slate-700">
                    {selectedResponse.phone || "-"}
                  </span>
                </div>
              </div>

              {/* Answers List */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Câu trả lời chi tiết
                </h3>
                <div className="divide-y divide-slate-100">
                  {dbQuestions?.map((q, idx) => {
                    const ans = getResponseAnswer(selectedResponse, q.id || "", q.title);
                    let displayVal = "-";
                    if (ans !== undefined && ans !== null) {
                      displayVal = Array.isArray(ans)
                        ? ans.join(", ")
                        : ans.toString();
                    }

                    return (
                      <div key={q.id} className="py-3.5 first:pt-0">
                        <div className="text-xs font-semibold text-slate-800 mb-1.5 flex items-start gap-1">
                          <span className="text-slate-400 font-mono">
                            Q{idx + 1}:
                          </span>
                          <span>{q.title}</span>
                        </div>

                        <div className="pl-6">
                          {q.type === "likert" && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-[#3b6fa0]">
                                {displayVal} Sao
                              </span>
                              <div className="flex text-amber-400 text-xs">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <span key={i}>
                                    {i < parseInt(displayVal) ? "★" : "☆"}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {q.type === "nps" && (
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-mono font-bold rounded text-xs">
                                NPS: {displayVal} / 10
                              </span>
                              <span className="text-xs text-slate-500">
                                {parseInt(displayVal) >= 9
                                  ? "(Promoter)"
                                  : parseInt(displayVal) >= 7
                                    ? "(Passive)"
                                    : "(Detractor)"}
                              </span>
                            </div>
                          )}

                          {q.type !== "likert" && q.type !== "nps" && (
                            <p className="text-slate-600 text-sm whitespace-pre-wrap leading-relaxed font-sans italic bg-slate-50/30 p-2.5 rounded border border-slate-100/50">
                              {displayVal}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>

            <div className="bg-slate-50 p-4 border-t flex justify-end">
              <Button
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={() => setSelectedResponse(null)}
              >
                Đóng chi tiết
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default SurveyBuilder;

// --- CUSTOM LIGHTWEIGHT MARKDOWN PARSER FOR AI REPORTS ---
const renderMarkdown = (text: string) => {
  if (!text) return null;
  const lines = text.split("\n");
  return (
    <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
      {lines.map((line, idx) => {
        let cleanLine = line.trim();
        if (!cleanLine) return <div key={idx} className="h-2" />;

        // Header 3
        if (cleanLine.startsWith("### ")) {
          return (
            <h4
              key={idx}
              className="text-sm font-bold text-[#0f1b3d] mt-5 mb-2 border-b pb-1 flex items-center gap-1.5"
            >
              {parseBold(cleanLine.substring(4))}
            </h4>
          );
        }
        // Header 2
        if (cleanLine.startsWith("## ")) {
          return (
            <h3
              key={idx}
              className="text-base font-bold text-[#0f1b3d] mt-6 mb-3 border-b pb-1 flex items-center gap-2"
            >
              {parseBold(cleanLine.substring(3))}
            </h3>
          );
        }
        // Header 1
        if (cleanLine.startsWith("# ")) {
          return (
            <h2
              key={idx}
              className="text-lg font-bold text-[#0f1b3d] mt-8 mb-4 border-b pb-1.5 flex items-center gap-2"
            >
              {parseBold(cleanLine.substring(2))}
            </h2>
          );
        }
        // List item
        if (cleanLine.startsWith("- ") || cleanLine.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-4 my-1">
              <span className="text-[var(--global-theme-primary,#0f1b3d)] mt-1.5">
                •
              </span>
              <span className="flex-1">
                {parseBold(cleanLine.substring(2))}
              </span>
            </div>
          );
        }
        // Numbered list item
        const numMatch = cleanLine.match(/^(\d+)\.\s(.*)/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-4 my-1">
              <span className="font-bold text-[var(--global-theme-primary,#0f1b3d)] shrink-0 min-w-[18px]">
                {numMatch[1]}.
              </span>
              <span className="flex-1">{parseBold(numMatch[2])}</span>
            </div>
          );
        }
        // Blockquote
        if (cleanLine.startsWith("> ")) {
          return (
            <blockquote
              key={idx}
              className="border-l-4 border-amber-500 pl-4 italic text-slate-600 my-2 bg-slate-50 p-3 rounded-r"
            >
              {parseBold(cleanLine.substring(2))}
            </blockquote>
          );
        }

        // Paragraph
        return (
          <p key={idx} className="my-1">
            {parseBold(cleanLine)}
          </p>
        );
      })}
    </div>
  );
};

const parseBold = (text: string) => {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part}
        </strong>
      );
    }
    return part;
  });
};
