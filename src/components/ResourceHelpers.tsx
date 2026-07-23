import { Badge } from "./ui/badge";
import { cn } from "../lib/utils";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";

export const fmtDate = (d: string | undefined) => {
  if (!d) return "—";
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
};

export const daysUntilExp = (d: string | undefined) => {
  if (!d) return null;
  return Math.ceil((new Date(d).getTime() - new Date().getTime()) / 86400000);
};

export const isExpiredDate = (d: string | undefined): boolean => {
  const days = daysUntilExp(d);
  return days !== null && days < 0;
};

export const isExpiringSoon = (d: string | undefined): boolean => {
  const days = daysUntilExp(d);
  return days !== null && days >= 0 && days <= 30;
};

export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  HARDWARE: "Phần cứng",
  HARDWARE_DEVICE: "Thiết bị",
  EMAIL_ACCOUNT: "Tài khoản Email",
  SYSTEM_ACCESS: "Truy cập Hệ thống",
  SOFTWARE_LICENSE: "License Phần mềm",
  VPN_ACCESS: "Truy cập VPN",
  CLOUD_SERVICE: "Dịch vụ Cloud",
  DATABASE_ACCESS: "Truy cập Database",
  APPLICATION_ACCESS: "Truy cập Ứng dụng",
  OTHER: "Khác",
};

export const InternalStatusBadge = ({ status }: { status: string }) => {
  const { t } = useTranslation();
  const map: Record<string, [string, string]> = {
    ACTIVE: [
      "bg-green-100 text-green-700 border-green-200",
      t("userResources.statuses.ACTIVE", "Đang hoạt động"),
    ],
    INACTIVE: [
      "bg-gray-100 text-gray-700 border-gray-200",
      t("userResources.statuses.INACTIVE", "Không hoạt động"),
    ],
    EXPIRED: [
      "bg-red-100 text-red-700 border-red-200",
      t("userResources.statuses.EXPIRED", "Đã hết hạn"),
    ],
    REVOKED: [
      "bg-red-50 text-red-600 border-red-100",
      t("userResources.statuses.REVOKED", "Đã thu hồi"),
    ],
    PENDING: [
      "bg-yellow-100 text-yellow-700 border-yellow-200",
      t("userResources.statuses.PENDING", "Chờ xử lý"),
    ],
  };
  const [cls, label] = map[status] ?? ["bg-gray-100 text-gray-600", status];
  return (
    <Badge className={cn("font-semibold border whitespace-nowrap", cls)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {label}
    </Badge>
  );
};

export const InternalHandoverBadge = ({ status }: { status: string }) => {
  const { t } = useTranslation();
  const map: Record<string, [string, string]> = {
    COMPLETED: [
      "bg-green-100 text-green-700 border-green-200",
      t("userResources.handovers.COMPLETED", "Đã hoàn thành"),
    ],
    IN_PROGRESS: [
      "bg-yellow-100 text-yellow-700 border-yellow-200",
      t("userResources.handovers.IN_PROGRESS", "Đang thực hiện"),
    ],
    NOT_STARTED: [
      "bg-blue-50 text-blue-700 border-blue-200",
      t("userResources.handovers.NOT_STARTED", "Chờ bàn giao"),
    ],
    NA: [
      "bg-gray-100 text-gray-500 border-gray-200",
      t("userResources.handovers.NA", "N/A"),
    ],
  };
  const [cls, label] = map[status] ?? ["bg-gray-100 text-gray-600", status];
  return (
    <Badge className={cn("font-semibold border whitespace-nowrap", cls)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {label}
    </Badge>
  );
};

export const InternalExpiryCell = ({ date }: { date: string | undefined }) => {
  const { t } = useTranslation();
  if (!date) return <span className="text-xs text-muted-foreground">—</span>;
  const days = daysUntilExp(date);
  if (days === null)
    return <span className="text-xs text-muted-foreground">—</span>;

  if (days < 0)
    return (
      <Badge variant="destructive" className="font-bold whitespace-nowrap">
        {fmtDate(date)}
      </Badge>
    );
  if (days <= 30)
    return (
      <Badge variant="destructive" className="font-bold whitespace-nowrap">
        {t("userResources.daysRemaining", "Còn {{count}} ngày", {
          count: days,
        })}
      </Badge>
    );
  if (days <= 60)
    return (
      <Badge
        variant="outline"
        className="text-orange-600 border-orange-200 bg-orange-50 whitespace-nowrap"
      >
        {fmtDate(date)}
      </Badge>
    );
  return (
    <span className="text-xs text-muted-foreground whitespace-nowrap">
      {fmtDate(date)}
    </span>
  );
};
