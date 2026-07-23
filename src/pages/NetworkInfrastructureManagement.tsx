/**
 * 📡 Network Infrastructure Management Page
 *
 * Complete network infrastructure management with CRUD operations
 */

import { NetworkDevicesManager } from "@/components/NetworkDevicesManager";
import {
  PageHeader,
  ResponsiveContainer,
} from "@/components/ui/responsive-layout";
import { useTranslation } from "react-i18next";

export default function NetworkInfrastructureManagement() {
  const { t } = useTranslation();

  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title={
            "📡 " + (t("sidebar.menu.Network") || "Network Infrastructure")
          }
          showBack={false}
        />

        <NetworkDevicesManager />
      </div>
    </ResponsiveContainer>
  );
}
