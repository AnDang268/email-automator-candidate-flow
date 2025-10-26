/**
 * AI Mapping Config List Component
 *
 * Inline list view for managing AI mapping configurations
 * Pattern: Similar to AIProviderList with Vercel UI standards
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  Save,
  Bot,
} from 'lucide-react';
import { aiMappingConfigService } from '@/services/aiMappingConfigService';
import type { AIMappingConfig } from '@/types/aiMappingConfig';
import { toast } from 'sonner';

interface AIMappingConfigListProps {
  onConfigChange?: () => void;
}

export function AIMappingConfigList({ onConfigChange }: AIMappingConfigListProps) {
  const [configs, setConfigs] = useState<AIMappingConfig[]>([]);
  const [activeConfigId, setActiveConfigId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editingConfig, setEditingConfig] = useState<AIMappingConfig | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Form state
  const [formData, setFormData] = useState<Partial<AIMappingConfig>>({
    name: '',
    description: '',
    enabled: false,
    ai_provider: 'gemini',
    ai_model: 'gemini-2.5-flash',
    min_ocr_confidence: 70,
    max_text_length: 5000,
    auto_trigger: true,
    validate_before_apply: true,
    fallback_to_manual: true,
    timeout_seconds: 30,
    max_retries: 3,
    confidence_threshold: 70,
  });

  // Load configs
  const loadConfigs = async () => {
    try {
      setIsLoading(true);
      const result = await aiMappingConfigService.getAllConfigs();

      if (result.success && result.data) {
        setConfigs(result.data);
        const activeConfig = result.data.find(c => c.enabled);
        setActiveConfigId(activeConfig?.id || null);
      } else {
        toast.error('Lỗi khi tải danh sách cấu hình');
      }
    } catch (error) {
      console.error('Failed to load configs:', error);
      toast.error('Lỗi khi tải danh sách cấu hình');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConfigs();
  }, []);

  // Handle edit
  const handleEdit = (config: AIMappingConfig) => {
    setEditingConfig(config);
    setShowAddForm(false);
    setFormData(config);
  };

  // Handle save
  const handleSave = async () => {
    try {
      if (!formData.name || !formData.ai_provider || !formData.ai_model) {
        toast.error('Vui lòng điền đầy đủ thông tin bắt buộc');
        return;
      }

      let result;
      if (editingConfig) {
        result = await aiMappingConfigService.updateConfig(editingConfig.id, formData);
      } else {
        result = await aiMappingConfigService.createConfig(formData as any);
      }

      if (result.success) {
        toast.success(editingConfig ? 'Đã cập nhật cấu hình' : 'Đã thêm cấu hình mới');
        await loadConfigs();
        handleCancelEdit();
        onConfigChange?.();
      } else {
        toast.error(result.error || 'Lỗi khi lưu cấu hình');
      }
    } catch (error) {
      console.error('Failed to save config:', error);
      toast.error('Lỗi khi lưu cấu hình');
    }
  };

  // Handle delete
  const handleDelete = async (configId: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa cấu hình này?')) return;

    try {
      const result = await aiMappingConfigService.deleteConfig(configId);
      if (result.success) {
        toast.success('Đã xóa cấu hình');
        await loadConfigs();
        onConfigChange?.();
      } else {
        toast.error(result.error || 'Lỗi khi xóa cấu hình');
      }
    } catch (error) {
      console.error('Failed to delete config:', error);
      toast.error('Lỗi khi xóa cấu hình');
    }
  };

  // Handle activate
  const handleActivate = async (configId: number) => {
    try {
      const result = await aiMappingConfigService.toggleEnabled(configId, true);
      if (result.success) {
        toast.success('Đã kích hoạt cấu hình');
        await loadConfigs();
        onConfigChange?.();
      } else {
        toast.error(result.error || 'Lỗi khi kích hoạt');
      }
    } catch (error) {
      console.error('Failed to activate:', error);
      toast.error('Lỗi khi kích hoạt');
    }
  };

  // Handle cancel edit
  const handleCancelEdit = () => {
    setEditingConfig(null);
    setShowAddForm(false);
    setFormData({
      name: '',
      description: '',
      enabled: false,
      ai_provider: 'gemini',
      ai_model: 'gemini-2.5-flash',
      min_ocr_confidence: 70,
      max_text_length: 5000,
      auto_trigger: true,
      validate_before_apply: true,
      fallback_to_manual: true,
      timeout_seconds: 30,
      max_retries: 3,
      confidence_threshold: 70,
    });
  };

  // Handle add new
  const handleAddNew = () => {
    setShowAddForm(true);
    setEditingConfig(null);
    setFormData({
      name: '',
      description: '',
      enabled: false,
      ai_provider: 'gemini',
      ai_model: 'gemini-2.5-flash',
      min_ocr_confidence: 70,
      max_text_length: 5000,
      auto_trigger: true,
      validate_before_apply: true,
      fallback_to_manual: true,
      timeout_seconds: 30,
      max_retries: 3,
      confidence_threshold: 70,
    });
  };

  // Handle select/deselect
  const handleSelectToggle = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectedIds.size === configs.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(configs.map(c => c.id)));
    }
  };

  // Handle bulk delete
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    // Check if trying to delete active config
    if (activeConfigId && selectedIds.has(activeConfigId)) {
      toast.error('Không thể xóa cấu hình đang active');
      return;
    }

    const count = selectedIds.size;
    if (!confirm(`Bạn có chắc chắn muốn xóa ${count} cấu hình?`)) return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of selectedIds) {
        try {
          const result = await aiMappingConfigService.deleteConfig(id);
          if (result.success) {
            successCount++;
          } else {
            errorCount++;
          }
        } catch (error) {
          errorCount++;
          console.error(`Failed to delete config ${id}:`, error);
        }
      }

      if (successCount > 0) {
        toast.success(`Đã xóa ${successCount} cấu hình`);
      }
      if (errorCount > 0) {
        toast.error(`Lỗi khi xóa ${errorCount} cấu hình`);
      }

      setSelectedIds(new Set());
      await loadConfigs();
      onConfigChange?.();
    } catch (error) {
      console.error('Bulk delete failed:', error);
      toast.error('Lỗi khi xóa hàng loạt');
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <RefreshCw className="h-8 w-8 mx-auto mb-4 animate-spin text-muted-foreground" />
        <p className="text-muted-foreground">Đang tải cấu hình AI Mapping...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header với button Thêm và Xóa */}
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">
          {configs.length} cấu hình
        </p>
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <Button
              onClick={handleBulkDelete}
              variant="destructive"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Xóa {selectedIds.size} mục
            </Button>
          )}
          <Button
            onClick={handleAddNew}
            size="sm"
            className="min-h-[44px] md:min-h-[40px]"
          >
            <Plus className="h-4 w-4 mr-2" />
            Thêm cấu hình
          </Button>
        </div>
      </div>

      {/* Bulk selection toolbar */}
      {configs.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={selectedIds.size === configs.length && configs.length > 0}
            onChange={handleSelectAll}
            className="h-4 w-4 rounded border-gray-300"
          />
          <span className="text-muted-foreground">
            {selectedIds.size > 0
              ? `Đã chọn ${selectedIds.size} / ${configs.length}`
              : 'Chọn tất cả'}
          </span>
        </div>
      )}

      {/* Configs List */}
      <div className="space-y-2">
        {configs.map((config) => (
          <Card
            key={config.id}
            className={`transition-all ${
              config.enabled
                ? 'ring-2 ring-blue-500 bg-blue-50/50 dark:bg-blue-950/50'
                : ''
            }`}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                {/* Checkbox */}
                <input
                  type="checkbox"
                  checked={selectedIds.has(config.id)}
                  onChange={() => handleSelectToggle(config.id)}
                  disabled={config.enabled}
                  className="h-4 w-4 rounded border-gray-300"
                />

                <div className="flex items-center justify-between flex-1">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold">{config.name}</h4>
                      {config.enabled && (
                        <Badge variant="default" className="bg-blue-600">
                          <Check className="h-3 w-3 mr-1" />
                          Đang dùng
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {config.description || 'Không có mô tả'}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span>AI: {config.ai_provider} • {config.ai_model}</span>
                      <span>OCR ≥ {config.min_ocr_confidence}%</span>
                      <span>Timeout: {config.timeout_seconds}s</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                  {!config.enabled && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleActivate(config.id)}
                      className="min-h-[40px] md:min-h-[32px]"
                    >
                      Kích hoạt
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(config)}
                    className="min-h-[40px] md:min-h-[32px]"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>

                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(config.id)}
                    disabled={config.enabled}
                    className="min-h-[40px] md:min-h-[32px]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {configs.length === 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Chưa có cấu hình AI Mapping. Thêm cấu hình đầu tiên để bắt đầu.
          </AlertDescription>
        </Alert>
      )}

      {/* Edit Form */}
      {(editingConfig || showAddForm) && (
        <Card className="border-2 border-blue-500">
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Bot className="h-5 w-5" />
              {editingConfig ? 'Chỉnh sửa cấu hình' : 'Thêm cấu hình mới'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Name */}
              <div>
                <Label htmlFor="config-name">Tên cấu hình *</Label>
                <Input
                  id="config-name"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="VD: Default AI Mapping"
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              {/* Description */}
              <div>
                <Label htmlFor="config-desc">Mô tả</Label>
                <Input
                  id="config-desc"
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Mô tả ngắn gọn"
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              {/* AI Provider */}
              <div>
                <Label htmlFor="config-provider">AI Provider *</Label>
                <Select
                  value={formData.ai_provider || 'gemini'}
                  onValueChange={(value) => setFormData({ ...formData, ai_provider: value })}
                >
                  <SelectTrigger className="min-h-[44px] md:min-h-[40px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gemini">Google Gemini</SelectItem>
                    <SelectItem value="openai">OpenAI</SelectItem>
                    <SelectItem value="anthropic">Claude</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* AI Model */}
              <div>
                <Label htmlFor="config-model">AI Model *</Label>
                <Input
                  id="config-model"
                  value={formData.ai_model || ''}
                  onChange={(e) => setFormData({ ...formData, ai_model: e.target.value })}
                  placeholder="VD: gemini-2.5-flash"
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              {/* Min OCR Confidence */}
              <div>
                <Label htmlFor="config-ocr-conf">OCR Confidence tối thiểu (%)</Label>
                <Input
                  id="config-ocr-conf"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.min_ocr_confidence || 70}
                  onChange={(e) => setFormData({ ...formData, min_ocr_confidence: parseInt(e.target.value) })}
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              {/* Max Text Length */}
              <div>
                <Label htmlFor="config-max-text">Độ dài text tối đa (chars)</Label>
                <Input
                  id="config-max-text"
                  type="number"
                  value={formData.max_text_length || 5000}
                  onChange={(e) => setFormData({ ...formData, max_text_length: parseInt(e.target.value) })}
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              {/* Timeout */}
              <div>
                <Label htmlFor="config-timeout">Timeout (giây)</Label>
                <Input
                  id="config-timeout"
                  type="number"
                  value={formData.timeout_seconds || 30}
                  onChange={(e) => setFormData({ ...formData, timeout_seconds: parseInt(e.target.value) })}
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              {/* Max Retries */}
              <div>
                <Label htmlFor="config-retries">Max Retries</Label>
                <Input
                  id="config-retries"
                  type="number"
                  value={formData.max_retries || 3}
                  onChange={(e) => setFormData({ ...formData, max_retries: parseInt(e.target.value) })}
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              {/* Confidence Threshold */}
              <div>
                <Label htmlFor="config-ai-conf">AI Confidence Threshold (%)</Label>
                <Input
                  id="config-ai-conf"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.confidence_threshold || 70}
                  onChange={(e) => setFormData({ ...formData, confidence_threshold: parseInt(e.target.value) })}
                  className="min-h-[44px] md:min-h-[40px]"
                />
              </div>

              {/* Switches */}
              <div className="md:col-span-2 space-y-3">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="config-auto-trigger"
                    checked={formData.auto_trigger || false}
                    onCheckedChange={(checked) => setFormData({ ...formData, auto_trigger: checked })}
                  />
                  <Label htmlFor="config-auto-trigger" className="cursor-pointer">
                    Auto-trigger sau OCR
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="config-validate"
                    checked={formData.validate_before_apply || false}
                    onCheckedChange={(checked) => setFormData({ ...formData, validate_before_apply: checked })}
                  />
                  <Label htmlFor="config-validate" className="cursor-pointer">
                    User review trước khi apply
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="config-fallback"
                    checked={formData.fallback_to_manual || false}
                    onCheckedChange={(checked) => setFormData({ ...formData, fallback_to_manual: checked })}
                  />
                  <Label htmlFor="config-fallback" className="cursor-pointer">
                    Fallback về manual nếu fail
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="config-enabled"
                    checked={formData.enabled || false}
                    onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                  />
                  <Label htmlFor="config-enabled" className="cursor-pointer font-semibold">
                    Kích hoạt cấu hình này
                  </Label>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex gap-2 mt-6">
              <Button
                onClick={handleSave}
                className="min-h-[44px] md:min-h-[40px]"
              >
                <Save className="h-4 w-4 mr-2" />
                {editingConfig ? 'Cập nhật' : 'Tạo mới'}
              </Button>
              <Button
                onClick={handleCancelEdit}
                variant="outline"
                className="min-h-[44px] md:min-h-[40px]"
              >
                <X className="h-4 w-4 mr-2" />
                Hủy
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
