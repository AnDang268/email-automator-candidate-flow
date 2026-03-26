/**
 * 📦 Asset Management Page
 * 
 * Main page for comprehensive asset management with full CRUD operations
 */

import { BasicAssetsManager } from '@/components/BasicAssetsManager';
import { PageHeader } from "@/components/ui/responsive-layout";

export default function AssetManagement() {

  return (
    <div className="page-container flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
        <PageHeader
          title="💼 Quản Lý Tài Sản IT"
          showBack={false}
          breadcrumbs={[
            { label: "Trang chủ", href: "/" },
            { label: "Quản lý tài sản", href: "/assets" }
          ]}
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <BasicAssetsManager />
        </div>
      </div>
    </div>
  );
}