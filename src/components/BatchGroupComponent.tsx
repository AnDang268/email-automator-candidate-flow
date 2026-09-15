import React, { memo } from "react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Printer,
  RefreshCw,
  Plus,
  Wrench,
  Link as LinkIcon,
  ChevronsUpDown,
  Copy,
  MoreVertical,
} from "lucide-react";
import { cn } from "../lib/utils";
import { fmtDate, InternalHandoverBadge, InternalStatusBadge, InternalExpiryCell } from "./ResourceHelpers";
import { UserResource } from "@/types/user-resource";
import { ResourceRow } from "./ResourceRow";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "./ui/dropdown-menu";

interface BatchGroupProps {
  batchId: string;
  resources: UserResource[];
  selectedIds: Set<string>;
  onToggleItem: (id: string) => void;
  isOpen: boolean;
  onToggleExpand: (id: string) => void;
  onPrintBatch: (batchId: string) => void;
  onSignBatch: (batchId: string) => void;
  onAddToBatch: (batchId: string, resources: UserResource[]) => void;
  onUpdateBatchStatus?: (batchId: string, status: string) => void;
  onRecall: (item: UserResource) => void;
  onEdit: (item: UserResource) => void;
  onDelete: (id: string) => void;
  onPrintSingle: (item: UserResource) => void;
  onSignSingle: (item: UserResource) => void;
  onPrintFromTemplate: (item: UserResource) => void;
  onPrintBatchFromTemplate: (
    batchId: string,
    resources: UserResource[],
  ) => void;
  onRecallBatch: (resources: UserResource[]) => void;
  onCloneBatch: (batchId: string, resources: UserResource[]) => void;
  canEdit: boolean;
  canDelete: boolean;
  stt: string | number;
}

