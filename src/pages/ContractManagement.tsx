/**
 * 📄 Contract Management Page
 * 
 * Complete contract and service management with CRUD operations
 */

import { ContractsManager } from '@/components/ContractsManager';
import {
  PageHeader,
  ResponsiveContainer
} from "@/components/ui/responsive-layout";
import { useAuth } from '@/hooks/useAuth';

export default function ContractManagement() {
  const { profile } = useAuth();

  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title="📄 Quản Lý Hợp Đồng & Dịch Vụ"
          description="Hệ thống quản lý hợp đồng mua sắm, dịch vụ, bảo trì và các cam kết pháp lý toàn diện"
          showBack={false}
          metadata={[
            { label: "Người dùng", value: profile?.email || "Unknown" },
            { label: "Quyền", value: profile?.role || "user" },
            { label: "Module", value: "Contract Management" }
          ]}
        />

        <ContractsManager />
      </div>
    </ResponsiveContainer>
  );
}