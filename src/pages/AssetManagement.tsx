/**
 * 📦 Asset Management Page
 *
 * Main page for comprehensive asset management with full CRUD operations
 */

import { BasicAssetsManager } from "@/components/BasicAssetsManager";
import { AssetLabelDesigner } from "@/components/printing/AssetLabelDesigner";
import { PageHeader } from "@/components/ui/responsive-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "react-i18next";

export default function AssetManagement() {
  const { t } = useTranslation();

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
        <PageHeader
          title={"💼 " + t("assets.title")}
          showBack={false}
          breadcrumbs={[
            { label: t("common.home") || "Home", href: "/" },
            { label: t("assets.title") || "Assets", href: "/assets" },
          ]}
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto p-4 lg:p-6">
        <Tabs defaultValue="list" className="w-full space-y-6">
          <TabsList className="bg-zinc-100 p-1 rounded-xl">
            <TabsTrigger value="list" className="rounded-lg px-6">
              {t("assets.tabs.list") || "Asset List"}
            </TabsTrigger>
            <TabsTrigger value="designer" className="rounded-lg px-6">
              {t("assets.tabs.designer") || "Label Designer"}
            </TabsTrigger>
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
