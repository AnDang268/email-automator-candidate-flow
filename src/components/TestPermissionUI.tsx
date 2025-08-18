import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Users, Copy, Plus, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const TestPermissionUI: React.FC = () => {
  const [multiSelectDialog, setMultiSelectDialog] = useState(false);
  const [copyRoleDialog, setCopyRoleDialog] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

  // Mock data
  const mockRoleGroups = [
    { id: '1', name: 'Quản trị hệ thống', color: '#DC2626', roles: ['super_admin', 'admin'] },
    { id: '2', name: 'Nhân sự', color: '#059669', roles: ['hr_admin', 'hr_staff'] },
    { id: '3', name: 'Ứng viên', color: '#7C3AED', roles: ['candidate'] },
    { id: '4', name: 'Khách', color: '#6B7280', roles: ['user', 'guest'] }
  ];

  const mockRoles = [
    { code: 'super_admin', name: 'Super Administrator', group_id: '1' },
    { code: 'admin', name: 'Administrator', group_id: '1' },
    { code: 'hr_admin', name: 'HR Administrator', group_id: '2' },
    { code: 'hr_staff', name: 'HR Staff', group_id: '2' },
    { code: 'candidate', name: 'Candidate', group_id: '3' },
    { code: 'user', name: 'User', group_id: '4' },
    { code: 'guest', name: 'Guest', group_id: '4' }
  ];

  const mockUsers = [
    { id: '1', name: 'Admin User', email: 'admin@test.com', roles: ['super_admin', 'hr_admin'] },
    { id: '2', name: 'HR Manager', email: 'hr@test.com', roles: ['hr_admin', 'hr_staff'] },
    { id: '3', name: 'Regular User', email: 'user@test.com', roles: ['user'] }
  ];

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Test Permission System UI</h1>
          <p className="text-gray-600 mt-2">Testing multiple roles và copy functionality</p>
        </div>
        
        <div className="flex gap-2">
          {/* Copy User Roles Button */}
          <Dialog open={copyRoleDialog} onOpenChange={setCopyRoleDialog}>
            <DialogTrigger asChild>
              <Button>
                <Users className="w-4 h-4 mr-2" />
                Copy User Roles
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Copy Roles Between Users</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Từ người dùng (nguồn)</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn người dùng nguồn" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockUsers.map(user => (
                        <SelectItem key={user.id} value={user.id}>
                          <div className="flex items-center gap-2">
                            <span>{user.name}</span>
                            <Badge variant="outline" className="text-xs">
                              {user.roles.length} roles
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Đến người dùng (đích)</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn người dùng đích" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockUsers.map(user => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full">Copy Roles</Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Multi-Select Roles Button */}
          <Dialog open={multiSelectDialog} onOpenChange={setMultiSelectDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Multi-Select Roles
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Thêm Multiple Roles</DialogTitle>
              </DialogHeader>
              <div className="space-y-6">
                {/* Role Selection by Groups */}
                <div>
                  <Label className="text-base font-medium">Chọn quyền theo nhóm:</Label>
                  <div className="mt-3 space-y-4">
                    {mockRoleGroups.map(group => {
                      const groupRoles = mockRoles.filter(r => r.group_id === group.id);
                      return (
                        <div key={group.id} className="border rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: group.color }}
                            />
                            <Label className="font-medium">{group.name}</Label>
                            <Badge variant="outline" className="text-xs">
                              {groupRoles.length} roles
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {groupRoles.map(role => (
                              <div key={role.code} className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={role.code}
                                  checked={selectedRoles.includes(role.code)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedRoles([...selectedRoles, role.code]);
                                    } else {
                                      setSelectedRoles(selectedRoles.filter(r => r !== role.code));
                                    }
                                  }}
                                  className="rounded"
                                />
                                <Label htmlFor={role.code} className="text-sm cursor-pointer">
                                  {role.name}
                                </Label>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Roles Display */}
                {selectedRoles.length > 0 && (
                  <div className="p-3 bg-green-50 rounded-lg">
                    <Label className="text-sm font-medium">Quyền được chọn ({selectedRoles.length}):</Label>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {selectedRoles.map(roleCode => {
                        const role = mockRoles.find(r => r.code === roleCode);
                        return (
                          <Badge key={roleCode} variant="outline" className="text-xs">
                            {role?.name || roleCode}
                            <button
                              onClick={() => setSelectedRoles(selectedRoles.filter(r => r !== roleCode))}
                              className="ml-1 text-red-500 hover:text-red-700"
                            >
                              ×
                            </button>
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setMultiSelectDialog(false);
                      setSelectedRoles([]);
                    }}
                    className="flex-1"
                  >
                    Hủy
                  </Button>
                  <Button 
                    disabled={selectedRoles.length === 0}
                    className="flex-1"
                  >
                    Thêm {selectedRoles.length} quyền
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Users List */}
      <Card>
        <CardHeader>
          <CardTitle>Test Users với Multiple Roles</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockUsers.map(user => (
              <div key={user.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-medium">{user.name}</h3>
                    <p className="text-sm text-gray-600">{user.email}</p>
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setMultiSelectDialog(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Thêm multiple roles
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCopyRoleDialog(true)}>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy roles từ user này
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCopyRoleDialog(true)}>
                        <Users className="w-4 h-4 mr-2" />
                        Copy roles đến user này
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {user.roles.map((roleCode, index) => {
                    const role = mockRoles.find(r => r.code === roleCode);
                    const group = mockRoleGroups.find(g => g.id === role?.group_id);
                    return (
                      <Badge 
                        key={index}
                        style={{ backgroundColor: group?.color }}
                        className="text-white"
                      >
                        {role?.name || roleCode}
                        {index === 0 && ' (Chính)'}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Feature Test Status */}
      <Card>
        <CardHeader>
          <CardTitle>✅ Features to Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">🔴 Multi-Role Selection:</h4>
              <ul className="text-sm space-y-1">
                <li>✅ Checkbox selection by groups</li>
                <li>✅ Color-coded role groups</li>
                <li>✅ Selected roles preview</li>
                <li>✅ Remove selected roles</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">🔵 Copy Role Groups:</h4>
              <ul className="text-sm space-y-1">
                <li>✅ Copy between users</li>
                <li>✅ Source user with role count</li>
                <li>✅ Target user selection</li>
                <li>✅ Role preview before copy</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TestPermissionUI;