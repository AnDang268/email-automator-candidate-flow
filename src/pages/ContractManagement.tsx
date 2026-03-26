/**
 * 📄 Contract Management Page
 *
 * Complete contract and service management with CRUD operations
 *
 * @version 1.1.0 - Production Ready
 */

import { ContractsManager } from '@/components/ContractsManager';
import { PageHeader } from "@/components/ui/responsive-layout";


export default function ContractManagement() {
  return (
    <div className="page-container flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
        <PageHeader
          title="📄 Quản Lý Hợp Đồng & Dịch Vụ"
          showBack={false}
          breadcrumbs={[
            { label: "Trang chủ", href: "/" },
            { label: "Quản lý hợp đồng", href: "/contracts" }
          ]}
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <ContractsManager />
        </div>
      </div>
    </div>
  );
}