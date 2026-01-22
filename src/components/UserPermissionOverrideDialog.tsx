import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus,
  Trash2,
  Shield,
  Clock,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  X,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface UserPermissionOverride {
  permission_code: string;
  permission_name: string;
  permission_path: string;
  granted: boolean;
  granted_by_email: string;
  granted_at: string;
  expires_at: string | null;
  reason: string | null;
  is_expired: boolean;
}

interface Permission {
  id: string;
  code: string;
  name: string;
  path: string;
  module: string;
  level: number;
}

interface UserPermissionOverrideDialogProps {
  userId: string;
  userEmail: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPermissionsChanged?: () => void;
}

export const UserPermissionOverrideDialog: React.FC<UserPermissionOverrideDialogProps> = ({
  userId,
  userEmail,
  open,
  onOpenChange,
  onPermissionsChanged,
}) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [overrides, setOverrides] = useState<UserPermissionOverride[]>([]);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [filteredPermissions, setFilteredPermissions] = useState<Permission[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("all");

  // Form state for adding new permission
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState("");
  const [grantPermission, setGrantPermission] = useState(true);
  const [reason, setReason] = useState("");
  const [expiryDays, setExpiryDays] = useState<string>("");

  // Load user permission overrides
  const loadOverrides = async () => {
    try {
      setLoading(true);
      console.log("🔍 Loading overrides for user:", userId);

      const { data, error } = await supabase.rpc("get_user_permission_overrides", {
        p_user_id: userId,
      });

      if (error) {
        console.error("❌ RPC Error:", error);
        throw error;
      }

      console.log("✅ Overrides loaded:", data);
      setOverrides(data || []);
    } catch (error: any) {
      console.error("Error loading permission overrides:", error);
      toast({
        title: "Lỗi",
        description: error.message || error.details || "Không thể tải danh sách quyền cá nhân",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Load all available permissions
  const loadAllPermissions = async () => {
    try {
      const { data, error } = await supabase.rpc("get_all_permissions_list");

      if (error) throw error;

      setAllPermissions(
        (data || []).map((p: any) => ({
          ...p,
          // Fix for permissions with missing module (like mobile_scanner if not updated in DB)
          module: p.module || (p.code === 'mobile_scanner' ? 'mobile_scanner' : 'system')
        }))
      );
      setFilteredPermissions(data || []);
    } catch (error) {
      console.error("Error loading permissions:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách permissions",
        variant: "destructive",
      });
    }
  };

  // Filter permissions based on search and module
  useEffect(() => {
    let filtered = allPermissions;

    // Filter by module
    if (selectedModule !== "all") {
      filtered = filtered.filter((p) => p.module === selectedModule);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.path.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredPermissions(filtered);
  }, [searchQuery, selectedModule, allPermissions]);

  // Get unique modules
  const modules = Array.from(new Set(allPermissions.map((p) => p.module))).sort();

  useEffect(() => {
    if (open) {
      loadOverrides();
      loadAllPermissions();
    }
  }, [open, userId]);

  // Grant or revoke permission
  const handleGrantPermission = async () => {
    if (!selectedPermission) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn permission",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      // Calculate expiry date if specified
      let expiresAt = null;
      if (expiryDays) {
        const days = parseInt(expiryDays);
        if (!isNaN(days) && days > 0) {
          const expiry = new Date();
          expiry.setDate(expiry.getDate() + days);
          expiresAt = expiry.toISOString();
        }
      }

      const { data, error } = await supabase.rpc("grant_user_permission", {
        p_user_id: userId,
        p_permission_code: selectedPermission,
        p_granted: grantPermission,
        p_reason: reason || null,
        p_expires_at: expiresAt,
      });

      if (error) {
        console.error("RPC Error Details:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        throw error;
      }

      if (data && data.length > 0 && data[0].success) {
        toast({
          title: "Thành công",
          description: data[0].message,
        });

        // Reset form
        setSelectedPermission("");
        setReason("");
        setExpiryDays("");
        setShowAddForm(false);

        // Reload data
        await loadOverrides();

        // Notify parent to refresh
        if (onPermissionsChanged) {
          onPermissionsChanged();
        }
      } else {
        throw new Error(data?.[0]?.message || "Failed to grant permission");
      }
    } catch (error: any) {
      console.error("Error granting permission:", error);

      // More detailed error message
      let errorMessage = "Không thể cấp quyền";
      if (error?.message) {
        errorMessage = error.message;
      }
      if (error?.details) {
        errorMessage += ` - ${error.details}`;
      }
      if (error?.hint) {
        errorMessage += ` (${error.hint})`;
      }

      // Check if it's a network/connection error
      if (error?.message?.includes("Failed to fetch") || error?.message?.includes("NetworkError")) {
        errorMessage = "Lỗi kết nối database. Vui lòng thử lại sau (có thể do Neon incident).";
      }

      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Remove permission override
  const handleRemoveOverride = async (permissionCode: string) => {
    try {
      setLoading(true);

      const { data, error } = await supabase.rpc("remove_user_permission_override", {
        p_user_id: userId,
        p_permission_code: permissionCode,
      });

      if (error) throw error;

      if (data && data.length > 0 && data[0].success) {
        toast({
          title: "Thành công",
          description: "Đã xóa quyền cá nhân",
        });

        await loadOverrides();

        // Notify parent to refresh
        if (onPermissionsChanged) {
          onPermissionsChanged();
        }
      } else {
        throw new Error(data?.[0]?.message || "Failed to remove override");
      }
    } catch (error) {
      console.error("Error removing override:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa quyền cá nhân",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Get permission badge
  const getPermissionBadge = (granted: boolean, isExpired: boolean) => {
    if (isExpired) {
      return (
        <Badge variant="outline" className="bg-gray-100 text-gray-600">
          <Clock className="h-3 w-3 mr-1" />
          Hết hạn
        </Badge>
      );
    }

    if (granted) {
      return (
        <Badge variant="default" className="bg-green-100 text-green-800">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Được cấp
        </Badge>
      );
    }

    return (
      <Badge variant="destructive">
        <X className="h-3 w-3 mr-1" />
        Bị thu hồi
      </Badge>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Quyền cá nhân - {userEmail}
          </DialogTitle>
          <DialogDescription>
            Quản lý quyền đặc biệt cho user này (ghi đè quyền từ role)
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="current" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="current">
              <Shield className="h-4 w-4 mr-2" />
              Quyền hiện tại ({overrides.length})
            </TabsTrigger>
            <TabsTrigger value="add">
              <Plus className="h-4 w-4 mr-2" />
              Thêm quyền mới
            </TabsTrigger>
          </TabsList>

          <TabsContent value="current" className="space-y-4">
            {overrides.length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center text-muted-foreground py-8">
                    <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>User này chưa có quyền cá nhân nào</p>
                    <p className="text-sm mt-2">
                      Chuyển sang tab "Thêm quyền mới" để cấp quyền đặc biệt
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Permission</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Người cấp</TableHead>
                      <TableHead>Ngày cấp</TableHead>
                      <TableHead>Hết hạn</TableHead>
                      <TableHead>Lý do</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overrides.map((override) => (
                      <TableRow key={override.permission_code}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{override.permission_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {override.permission_code}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {(() => {
                              // Try to find in allPermissions which has patched module logic
                              const perm = allPermissions.find(p => p.code === override.permission_code);
                              if (perm && perm.module) return perm.module;

                              // Fallback to path
                              if (override.permission_path) return override.permission_path.split(".")[0];

                              // Special case for root items usually
                              return override.permission_code === 'mobile_scanner' ? 'mobile_scanner' : 'N/A';
                            })()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {getPermissionBadge(override.granted, override.is_expired)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {override.granted_by_email || "N/A"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(override.granted_at).toLocaleDateString("vi-VN")}
                        </TableCell>
                        <TableCell className="text-sm">
                          {override.expires_at
                            ? new Date(override.expires_at).toLocaleDateString("vi-VN")
                            : "Vĩnh viễn"}
                        </TableCell>
                        <TableCell className="text-sm max-w-xs truncate">
                          {override.reason || "-"}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveOverride(override.permission_code)}
                            disabled={loading}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="add" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Cấp quyền mới cho user</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Search and filter */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Tìm kiếm permission</Label>
                    <Input
                      placeholder="Tìm theo tên hoặc code..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Lọc theo module</Label>
                    <Select value={selectedModule} onValueChange={setSelectedModule}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả modules</SelectItem>
                        {modules.map((module) => (
                          <SelectItem key={module} value={module}>
                            {module}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Permission selection */}
                <div className="space-y-2">
                  <Label>Chọn permission *</Label>
                  <Select value={selectedPermission} onValueChange={setSelectedPermission}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn permission..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {filteredPermissions.map((perm) => (
                        <SelectItem key={perm.code} value={perm.code}>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {perm.module}
                            </Badge>
                            <span>{perm.name}</span>
                            <span className="text-xs text-muted-foreground">
                              ({perm.code})
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Tìm thấy {filteredPermissions.length} permissions
                  </p>
                </div>

                {/* Grant/Revoke switch */}
                <div className="flex items-center space-x-2">
                  <Switch
                    id="grant-mode"
                    checked={grantPermission}
                    onCheckedChange={setGrantPermission}
                  />
                  <Label htmlFor="grant-mode">
                    {grantPermission ? (
                      <span className="text-green-600 font-medium">✓ Cấp quyền</span>
                    ) : (
                      <span className="text-red-600 font-medium">✗ Thu hồi quyền</span>
                    )}
                  </Label>
                </div>

                {/* Reason */}
                <div className="space-y-2">
                  <Label>Lý do (optional)</Label>
                  <Textarea
                    placeholder="Ghi chú lý do cấp/thu hồi quyền này..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                  />
                </div>

                {/* Expiry */}
                <div className="space-y-2">
                  <Label>Thời hạn (optional)</Label>
                  <Input
                    type="number"
                    placeholder="Số ngày (để trống = vĩnh viễn)"
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(e.target.value)}
                    min="1"
                  />
                  {expiryDays && (
                    <p className="text-xs text-muted-foreground">
                      Quyền sẽ hết hạn sau {expiryDays} ngày
                    </p>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedPermission("");
                      setReason("");
                      setExpiryDays("");
                    }}
                  >
                    Xóa form
                  </Button>
                  <Button onClick={handleGrantPermission} disabled={loading || !selectedPermission}>
                    <Plus className="h-4 w-4 mr-2" />
                    {grantPermission ? "Cấp quyền" : "Thu hồi quyền"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
