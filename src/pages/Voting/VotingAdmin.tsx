import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "../../integrations/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Separator } from "../../components/ui/separator";
import { Badge } from "../../components/ui/badge";
import { Textarea } from "../../components/ui/textarea";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "../../components/ui/tabs";
import { toast } from "sonner";
import {
  Copy,
  ExternalLink,
  Settings,
  RotateCcw,
  Trash2,
  Mail,
  Send,
  Users,
  Music,
  Award,
  Clock,
  Shield,
  Database,
  CheckCircle,
  AlertTriangle,
  Save,
  MoreVertical,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { useAuth } from "../../hooks/useAuth";
import { usePermissions } from "../../hooks/usePermissions";
import type {
  VoteAct,
  VoteJudge,
  VoteScoringCriteria,
} from "../../types/voting";
import { VoteEmailService } from "../../services/voting/voteEmailService";
import { PageHeader } from "../../components/ui/responsive-layout";

// Voting Admin page to manage master data: Judges & Acts
// - Integrated with HR Authentication system
// - Uses vote_ prefixed tables to avoid conflicts

// Fetch functions for vote_ tables
async function fetchVoteActs(): Promise<VoteAct[]> {
  const { data, error } = await supabase
    .from("vote_acts")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

async function fetchVoteJudges(): Promise<VoteJudge[]> {
  const { data, error } = await supabase
    .from("vote_judges")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

async function fetchVoteScoringCriteria(): Promise<VoteScoringCriteria[]> {
  const { data, error } = await supabase
    .from("vote_scoring_criteria")
    .select("*")
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// Type for system settings
interface VotingSystemSettings {
  id: string;
  contest_name: string;
  contest_description?: string;
  contest_start_date?: string;
  contest_end_date?: string;
  scoring_deadline?: string;
  allow_judge_comments: boolean;
  show_partial_results: boolean;
  require_all_criteria: boolean;
  auto_send_reminders: boolean;
  reminder_frequency_hours: number;
  max_score_per_criteria: number;
  email_notifications_enabled: boolean;
  public_results_enabled: boolean;
  judge_can_edit_scores: boolean;
  created_at: string;
  updated_at: string;
}

async function fetchVotingSettings(): Promise<VotingSystemSettings | null> {
  const { data, error } = await supabase
    .from("vote_system_settings")
    .select("*")
    .single();

  if (error && error.code !== "PGRST116") {
    // Not found error
    throw error;
  }

  return data;
}

// Generate judge link helper
function generateJudgeLink(token: string): string {
  const baseUrl = window.location.origin;
  return `${baseUrl}/voting/judge/${token}`;
}

const VotingAdmin: React.FC = () => {
  // Set page metadata
  React.useEffect(() => {
    document.title = "Voting System Admin - HR Management";
    const meta =
      document.querySelector('meta[name="description"]') ||
      document.createElement("meta");
    meta.setAttribute("name", "description");
    meta.setAttribute(
      "content",
      "Manage voting system: judges, acts, and scoring criteria",
    );
    document.head.appendChild(meta);
  }, []);

  const { user } = useAuth();
  const qc = useQueryClient();

  // Queries
  const {
    data: acts,
    isLoading: loadingActs,
    error: errorActs,
  } = useQuery({
    queryKey: ["vote_acts"],
    queryFn: fetchVoteActs,
  });

  const {
    data: judges,
    isLoading: loadingJudges,
    error: errorJudges,
  } = useQuery({
    queryKey: ["vote_judges"],
    queryFn: fetchVoteJudges,
  });

  const {
    data: criteria,
    isLoading: loadingCriteria,
    error: errorCriteria,
  } = useQuery({
    queryKey: ["vote_scoring_criteria"],
    queryFn: fetchVoteScoringCriteria,
  });

  const { data: systemSettings, isLoading: loadingSettings } = useQuery({
    queryKey: ["voting_settings"],
    queryFn: fetchVotingSettings,
  });

  // Check permissions dynamically (NO HARDCODE)
  const { can } = usePermissions();

  // Tab visibility checks using dynamic permission paths
  const canViewSettingsTab = can.check("vote_show.admin.settings.view");
  const canViewJudgesTab = can.check("vote_show.admin.judges.view");
  const canViewActsTab = can.check("vote_show.admin.acts.view");
  const canViewCriteriaTab = can.check("vote_show.admin.categories.view"); // Using categories as criteria

  // Write permissions
  const canEditSettings = can.check("vote_show.admin.settings.edit");
  const canManageJudges =
    can.check("vote_show.admin.judges.add") ||
    can.check("vote_show.admin.judges.edit");
  const canManageActs =
    can.check("vote_show.admin.acts.add") ||
    can.check("vote_show.admin.acts.edit");
  const canManageCriteria =
    can.check("vote_show.admin.categories.add") ||
    can.check("vote_show.admin.categories.edit");

  // Legacy admin check for backward compatibility
  const isAdmin = can.canManageVoteShow();
  const canWrite = isAdmin;

  // URL params for tab navigation
  const [searchParams, setSearchParams] = useSearchParams();

  // Determine available tabs based on permissions
  const availableTabs = [
    { value: "judges", canView: canViewJudgesTab },
    { value: "acts", canView: canViewActsTab },
    { value: "criteria", canView: canViewCriteriaTab },
    { value: "settings", canView: canViewSettingsTab },
  ].filter((tab) => tab.canView);

  // Set default tab to first available tab
  const defaultTab = availableTabs[0]?.value || "judges";
  const activeTab = searchParams.get("tab") || defaultTab;

  // Settings tab state
  const [isDirty, setIsDirty] = React.useState(false);
  const [settings, setSettings] = React.useState<Partial<VotingSystemSettings>>(
    {
      contest_name: "Cuộc thi tài năng",
      contest_description: "",
      contest_start_date: "",
      contest_end_date: "",
      scoring_deadline: "",
      allow_judge_comments: true,
      show_partial_results: false,
      require_all_criteria: true,
      auto_send_reminders: true,
      reminder_frequency_hours: 24,
      max_score_per_criteria: 20,
      email_notifications_enabled: true,
      public_results_enabled: true,
      judge_can_edit_scores: true,
    },
  );

  // Initialize settings from DB
  React.useEffect(() => {
    if (systemSettings) {
      setSettings(systemSettings);
    }
  }, [systemSettings]);

  // Local form states
  const [newActName, setNewActName] = React.useState("");
  const [newActDesc, setNewActDesc] = React.useState("");
  const [editingAct, setEditingAct] = React.useState<
    Record<string, { name: string; description: string }>
  >({});

  const [newJudgeName, setNewJudgeName] = React.useState("");
  const [newJudgeEmail, setNewJudgeEmail] = React.useState("");
  const [editingJudge, setEditingJudge] = React.useState<
    Record<string, Partial<VoteJudge>>
  >({});

  const [newCriteriaName, setNewCriteriaName] = React.useState("");
  const [newCriteriaDesc, setNewCriteriaDesc] = React.useState("");
  const [newCriteriaWeight, setNewCriteriaWeight] = React.useState("1.0");
  const [newCriteriaMinScore, setNewCriteriaMinScore] = React.useState("0");
  const [newCriteriaMaxScore, setNewCriteriaMaxScore] = React.useState("20");
  const [editingCriteria, setEditingCriteria] = React.useState<
    Record<string, Partial<VoteScoringCriteria>>
  >({});

  // Email states
  const [emailSending, setEmailSending] = React.useState<
    Record<string, boolean>
  >({});
  const [contestName, setContestName] = React.useState("Cuộc thi tài năng");
  const [contestDescription, setContestDescription] = React.useState("");
  const [contestDeadline, setContestDeadline] = React.useState("");

  // Email handlers
  const handleSendJudgeInvitation = async (judge: VoteJudge) => {
    if (!judge.email || !judge.genlink) {
      toast.error("Giám khảo cần có email và link chấm điểm");
      return;
    }

    setEmailSending((prev) => ({ ...prev, [judge.id]: true }));

    try {
      await VoteEmailService.sendJudgeInvitation(
        judge,
        contestName,
        contestDescription || undefined,
        contestDeadline || undefined,
      );
      toast.success(`Đã gửi email mời cho ${judge.name}`);
    } catch (error) {
      console.error("Email send error:", error);
      toast.error(
        `Lỗi gửi email: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      setEmailSending((prev) => ({ ...prev, [judge.id]: false }));
    }
  };

  const handleSendBulkInvitations = async () => {
    const judgesWithEmailAndLink =
      judges?.filter((j) => j.email && j.genlink) || [];

    if (judgesWithEmailAndLink.length === 0) {
      toast.error("Không có giám khảo nào có đầy đủ email và link chấm điểm");
      return;
    }

    setEmailSending((prev) => ({ ...prev, bulk: true }));

    try {
      const result = await VoteEmailService.sendBulkJudgeInvitations(
        judgesWithEmailAndLink,
        contestName,
        contestDescription || undefined,
        contestDeadline || undefined,
        () => {
          // Progress callback not needed
        },
      );

      toast.success(`Đã gửi email cho ${result.success.length} giám khảo`);

      if (result.failed.length > 0) {
        toast.warning(`${result.failed.length} email không gửi được`);
      }
    } catch (error) {
      toast.error(
        `Lỗi gửi email hàng loạt: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      setEmailSending((prev) => ({ ...prev, bulk: false }));
    }
  };

  // Mutations for Acts
  const mCreateAct = useMutation({
    mutationFn: async ({
      name,
      description,
    }: {
      name: string;
      description: string;
    }) => {
      const { error } = await supabase.from("vote_acts").insert({
        name,
        description: description || null,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_acts"] });
      toast.success("Đã thêm tiết mục");
      setNewActName("");
      setNewActDesc("");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể thêm tiết mục"),
  });

  const mUpdateAct = useMutation({
    mutationFn: async ({
      id,
      name,
      description,
    }: {
      id: string;
      name: string;
      description: string;
    }) => {
      const { error } = await supabase
        .from("vote_acts")
        .update({
          name,
          description: description || null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_acts"] });
      toast.success("Đã cập nhật tiết mục");
    },
    onError: (e: Error) =>
      toast.error(e.message || "Không thể cập nhật tiết mục"),
  });

  const mDeleteAct = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vote_acts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_acts"] });
      toast.success("Đã xóa tiết mục");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể xóa tiết mục"),
  });

  // Mutations for Judges
  const mCreateJudge = useMutation({
    mutationFn: async ({ name, email }: { name: string; email?: string }) => {
      const { error } = await supabase.from("vote_judges").insert({
        name,
        email: email || null,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_judges"] });
      toast.success("Đã thêm giám khảo");
      setNewJudgeName("");
      setNewJudgeEmail("");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể thêm giám khảo"),
  });

  const mUpdateJudge = useMutation({
    mutationFn: async ({
      id,
      name,
      email,
    }: {
      id: string;
      name: string;
      email?: string;
    }) => {
      const { error } = await supabase
        .from("vote_judges")
        .update({
          name,
          email: email || null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_judges"] });
      toast.success("Đã cập nhật giám khảo");
    },
    onError: (e: Error) =>
      toast.error(e.message || "Không thể cập nhật giám khảo"),
  });

  const mDeleteJudge = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("vote_judges")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_judges"] });
      toast.success("Đã xóa giám khảo");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể xóa giám khảo"),
  });

  // Generate judge token and update genlink
  const mCreateJudgeToken = useMutation({
    mutationFn: async (judgeId: string) => {
      const expiresAt = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000,
      ).toISOString();
      const { data, error } = await supabase
        .from("vote_judge_tokens")
        .insert({
          judge_id: judgeId,
          expires_at: expiresAt,
        })
        .select("token")
        .single();
      if (error) throw error;

      const link = generateJudgeLink(data.token);
      const { error: updateError } = await supabase
        .from("vote_judges")
        .update({ genlink: link })
        .eq("id", judgeId);
      if (updateError) console.warn("Không thể cập nhật genlink:", updateError);

      return { token: data.token as string, link };
    },
    onSuccess: async ({ link }) => {
      qc.invalidateQueries({ queryKey: ["vote_judges"] });
      try {
        await navigator.clipboard.writeText(link);
        toast.success("Đã tạo và sao chép link chấm điểm cho giám khảo");
      } catch {
        toast.success("Đã tạo link chấm điểm cho giám khảo");
      }
    },
    onError: (e: Error) => toast.error(e.message || "Không thể tạo link"),
  });

  // Mutations for Scoring Criteria
  const mCreateCriteria = useMutation({
    mutationFn: async (data: {
      name: string;
      description: string;
      weight: number;
      min_score: number;
      max_score: number;
      display_order: number;
    }) => {
      const { error } = await supabase.from("vote_scoring_criteria").insert({
        ...data,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_scoring_criteria"] });
      toast.success("Đã thêm tiêu chí");
      setNewCriteriaName("");
      setNewCriteriaDesc("");
      setNewCriteriaWeight("1.0");
      setNewCriteriaMinScore("0");
      setNewCriteriaMaxScore("20");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể thêm tiêu chí"),
  });

  const mUpdateCriteria = useMutation({
    mutationFn: async ({
      id,
      ...data
    }: { id: string } & Partial<VoteScoringCriteria>) => {
      const { error } = await supabase
        .from("vote_scoring_criteria")
        .update(data)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_scoring_criteria"] });
      toast.success("Đã cập nhật tiêu chí");
    },
    onError: (e: Error) =>
      toast.error(e.message || "Không thể cập nhật tiêu chí"),
  });

  const mDeleteCriteria = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("vote_scoring_criteria")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vote_scoring_criteria"] });
      toast.success("Đã xóa tiêu chí");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể xóa tiêu chí"),
  });

  // Mutations for Settings
  const mSaveSettings = useMutation({
    mutationFn: async (newSettings: Partial<VotingSystemSettings>) => {
      const { error } = await supabase.from("vote_system_settings").upsert(
        [
          {
            id: systemSettings?.id || "default",
            ...newSettings,
            updated_at: new Date().toISOString(),
          },
        ],
        {
          onConflict: "id",
        },
      );

      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["voting_settings"] });
      toast.success("Đã lưu cài đặt hệ thống");
      setIsDirty(false);
    },
    onError: (error) => {
      toast.error(
        `Lỗi lưu cài đặt: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    },
  });

  // Helper functions for Settings tab
  const updateSetting = (
    key: keyof VotingSystemSettings,
    value: string | boolean | number,
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleSaveSettings = () => {
    if (!canWrite) {
      toast.error("Cần quyền admin để thay đổi cài đặt");
      return;
    }
    mSaveSettings.mutate(settings);
  };

  const handleResetSettings = () => {
    if (systemSettings) {
      setSettings(systemSettings);
    } else {
      setSettings({
        contest_name: "Cuộc thi tài năng",
        contest_description: "",
        contest_start_date: "",
        contest_end_date: "",
        scoring_deadline: "",
        allow_judge_comments: true,
        show_partial_results: false,
        require_all_criteria: true,
        auto_send_reminders: true,
        reminder_frequency_hours: 24,
        max_score_per_criteria: 20,
        email_notifications_enabled: true,
        public_results_enabled: true,
        judge_can_edit_scores: true,
      });
    }
    setIsDirty(false);
  };

  // Reset all scores function
  const resetAllScores = async () => {
    if (!canWrite) {
      toast.error("Cần quyền admin để thực hiện chức năng này");
      return;
    }

    if (
      !confirm(
        "⚠️ CẢNH BÁO: Bạn có chắc muốn xóa TẤT CẢ điểm từ database?\n\nHành động này sẽ:\n• Xóa tất cả điểm của giám khảo\n• Xóa tất cả điểm chi tiết theo tiêu chí\n• KHÔNG THỂ HOÀN TÁC!",
      )
    ) {
      return;
    }

    try {
      const confirmation = prompt("Để xác nhận, hãy gõ: XOA TAT CA");
      if (confirmation !== "XOA TAT CA") {
        toast.error("Hủy bỏ - Không nhập đúng cụm từ xác nhận");
        return;
      }

      toast.loading("Đang xóa tất cả điểm...");

      // Clear all detailed scores first (due to foreign key constraints)
      const { error: detailedError } = await supabase
        .from("vote_detailed_scores")
        .delete()
        .gte("id", "00000000-0000-0000-0000-000000000000");

      if (detailedError) {
        toast.error("Lỗi xóa điểm chi tiết: " + detailedError.message);
        return;
      }

      // Then clear total scores
      const { error: scoresError } = await supabase
        .from("vote_scores")
        .delete()
        .gte("id", "00000000-0000-0000-0000-000000000000");

      if (scoresError) {
        toast.error("Lỗi xóa điểm tổng: " + scoresError.message);
        return;
      }

      toast.success("✅ Đã xóa tất cả điểm từ database thành công");
    } catch (error) {
      toast.error("Lỗi hệ thống: " + (error as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <PageHeader
        title="Quản lý hệ thống Voting"
        description="Quản lý giám khảo, tiết mục, tiêu chí và gửi email mời chấm điểm"
        badge="ADMIN"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Voting", href: "/voting" },
          { label: "Quản trị", href: "/voting/admin" },
        ]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open("/voting/dashboard", "_self")}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Settings className="h-4 w-4 mr-2" />
              Dashboard Voting
            </Button>
          </>
        }
      />

      <main className="container mx-auto px-4 pb-12 max-w-6xl">
        {!canWrite && (
          <Card className="border-amber-200 bg-amber-50 mt-6">
            <CardContent className="py-4">
              <div className="flex items-center gap-2">
                <div className="text-amber-600">⚠️</div>
                <p className="text-sm text-amber-700">
                  <strong>Chế độ chỉ đọc:</strong> Cần quyền admin để
                  thêm/sửa/xóa dữ liệu voting.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs
          value={activeTab}
          onValueChange={(value) => setSearchParams({ tab: value })}
          className="mt-6"
        >
          <TabsList
            className={`grid w-full mb-8`}
            style={{
              gridTemplateColumns: `repeat(${availableTabs.length}, 1fr)`,
            }}
          >
            {canViewJudgesTab && (
              <TabsTrigger value="judges" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Giám khảo</span>
              </TabsTrigger>
            )}
            {canViewActsTab && (
              <TabsTrigger value="acts" className="flex items-center gap-2">
                <Music className="h-4 w-4" />
                <span className="hidden sm:inline">Tiết mục</span>
              </TabsTrigger>
            )}
            {canViewCriteriaTab && (
              <TabsTrigger value="criteria" className="flex items-center gap-2">
                <Award className="h-4 w-4" />
                <span className="hidden sm:inline">Tiêu chí</span>
              </TabsTrigger>
            )}
            {canViewSettingsTab && (
              <TabsTrigger value="settings" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                <span className="hidden sm:inline">Cài đặt</span>
              </TabsTrigger>
            )}
          </TabsList>

          {/* Tab: Acts Management - Only render if user has permission */}
          {canViewActsTab && (
            <TabsContent value="acts" className="space-y-6">
              <section>
                <Card>
                  <CardHeader>
                    <CardTitle>Quản lý Tiết mục</CardTitle>
                    <CardDescription>
                      Thêm, sửa, xóa các tiết mục tham gia voting
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                      <div>
                        <Label
                          htmlFor="act-name"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Tên tiết mục
                        </Label>
                        <Input
                          id="act-name"
                          placeholder="Tên tiết mục"
                          value={newActName}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setNewActName(e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="act-desc"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Mô tả (tuỳ chọn)
                        </Label>
                        <Input
                          id="act-desc"
                          placeholder="Mô tả (tuỳ chọn)"
                          value={newActDesc}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setNewActDesc(e.target.value)
                          }
                        />
                      </div>
                      <Button
                        onClick={() =>
                          canWrite
                            ? mCreateAct.mutate({
                                name: newActName.trim(),
                                description: newActDesc.trim(),
                              })
                            : toast.error("Cần quyền admin")
                        }
                        disabled={
                          !canWrite ||
                          mCreateAct.isPending ||
                          !newActName.trim()
                        }
                        className="w-full"
                      >
                        Thêm tiết mục
                      </Button>
                    </div>
                    <Separator />

                    {loadingActs ? (
                      <div className="text-sm text-muted-foreground">
                        Đang tải...
                      </div>
                    ) : errorActs ? (
                      <div className="text-sm text-destructive">
                        Lỗi:{" "}
                        {errorActs instanceof Error
                          ? errorActs.message
                          : "Unknown error"}
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[60px] text-center">
                              STT
                            </TableHead>
                            <TableHead>Tên</TableHead>
                            <TableHead>Mô tả</TableHead>
                            <TableHead className="text-right">
                              Hành động
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {acts?.map((act, idx) => {
                            const state = editingAct[act.id] ?? {
                              name: act.name,
                              description: act.description ?? "",
                            };
                            const editing = editingAct[act.id] !== undefined;
                            return (
                              <TableRow key={act.id}>
                                <TableCell className="font-medium text-center">
                                  {(1 - 1) * 100 + idx + 1}
                                </TableCell>
                                <TableCell>
                                  {editing ? (
                                    <Input
                                      value={state.name}
                                      onChange={(
                                        e: React.ChangeEvent<HTMLInputElement>,
                                      ) =>
                                        setEditingAct({
                                          ...editingAct,
                                          [act.id]: {
                                            ...state,
                                            name: e.target.value,
                                          },
                                        })
                                      }
                                    />
                                  ) : (
                                    <span className="text-base font-medium text-primary">
                                      {act.name}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {editing ? (
                                    <Input
                                      value={state.description}
                                      onChange={(
                                        e: React.ChangeEvent<HTMLInputElement>,
                                      ) =>
                                        setEditingAct({
                                          ...editingAct,
                                          [act.id]: {
                                            ...state,
                                            description: e.target.value,
                                          },
                                        })
                                      }
                                    />
                                  ) : (
                                    <span className="text-muted-foreground">
                                      {act.description || "—"}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell className="text-right">
                                  {editing ? (
                                    <div className="inline-flex gap-2">
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        onClick={() =>
                                          setEditingAct((s) => {
                                            const { [act.id]: _, ...rest } = s;
                                            return rest;
                                          })
                                        }
                                      >
                                        Hủy
                                      </Button>
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          if (!canWrite)
                                            return toast.error(
                                              "Cần quyền admin",
                                            );
                                          mUpdateAct.mutate({
                                            id: act.id,
                                            name: state.name.trim(),
                                            description:
                                              state.description.trim(),
                                          });
                                          setEditingAct((s) => {
                                            const { [act.id]: _, ...rest } = s;
                                            return rest;
                                          });
                                        }}
                                        disabled={
                                          !canWrite ||
                                          !state.name.trim() ||
                                          mUpdateAct.isPending
                                        }
                                      >
                                        {mUpdateAct.isPending
                                          ? "Đang lưu..."
                                          : "Lưu"}
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex gap-2 items-center">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          setEditingAct({
                                            ...editingAct,
                                            [act.id]: {
                                              name: act.name,
                                              description:
                                                act.description ?? "",
                                            },
                                          })
                                        }
                                      >
                                        Sửa
                                      </Button>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                          >
                                            <MoreVertical className="h-4 w-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          <DropdownMenuItem
                                            onClick={() =>
                                              canWrite
                                                ? mDeleteAct.mutate(act.id)
                                                : toast.error("Cần quyền admin")
                                            }
                                            className="text-destructive focus:text-destructive cursor-pointer"
                                          >
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Xóa tiết mục
                                          </DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </div>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </section>
            </TabsContent>
          )}

          {/* Tab: Judges Management - Only render if user has permission */}
          {canViewJudgesTab && (
            <TabsContent value="judges" className="space-y-6">
              {/* Contest Settings - for email context */}
              <section>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5" />
                      Thông tin cuộc thi
                    </CardTitle>
                    <CardDescription>
                      Cài đặt thông tin cuộc thi để gửi email mời giám khảo
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label htmlFor="contest-name">Tên cuộc thi</Label>
                        <Input
                          id="contest-name"
                          value={contestName}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setContestName(e.target.value)
                          }
                          placeholder="VD: Cuộc thi tài năng 2024"
                        />
                      </div>
                      <div>
                        <Label htmlFor="contest-deadline">
                          Hạn chót chấm điểm
                        </Label>
                        <Input
                          id="contest-deadline"
                          type="datetime-local"
                          value={contestDeadline}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setContestDeadline(e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="contest-description">
                        Mô tả cuộc thi
                      </Label>
                      <Textarea
                        id="contest-description"
                        value={contestDescription}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                          setContestDescription(e.target.value)
                        }
                        placeholder="Thông tin về cuộc thi, quy tắc, giải thưởng..."
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>
              </section>

              {/* Judges Management */}
              <section>
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Quản lý Giám khảo</CardTitle>
                        <CardDescription>
                          Thêm, sửa, xóa giám khảo và tạo link chấm điểm
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={handleSendBulkInvitations}
                          disabled={
                            !canWrite ||
                            emailSending.bulk ||
                            !judges?.some((j) => j.email && j.genlink)
                          }
                          className="text-green-600 border-green-300 hover:bg-green-50"
                        >
                          {emailSending.bulk ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600 mr-2"></div>
                              Đang gửi...
                            </>
                          ) : (
                            <>
                              <Send className="h-4 w-4 mr-2" />
                              Gửi email hàng loạt
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                      <div>
                        <Label
                          htmlFor="judge-name"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Tên giám khảo
                        </Label>
                        <Input
                          id="judge-name"
                          placeholder="Tên giám khảo"
                          value={newJudgeName}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setNewJudgeName(e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="judge-email"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Email (tuỳ chọn)
                        </Label>
                        <Input
                          id="judge-email"
                          type="email"
                          placeholder="Email (tuỳ chọn)"
                          value={newJudgeEmail}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setNewJudgeEmail(e.target.value)
                          }
                        />
                      </div>
                      <Button
                        onClick={() =>
                          canWrite
                            ? mCreateJudge.mutate({
                                name: newJudgeName.trim(),
                                email: newJudgeEmail.trim(),
                              })
                            : toast.error("Cần quyền admin")
                        }
                        disabled={
                          !canWrite ||
                          mCreateJudge.isPending ||
                          !newJudgeName.trim()
                        }
                        className="w-full"
                      >
                        Thêm giám khảo
                      </Button>
                    </div>
                    <Separator />

                    {loadingJudges ? (
                      <div className="text-sm text-muted-foreground">
                        Đang tải...
                      </div>
                    ) : errorJudges ? (
                      <div className="text-sm text-destructive">
                        Lỗi:{" "}
                        {errorJudges instanceof Error
                          ? errorJudges.message
                          : "Unknown error"}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[60px] text-center">
                                STT
                              </TableHead>
                              <TableHead>Tên</TableHead>
                              <TableHead>Email</TableHead>
                              <TableHead className="hidden md:table-cell">
                                Link chấm điểm
                              </TableHead>
                              <TableHead className="text-right">
                                Hành động
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {judges?.map((judge, idx) => {
                              const editState = editingJudge[judge.id] ?? {
                                name: judge.name,
                                email: judge.email ?? "",
                              };
                              const editing =
                                editingJudge[judge.id] !== undefined;

                              return (
                                <TableRow key={judge.id}>
                                  <TableCell className="font-medium text-center">
                                    {(1 - 1) * 100 + idx + 1}
                                  </TableCell>
                                  <TableCell>
                                    {editing ? (
                                      <Input
                                        value={editState.name || ""}
                                        onChange={(
                                          e: React.ChangeEvent<HTMLInputElement>,
                                        ) =>
                                          setEditingJudge({
                                            ...editingJudge,
                                            [judge.id]: {
                                              ...editState,
                                              name: e.target.value,
                                            },
                                          })
                                        }
                                      />
                                    ) : (
                                      <div className="inline-flex items-center">
                                        <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 text-sm font-semibold rounded-full shadow-sm">
                                          👨‍⚖️ {judge.name}
                                        </span>
                                      </div>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {editing ? (
                                      <Input
                                        type="email"
                                        value={editState.email || ""}
                                        onChange={(
                                          e: React.ChangeEvent<HTMLInputElement>,
                                        ) =>
                                          setEditingJudge({
                                            ...editingJudge,
                                            [judge.id]: {
                                              ...editState,
                                              email: e.target.value,
                                            },
                                          })
                                        }
                                      />
                                    ) : (
                                      <span className="text-muted-foreground">
                                        {judge.email || "—"}
                                      </span>
                                    )}
                                  </TableCell>
                                  <TableCell className="hidden md:table-cell max-w-xs">
                                    {judge.genlink ? (
                                      <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                          <Badge
                                            variant="secondary"
                                            className="text-xs"
                                          >
                                            Link OK
                                          </Badge>
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={async () => {
                                              try {
                                                await navigator.clipboard.writeText(
                                                  judge.genlink!,
                                                );
                                                toast.success(
                                                  "Đã sao chép link chấm điểm",
                                                );
                                              } catch {
                                                toast.error(
                                                  "Không thể sao chép",
                                                );
                                              }
                                            }}
                                          >
                                            <Copy className="h-3 w-3" />
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            asChild
                                          >
                                            <a
                                              href={judge.genlink}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              title="Mở link chấm điểm"
                                            >
                                              <ExternalLink className="h-3 w-3" />
                                            </a>
                                          </Button>
                                        </div>
                                        <div className="text-xs text-green-600">
                                          ⏱️ 7 ngày
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="text-muted-foreground text-sm">
                                        <div className="text-xs">
                                          Chưa có link
                                        </div>
                                      </div>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {editing ? (
                                      <div className="flex flex-col sm:flex-row gap-1">
                                        <Button
                                          size="sm"
                                          variant="secondary"
                                          onClick={() =>
                                            setEditingJudge((s) => {
                                              const { [judge.id]: _, ...rest } =
                                                s;
                                              return rest;
                                            })
                                          }
                                        >
                                          Hủy
                                        </Button>
                                        <Button
                                          size="sm"
                                          onClick={() => {
                                            if (!canWrite)
                                              return toast.error(
                                                "Cần quyền admin",
                                              );
                                            mUpdateJudge.mutate({
                                              id: judge.id,
                                              name:
                                                editState.name?.trim() || "",
                                              email:
                                                editState.email?.trim() ||
                                                undefined,
                                            });
                                            setEditingJudge((s) => {
                                              const { [judge.id]: _, ...rest } =
                                                s;
                                              return rest;
                                            });
                                          }}
                                          disabled={
                                            !canWrite || !editState.name?.trim()
                                          }
                                        >
                                          Lưu
                                        </Button>
                                      </div>
                                    ) : (
                                      <div className="inline-flex gap-2 items-center">
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() =>
                                            setEditingJudge({
                                              ...editingJudge,
                                              [judge.id]: {
                                                name: judge.name,
                                                email: judge.email || "",
                                              },
                                            })
                                          }
                                        >
                                          Sửa
                                        </Button>
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className="h-8 w-8"
                                            >
                                              <MoreVertical className="h-4 w-4" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent
                                            align="end"
                                            className="w-52"
                                          >
                                            <DropdownMenuItem
                                              onClick={() =>
                                                canWrite
                                                  ? mCreateJudgeToken.mutate(
                                                      judge.id,
                                                    )
                                                  : toast.error(
                                                      "Cần quyền admin",
                                                    )
                                              }
                                              disabled={
                                                !canWrite ||
                                                mCreateJudgeToken.isPending
                                              }
                                              className="cursor-pointer"
                                            >
                                              <Copy className="h-4 w-4 mr-2" />
                                              {judge.genlink
                                                ? "Làm mới link chấm"
                                                : "Tạo link chấm điểm"}
                                            </DropdownMenuItem>

                                            {judge.genlink && (
                                              <DropdownMenuItem
                                                onClick={async () => {
                                                  try {
                                                    await navigator.clipboard.writeText(
                                                      judge.genlink!,
                                                    );
                                                    toast.success(
                                                      "Đã sao chép link chấm điểm",
                                                    );
                                                  } catch {
                                                    toast.error(
                                                      "Không thể sao chép",
                                                    );
                                                  }
                                                }}
                                                className="cursor-pointer"
                                              >
                                                <Copy className="h-4 w-4 mr-2" />
                                                Sao chép link
                                              </DropdownMenuItem>
                                            )}

                                            {judge.genlink && (
                                              <DropdownMenuItem
                                                asChild
                                                className="cursor-pointer"
                                              >
                                                <a
                                                  href={judge.genlink}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                >
                                                  <ExternalLink className="h-4 w-4 mr-2" />
                                                  Mở link chấm
                                                </a>
                                              </DropdownMenuItem>
                                            )}

                                            {judge.email && judge.genlink && (
                                              <DropdownMenuItem
                                                onClick={() =>
                                                  handleSendJudgeInvitation(
                                                    judge,
                                                  )
                                                }
                                                disabled={
                                                  !canWrite ||
                                                  emailSending[judge.id]
                                                }
                                                className="text-green-600 focus:text-green-700 cursor-pointer"
                                              >
                                                <Mail className="h-4 w-4 mr-2" />
                                                Gửi email mời
                                              </DropdownMenuItem>
                                            )}

                                            <DropdownMenuSeparator />

                                            <DropdownMenuItem
                                              onClick={() =>
                                                canWrite
                                                  ? mDeleteJudge.mutate(
                                                      judge.id,
                                                    )
                                                  : toast.error(
                                                      "Cần quyền admin",
                                                    )
                                              }
                                              className="text-destructive focus:text-destructive cursor-pointer"
                                            >
                                              <Trash2 className="h-4 w-4 mr-2" />
                                              Xóa giám khảo
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      </div>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </section>
            </TabsContent>
          )}

          {/* Tab: Scoring Criteria Management - Only render if user has permission */}
          {canViewCriteriaTab && (
            <TabsContent value="criteria" className="space-y-6">
              <section>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5" />
                      Tiêu chí chấm điểm
                    </CardTitle>
                    <CardDescription>
                      Thiết lập các tiêu chí chấm điểm. Tổng điểm = tổng tất cả
                      tiêu chí × trọng số.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Scoring explanation */}
                    {criteria && criteria.length > 0 && (
                      <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm font-medium mb-3 text-blue-800">
                          📋 Hướng dẫn tính điểm:
                        </p>
                        <div className="text-xs space-y-2 text-blue-700">
                          <div>
                            <strong>• Công thức:</strong> Tổng điểm = Σ(Điểm
                            từng tiêu chí × Trọng số)
                          </div>
                          <div className="font-bold border-t pt-2 mt-3 text-blue-800">
                            💯 Điểm tối đa:{" "}
                            {criteria
                              .filter((c) => c.is_active)
                              .reduce(
                                (sum, c) => sum + c.max_score * c.weight,
                                0,
                              )}{" "}
                            điểm
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
                      <div>
                        <Label
                          htmlFor="crit-name"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Tên tiêu chí
                        </Label>
                        <Input
                          id="crit-name"
                          placeholder="Tên tiêu chí"
                          value={newCriteriaName}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setNewCriteriaName(e.target.value)
                          }
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label
                          htmlFor="crit-desc"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Mô tả hướng dẫn
                        </Label>
                        <Textarea
                          id="crit-desc"
                          placeholder="Mô tả hướng dẫn"
                          value={newCriteriaDesc}
                          onChange={(
                            e: React.ChangeEvent<HTMLTextAreaElement>,
                          ) => setNewCriteriaDesc(e.target.value)}
                          rows={1}
                          className="min-h-[40px] resize-y"
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="crit-weight"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Trọng số
                        </Label>
                        <Input
                          id="crit-weight"
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="10.0"
                          placeholder="Trọng số (1.0)"
                          value={newCriteriaWeight}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setNewCriteriaWeight(e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="crit-min"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Điểm min
                        </Label>
                        <Input
                          id="crit-min"
                          type="number"
                          min="0"
                          max="100"
                          placeholder="Điểm min"
                          value={newCriteriaMinScore}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setNewCriteriaMinScore(e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="crit-max"
                          className="text-xs font-semibold mb-1 block"
                        >
                          Điểm max
                        </Label>
                        <Input
                          id="crit-max"
                          type="number"
                          min="1"
                          max="100"
                          placeholder="Điểm max"
                          value={newCriteriaMaxScore}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setNewCriteriaMaxScore(e.target.value)
                          }
                        />
                      </div>
                    </div>
                    <Button
                      onClick={() => {
                        if (!canWrite) return toast.error("Cần quyền admin");
                        if (!newCriteriaName.trim())
                          return toast.error("Nhập tên tiêu chí");

                        const weight = parseFloat(newCriteriaWeight) || 1.0;
                        const minScore = parseInt(newCriteriaMinScore) || 0;
                        const maxScore = parseInt(newCriteriaMaxScore) || 20;

                        if (minScore >= maxScore)
                          return toast.error("Điểm min phải nhỏ hơn điểm max");

                        const nextOrder =
                          Math.max(
                            ...(criteria?.map((c) => c.display_order) || [0]),
                          ) + 1;
                        mCreateCriteria.mutate({
                          name: newCriteriaName.trim(),
                          description: newCriteriaDesc.trim(),
                          weight,
                          min_score: minScore,
                          max_score: maxScore,
                          display_order: nextOrder,
                        });
                      }}
                      disabled={
                        !canWrite ||
                        mCreateCriteria.isPending ||
                        !newCriteriaName.trim()
                      }
                      className="w-full sm:w-auto"
                    >
                      Thêm tiêu chí
                    </Button>
                    <Separator />

                    {loadingCriteria ? (
                      <div className="text-sm text-muted-foreground">
                        Đang tải...
                      </div>
                    ) : errorCriteria ? (
                      <div className="text-sm text-destructive">
                        Lỗi:{" "}
                        {errorCriteria instanceof Error
                          ? errorCriteria.message
                          : "Unknown error"}
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[60px] text-center">
                              STT
                            </TableHead>
                            <TableHead>Tên tiêu chí</TableHead>
                            <TableHead>Mô tả</TableHead>
                            <TableHead>Trọng số</TableHead>
                            <TableHead>Min/Max</TableHead>
                            <TableHead>Trạng thái</TableHead>
                            <TableHead className="text-right">
                              Hành động
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {criteria?.map((criterion) => {
                            const editState = editingCriteria[criterion.id] ?? {
                              name: criterion.name,
                              description: criterion.description || "",
                              weight: criterion.weight,
                              min_score: criterion.min_score,
                              max_score: criterion.max_score,
                              is_active: criterion.is_active,
                              display_order: criterion.display_order,
                            };
                            const editing =
                              editingCriteria[criterion.id] !== undefined;

                            return (
                              <TableRow key={criterion.id}>
                                <TableCell className="font-medium text-center">
                                  {(1 - 1) * 100 + criterion.display_order}
                                </TableCell>
                                <TableCell>
                                  {editing ? (
                                    <Input
                                      value={editState.name || ""}
                                      onChange={(
                                        e: React.ChangeEvent<HTMLInputElement>,
                                      ) =>
                                        setEditingCriteria({
                                          ...editingCriteria,
                                          [criterion.id]: {
                                            ...editState,
                                            name: e.target.value,
                                          },
                                        })
                                      }
                                    />
                                  ) : (
                                    criterion.name
                                  )}
                                </TableCell>
                                <TableCell>
                                  {editing ? (
                                    <Textarea
                                      value={editState.description || ""}
                                      onChange={(
                                        e: React.ChangeEvent<HTMLTextAreaElement>,
                                      ) =>
                                        setEditingCriteria({
                                          ...editingCriteria,
                                          [criterion.id]: {
                                            ...editState,
                                            description: e.target.value,
                                          },
                                        })
                                      }
                                    />
                                  ) : (
                                    <span className="text-muted-foreground">
                                      {criterion.description || "—"}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {editing ? (
                                    <Input
                                      type="number"
                                      step="0.1"
                                      min="0.1"
                                      max="100"
                                      value={editState.weight || 1}
                                      onChange={(
                                        e: React.ChangeEvent<HTMLInputElement>,
                                      ) =>
                                        setEditingCriteria({
                                          ...editingCriteria,
                                          [criterion.id]: {
                                            ...editState,
                                            weight:
                                              parseFloat(e.target.value) || 1.0,
                                          },
                                        })
                                      }
                                    />
                                  ) : (
                                    <Badge variant="outline">
                                      {criterion.weight}x
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {editing ? (
                                    <div className="flex gap-1">
                                      <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={editState.min_score || 0}
                                        onChange={(
                                          e: React.ChangeEvent<HTMLInputElement>,
                                        ) =>
                                          setEditingCriteria({
                                            ...editingCriteria,
                                            [criterion.id]: {
                                              ...editState,
                                              min_score:
                                                parseInt(e.target.value) || 0,
                                            },
                                          })
                                        }
                                        className="w-16"
                                      />
                                      <span className="flex items-center text-muted-foreground">
                                        -
                                      </span>
                                      <Input
                                        type="number"
                                        min="1"
                                        max="100"
                                        value={editState.max_score || 20}
                                        onChange={(
                                          e: React.ChangeEvent<HTMLInputElement>,
                                        ) =>
                                          setEditingCriteria({
                                            ...editingCriteria,
                                            [criterion.id]: {
                                              ...editState,
                                              max_score:
                                                parseInt(e.target.value) || 20,
                                            },
                                          })
                                        }
                                        className="w-16"
                                      />
                                    </div>
                                  ) : (
                                    <Badge variant="secondary">
                                      {criterion.min_score} -{" "}
                                      {criterion.max_score}
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {editing ? (
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        checked={editState.is_active ?? true}
                                        onCheckedChange={(checked: boolean) =>
                                          setEditingCriteria({
                                            ...editingCriteria,
                                            [criterion.id]: {
                                              ...editState,
                                              is_active: checked,
                                            },
                                          })
                                        }
                                      />
                                      <Label>Kích hoạt</Label>
                                    </div>
                                  ) : (
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        checked={criterion.is_active}
                                        disabled={
                                          !canWrite || mUpdateCriteria.isPending
                                        }
                                        onCheckedChange={(checked: boolean) => {
                                          if (!canWrite)
                                            return toast.error(
                                              "Cần quyền admin",
                                            );
                                          mUpdateCriteria.mutate({
                                            id: criterion.id,
                                            is_active: checked,
                                          });
                                        }}
                                      />
                                      <span className="text-sm font-medium">
                                        {criterion.is_active
                                          ? "Kích hoạt"
                                          : "Tạm dừng"}
                                      </span>
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-right">
                                  {editing ? (
                                    <div className="inline-flex gap-2">
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        onClick={() =>
                                          setEditingCriteria((s) => {
                                            const {
                                              [criterion.id]: _,
                                              ...rest
                                            } = s;
                                            return rest;
                                          })
                                        }
                                      >
                                        Hủy
                                      </Button>
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          if (!canWrite)
                                            return toast.error(
                                              "Cần quyền admin",
                                            );
                                          if (
                                            (editState.min_score ?? 0) >=
                                            (editState.max_score ?? 1)
                                          ) {
                                            return toast.error(
                                              "Điểm min phải nhỏ hơn điểm max",
                                            );
                                          }

                                          mUpdateCriteria.mutate({
                                            id: criterion.id,
                                            ...editState,
                                            name: editState.name?.trim() || "",
                                            description:
                                              editState.description?.trim() ||
                                              "",
                                          });
                                          setEditingCriteria((s) => {
                                            const {
                                              [criterion.id]: _,
                                              ...rest
                                            } = s;
                                            return rest;
                                          });
                                        }}
                                        disabled={
                                          !canWrite || !editState.name?.trim()
                                        }
                                      >
                                        Lưu
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex gap-2 items-center">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          setEditingCriteria({
                                            ...editingCriteria,
                                            [criterion.id]: {
                                              name: criterion.name,
                                              description:
                                                criterion.description || "",
                                              weight: criterion.weight,
                                              min_score: criterion.min_score,
                                              max_score: criterion.max_score,
                                              is_active: criterion.is_active,
                                              display_order:
                                                criterion.display_order,
                                            },
                                          })
                                        }
                                      >
                                        Sửa
                                      </Button>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                          >
                                            <MoreVertical className="h-4 w-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          <DropdownMenuItem
                                            onClick={() =>
                                              canWrite
                                                ? mDeleteCriteria.mutate(
                                                    criterion.id,
                                                  )
                                                : toast.error("Cần quyền admin")
                                            }
                                            className="text-destructive focus:text-destructive cursor-pointer"
                                          >
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Xóa tiêu chí
                                          </DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </div>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </section>

              {/* Data Management - Admin only */}
              {canWrite && (
                <section>
                  <Card className="border-orange-200 bg-orange-50/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-orange-800">
                        <Trash2 className="h-5 w-5" />
                        Quản lý dữ liệu (Nguy hiểm)
                      </CardTitle>
                      <CardDescription className="text-orange-700">
                        Chức năng này chỉ dành cho admin. Thao tác xóa không thể
                        hoàn tác.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center gap-3 mb-3">
                          <RotateCcw className="h-6 w-6 text-red-600" />
                          <div>
                            <h3 className="font-semibold text-red-800">
                              Xóa tất cả điểm chấm
                            </h3>
                            <p className="text-sm text-red-700 mt-1">
                              Xóa toàn bộ điểm của tất cả giám khảo cho tất cả
                              tiết mục. Bao gồm điểm tổng và điểm chi tiết theo
                              tiêu chí.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <Button
                            variant="destructive"
                            onClick={resetAllScores}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            <RotateCcw className="mr-2 h-4 w-4" />
                            Xóa tất cả điểm
                          </Button>
                          <div className="text-xs text-red-600">
                            ⚠️ Yêu cầu xác nhận 2 lần • Chỉ admin có quyền
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-muted-foreground p-3 bg-gray-50 rounded border-l-4 border-yellow-400">
                        <strong>Lưu ý bảo mật:</strong> Chức năng này chỉ hiển
                        thị cho admin HR. Tất cả thao tác được ghi log và yêu
                        cầu xác nhận nhiều lần.
                      </div>
                    </CardContent>
                  </Card>
                </section>
              )}
            </TabsContent>
          )}

          {/* Tab: Settings - Only render if user has permission */}
          {canViewSettingsTab && (
            <TabsContent value="settings" className="space-y-6">
              {loadingSettings ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : (
                <>
                  {isDirty && (
                    <Card className="border-yellow-200 bg-yellow-50">
                      <CardContent className="py-4">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5 text-yellow-600" />
                          <p className="text-sm text-yellow-800 font-medium">
                            Có thay đổi chưa được lưu
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Contest Information */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Settings className="w-5 h-5" />
                        Thông tin cuộc thi
                      </CardTitle>
                      <CardDescription>
                        Cài đặt thông tin cơ bản về cuộc thi
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <Label htmlFor="settings-contest-name">
                            Tên cuộc thi *
                          </Label>
                          <Input
                            id="settings-contest-name"
                            value={settings.contest_name || ""}
                            onChange={(e) =>
                              updateSetting("contest_name", e.target.value)
                            }
                            disabled={!canWrite}
                            placeholder="VD: Cuộc thi tài năng 2024"
                          />
                        </div>
                        <div>
                          <Label htmlFor="settings-max-score">
                            Điểm tối đa mỗi tiêu chí
                          </Label>
                          <Input
                            id="settings-max-score"
                            type="number"
                            min="1"
                            max="100"
                            value={settings.max_score_per_criteria || 20}
                            onChange={(e) =>
                              updateSetting(
                                "max_score_per_criteria",
                                parseInt(e.target.value),
                              )
                            }
                            disabled={!canWrite}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="settings-contest-description">
                          Mô tả cuộc thi
                        </Label>
                        <Textarea
                          id="settings-contest-description"
                          value={settings.contest_description || ""}
                          onChange={(e) =>
                            updateSetting("contest_description", e.target.value)
                          }
                          disabled={!canWrite}
                          placeholder="Mô tả chi tiết về cuộc thi, quy tắc, giải thưởng..."
                          rows={3}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Time Settings */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5" />
                        Thời gian
                      </CardTitle>
                      <CardDescription>
                        Cài đặt thời gian diễn ra cuộc thi và hạn chót chấm điểm
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-3">
                        <div>
                          <Label htmlFor="settings-start-date">
                            Ngày bắt đầu
                          </Label>
                          <Input
                            id="settings-start-date"
                            type="datetime-local"
                            value={settings.contest_start_date || ""}
                            onChange={(e) =>
                              updateSetting(
                                "contest_start_date",
                                e.target.value,
                              )
                            }
                            disabled={!canWrite}
                          />
                        </div>
                        <div>
                          <Label htmlFor="settings-end-date">
                            Ngày kết thúc
                          </Label>
                          <Input
                            id="settings-end-date"
                            type="datetime-local"
                            value={settings.contest_end_date || ""}
                            onChange={(e) =>
                              updateSetting("contest_end_date", e.target.value)
                            }
                            disabled={!canWrite}
                          />
                        </div>
                        <div>
                          <Label htmlFor="settings-scoring-deadline">
                            Hạn chót chấm điểm
                          </Label>
                          <Input
                            id="settings-scoring-deadline"
                            type="datetime-local"
                            value={settings.scoring_deadline || ""}
                            onChange={(e) =>
                              updateSetting("scoring_deadline", e.target.value)
                            }
                            disabled={!canWrite}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Scoring Rules */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Shield className="w-5 h-5" />
                        Quy tắc chấm điểm
                      </CardTitle>
                      <CardDescription>
                        Cài đặt các quy tắc và ràng buộc khi chấm điểm
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid gap-6 md:grid-cols-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Bắt buộc chấm tất cả tiêu chí</Label>
                            <p className="text-sm text-muted-foreground">
                              Giám khảo phải chấm điểm cho tất cả tiêu chí
                            </p>
                          </div>
                          <Switch
                            checked={settings.require_all_criteria}
                            onCheckedChange={(checked) =>
                              updateSetting("require_all_criteria", checked)
                            }
                            disabled={!canWrite}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Cho phép ghi chú</Label>
                            <p className="text-sm text-muted-foreground">
                              Giám khảo có thể thêm ghi chú cho từng tiêu chí
                            </p>
                          </div>
                          <Switch
                            checked={settings.allow_judge_comments}
                            onCheckedChange={(checked) =>
                              updateSetting("allow_judge_comments", checked)
                            }
                            disabled={!canWrite}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Giám khảo có thể sửa điểm</Label>
                            <p className="text-sm text-muted-foreground">
                              Cho phép sửa điểm đã chấm trước đó
                            </p>
                          </div>
                          <Switch
                            checked={settings.judge_can_edit_scores}
                            onCheckedChange={(checked) =>
                              updateSetting("judge_can_edit_scores", checked)
                            }
                            disabled={!canWrite}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Hiển thị kết quả từng phần</Label>
                            <p className="text-sm text-muted-foreground">
                              Cho phép xem kết quả khi chưa hoàn thành
                            </p>
                          </div>
                          <Switch
                            checked={settings.show_partial_results}
                            onCheckedChange={(checked) =>
                              updateSetting("show_partial_results", checked)
                            }
                            disabled={!canWrite}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Email & Notifications */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Mail className="w-5 h-5" />
                        Email & Thông báo
                      </CardTitle>
                      <CardDescription>
                        Cài đặt hệ thống email và thông báo tự động
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid gap-6 md:grid-cols-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Bật thông báo email</Label>
                            <p className="text-sm text-muted-foreground">
                              Gửi email mời và nhắc nhở giám khảo
                            </p>
                          </div>
                          <Switch
                            checked={settings.email_notifications_enabled}
                            onCheckedChange={(checked) =>
                              updateSetting(
                                "email_notifications_enabled",
                                checked,
                              )
                            }
                            disabled={!canWrite}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Nhắc nhở tự động</Label>
                            <p className="text-sm text-muted-foreground">
                              Tự động gửi email nhắc nhở giám khảo
                            </p>
                          </div>
                          <Switch
                            checked={settings.auto_send_reminders}
                            onCheckedChange={(checked) =>
                              updateSetting("auto_send_reminders", checked)
                            }
                            disabled={!canWrite}
                          />
                        </div>
                      </div>

                      {settings.auto_send_reminders && (
                        <div>
                          <Label htmlFor="settings-reminder-frequency">
                            Tần suất nhắc nhở (giờ)
                          </Label>
                          <Input
                            id="settings-reminder-frequency"
                            type="number"
                            min="1"
                            max="168"
                            value={settings.reminder_frequency_hours || 24}
                            onChange={(e) =>
                              updateSetting(
                                "reminder_frequency_hours",
                                parseInt(e.target.value),
                              )
                            }
                            disabled={!canWrite}
                            className="w-32"
                          />
                          <p className="text-sm text-muted-foreground mt-1">
                            Gửi email nhắc nhở mỗi{" "}
                            {settings.reminder_frequency_hours || 24} giờ
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Public Access */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Database className="w-5 h-5" />
                        Truy cập công khai
                      </CardTitle>
                      <CardDescription>
                        Cài đặt quyền truy cập kết quả cho công chúng
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Cho phép xem kết quả công khai</Label>
                          <p className="text-sm text-muted-foreground">
                            Mọi người có thể xem kết quả tại /voting/results
                          </p>
                        </div>
                        <Switch
                          checked={settings.public_results_enabled}
                          onCheckedChange={(checked) =>
                            updateSetting("public_results_enabled", checked)
                          }
                          disabled={!canWrite}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Action Buttons */}
                  <Card>
                    <CardContent className="py-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {systemSettings ? (
                            <div className="flex items-center gap-2 text-green-600">
                              <CheckCircle className="w-4 h-4" />
                              <span className="text-sm">
                                Cài đặt đã được lưu
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(
                                  systemSettings.updated_at,
                                ).toLocaleString("vi-VN")}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              Chưa có cài đặt nào được lưu
                            </span>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            onClick={handleResetSettings}
                            disabled={!canWrite || !isDirty}
                          >
                            <RotateCcw className="w-4 h-4 mr-2" />
                            Hoàn tác
                          </Button>
                          <Button
                            onClick={handleSaveSettings}
                            disabled={
                              !canWrite || !isDirty || mSaveSettings.isPending
                            }
                          >
                            {mSaveSettings.isPending ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                Đang lưu...
                              </>
                            ) : (
                              <>
                                <Save className="w-4 h-4 mr-2" />
                                Lưu cài đặt
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </TabsContent>
          )}
        </Tabs>

        {/* No access message if user has no tabs available */}
        {availableTabs.length === 0 && (
          <Card className="border-red-200 bg-red-50 mt-6">
            <CardContent className="py-8">
              <div className="text-center">
                <Shield className="h-12 w-12 text-red-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-red-800 mb-2">
                  Không có quyền truy cập
                </h3>
                <p className="text-sm text-red-600">
                  Bạn không có quyền xem bất kỳ tab nào trong trang quản lý hệ
                  thống Voting.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default VotingAdmin;
