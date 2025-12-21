/**
 * 📄 Contract Management Page
 *
 * Complete contract and service management with CRUD operations
 *
 * @version 1.1.0 - Production Ready
 */

import { ContractsManager } from '@/components/ContractsManager';
import {
  PageHeader,
  ResponsiveContainer
} from "@/components/ui/responsive-layout";


export default function ContractManagement() {
  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title="📄 Quản Lý Hợp Đồng & Dịch Vụ"
          showBack={false}
        />

        <ContractsManager />
      </div>
    </ResponsiveContainer>
  );
}