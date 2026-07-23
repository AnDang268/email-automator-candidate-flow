/**
 * ⚙️ Email Configuration Page
 *
 * Replaces EmailConfigPlaceholder with real functionality
 * Uses existing emailConfigService and email_configs table
 */

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/ui/responsive-layout";
import {
  Mail,
  TestTube,
  CheckCircle,
  XCircle,
  Loader2,
  Settings,
  Zap,
  Info,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { EmailConfigService } from "@/services/emailConfigService";
import type { EmailConfig, EmailConfigInsert } from "@/types/emailConfig";
import { ScheduledEmailWorkerSettings } from "@/components/ScheduledEmailWorkerSettings";
import { useTranslation } from "react-i18next";
// import { AuthDebugService } from '@/services/authDebugService'; // REMOVED DEBUG SERVICE

const EmailConfigPage = () => {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const [configs, setConfigs] = useState<EmailConfig[]>([]);
  const [activeConfig, setActiveConfig] = useState<EmailConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Form state for new config
  const [formData, setFormData] = useState<EmailConfigInsert>({
    config_name: "",
    email_method: "N8N",
    is_active: false,
    description: "",
    smtp_host: "",
    smtp_port: 587,
    smtp_username: "",
    smtp_password: "",
    smtp_from_email: "",
    smtp_from_name: "",
    smtp_use_tls: true,
    smtp_use_ssl: false,
  });

  const { toast } = useToast();

  const loadConfigs = useCallback(async () => {
    setLoading(true);
    setAuthError(null);

    try {
      // Run auth diagnostics first
      // const diagnostics = await AuthDebugService.runDiagnostics(); // REMOVED DEBUG SERVICE

      if (false) {
        // Disabled diagnostics check
        setAuthError(t("emailConfig.dbConnectionError"));
        return;
      }

      // session check handled by ProtectedRoute

      const [allConfigs, activeConf] = await Promise.all([
        EmailConfigService.getAllConfigs(),
        EmailConfigService.getActiveConfig(),
      ]);

      setConfigs(allConfigs);
      setActiveConfig(activeConf);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Email config load error:", error);

      // Enhanced error handling
      if (errorMessage.includes("JWT") || errorMessage.includes("401")) {
        setAuthError(t("emailConfig.sessionExpired"));

        // Auto-fix attempt
        try {
          // const fixResult = await AuthDebugService.autoFix(); // REMOVED DEBUG SERVICE
          if (false) {
            // Disabled autofix
            toast({
              title: "Đã tự động sửa lỗi",
              description: "Vui lòng tải lại trang",
            });
            // Retry loading
            setTimeout(() => loadConfigs(), 1000);
            return;
          }
        } catch (fixError) {
          console.error("Auto-fix failed:", fixError);
        }
      } else if (
        errorMessage.includes("permission") ||
        errorMessage.includes("403")
      ) {
        setAuthError(t("emailConfig.noPermission"));
      } else {
        setAuthError(t("emailConfig.loadError", { error: errorMessage }));
      }

      toast({
        title: t("emailConfig.loadErrorTitle"),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  // Load configurations on mount
  useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  const handleSwitchConfig = async (configId: string) => {
    try {
      await EmailConfigService.switchActiveConfig(configId);
      await loadConfigs(); // Reload to get updated active config

      toast({
        title: t("emailConfig.toastSwitched"),
        description: t("emailConfig.toastSwitched"),
      });
    } catch (error) {
      toast({
        title: t("emailConfig.switchErrorTitle"),
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleCreateConfig = async () => {
    try {
      if (!formData.config_name || !formData.email_method) {
        toast({
          title: t("emailConfig.validationErrorTitle"),
          description: t("emailConfig.validationErrorDesc"),
          variant: "destructive",
        });
        return;
      }

      await EmailConfigService.createConfig(formData);
      await loadConfigs();

      // Reset form
      setFormData({
        config_name: "",
        email_method: "N8N",
        is_active: false,
        description: "",
        smtp_host: "",
        smtp_port: 587,
        smtp_username: "",
        smtp_password: "",
        smtp_from_email: "",
        smtp_from_name: "",
        smtp_use_tls: true,
        smtp_use_ssl: false,
      });

      toast({
        title: t("emailConfig.toastCreated"),
        description: t("emailConfig.toastCreated"),
      });
    } catch (error) {
      toast({
        title: t("emailConfig.createErrorTitle"),
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleTestSmtp = async () => {
    if (formData.email_method !== "DIRECT" || !formData.smtp_host) {
      toast({
        title: t("emailConfig.cannotTestTitle"),
        description: t("emailConfig.cannotTestDesc"),
        variant: "destructive",
      });
      return;
    }

    setTestingSmtp(true);
    setTestResult(null);

    try {
      const result = await EmailConfigService.testSMTPConnection(
        formData.smtp_host,
        formData.smtp_port || 587,
        formData.smtp_username || "",
        formData.smtp_password || "",
        formData.smtp_use_tls || true,
      );

      setTestResult(result);

      toast({
        title: result.success
          ? t("emailConfig.toastTestSuccess")
          : t("emailConfig.toastTestFailed"),
        description: result.message || t("emailConfig.testCompleted"),
        variant: result.success ? "default" : "destructive",
      });
    } catch (error) {
      toast({
        title: t("emailConfig.toastTestFailed"),
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setTestingSmtp(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>{t("emailConfig.loadingConfigs")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={t("emailConfig.title")}
          description={t("emailConfig.description")}
          breadcrumbs={[
            { label: t("sidebar.menu.Dashboard"), href: "/" },
            { label: t("emailConfig.title"), href: "/email-config" },
          ]}
        >
          <div className="flex items-center gap-3">
            <Button
              onClick={loadConfigs}
              variant="outline"
              size="sm"
              className="bg-white/20 border-white/40 text-white hover:bg-white/30 transition-all font-medium"
            >
              <Settings className="h-4 w-4 mr-2" />
              {t("emailConfig.refreshBtn")}
            </Button>
            {activeConfig && (
              <Badge
                variant="outline"
                className="text-white/90 border-white/30 bg-white/5"
              >
                {activeConfig.email_method}
              </Badge>
            )}
          </div>
        </PageHeader>
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto max-w-[1170px] space-y-6">
          {/* Auth Error Alert */}
          {authError && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>{authError}</span>
                <Button size="sm" variant="outline" onClick={loadConfigs}>
                  <Settings className="h-4 w-4 mr-1" />
                  {t("emailConfig.retryBtn")}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Current Active Config */}
          {!authError && activeConfig && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>
                  {t("emailConfig.activeConfig", {
                    name: activeConfig.config_name,
                    method: activeConfig.email_method,
                  })}
                </strong>
                {activeConfig.description && ` - ${activeConfig.description}`}
              </AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="current" className="space-y-6">
            <TabsList
              className={`grid w-full ${can.viewEmailAutomationWorker() ? "grid-cols-3" : "grid-cols-2"}`}
            >
              <TabsTrigger value="current">
                {t("emailConfig.tabs.current")}
              </TabsTrigger>
              <TabsTrigger value="create">
                {t("emailConfig.tabs.create")}
              </TabsTrigger>
              {can.viewEmailAutomationWorker() && (
                <TabsTrigger value="worker">
                  {t("emailConfig.tabs.worker")}
                </TabsTrigger>
              )}
            </TabsList>

            {/* Current Configurations Tab */}
            <TabsContent value="current" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{t("emailConfig.availableConfigs")}</CardTitle>
                </CardHeader>
                <CardContent>
                  {configs.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      {t("emailConfig.noConfigs")}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {configs.map((config) => (
                        <div
                          key={config.id}
                          className="flex items-center justify-between p-4 border rounded-lg"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                              {config.email_method === "N8N" ? (
                                <Zap className="h-5 w-5 text-orange-600" />
                              ) : (
                                <Mail className="h-5 w-5 text-blue-600" />
                              )}
                              <div>
                                <p className="font-medium">
                                  {config.config_name}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {t("emailConfig.methodLabel", {
                                    method: config.email_method,
                                  })}
                                  {config.description &&
                                    ` • ${config.description}`}
                                </p>
                              </div>
                            </div>
                            {config.is_active && (
                              <Badge
                                variant="default"
                                className="bg-green-100 text-green-800"
                              >
                                {t("common.active")}
                              </Badge>
                            )}
                          </div>

                          {!config.is_active && (
                            <Button
                              onClick={() => handleSwitchConfig(config.id)}
                              variant="outline"
                              size="sm"
                            >
                              {t("emailConfig.switchToThis")}
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Create New Configuration Tab */}
            <TabsContent value="create" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t("emailConfig.createTitle")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Basic Settings */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="config_name">
                        {t("emailConfig.configNameLabel")}
                      </Label>
                      <Input
                        id="config_name"
                        value={formData.config_name}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            config_name: e.target.value,
                          })
                        }
                        placeholder={t("emailConfig.configNamePlaceholder")}
                      />
                    </div>

                    <div>
                      <Label>{t("emailConfig.methodLabelSelect")}</Label>
                      <Select
                        value={formData.email_method}
                        onValueChange={(value: "N8N" | "DIRECT") =>
                          setFormData({ ...formData, email_method: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="N8N">N8N Webhook</SelectItem>
                          <SelectItem value="DIRECT">Direct SMTP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="description">
                      {t("emailConfig.descLabel")}
                    </Label>
                    <Input
                      id="description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      placeholder={t("emailConfig.descPlaceholder")}
                    />
                  </div>

                  {/* SMTP Settings - Only show for DIRECT method */}
                  {formData.email_method === "DIRECT" && (
                    <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
                      <h4 className="font-medium">
                        {t("emailConfig.smtpTitle")}
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="smtp_host">
                            {t("emailConfig.hostLabel")}
                          </Label>
                          <Input
                            id="smtp_host"
                            value={formData.smtp_host}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                smtp_host: e.target.value,
                              })
                            }
                            placeholder="smtp.gmail.com"
                          />
                        </div>

                        <div>
                          <Label htmlFor="smtp_port">
                            {t("emailConfig.portLabel")}
                          </Label>
                          <Input
                            id="smtp_port"
                            type="number"
                            value={formData.smtp_port}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                smtp_port: parseInt(e.target.value),
                              })
                            }
                            placeholder="587"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="smtp_username">
                            {t("emailConfig.usernameLabel")}
                          </Label>
                          <Input
                            id="smtp_username"
                            value={formData.smtp_username}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                smtp_username: e.target.value,
                              })
                            }
                            placeholder="your-email@gmail.com"
                          />
                        </div>

                        <div>
                          <Label htmlFor="smtp_password">
                            {t("emailConfig.passwordLabel")}
                          </Label>
                          <Input
                            id="smtp_password"
                            type="password"
                            value={formData.smtp_password}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                smtp_password: e.target.value,
                              })
                            }
                            placeholder="App password or email password"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="smtp_from_email">
                            {t("emailConfig.fromEmailLabel")}
                          </Label>
                          <Input
                            id="smtp_from_email"
                            value={formData.smtp_from_email}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                smtp_from_email: e.target.value,
                              })
                            }
                            placeholder="noreply@company.com"
                          />
                        </div>

                        <div>
                          <Label htmlFor="smtp_from_name">
                            {t("emailConfig.fromNameLabel")}
                          </Label>
                          <Input
                            id="smtp_from_name"
                            value={formData.smtp_from_name}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                smtp_from_name: e.target.value,
                              })
                            }
                            placeholder="Kiên Thành Tín HR"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="smtp_use_tls"
                            checked={formData.smtp_use_tls}
                            onCheckedChange={(checked) =>
                              setFormData({
                                ...formData,
                                smtp_use_tls: checked,
                              })
                            }
                          />
                          <Label htmlFor="smtp_use_tls">
                            {t("emailConfig.useTls")}
                          </Label>
                        </div>

                        <div className="flex items-space-x-2">
                          <Switch
                            id="smtp_use_ssl"
                            checked={formData.smtp_use_ssl}
                            onCheckedChange={(checked) =>
                              setFormData({
                                ...formData,
                                smtp_use_ssl: checked,
                              })
                            }
                          />
                          <Label htmlFor="smtp_use_ssl">
                            {t("emailConfig.useSsl")}
                          </Label>
                        </div>
                      </div>

                      {/* SMTP Test */}
                      <div className="pt-4 border-t">
                        <Button
                          onClick={handleTestSmtp}
                          disabled={testingSmtp || !formData.smtp_host}
                          variant="outline"
                          className="w-full"
                        >
                          {testingSmtp ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              {t("emailConfig.testingBtn")}
                            </>
                          ) : (
                            <>
                              <TestTube className="h-4 w-4 mr-2" />
                              {t("emailConfig.testBtn")}
                            </>
                          )}
                        </Button>

                        {testResult && (
                          <Alert
                            className="mt-4"
                            variant={
                              testResult.success ? "default" : "destructive"
                            }
                          >
                            {testResult.success ? (
                              <CheckCircle className="h-4 w-4" />
                            ) : (
                              <XCircle className="h-4 w-4" />
                            )}
                            <AlertDescription>
                              {testResult.message ||
                                t("emailConfig.testCompleted")}
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Submit Button */}
                  <Button onClick={handleCreateConfig} className="w-full">
                    <Settings className="h-4 w-4 mr-2" />
                    {t("emailConfig.createTitle")}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Scheduled Email Worker Tab */}
            <TabsContent value="worker">
              <ScheduledEmailWorkerSettings />
            </TabsContent>
          </Tabs>

          {/* Info Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5" />
                {t("emailConfig.howItWorksTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex gap-3">
                  <Zap className="h-4 w-4 text-orange-600 mt-0.5" />
                  <div>
                    <p className="font-medium">N8N Method</p>
                    <p className="text-gray-600">
                      {t("emailConfig.n8nMethodDesc")}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Mail className="h-4 w-4 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium">Direct SMTP Method</p>
                    <p className="text-gray-600">
                      {t("emailConfig.smtpMethodDesc")}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EmailConfigPage;
