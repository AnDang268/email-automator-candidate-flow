/**
 * OCR Configuration Panel
 * Shows OCR system status and usage statistics
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Activity, CheckCircle, XCircle, RefreshCw, Info } from 'lucide-react';
import { toast } from 'sonner';
import { ocrConfig, logOCRConfig } from '@/config/ocrConfig';
import { OCRSpaceService } from '@/services/ocrSpaceService';
import { HybridOCRService } from '@/services/hybridOCRService';

export function OCRConfigPanel() {
  const [stats, setStats] = useState(OCRSpaceService.getUsageStats());
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    // Refresh stats every 30 seconds
    const interval = setInterval(() => {
      setStats(OCRSpaceService.getUsageStats());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setStats(OCRSpaceService.getUsageStats());
    setTimeout(() => setIsRefreshing(false), 500);
    toast.success('Đã cập nhật thống kê OCR');
  };

  const handleShowConfig = () => {
    logOCRConfig();
    toast.info('Đã log cấu hình OCR vào console', {
      description: 'Mở DevTools (F12) để xem chi tiết'
    });
  };

  const handleResetUsage = () => {
    OCRSpaceService.resetUsageStats();
    setStats(OCRSpaceService.getUsageStats());
    toast.success('Đã reset thống kê usage (testing only)');
  };

  const getUsageColor = () => {
    if (stats.percentage >= 95) return 'bg-red-500';
    if (stats.percentage >= 80) return 'bg-orange-500';
    if (stats.percentage >= 50) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getStatusColor = (enabled: boolean) => {
    return enabled ? 'text-green-500' : 'text-gray-400';
  };

  return (
    <div className="space-y-4">
      {/* OCR System Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Hệ thống OCR
              </CardTitle>
              <CardDescription>
                Multi-tier OCR với automatic fallback
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tier 1: Tesseract */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-3">
              {ocrConfig.tesseract.enabled ? (
                <CheckCircle className={getStatusColor(true)} />
              ) : (
                <XCircle className={getStatusColor(false)} />
              )}
              <div>
                <div className="font-medium">Tier 1: Tesseract.js</div>
                <div className="text-sm text-muted-foreground">
                  Client-side, FREE, Unlimited
                </div>
              </div>
            </div>
            <Badge variant={ocrConfig.tesseract.enabled ? 'default' : 'secondary'}>
              {ocrConfig.tesseract.enabled ? 'Active' : 'Disabled'}
            </Badge>
          </div>

          {/* Tier 2: OCR.space */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-3">
              {ocrConfig.hybrid.tier2Enabled ? (
                <CheckCircle className={getStatusColor(true)} />
              ) : (
                <XCircle className={getStatusColor(false)} />
              )}
              <div>
                <div className="font-medium">Tier 2: OCR.space API</div>
                <div className="text-sm text-muted-foreground">
                  Server-side, FREE 25k/month
                </div>
              </div>
            </div>
            <Badge variant={ocrConfig.hybrid.tier2Enabled ? 'default' : 'secondary'}>
              {ocrConfig.hybrid.tier2Enabled ? 'Active' : 'Disabled'}
            </Badge>
          </div>

          <Separator />

          {/* Configuration Summary */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-muted-foreground">Tesseract Scale</div>
              <div className="font-medium">{ocrConfig.tesseract.scale}x (288 DPI)</div>
            </div>
            <div>
              <div className="text-muted-foreground">Language</div>
              <div className="font-medium">Vietnamese (vie)</div>
            </div>
            <div>
              <div className="text-muted-foreground">Confidence Threshold</div>
              <div className="font-medium">
                {Math.round(ocrConfig.hybrid.tier1ConfidenceThreshold * 100)}%
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Fallback</div>
              <div className="font-medium">
                {ocrConfig.hybrid.enableFallback ? 'Enabled' : 'Disabled'}
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleShowConfig}
            className="w-full"
          >
            <Info className="h-4 w-4 mr-2" />
            Xem cấu hình chi tiết (Console)
          </Button>
        </CardContent>
      </Card>

      {/* OCR.space Usage Statistics */}
      {ocrConfig.hybrid.tier2Enabled && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              OCR.space Usage (Tháng {stats.month})
            </CardTitle>
            <CardDescription>
              FREE tier: 25,000 requests/month
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Usage Progress */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Đã sử dụng</span>
                <span className="font-medium">
                  {stats.count.toLocaleString()} / 25,000
                </span>
              </div>
              <Progress value={stats.percentage} className={`h-2 ${getUsageColor()}`} />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{stats.percentage}% used</span>
                <span>{stats.remaining.toLocaleString()} remaining</span>
              </div>
            </div>

            <Separator />

            {/* Status Indicators */}
            <div className="space-y-2">
              {stats.percentage < 50 && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <CheckCircle className="h-4 w-4" />
                  <span>Quota còn nhiều - hệ thống hoạt động tốt</span>
                </div>
              )}
              
              {stats.percentage >= 50 && stats.percentage < 80 && (
                <div className="flex items-center gap-2 text-sm text-yellow-600">
                  <Info className="h-4 w-4" />
                  <span>Đã dùng {stats.percentage}% quota</span>
                </div>
              )}

              {stats.percentage >= 80 && stats.percentage < 95 && (
                <div className="flex items-center gap-2 text-sm text-orange-600">
                  <Activity className="h-4 w-4" />
                  <span>⚠️ Sắp hết quota - còn {stats.remaining.toLocaleString()} requests</span>
                </div>
              )}

              {stats.percentage >= 95 && (
                <div className="flex items-center gap-2 text-sm text-red-600">
                  <XCircle className="h-4 w-4" />
                  <span>🚨 Quota gần hết! Sẽ dùng Tesseract khi hết</span>
                </div>
              )}
            </div>

            {/* Estimated Days Remaining */}
            {stats.count > 0 && (
              <>
                <Separator />
                <div className="text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Ước tính còn lại:</span>
                    <span className="font-medium">
                      {Math.floor(stats.remaining / (stats.count / new Date().getDate()))} ngày
                    </span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span>Trung bình/ngày:</span>
                    <span className="font-medium">
                      {Math.round(stats.count / new Date().getDate())} requests
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Development Only: Reset Button */}
            {process.env.NODE_ENV === 'development' && (
              <>
                <Separator />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetUsage}
                  className="w-full"
                >
                  🧪 Reset Usage (Dev Only)
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* OCR.space Not Configured */}
      {!ocrConfig.hybrid.tier2Enabled && (
        <Card className="border-dashed">
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <Info className="h-8 w-8 mx-auto text-muted-foreground" />
              <div className="font-medium">OCR.space chưa được cấu hình</div>
              <div className="text-sm text-muted-foreground">
                Thêm API key vào environment variables để kích hoạt Tier 2 OCR
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                Hệ thống đang dùng Tesseract.js only
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
