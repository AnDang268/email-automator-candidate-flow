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
          description="Hệ thống quản lý thiết bị mạng, WiFi và nhà cung cấp dịch vụ Internet toàn diện"
          showBack={false}
          metadata={[
            { label: "Người dùng", value: profile?.email || "Unknown" },
            { label: "Quyền", value: profile?.role || "user" },
            { label: "Module", value: "Network Infrastructure" }
          ]}
        />

        <NetworkDevicesManager />
      </div>
    </ResponsiveContainer>
  );
}