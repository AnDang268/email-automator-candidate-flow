import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
// Removed unused Separator import
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import {
  Settings,
  Save,
  RotateCcw,
  Clock,
  Mail,
  Shield,
  Database,
  ArrowLeft,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
// Removed unused useAuth import
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";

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

const VotingSettings: React.FC = () => {
  const { can } = usePermissions();
  const qc = useQueryClient();

  // Set page metadata
  React.useEffect(() => {
    document.title = "Cài đặt hệ thống Voting - Quản lý";
  }, []);

  // Local state for form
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

  // Fetch current settings
  const { data: currentSettings, isLoading } = useQuery({
    queryKey: ["voting_settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vote_system_settings")
        .select("*")
        .single();

      if (error && error.code !== "PGRST116") {
        // Not found error
        throw error;
      }

      return data;
    },
  });

  // Initialize form with current settings
  React.useEffect(() => {
    if (currentSettings) {
      setSettings(currentSettings);
    }
  }, [currentSettings]);

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (newSettings: Partial<VotingSystemSettings>) => {
      const { error } = await supabase.from("vote_system_settings").upsert(
        [
          {
            id: currentSettings?.id || "default",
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

  // Handle input changes
  const updateSetting = (
    key: keyof VotingSystemSettings,
    value: string | boolean | number,
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleSave = () => {
    if (!can.canManageVoteShow()) {
      toast.error("Cần quyền admin để thay đổi cài đặt");
      return;
    }
    saveSettingsMutation.mutate(settings);
  };

  const handleReset = () => {
    if (currentSettings) {
      setSettings(currentSettings);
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

  // Check if user can edit settings
  const canEdit = can.canManageVoteShow();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Đang tải cài đặt...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-white via-gray-50 to-red-50 border-b border-gray-100">
        <div className="container mx-auto px-4 py-6 max-w-6xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="text-gray-700 hover:bg-gray-100"
              >
                <Link to="/voting/admin">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Quay lại
                </Link>
              </Button>
              <div>
                <h1 className="text-2xl font-bold" style={{ color: "#970707" }}>
                  Cài đặt hệ thống Voting
                </h1>
                <p className="text-gray-600">
                  Cấu hình tổng thể cho hệ thống chấm điểm
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              {isDirty && (
                <Badge
                  variant="secondary"
                  className="bg-yellow-100 text-yellow-800"
                >
                  Chưa lưu
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {!canEdit && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardContent className="py-4">
              <div className="flex items-center gap-2 text-yellow-800">
                <AlertTriangle className="w-5 h-5" />
                <p className="font-medium">Chỉ xem</p>
                <p>Cần quyền admin để thay đổi cài đặt hệ thống</p>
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
                <Label htmlFor="contest-name">Tên cuộc thi *</Label>
                <Input
                  id="contest-name"
                  value={settings.contest_name || ""}
                  onChange={(e) =>
                    updateSetting("contest_name", e.target.value)
                  }
                  disabled={!canEdit}
                  placeholder="VD: Cuộc thi tài năng 2024"
                />
              </div>
              <div>
                <Label htmlFor="max-score">Điểm tối đa mỗi tiêu chí</Label>
                <Input
                  id="max-score"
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
                  disabled={!canEdit}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="contest-description">Mô tả cuộc thi</Label>
              <Textarea
                id="contest-description"
                value={settings.contest_description || ""}
                onChange={(e) =>
                  updateSetting("contest_description", e.target.value)
                }
                disabled={!canEdit}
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
                <Label htmlFor="start-date">Ngày bắt đầu</Label>
                <Input
                  id="start-date"
                  type="datetime-local"
                  value={settings.contest_start_date || ""}
                  onChange={(e) =>
                    updateSetting("contest_start_date", e.target.value)
                  }
                  disabled={!canEdit}
                />
              </div>
              <div>
                <Label htmlFor="end-date">Ngày kết thúc</Label>
                <Input
                  id="end-date"
                  type="datetime-local"
                  value={settings.contest_end_date || ""}
                  onChange={(e) =>
                    updateSetting("contest_end_date", e.target.value)
                  }
                  disabled={!canEdit}
                />
              </div>
              <div>
                <Label htmlFor="scoring-deadline">Hạn chót chấm điểm</Label>
                <Input
                  id="scoring-deadline"
                  type="datetime-local"
                  value={settings.scoring_deadline || ""}
                  onChange={(e) =>
                    updateSetting("scoring_deadline", e.target.value)
                  }
                  disabled={!canEdit}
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
                  disabled={!canEdit}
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
                  disabled={!canEdit}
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
                  disabled={!canEdit}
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
                  disabled={!canEdit}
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
                    updateSetting("email_notifications_enabled", checked)
                  }
                  disabled={!canEdit}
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
                  disabled={!canEdit}
                />
              </div>
            </div>

            {settings.auto_send_reminders && (
              <div>
                <Label htmlFor="reminder-frequency">
                  Tần suất nhắc nhở (giờ)
                </Label>
                <Input
                  id="reminder-frequency"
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
                  disabled={!canEdit}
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
                disabled={!canEdit}
              />
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <Card>
          <CardContent className="py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {currentSettings ? (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm">Cài đặt đã được lưu</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(currentSettings.updated_at).toLocaleString(
                        "vi-VN",
                      )}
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
                  onClick={handleReset}
                  disabled={!canEdit || !isDirty}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Hoàn tác
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={
                    !canEdit || !isDirty || saveSettingsMutation.isPending
                  }
                >
                  {saveSettingsMutation.isPending ? (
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
      </main>
    </div>
  );
};

export default VotingSettings;
