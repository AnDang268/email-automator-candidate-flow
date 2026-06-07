import { TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User, Calendar, Edit, Printer, Trash2, Key, Globe, Layout, ShieldCheck, Mail, Database, Link as LinkIcon, RefreshCw, Copy } from "lucide-react";
import { InternalHandoverBadge } from "../ResourceHelpers";
import { useTranslation } from "react-i18next";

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
  canDelete = true
}: UserResourceTableRowProps) => {
  const { t } = useTranslation();

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'EMAIL_ACCOUNT': return <Mail className="h-4 w-4 text-blue-500" />;
      case 'HARDWARE_DEVICE': return <Layout className="h-4 w-4 text-teal-500" />;
      case 'VPN_ACCESS': return <ShieldCheck className="h-4 w-4 text-orange-500" />;
      case 'DATABASE_ACCESS': return <Database className="h-4 w-4 text-rose-500" />;
      default: return <Globe className="h-4 w-4 text-slate-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE': return <Badge variant="success" className="text-[10px] uppercase font-bold tracking-tighter">{t('userResources.statuses.ACTIVE')}</Badge>;
      case 'EXPIRED': return <Badge variant="destructive" className="text-[10px] uppercase font-bold tracking-tighter">{t('userResources.statuses.EXPIRED')}</Badge>;
      case 'REVOKED': return <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-tighter shadow-sm opacity-60">{t('userResources.statuses.REVOKED')}</Badge>;
      default: return <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-tighter">{t(`userResources.statuses.${status}`, { defaultValue: status })}</Badge>;
    }
  };

  return (
    <TableRow key={resource.id} className={resource.receiver_confirmed ? "bg-slate-50/30" : ""}>
      <TableCell className="w-[50px]">
        <input
          type="checkbox"
          checked={selectedIds.has(resource.id)}
          onChange={() => onSelectToggle(resource.id)}
          className="h-4 w-4 rounded border-gray-300 text-primary"
        />
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          {getTypeIcon(resource.resource_type)}
          <div className="flex flex-col">
            <span className="font-medium text-slate-900 leading-tight">{resource.resource_name}</span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
              {resource.resource_type.replace(/_/g, ' ')}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 font-medium text-slate-700">
            <User className="h-3.5 w-3.5 text-slate-400" />
            {resource.profiles?.full_name || resource.username || '---'}
          </div>
          <div className="text-[10px] text-muted-foreground flex items-center gap-1 pl-5">
            {resource.department || t('userResources.noDept', 'No Dept')} 
            {resource.location && ` • ${resource.location}`}
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-1">
          {resource.username && (
            <div className="flex items-center gap-1.5 text-xs font-mono bg-slate-100 w-fit px-1.5 py-0.5 rounded border border-slate-200">
              <span className="text-slate-400">@</span>{resource.username}
            </div>
          )}
          {resource.license_key && (
            <div className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 w-fit">
              <Key className="h-3 w-3" />
              <span className="font-mono">{resource.license_key.slice(0, 8)}...</span>
            </div>
          )}
          {resource.mfa_enabled && (
             <div className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 uppercase tracking-tighter">
               <ShieldCheck className="h-3 w-3" /> {t('userResources.mfaActive', 'MFA ACTIVE')}
             </div>
          )}
        </div>
      </TableCell>
      <TableCell>
        {getStatusBadge(resource.status)}
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {resource.handover_date ? new Date(resource.handover_date).toLocaleDateString('vi-VN') : '---'}
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <InternalHandoverBadge status={resource.handover_status || 'NOT_STARTED'} />
          </div>
            {resource.batch_id && (
              <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 font-mono border-blue-100 text-blue-600 bg-blue-50">
                B{resource.batch_id.padStart(3, '0')}
              </Badge>
            )}
          </div>
        </TableCell>
      <TableCell>
        <div className="flex flex-col">
          <span className="font-bold text-slate-700 text-sm">
            {resource.monthly_cost ? `${resource.monthly_cost.toLocaleString()} đ` : '---'}
          </span>
          {resource.billing_cycle && resource.billing_cycle !== 'na' && (
            <span className="text-[10px] text-muted-foreground uppercase font-semibold">/ {resource.billing_cycle}</span>
          )}
        </div>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1.5">
          {onRecall && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onRecall(resource)}
              className="h-8 w-8 p-0 text-slate-400 hover:text-amber-600 hover:bg-amber-50"
              title={t('userResources.actionRecall')}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
          {onSign && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onSign(resource)}
              className="h-8 w-8 p-0 text-slate-400 hover:text-blue-600 hover:bg-blue-50"
              title={t('userResources.actionSignLink')}
            >
              <LinkIcon className="h-4 w-4" />
            </Button>
          )}
          {onPrintFromTemplate && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onPrintFromTemplate(resource)}
              className="h-8 w-8 p-0 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
              title={t('userResources.actionPrintTemplate')}
            >
              <Printer className="h-4 w-4" />
            </Button>
          )}
          {onClone && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onClone(resource)}
              className="h-8 w-8 p-0 text-slate-400 hover:text-amber-600 hover:bg-amber-50"
              title={t('userResources.actionClone')}
            >
              <Copy className="h-4 w-4" />
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onPrint(resource)}
            className="h-8 w-8 p-0 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50"
            title={t('userResources.actionPrintHandover')}
          >
            <Printer className="h-4 w-4" />
          </Button>
          {canEdit && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onEdit(resource)}
              className="h-8 w-8 p-0 text-slate-600 hover:text-blue-600 hover:bg-blue-50"
              title={t('userResources.actionEdit')}
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
          {canDelete && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onDelete(resource.id)}
              className="h-8 w-8 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
              title={t('userResources.actionDelete')}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
};
