/**
 * 🛠️ System Administration Page
 *
 * Tập trung hóa tất cả các cấu hình hệ thống:
 * - Email Configuration (SMTP, N8N)
 * - AI Configuration (Gemini API)
 * - System Settings
 * - Database Management
 */

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
// Separator removed - unused
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { useTranslation } from "react-i18next";

import {
  Settings,
  Mail,
  Brain,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Activity,
  Wrench,
  FileText,
  Database,
  Palette,
  FileQuestion,
  MoreVertical,
  Trash2,
  Check,
} from "lucide-react";

import { PageHeader } from "@/components/ui/responsive-layout";

// Import existing services
import { EmailConfigService } from "@/services/emailConfigService";
import { AIProviderService } from "@/services/aiProviderService";
import {
  systemAdminService,
  type SystemStatus,
} from "@/services/systemAdminService";
import type { EmailConfig } from "@/types/emailConfig";

// Import existing components
import { EmailConfigForm } from "@/components/email-config/EmailConfigForm";
import { ScheduledEmailWorkerSettings } from "@/components/ScheduledEmailWorkerSettings";

import AIProviderStatusInline from "@/components/ai-config/AIProviderStatusInline";

import { AIPromptManager } from "@/components/AIPromptManager";
import { ErrorBoundaryWrapper } from "@/components/ErrorBoundaryWrapper";

// import { EmailConfigTestDialog } from '@/components/email-config/EmailConfigTestDialog'; // REMOVED DEBUG COMPONENT
import EmailMethodSwitcher from "@/components/EmailMethodSwitcher";
import OCRProviderStatusInline from "@/components/ocr-config/OCRProviderStatusInline";
import { GoogleCalendarConfigPanel } from "@/components/system-admin/GoogleCalendarConfigPanel";
import ShareLinkProcessor from "@/components/ShareLinkProcessor";
import ShareLinkHistory from "@/components/ShareLinkHistory";
import ShareLinkErrorBoundary from "@/components/ShareLinkErrorBoundary";
import { MisaConfigPanel } from "@/components/system-admin/MisaConfigPanel";
import { Link2 } from "lucide-react";

// SystemStatus interface moved to service