export const BatchGroupComponent = memo(
  ({
    batchId,
    resources,
    selectedIds,
    onToggleItem,
    isOpen,
    onToggleExpand,
    onPrintBatch,
    onSignBatch,
    onAddToBatch,
    onUpdateBatchStatus,
    onRecall,
    onEdit,
    onDelete,
    onPrintSingle,
    onSignSingle,
    onPrintFromTemplate,
    onPrintBatchFromTemplate,
    onRecallBatch,
    onCloneBatch,
    canEdit,
    canDelete,
    stt,
  }: BatchGroupProps) => {
    const allSelected =
      resources.length > 0 && resources.every((r) => selectedIds.has(r.id));
    const anySelected = resources.some((r) => selectedIds.has(r.id));
    const firstItem = resources[0];

    // Logic: determine batch-level handover status
    const statuses = resources.map((r) => r.handover_status);
    const isAllCompleted = statuses.every((s) => s === "COMPLETED");
    const isAnyInProgress = statuses.some((s) => s === "IN_PROGRESS");
    const batchStatus = isAllCompleted
      ? "COMPLETED"
      : isAnyInProgress
        ? "IN_PROGRESS"
        : "NOT_STARTED";

    // Logic: determine batch-level resource status
    const resourceStatuses = resources.map((r) => r.status || "ACTIVE");
    const isAnyRevoked = resourceStatuses.some((s) => s === "REVOKED");
    const isAnyExpired = resourceStatuses.some((s) => s === "EXPIRED");
    const isAllActive = resourceStatuses.every((s) => s === "ACTIVE");
    const batchResourceStatus = isAnyRevoked
      ? "REVOKED"
      : isAnyExpired
        ? "EXPIRED"
        : isAllActive
          ? "ACTIVE"
          : resourceStatuses[0] || "ACTIVE";

    // Format batch display code
    const displayCode =
      batchId?.startsWith("BBBG-") ||
      batchId?.startsWith("BB-") ||
      batchId?.startsWith("BG-")
        ? batchId
        : batchId
          ? `BBBG-${batchId.padStart(5, "0")}`
          : "KHÔNG CÓ ĐỢT";

    return (
      <div className="border-b border-slate-200">
        <div
          className={cn(
            "data-row-styled bg-slate-50 hover:bg-slate-100/80 cursor-pointer select-none",
            isOpen && "bg-slate-100/50",
          )}
          onClick={() => onToggleExpand(batchId)}
        >
          {/* Column 1: STT */}
          <div className="text-center font-mono text-[11px] text-slate-400 font-semibold">
            {stt}
          </div>

          {/* Column 2: Checkbox */}
          <div
            className="flex justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={allSelected}
              ref={(el) =>
                el && (el.indeterminate = anySelected && !allSelected)
              }
              onChange={(e) => {
                resources.forEach((r) => {
                  if (allSelected) {
                    if (selectedIds.has(r.id)) onToggleItem(r.id);
                  } else {
                    if (!selectedIds.has(r.id)) onToggleItem(r.id);
                  }
                });
              }}
              className="h-3.5 w-3.5 rounded border-gray-300 text-primary cursor-pointer"
            />
          </div>

          {/* Column 3: Mã NV / Nhân viên */}
          <div className="flex flex-col min-w-0">
            <span
              className="text-xs font-semibold truncate text-slate-800"
              title={firstItem.profiles?.full_name}
            >
              {firstItem.profiles?.full_name || "—"}
            </span>
            <span className="text-[10px] font-mono font-medium text-slate-500">
              {firstItem.profiles?.employee_code || "—"}
            </span>
          </div>

          {/* Column 4: Phòng ban */}
          <div className="flex flex-col min-w-0 pr-2">
            <span className="text-[10px] text-muted-foreground truncate">
              {firstItem.profiles?.department || "—"}
            </span>
            <span className="text-[9px] text-muted-foreground truncate opacity-70">
              {firstItem.profiles?.position || "—"}
            </span>
          </div>

          {/* Column 5: Thông tin tài nguyên (Batch info) */}
          <div className="flex items-center gap-1.5">
            <Badge
              variant="outline"
              className="text-[9px] px-1 h-4 bg-white border-slate-200 text-slate-500 font-medium"
            >
              {resources.length} tài nguyên
            </Badge>
            <span className="font-mono text-[10px] font-bold text-slate-800 bg-slate-200/50 px-1.5 py-0.5 rounded border border-slate-300/40">
              {displayCode}
            </span>
          </div>

          {/* Column 6: Trạng thái */}
          <div>
            <InternalStatusBadge status={batchResourceStatus} />
          </div>

          {/* Column 7: Bàn giao */}
          <div onClick={(e) => e.stopPropagation()}>
            {onUpdateBatchStatus ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  asChild
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="cursor-pointer group flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-200/50 transition-all border border-slate-200/40">
                    <InternalHandoverBadge status={batchStatus} />
                    <ChevronsUpDown className="w-2.5 h-2.5 text-slate-400 group-hover:text-slate-500 transition-colors" />
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52">
                  <DropdownMenuLabel className="text-[10px] uppercase text-slate-400">
                    Trạng thái đợt
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onUpdateBatchStatus(batchId, "NOT_STARTED")}
                  >
                    <div className="w-2 h-2 rounded-full bg-blue-500 mr-2" />{" "}
                    Chờ bàn giao
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onUpdateBatchStatus(batchId, "IN_PROGRESS")}
                  >
                    <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2" />{" "}
                    Đang thực hiện
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onUpdateBatchStatus(batchId, "COMPLETED")}
                  >
                    <div className="w-2 h-2 rounded-full bg-green-500 mr-2" />{" "}
                    Hoàn thành tất cả
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onUpdateBatchStatus(batchId, "NA")}
                  >
                    <div className="w-2 h-2 rounded-full bg-slate-300 mr-2" />{" "}
                    Không áp dụng (N/A)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <InternalHandoverBadge status={batchStatus} />
            )}
          </div>

          {/* Column 8: Ngày cấp */}
          <div className="text-[10px] font-mono text-slate-500">
            {fmtDate(firstItem.allocated_date)}
          </div>

          {/* Column 9: Hạn dùng / Thu hồi */}
          <div>
            {(() => {
              const revoked = resources.find(
                (r) => r.status === "REVOKED" && r.recall_date,
              );
              if (revoked) {
                return (
                  <div className="flex flex-col">
                    <span className="text-[9px] text-red-500 font-bold uppercase">
                      Đã thu hồi
                    </span>
                    <span className="text-[10px] font-mono text-red-600 font-bold">
                      {fmtDate(revoked.recall_date)}
                    </span>
                  </div>
                );
              }
              const expiring = resources.find((r) => r.expiry_date);
              if (expiring) {
                return <InternalExpiryCell date={expiring.expiry_date} />;
              }
              return (
                <span className="text-[10px] text-slate-400 opacity-60 font-mono">
                  —
                </span>
              );
            })()}
          </div>

          {/* Column 10: Thao tác */}
          <div
            className="flex items-center justify-end gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-[11px] font-semibold gap-1 px-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm"
              onClick={() => onPrintBatch(batchId)}
            >
              <Printer className="h-3 w-3" />
              <span className="text-[11px] font-semibold">In nhanh</span>
            </Button>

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
              <DropdownMenuContent align="end" className="w-48">
                {canEdit && (
                  <DropdownMenuItem
                    onClick={() => onAddToBatch(batchId, resources)}
                  >
                    <Plus className="h-4 w-4 mr-2" /> Thêm vào đợt
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => onPrintBatchFromTemplate(batchId, resources)}
                >
                  <Wrench className="h-4 w-4 mr-2" /> In từ mẫu
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onCloneBatch(batchId, resources)}
                >
                  <Copy className="h-4 w-4 mr-2" /> Nhân bản đợt
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onSignBatch(batchId)}>
                  <LinkIcon className="h-4 w-4 mr-2" /> Ký online đợt
                </DropdownMenuItem>
                {canEdit && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onRecallBatch(resources)}
                      className="text-red-600 focus:text-red-600 focus:bg-red-50"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" /> Thu hồi đợt
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex items-center justify-center w-4 h-4 ml-0.5">
              <ChevronsUpDown
                className={cn(
                  "h-3.5 w-3.5 text-slate-400 transition-all duration-200",
                  isOpen ? "rotate-180 text-slate-600" : "",
                )}
              />
            </div>
          </div>
        </div>

        {isOpen && (
          <div className="bg-slate-50/10">
            {resources.map((item, idx) => (
              <ResourceRow
                key={item.id}
                item={item}
                selected={selectedIds.has(item.id)}
                onToggle={onToggleItem}
                onRecall={onRecall}
                onEdit={onEdit}
                onDelete={onDelete}
                onPrint={onPrintSingle}
                onSign={onSignSingle}
                onPrintFromTemplate={onPrintFromTemplate}
                canEdit={canEdit}
                canDelete={canDelete}
                stt={`${stt}.${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    );
  },
);

BatchGroupComponent.displayName = "BatchGroupComponent";
