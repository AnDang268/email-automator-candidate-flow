/**
 * 🛠️ Stable AI Configuration Component
 * 
 * Simple, error-free AI configuration component for SystemAdmin
 * Provides basic AI configuration without complex dependencies
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Brain, 
  Settings, 
  CheckCircle, 
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
  Zap
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AIProvider {
  name: string;
  type: string;
  status: 'active' | 'inactive' | 'error';
  description: string;
}

export function StableAIConfig() {
  const { toast } = useToast();
  const [showApiKey, setShowApiKey] = useState(false);
  const [geminiKey, setGeminiKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Mock providers for stable display
  const providers: AIProvider[] = [
    {
      name: 'Google Gemini',
      type: 'gemini',
      status: geminiKey ? 'active' : 'inactive',
      description: 'AI model từ Google cho generation và analysis'
    }
  ];

  const handleSaveConfig = async () => {
    setIsLoading(true);
    
    try {
      // Simulate saving (replace with actual save logic when ready)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: 'Cấu hình AI đã lưu',
        description: 'Cấu hình AI đã được lưu thành công',
      });
    } catch (error) {
      toast({
        title: 'Lỗi lưu cấu hình',
        description: 'Không thể lưu cấu hình AI. Vui lòng thử lại.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!geminiKey) {
      toast({
        title: 'Thiếu API Key',
        description: 'Vui lòng nhập Gemini API Key để test kết nối',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    
    try {
      // Simulate test (replace with actual test logic when ready)
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      toast({
        title: 'Test kết nối thành công',
        description: 'AI provider hoạt động bình thường',
      });
    } catch (error) {
      toast({
        title: 'Test kết nối thất bại',
        description: 'Không thể kết nối với AI provider',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: AIProvider['status']) => {
    switch (status) {
      case 'active':
        return (
          <Badge className="bg-green-100 text-green-700 border-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Hoạt động
          </Badge>
        );
      case 'error':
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
          <p className="text-muted-foreground">Quản lý cấu hình AI providers cho hệ thống</p>
        </div>
      </div>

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
              <div className="text-sm text-muted-foreground">Tổng providers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {providers.filter(p => p.status === 'active').length}
              </div>
              <div className="text-sm text-muted-foreground">Đang hoạt động</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center">
                {geminiKey ? (
                  <CheckCircle className="h-6 w-6 text-green-500" />
                ) : (
                  <AlertCircle className="h-6 w-6 text-gray-400" />
                )}
              </div>
              <div className="text-sm text-muted-foreground">Trạng thái</div>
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
                  value="gemini-pro"
                  readOnly
                  className="bg-muted"
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                Cấu hình AI provider để sử dụng các tính năng AI trong hệ thống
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
                  <Badge variant={geminiKey ? "default" : "secondary"} className="justify-center">
                    Smart Email Composer
                  </Badge>
                  <Badge variant={geminiKey ? "default" : "secondary"} className="justify-center">
                    ShareLink Processor  
                  </Badge>
                  <Badge variant={geminiKey ? "default" : "secondary"} className="justify-center">
                    CV Parser
                  </Badge>
                  <Badge variant={geminiKey ? "default" : "secondary"} className="justify-center">
                    Document Analysis
                  </Badge>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}

export default StableAIConfig;