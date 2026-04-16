import React, { memo } from "react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { 
  RefreshCw, FileText, Link as LinkIcon, Edit, Trash2, Wrench 
} from "lucide-react";
import { cn } from "../lib/utils";
import { 
  fmtDate, RESOURCE_TYPE_LABELS, InternalStatusBadge, 
  InternalHandoverBadge, InternalExpiryCell 
} from "./ResourceHelpers";

export interface UserResource {
  id: string;
  user_id?: string;
  employee_id?: string;
  resource_type: string;
  resource_name: string;
  resource_description?: string;
  username?: string;
  password?: string;
  sub_modules?: string;
  access_url?: string;
  license_key?: string;
  allocated_date?: string;
  expiry_date?: string;
  status: string;
  handover_status: string;
  handover_to_user_id?: string | null;
  handover_date?: string;
  handover_notes?: string;
  alert_status?: string;
  days_until_expiry?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  device_serial?: string;
  recall_date?: string;
  recall_reason?: string;
  profiles?: {
    full_name?: string;
    email?: string;
    department?: string;
    position?: string;
    employee_code?: string;
  };
  batch_id?: string;
  assigned_at?: string;
  it_name?: string;
  it_dept?: string;
  it_user_id?: string;
  sender_name?: string;
  sender_dept?: string;
  sender_user_id?: string;
  details?: Record<string, any>;
  quantity?: number;
  next_billing_date?: string;
  registered_email?: string;
}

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
}

export const ResourceRow = memo(({ 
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
  canDelete
}: ResourceRowProps) => {
  const typeLabel = RESOURCE_TYPE_LABELS[item.resource_type] ?? item.resource_type;
  
  return (
    <div className={cn("data-row-styled", selected && "bg-red-50/50")}>
      <div className="flex justify-center">
        <input 
          type="checkbox" 
          checked={selected} 
          onChange={() => onToggle(item.id)} 
          className="h-4 w-4 rounded border-gray-300 text-primary cursor-pointer"
        />
      </div>

      <div className="flex flex-col min-w-0">
        <span className="text-sm font-semibold truncate" title={item.profiles?.full_name}>{item.profiles?.full_name || "—"}</span>
        <span className="text-xs font-mono font-medium text-slate-500">{item.profiles?.employee_code || "—"}</span>
      </div>

      <div className="flex flex-col min-w-0 pr-2">
        <span className="text-xs text-muted-foreground truncate">{item.profiles?.department}</span>
        <span className="text-xs text-muted-foreground truncate opacity-70">{item.profiles?.position}</span>
      </div>

      <div className="flex flex-col min-w-0">
        <span className="text-sm font-semibold truncate text-slate-800">{item.resource_name}</span>
        <div className="flex flex-wrap gap-1.5 mt-1">
          <Badge variant="outline" className="text-[10px] px-1.5 h-4.5 font-normal border-slate-200">{typeLabel}</Badge>
          {item.registered_email && <Badge variant="outline" className="text-[10px] px-1.5 h-4.5 font-normal border-blue-100 bg-blue-50/30 text-blue-600 truncate max-w-[120px]" title={`Reg: ${item.registered_email}`}>Reg: {item.registered_email}</Badge>}
          {item.details?.condition && <Badge variant="secondary" className="text-[10px] px-1.5 h-4.5 bg-teal-50 text-teal-700 border-teal-100 font-medium">{item.details.condition}</Badge>}
          {(item.quantity ?? 1) > 1 && <span className="text-[10px] text-slate-400 font-medium ml-1">SL: {item.quantity}</span>}
          {item.next_billing_date && <span className="text-[9px] bg-orange-100 text-orange-700 px-1 rounded flex items-center gap-1 font-bold"><RefreshCw className="w-2.5 h-2.5" /> {fmtDate(item.next_billing_date)}</span>}
        </div>
      </div>

      <div><InternalStatusBadge status={item.status} /></div>
      <div><InternalHandoverBadge status={item.handover_status} /></div>

      <div className="text-xs font-mono text-slate-500">{fmtDate(item.allocated_date)}</div>
      <div>
        {item.status === 'REVOKED' && item.recall_date ? (
          <div className="flex flex-col">
            <span className="text-[10px] text-red-500 font-bold uppercase">Đã thu hồi</span>
            <span className="text-xs font-mono text-red-600 font-bold">{fmtDate(item.recall_date)}</span>
          </div>
        ) : (
          <InternalExpiryCell date={item.expiry_date} />
        )}
      </div>

      <div className="flex items-center gap-1 justify-end">
        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-500 transition-colors" onClick={() => onPrintFromTemplate(item)} title="In từ mẫu"><Wrench className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary transition-colors" onClick={() => onPrint(item)} title="In biểu mẫu nhanh"><FileText className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary transition-colors" onClick={() => onSign(item)} title="Ký online nhanh"><LinkIcon className="h-4 w-4" /></Button>
        {canEdit && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-amber-600 transition-colors" onClick={() => onRecall(item)} title="Thu hồi"><RefreshCw className="h-4 w-4" /></Button>}
        {canEdit && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600 transition-colors" onClick={() => onEdit(item)} title="Sửa"><Edit className="h-4 w-4" /></Button>}
        {canDelete && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-600 transition-colors" onClick={() => onDelete(item.id)} title="Xóa"><Trash2 className="h-4 w-4" /></Button>}
      </div>
    </div>
  );
});

ResourceRow.displayName = "ResourceRow";
