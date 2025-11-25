import React, { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, Shield } from "lucide-react";

// Import existing components
import UserManagement from "./UserManagement";
import EnhancedPermissionManagement from "@/components/EnhancedPermissionManagement";

const IntegratedUserManagement: React.FC = () => {
  // Read tab from URL params (e.g., ?tab=roles)
  const getInitialTab = () => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    // Only support 'users' and 'roles' now (removed 'settings')
    return tab && ['users', 'roles'].includes(tab) ? tab : 'users';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());

  // Update URL when tab changes
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', activeTab);
    window.history.replaceState({}, '', url.toString());
  }, [activeTab]);

  return (
    <div className="container mx-auto max-w-[1170px] py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quản lý người dùng & Phân quyền</h1>
          <p className="text-gray-600 mt-2">
            Quản lý tài khoản, phân quyền và roles trong hệ thống
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Danh sách người dùng
          </TabsTrigger>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Quản lý phân quyền
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <UserManagement />
        </TabsContent>

        <TabsContent value="roles" className="space-y-6">
          <EnhancedPermissionManagement />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default IntegratedUserManagement;