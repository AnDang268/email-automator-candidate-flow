import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import AddUserDialog from "@/components/AddUserDialog";
import EditUserDialog from "@/components/EditUserDialog";
import { Mail } from "lucide-react";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

const UserManagement = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<Set<string>>(new Set()); // Track updating profiles
  const { user, profile } = useAuth();

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        toast.error("Lỗi khi tải danh sách người dùng");
        return;
      }

      setProfiles(data || []);
    } catch (error) {
      toast.error("Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    // Prevent concurrent requests
    if (updating.has(userId)) {
      toast.warning("Đang cập nhật, vui lòng chờ...");
      return;
    }

    try {
      setUpdating(prev => new Set(prev).add(userId));
      
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: !currentStatus })
        .eq('id', userId);

      if (error) {
        console.error("Toggle user status error:", error);
        if (error.message.includes('duplicate') || error.code === '409') {
          toast.error("Có conflict khi cập nhật. Vui lòng thử lại.");
        } else {
          toast.error("Lỗi khi cập nhật trạng thái người dùng");
        }
        return;
      }

      // Update local state immediately for better UX
      setProfiles(profiles.map(profile => 
        profile.id === userId 
          ? { ...profile, is_active: !currentStatus }
          : profile
      ));

      toast.success(`Đã ${!currentStatus ? 'kích hoạt' : 'vô hiệu hóa'} người dùng`);
    } catch (error) {
      console.error("Exception in toggleUserStatus:", error);
      toast.error("Có lỗi xảy ra");
    } finally {
      setUpdating(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    // Prevent concurrent requests
    if (updating.has(userId)) {
      toast.warning("Đang cập nhật, vui lòng chờ...");
      return;
    }

    try {
      setUpdating(prev => new Set(prev).add(userId));
      
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) {
        console.error("Update user role error:", error);
        if (error.message.includes('duplicate') || error.code === '409') {
          toast.error("Có conflict khi cập nhật quyền. Vui lòng thử lại.");
        } else {
          toast.error("Lỗi khi cập nhật quyền người dùng");
        }
        return;
      }

      // Update local state
      setProfiles(profiles.map(profile => 
        profile.id === userId 
          ? { ...profile, role: newRole }
          : profile
      ));

      toast.success("Đã cập nhật quyền người dùng");
    } catch (error) {
      console.error("Exception in updateUserRole:", error);
      toast.error("Có lỗi xảy ra");
    } finally {
      setUpdating(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const sendActivationEmail = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth`
      });

      if (error) {
        toast.error("Lỗi gửi email: " + error.message);
      } else {
        toast.success("Đã gửi email kích hoạt");
      }
    } catch (error: any) {
      toast.error("Có lỗi xảy ra: " + error.message);
    }
  };

  // Check if current user is admin
  if (!profile || profile.role !== 'admin') {
    return (
      <div className="flex items-center justify-center p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Bạn không có quyền truy cập trang này
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6">
        <p>Đang tải...</p>
      </div>
    );
  }

  return (
    <div className="bg-background p-6">
      <div className="max-w-6xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Quản lý người dùng</CardTitle>
                <CardDescription>
                  Quản lý tài khoản và phân quyền người dùng trong hệ thống
                </CardDescription>
              </div>
              <AddUserDialog onUserAdded={fetchProfiles} />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Quyền</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((profile) => (
                  <TableRow key={profile.id}>
                    <TableCell className="font-medium">{profile.email}</TableCell>
                    <TableCell>{profile.full_name || 'Chưa cập nhật'}</TableCell>
                    <TableCell>
                      <Badge variant={profile.role === 'admin' ? 'destructive' : 'secondary'}>
                        {profile.role === 'admin' ? 'Admin' : 'User'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={profile.is_active ? 'default' : 'secondary'}>
                        {profile.is_active ? 'Hoạt động' : 'Vô hiệu'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(profile.created_at).toLocaleDateString('vi-VN')}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {profile.id !== user?.id && (
                          <>
                            <Switch
                              id={`user-status-${profile.id}`}
                              name={`user-status-${profile.id}`}
                              checked={profile.is_active}
                              onCheckedChange={() => toggleUserStatus(profile.id, profile.is_active)}
                              disabled={updating.has(profile.id)}
                            />
                            <EditUserDialog 
                              profile={profile} 
                              onUserUpdated={fetchProfiles} 
                            />
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateUserRole(
                                profile.id, 
                                profile.role === 'admin' ? 'user' : 'admin'
                              )}
                              disabled={updating.has(profile.id)}
                            >
                              {profile.role === 'admin' ? 'Hạ quyền' : 'Nâng quyền'}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => sendActivationEmail(profile.email)}
                            >
                              <Mail className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                        {profile.id === user?.id && (
                          <span className="text-sm text-muted-foreground">Bản thân</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UserManagement;