/**
 * 🗄️ Database Setup Helper
 * 
 * Component để hướng dẫn user setup database khi migrations chưa chạy
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  Database,
  AlertTriangle,
  Terminal,
  CheckCircle,
  Copy,
  ExternalLink,
  Info,
  Settings
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface DatabaseSetupHelperProps {
  tableName: string;
  error: string;
  onRetry: () => void;
}

export function DatabaseSetupHelper({ tableName, error, onRetry }: DatabaseSetupHelperProps) {
  const { toast } = useToast();
  const [showInstructions, setShowInstructions] = useState(false);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Đã copy!",
        description: "Command đã được copy vào clipboard",
      });
    } catch (error) {
      toast({
        title: "Lỗi copy",
        description: "Không thể copy command, vui lòng copy thủ công",
        variant: "destructive"
      });
    }
  };

  const migrationCommands = [
    {
      title: "1. Kết nối với Supabase",
      command: "npx supabase login",
      description: "Đăng nhập vào Supabase CLI"
    },
    {
      title: "2. Link project",
      command: "npx supabase link --project-ref gfsokdunlgahmjdarwaf",
      description: "Link project với database"
    },
    {
      title: "3. Push migrations",
      command: "npx supabase db push",
      description: "Áp dụng tất cả migrations vào database"
    },
    {
      title: "4. Verify setup",
      command: "npx supabase db describe",
      description: "Kiểm tra database schema"
    }
  ];

  return (
    <div className="space-y-4">
      {/* Error Alert */}
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <div>
              <strong>Database Setup Required</strong>
            </div>
            <div className="text-sm">
              Bảng <code className="bg-destructive/20 px-1 py-0.5 rounded">{tableName}</code> chưa được tạo trong database.
            </div>
            <div className="text-xs text-muted-foreground">
              Error: {error}
            </div>
          </div>
        </AlertDescription>
      </Alert>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Database className="h-5 w-5 text-blue-600" />
            Database Setup Required
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Database migrations cần được chạy để tạo các bảng cần thiết.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowInstructions(!showInstructions)}
              >
                <Terminal className="h-4 w-4 mr-2" />
                {showInstructions ? 'Ẩn' : 'Hiện'} hướng dẫn
              </Button>
              <Button
                onClick={onRetry}
                size="sm"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Thử lại
              </Button>
            </div>
          </div>

          {/* Migration Instructions */}
          {showInstructions && (
            <div className="space-y-4 border-t pt-4">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-blue-600" />
                <span className="font-medium">Hướng dẫn Setup Database:</span>
              </div>
              
              <div className="space-y-3">
                {migrationCommands.map((cmd, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {cmd.title}
                      </Badge>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="flex items-center justify-between">
                        <code className="text-sm font-mono">{cmd.command}</code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(cmd.command)}
                          className="h-6 px-2"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {cmd.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <Alert>
                <Settings className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <div className="font-medium">Alternative Setup:</div>
                    <div className="text-sm">
                      Nếu bạn không có quyền truy cập Supabase CLI, hãy liên hệ admin để chạy migrations.
                      Hoặc truy cập{' '}
                      <a 
                        href="https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline inline-flex items-center gap-1"
                      >
                        Supabase Dashboard
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {' '}để chạy SQL migrations thủ công.
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status Information */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between text-sm">
            <div className="text-muted-foreground">
              Migration Status: <Badge variant="destructive">Not Applied</Badge>
            </div>
            <div className="text-muted-foreground">
              Required Table: <code>{tableName}</code>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default DatabaseSetupHelper;