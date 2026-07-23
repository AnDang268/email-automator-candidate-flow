/**
 * 🛠️ Stable AI Configuration Component
 *
 * Simple, error-free AI configuration component for SystemAdmin
 * Loads config from database app_config table (NOT hardcoded)
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import {
  Brain,
  Settings,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
  Zap,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface AIProvider {
  name: string;
  type: string;
  status: "active" | "inactive" | "error";
  description: string;
}

export function StableAIConfig() {
  const { toast } = useToast();
  const [showApiKey, setShowApiKey] = useState(false);
  const [geminiKey, setGeminiKey] = useState("");
  const [geminiModel, setGeminiModel] = useState("");
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Load config from database on mount
  useEffect(() => {
    loadConfigFromDatabase();
  }, []);

  const loadConfigFromDatabase = async () => {
    setIsLoadingData(true);
    try {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value, encrypted_value, is_encrypted")
        .in("key", [
          "ai.gemini.api_key",
          "ai.gemini.model",
          "ai.gemini.enabled",
        ]);

      if (error) {
        console.error("Failed to load AI config:", error);
        toast({
          title: "Không thể tải cấu hình",
          description: "Lỗi khi đọc database. Sử dụng giá trị mặc định.",
          variant: "destructive",
        });
        return;
      }

      // Parse config from database (handle encrypted_value column)
      const configMap = new Map(
        data?.map(
          (row: {
            key: string;
            value: string | null;
            encrypted_value: string | null;
            is_encrypted: boolean;
          }) => {
            // Use encrypted_value if is_encrypted is true and value is null
            const actualValue =
              row.is_encrypted && row.encrypted_value
                ? row.encrypted_value
                : row.value;
            return [row.key, actualValue];
          },
        ) || [],
      );

      const apiKey = String(configMap.get("ai.gemini.api_key") || "");
      const model = String(
        configMap.get("ai.gemini.model") || "gemini-2.5-flash",
      );
      const enabled = configMap.get("ai.gemini.enabled") === "true";

      setGeminiKey(apiKey);
      setGeminiModel(model);
      setGeminiEnabled(enabled);

      console.log("✅ Loaded AI config from database:", {
        hasApiKey: !!apiKey,
        apiKeySource: apiKey
          ? data?.find((r) => r.key === "ai.gemini.api_key")?.is_encrypted
            ? "encrypted_value"
            : "value"
          : "none",
        model,
        enabled,
      });
    } catch (err) {
      console.error("Error loading AI config:", err);
    } finally {
      setIsLoadingData(false);
    }
  };

  // Mock providers for stable display
  const providers: AIProvider[] = [
    {
      name: "Google Gemini",
      type: "gemini",
      status: geminiEnabled && geminiKey ? "active" : "inactive",
      description: "AI model từ Google cho generation và analysis",
    },
  ];

  const handleSaveConfig = async () => {
    setIsLoading(true);

    try {
      // Save API key to encrypted_value if is_encrypted is true
      const { data: apiKeyRow } = await supabase
        .from("app_config")
        .select("is_encrypted")
        .eq("key", "ai.gemini.api_key")
        .single();

      if (apiKeyRow?.is_encrypted) {
        // Update encrypted_value column
        const { error: apiKeyError } = await supabase
          .from("app_config")
          .update({
            encrypted_value: geminiKey,
            updated_at: new Date().toISOString(),
          })
          .eq("key", "ai.gemini.api_key");

        if (apiKeyError) throw apiKeyError;
      } else {
        // Update value column
        const { error: apiKeyError } = await supabase
          .from("app_config")
          .update({
            value: geminiKey,
            updated_at: new Date().toISOString(),
          })
          .eq("key", "ai.gemini.api_key");

        if (apiKeyError) throw apiKeyError;
      }

      // Save other configs to value column
      const updates = [
        { key: "ai.gemini.model", value: geminiModel || "gemini-2.5-flash" },
        { key: "ai.gemini.enabled", value: String(geminiEnabled) },
      ];

      for (const update of updates) {
        const { error } = await supabase
          .from("app_config")
          .update({ value: update.value, updated_at: new Date().toISOString() })
          .eq("key", update.key);

        if (error) throw error;
      }

      toast({
        title: "Cấu hình AI đã lưu ✅",
        description: `Model: ${geminiModel || "gemini-2.5-flash"}, Status: ${geminiEnabled ? "Enabled" : "Disabled"}`,
      });

      // Reload to verify
      await loadConfigFromDatabase();
    } catch (error) {
      console.error("Save config error:", error);
      toast({
        title: "Lỗi lưu cấu hình",
        description:
          error instanceof Error ? error.message : "Không thể lưu cấu hình AI.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!geminiKey) {
      toast({
        title: "Thiếu API Key",
        description: "Vui lòng nhập Gemini API Key để test kết nối",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Test real Gemini API
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel || "gemini-2.5-flash"}:generateContent?key=${geminiKey}`;

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Hello, test connection" }] }],
          generationConfig: { maxOutputTokens: 10 },
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || "API test failed");
      }

      await response.json(); // Consume response

      toast({
        title: "Test kết nối thành công ✅",
        description: `Model: ${geminiModel || "gemini-2.5-flash"} hoạt động bình thường`,
      });
    } catch (error) {
      console.error("Test connection error:", error);
      toast({
        title: "Test kết nối thất bại ❌",
        description:
          error instanceof Error
            ? error.message
            : "Không thể kết nối với Gemini API",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: AIProvider["status"]) => {
    switch (status) {
      case "active":
        return (
          <Badge className="bg-green-100 text-green-700 border-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Hoạt động
          </Badge>
        );
      case "error":
        return (
          <Badge variant="destructive">
            <AlertCircle className="h-3 w-3 mr-1" />
            Lỗi
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <AlertCircle className="h-3 w-3 mr-1" />
            Chưa cấu hình
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <Brain className="h-8 w-8 text-blue-600" />
        <div>
          <h2 className="text-2xl font-bold">Cấu hình AI</h2>
          <p className="text-muted-foreground">
            Quản lý cấu hình AI providers cho hệ thống
          </p>
        </div>
      </div>

      {/* Loading State */}
      {isLoadingData ? (
        <Card>
          <CardContent className="py-8">
            <div className="flex items-center justify-center">
              <RefreshCw className="h-6 w-6 animate-spin text-blue-600 mr-3" />
              <span>Đang tải cấu hình từ database...</span>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* System Status Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-orange-500" />
                Trạng thái hệ thống AI
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">1</div>
                  <div className="text-sm text-muted-foreground">
                    Tổng providers
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {providers.filter((p) => p.status === "active").length}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Đang hoạt động
                  </div>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center">
                    {geminiKey ? (
                      <CheckCircle className="h-6 w-6 text-green-500" />
                    ) : (
                      <AlertCircle className="h-6 w-6 text-gray-400" />
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Trạng thái
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Provider Configuration */}
          {providers.map((provider, index) => (
            <Card key={index}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      {provider.name}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {provider.description}
                    </p>
                  </div>
                  {getStatusBadge(provider.status)}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="gemini_key">API Key</Label>
                    <div className="relative">
                      <Input
                        id="gemini_key"
                        type={showApiKey ? "text" : "password"}
                        value={geminiKey}
                        onChange={(e) => setGeminiKey(e.target.value)}
                        placeholder="Nhập Gemini API key"
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2"
                        onClick={() => setShowApiKey(!showApiKey)}
                      >
                        {showApiKey ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="gemini_model">Model</Label>
                    <Input
                      id="gemini_model"
                      value={geminiModel}
                      onChange={(e) => setGeminiModel(e.target.value)}
                      placeholder="gemini-2.5-flash"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Recommended: gemini-2.5-flash
                    </p>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="gemini_enabled"
                      checked={geminiEnabled}
                      onCheckedChange={setGeminiEnabled}
                    />
                    <Label htmlFor="gemini_enabled" className="cursor-pointer">
                      {geminiEnabled
                        ? "✅ Provider đang hoạt động"
                        : "Provider tắt"}
                    </Label>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleTestConnection}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4 mr-2" />
                      )}
                      Test kết nối
                    </Button>
                    <Button
                      onClick={handleSaveConfig}
                      size="sm"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Settings className="w-4 h-4 mr-2" />
                      )}
                      Lưu cấu hình
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* AI Features */}
          <Card>
            <CardHeader>
              <CardTitle>Tính năng AI khả dụng</CardTitle>
            </CardHeader>
            <CardContent>
              <Alert>
                <Brain className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p>Các tính năng AI sẽ hoạt động khi cấu hình xong:</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <Badge
                        variant={
                          geminiEnabled && geminiKey ? "default" : "secondary"
                        }
                        className="justify-center"
                      >
                        Smart Email Composer
                      </Badge>
                      <Badge
                        variant={
                          geminiEnabled && geminiKey ? "default" : "secondary"
                        }
                        className="justify-center"
                      >
                        ShareLink Processor
                      </Badge>
                      <Badge
                        variant={
                          geminiEnabled && geminiKey ? "default" : "secondary"
                        }
                        className="justify-center"
                      >
                        CV Parser
                      </Badge>
                      <Badge
                        variant={
                          geminiEnabled && geminiKey ? "default" : "secondary"
                        }
                        className="justify-center"
                      >
                        Document Analysis
                      </Badge>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default StableAIConfig;