const SystemAdministration = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // States
  const [activeTab, setActiveTab] = useState<
    "overview" | "email" | "ai" | "ocr" | "calendar" | "sharelink" | "misa"
  >(() => {
    const tabParam = searchParams.get("tab");
    return tabParam === "email" ||
      tabParam === "ai" ||
      tabParam === "ocr" ||
      tabParam === "calendar" ||
      tabParam === "sharelink" ||
      tabParam === "misa"
      ? tabParam
      : "overview";
  });
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Email states
  const [emailConfigs, setEmailConfigs] = useState<EmailConfig[]>([]);
  const [activeEmailConfig, setActiveEmailConfig] =
    useState<EmailConfig | null>(null);
  const [editingEmailConfig, setEditingEmailConfig] =
    useState<EmailConfig | null>(null);

  // AI states
  const [aiPromptManagerOpen, setAiPromptManagerOpen] = useState(false);
  const [aiSystemStatus, setAiSystemStatus] = useState<any>(null);

  const { toast } = useToast();
  const { can } = usePermissions();

  const loadSystemStatus = useCallback(async () => {
    setRefreshing(true);
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("System status load timeout")),
          10000,
        ),
      );

      const statusPromise = systemAdminService.getSystemStatus();
      const statusResult = (await Promise.race([
        statusPromise,
        timeoutPromise,
      ])) as any;

      if (statusResult.success && statusResult.data) {
        setSystemStatus(statusResult.data);
      } else {
        throw new Error(statusResult.error || "System service failed");
      }
    } catch (serviceError) {
      const fallbackStatus: SystemStatus = {
        email: {
          configured: false,
          active: null,
          totalConfigs: 0,
          status: "error",
        },
        ai: {
          configured: false,
          provider: "Service unavailable",
          status: "error",
        },
        database: { connected: false, tables: 0, status: "error" },
        system: { version: "2.1.0", uptime: "Unknown", status: "error" },
      };
      setSystemStatus(fallbackStatus);
    }

    try {
      const [allConfigs, activeConf] = await Promise.all([
        EmailConfigService.getSMTPAccounts(),
        EmailConfigService.getActiveConfig(),
      ]);
      setEmailConfigs(allConfigs);
      setActiveEmailConfig(activeConf);
    } catch (err) {
      console.error("Error loading email configs in SystemAdmin:", err);
      setEmailConfigs([]);
      setActiveEmailConfig(null);
    }

    try {
      const aiStatus = await AIProviderService.getSystemStatus().catch(
        () => null,
      );
      setAiSystemStatus(aiStatus);
    } catch (error) {
      setAiSystemStatus(null);
    }

    setRefreshing(false);
    setIsLoading(false);
  }, [toast]);

  useEffect(() => {
    loadSystemStatus();
  }, [loadSystemStatus]);

  // Email config handlers
  const handleSwitchEmailConfig = async (configId: string) => {
    try {
      await EmailConfigService.switchActiveConfig(configId);
      await loadSystemStatus();
      toast({
        title: t("emailConfig.toastSwitched", "Cấu hình email đã chuyển"),
        description: t(
          "emailConfig.toastSwitchedDesc",
          "Cấu hình email active đã được cập nhật",
        ),
      });
    } catch (error) {
      toast({
        title: t("emailConfig.switchError", "Lỗi chuyển cấu hình email"),
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleToggleAccountActive = async (id: string, currentActive: boolean) => {
    try {
      const updatedAccounts = emailConfigs.map(acc => {
        if (acc.id === id) {
          return { ...acc, is_active: !currentActive };
        }
        return acc;
      });
      await EmailConfigService.saveSMTPAccounts(updatedAccounts);
      await loadSystemStatus();
      toast({
        title: "Cập nhật thành công",
        description: `Đã ${!currentActive ? "kích hoạt" : "hủy kích hoạt"} tài khoản SMTP.`,
      });
    } catch (error) {
      toast({
        title: "Lỗi cập nhật",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleSetDefaultAccount = async (id: string) => {
    try {
      const updatedAccounts = emailConfigs.map(acc => {
        return { ...acc, is_default: acc.id === id };
      });
      await EmailConfigService.saveSMTPAccounts(updatedAccounts);
      await loadSystemStatus();
      toast({
        title: "Cập nhật thành công",
        description: "Đã thiết lập tài khoản mặc định mới.",
      });
    } catch (error) {
      toast({
        title: "Lỗi cập nhật",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAccount = async (id: string) => {
    try {
      const updatedAccounts = emailConfigs.filter(acc => acc.id !== id);
      await EmailConfigService.saveSMTPAccounts(updatedAccounts);
      await loadSystemStatus();
      toast({
        title: "Đã xóa",
        description: "Đã xóa tài khoản SMTP thành công.",
      });
    } catch (error) {
      toast({
        title: "Lỗi xóa",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleDeleteEmailConfig = async (configId: string) => {
    try {
      await EmailConfigService.deleteConfig(configId);
      await loadSystemStatus();
      toast({
        title: t("emailConfig.toastDeleted", "Đã xóa cấu hình email"),
        description: t(
          "emailConfig.toastDeletedDesc",
          "Cấu hình email đã được xóa thành công",
        ),
      });
    } catch (error) {
      toast({
        title: t("emailConfig.deleteError", "Lỗi xóa cấu hình email"),
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleEmailConfigSaved = () => {
    setEditingEmailConfig(null);
    loadSystemStatus();
    toast({
      title: t("emailConfig.toastSaved", "Cấu hình email đã lưu"),
      description: t(
        "emailConfig.toastSavedDesc",
        "Cấu hình email đã được lưu thành công",
      ),
    });
  };

  // Status badge helpers
  const getStatusBadge = (status: "healthy" | "warning" | "error") => {
    const config = {
      healthy: {
        variant: "default" as const,
        icon: CheckCircle,
        text: t("systemAdmin.statusHealthy", "Khỏe mạnh"),
        color: "text-green-600",
      },
      warning: {
        variant: "secondary" as const,
        icon: AlertCircle,
        text: t("systemAdmin.statusWarning", "Cảnh báo"),
        color: "text-yellow-600",
      },
      error: {
        variant: "destructive" as const,
        icon: XCircle,
        text: t("systemAdmin.statusError", "Lỗi"),
        color: "text-red-600",
      },
    };

    const { variant, icon: Icon, text, color } = config[status];
    return (
      <Badge variant={variant} className="flex items-center gap-1">
        <Icon className={`h-3 w-3 ${color}`} />
        {text}
      </Badge>
    );
  };

  const getMethodBadge = (method: string) => {
    return method === "N8N" ? (
      <Badge variant="outline" className="bg-blue-50 text-blue-700">
        N8N Webhook
      </Badge>
    ) : (
      <Badge variant="outline" className="bg-purple-50 text-purple-700">
        SMTP Direct
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p>{t("common.loading", "Đang tải cấu hình hệ thống...")}</p>
        </div>
      </div>
    );
  }

  // Safety check for systemStatus
  if (!systemStatus) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md">
          <AlertCircle className="h-8 w-8 mx-auto mb-4 text-red-600" />
          <h2 className="text-xl font-semibold mb-2">
            {t("common.error", "Đã xảy ra lỗi")}
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            {t(
              "systemAdmin.loadErrorDesc",
              "Không thể tải trạng thái hệ thống",
            )}
          </p>

          <div className="space-y-3">
            <Button
              onClick={loadSystemStatus}
              variant="outline"
              className="w-full"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              {t("systemAdmin.refreshBtn", "Thử lại")}
            </Button>
          </div>

          <div className="mt-4 text-xs text-gray-500">
            <p>Nếu vấn đề vẫn tiếp tục, vui lòng kiểm tra:</p>
            <p>Click "Setup Database Tables" để tự động tạo tables.</p>

            <div className="mt-2 p-2 bg-gray-50 rounded text-left">
              <p className="font-mono text-xs">Debug Info:</p>
              <p className="font-mono text-xs">
                URL: {import.meta.env.VITE_SUPABASE_URL ? "✓" : "✗"}
              </p>
              <p className="font-mono text-xs">
                Key: {import.meta.env.VITE_SUPABASE_ANON_KEY ? "✓" : "✗"}
              </p>
              <p className="font-mono text-xs">Env: {import.meta.env.MODE}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundaryWrapper>
      <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
        <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
          <PageHeader
            title={t("systemAdmin.title")}
            description={t("systemAdmin.description")}
            breadcrumbs={[
              {
                label: t("warehouseReport.breadcrumbs.home", "Trang chủ"),
                href: "/",
              },
              {
                label: t("systemAdmin.title", "Hệ thống"),
                href: "/admin/system",
              },
            ]}
            actions={
              <Button
                onClick={loadSystemStatus}
                disabled={refreshing}
                variant="outline"
                size="sm"
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`}
                />
                {t("systemAdmin.refreshBtn")}
              </Button>
            }
          />
        </div>

        <div className="page-body flex-1 overflow-y-auto p-6">
          <div className="w-full space-y-6">
            {/* Main Configuration Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={(value) => {
                const newTab = value as
                  | "overview"
                  | "email"
                  | "ai"
                  | "ocr"
                  | "calendar"
                  | "sharelink"
                  | "misa";
                setActiveTab(newTab);
                setSearchParams(newTab === "overview" ? {} : { tab: newTab });
              }}
              className="space-y-4"
            >
              <TabsList className="grid w-full grid-cols-6 sticky top-0 z-[40] bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b pb-1">
                <TabsTrigger
                  value="overview"
                  className="flex items-center gap-2"
                >
                  <Activity className="h-4 w-4" />
                  {t("systemAdmin.tabs.overview")}
                </TabsTrigger>
                <TabsTrigger value="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  {t("systemAdmin.tabs.email")}
                </TabsTrigger>
                <TabsTrigger value="ai" className="flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  {t("systemAdmin.tabs.ai")}
                </TabsTrigger>
                <TabsTrigger value="ocr" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  {t("systemAdmin.tabs.ocr")}
                </TabsTrigger>
                <TabsTrigger
                  value="calendar"
                  className="flex items-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  {t("systemAdmin.tabs.calendar")}
                </TabsTrigger>
                <TabsTrigger
                  value="sharelink"
                  className="flex items-center gap-2"
                >
                  <Link2 className="h-4 w-4" />
                  {t("systemAdmin.tabs.sharelink")}
                </TabsTrigger>
                <TabsTrigger
                  value="misa"
                  className="flex items-center gap-2 text-[#1A6B3C]"
                >
                  <Database className="h-4 w-4" />
                  {t("systemAdmin.tabs.misa")}
                </TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-4 pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>{t("systemAdmin.overviewTitle")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Alert>
                      <Activity className="h-4 w-4" />
                      <AlertDescription>
                        {t("systemAdmin.overviewDesc")}
                      </AlertDescription>
                    </Alert>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">
                            {t("systemAdmin.quickConfig")}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <Button
                            className="w-full justify-start"
                            variant="outline"
                            onClick={() => setActiveTab("email")}
                          >
                            <Mail className="h-4 w-4 mr-2" />
                            {t("systemAdmin.emailBtn")}
                          </Button>
                          <Button
                            className="w-full justify-start"
                            variant="outline"
                            onClick={() => setActiveTab("ai")}
                          >
                            <Brain className="h-4 w-4 mr-2" />
                            {t("systemAdmin.aiBtn")}
                          </Button>
                          <Button
                            className="w-full justify-start"
                            variant="outline"
                            onClick={() => setActiveTab("ocr")}
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            {t("systemAdmin.ocrBtn")}
                          </Button>
                          <Button
                            className="w-full justify-start text-blue-700 hover:text-blue-800 hover:bg-blue-50/50"
                            variant="outline"
                            onClick={() => navigate("/bod-report?tab=theme")}
                          >
                            <Palette className="h-4 w-4 mr-2 text-blue-600" />
                            {t(
                              "systemAdmin.bodThemeBtn",
                              "Cấu hình Giao diện BOD Report",
                            )}
                          </Button>
                          <Button
                            className="w-full justify-start text-purple-700 hover:text-purple-800 hover:bg-purple-50/50"
                            variant="outline"
                            onClick={() => navigate("/surveys")}
                          >
                            <FileQuestion className="h-4 w-4 mr-2 text-purple-600" />
                            {t(
                              "systemAdmin.surveysBtn",
                              "Quản lý Khảo sát (Survey)",
                            )}
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Email Configuration Tab */}
              <TabsContent value="email" className="space-y-4 pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Mail className="h-5 w-5" />
                      {t("emailConfig.title")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center mb-4">
                      <p className="text-muted-foreground">
                        {t("emailConfig.description")}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button onClick={() => navigate("/email/composer")} variant="outline" className="border-slate-200 bg-white hover:bg-slate-50">
                          <Mail className="h-4 w-4 mr-2" />
                          Trình soạn thư độc lập
                        </Button>
                        <Button onClick={() => setEditingEmailConfig(null)}>
                          <Wrench className="h-4 w-4 mr-2" />
                          {t("systemAdmin.addNewConfig")}
                        </Button>
                      </div>
                    </div>

                    {/* Active Email Config Summary */}
                    {activeEmailConfig && (
                      <Alert className="mb-4">
                        <CheckCircle className="h-4 w-4" />
                        <AlertDescription>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong>Active:</strong>{" "}
                              {t("emailConfig.activeConfig", {
                                name: activeEmailConfig.config_name,
                                method: activeEmailConfig.email_method,
                              })}
                            </div>
                            {getStatusBadge("healthy")}
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Email Method Switcher */}
                    <div className="mb-6">
                      <EmailMethodSwitcher
                        onMethodChanged={(method) => {
                          toast({
                            title: `Chuyển sang ${method}`,
                            description: `Email sẽ được gửi qua ${method === "N8N" ? "N8N Webhook" : "SMTP trực tiếp"}`,
                          });
                          loadSystemStatus();
                        }}
                      />
                    </div>

                    {/* Email Configurations List */}
                    {emailConfigs.length === 0 ? (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          {t("emailConfig.noConfigs")}
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <div className="overflow-x-auto border rounded-md">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-slate-50/50">
                              <TableHead className="w-[60px] text-center">STT</TableHead>
                              <TableHead>Tên cấu hình</TableHead>
                              <TableHead>Phương thức</TableHead>
                              <TableHead>Email gửi</TableHead>
                              <TableHead className="text-center w-[120px]">Trạng thái</TableHead>
                              <TableHead className="text-center w-[100px]">Mặc định</TableHead>
                              <TableHead className="text-right w-[80px]">Thao tác</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {emailConfigs.map((config, idx) => (
                              <TableRow key={config.id || idx}>
                                <TableCell className="text-center font-medium">{idx + 1}</TableCell>
                                <TableCell className="font-medium">
                                  <div>
                                    <p className="text-sm font-semibold">{config.config_name}</p>
                                    {config.description && (
                                      <p className="text-xs text-muted-foreground font-normal">
                                        {config.description}
                                      </p>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="font-mono text-xs">
                                    {config.email_method}
                                  </Badge>
                                </TableCell>
                                <TableCell className="font-mono text-xs">
                                  {config.smtp_from_email || config.smtp_username || "N/A"}
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center">
                                    <Switch
                                      checked={config.is_active}
                                      onCheckedChange={() =>
                                        handleToggleAccountActive(config.id, !!config.is_active)
                                      }
                                    />
                                  </div>
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center">
                                    {config.is_default ? (
                                      <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-green-200 text-[10px]">
                                        Mặc định
                                      </Badge>
                                    ) : (
                                      <span className="text-xs text-muted-foreground">-</span>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end items-center">
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 p-0">
                                          <MoreVertical className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="bg-background border shadow-md z-[50]">
                                        {!config.is_default && (
                                          <DropdownMenuItem
                                            onClick={() => handleSetDefaultAccount(config.id)}
                                            className="cursor-pointer text-xs"
                                          >
                                            <Check className="h-3.5 w-3.5 mr-2" />
                                            Đặt làm mặc định
                                          </DropdownMenuItem>
                                        )}
                                        <DropdownMenuItem
                                          onClick={() => handleDeleteAccount(config.id)}
                                          className="text-destructive focus:text-destructive cursor-pointer text-xs"
                                        >
                                          <Trash2 className="h-3.5 w-3.5 mr-2" />
                                          Xóa cấu hình
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Email Config Form Modal */}
                {editingEmailConfig !== undefined &&
                  editingEmailConfig !== null && (
                    <Card>
                      <CardHeader>
                        <CardTitle>
                          {editingEmailConfig
                            ? t(
                                "emailConfig.editConfig",
                                "Chỉnh sửa cấu hình email",
                              )
                            : t(
                                "emailConfig.createTitle",
                                "Thêm cấu hình email mới",
                              )}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <EmailConfigForm
                          config={editingEmailConfig || null}
                          onSuccess={handleEmailConfigSaved}
                          onCancel={() => setEditingEmailConfig(null)}
                        />
                      </CardContent>
                    </Card>
                  )}

                {/* Scheduled Email Worker Settings */}
                {can.viewEmailAutomationWorker() && (
                  <ScheduledEmailWorkerSettings />
                )}
              </TabsContent>

              {/* AI Configuration Tab */}
              <TabsContent value="ai" className="space-y-4 pt-4">
                {/* Main AI Provider Management */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5 text-blue-600" />
                      {t("systemAdmin.aiProviderConfig")}
                    </CardTitle>
                    <CardDescription>
                      {t("systemAdmin.aiProviderDesc")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {aiSystemStatus && (
                      <div className="p-4 bg-muted rounded-lg">
                        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-medium">
                                {t("systemAdmin.currentConfig")}
                              </h4>
                              <Badge
                                variant={
                                  aiSystemStatus.activeProvider
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {aiSystemStatus.activeProvider
                                  ? t("common.active")
                                  : t("common.inactive")}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {t("systemAdmin.activeProvider", {
                                name: aiSystemStatus.activeProvider || "None",
                              })}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {t("systemAdmin.enabledProviders", {
                                count:
                                  aiSystemStatus.enabledProviders?.length || 0,
                              })}
                            </p>
                          </div>

                          {/* Quick Configure Button */}
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-[44px] md:min-h-[40px] whitespace-nowrap"
                          >
                            <Settings className="h-4 w-4 mr-2" />
                            {t("systemAdmin.configureBtn")}
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* AI Providers - Use the same nice UI as screenshot */}
                    <div className="space-y-4">
                      {/* This will show the same content as screenshot */}
                      <AIProviderStatusInline
                        onConfigChange={loadSystemStatus}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Additional AI Settings */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5 text-purple-600" />
                      {t("systemAdmin.advancedAiSettings")}
                    </CardTitle>
                    <CardDescription>
                      {t(
                        "systemAdmin.advancedAiSettingsDesc",
                        "Additional AI configuration options and prompt management",
                      )}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setAiPromptManagerOpen(true)}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        {t("systemAdmin.managePrompts")}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            await loadSystemStatus();
                            toast({
                              title: t("systemAdmin.syncSuccess"),
                              description: t("systemAdmin.syncSuccessDesc"),
                            });
                          } catch (error) {
                            toast({
                              title: t("common.error"),
                              description:
                                "Unable to synchronize AI configuration",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        <RefreshCw className="h-4 w-4 mr-1" />
                        {t("systemAdmin.forceSync")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* OCR Tab */}
              <TabsContent value="ocr" className="space-y-4 pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-green-600" />
                      OCR Provider Configuration
                    </CardTitle>
                    <CardDescription>
                      Configure OCR providers for document text extraction and
                      processing
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <OCRProviderStatusInline
                      onConfigChange={loadSystemStatus}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Google Calendar Configuration Tab */}
              <TabsContent value="calendar" className="space-y-4 pt-4">
                <GoogleCalendarConfigPanel />
              </TabsContent>

              {/* ShareLink Document Processor Tab */}
              <TabsContent value="sharelink" className="space-y-6 pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Link2 className="h-5 w-5 text-purple-600" />
                      {t("systemAdmin.sharelinkTitle")}
                    </CardTitle>
                    <CardDescription>
                      {t("systemAdmin.sharelinkDesc")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ShareLinkErrorBoundary>
                      <ShareLinkProcessor
                        onDocumentGenerated={(result) => {
                          console.log("Document generated:", result);
                          toast({
                            title: t("common.success"),
                            description: t(
                              "sharelink.successDesc",
                              "Tài liệu đã được xử lý thành công",
                            ),
                          });
                        }}
                        maxFileSize={50 * 1024 * 1024}
                      />
                    </ShareLinkErrorBoundary>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Database className="h-5 w-5 text-gray-600" />
                      {t("systemAdmin.processingHistory")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ShareLinkErrorBoundary>
                      <ShareLinkHistory maxItems={10} />
                    </ShareLinkErrorBoundary>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* MISA API Configuration Tab */}
              <TabsContent value="misa" className="space-y-4 pt-4">
                <MisaConfigPanel />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Dialogs */}
        <AIPromptManager
          open={aiPromptManagerOpen}
          onOpenChange={setAiPromptManagerOpen}
        />
      </div>
    </ErrorBoundaryWrapper>
  );
};

export default SystemAdministration;
