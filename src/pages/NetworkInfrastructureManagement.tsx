/**
 * 📡 Network Infrastructure Management Page
 * 
 * Complete network infrastructure management with CRUD operations
 */

import { NetworkDevicesManager } from '@/components/NetworkDevicesManager';
import {
  PageHeader,
  ResponsiveContainer
} from "@/components/ui/responsive-layout";
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from "@/hooks/usePermissions";

export default function NetworkInfrastructureManagement() {
  const { profile } = useAuth();
  const { can } = usePermissions();

  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title="📡 Quản Lý Hạ Tầng Mạng"
          showBack={false}
        />

        <NetworkDevicesManager />
      </div>
    </ResponsiveContainer>
  );
}