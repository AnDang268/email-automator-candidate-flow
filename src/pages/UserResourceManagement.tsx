/**
 * 👤 User Resource Management Page
 *
 * Complete user resource allocation and handover management
 */

import { UserResourcesManager } from '@/components/UserResourcesManager';
import {
  PageHeader,
  ResponsiveContainer
} from "@/components/ui/responsive-layout";
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from "@/hooks/usePermissions";

export default function UserResourceManagement() {
  const { profile } = useAuth();
  const { can } = usePermissions();

  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title="👤 Quản Lý Tài Nguyên Người Dùng"
          showBack={false}
        />

        <UserResourcesManager />
      </div>
    </ResponsiveContainer>
  );
}