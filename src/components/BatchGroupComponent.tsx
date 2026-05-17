import React, { memo } from "react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { 
  Printer, RefreshCw, Plus, Wrench, Link as LinkIcon, ChevronsUpDown, CheckCircle2, Copy 
} from "lucide-react";
import { cn } from "../lib/utils";
import { 
  fmtDate, InternalHandoverBadge 
} from "./ResourceHelpers";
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
  onPrintBatchFromTemplate: (batchId: string, resources: UserResource[]) => void;
  onRecallBatch: (resources: UserResource[]) => void;
  onCloneBatch: (batchId: string, resources: UserResource[]) => void;
  canEdit: boolean;
  canDelete: boolean;
}

export const BatchGroupComponent = memo(({ 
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
  canDelete
}: BatchGroupProps) => {
  const allSelected = resources.length > 0 && resources.every((r) => selectedIds.has(r.id));
  const anySelected = resources.some((r) => selectedIds.has(r.id));
  const firstItem = resources[0];

  // Logic: determine batch-level handover status
  const statuses = resources.map(r => r.handover_status);
  const isAllCompleted = statuses.every(s => s === 'COMPLETED');
  const isAnyInProgress = statuses.some(s => s === 'IN_PROGRESS');
  const batchStatus = isAllCompleted ? 'COMPLETED' : (isAnyInProgress ? 'IN_PROGRESS' : 'NOT_STARTED');
  
  // Format batch display code
  const displayCode = (batchId?.startsWith('BBBG-') || batchId?.startsWith('BB-') || batchId?.startsWith('BG-')) 
    ? batchId 
    : (batchId ? `BBBG-${batchId.padStart(5, '0')}` : "KHÔNG CÓ ĐỢT");

  return (
    <div className="border-b border-slate-200">
      <div className="batch-hdr-styled group" onClick={() => onToggleExpand(batchId)}>
        <div className="flex items-center gap-3">
          <input 
            type="checkbox" 
            checked={allSelected}
            ref={el => el && (el.indeterminate = anySelected && !allSelected)}
            onChange={(e) => {
              e.stopPropagation();
              resources.forEach(r => {
                if (allSelected) {
                  if (selectedIds.has(r.id)) onToggleItem(r.id);
                } else {
                  if (!selectedIds.has(r.id)) onToggleItem(r.id);
                }
              });
            }}
            className="h-4 w-4 rounded border-gray-300 text-primary cursor-pointer"
          />
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="batch-code-styled text-slate-800 font-bold">{displayCode}</span>
              <span className="text-sm font-semibold truncate text-slate-600">{firstItem.profiles?.full_name || "—"}</span>
            </div>
            <div className="flex items-center gap-2 opacity-70">
              <span className="batch-date-styled">{fmtDate(firstItem.allocated_date)}</span>
              {firstItem.profiles?.department && (
                <>
                  <span className="text-[10px]">•</span>
                  <span className="text-[11px] truncate">{firstItem.profiles.department}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10px] h-5 bg-slate-50 border-slate-200 text-slate-500 font-medium">
            {resources.length} tài nguyên
          </Badge>
          
          {onUpdateBatchStatus ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <div className="cursor-pointer group flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-slate-100 transition-all border border-transparent hover:border-slate-200">
                  <InternalHandoverBadge status={batchStatus} />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity">Cập nhật</span>
                  <ChevronsUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuLabel className="text-[10px] uppercase text-slate-400">Cập nhật trạng thái đợt</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onUpdateBatchStatus(batchId, 'NOT_STARTED'); }}>
                  <div className="w-2 h-2 rounded-full bg-blue-500 mr-2" /> Chờ bàn giao
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onUpdateBatchStatus(batchId, 'IN_PROGRESS'); }}>
                  <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2" /> Đang thực hiện
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onUpdateBatchStatus(batchId, 'COMPLETED'); }}>
                  <div className="w-2 h-2 rounded-full bg-green-500 mr-2" /> Hoàn thành tất cả
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onUpdateBatchStatus(batchId, 'NA'); }}>
                  <div className="w-2 h-2 rounded-full bg-slate-300 mr-2" /> Không áp dụng (N/A)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <InternalHandoverBadge status={batchStatus} />
          )}
        </div>
        
        <div className="ml-auto flex items-center gap-4">
          <div className="hidden lg:flex flex-col items-end gap-0.5 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
               <span className="opacity-60">IT:</span>
               <span className="font-medium text-slate-500">{firstItem.it_name || "—"}</span>
            </div>
            {firstItem.sender_name && (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="opacity-60">HR:</span>
                <span className="font-medium text-slate-500">{firstItem.sender_name}</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-1.5 h-full border-l border-slate-100 pl-4">
            {canEdit && (
              <Button variant="outline" size="sm" className="h-9 text-[10px] font-black uppercase tracking-tighter gap-1 px-3 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 shadow-sm" onClick={(e) => { e.stopPropagation(); onAddToBatch(batchId, resources); }}>
                <Plus className="h-4 w-4" /> Thêm vào đợt
              </Button>
            )}
            <Button variant="outline" size="sm" className="h-9 text-[10px] font-black uppercase tracking-tighter gap-1 px-3 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm" onClick={(e) => { e.stopPropagation(); onPrintBatch(batchId); }}>
              <Printer className="h-4 w-4" /> In nhanh
            </Button>
            <Button variant="outline" size="sm" className="h-9 text-[10px] font-black uppercase tracking-tighter gap-1 px-3 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 shadow-sm" onClick={(e) => { e.stopPropagation(); onRecallBatch(resources); }}>
              <RefreshCw className="h-4 w-4" /> Thu hồi đợt
            </Button>
            <Button variant="outline" size="sm" className="h-9 text-[10px] font-black uppercase tracking-tighter gap-1 px-3 border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 shadow-sm" onClick={(e) => { e.stopPropagation(); onPrintBatchFromTemplate(batchId, resources); }}>
              <Wrench className="h-4 w-4" /> In từ mẫu
            </Button>
            <Button variant="outline" size="sm" className="h-9 text-[10px] font-black uppercase tracking-tighter gap-1 px-3 border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 shadow-sm" onClick={(e) => { e.stopPropagation(); onCloneBatch(batchId, resources); }} title="Nhân bản phiếu bàn giao">
              <Copy className="h-4 w-4" /> Nhân bản
            </Button>
            <Button variant="outline" size="sm" className="h-9 text-[10px] font-black uppercase tracking-tighter gap-1 px-3 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm" onClick={(e) => { e.stopPropagation(); onSignBatch(batchId); }}>
              <LinkIcon className="h-4 w-4" /> Ký online
            </Button>
            <ChevronsUpDown className={cn("h-4 w-4 text-slate-300 transition-all duration-200 group-hover:text-slate-500", isOpen ? "rotate-180" : "")} />
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="bg-slate-50/20">
          {resources.map((item) => (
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
            />
          ))}
        </div>
      )}
    </div>
  );
});

BatchGroupComponent.displayName = "BatchGroupComponent";
