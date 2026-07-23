import React, { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, Shield } from "lucide-react";
import { PageHeader } from "@/components/ui/responsive-layout";
import { useTranslation } from "react-i18next";

// Import existing components
import UserManagement from "./UserManagement";
import EnhancedPermissionManagement from "@/components/EnhancedPermissionManagement";

const IntegratedUserManagement: React.FC = () => {
  const { t } = useTranslation();
  // Read tab from URL params (e.g., ?tab=roles)
  const getInitialTab = () => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    // Only support 'users' and 'roles' now (removed 'settings')
    return tab && ["users", "roles"].includes(tab) ? tab : "users";
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());

  // Update URL when tab changes
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", activeTab);
    window.history.replaceState({}, "", url.toString());
  }, [activeTab]);

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={t("users.title")}
          description={t("users.description")}
          breadcrumbs={[
            { label: t("sidebar.menu.Dashboard"), href: "/" },
            { label: t("common.user"), href: "/users" },
          ]}
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto max-w-[1170px] space-y-6">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="space-y-6"
          >
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="users" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                {t("users.tabs.usersList")}
              </TabsTrigger>
              <TabsTrigger value="roles" className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                {t("users.tabs.rolesPermissions")}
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
      </div>
    </div>
  );
};

export default IntegratedUserManagement;
