/**
 * 📦 Asset Management Page
 * 
 * Main page for comprehensive asset management with full CRUD operations
 */

import { BasicAssetsManager } from '@/components/BasicAssetsManager';
import { AssetLabelDesigner } from '@/components/printing/AssetLabelDesigner';
import { PageHeader } from "@/components/ui/responsive-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

      <div className="page-body flex-1 overflow-y-auto p-4 lg:p-6">
        <Tabs defaultValue="list" className="w-full space-y-6">
          <TabsList className="bg-zinc-100 p-1 rounded-xl">
            <TabsTrigger value="list" className="rounded-lg px-6">Danh sách tài sản</TabsTrigger>
            <TabsTrigger value="designer" className="rounded-lg px-6">Thiết lập Tem nhãn (Layout A)</TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="w-full m-0">
            <BasicAssetsManager />
          </TabsContent>

          <TabsContent value="designer" className="w-full m-0">
            <AssetLabelDesigner />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}