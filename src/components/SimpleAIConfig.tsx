/**
 * Simple AI Configuration Component
 * Fallback component for testing purposes
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Brain, Settings, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function SimpleAIConfig() {
  const { toast } = useToast();
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiEnabled, setGeminiEnabled] = useState(false);

  const handleSave = () => {
    toast({
      title: 'Cấu hình đã lưu',
      description: 'Cấu hình AI đã được lưu thành công',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <Brain className="h-8 w-8 text-blue-600" />
        <div>
          <h2 className="text-2xl font-bold">Cấu hình AI</h2>
          <p className="text-gray-600">Quản lý cấu hình AI cho hệ thống</p>
        </div>
      </div>

      {/* Gemini Provider */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <Brain className="h-5 w-5" />
                <span>Google Gemini</span>
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                AI model từ Google cho generation và analysis
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant={geminiEnabled ? "default" : "secondary"}>
                {geminiEnabled ? "Hoạt động" : "Tắt"}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="gemini_key">API Key</Label>
              <Input
                id="gemini_key"
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Nhập Gemini API key"
              />
            </div>
            <div>
              <Label htmlFor="gemini_model">Model</Label>
              <Input
                id="gemini_model"
                value="gemini-pro"
                readOnly
                className="bg-gray-50"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center space-x-2">
              <Switch
                id="gemini_enabled"
                checked={geminiEnabled}
                onCheckedChange={setGeminiEnabled}
              />
              <Label htmlFor="gemini_enabled">Kích hoạt Gemini</Label>
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" size="sm">
                Kiểm tra kết nối
              </Button>
              <Button onClick={handleSave} size="sm">
                <Settings className="w-4 h-4 mr-2" />
                Lưu cấu hình
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* System Status */}
      <Card>
        <CardHeader>
          <CardTitle>Trạng thái hệ thống AI</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">1</div>
              <div className="text-sm text-gray-600">Tổng providers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {geminiEnabled ? 1 : 0}
              </div>
              <div className="text-sm text-gray-600">Đang hoạt động</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center">
                {geminiEnabled && geminiKey ? (
                  <CheckCircle className="h-6 w-6 text-green-500" />
                ) : (
                  <span className="text-gray-400">Chưa cấu hình</span>
                )}
              </div>
              <div className="text-sm text-gray-600">Trạng thái</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tính năng AI khả dụng</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <Badge 
              variant={geminiEnabled && geminiKey ? "default" : "secondary"}
              className="justify-center"
            >
              Smart Email Composer
            </Badge>
            <Badge 
              variant={geminiEnabled && geminiKey ? "default" : "secondary"}
              className="justify-center"
            >
              ShareLink Processor
            </Badge>
            <Badge 
              variant={geminiEnabled && geminiKey ? "default" : "secondary"}
              className="justify-center"
            >
              CV Parser
            </Badge>
            <Badge 
              variant={geminiEnabled && geminiKey ? "default" : "secondary"}
              className="justify-center"
            >
              Document Analysis
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}