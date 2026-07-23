/**
 * 📄 Contract Management Page
 *
 * Complete contract and service management with CRUD operations
 *
 * @version 1.1.0 - Production Ready
 */

import { ContractsManager } from "@/components/ContractsManager";
import { PageHeader } from "@/components/ui/responsive-layout";
import { useTranslation } from "react-i18next";

export default function ContractManagement() {
  const { t } = useTranslation();

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
        <PageHeader
          title={"📄 " + (t("sidebar.menu.Contracts") || "Contract Management")}
          showBack={false}
          breadcrumbs={[
            { label: t("common.home") || "Home", href: "/" },
            {
              label: t("sidebar.menu.Contracts") || "Contracts",
              href: "/contracts",
            },
          ]}
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto p-6">
        <div className="w-full space-y-6">
          <ContractsManager />
        </div>
      </div>
    </div>
  );
}
