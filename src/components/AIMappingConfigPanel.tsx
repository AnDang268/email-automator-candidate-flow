/**
 * 🤖 AI Mapping Configuration Panel
 * 
 * Configure when and how AI automatically maps OCR text to form fields
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { aiMappingConfigService } from '@/services/aiMappingConfigService';
import type { AIMappingConfig } from '@/types/aiMappingConfig';
import {
  Bot,
  Settings,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  TrendingUp,
  Clock,
  Activity,
  Zap
} from 'lucide-react';

export function AIMappingConfigPanel() {
  const [config, setConfig] = useState<AIMappingConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadConfig = async () => {
    setLoading(true);
    const result = await aiMappingConfigService.getActiveConfig();
    if (result.success) {
      setConfig(result.data || null);
    } else {
      toast({
        title: 'Lỗi',
        description: result.error || 'Không thể tải cấu hình AI Mapping',
        variant: 'destructive'
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleToggle = async () => {
    if (!config) return;
    
    const newEnabled = !config.enabled;
    const result = await aiMappingConfigService.toggleEnabled(config.id, newEnabled);
    
    if (result.success) {
      toast({
        title: newEnabled ? 'Đã bật AI Mapping' : 'Đã tắt AI Mapping',
        description: newEnabled 
          ? 'AI sẽ tự động mapping sau khi OCR xong'
          : 'AI mapping đã bị tắt, cần nhập thủ công'
      });
      loadConfig();
    } else {
      toast({
        title: 'Lỗi',
        description: result.error,
        variant: 'destructive'
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Đang tải cấu hình AI Mapping...
        </CardContent>
      </Card>
    );
  }

  if (!config) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            AI Auto-Mapping
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Chưa có cấu hình AI Mapping. Hãy tạo cấu hình mới trong tab quản lý.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const successRate = config.total_mappings > 0
    ? (config.successful_mappings / config.total_mappings) * 100
    : 0;

  return (
    <div className="space-y-4">
      {/* Main Config Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-5 w-5" />
                AI Auto-Mapping sau OCR
              </CardTitle>
              <CardDescription className="mt-1">
                Tự động mapping text từ OCR sang form fields bằng AI
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={config.enabled ? 'default' : 'secondary'} className="text-sm">
                {config.enabled ? (
                  <>
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Đang bật
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 mr-1" />
                    Đang tắt
                  </>
                )}
              </Badge>
              <Switch
                checked={config.enabled}
                onCheckedChange={handleToggle}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Status Alert */}
          <Alert>
            <Zap className="h-4 w-4" />
            <AlertDescription>
              {config.enabled ? (
                <>
                  <strong>Chế độ tự động:</strong> Sau khi OCR xong, AI sẽ tự động phân tích text 
                  và mapping vào form nếu OCR confidence ≥ {config.min_ocr_confidence}%
                </>
              ) : (
                <>
                  <strong>Chế độ thủ công:</strong> Sau OCR, bạn cần nhập thông tin thủ công 
                  hoặc click nút "AI Mapping" để kích hoạt
                </>
              )}
            </AlertDescription>
          </Alert>

          {/* Configuration Details */}
          <div className="grid grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">AI Provider</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-sm">
                    {config.ai_provider}
                  </Badge>
                  {config.ai_model && (
                    <span className="text-xs text-muted-foreground">
                      {config.ai_model}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Điều kiện kích hoạt</Label>
                <div className="space-y-1 mt-1 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      OCR ≥ {config.min_ocr_confidence}%
                    </Badge>
                    <span className="text-muted-foreground">
                      Confidence tối thiểu
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      ≤ {config.max_text_length} chars
                    </Badge>
                    <span className="text-muted-foreground">
                      Độ dài text tối đa
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Số lượng fields mapping</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-sm">
                    {config.fields_to_map?.length || 0} fields
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    (Required: {config.fields_to_map?.filter(f => f.required).length || 0})
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Chế độ hoạt động</Label>
                <div className="space-y-1 mt-1">
                  <div className="flex items-center gap-2 text-sm">
                    {config.auto_trigger ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span>Auto-trigger sau OCR</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    {config.validate_before_apply ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span>User review trước khi apply</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    {config.fallback_to_manual ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                    <span>Fallback về manual nếu fail</span>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Performance Settings</Label>
                <div className="space-y-1 mt-1 text-sm text-muted-foreground">
                  <div>Timeout: {config.timeout_seconds}s</div>
                  <div>Max retries: {config.max_retries}</div>
                  <div>AI confidence threshold: {config.confidence_threshold}%</div>
                </div>
              </div>
            </div>
          </div>

          {/* Statistics */}
          {config.total_mappings > 0 && (
            <div className="border-t pt-4">
              <Label className="text-sm font-medium mb-3 block">Thống kê sử dụng</Label>
              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Activity className="h-4 w-4" />
                    <span>Tổng số</span>
                  </div>
                  <div className="text-2xl font-bold">{config.total_mappings}</div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <TrendingUp className="h-4 w-4" />
                    <span>Thành công</span>
                  </div>
                  <div className="text-2xl font-bold text-green-600">
                    {successRate.toFixed(1)}%
                  </div>
                  <Progress value={successRate} className="h-1" />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Zap className="h-4 w-4" />
                    <span>Confidence TB</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {config.avg_confidence.toFixed(1)}%
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>Thời gian TB</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {(config.avg_processing_time / 1000).toFixed(1)}s
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <Button onClick={loadConfig} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/system-admin?tab=ai&section=mapping">
                <Settings className="h-4 w-4 mr-2" />
                Cấu hình chi tiết
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Fields Preview */}
      {config.fields_to_map && config.fields_to_map.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Fields được mapping</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {config.fields_to_map
                .sort((a, b) => a.priority - b.priority)
                .map((field, index) => (
                  <div 
                    key={index}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {field.priority}
                      </Badge>
                      <div>
                        <div className="font-medium text-sm">{field.field}</div>
                        <div className="text-xs text-muted-foreground">
                          {field.description}
                        </div>
                      </div>
                    </div>
                    {field.required && (
                      <Badge variant="secondary" className="text-xs">
                        Required
                      </Badge>
                    )}
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
