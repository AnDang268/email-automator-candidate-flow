import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  User,
  Calendar,
  Edit,
  Printer,
  Trash2,
  Key,
  Globe,
  Layout,
  ShieldCheck,
  Mail,
  Database,
  Link as LinkIcon,
  RefreshCw,
  Copy,
  MoreVertical,
  Wrench,
} from "lucide-react";
import {
  fmtDate,
  RESOURCE_TYPE_LABELS,
  InternalStatusBadge,
  InternalHandoverBadge,
  InternalExpiryCell,
} from "../ResourceHelpers";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface UserResourceTableRowProps {
  resource: any;
  selectedIds: Set<string>;
  onSelectToggle: (id: string) => void;
  onEdit: (resource: any) => void;
  onPrint: (resource: any) => void;
  onDelete: (id: string) => void;
  onRecall?: (resource: any) => void;
  onSign?: (resource: any) => void;
  onPrintFromTemplate?: (resource: any) => void;
  onClone?: (resource: any) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  stt: string | number;
}

export const UserResourceTableRow = ({
  resource,
  selectedIds,
  onSelectToggle,
  onEdit,
  onPrint,
  onDelete,
  onRecall,
  onSign,
  onPrintFromTemplate,
  onClone,
  canEdit = true,
  canDelete = true,
  stt,
}: UserResourceTableRowProps) => {
  const { t } = useTranslation();
  const isSelected = selectedIds.has(resource.id);
  const typeLabel =
    RESOURCE_TYPE_LABELS[resource.resource_type] ?? resource.resource_type;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "EMAIL_ACCOUNT":
        return <Mail className="h-4 w-4 text-blue-500" />;
      case "HARDWARE_DEVICE":
        return <Layout className="h-4 w-4 text-teal-500" />;
      case "VPN_ACCESS":
        return <ShieldCheck className="h-4 w-4 text-orange-500" />;
      case "DATABASE_ACCESS":
        return <Database className="h-4 w-4 text-rose-500" />;
      default:
        return <Globe className="h-4 w-4 text-slate-400" />;
    }
  };

  return (
    <div
      className={cn(
        "data-row-styled",
        isSelected && "bg-red-50/50",
        resource.receiver_confirmed && "bg-slate-50/30",
      )}
    >
      {/* Column 1: STT */}
      <div className="text-center font-mono text-[11px] text-slate-400 font-semibold">
        {stt}
      </div>

      {/* Column 2: Checkbox */}
      <div className="flex justify-center">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onSelectToggle(resource.id)}
          className="h-3.5 w-3.5 rounded border-gray-300 text-primary cursor-pointer"
        />
      </div>

      {/* Column 3: Mã NV / Nhân viên */}
      <div className="flex flex-col min-w-0">
        <span
          className="text-xs font-semibold truncate text-slate-800"
          title={resource.profiles?.full_name}
        >
          {resource.profiles?.full_name || resource.username || "—"}
        </span>
        <span className="text-[10px] font-mono font-medium text-slate-500">
          {resource.profiles?.employee_code || "—"}
        </span>
      </div>

      {/* Column 4: Phòng ban */}
      <div className="flex flex-col min-w-0 pr-2">
        <span className="text-[10px] text-muted-foreground truncate">
          {resource.department ||
            resource.profiles?.department ||
            t("userResources.noDept", "No Dept")}
        </span>
        <span className="text-[9px] text-muted-foreground truncate opacity-70">
          {resource.profiles?.position || resource.location || "—"}
        </span>
      </div>

      {/* Column 5: Thông tin tài nguyên & credentials / chi phí */}
      <div className="flex flex-col min-w-0 pr-2 py-0.5">
        <div className="flex items-center gap-1">
          {getTypeIcon(resource.resource_type)}
          <span
            className="text-xs font-semibold text-slate-800 truncate"
            title={resource.resource_name}
          >
            {resource.resource_name}
          </span>
        </div>
        <div className="flex flex-wrap gap-1 mt-0.5 items-center">
          <Badge
            variant="outline"
            className="text-[9px] px-1 h-4 font-normal border-slate-200"
          >
            {typeLabel}
          </Badge>

          {resource.username && (
            <Badge
              variant="outline"
              className="text-[9px] px-1 h-4 font-mono font-normal border-slate-200 bg-slate-50 text-slate-600"
            >
              @{resource.username}
            </Badge>
          )}

          {resource.license_key && (
            <Badge
              variant="outline"
              className="text-[9px] px-1 h-4 font-mono font-normal border-blue-100 bg-blue-50/20 text-blue-600"
            >
              Key: {resource.license_key.slice(0, 8)}...
            </Badge>
          )}

          {resource.mfa_enabled && (
            <Badge
              variant="secondary"
              className="text-[8px] px-1 h-4 bg-emerald-50 text-emerald-700 border-emerald-100 font-bold uppercase tracking-tighter"
            >
              MFA
            </Badge>
          )}

          {resource.monthly_cost && (
            <span className="text-[9px] text-slate-500 font-bold ml-1 font-mono">
              {resource.monthly_cost.toLocaleString()}đ
              {resource.billing_cycle &&
                resource.billing_cycle !== "na" &&
                `/${resource.billing_cycle}`}
            </span>
          )}

          {resource.batch_id && (
            <Badge
              variant="outline"
              className="text-[8px] px-1 h-4 font-mono border-slate-200 text-slate-500 bg-slate-50"
            >
              Đợt: B{resource.batch_id.slice(0, 5)}
            </Badge>
          )}
        </div>
      </div>

      {/* Column 6: Trạng thái */}
      <div>
        <InternalStatusBadge status={resource.status} />
      </div>

      {/* Column 7: Bàn giao */}
      <div>
        <InternalHandoverBadge
          status={resource.handover_status || "NOT_STARTED"}
        />
      </div>

      {/* Column 8: Ngày cấp */}
      <div className="text-[10px] font-mono text-slate-500">
        {resource.handover_date
          ? fmtDate(resource.handover_date)
          : resource.allocated_date
            ? fmtDate(resource.allocated_date)
            : "—"}
      </div>

      {/* Column 9: Hạn dùng / Thu hồi */}
      <div>
        {resource.status === "REVOKED" && resource.recall_date ? (
          <div className="flex flex-col">
            <span className="text-[9px] text-red-500 font-bold uppercase">
              Đã thu hồi
            </span>
            <span className="text-[10px] font-mono text-red-600 font-bold">
              {fmtDate(resource.recall_date)}
            </span>
          </div>
        ) : (
          <InternalExpiryCell date={resource.expiry_date} />
        )}
      </div>

      {/* Column 10: Thao tác */}
      <div
        className="flex items-center gap-1.5 justify-end"
        onClick={(e) => e.stopPropagation()}
      >
        {canEdit && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEdit(resource)}
            className="h-7 px-2 text-[11px] font-semibold text-slate-600 hover:text-blue-600 hover:bg-slate-100 flex items-center gap-1 border border-slate-200/40 rounded"
            title={t("userResources.actionEdit")}
          >
            <Edit className="h-3.5 w-3.5" />
            <span className="text-[11px] font-semibold">Sửa</span>
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-slate-400 hover:text-slate-600 border border-slate-200/40 rounded"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            {onPrintFromTemplate && (
              <DropdownMenuItem onClick={() => onPrintFromTemplate(resource)}>
                <Wrench className="h-4 w-4 mr-2" /> In từ mẫu
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => onPrint(resource)}>
              <Printer className="h-4 w-4 mr-2" /> In nhanh
            </DropdownMenuItem>
            {onSign && (
              <DropdownMenuItem onClick={() => onSign(resource)}>
                <LinkIcon className="h-4 w-4 mr-2" /> Ký online
              </DropdownMenuItem>
            )}
            {onRecall && canEdit && (
              <DropdownMenuItem onClick={() => onRecall(resource)}>
                <RefreshCw className="h-4 w-4 mr-2 text-amber-600" />{" "}
                <span className="text-amber-600">Thu hồi</span>
              </DropdownMenuItem>
            )}
            {onClone && (
              <DropdownMenuItem onClick={() => onClone(resource)}>
                <Copy className="h-4 w-4 mr-2" /> Nhân bản
              </DropdownMenuItem>
            )}
            {canDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onDelete(resource.id)}
                  className="text-red-600 focus:text-red-600 focus:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Xóa
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};
