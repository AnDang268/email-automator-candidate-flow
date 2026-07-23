/**
 * 🎯 Interviewer Dashboard
 *
 * Personal dashboard for interviewers to:
 * - View their assigned interviews
 * - See candidate information
 * - Submit evaluations
 * - Track their interview history
 */

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "react-i18next";
import { vi as viLocale, enUS } from "date-fns/locale";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid,
  StatsCard,
} from "@/components/ui/responsive-layout";
import {
  Calendar,
  Clock,
  MapPin,
  Mail,
  Phone,
  Star,
  CheckCircle2,
  History,
  AlertCircle,
  Video,
  FileText,
  Loader2,
  RefreshCw,
  Award,
  Search,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Send,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { CandidateEvaluationDialog } from "@/components/CandidateEvaluationDialog";
import { CandidateEvaluationHistory } from "@/components/CandidateEvaluationHistory";
import { InterviewSchedulingService } from "@/services/interviewSchedulingService";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { toast as sonnerToast } from "sonner";

interface InterviewSchedule {
  id: string;
  candidate_id: string;
  interview_round: string;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes: number;
  location_type: string;
  location: string;
  meeting_link?: string;
  status: string;
  notes?: string;
  interviewer_name?: string;
  interviewer_email?: string;
  candidates?: {
    id: string;
    full_name: string;
    email: string;
    phone?: string;
    position?: string;
  };
}

interface Stats {
  pending: number;
  completed: number;
  total: number;
}

const ROUND_LABELS: Record<string, string> = {
  screening: "Sàng lọc CV",
  phone_interview: "Phỏng vấn điện thoại",
  interview_r1: "Phỏng vấn vòng 1",
  interview_r2: "Phỏng vấn vòng 2",
  technical_test: "Kiểm tra kỹ thuật",
  final_decision: "Quyết định cuối cùng",
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  scheduled: { label: "Đã lên lịch", color: "bg-blue-100 text-blue-700" },
  confirmed: { label: "Đã xác nhận", color: "bg-green-100 text-green-700" },
  completed: { label: "Hoàn thành", color: "bg-gray-100 text-gray-700" },
  cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-700" },
  rescheduled: { label: "Đã dời lịch", color: "bg-yellow-100 text-yellow-700" },
  no_show: { label: "Không đến", color: "bg-orange-100 text-orange-700" },
};

export default function InterviewerDashboard() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const { user, profile } = useAuth();

  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [interviews, setInterviews] = useState<InterviewSchedule[]>([]);
  const [completedInterviews, setCompletedInterviews] = useState<
    InterviewSchedule[]
  >([]);
  const [stats, setStats] = useState<Stats>({
    pending: 0,
    completed: 0,
    total: 0,
  });
  const [companyContactId, setCompanyContactId] = useState<string | null>(null);

  // Search & Pagination states
  const [searchTerm, setSearchTerm] = useState("");
  const [pendingPage, setPendingPage] = useState(1);
  const [completedPage, setCompletedPage] = useState(1);
  const [pageSize, setPageSize] = useState(9); // 9 items per page (3x3 grid)

  // Dialog states
  const [showEvaluationDialog, setShowEvaluationDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [selectedInterview, setSelectedInterview] =
    useState<InterviewSchedule | null>(null);
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);

  // Cancel dialog states
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [interviewToCancel, setInterviewToCancel] =
    useState<InterviewSchedule | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (user?.email && profile) {
      findCompanyContactAndLoadInterviews();
    }
  }, [user?.email, profile]);

  const findCompanyContactAndLoadInterviews = async () => {
    setLoading(true);
    try {
      console.log(
        "🔍 [InterviewerDashboard] Finding company contact for user:",
        user?.email,
      );
      console.log("🔍 [InterviewerDashboard] User profile:", profile);
      console.log(
        "🔍 [InterviewerDashboard] User role_code:",
        profile?.role_code,
      );

      // Check if user is admin - admin sees all interviews
      const isAdmin =
        profile?.role_code === "super_admin" ||
        profile?.role_code === "hr_admin" ||
        profile?.role_code === "hr_staff";

      console.log("🔍 [InterviewerDashboard] Is admin?", isAdmin);

      if (isAdmin) {
        console.log(
          "👑 [InterviewerDashboard] User is ADMIN - Loading ALL interviews in system",
        );
        await loadAllInterviews();
        return;
      }

      console.log(
        "👤 [InterviewerDashboard] User is regular interviewer - Loading only assigned interviews",
      );

      // Method 1: Try to find company contact by email
      let contactId: string | null = null;

      const { data: contact, error: contactError } = await supabase
        .from("company_contacts")
        .select("id")
        .eq("email", user?.email)
        .maybeSingle();

      if (contact && !contactError) {
        contactId = contact.id;
        console.log(
          "✅ [InterviewerDashboard] Found company contact by email:",
          contactId,
        );
      } else {
        console.log(
          "⚠️ [InterviewerDashboard] No company contact found by email",
        );

        // Method 2: Check if user has any interviews assigned (by interviewer_email)
        const { data: interviewCheck } = await supabase
          .from("interview_schedules")
          .select("interviewer_id")
          .eq("interviewer_email", user?.email)
          .limit(1)
          .maybeSingle();

        if (interviewCheck?.interviewer_id) {
          contactId = interviewCheck.interviewer_id;
          console.log(
            "✅ [InterviewerDashboard] Found interviewer_id from schedules:",
            contactId,
          );
        }
      }

      setCompanyContactId(contactId);

      if (contactId) {
        await loadInterviews(contactId);
      } else {
        // Try loading by email directly from interview_schedules
        await loadInterviewsByEmail(user?.email || "");
      }
    } catch (error) {
      console.error("❌ [InterviewerDashboard] Error:", error);
      toast({
        title: t("interviewer.loadError"),
        description: t("interviewer.loadErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Load all interviews for admin users
  const loadAllInterviews = async () => {
    try {
      console.log(
        "📋 [InterviewerDashboard] Loading ALL interviews (admin mode)",
      );

      // Get all pending interviews
      const { data: pendingData, error: pendingError } = await supabase
        .from("interview_schedules")
        .select("*")
        .in("status", ["scheduled", "confirmed"])
        .gte("scheduled_date", new Date().toISOString().split("T")[0])
        .order("scheduled_date", { ascending: true });

      if (pendingError) {
        console.error("❌ Pending query error:", pendingError);
        throw pendingError;
      }

      console.log(
        "✅ [InterviewerDashboard] All pending interviews:",
        pendingData?.length,
      );

      // Fetch candidate details for each interview
      const pendingWithCandidates = await Promise.all(
        (pendingData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from("candidates")
            .select("id, full_name, email, phone, position")
            .eq("id", interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: "Không tìm thấy",
              email: "",
              phone: "",
              position: "",
            },
          };
        }),
      );

      setInterviews(pendingWithCandidates);

      // Get all completed interviews
      const { data: completedData, error: completedError } = await supabase
        .from("interview_schedules")
        .select("*")
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(50);

      if (completedError) {
        console.error("❌ Completed query error:", completedError);
        throw completedError;
      }

      console.log(
        "✅ [InterviewerDashboard] All completed interviews:",
        completedData?.length,
      );

      // Fetch candidate details for completed interviews
      const completedWithCandidates = await Promise.all(
        (completedData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from("candidates")
            .select("id, full_name, email, phone, position")
            .eq("id", interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: "Không tìm thấy",
              email: "",
              phone: "",
              position: "",
            },
          };
        }),
      );

      setCompletedInterviews(completedWithCandidates);

      // Update stats
      setStats({
        pending: pendingWithCandidates.length,
        completed: completedWithCandidates.length,
        total: pendingWithCandidates.length + completedWithCandidates.length,
      });
    } catch (error) {
      console.error(
        "❌ [InterviewerDashboard] Error loading all interviews:",
        error,
      );
      throw error;
    }
  };

  const loadInterviews = async (contactId: string) => {
    try {
      console.log(
        "📋 [InterviewerDashboard] Loading interviews for contact:",
        contactId,
      );

      // Get pending interviews - simplified query without nested select
      const { data: pendingData, error: pendingError } = await supabase
        .from("interview_schedules")
        .select("*")
        .eq("interviewer_id", contactId)
        .in("status", ["scheduled", "confirmed"])
        .gte("scheduled_date", new Date().toISOString().split("T")[0])
        .order("scheduled_date", { ascending: true });

      if (pendingError) {
        console.error("❌ Pending query error:", pendingError);
        throw pendingError;
      }

      console.log(
        "✅ [InterviewerDashboard] Pending interviews:",
        pendingData?.length,
      );

      // Fetch candidate details for each interview
      const pendingWithCandidates = await Promise.all(
        (pendingData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from("candidates")
            .select("id, full_name, email, phone, position")
            .eq("id", interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: "Không tìm thấy",
              email: "",
              phone: "",
              position: "",
            },
          };
        }),
      );

      setInterviews(pendingWithCandidates);

      // Get completed interviews
      const { data: completedData, error: completedError } = await supabase
        .from("interview_schedules")
        .select("*")
        .eq("interviewer_id", contactId)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(20);

      if (completedError) {
        console.error("❌ Completed query error:", completedError);
        throw completedError;
      }

      console.log(
        "✅ [InterviewerDashboard] Completed interviews:",
        completedData?.length,
      );

      // Fetch candidate details for completed interviews
      const completedWithCandidates = await Promise.all(
        (completedData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from("candidates")
            .select("id, full_name, email, phone, position")
            .eq("id", interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: "Không tìm thấy",
              email: "",
              phone: "",
              position: "",
            },
          };
        }),
      );

      setCompletedInterviews(completedWithCandidates);

      // Update stats
      setStats({
        pending: pendingWithCandidates.length,
        completed: completedWithCandidates.length,
        total: pendingWithCandidates.length + completedWithCandidates.length,
      });
    } catch (error) {
      console.error(
        "❌ [InterviewerDashboard] Error loading interviews:",
        error,
      );
      throw error;
    }
  };

  const loadInterviewsByEmail = async (email: string) => {
    try {
      console.log(
        "📋 [InterviewerDashboard] Loading interviews by email:",
        email,
      );

      // Get pending interviews by interviewer_email - simplified query
      const { data: pendingData, error: pendingError } = await supabase
        .from("interview_schedules")
        .select("*")
        .eq("interviewer_email", email)
        .in("status", ["scheduled", "confirmed"])
        .gte("scheduled_date", new Date().toISOString().split("T")[0])
        .order("scheduled_date", { ascending: true });

      if (pendingError) {
        console.error("❌ Pending query error:", pendingError);
        throw pendingError;
      }

      console.log(
        "✅ [InterviewerDashboard] Pending interviews by email:",
        pendingData?.length,
      );

      // Fetch candidate details for each interview
      const pendingWithCandidates = await Promise.all(
        (pendingData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from("candidates")
            .select("id, full_name, email, phone, position")
            .eq("id", interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: "Không tìm thấy",
              email: "",
              phone: "",
              position: "",
            },
          };
        }),
      );

      setInterviews(pendingWithCandidates);

      // Get completed interviews
      const { data: completedData, error: completedError } = await supabase
        .from("interview_schedules")
        .select("*")
        .eq("interviewer_email", email)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(20);

      if (completedError) throw completedError;

      // Fetch candidate details for completed interviews
      const completedWithCandidates = await Promise.all(
        (completedData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from("candidates")
            .select("id, full_name, email, phone, position")
            .eq("id", interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: "Không tìm thấy",
              email: "",
              phone: "",
              position: "",
            },
          };
        }),
      );

      setCompletedInterviews(completedWithCandidates);

      setStats({
        pending: pendingWithCandidates.length,
        completed: completedWithCandidates.length,
        total: pendingWithCandidates.length + completedWithCandidates.length,
      });
    } catch (error) {
      console.error(
        "❌ [InterviewerDashboard] Error loading interviews by email:",
        error,
      );
      throw error;
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Check if user is admin
      const isAdmin =
        profile?.role_code === "super_admin" ||
        profile?.role_code === "hr_admin" ||
        profile?.role_code === "hr_staff";

      if (isAdmin) {
        await loadAllInterviews();
      } else if (companyContactId) {
        await loadInterviews(companyContactId);
      } else if (user?.email) {
        await loadInterviewsByEmail(user.email);
      }
      toast({
        title: t("interviewer.refreshSuccess"),
        description: t("interviewer.refreshSuccessDesc"),
      });
    } catch (error) {
      toast({
        title: "Lỗi làm mới",
        description: "Không thể cập nhật danh sách",
        variant: "destructive",
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleEvaluate = (interview: InterviewSchedule) => {
    setSelectedInterview(interview);
    setShowEvaluationDialog(true);
  };

  const handleViewHistory = (interview: InterviewSchedule) => {
    setSelectedInterview(interview);
    setShowHistoryDialog(true);
  };

  const handleEvaluationSaved = async () => {
    setShowEvaluationDialog(false);
    setSelectedInterview(null);
    await handleRefresh();
  };

  const handleCancelInterview = (interview: InterviewSchedule) => {
    setInterviewToCancel(interview);
    setCancelReason("");
    setShowCancelDialog(true);
  };

  const confirmCancelInterview = async () => {
    if (!interviewToCancel || !cancelReason.trim()) {
      toast({
        title: t("common.error"),
        description: t("interviewer.cancelReasonRequired"),
        variant: "destructive",
      });
      return;
    }

    setCancelling(true);
    try {
      const result = await InterviewSchedulingService.cancelInterview(
        interviewToCancel.id,
        cancelReason,
      );

      if (result.success) {
        toast({
          title: t("interviewer.cancelSuccess"),
          description: t("interviewer.cancelSuccessDesc", {
            name: interviewToCancel.candidates?.full_name,
          }),
        });
        setShowCancelDialog(false);
        setInterviewToCancel(null);
        setCancelReason("");
        await handleRefresh();
      } else {
        throw new Error(result.error || "Failed to cancel interview");
      }
    } catch (error) {
      console.error("Error canceling interview:", error);
      toast({
        title: t("interviewer.cancelError"),
        description:
          error instanceof Error ? error.message : t("interviewer.cancelError"),
        variant: "destructive",
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleResendEmail = async (interview: InterviewSchedule) => {
    setResendingEmail(interview.id);
    try {
      console.log("🔄 Resending email for interview:", interview.id);

      const result =
        await InterviewSchedulingService.resendInterviewNotifications(
          interview.id,
          {
            sendToInterviewer: true, // Gửi cho người phỏng vấn
            sendToCandidate: false, // Không gửi cho ứng viên
          },
        );

      if (result.success) {
        sonnerToast.success(t("interviewer.resendEmailSuccess"), {
          description: result.message,
        });
      } else {
        throw new Error(result.error || "Không thể gửi email");
      }
    } catch (error) {
      console.error("❌ Error resending email:", error);
      sonnerToast.error(t("interviewer.resendEmailError"), {
        description:
          error instanceof Error
            ? error.message
            : t("interviewer.unknownError"),
      });
    } finally {
      setResendingEmail(null);
    }
  };

  const formatInterviewTime = (date: string, time: string) => {
    const dateObj = new Date(`${date}T${time}`);
    return format(
      dateObj,
      i18n.language === "vi"
        ? "EEEE, dd/MM/yyyy 'lúc' HH:mm"
        : "EEEE, dd/MM/yyyy 'at' HH:mm",
      {
        locale: i18n.language === "vi" ? viLocale : enUS,
      },
    );
  };

  // Filter interviews by search term
  const filterInterviews = (interviewList: InterviewSchedule[]) => {
    if (!searchTerm.trim()) return interviewList;

    const term = searchTerm.toLowerCase();
    return interviewList.filter((interview) => {
      const candidate = interview.candidates;
      if (!candidate) return false;

      return (
        candidate.full_name?.toLowerCase().includes(term) ||
        candidate.email?.toLowerCase().includes(term) ||
        candidate.position?.toLowerCase().includes(term) ||
        interview.interviewer_name?.toLowerCase().includes(term)
      );
    });
  };

  // Paginate data
  const paginateData = (data: InterviewSchedule[], currentPage: number) => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return data.slice(startIndex, endIndex);
  };

  // Calculate total pages
  const getTotalPages = (dataLength: number) => {
    return Math.ceil(dataLength / pageSize);
  };

  // Get filtered and paginated data
  const filteredPendingInterviews = filterInterviews(interviews);
  const filteredCompletedInterviews = filterInterviews(completedInterviews);

  const paginatedPendingInterviews = paginateData(
    filteredPendingInterviews,
    pendingPage,
  );
  const paginatedCompletedInterviews = paginateData(
    filteredCompletedInterviews,
    completedPage,
  );

  const pendingTotalPages = getTotalPages(filteredPendingInterviews.length);
  const completedTotalPages = getTotalPages(filteredCompletedInterviews.length);

  // Reset to page 1 when search term changes
  useEffect(() => {
    setPendingPage(1);
    setCompletedPage(1);
  }, [searchTerm]);

  const renderInterviewCard = (
    interview: InterviewSchedule,
    isPending: boolean = true,
  ) => {
    const candidate = interview.candidates;
    if (!candidate) return null;

    const statusConfig =
      STATUS_CONFIG[interview.status] || STATUS_CONFIG.scheduled;
    const roundLabel =
      ROUND_LABELS[interview.interview_round] || interview.interview_round;

    // Check if user is admin
    const isAdmin =
      profile?.role_code === "super_admin" ||
      profile?.role_code === "hr_admin" ||
      profile?.role_code === "hr_staff";

    return (
      <Card
        key={interview.id}
        className="hover:shadow-lg transition-all duration-200"
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white font-medium text-base">
                  {(candidate.full_name === "Không tìm thấy"
                    ? t("interviewer.notFound")
                    : candidate.full_name
                  )
                    .charAt(0)
                    .toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <CardTitle className="text-base font-medium truncate">
                  {candidate.full_name === "Không tìm thấy"
                    ? t("interviewer.notFound")
                    : candidate.full_name}
                </CardTitle>
                <CardDescription className="truncate">
                  {candidate.position ||
                    (i18n.language === "vi"
                      ? "Chưa xác định vị trí"
                      : "Position not specified")}
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
              <Badge
                variant={
                  interview.status === "completed" ? "secondary" : "default"
                }
              >
                {t(`interviewer.statuses.${interview.status}`, {
                  defaultValue: statusConfig.label,
                })}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {t(`interviewer.rounds.${interview.interview_round}`, {
                  defaultValue: roundLabel,
                })}
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Interviewer Info (admin only) */}
          {isAdmin && interview.interviewer_name && (
            <div className="flex items-center gap-2 text-sm bg-blue-50 border border-blue-200 rounded px-3 py-2">
              <Award className="h-4 w-4 text-blue-600" />
              <span className="text-blue-900">
                <span className="font-medium">
                  {t("masterData.tabs.interviewers")}:
                </span>{" "}
                {interview.interviewer_name}
              </span>
            </div>
          )}

          {/* Contact Information */}
          <div>
            <p className="text-sm font-medium mb-2">
              {t("interviewer.candidateInfo")}
            </p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">
                  {candidate.email ||
                    (i18n.language === "vi" ? "Không có email" : "No email")}
                </span>
              </div>
              {candidate.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{candidate.phone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Schedule Information */}
          <div>
            <p className="text-sm font-medium mb-2">{t("interviewer.time")}</p>
            <div className="bg-muted/50 rounded p-3 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                {formatInterviewTime(
                  interview.scheduled_date,
                  interview.scheduled_time,
                )}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                {interview.duration_minutes}{" "}
                {i18n.language === "vi" ? "phút" : "mins"}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {interview.location_type === "google_meet" ||
                interview.location_type === "zoom" ||
                interview.location_type === "microsoft_teams" ? (
                  <Video className="h-4 w-4" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
                {interview.location}
              </div>
              {interview.meeting_link && (
                <a
                  href={interview.meeting_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  {t("interviewer.meetingLink")}
                </a>
              )}
            </div>
          </div>

          {interview.notes && (
            <div className="text-xs bg-yellow-50 border border-yellow-100 rounded p-2">
              <FileText className="h-3 w-3 inline mr-1 text-yellow-600" />
              {interview.notes}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex gap-2">
              {isPending && (
                <Button
                  size="sm"
                  onClick={() => handleEvaluate(interview)}
                  className="flex-1 min-h-[40px]"
                >
                  <Star className="h-4 w-4 mr-2" />
                  {t("interviewer.evaluateBtn")}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleViewHistory(interview)}
                className={`${isPending ? "flex-1" : "w-full"} min-h-[40px]`}
              >
                <History className="h-4 w-4 mr-2" />
                {t("common.history")}
              </Button>
            </div>
            {isPending && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleResendEmail(interview)}
                  disabled={resendingEmail === interview.id}
                  className="flex-1 min-h-[40px]"
                  title={
                    i18n.language === "vi"
                      ? "Gửi lại email thông báo phỏng vấn"
                      : "Resend interview notification email"
                  }
                >
                  {resendingEmail === interview.id ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  {t("interviewer.resendEmailBtn")}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleCancelInterview(interview)}
                  className="flex-1 min-h-[40px]"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  {t("interviewer.cancelBtn")}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  // Pagination Component
  const PaginationControls = ({
    currentPage,
    totalPages,
    onPageChange,
    itemCount,
  }: {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    itemCount: number;
  }) => {
    if (totalPages <= 1) return null;

    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      // Show first page, last page, current page, and pages around current
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - 1 && i <= currentPage + 1)
      ) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== "...") {
        pages.push("...");
      }
    }

    return (
      <div className="flex items-center justify-between pt-4 border-t">
        <p className="text-sm text-muted-foreground">
          {i18n.language === "vi"
            ? `Hiển thị ${itemCount} kết quả`
            : `Showing ${itemCount} results`}
        </p>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {pages.map((page, idx) =>
            page === "..." ? (
              <span key={`ellipsis-${idx}`} className="px-2">
                ...
              </span>
            ) : (
              <Button
                key={page}
                size="sm"
                variant={currentPage === page ? "default" : "outline"}
                onClick={() => onPageChange(page as number)}
              >
                {page}
              </Button>
            ),
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-muted-foreground">{t("common.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50/50">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={t("interviewer.title")}
          description={t("dashboard.welcome", {
            name: profile?.full_name || user?.email,
          })}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
              className="bg-white hover:bg-white/90 min-h-[40px]"
            >
              {refreshing ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              {t("interviewer.refreshBtn")}
            </Button>
          }
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <ResponsiveContainer>
          {/* Search Bar and Page Size Selector */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("interviewer.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={pageSize.toString()}
              onValueChange={(value) => {
                setPageSize(Number(value));
                setPage(1);
                setPendingPage(1);
                setCompletedPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder={t("interviewer.itemsPerPage")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="6">
                  6 / {t("interviewer.pageText")}
                </SelectItem>
                <SelectItem value="9">
                  9 / {t("interviewer.pageText")}
                </SelectItem>
                <SelectItem value="12">
                  12 / {t("interviewer.pageText")}
                </SelectItem>
                <SelectItem value="18">
                  18 / {t("interviewer.pageText")}
                </SelectItem>
                <SelectItem value="24">
                  24 / {t("interviewer.pageText")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Stats Cards - Using StatsCard component */}
          <ResponsiveGrid cols={{ base: 1, sm: 2, lg: 3 }} className="mb-6">
            <StatsCard
              title={t("interviewer.statsPending")}
              value={stats.pending}
              icon={<AlertCircle className="h-5 w-5" />}
              description={t("interviewer.pendingInterviewsDesc")}
            />
            <StatsCard
              title={t("interviewer.statsCompleted")}
              value={stats.completed}
              icon={<CheckCircle2 className="h-5 w-5" />}
              description={t("interviewer.completedInterviewsDesc")}
            />
            <StatsCard
              title={t("interviewer.statsTotal")}
              value={stats.total}
              icon={<Star className="h-5 w-5" />}
              description={t("interviewer.totalInterviewsDesc")}
            />
          </ResponsiveGrid>

          {/* Tabs */}
          <Tabs defaultValue="pending" className="space-y-6">
            <TabsList>
              <TabsTrigger value="pending">
                {t("interviewer.statsPending")}
                {stats.pending > 0 && (
                  <Badge variant="default" className="ml-2">
                    {stats.pending}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="completed">
                {t("interviewer.statsCompleted")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              {filteredPendingInterviews.length === 0 ? (
                <Card className="p-12 text-center">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-base font-medium mb-1">
                    {searchTerm
                      ? t("interviewer.resultsNotFound")
                      : t("interviewer.emptyInterviews")}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {searchTerm
                      ? t("dashboard.tryDifferentKeyword")
                      : t("interviewer.noUpcomingInterviews")}
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  <ResponsiveGrid cols={{ base: 1, md: 2, xl: 3 }}>
                    {paginatedPendingInterviews.map((interview) =>
                      renderInterviewCard(interview, true),
                    )}
                  </ResponsiveGrid>
                  <PaginationControls
                    currentPage={pendingPage}
                    totalPages={pendingTotalPages}
                    onPageChange={setPendingPage}
                    itemCount={filteredPendingInterviews.length}
                  />
                </div>
              )}
            </TabsContent>

            <TabsContent value="completed">
              {filteredCompletedInterviews.length === 0 ? (
                <Card className="p-12 text-center">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <History className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-base font-medium mb-1">
                    {searchTerm
                      ? t("interviewer.resultsNotFound")
                      : t("interviewer.noHistoryYet")}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {searchTerm
                      ? t("dashboard.tryDifferentKeyword")
                      : t("interviewer.noCompletedInterviews")}
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  <ResponsiveGrid cols={{ base: 1, md: 2, xl: 3 }}>
                    {paginatedCompletedInterviews.map((interview) =>
                      renderInterviewCard(interview, false),
                    )}
                  </ResponsiveGrid>
                  <PaginationControls
                    currentPage={completedPage}
                    totalPages={completedTotalPages}
                    onPageChange={setCompletedPage}
                    itemCount={filteredCompletedInterviews.length}
                  />
                </div>
              )}
            </TabsContent>
          </Tabs>
        </ResponsiveContainer>

        {/* Evaluation Dialog */}
        {selectedInterview && selectedInterview.candidates && (
          <CandidateEvaluationDialog
            open={showEvaluationDialog}
            onOpenChange={(open) => {
              setShowEvaluationDialog(open);
              if (!open) setSelectedInterview(null);
            }}
            candidateId={selectedInterview.candidate_id}
            candidateName={selectedInterview.candidates.full_name}
            position={selectedInterview.candidates.position || ""}
            defaultStage={selectedInterview.interview_round}
            onEvaluationSaved={handleEvaluationSaved}
          />
        )}

        {/* History Dialog */}
        <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                {i18n.language === "vi"
                  ? "Lịch sử đánh giá"
                  : "Evaluation History"}
              </DialogTitle>
            </DialogHeader>
            {selectedInterview && selectedInterview.candidates && (
              <CandidateEvaluationHistory
                candidateId={selectedInterview.candidate_id}
                candidateName={selectedInterview.candidates.full_name}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Cancel Interview Dialog */}
        <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-destructive" />
                {t("interviewer.cancelConfirmTitle")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("interviewer.cancelConfirmDesc", {
                  name: interviewToCancel?.candidates?.full_name,
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="py-4">
              <label className="text-sm font-medium mb-2 block">
                {t("interviewer.cancelReasonLabel")}{" "}
                <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder={t("interviewer.cancelReasonPlaceholder")}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full"
              />
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={cancelling}>
                {t("interviewer.no")}
              </AlertDialogCancel>
              <Button
                variant="destructive"
                onClick={confirmCancelInterview}
                disabled={cancelling || !cancelReason.trim()}
              >
                {cancelling ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {t("interviewer.cancelling")}
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 mr-2" />
                    {t("interviewer.cancelBtn")}
                  </>
                )}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
