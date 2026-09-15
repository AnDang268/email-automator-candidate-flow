/**
 * 👤 User Resource Management Page
 *
 * Complete user resource allocation and handover management
 */

import { UserResourcesManager } from "@/components/UserResourcesManager";
import { PageHeader } from "@/components/ui/responsive-layout";
import { useTranslation } from "react-i18next";

export default function UserResourceManagement() {
  const { t } = useTranslation();

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={
            "👤 " +
            (t("sidebar.menu.User Resources") || "User Resource Management")
          }
          description={
            t("sidebar.description.User Resources") ||
            "Manage user resources and allocation"
          }
          breadcrumbs={[
            { label: t("sidebar.menu.Dashboard") || "Dashboard", href: "/" },
            {
              label: t("sidebar.menu.User Resources") || "User Resources",
              href: "/user-resources",
            },
          ]}
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto p-4 lg:p-6">
        <div className="w-full space-y-6">
          <UserResourcesManager />
        </div>
      </div>
    </div>
  );
}
