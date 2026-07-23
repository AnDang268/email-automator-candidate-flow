import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  Settings,
  Mail,
  Power,
  Trash2,
  Edit,
  TestTube,
} from "lucide-react";
import { EmailConfigService } from "@/services/emailConfigService";
import { EmailConfig } from "@/types/emailConfig";
import { EmailConfigForm } from "@/components/email-config/EmailConfigForm";
import { EmailConfigTestDialog } from "@/components/email-config/EmailConfigTestDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const EmailConfiguration = () => {
  const [configs, setConfigs] = useState<EmailConfig[]>([]);
  const [activeConfig, setActiveConfig] = useState<EmailConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<EmailConfig | null>(null);
  const [testDialogConfig, setTestDialogConfig] = useState<EmailConfig | null>(
    null,
  );
  const { toast } = useToast();

  const loadConfigs = useCallback(async () => {
    try {
      setLoading(true);
      const [allConfigs, active] = await Promise.all([
        EmailConfigService.getAllConfigs(),
        EmailConfigService.getActiveConfig(),
      ]);
      setConfigs(allConfigs);
      setActiveConfig(active);
    } catch (error) {
      console.error("Error loading configs:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải cấu hình email",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  const handleSwitchConfig = async (configId: string) => {
    try {
      await EmailConfigService.switchActiveConfig(configId);
      await loadConfigs();
      toast({
        title: "Thành công",
        description: "Đã chuyển đổi cấu hình email",
      });
    } catch (error) {
      console.error("Error switching config:", error);
      toast({
        title: "Lỗi",
        description: "Không thể chuyển đổi cấu hình email",
        variant: "destructive",
      });
    }
  };

  const handleDeleteConfig = async (configId: string) => {
    try {
      await EmailConfigService.deleteConfig(configId);
      await loadConfigs();
      toast({
        title: "Thành công",
        description: "Đã xóa cấu hình email",
      });
    } catch (error) {
      console.error("Error deleting config:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa cấu hình email",
        variant: "destructive",
      });
    }
  };

  const handleFormSuccess = () => {
    setIsFormOpen(false);
    setEditingConfig(null);
    loadConfigs();
  };

  const getMethodBadge = (method: string) => {
    return method === "N8N" ? (
      <Badge variant="secondary">N8N Webhook</Badge>
    ) : (
      <Badge variant="default">Direct SMTP</Badge>
    );
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <Badge variant="default" className="bg-green-500">
        <Power className="w-3 h-3 mr-1" />
        Đang hoạt động
      </Badge>
    ) : (
      <Badge variant="outline">Không hoạt động</Badge>
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto max-w-[1170px] p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Đang tải cấu hình email...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-[1170px] p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Cấu hình Email</h1>
          <p className="text-muted-foreground">
            Quản lý cấu hình gửi email tự động cho hệ thống
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Thêm cấu hình
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingConfig ? "Chỉnh sửa cấu hình" : "Thêm cấu hình mới"}
              </DialogTitle>
              <DialogDescription>
                {editingConfig
                  ? "Cập nhật thông tin cấu hình email"
                  : "Tạo cấu hình email mới cho hệ thống"}
              </DialogDescription>
            </DialogHeader>
            <EmailConfigForm
              config={editingConfig}
              onSuccess={handleFormSuccess}
              onCancel={() => {
                setIsFormOpen(false);
                setEditingConfig(null);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Active Configuration Summary */}
      {activeConfig && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="flex items-center text-green-800">
              <Mail className="w-5 h-5 mr-2" />
              Cấu hình đang hoạt động
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-green-900">
                  {activeConfig.config_name}
                </h3>
                <p className="text-green-700">
                  {activeConfig.email_method === "N8N"
                    ? "Sử dụng N8N Webhook để gửi email"
                    : `Gửi trực tiếp qua SMTP: ${activeConfig.smtp_host}`}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                {getMethodBadge(activeConfig.email_method)}
                {getStatusBadge(activeConfig.is_active)}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Configuration List */}
      <div className="grid gap-4">
        {configs.map((config) => (
          <Card
            key={config.id}
            className={config.is_active ? "border-green-200" : ""}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <Settings className="w-5 h-5 mr-2" />
                    {config.config_name}
                  </CardTitle>
                  <CardDescription>{config.description}</CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  {getMethodBadge(config.email_method)}
                  {getStatusBadge(config.is_active)}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Configuration Details */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Phương thức:</span>
                    <span className="ml-2">{config.email_method}</span>
                  </div>
                  {config.email_method === "DIRECT" && (
                    <>
                      <div>
                        <span className="font-medium">SMTP Host:</span>
                        <span className="ml-2">{config.smtp_host}</span>
                      </div>
                      <div>
                        <span className="font-medium">Port:</span>
                        <span className="ml-2">{config.smtp_port}</span>
                      </div>
                      <div>
                        <span className="font-medium">From Email:</span>
                        <span className="ml-2">{config.smtp_from_email}</span>
                      </div>
                    </>
                  )}
                  <div>
                    <span className="font-medium">Tạo lúc:</span>
                    <span className="ml-2">
                      {new Date(config.created_at).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 pt-4 border-t">
                  {!config.is_active && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSwitchConfig(config.id)}
                    >
                      <Power className="w-4 h-4 mr-2" />
                      Kích hoạt
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingConfig(config);
                      setIsFormOpen(true);
                    }}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Chỉnh sửa
                  </Button>

                  {config.email_method === "DIRECT" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setTestDialogConfig(config)}
                    >
                      <TestTube className="w-4 h-4 mr-2" />
                      Test
                    </Button>
                  )}

                  {!config.is_active && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Xóa
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Xác nhận xóa cấu hình
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Bạn có chắc chắn muốn xóa cấu hình "
                            {config.config_name}"? Hành động này không thể hoàn
                            tác.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Hủy bỏ</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteConfig(config.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Xóa cấu hình
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Test Dialog */}
      {testDialogConfig && (
        <EmailConfigTestDialog
          config={testDialogConfig}
          open={!!testDialogConfig}
          onClose={() => setTestDialogConfig(null)}
        />
      )}

      {/* Empty State */}
      {configs.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Mail className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">
              Chưa có cấu hình email
            </h3>
            <p className="text-muted-foreground mb-4">
              Tạo cấu hình email đầu tiên để bắt đầu gửi email tự động
            </p>
            <Button onClick={() => setIsFormOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Thêm cấu hình đầu tiên
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
