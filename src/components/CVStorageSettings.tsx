/**
 * 📄 CV Storage Settings Component
 *
 * Admin settings to toggle between storage modes:
 * - EXTERNAL_URL: Fast, no storage cost
 * - SUPABASE_STORAGE: Secure, controlled storage
 */

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Cloud,
  Link as LinkIcon,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  cvStorageService,
  type CVStorageMode,
} from "@/services/cvStorageService";

export function CVStorageSettings() {
  const { toast } = useToast();
  const [storageMode, setStorageMode] = useState<CVStorageMode>("EXTERNAL_URL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<{
    total_cvs: number;
    storage_mode: CVStorageMode;
    bucket_exists: boolean;
  } | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const [modeResult, statsResult] = await Promise.all([
        cvStorageService.getStorageMode(),
        cvStorageService.getStorageStats(),
      ]);

      if (modeResult.success && modeResult.data) {
        setStorageMode(modeResult.data);
      }

      if (statsResult.success && statsResult.data) {
        setStats(statsResult.data);
      }
    } catch (error) {
      console.error("Failed to load CV storage settings:", error);
      toast({
        title: "Lỗi tải cấu hình",
        description: "Không thể tải cài đặt lưu trữ CV",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleModeToggle = async () => {
    const newMode: CVStorageMode =
      storageMode === "EXTERNAL_URL" ? "SUPABASE_STORAGE" : "EXTERNAL_URL";

    // Check if bucket exists when switching to SUPABASE_STORAGE
    if (newMode === "SUPABASE_STORAGE" && stats && !stats.bucket_exists) {
      toast({
        title: "Cảnh báo",
        description:
          'Chưa có Supabase Storage bucket. Vui lòng tạo bucket "candidates-cvs" trước.',
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const result = await cvStorageService.setStorageMode(newMode);

      if (result.success) {
        setStorageMode(newMode);
        toast({
          title: "✅ Đã lưu",
          description: `Chuyển sang chế độ ${newMode === "SUPABASE_STORAGE" ? "Supabase Storage" : "External URL"}`,
        });

        // Reload stats
        await loadSettings();
      } else {
        throw new Error(result.error || "Failed to update storage mode");
      }
    } catch (error) {
      console.error("Failed to update storage mode:", error);
      toast({
        title: "Lỗi",
        description:
          error instanceof Error
            ? error.message
            : "Không thể cập nhật chế độ lưu trữ",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Lưu trữ CV
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isSupabaseMode = storageMode === "SUPABASE_STORAGE";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Lưu trữ CV
        </CardTitle>
        <CardDescription>
          Cấu hình cách thức lưu trữ CV của ứng viên
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Storage Mode Toggle */}
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              {isSupabaseMode ? (
                <Cloud className="h-5 w-5 text-blue-600" />
              ) : (
                <LinkIcon className="h-5 w-5 text-gray-600" />
              )}
              <Label htmlFor="storage-mode" className="text-base font-semibold">
                {isSupabaseMode ? "Supabase Storage" : "External URL"}
              </Label>
              <Badge variant={isSupabaseMode ? "default" : "secondary"}>
                {storageMode}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground ml-8">
              {isSupabaseMode
                ? "Upload và lưu trữ CV trên Supabase Storage (bảo mật, kiểm soát cao)"
                : "Lưu link CV từ nguồn bên ngoài (nhanh, không tốn storage)"}
            </p>
          </div>
          <Switch
            id="storage-mode"
            checked={isSupabaseMode}
            onCheckedChange={handleModeToggle}
            disabled={saving}
          />
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg">
              <div className="text-2xl font-bold">{stats.total_cvs}</div>
              <div className="text-sm text-muted-foreground">
                CVs trong hệ thống
              </div>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                {stats.bucket_exists ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
                <div className="text-sm font-semibold">
                  {stats.bucket_exists ? "Bucket sẵn sàng" : "Bucket chưa có"}
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                Supabase Storage
              </div>
            </div>
          </div>
        )}

        {/* Mode Comparison */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold flex items-center gap-2">
            <Info className="h-4 w-4" />
            So sánh 2 chế độ
          </h4>

          {/* External URL Mode */}
          <Alert>
            <LinkIcon className="h-4 w-4" />
            <AlertTitle>External URL Mode</AlertTitle>
            <AlertDescription>
              <ul className="list-disc list-inside space-y-1 mt-2 text-sm">
                <li>✅ Không tốn storage, không giới hạn</li>
                <li>✅ Triển khai nhanh, không cần setup</li>
                <li>✅ Phù hợp khi CV đã có sẵn trên cloud khác</li>
                <li>⚠️ Link có thể hết hạn hoặc bị xóa</li>
                <li>⚠️ Không kiểm soát được file</li>
              </ul>
            </AlertDescription>
          </Alert>

          {/* Supabase Storage Mode */}
          <Alert>
            <Cloud className="h-4 w-4" />
            <AlertTitle>Supabase Storage Mode</AlertTitle>
            <AlertDescription>
              <ul className="list-disc list-inside space-y-1 mt-2 text-sm">
                <li>✅ Bảo mật cao với RLS policies</li>
                <li>✅ Kiểm soát hoàn toàn file</li>
                <li>✅ CDN tự động, tốc độ nhanh</li>
                <li>✅ Backup & versioning</li>
                <li>⚠️ Free tier: 1GB storage (~1000 CVs)</li>
                <li>⚠️ Cần setup bucket lần đầu</li>
              </ul>
            </AlertDescription>
          </Alert>
        </div>

        {/* Bucket Setup Warning */}
        {!stats?.bucket_exists && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Chưa có Storage Bucket</AlertTitle>
            <AlertDescription>
              <p className="mb-2">
                Để sử dụng Supabase Storage mode, bạn cần tạo bucket
                "candidates-cvs" trong Supabase Dashboard.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  window.open(
                    "https://supabase.com/dashboard/project/_/storage/buckets",
                    "_blank",
                  )
                }
              >
                Mở Supabase Storage
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Refresh Button */}
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={loadSettings}
            disabled={loading}
          >
            🔄 Làm mới
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
