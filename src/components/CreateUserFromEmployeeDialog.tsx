/**
 * Dialog to create user account from existing employee
 * Allows selecting an employee and creating auth account for them
 */

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { UserPlus, Search } from 'lucide-react';

interface Employee {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  position?: string;
  department?: string;
  user_id?: string;
}

interface CreateUserFromEmployeeDialogProps {
  onUserCreated: () => void;
}

export function CreateUserFromEmployeeDialog({ onUserCreated }: CreateUserFromEmployeeDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');

  useEffect(() => {
    if (open) {
      loadEmployees();
    }
  }, [open]);

  const loadEmployees = async () => {
    try {
      // Load employees without user accounts
      const { data, error } = await supabase
        .from('employees')
        .select('id, employee_code, full_name, email, position, department, user_id')
        .is('user_id', null) // Only employees without auth accounts
        .not('email', 'is', null) // Must have email
        .order('full_name');

      if (error) throw error;

      setEmployees(data || []);
    } catch (error: any) {
      toast.error('Không thể tải danh sách nhân viên');
      console.error(error);
    }
  };

  const filteredEmployees = employees.filter(emp =>
    emp.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.employee_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateUser = async () => {
    if (!selectedEmployee || !password) {
      toast.error('Vui lòng chọn nhân viên và nhập mật khẩu');
      return;
    }

    setLoading(true);
    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: selectedEmployee.email,
        password: password,
        email_confirm: false,
        user_metadata: {
          full_name: selectedEmployee.full_name,
          employee_code: selectedEmployee.employee_code,
        },
      });

      if (authError) throw authError;

      if (authData.user) {
        // Update profile
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            full_name: selectedEmployee.full_name,
            role: role,
            role_code: role === 'admin' ? 'hr_admin' : 'user',
            is_system_user: true,
            employee_id: selectedEmployee.id, // Link to employee
          })
          .eq('id', authData.user.id);

        if (profileError) {
          console.error('Profile update error:', profileError);
        }

        // Update employee to link to user
        const { error: employeeError } = await supabase
          .from('employees')
          .update({
            user_id: authData.user.id, // Link to auth user
          })
          .eq('id', selectedEmployee.id);

        if (employeeError) {
          console.error('Employee update error:', employeeError);
        }
      }

      toast.success(`Đã tạo tài khoản cho nhân viên ${selectedEmployee.full_name}`);
      setOpen(false);
      setSelectedEmployee(null);
      setPassword('');
      setRole('user');
      onUserCreated();
    } catch (error: any) {
      console.error('User creation error:', error);
      toast.error('Lỗi: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus className="w-4 h-4 mr-2" />
          Tạo từ nhân viên
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tạo tài khoản từ nhân viên</DialogTitle>
          <DialogDescription>
            Chọn nhân viên chưa có tài khoản để tạo quyền đăng nhập
          </DialogDescription>
        </DialogHeader>

        {!selectedEmployee ? (
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo tên, email, mã NV..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>

            {/* Employee list */}
            <div className="border rounded-lg max-h-[400px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã NV</TableHead>
                    <TableHead>Họ tên</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Bộ phận</TableHead>
                    <TableHead>Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        {searchTerm ? 'Không tìm thấy nhân viên' : 'Tất cả nhân viên đã có tài khoản'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEmployees.map((employee) => (
                      <TableRow key={employee.id}>
                        <TableCell className="font-mono">{employee.employee_code}</TableCell>
                        <TableCell className="font-medium">{employee.full_name}</TableCell>
                        <TableCell>{employee.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{employee.department || '-'}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            onClick={() => setSelectedEmployee(employee)}
                          >
                            Chọn
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Selected employee info */}
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <h3 className="font-semibold">Nhân viên đã chọn:</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Mã NV:</span> {selectedEmployee.employee_code}
                </div>
                <div>
                  <span className="text-muted-foreground">Họ tên:</span> {selectedEmployee.full_name}
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span> {selectedEmployee.email}
                </div>
                <div>
                  <span className="text-muted-foreground">Bộ phận:</span> {selectedEmployee.department || '-'}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedEmployee(null)}>
                Chọn lại
              </Button>
            </div>

            {/* User account details */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="password">Mật khẩu *</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu tạm thời"
                  required
                />
              </div>

              <div>
                <Label htmlFor="role">Quyền</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger id="role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">👀 User</SelectItem>
                    <SelectItem value="hr_staff">👥 HR Staff</SelectItem>
                    <SelectItem value="hr_admin">🛡️ HR Admin</SelectItem>
                    <SelectItem value="admin">👑 Super Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Hủy
          </Button>
          {selectedEmployee && (
            <Button onClick={handleCreateUser} disabled={loading || !password}>
              {loading ? 'Đang tạo...' : 'Tạo tài khoản'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
