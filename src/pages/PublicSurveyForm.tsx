import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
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
import { toast } from "sonner";
import {
  ClipboardList,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Send,
  AlertCircle,
} from "lucide-react";
import {
  SurveyService,
  Survey,
  SurveyQuestion,
  SurveyResponse,
} from "@/services/surveyService";
import { UnifiedEmailService } from "@/services/unifiedEmailService";
import { BrandingHeader } from "@/components/BrandingHeader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

const PublicSurveyForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [emailVal, setEmailVal] = useState<string>("");
  const [phoneVal, setPhoneVal] = useState<string>("");
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string>("");
  const [touchedQuestions, setTouchedQuestions] = useState<
    Record<string, boolean>
  >({});
  const [nameVal, setNameVal] = useState<string>("");

  // Fetch survey configuration
  const {
    data: survey,
    isLoading: loadingSurvey,
    error: surveyError,
  } = useQuery<Survey>({
    queryKey: ["public_survey", id],
    queryFn: () => SurveyService.fetchSurveyById(id!),
    enabled: !!id,
    retry: 1,
  });

  // Fetch survey questions
  const { data: questions, isLoading: loadingQuestions } = useQuery<
    SurveyQuestion[]
  >({
    queryKey: ["public_survey_questions", id],
    queryFn: () => SurveyService.fetchQuestions(id!),
    enabled: !!id,
  });

  // Fetch company info based on survey settings
  const { data: companyInfo } = useQuery({
    queryKey: ["survey_company", survey?.settings?.company_id],
    queryFn: async () => {
      if (survey?.settings?.company_id) {
        const { data, error } = await supabase
          .from("company_info")
          .select("*")
          .eq("id", survey.settings.company_id)
          .maybeSingle();
        if (!error && data) return data;
      }

      // Fallback: Default company
      const { data, error } = await supabase
        .from("company_info")
        .select("*")
        .eq("is_default", true)
        .maybeSingle();
      if (!error && data) return data;

      return null;
    },
    enabled: !!survey,
  });

  // Automatically adjust document title
  useEffect(() => {
    if (survey) {
      document.title = `${survey.title} - Phiếu khảo sát`;
    }
  }, [survey]);

  // Submit response mutation
  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!id || !survey) return;

      // Extract respondent name/department from answers if they exist
      // We search for questions containing keywords 'họ và tên', 'họ tên', 'tên', 'bộ phận', 'phòng ban'
      let name = nameVal.trim();
      let department = "";

      questions?.forEach((q) => {
        const titleLower = q.title.toLowerCase();
        const val = answers[q.id || ""];
        if (val) {
          if (
            (titleLower.includes("họ và tên") ||
              titleLower.includes("họ tên") ||
              titleLower.includes("tên")) &&
            !name
          ) {
            name = val;
          }
          if (
            (titleLower.includes("bộ phận") ||
              titleLower.includes("phòng ban") ||
              titleLower.includes("nhóm")) &&
            !titleLower.includes("công việc")
          ) {
            department = val;
          }
        }
      });

      const responsePayload = {
        survey_id: id,
        email: emailVal.trim() || null,
        phone: phoneVal.trim() || null,
        respondent_info: {
          name: name || "Nặc danh",
          department: department || "Mặc định",
          browser: navigator.userAgent,
        },
        answers,
      };

      await SurveyService.submitResponse(responsePayload);

      // 📧 Send auto email notification if enabled and email is provided
      if (emailVal.trim() && survey.settings?.email_notifications?.enabled) {
        try {
          console.log("Enqueuing automatic survey response email...");
          const subject =
            survey.settings.email_notifications.subject ||
            `Cảm ơn bạn đã hoàn thành khảo sát: ${survey.title}`;
          const content =
            survey.settings.email_notifications.content ||
            `Cảm ơn bạn đã thực hiện khảo sát.`;

          await UnifiedEmailService.sendUnifiedEmail({
            to: emailVal.trim(),
            candidateName: name || "Anh/Chị",
            templateCode: "TEMPLATE_SURVEY_RESPONSE",
            variables: {
              respondent_name: name || "Anh/Chị",
              survey_title: survey.title,
              respondent_department: department || "Mặc định",
              submitted_at: new Date().toLocaleString("vi-VN"),
            },
            customSubject: subject,
            customContent: content,
          });
          console.log(
            "✅ Automatic survey response email enqueued successfully.",
          );
        } catch (emailError) {
          console.error(
            "❌ Failed to send automatic survey response email:",
            emailError,
          );
          // Do not fail the survey submission if the email fails to send
        }
      }
    },
    onSuccess: () => {
      setIsSubmitted(true);
      toast.success("Cảm ơn anh/chị đã hoàn thành khảo sát!");
    },
    onError: (error) => {
      if (error.message.includes("Duplicate")) {
        setValidationError(
          "Email hoặc số điện thoại này đã được sử dụng để thực hiện khảo sát trước đó.",
        );
        toast.error("Gửi phản hồi thất bại: Bạn đã làm khảo sát này rồi.");
      } else {
        toast.error("Lỗi khi gửi phiếu khảo sát: " + error.message);
      }
    },
  });

  if (loadingSurvey || loadingQuestions) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--global-theme-primary,#0f1b3d)] mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">
            Đang tải biểu mẫu khảo sát...
          </p>
        </div>
      </div>
    );
  }

  if (surveyError || !survey || !survey.is_published) {
    const bgImage = survey?.settings?.background_image;
    const hasBgImage = !!bgImage;
    const isGradient = bgImage?.startsWith("linear-gradient");

    // Load config properties for typography
    const fonts: Record<string, string> = {
      "Plus Jakarta Sans": "'Plus Jakarta Sans', sans-serif",
      Inter: "'Inter', sans-serif",
      Outfit: "'Outfit', sans-serif",
      Roboto: "'Roboto', sans-serif",
      Montserrat: "'Montserrat', sans-serif",
      "System UI":
        "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    };

    const sizes: Record<string, string> = {
      "11px": "11px",
      "12px": "12px",
      "13px": "13px",
      "14px": "14px",
      "15px": "15px",
    };
    const sizeVal = parseInt(
      sizes[survey?.settings?.base_font_size || ""] || "13px",
    );
    const scale = sizeVal / 13;

    const radii: Record<string, string> = {
      "Sắc cạnh": "0px",
      "Hơi bo": "4px",
      "Mặc định": "8px",
      "Bo nhiều": "16px",
    };
    const radiusVal =
      radii[survey?.settings?.border_radius || ""] || radii["Mặc định"];
    const fontVal =
      fonts[survey?.settings?.font_family || ""] || fonts["Montserrat"];

    return (
      <div
        className="bod-report-theme-root survey-public-page min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
        style={
          {
            "--global-theme-primary":
              survey?.settings?.theme_color ||
              companyInfo?.color_theme ||
              "#0f1b3d",
            "--theme-font-family": fontVal,
            "--theme-font-scale": scale.toString(),
            "--theme-border-radius": radiusVal,
          } as React.CSSProperties
        }
      >
        {/* Backdrop Absolute Ambient Blur Background */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
          {hasBgImage ? (
            <div
              className="absolute inset-0 transition-all duration-700 ease-out"
              style={{
                background: isGradient
                  ? bgImage
                  : `url(${bgImage}) no-repeat center center`,
                backgroundSize: "cover",
                filter: isGradient ? "none" : "blur(45px) saturate(1.3)",
                transform: isGradient ? "none" : "scale(1.15)",
                opacity: isGradient ? 1 : 0.3,
              }}
            />
          ) : (
            <div
              className="absolute inset-0 bg-slate-50/50"
              style={{
                backgroundImage: `radial-gradient(at 0% 0%, ${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}08 0px, transparent 50%), radial-gradient(at 100% 100%, ${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}08 0px, transparent 50%)`,
              }}
            />
          )}
          {/* Soft overlay grid/color texture - only show very subtle overlay if NOT gradient */}
          <div
            className="absolute inset-0 transition-all duration-300"
            style={{
              background: isGradient
                ? "transparent"
                : "linear-gradient(to top right, rgba(248, 250, 252, 0.45), rgba(255, 255, 255, 0.65), rgba(241, 245, 249, 0.45))",
              backgroundColor: isGradient
                ? "transparent"
                : `${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}02`,
            }}
          />
        </div>

        <Card className="relative z-10 w-full max-w-md border border-slate-200/80 shadow-xl shadow-slate-100/40 bg-white/95 backdrop-blur-sm rounded-2xl border-t-8 border-t-[var(--global-theme-primary)]">
          <CardHeader className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-yellow-600 mx-auto mb-4 animate-bounce" />
            <CardTitle className="text-xl font-black text-slate-800 uppercase tracking-tight">
              Khảo sát không hoạt động
            </CardTitle>
            <CardDescription className="mt-3 text-slate-500 leading-relaxed text-sm">
              Biểu mẫu khảo sát này hiện chưa được mở hoặc đã đóng nhận phản
              hồi. Vui lòng liên hệ với IT Department để biết thêm chi tiết.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const dupCheckRule = survey.settings.duplicate_check;
  const questionsList = questions ?? [];

  // Group questions into pages based on paging configuration
  const getPages = () => {
    if (survey.settings.paging === "all") {
      return [questionsList];
    }

    if (survey.settings.paging === "section") {
      const pageMap: Record<string, SurveyQuestion[]> = {};
      questionsList.forEach((q) => {
        const sec = q.section_title || "Thông tin chung";
        if (!pageMap[sec]) pageMap[sec] = [];
        pageMap[sec].push(q);
      });
      return Object.values(pageMap);
    }

    // Default pagination: split by questions_per_page
    const perPage = survey.settings.questions_per_page || 2;
    const pages: SurveyQuestion[][] = [];
    for (let i = 0; i < questionsList.length; i += perPage) {
      pages.push(questionsList.slice(i, i + perPage));
    }
    return pages;
  };

  const pages = getPages();
  const totalPages = pages.length;

  // Answers handlers
  const handleAnswerChange = (qId: string, val: any) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: val,
    }));
    setTouchedQuestions((prev) => ({
      ...prev,
      [qId]: false,
    }));
  };

  // Validations for current page
  const isPageValid = () => {
    // If it is page 0 and duplicate check is required, validate email/phone/name first
    if (currentPage === 0) {
      if (
        (dupCheckRule === "email" ||
          dupCheckRule === "both" ||
          dupCheckRule === "all") &&
        (!emailVal || !emailVal.includes("@"))
      ) {
        return false;
      }
      if (
        (dupCheckRule === "phone" ||
          dupCheckRule === "both" ||
          dupCheckRule === "all") &&
        !phoneVal
      ) {
        return false;
      }
      if (dupCheckRule === "all" && !nameVal.trim()) {
        return false;
      }
    }

    const currentQuestions = pages[currentPage] || [];
    return currentQuestions.every((q) => {
      if (!q.required) return true;
      const ans = answers[q.id || ""];
      if (q.type === "checkbox") {
        return Array.isArray(ans) && ans.length > 0;
      }
      return ans !== undefined && ans !== null && ans.toString().trim() !== "";
    });
  };

  const handleNext = () => {
    const currentQuestions = pages[currentPage] || [];
    const newTouched = { ...touchedQuestions };
    let hasPageError = false;

    currentQuestions.forEach((q) => {
      if (q.required) {
        const ans = answers[q.id || ""];
        const isEmpty =
          q.type === "checkbox"
            ? !Array.isArray(ans) || ans.length === 0
            : ans === undefined || ans === null || ans.toString().trim() === "";
        if (isEmpty) {
          newTouched[q.id || ""] = true;
          hasPageError = true;
        }
      }
    });

    if (currentPage === 0) {
      if (
        (dupCheckRule === "email" ||
          dupCheckRule === "both" ||
          dupCheckRule === "all") &&
        (!emailVal || !emailVal.includes("@"))
      ) {
        hasPageError = true;
      }
      if (
        (dupCheckRule === "phone" ||
          dupCheckRule === "both" ||
          dupCheckRule === "all") &&
        !phoneVal
      ) {
        hasPageError = true;
      }
      if (dupCheckRule === "all" && !nameVal.trim()) {
        hasPageError = true;
      }
    }

    if (hasPageError) {
      setTouchedQuestions(newTouched);
      toast.error(
        "Vui lòng điền đầy đủ các thông tin bắt buộc trước khi tiếp tục.",
      );
      return;
    }

    if (currentPage < totalPages - 1) {
      setValidationError("");
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBack = () => {
    if (currentPage > 0) {
      setValidationError("");
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentQuestions = pages[currentPage] || [];
    const newTouched = { ...touchedQuestions };
    let hasPageError = false;

    currentQuestions.forEach((q) => {
      if (q.required) {
        const ans = answers[q.id || ""];
        const isEmpty =
          q.type === "checkbox"
            ? !Array.isArray(ans) || ans.length === 0
            : ans === undefined || ans === null || ans.toString().trim() === "";
        if (isEmpty) {
          newTouched[q.id || ""] = true;
          hasPageError = true;
        }
      }
    });

    if (currentPage === 0) {
      if (
        (dupCheckRule === "email" ||
          dupCheckRule === "both" ||
          dupCheckRule === "all") &&
        (!emailVal || !emailVal.includes("@"))
      ) {
        hasPageError = true;
      }
      if (
        (dupCheckRule === "phone" ||
          dupCheckRule === "both" ||
          dupCheckRule === "all") &&
        !phoneVal
      ) {
        hasPageError = true;
      }
      if (dupCheckRule === "all" && !nameVal.trim()) {
        hasPageError = true;
      }
    }

    if (hasPageError) {
      setTouchedQuestions(newTouched);
      toast.error("Vui lòng điền đầy đủ các thông tin bắt buộc.");
      return;
    }

    setValidationError("");
    submitMutation.mutate();
  };

  // Render Thank You View
  if (isSubmitted) {
    const bgImage = survey?.settings?.background_image;
    const hasBgImage = !!bgImage;
    const isGradient = bgImage?.startsWith("linear-gradient");

    // Load config properties for typography
    const fonts: Record<string, string> = {
      "Plus Jakarta Sans": "'Plus Jakarta Sans', sans-serif",
      Inter: "'Inter', sans-serif",
      Outfit: "'Outfit', sans-serif",
      Roboto: "'Roboto', sans-serif",
      Montserrat: "'Montserrat', sans-serif",
      "System UI":
        "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    };

    const sizes: Record<string, string> = {
      "11px": "11px",
      "12px": "12px",
      "13px": "13px",
      "14px": "14px",
      "15px": "15px",
    };
    const sizeVal = parseInt(
      sizes[survey?.settings?.base_font_size || ""] || "13px",
    );
    const scale = sizeVal / 13;

    const radii: Record<string, string> = {
      "Sắc cạnh": "0px",
      "Hơi bo": "4px",
      "Mặc định": "8px",
      "Bo nhiều": "16px",
    };
    const radiusVal =
      radii[survey?.settings?.border_radius || ""] || radii["Mặc định"];
    const fontVal =
      fonts[survey?.settings?.font_family || ""] || fonts["Montserrat"];

    return (
      <div
        className="bod-report-theme-root survey-public-page min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
        style={
          {
            "--global-theme-primary":
              survey?.settings?.theme_color ||
              companyInfo?.color_theme ||
              "#0f1b3d",
            "--theme-font-family": fontVal,
            "--theme-font-scale": scale.toString(),
            "--theme-border-radius": radiusVal,
          } as React.CSSProperties
        }
      >
        {/* Backdrop Absolute Ambient Blur Background */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
          {hasBgImage ? (
            <div
              className="absolute inset-0 transition-all duration-700 ease-out"
              style={{
                background: isGradient
                  ? bgImage
                  : `url(${bgImage}) no-repeat center center`,
                backgroundSize: "cover",
                filter: isGradient ? "none" : "blur(45px) saturate(1.3)",
                transform: isGradient ? "none" : "scale(1.15)",
                opacity: isGradient ? 1 : 0.3,
              }}
            />
          ) : (
            <div
              className="absolute inset-0 bg-slate-50/50"
              style={{
                backgroundImage: `radial-gradient(at 0% 0%, ${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}08 0px, transparent 50%), radial-gradient(at 100% 100%, ${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}08 0px, transparent 50%)`,
              }}
            />
          )}
          {/* Soft overlay grid/color texture - only show very subtle overlay if NOT gradient */}
          <div
            className="absolute inset-0 transition-all duration-300"
            style={{
              background: isGradient
                ? "transparent"
                : "linear-gradient(to top right, rgba(248, 250, 252, 0.45), rgba(255, 255, 255, 0.65), rgba(241, 245, 249, 0.45))",
              backgroundColor: isGradient
                ? "transparent"
                : `${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}02`,
            }}
          />
        </div>

        <Card className="relative z-10 w-full max-w-xl border border-slate-200/80 shadow-xl shadow-slate-100/40 text-center py-12 px-8 bg-white/95 backdrop-blur-sm rounded-2xl border-t-8 border-t-[var(--global-theme-primary)]">
          <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-5 drop-shadow-sm" />
          <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">
            Đã ghi nhận phản hồi
          </h2>
          <p className="text-slate-500 mt-4 max-w-md mx-auto leading-relaxed text-sm">
            Cảm ơn anh/chị đã dành thời gian đánh giá. Dữ liệu sẽ được IT tổng
            hợp để cải thiện hệ thống.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Button
              variant="outline"
              onClick={() => {
                setAnswers({});
                setEmailVal("");
                setPhoneVal("");
                setCurrentPage(0);
                setIsSubmitted(false);
              }}
              className="border-slate-200 hover:bg-slate-50 text-slate-700 h-9 text-xs px-4"
            >
              Điền phiếu khác
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const currentQuestions = pages[currentPage] || [];
  const sectionTitle =
    currentQuestions[0]?.section_title || `Trang ${currentPage + 1}`;

  const bgImage = survey?.settings?.background_image;
  const hasBgImage = !!bgImage;
  const isGradient = bgImage?.startsWith("linear-gradient");

  // Load fonts, baseFontSize, and borderRadius configuration from survey settings
  const fonts: Record<string, string> = {
    "Plus Jakarta Sans": "'Plus Jakarta Sans', sans-serif",
    Inter: "'Inter', sans-serif",
    Outfit: "'Outfit', sans-serif",
    Roboto: "'Roboto', sans-serif",
    Montserrat: "'Montserrat', sans-serif",
    "System UI":
      "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  };

  const sizes: Record<string, string> = {
    "11px": "11px",
    "12px": "12px",
    "13px": "13px",
    "14px": "14px",
    "15px": "15px",
  };
  const sizeVal = parseInt(
    sizes[survey?.settings?.base_font_size || ""] || "13px",
  );
  const scale = sizeVal / 13;

  const radii: Record<string, string> = {
    "Sắc cạnh": "0px",
    "Hơi bo": "4px",
    "Mặc định": "8px",
    "Bo nhiều": "16px",
  };
  const radiusVal =
    radii[survey?.settings?.border_radius || ""] || radii["Mặc định"];
  const fontVal =
    fonts[survey?.settings?.font_family || ""] || fonts["Montserrat"];

  return (
    <div
      className="bod-report-theme-root survey-public-page min-h-screen pb-20 flex flex-col font-sans relative overflow-hidden"
      style={
        {
          "--global-theme-primary":
            survey?.settings?.theme_color ||
            companyInfo?.color_theme ||
            "#0f1b3d",
          "--theme-font-family": fontVal,
          "--theme-font-scale": scale.toString(),
          "--theme-border-radius": radiusVal,
        } as React.CSSProperties
      }
    >
      {/* 1. Backdrop Absolute Ambient Blur Background */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
        {hasBgImage ? (
          <div
            className="absolute inset-0 transition-all duration-700 ease-out"
            style={{
              background: isGradient
                ? bgImage
                : `url(${bgImage}) no-repeat center center`,
              backgroundSize: "cover",
              filter: isGradient ? "none" : "blur(45px) saturate(1.3)",
              transform: isGradient ? "none" : "scale(1.15)",
              opacity: isGradient ? 1 : 0.3,
            }}
          />
        ) : (
          // Dynamic mesh ambient gradient based on theme primary color
          <div
            className="absolute inset-0 bg-slate-50/50"
            style={{
              backgroundImage: `radial-gradient(at 0% 0%, ${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}08 0px, transparent 50%), radial-gradient(at 100% 100%, ${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}08 0px, transparent 50%)`,
            }}
          />
        )}
        {/* Soft overlay grid/color texture - only show very subtle overlay if NOT gradient */}
        <div
          className="absolute inset-0 transition-all duration-300"
          style={{
            background: isGradient
              ? "transparent"
              : "linear-gradient(to top right, rgba(248, 250, 252, 0.45), rgba(255, 255, 255, 0.65), rgba(241, 245, 249, 0.45))",
            backgroundColor: isGradient
              ? "transparent"
              : `${survey?.settings?.theme_color || companyInfo?.color_theme || "#0f1b3d"}02`,
          }}
        />
      </div>

      {/* 2. Top Branding Header Bar (Floating, Minimalist) */}
      <BrandingHeader
        companyId={survey?.settings?.company_id}
        badgeText={(() => {
          const type = survey?.settings?.survey_type;
          if (type === "ai_agent") return "Đánh giá AI Agent";
          if (type === "process_eval") return "Đánh giá quy trình";
          if (type === "employee_opinion") return "Ý kiến nhân viên";
          if (type === "kpi_eval") return "Hiệu suất (KPI)";
          if (type === "service_quality") return "Chất lượng dịch vụ";
          if (type && type !== "other") return type;
          return "Phiếu khảo sát";
        })()}
      />

      {/* 3. Main Form Container */}
      <main className="relative z-10 flex-1 max-w-2xl w-full mx-auto px-4 mt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {validationError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-800 text-sm shadow-sm animate-in fade-in duration-200">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Lỗi trùng lập dữ liệu:</span>{" "}
                {validationError}
              </div>
            </div>
          )}

          {/* Survey Header Card: Merged Survey Info Card */}
          {currentPage === 0 && (
            <Card className="border border-slate-200/80 shadow-xl shadow-slate-100/40 bg-white/95 backdrop-blur-sm border-t-8 border-t-[var(--global-theme-primary)] overflow-hidden rounded-2xl transition-all duration-300">
              <CardHeader className="space-y-4 pb-6">
                <div className="space-y-2">
                  <h1 className="text-xl md:text-2xl font-black tracking-tight text-slate-800 uppercase leading-snug">
                    {survey.title}
                  </h1>
                  {survey.description && (
                    <p className="text-slate-500 text-sm font-normal leading-relaxed">
                      {survey.description}
                    </p>
                  )}
                </div>

                {/* Progress bar integrated in Survey Header */}
                <div className="pt-2 border-t border-slate-100/80 space-y-1.5">
                  <div className="flex justify-between items-center text-xs text-slate-500 font-bold uppercase tracking-wider">
                    <span>Tiến trình hoàn thành</span>
                    <span className="font-mono text-xs">
                      {currentPage + 1} / {totalPages} trang
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200/40">
                    <div
                      className="bg-[var(--global-theme-primary,#0f1b3d)] h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${((currentPage + 1) / totalPages) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}

          {/* For pages > 0, render a smaller sticky progress indicator at the top if needed */}
          {currentPage > 0 && (
            <Card className="border border-slate-200/60 shadow-md bg-white/90 backdrop-blur-sm py-3 px-4 rounded-xl flex items-center justify-between gap-4 animate-in slide-in-from-top-2 duration-300">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-widest truncate max-w-[280px]">
                {survey.title}
              </span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-bold text-slate-500">
                  {currentPage + 1} / {totalPages} trang
                </span>
                <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200/50">
                  <div
                    className="bg-[var(--global-theme-primary,#0f1b3d)] h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${((currentPage + 1) / totalPages) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </Card>
          )}

          {/* Section A: Contact Details (Only injected on Page 0 if check rules are enabled) */}
          {currentPage === 0 && dupCheckRule !== "none" && (
            <Card className="border border-slate-200/80 shadow-lg shadow-slate-100/30 bg-white/95 backdrop-blur-sm rounded-2xl">
              <CardHeader className="pb-3">
                <span className="text-xs font-bold uppercase tracking-widest text-[var(--global-theme-primary,#3b6fa0)]">
                  Xác định thông tin
                </span>
                <CardTitle className="text-lg font-bold text-[var(--global-theme-primary,#0f1b3d)] mt-1">
                  Thông tin liên hệ
                </CardTitle>
                <CardDescription>
                  Cung cấp thông tin để hệ thống kiểm tra tránh gửi trùng phiếu
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {dupCheckRule === "all" && (
                  <div className="space-y-2">
                    <Label
                      htmlFor="c-name"
                      className="font-semibold text-slate-700"
                    >
                      Họ và tên của bạn <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="c-name"
                      type="text"
                      required
                      value={nameVal}
                      onChange={(e) => setNameVal(e.target.value)}
                      placeholder="VD: Nguyễn Văn A"
                      className="bg-white border-slate-200"
                    />
                  </div>
                )}
                {(dupCheckRule === "email" ||
                  dupCheckRule === "both" ||
                  dupCheckRule === "all") && (
                  <div className="space-y-2">
                    <Label
                      htmlFor="c-email"
                      className="font-semibold text-slate-700"
                    >
                      Địa chỉ Email của bạn{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="c-email"
                      type="email"
                      required
                      value={emailVal}
                      onChange={(e) => setEmailVal(e.target.value)}
                      placeholder="VD: nv.a@kienthanhtin.com"
                      className="bg-white border-slate-200"
                    />
                  </div>
                )}
                {(dupCheckRule === "phone" ||
                  dupCheckRule === "both" ||
                  dupCheckRule === "all") && (
                  <div className="space-y-2">
                    <Label
                      htmlFor="c-phone"
                      className="font-semibold text-slate-700"
                    >
                      Số điện thoại di động{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="c-phone"
                      type="tel"
                      required
                      value={phoneVal}
                      onChange={(e) => setPhoneVal(e.target.value)}
                      placeholder="VD: 0912345678"
                      className="bg-white border-slate-200"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Active Page Questions */}
          <Card className="border border-slate-200/80 shadow-lg shadow-slate-100/30 bg-white/95 backdrop-blur-sm rounded-2xl overflow-hidden">
            <CardHeader className="pb-3 bg-slate-50/50 border-b border-slate-100/50">
              <span className="text-xs font-bold uppercase tracking-widest text-[var(--global-theme-primary,#3b6fa0)]">
                Phần hiện tại
              </span>
              <CardTitle className="text-base font-bold text-[var(--global-theme-primary,#0f1b3d)] mt-1">
                {sectionTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {currentQuestions.map((q, idx) => {
                const value = answers[q.id || ""];
                const hasError =
                  q.required &&
                  touchedQuestions[q.id || ""] &&
                  (value === undefined ||
                    value === null ||
                    value.toString().trim() === "" ||
                    (q.type === "checkbox" &&
                      (!Array.isArray(value) || value.length === 0)));

                return (
                  <div key={q.id} className="space-y-3">
                    <Label className="text-sm font-bold text-[var(--global-theme-primary,#0f1b3d)] flex flex-wrap gap-1 leading-relaxed">
                      {q.title}
                      {q.required && (
                        <span className="text-red-500 font-bold">*</span>
                      )}
                    </Label>
                    {q.hint && (
                      <p className="text-xs text-slate-500 -mt-1 leading-relaxed italic">
                        {q.hint}
                      </p>
                    )}

                    {q.image_url && (
                      <div className="my-3 overflow-hidden rounded-lg border border-slate-200/60 shadow-sm bg-slate-50/50 p-2 max-w-full flex justify-center">
                        <img
                          src={q.image_url}
                          alt="Hình ảnh minh họa"
                          className="max-h-96 w-auto object-contain rounded-md"
                          onError={(e) => {
                            const img = e.target as HTMLImageElement;
                            if (img.parentElement) {
                              img.parentElement.style.display = "none";
                            }
                          }}
                        />
                      </div>
                    )}

                    {/* Text input */}
                    {q.type === "text" && (
                      <Input
                        value={value || ""}
                        onChange={(e) =>
                          handleAnswerChange(q.id || "", e.target.value)
                        }
                        placeholder="Câu trả lời của bạn"
                        className={`bg-white border-slate-200 ${hasError ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                      />
                    )}

                    {/* Paragraph input */}
                    {q.type === "paragraph" && (
                      <Textarea
                        value={value || ""}
                        onChange={(e) =>
                          handleAnswerChange(q.id || "", e.target.value)
                        }
                        placeholder="Nhập nội dung chi tiết..."
                        className={`bg-white border-slate-200 ${hasError ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                        rows={3}
                      />
                    )}

                    {/* Select Dropdown input */}
                    {q.type === "select" && (
                      <Select
                        value={value || ""}
                        onValueChange={(val) =>
                          handleAnswerChange(q.id || "", val)
                        }
                      >
                        <SelectTrigger
                          className={`bg-white border-slate-200 ${hasError ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                        >
                          <SelectValue placeholder="Chọn một phương án từ danh sách..." />
                        </SelectTrigger>
                        <SelectContent>
                          {(Array.isArray(q.options) ? q.options : []).map(
                            (opt) => (
                              <SelectItem key={opt} value={opt}>
                                {opt}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                    )}

                    {/* Radio Pill input */}
                    {q.type === "radio" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(Array.isArray(q.options) ? q.options : []).map(
                          (opt) => (
                            <button
                              key={opt}
                              type="button"
                              className={`px-4 py-2 text-xs font-semibold border rounded transition-all ${
                                value === opt
                                  ? "bg-[var(--global-theme-primary,#0f1b3d)] border-[var(--global-theme-primary,#0f1b3d)] text-white shadow-sm"
                                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                              }`}
                              onClick={() =>
                                handleAnswerChange(q.id || "", opt)
                              }
                            >
                              {opt}
                            </button>
                          ),
                        )}
                      </div>
                    )}

                    {/* Checkbox input */}
                    {q.type === "checkbox" && (
                      <div className="flex flex-col gap-2 pt-1">
                        {(Array.isArray(q.options) ? q.options : []).map(
                          (opt) => {
                            const isChecked =
                              Array.isArray(value) && value.includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                className={`flex items-start text-left px-4 py-3 border rounded transition-all text-xs font-semibold ${
                                  isChecked
                                    ? "border-[var(--global-theme-primary,#0f1b3d)] bg-blue-50/20 text-[var(--global-theme-primary,#0f1b3d)]"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}
                                onClick={() => {
                                  const currentArr = Array.isArray(value)
                                    ? [...value]
                                    : [];
                                  if (isChecked) {
                                    handleAnswerChange(
                                      q.id || "",
                                      currentArr.filter((v) => v !== opt),
                                    );
                                  } else {
                                    // Parse max selection limit from question title or hint (e.g. "chọn tối đa 3")
                                    const maxLimitMatch = q.title.match(/tối đa\s+(\d+)/i) || (q.hint && q.hint.match(/tối đa\s+(\d+)/i));
                                    const maxLimit = maxLimitMatch ? parseInt(maxLimitMatch[1], 10) : null;
                                    if (maxLimit && currentArr.length >= maxLimit) {
                                      toast.warning(`Chỉ được chọn tối đa ${maxLimit} lựa chọn.`);
                                      return;
                                    }
                                    currentArr.push(opt);
                                    handleAnswerChange(q.id || "", currentArr);
                                  }
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  readOnly
                                  className="mr-3 mt-0.5 accent-[var(--global-theme-primary,#0f1b3d)]"
                                />
                                <span>{opt}</span>
                              </button>
                            );
                          },
                        )}
                      </div>
                    )}

                    {/* Likert 1-5 input */}
                    {q.type === "likert" && (
                      <div className="space-y-2 pt-1">
                        <div className="flex gap-2 flex-nowrap items-end">
                          {[1, 2, 3, 4, 5].map((num) => (
                            <button
                              key={num}
                              type="button"
                              className={`flex-1 text-center py-3 border font-mono font-bold text-sm rounded transition-all ${
                                value === num
                                  ? "bg-[var(--global-theme-primary,#3b6fa0)] border-[var(--global-theme-primary,#3b6fa0)] text-white shadow-sm"
                                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                              }`}
                              onClick={() =>
                                handleAnswerChange(q.id || "", num)
                              }
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-500 font-medium px-1">
                          <span>{q.options?.min_label || "Rất kém"}</span>
                          <span>{q.options?.max_label || "Rất tốt"}</span>
                        </div>
                      </div>
                    )}

                    {/* NPS 0-10 input */}
                    {q.type === "nps" && (
                      <div className="space-y-2 pt-1">
                        <div className="flex gap-1 flex-nowrap items-end overflow-x-auto pb-1">
                          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                            <button
                              key={num}
                              type="button"
                              className={`flex-1 min-w-[28px] text-center py-2.5 border font-mono font-bold text-xs rounded transition-all ${
                                value === num
                                  ? "bg-[var(--global-theme-primary,#0f1b3d)] border-[var(--global-theme-primary,#0f1b3d)] text-white shadow-sm"
                                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                              }`}
                              onClick={() =>
                                handleAnswerChange(q.id || "", num)
                              }
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-500 font-medium px-1">
                          <span>
                            {q.options?.min_label || "Chắc chắn không"}
                          </span>
                          <span>{q.options?.max_label || "Chắc chắn có"}</span>
                        </div>
                      </div>
                    )}

                    {hasError && (
                      <p className="text-xs text-red-500 font-semibold mt-2 animate-pulse">
                        * Vui lòng điền câu hỏi bắt buộc này.
                      </p>
                    )}

                    {idx < currentQuestions.length - 1 && (
                      <hr className="border-slate-100 my-6" />
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Navigation Buttons Row */}
          <div className="flex justify-between items-center gap-4">
            <Button
              type="button"
              variant="outline"
              disabled={currentPage === 0}
              onClick={handleBack}
              className="px-6 border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Quay lại
            </Button>

            {currentPage < totalPages - 1 ? (
              <Button
                type="button"
                onClick={handleNext}
                disabled={!isPageValid()}
                className="px-6 bg-[var(--global-theme-primary,#0f1b3d)] hover:opacity-90 text-white transition-all"
              >
                Tiếp tục
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={!isPageValid() || submitMutation.isPending}
                className="px-8 bg-green-600 hover:bg-green-700 text-white font-bold"
              >
                <Send className="w-4 h-4 mr-2" />
                {submitMutation.isPending
                  ? "Đang gửi phiếu..."
                  : "Gửi phiếu đánh giá"}
              </Button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
};

export default PublicSurveyForm;
