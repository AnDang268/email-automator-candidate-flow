/**
 * 📦 Asset Management Page
 * 
 * Main page for comprehensive asset management with full CRUD operations
 */

import { BasicAssetsManager } from '@/components/BasicAssetsManager';
import { 
  PageHeader, 
  ResponsiveContainer 
} from "@/components/ui/responsive-layout";
import { useAuth } from '@/hooks/useAuth';

export default function AssetManagement() {
  const { profile } = useAuth();

  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title="💼 Quản Lý Tài Sản IT"
          description="Hệ thống quản lý toàn diện tài sản công nghệ thông tin, thiết bị và theo dõi vòng đời sử dụng"
          showBack={false}
          metadata={[
            { label: "Người dùng", value: profile?.email || "Unknown" },
            { label: "Quyền", value: profile?.role || "user" },
            { label: "Module", value: "Asset Management" }
          ]}
        />

        <BasicAssetsManager />
      </div>
    </ResponsiveContainer>
  );
}