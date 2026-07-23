/**
 * 📅 Google Calendar Configuration Panel
 *
 * Database-driven Google Calendar integration management
 * Follows app_config pattern similar to AI/OCR configs
 */

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Calendar,
  Save,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  ExternalLink,
  Eye,
  EyeOff,
  Upload,
  FileJson,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AppConfigService } from "@/services/appConfigService";

interface GoogleCalendarConfig {
  enabled: boolean;
  client_id: string;
  client_secret: string;
  redirect_uri: string;
}

export const GoogleCalendarConfigPanel = () => {
  const [config, setConfig] = useState<GoogleCalendarConfig>({
    enabled: false,
    client_id: "",
    client_secret: "",
    redirect_uri: `${window.location.origin}/calendar/callback`,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showClientSecret, setShowClientSecret] = useState(false);
  const { toast } = useToast();

  const configService = AppConfigService.getInstance();

  // Load config from database
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setIsLoading(true);
    try {
      // Load individual config values
      const [
        enabledResult,
        clientIdResult,
        clientSecretResult,
        redirectUriResult,
      ] = await Promise.all([
        configService.get<boolean>("google_calendar.enabled", false),
        configService.get<string>("google_calendar.client_id", ""),
        configService.get<string>("google_calendar.client_secret", ""),
        configService.get<string>(
          "google_calendar.redirect_uri",
          `${window.location.origin}/calendar/callback`,
        ),
      ]);

      setConfig({
        enabled: enabledResult.success ? enabledResult.data : false,
        client_id: clientIdResult.success ? clientIdResult.data : "",
        client_secret: clientSecretResult.success
          ? clientSecretResult.data
          : "",
        redirect_uri: redirectUriResult.success
          ? redirectUriResult.data
          : `${window.location.origin}/calendar/callback`,
      });
    } catch (error) {
      console.error("Failed to load Google Calendar config:", error);
      toast({
        title: "Lỗi tải cấu hình",
        description: "Không thể tải cấu hình Google Calendar",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleImportJson = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const json = JSON.parse(text);

      // Google OAuth credentials JSON format
      // {"web":{"client_id":"...","client_secret":"...",...}}
      // or {"installed":{"client_id":"...","client_secret":"...",...}}

      const credentials = json.web || json.installed;

      if (!credentials) {
        throw new Error(
          'Invalid JSON format. Expected "web" or "installed" key.',
        );
      }

      if (!credentials.client_id || !credentials.client_secret) {
        throw new Error("Missing client_id or client_secret in JSON file");
      }

      // Auto-fill config from JSON
      setConfig((prev) => ({
        ...prev,
        client_id: credentials.client_id,
        client_secret: credentials.client_secret,
        // Redirect URI stays the same (our app's callback URL)
      }));

      toast({
        title: "Thành công",
        description: `Đã import credentials từ file JSON. Client ID: ${credentials.client_id.substring(0, 20)}...`,
      });

      // Clear file input
      event.target.value = "";
    } catch (error) {
      console.error("Failed to import JSON:", error);
      toast({
        title: "Lỗi import JSON",
        description:
          error instanceof Error ? error.message : "File JSON không hợp lệ",
        variant: "destructive",
      });
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Validate
      if (config.enabled) {
        if (!config.client_id || !config.client_secret) {
          toast({
            title: "Lỗi",
            description:
              "Client ID và Client Secret là bắt buộc khi bật Google Calendar",
            variant: "destructive",
          });
          return;
        }
      }

      // Save to database
      const savePromises = [
        configService.set("google_calendar.enabled", config.enabled, {
          category: "google_calendar",
          description: "Enable/disable Google Calendar integration",
          dataType: "boolean",
          isPublic: true,
        }),
        configService.set("google_calendar.client_id", config.client_id, {
          category: "google_calendar",
          description: "Google OAuth Client ID",
          dataType: "string",
          isEncrypted: false,
          isPublic: true,
        }),
        configService.set(
          "google_calendar.client_secret",
          config.client_secret,
          {
            category: "google_calendar",
            description: "Google OAuth Client Secret",
            dataType: "string",
            isEncrypted: true, // Encrypt sensitive data
            isPublic: false,
          },
        ),
        configService.set("google_calendar.redirect_uri", config.redirect_uri, {
          category: "google_calendar",
          description: "OAuth redirect URI",
          dataType: "string",
          isPublic: true,
        }),
      ];

      const results = await Promise.all(savePromises);
      const allSuccess = results.every((r) => r.success);

      if (!allSuccess) {
        throw new Error("Some configs failed to save");
      }

      toast({
        title: "Thành công",
        description: "Cấu hình Google Calendar đã được lưu",
      });

      await loadConfig(); // Reload to confirm
    } catch (error) {
      console.error("Failed to save Google Calendar config:", error);
      toast({
        title: "Lỗi lưu cấu hình",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              <CardTitle>Google Calendar Integration</CardTitle>
            </div>
            <Badge variant={config.enabled ? "default" : "secondary"}>
              {config.enabled ? "Đã bật" : "Đã tắt"}
            </Badge>
          </div>
          <CardDescription>
            Kết nối với Google Calendar để tự động đồng bộ sự kiện
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Setup Guide */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <p className="font-semibold">
              Cách thiết lập Google Calendar OAuth:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-sm">
              <li>
                Truy cập{" "}
                <a
                  href="https://console.cloud.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  Google Cloud Console
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>Tạo project mới hoặc chọn project hiện có</li>
              <li>Enable Google Calendar API (APIs & Services → Library)</li>
              <li>
                Tạo OAuth 2.0 Credentials (APIs & Services → Credentials →
                Create Credentials)
              </li>
              <li>Application type: Web application</li>
              <li>
                Authorized redirect URIs:{" "}
                <code className="bg-gray-100 px-1 rounded">
                  {config.redirect_uri}
                </code>
              </li>
              <li>
                Download JSON hoặc copy Client ID và Client Secret vào form bên
                dưới
              </li>
            </ol>
          </div>
        </AlertDescription>
      </Alert>

      {/* Import JSON Card */}
      <Card className="border-dashed">
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileJson className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-base">
              Import từ JSON (Tùy chọn)
            </CardTitle>
          </div>
          <CardDescription>
            Tải lên file JSON credentials từ Google Cloud Console để tự động
            điền Client ID và Client Secret
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="file"
                accept=".json"
                onChange={handleImportJson}
                className="hidden"
                id="json-upload"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById("json-upload")?.click()}
                className="w-full"
              >
                <Upload className="h-4 w-4 mr-2" />
                Chọn file JSON
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              File JSON có dạng:{" "}
              <code className="bg-gray-100 px-1 rounded text-xs">
                client_secret_xxxxx.json
              </code>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Configuration Form */}
      <Card>
        <CardHeader>
          <CardTitle>Cấu hình OAuth</CardTitle>
          <CardDescription>
            Nhập thông tin OAuth từ Google Cloud Console
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Enable Switch */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-0.5">
              <Label>Bật Google Calendar</Label>
              <p className="text-sm text-muted-foreground">
                Cho phép đồng bộ events với Google Calendar
              </p>
            </div>
            <Switch
              checked={config.enabled}
              onCheckedChange={(checked) =>
                setConfig({ ...config, enabled: checked })
              }
            />
          </div>

          {/* Client ID */}
          <div className="space-y-2">
            <Label htmlFor="client_id">
              Client ID <span className="text-red-500">*</span>
            </Label>
            <Input
              id="client_id"
              type="text"
              placeholder="xxxxx.apps.googleusercontent.com"
              value={config.client_id}
              onChange={(e) =>
                setConfig({ ...config, client_id: e.target.value })
              }
              disabled={!config.enabled}
            />
          </div>

          {/* Client Secret */}
          <div className="space-y-2">
            <Label htmlFor="client_secret">
              Client Secret <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Input
                id="client_secret"
                type={showClientSecret ? "text" : "password"}
                placeholder="GOCSPX-xxxxxxxxxxxxxxxxxxxxx"
                value={config.client_secret}
                onChange={(e) =>
                  setConfig({ ...config, client_secret: e.target.value })
                }
                disabled={!config.enabled}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setShowClientSecret(!showClientSecret)}
                disabled={!config.enabled}
              >
                {showClientSecret ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Client Secret sẽ được mã hóa khi lưu vào database
            </p>
          </div>

          {/* Redirect URI */}
          <div className="space-y-2">
            <Label htmlFor="redirect_uri">Redirect URI</Label>
            <Input
              id="redirect_uri"
              type="text"
              value={config.redirect_uri}
              onChange={(e) =>
                setConfig({ ...config, redirect_uri: e.target.value })
              }
              disabled={!config.enabled}
            />
            <p className="text-xs text-muted-foreground">
              URI này phải được thêm vào Authorized redirect URIs trong Google
              Cloud Console
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-4">
            <Button onClick={handleSave} disabled={isSaving || !config.enabled}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Lưu cấu hình
            </Button>
            <Button
              variant="outline"
              onClick={loadConfig}
              disabled={isLoading || isSaving}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Tải lại
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Test Connection Card */}
      {config.enabled && config.client_id && config.client_secret && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Cấu hình đã hoàn tất
            </CardTitle>
            <CardDescription>
              Google Calendar đã được cấu hình và sẵn sàng sử dụng
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert>
              <AlertDescription>
                Người dùng có thể kết nối Google Calendar của họ bằng cách vào
                trang Calendar và click "Kết nối với Google Calendar" trong phần
                Settings.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
