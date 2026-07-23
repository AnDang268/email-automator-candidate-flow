import React, { memo } from "react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  RefreshCw,
  FileText,
  Link as LinkIcon,
  Edit,
  Trash2,
  Wrench,
  MoreVertical,
} from "lucide-react";
import { cn } from "../lib/utils";
import {
  fmtDate,
  RESOURCE_TYPE_LABELS,
  InternalStatusBadge,
  InternalHandoverBadge,
  InternalExpiryCell,
} from "./ResourceHelpers";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "./ui/dropdown-menu";

import { UserResource } from "@/types/user-resource";

interface ResourceRowProps {
  item: UserResource;
  selected: boolean;
  onToggle: (id: string) => void;
  onRecall: (item: UserResource) => void;
  onEdit: (item: UserResource) => void;
  onDelete: (id: string) => void;
  onPrint: (item: UserResource) => void;
  onSign: (item: UserResource) => void;
  onPrintFromTemplate: (item: UserResource) => void;
  canEdit: boolean;
  canDelete: boolean;
  stt: string | number;
}

export const ResourceRow = memo(
  ({
    item,
    selected,
    onToggle,
    onRecall,
    onEdit,
    onDelete,
    onPrint,
    onSign,
    onPrintFromTemplate,
    canEdit,
    canDelete,
    stt,
  }: ResourceRowProps) => {
    const typeLabel =
      RESOURCE_TYPE_LABELS[item.resource_type] ?? item.resource_type;

    return (
      <div className={cn("data-row-styled", selected && "bg-red-50/50")}>
        {/* Column 1: STT */}
        <div className="text-center font-mono text-[11px] text-slate-400 font-semibold">
          {stt}
        </div>

        {/* Column 2: Checkbox */}
        <div className="flex justify-center">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggle(item.id)}
            className="h-3.5 w-3.5 rounded border-gray-300 text-primary cursor-pointer"
          />
        </div>

        {/* Column 3: Mã NV / Nhân viên */}
        <div className="flex flex-col min-w-0">
          <span
            className="text-xs font-semibold truncate text-slate-800"
            title={item.profiles?.full_name}
          >
            {item.profiles?.full_name || "—"}
          </span>
          <span className="text-[10px] font-mono font-medium text-slate-500">
            {item.profiles?.employee_code || "—"}
          </span>
        </div>

        {/* Column 4: Phòng ban */}
        <div className="flex flex-col min-w-0 pr-2">
          <span className="text-[10px] text-muted-foreground truncate">
            {item.profiles?.department || "—"}
          </span>
          <span className="text-[9px] text-muted-foreground truncate opacity-70">
            {item.profiles?.position || "—"}
          </span>
        </div>

        {/* Column 5: Thông tin tài nguyên */}
        <div className="flex flex-col min-w-0 pr-2">
          <span className="text-xs font-semibold truncate text-slate-800">
            {item.resource_name}
          </span>
          <div className="flex flex-wrap gap-1 mt-0.5">
            <Badge
              variant="outline"
              className="text-[9px] px-1 h-4 font-normal border-slate-200"
            >
              {typeLabel}
            </Badge>
            {item.registered_email && (
              <Badge
                variant="outline"
                className="text-[9px] px-1 h-4 font-normal border-blue-100 bg-blue-50/30 text-blue-600 truncate max-w-[120px]"
                title={`Reg: ${item.registered_email}`}
              >
                Reg: {item.registered_email}
              </Badge>
            )}
            {item.details?.condition && (
              <Badge
                variant="secondary"
                className="text-[9px] px-1 h-4 bg-teal-50 text-teal-700 border-teal-100 font-medium"
              >
                {item.details.condition}
              </Badge>
            )}
            {(item.quantity ?? 1) > 1 && (
              <span className="text-[9px] text-slate-400 font-medium ml-1">
                SL: {item.quantity}
              </span>
            )}
            {item.next_billing_date && (
              <span className="text-[9px] bg-orange-100 text-orange-700 px-1 rounded flex items-center gap-1 font-bold">
                <RefreshCw className="w-2.5 h-2.5" />{" "}
                {fmtDate(item.next_billing_date)}
              </span>
            )}
          </div>
        </div>

        {/* Column 6: Trạng thái */}
        <div>
          <InternalStatusBadge status={item.status} />
        </div>

        {/* Column 7: Bàn giao */}
        <div>
          <InternalHandoverBadge status={item.handover_status} />
        </div>

        {/* Column 8: Ngày cấp */}
        <div className="text-[10px] font-mono text-slate-500">
          {fmtDate(item.allocated_date)}
        </div>

        {/* Column 9: Hạn dùng / Thu hồi */}
        <div>
          {item.status === "REVOKED" && item.recall_date ? (
            <div className="flex flex-col">
              <span className="text-[9px] text-red-500 font-bold uppercase">
                Đã thu hồi
              </span>
              <span className="text-[10px] font-mono text-red-600 font-bold">
                {fmtDate(item.recall_date)}
              </span>
            </div>
          ) : (
            <InternalExpiryCell date={item.expiry_date} />
          )}
        </div>

        {/* Column 10: Thao tác */}
        <div
          className="flex items-center gap-1.5 justify-end"
          onClick={(e) => e.stopPropagation()}
        >
          {canEdit && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px] font-semibold text-slate-600 hover:text-blue-600 hover:bg-slate-100 flex items-center gap-1 border border-slate-200/40 rounded"
              onClick={() => onEdit(item)}
              title="Sửa"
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
              <DropdownMenuItem onClick={() => onPrintFromTemplate(item)}>
                <Wrench className="h-4 w-4 mr-2" /> In từ mẫu
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onPrint(item)}>
                <FileText className="h-4 w-4 mr-2" /> In nhanh
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSign(item)}>
                <LinkIcon className="h-4 w-4 mr-2" /> Ký online
              </DropdownMenuItem>
              {canEdit && (
                <DropdownMenuItem onClick={() => onRecall(item)}>
                  <RefreshCw className="h-4 w-4 mr-2 text-amber-600" />{" "}
                  <span className="text-amber-600">Thu hồi</span>
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onDelete(item.id)}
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
  },
);

ResourceRow.displayName = "ResourceRow";
