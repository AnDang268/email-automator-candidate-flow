/**
 * 🛠️ System Administration Page (Clean Version)
 *
 * Vercel Design Standards compliant
 * Database-driven configuration with full CRUD
 * No debug/test components
 */

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

import {
  Settings,
  Mail,
  Brain,
  ScanText,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Activity,
  Database,
  Server,
} from "lucide-react";

// Services
import { EmailConfigService } from "@/services/emailConfigService";
import {
  systemAdminService,
  type SystemStatus,
} from "@/services/systemAdminService";
import type { EmailConfig } from "@/types/emailConfig";

// Components
import { EmailConfigForm } from "@/components/email-config/EmailConfigForm";
import EmailMethodSwitcher from "@/components/EmailMethodSwitcher";
import { AIConfigPanel } from "@/components/system-admin/AIConfigPanel";
import { OCRConfigPanel } from "@/components/system-admin/OCRConfigPanel";
import { ErrorBoundaryWrapper } from "@/components/ErrorBoundaryWrapper";

const SystemAdministration = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // States
  const [activeTab, setActiveTab] = useState<
    "overview" | "email" | "ai" | "ocr"
  >(() => {
    const tabParam = searchParams.get("tab");
    return tabParam === "email" || tabParam === "ai" || tabParam === "ocr"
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

  const { toast } = useToast();

  // Load system status
  const loadSystemStatus = useCallback(async () => {
    setRefreshing(true);
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Timeout")), 10000),
      );

      const statusPromise = systemAdminService.getSystemStatus();
      const statusResult = (await Promise.race([
        statusPromise,
        timeoutPromise,
      ])) as any;

      if (statusResult.success && statusResult.data) {
        setSystemStatus(statusResult.data);
      } else {
        throw new Error(statusResult.error || "Failed to load status");
      }
    } catch (error) {
      console.error("System status error:", error);
      // Fallback status
      const fallbackStatus: SystemStatus = {
        email: {
          configured: false,
          active: null,
          totalConfigs: 0,
          status: "error",
        },
        ai: { configured: false, provider: "Not configured", status: "error" },
        database: { connected: false, tables: 0, status: "error" },
        system: { version: "2.1.0", uptime: "Unknown", status: "error" },
      };
      setSystemStatus(fallbackStatus);
    }

    setRefreshing(false);
    setIsLoading(false);
  }, []);

  // Load email configs when accessing email tab
  const loadEmailConfigs = useCallback(async () => {
    try {
      const configs = await EmailConfigService.getAllConfigs();
      setEmailConfigs(configs);

      const active = configs.find((c) => c.is_active);
      setActiveEmailConfig(active || null);
    } catch (error) {
      toast({
        title: "Lỗi tải cấu hình email",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  }, [toast]);

  // Email handlers
  const handleSwitchEmailConfig = async (configId: string) => {
    try {
      await EmailConfigService.switchActiveConfig(configId);
      await loadEmailConfigs();
      await loadSystemStatus();
      toast({
        title: "Đã chuyển cấu hình",
        description: "Cấu hình email active đã được cập nhật",
      });
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleDeleteEmailConfig = async (configId: string) => {
    if (!confirm("Bạn có chắc muốn xóa cấu hình này?")) return;

    try {
      await EmailConfigService.deleteConfig(configId);
      await loadEmailConfigs();
      await loadSystemStatus();
      toast({
        title: "Đã xóa",
        description: "Cấu hình email đã được xóa",
      });
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleEmailConfigSaved = () => {
    setEditingEmailConfig(null);
    loadEmailConfigs();
    loadSystemStatus();
    toast({
      title: "Đã lưu",
      description: "Cấu hình email đã được lưu",
    });
  };

  // Load on mount
  useEffect(() => {
    loadSystemStatus();
  }, [loadSystemStatus]);

  // Load email configs when switching to email tab
  useEffect(() => {
    if (activeTab === "email") {
      loadEmailConfigs();
    }
  }, [activeTab, loadEmailConfigs]);

  // Status badge helper
  const getStatusBadge = (status: "healthy" | "warning" | "error") => {
    const configs = {
      healthy: {
        variant: "default" as const,
        icon: CheckCircle,
        color: "text-green-600",
      },
      warning: {
        variant: "secondary" as const,
        icon: AlertCircle,
        color: "text-yellow-600",
      },
      error: {
        variant: "destructive" as const,
        icon: XCircle,
        color: "text-red-600",
      },
    };

    const { variant, icon: Icon, color } = configs[status];
    return (
      <Badge variant={variant} className="flex items-center gap-1">
        <Icon className={`h-3 w-3 ${color}`} />
        {status === "healthy"
          ? "Khỏe mạnh"
          : status === "warning"
            ? "Cảnh báo"
            : "Lỗi"}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p>Đang tải cấu hình hệ thống...</p>
        </div>
      </div>
    );
  }

  if (!systemStatus) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md">
          <AlertCircle className="h-8 w-8 mx-auto mb-4 text-red-600" />
          <h2 className="text-xl font-semibold mb-2">
            Không thể tải trạng thái hệ thống
          </h2>
          <Button onClick={loadSystemStatus} variant="outline" className="mt-4">
            <RefreshCw className="h-4 w-4 mr-2" />
            Thử lại
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundaryWrapper>
      <div className="container-main p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/")}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại
            </Button>
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Settings className="h-6 w-6 text-blue-600" />
                Quản Trị Hệ Thống
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Cấu hình và quản lý hệ thống
              </p>
            </div>
          </div>
          <Button
            onClick={loadSystemStatus}
            disabled={refreshing}
            variant="outline"
            size="sm"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`}
            />
            Làm mới
          </Button>
        </div>

        {/* System Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Email System
              </CardTitle>
              <Mail className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                {getStatusBadge(systemStatus.email?.status || "error")}
                <span className="text-sm text-muted-foreground">
                  {systemStatus.email?.totalConfigs || 0} config
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI System</CardTitle>
              <Brain className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                {getStatusBadge(systemStatus.ai?.status || "error")}
                <span className="text-xs text-muted-foreground">
                  {systemStatus.ai?.provider || "None"}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">OCR System</CardTitle>
              <ScanText className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                {getStatusBadge("healthy")}
                <span className="text-xs text-muted-foreground">Ready</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Database</CardTitle>
              <Database className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                {getStatusBadge(systemStatus.database?.status || "error")}
                <span className="text-xs text-muted-foreground">
                  {systemStatus.database?.tables || 0} tables
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Configuration Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            const newTab = value as typeof activeTab;
            setActiveTab(newTab);
            setSearchParams(newTab === "overview" ? {} : { tab: newTab });
          }}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">
              <Activity className="h-4 w-4 mr-2" />
              Tổng quan
            </TabsTrigger>
            <TabsTrigger value="email">
              <Mail className="h-4 w-4 mr-2" />
              Email
            </TabsTrigger>
            <TabsTrigger value="ai">
              <Brain className="h-4 w-4 mr-2" />
              AI
            </TabsTrigger>
            <TabsTrigger value="ocr">
              <ScanText className="h-4 w-4 mr-2" />
              OCR
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Thông tin hệ thống</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Version</div>
                    <div className="font-medium">
                      {systemStatus.system?.version}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Status</div>
                    <div>
                      {getStatusBadge(systemStatus.system?.status || "error")}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Email Configs</div>
                    <div className="font-medium">
                      {systemStatus.email?.totalConfigs || 0}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Database Tables</div>
                    <div className="font-medium">
                      {systemStatus.database?.tables || 0}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("email")}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Cấu hình Email
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("ai")}
                >
                  <Brain className="h-4 w-4 mr-2" />
                  Cấu hình AI Providers
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("ocr")}
                >
                  <ScanText className="h-4 w-4 mr-2" />
                  Cấu hình OCR Providers
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Tab */}
          <TabsContent value="email" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-blue-600" />
                  Email Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Email Method Switcher */}
                <EmailMethodSwitcher onMethodChange={loadEmailConfigs} />

                {/* Email Configs List */}
                {emailConfigs.length > 0 ? (
                  <div className="space-y-3">
                    {emailConfigs.map((config) => (
                      <Card key={config.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium">
                                  {config.config_name}
                                </h4>
                                {config.is_active && (
                                  <Badge variant="default">Active</Badge>
                                )}
                                <Badge variant="outline">
                                  {config.email_method}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {config.email_method === "SMTP"
                                  ? config.smtp_host
                                  : config.n8n_webhook_url}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              {!config.is_active && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    handleSwitchEmailConfig(config.id)
                                  }
                                >
                                  Kích hoạt
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingEmailConfig(config)}
                              >
                                Chỉnh sửa
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  handleDeleteEmailConfig(config.id)
                                }
                                className="text-red-600"
                              >
                                Xóa
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    Chưa có cấu hình email nào
                  </div>
                )}

                {/* Email Config Form */}
                {(editingEmailConfig || emailConfigs.length === 0) && (
                  <EmailConfigForm
                    config={editingEmailConfig}
                    onSaved={handleEmailConfigSaved}
                    onCancel={() => setEditingEmailConfig(null)}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Tab */}
          <TabsContent value="ai" className="space-y-6">
            <AIConfigPanel />
          </TabsContent>

          {/* OCR Tab */}
          <TabsContent value="ocr" className="space-y-6">
            <OCRConfigPanel />
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundaryWrapper>
  );
};

export default SystemAdministration;
