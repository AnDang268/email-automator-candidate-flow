/**
 * 👤 User Resource Management Page
 *
 * Complete user resource allocation and handover management
 */

import { UserResourcesManager } from '@/components/UserResourcesManager';
import {
  PageHeader
} from "@/components/ui/responsive-layout";

export default function UserResourceManagement() {
  return (
    <div className="page-container flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title="👤 Quản Lý Tài Nguyên Người Dùng"
          description="Quản lý cấp phát tài nguyên và bàn giao cho người dùng"
          breadcrumbs={[
            { label: "Dashboard", href: "/" },
            { label: "Tài nguyên người dùng", href: "/user-resources" }
          ]}
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto space-y-6">
          <UserResourcesManager />
        </div>
      </div>
    </div>
  );
}