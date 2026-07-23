/**
 * Contract Settings Dialog
 * Dynamic configuration management for contract system
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  Settings,
  Mail,
  Calendar,
  Database,
  Building,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ContractConfigService, {
  ContractTypeOption,
  StatusOption,
  DepartmentOption,
  AlertRule,
  EmailNotificationConfig,
} from "@/services/contractConfigService";

interface ContractSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfigsUpdated?: () => void;
}

export const ContractSettingsDialog = ({
  open,
  onOpenChange,
  onConfigsUpdated,
}: ContractSettingsDialogProps) => {
  const { toast } = useToast();

  // State
  const [activeTab, setActiveTab] = useState("types");
  const [loading, setLoading] = useState(false);

  // Configuration states
  const [contractTypes, setContractTypes] = useState<ContractTypeOption[]>([]);
  const [statuses, setStatuses] = useState<StatusOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [alertRules, setAlertRules] = useState<AlertRule[]>([]);
  const [emailConfigs, setEmailConfigs] = useState<EmailNotificationConfig[]>(
    [],
  );

  // Form states
  const [editingType, setEditingType] = useState<ContractTypeOption | null>(
    null,
  );
  const [editingDepartment, setEditingDepartment] =
    useState<DepartmentOption | null>(null);
  const [editingAlert, setEditingAlert] = useState<AlertRule | null>(null);

  // Load all configurations
  const loadConfigurations = async () => {
    try {
      setLoading(true);

      const [types, statusList, depts, alerts, emails] = await Promise.all([
        ContractConfigService.getContractTypes(),
        ContractConfigService.getStatusOptions(),
        ContractConfigService.getDepartments(),
        ContractConfigService.getAlertRules(),
        ContractConfigService.getEmailConfigs(),
      ]);

      setContractTypes(types);
      setStatuses(statusList);
      setDepartments(depts);
      setAlertRules(alerts);
      setEmailConfigs(emails);
    } catch (error) {
      console.error("Error loading configurations:", error);
      toast({
        title: "Lỗi tải cấu hình",
        description: "Không thể tải cấu hình hệ thống",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadConfigurations();
    }
  }, [open]);

  // Save contract type
  const saveContractType = async (type: ContractTypeOption) => {
    try {
      const updatedTypes = contractTypes.map((t) =>
        t.value === type.value ? type : t,
      );
      if (!contractTypes.find((t) => t.value === type.value)) {
        updatedTypes.push(type);
      }

      await ContractConfigService.saveContractTypes(updatedTypes);
      setContractTypes(updatedTypes);
      setEditingType(null);

      toast({
        title: "Đã lưu",
        description: "Loại hợp đồng đã được cập nhật",
      });

      onConfigsUpdated?.();
    } catch (error) {
      console.error("Error saving contract type:", error);
      toast({
        title: "Lỗi lưu",
        description: "Không thể lưu loại hợp đồng",
        variant: "destructive",
      });
    }
  };

  // Save department
  const saveDepartment = async (dept: DepartmentOption) => {
    try {
      const updatedDepts = departments.map((d) =>
        d.code === dept.code ? dept : d,
      );
      if (!departments.find((d) => d.code === dept.code)) {
        updatedDepts.push(dept);
      }

      await ContractConfigService.saveDepartments(updatedDepts);
      setDepartments(updatedDepts);
      setEditingDepartment(null);

      toast({
        title: "Đã lưu",
        description: "Bộ phận đã được cập nhật",
      });

      onConfigsUpdated?.();
    } catch (error) {
      console.error("Error saving department:", error);
      toast({
        title: "Lỗi lưu",
        description: "Không thể lưu bộ phận",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Cài đặt Hệ thống Hợp đồng
          </DialogTitle>
          <DialogDescription>
            Quản lý tất cả các cấu hình động cho hệ thống quản lý hợp đồng
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="types" className="text-xs sm:text-sm">
              <FileText className="h-4 w-4 mr-1" />
              Loại HĐ
            </TabsTrigger>
            <TabsTrigger value="departments" className="text-xs sm:text-sm">
              <Building className="h-4 w-4 mr-1" />
              Bộ phận
            </TabsTrigger>
            <TabsTrigger value="alerts" className="text-xs sm:text-sm">
              <AlertTriangle className="h-4 w-4 mr-1" />
              Cảnh báo
            </TabsTrigger>
            <TabsTrigger value="email" className="text-xs sm:text-sm">
              <Mail className="h-4 w-4 mr-1" />
              Email
            </TabsTrigger>
            <TabsTrigger value="sync" className="text-xs sm:text-sm">
              <Database className="h-4 w-4 mr-1" />
              Tích hợp
            </TabsTrigger>
          </TabsList>

          {/* Contract Types Tab */}
          <TabsContent value="types" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Quản lý Loại Hợp đồng</CardTitle>
                <CardDescription>
                  Cấu hình các loại hợp đồng có thể tạo trong hệ thống
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Button
                    onClick={() =>
                      setEditingType({
                        value: "",
                        label: "",
                        icon: "📄",
                        color: "bg-gray-100 text-gray-800",
                        active: true,
                        sort_order: contractTypes.length + 1,
                      })
                    }
                    className="mb-4"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm Loại Hợp đồng
                  </Button>

                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Mã</TableHead>
                          <TableHead>Tên</TableHead>
                          <TableHead>Icon</TableHead>
                          <TableHead>Màu</TableHead>
                          <TableHead>Trạng thái</TableHead>
                          <TableHead>Thao tác</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {contractTypes.map((type) => (
                          <TableRow key={type.value}>
                            <TableCell className="font-mono">
                              {type.value}
                            </TableCell>
                            <TableCell>{type.label}</TableCell>
                            <TableCell>{type.icon}</TableCell>
                            <TableCell>
                              <Badge className={type.color}>Demo</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={type.active ? "default" : "secondary"}
                              >
                                {type.active ? "Hoạt động" : "Tạm dừng"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingType(type)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Departments Tab */}
          <TabsContent value="departments" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Quản lý Bộ phận</CardTitle>
                <CardDescription>
                  Cấu hình các bộ phận và người quản lý email notifications
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Button
                    onClick={() =>
                      setEditingDepartment({
                        code: "",
                        name: "",
                        manager_email: "",
                        active: true,
                        sort_order: departments.length + 1,
                      })
                    }
                    className="mb-4"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm Bộ phận
                  </Button>

                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Mã</TableHead>
                          <TableHead>Tên</TableHead>
                          <TableHead>Email Quản lý</TableHead>
                          <TableHead>Trạng thái</TableHead>
                          <TableHead>Thao tác</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {departments.map((dept) => (
                          <TableRow key={dept.code}>
                            <TableCell className="font-mono">
                              {dept.code}
                            </TableCell>
                            <TableCell>{dept.name}</TableCell>
                            <TableCell>{dept.manager_email}</TableCell>
                            <TableCell>
                              <Badge
                                variant={dept.active ? "default" : "secondary"}
                              >
                                {dept.active ? "Hoạt động" : "Tạm dừng"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingDepartment(dept)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Alert Rules Tab */}
          <TabsContent value="alerts" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Quy tắc Cảnh báo</CardTitle>
                <CardDescription>
                  Cấu hình các quy tắc cảnh báo hết hạn hợp đồng
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-4" />
                  <p>Tính năng cảnh báo đang được phát triển...</p>
                  <p className="text-sm">
                    Sẽ bao gồm: Email alerts, Calendar integration, Workflow
                    automation
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Templates Tab */}
          <TabsContent value="email" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Mẫu Email</CardTitle>
                <CardDescription>
                  Cấu hình các mẫu email cho notifications
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Mail className="h-12 w-12 mx-auto mb-4" />
                  <p>Cấu hình email templates đang được phát triển...</p>
                  <p className="text-sm">
                    Sẽ bao gồm: Contract expiry, Renewal reminders, Status
                    changes
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Integration Tab */}
          <TabsContent value="sync" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Tích hợp Hệ thống</CardTitle>
                <CardDescription>
                  Google Sheets sync, Calendar integration, External APIs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Database className="h-12 w-12 mx-auto mb-4" />
                  <p>Tích hợp hệ thống đang được phát triển...</p>
                  <p className="text-sm">
                    Sẽ bao gồm: Google Sheets bidirectional sync, Calendar APIs,
                    Webhook configurations
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Type Dialog */}
        {editingType && (
          <Dialog
            open={!!editingType}
            onOpenChange={() => setEditingType(null)}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingType.value ? "Sửa" : "Thêm"} Loại Hợp đồng
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="type_value">Mã loại *</Label>
                  <Input
                    id="type_value"
                    value={editingType.value}
                    onChange={(e) =>
                      setEditingType((prev) =>
                        prev
                          ? { ...prev, value: e.target.value.toUpperCase() }
                          : null,
                      )
                    }
                    placeholder="VD: PURCHASE"
                  />
                </div>
                <div>
                  <Label htmlFor="type_label">Tên hiển thị *</Label>
                  <Input
                    id="type_label"
                    value={editingType.label}
                    onChange={(e) =>
                      setEditingType((prev) =>
                        prev ? { ...prev, label: e.target.value } : null,
                      )
                    }
                    placeholder="VD: Mua sắm"
                  />
                </div>
                <div>
                  <Label htmlFor="type_icon">Icon</Label>
                  <Input
                    id="type_icon"
                    value={editingType.icon}
                    onChange={(e) =>
                      setEditingType((prev) =>
                        prev ? { ...prev, icon: e.target.value } : null,
                      )
                    }
                    placeholder="VD: 🛒"
                  />
                </div>
                <div>
                  <Label htmlFor="type_color">CSS Class màu</Label>
                  <Input
                    id="type_color"
                    value={editingType.color}
                    onChange={(e) =>
                      setEditingType((prev) =>
                        prev ? { ...prev, color: e.target.value } : null,
                      )
                    }
                    placeholder="VD: bg-blue-100 text-blue-800"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => editingType && saveContractType(editingType)}
                    disabled={!editingType.value || !editingType.label}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Lưu
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setEditingType(null)}
                  >
                    Hủy
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Edit Department Dialog */}
        {editingDepartment && (
          <Dialog
            open={!!editingDepartment}
            onOpenChange={() => setEditingDepartment(null)}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingDepartment.code ? "Sửa" : "Thêm"} Bộ phận
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="dept_code">Mã bộ phận *</Label>
                  <Input
                    id="dept_code"
                    value={editingDepartment.code}
                    onChange={(e) =>
                      setEditingDepartment((prev) =>
                        prev
                          ? { ...prev, code: e.target.value.toUpperCase() }
                          : null,
                      )
                    }
                    placeholder="VD: IT"
                  />
                </div>
                <div>
                  <Label htmlFor="dept_name">Tên bộ phận *</Label>
                  <Input
                    id="dept_name"
                    value={editingDepartment.name}
                    onChange={(e) =>
                      setEditingDepartment((prev) =>
                        prev ? { ...prev, name: e.target.value } : null,
                      )
                    }
                    placeholder="VD: Information Technology"
                  />
                </div>
                <div>
                  <Label htmlFor="dept_email">Email quản lý</Label>
                  <Input
                    id="dept_email"
                    type="email"
                    value={editingDepartment.manager_email}
                    onChange={(e) =>
                      setEditingDepartment((prev) =>
                        prev
                          ? { ...prev, manager_email: e.target.value }
                          : null,
                      )
                    }
                    placeholder="VD: it.manager@company.com"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() =>
                      editingDepartment && saveDepartment(editingDepartment)
                    }
                    disabled={
                      !editingDepartment.code || !editingDepartment.name
                    }
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Lưu
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setEditingDepartment(null)}
                  >
                    Hủy
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  );
};
