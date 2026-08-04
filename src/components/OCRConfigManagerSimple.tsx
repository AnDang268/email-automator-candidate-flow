/**
 * 🔧 OCR Configuration Manager (Simple Version)
 *
 * Uses app_config table instead of dedicated ocr_configs table
 * Pattern matching aiConfigService.ts
 */

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { OCRConfigCompatibilityService } from "@/services/ocrConfigCompatibilityService";
import type { OCRProvider } from "@/services/ocrAppConfigService";
import {
  Settings,
  Star,
  Activity,
  RefreshCw,
  Edit,
  CheckCircle,
  XCircle,
} from "lucide-react";

export function OCRConfigManagerSimple() {
  const { t } = useTranslation();
  const [providers, setProviders] = useState<OCRProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [editDialog, setEditDialog] = useState(false);
  const [editingProvider, setEditingProvider] = useState<OCRProvider | null>(
    null,
  );
  const [apiKey, setApiKey] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const { toast } = useToast();

  // Load providers from app_config
  const loadProviders = async () => {
    setLoading(true);
    const data = await OCRConfigCompatibilityService.getProviders();
    setProviders(data);
    setLoading(false);
  };

  useEffect(() => {
    loadProviders();
  }, []);

  // Toggle enabled
  const handleToggle = async (id: string, enabled: boolean) => {
    const result = await OCRConfigCompatibilityService.toggleProvider(
      id,
      enabled,
    );
    if (result.success) {
      toast({
        title: "Thành công",
        description: `Đã ${enabled ? "bật" : "tắt"} ${providers.find((p) => p.id === id)?.display_name}`,
      });
      loadProviders();
    } else {
      toast({
        title: "Lỗi",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  // Set as default
  const handleSetDefault = async (id: string) => {
    const result = await OCRConfigCompatibilityService.setDefaultProvider(id);
    if (result.success) {
      toast({
        title: "Thành công",
        description: "Đã đặt làm provider mặc định",
      });
      loadProviders();
    } else {
      toast({
        title: "Lỗi",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  // Open edit dialog
  const handleEdit = (provider: OCRProvider) => {
    setEditingProvider(provider);
    setApiKey(provider.config.apiKey || "");
    setPublicKey(provider.config.publicKey || "");
    setSecretKey(provider.config.secretKey || "");
    setEditDialog(true);
  };

  // Save edited provider
  const handleSave = async () => {
    if (!editingProvider) return;

    let updatedConfig = { ...editingProvider.config };

    // Handle CompDF provider (2 keys)
    if (editingProvider.provider_name === "compdf") {
      updatedConfig = {
        ...updatedConfig,
        publicKey: publicKey.trim(),
        secretKey: secretKey.trim(),
      };
    } else {
      // Handle regular providers (1 API key)
      updatedConfig = {
        ...updatedConfig,
        apiKey: apiKey.trim(),
      };
    }

    const result = await OCRConfigCompatibilityService.updateProvider(
      editingProvider.id,
      { config: updatedConfig },
    );

    if (result.success) {
      toast({
        title: "Thành công",
        description: "Đã cập nhật cấu hình",
      });
      setEditDialog(false);
      setEditingProvider(null);
      loadProviders();
    } else {
      toast({
        title: "Lỗi",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  // Test provider (simple validation)
  const handleTest = async (id: string) => {
    const provider = providers.find((p) => p.id === id);
    if (!provider) return;

    const hasApiKey =
      provider.config.apiKey && provider.config.apiKey.trim() !== "";

    if (provider.provider_name === "tesseract" || hasApiKey) {
      toast({
        title: "Cấu hình hợp lệ ✅",
        description: `${provider.display_name} đã sẵn sàng sử dụng`,
      });
    } else {
      toast({
        title: "Thiếu API key ⚠️",
        description: "Vui lòng thêm API key để sử dụng provider này",
        variant: "destructive",
      });
    }
  };

  // Initialize if empty
  const handleInit = async () => {
    await OCRConfigCompatibilityService.initializeIfNeeded();
    loadProviders();
    toast({
      title: "Đã khởi tạo",
      description: "Cấu hình OCR mặc định đã được tạo",
    });
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span>Đang tải cấu hình OCR...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              <CardTitle>Quản lý cấu hình OCR</CardTitle>
            </div>
            <Button onClick={loadProviders} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Tải lại
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Providers Table */}
      <Card>
        <CardContent className="p-6">
          {providers.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">Chưa có cấu hình OCR</p>
              <Button onClick={handleInit}>
                <Settings className="h-4 w-4 mr-2" />
                Khởi tạo cấu hình mặc định
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Provider</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Mặc định</TableHead>
                    <TableHead>Ưu tiên</TableHead>
                    <TableHead>Thống kê</TableHead>
                    <TableHead>Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {providers.map((provider) => (
                    <TableRow key={provider.id}>
                      {/* Provider Info */}
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {provider.display_name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {provider.description}
                          </div>
                          {provider.config.apiKey && (
                            <Badge variant="outline" className="mt-1">
                              API Key: {provider.config.apiKey.substring(0, 8)}
                              ...
                            </Badge>
                          )}
                          {provider.config.publicKey && (
                            <Badge variant="outline" className="mt-1">
                              Public Key:{" "}
                              {provider.config.publicKey.substring(0, 8)}...
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={provider.enabled}
                            onCheckedChange={(checked) =>
                              handleToggle(provider.id, checked)
                            }
                          />
                          <Badge
                            variant={provider.enabled ? "default" : "secondary"}
                          >
                            {provider.enabled ? "Bật" : "Tắt"}
                          </Badge>
                        </div>
                      </TableCell>

                      {/* Default */}
                      <TableCell>
                        {provider.is_default ? (
                          <Badge variant="default">
                            <Star className="h-3 w-3 mr-1" />
                            Mặc định
                          </Badge>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSetDefault(provider.id)}
                          >
                            <Star className="h-3 w-3 mr-1" />
                            Đặt làm mặc định
                          </Button>
                        )}
                      </TableCell>

                      {/* Priority */}
                      <TableCell>
                        <Badge variant="outline">{provider.priority}</Badge>
                      </TableCell>

                      {/* Statistics */}
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <Activity className="h-3 w-3" />
                          <span>{provider.total_requests || 0}</span>
                          {provider.success_rate !== undefined && (
                            <span className="text-muted-foreground ml-2">
                              ({provider.success_rate.toFixed(1)}%)
                            </span>
                          )}
                        </div>
                        {provider.current_month_usage !== undefined && (
                          <div className="text-xs text-muted-foreground">
                            Tháng này: {provider.current_month_usage}
                          </div>
                        )}
                      </TableCell>

                      {/* Actions */}
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(provider)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleTest(provider.id)}
                          >
                            {provider.enabled ? (
                              <CheckCircle className="h-3 w-3 text-green-600" />
                            ) : (
                              <XCircle className="h-3 w-3 text-gray-400" />
                            )}
                          </Button>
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

      {/* Edit Dialog */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cấu hình {editingProvider?.display_name}</DialogTitle>
            <DialogDescription>
              {editingProvider?.description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* CompDF Provider - 2 keys */}
            {editingProvider?.provider_name === "compdf" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="publicKey">Public Key</Label>
                  <Input
                    id="publicKey"
                    value={publicKey}
                    onChange={(e) => setPublicKey(e.target.value)}
                    placeholder="Nhập CompDF Public Key..."
                    type="password"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secretKey">Secret Key</Label>
                  <Input
                    id="secretKey"
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    placeholder="Nhập CompDF Secret Key..."
                    type="password"
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  CompDF API cho phép đọc PDF với AI. Liên hệ CompDF để lấy API
                  keys.
                </p>
              </div>
            )}

            {/* Regular Providers - 1 API key */}
            {editingProvider?.provider_name !== "tesseract" &&
              editingProvider?.provider_name !== "compdf" && (
                <div className="space-y-2">
                  <Label htmlFor="apiKey">API Key</Label>
                  <Input
                    id="apiKey"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Nhập API key..."
                    type="password"
                  />
                  <p className="text-sm text-muted-foreground">
                    {editingProvider?.provider_name === "ocr_space" &&
                      "Đăng ký miễn phí tại: https://ocr.space/ocrapi"}
                    {editingProvider?.provider_name === "google_vision" &&
                      "Lấy API key từ Google Cloud Console"}
                  </p>
                </div>
              )}

            {/* Tesseract - No keys needed */}
            {editingProvider?.provider_name === "tesseract" && (
              <div className="text-sm text-muted-foreground">
                Tesseract.js chạy hoàn toàn trên trình duyệt, không cần API key.
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleSave}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default OCRConfigManagerSimple;
