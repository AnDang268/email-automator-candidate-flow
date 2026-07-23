import * as React from "react";
import { TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  User,
  Calendar,
  Edit,
  Wrench,
  Trash2,
  Printer,
  History,
  FileText,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

interface AssetTableRowProps {
  asset: any;
  selectedIds: Set<string>;
  onSelectToggle: (asset: any) => void;
  printQuantities: Record<string, number>;
  onPrintQuantityChange: (id: string, qty: number) => void;
  employees: any[];
  columnWidths: Record<string, number>;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (asset: any) => void;
  onMaintenance: (asset: any) => void;
  onDelete: (id: string) => void;
  onPrint: (assets: any[]) => void;
  onHistory: (asset: any) => void;
  onRecall?: (asset: any) => void;
  onDisposalReport: (assets: any[]) => void;
  getStatusInfo: (status: string) => any;
  getConditionInfo: (condition: string) => any;
  getCategoryInfo: (category: string) => any;
}

export const AssetTableRow = ({
  asset,
  selectedIds,
  onSelectToggle,
  printQuantities,
  onPrintQuantityChange,
  employees,
  columnWidths,
  canEdit,
  canDelete,
  onEdit,
  onMaintenance,
  onDelete,
  onPrint,
  onHistory,
  onRecall,
  onDisposalReport,
  getStatusInfo,
  getConditionInfo,
  getCategoryInfo,
}: AssetTableRowProps) => {
  const statusInfo = getStatusInfo(asset.status);
  const conditionInfo = getConditionInfo(asset.condition);
  const categoryInfo = getCategoryInfo(asset.category);

  return (
    <TableRow key={asset.id} className="asset-table-row">
      <TableCell style={{ width: `${columnWidths.checkbox}px` }}>
        <input
          type="checkbox"
          checked={selectedIds.has(asset.id)}
          onChange={() => onSelectToggle(asset)}
          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
        />
      </TableCell>
      <TableCell style={{ width: `${columnWidths.asset_code}px` }}>
        <div className="font-mono text-sm truncate">{asset.asset_code}</div>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.label_asset_code}px` }}>
        {asset.label_asset_code ? (
          <Badge
            variant="outline"
            className="font-mono text-[11px] bg-amber-50 text-amber-700 border-amber-200"
          >
            {asset.label_asset_code}
          </Badge>
        ) : (
          <span className="text-zinc-300 text-[10px] italic">Chưa gán</span>
        )}
      </TableCell>
      <TableCell className="w-[80px]">
        <Input
          type="number"
          min="1"
          max="50"
          className="h-8 w-14 text-center px-1"
          value={printQuantities[asset.id] || 1}
          onChange={(e) =>
            onPrintQuantityChange(asset.id, parseInt(e.target.value) || 1)
          }
        />
      </TableCell>
      <TableCell style={{ width: `${columnWidths.asset_name}px` }}>
        <div>
          <div className="font-medium truncate">{asset.asset_name}</div>
          {asset.employee_id && (
            <div className="text-xs text-muted-foreground flex items-center gap-1 truncate">
              <User className="h-3 w-3 flex-shrink-0" />
              {employees.find((e) => e.id === asset.employee_id)?.full_name ||
                "N/A"}
            </div>
          )}
        </div>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.category}px` }}>
        <Badge variant="outline" className="gap-1 truncate">
          <span>{categoryInfo.icon}</span>
          {categoryInfo.label}
        </Badge>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.department}px` }}>
        <Badge variant="secondary" className="truncate">
          {asset.department}
        </Badge>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.status}px` }}>
        <Badge className={`${statusInfo.color} truncate`}>
          {statusInfo.icon} {statusInfo.label}
        </Badge>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.condition}px` }}>
        <Badge className={`${conditionInfo.color} truncate`}>
          {conditionInfo.icon} {conditionInfo.label}
        </Badge>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.quantity}px` }}>
        <div className="flex flex-col">
          <span className="font-medium">{asset.quantity || 1}</span>
          {asset.quantity_allocated && asset.quantity_allocated > 0 ? (
            <span className="text-xs text-muted-foreground">
              Đã dùng: {asset.quantity_allocated}
            </span>
          ) : null}
        </div>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.price}px` }}>
        <div className="text-sm truncate">
          {asset.purchase_price
            ? `${(asset.purchase_price / 1000000).toFixed(1)}M`
            : "-"}
          {asset.purchase_date && (
            <div className="text-xs text-muted-foreground flex items-center gap-1 truncate">
              <Calendar className="h-3 w-3 flex-shrink-0" />
              {new Date(asset.purchase_date).toLocaleDateString("vi-VN")}
            </div>
          )}
        </div>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.actions}px` }}>
        <div className="flex gap-2">
          {canEdit && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onEdit(asset)}
              className="min-h-[40px] min-w-[40px]"
              title="Sửa"
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => onMaintenance(asset)}
            className="min-h-[40px] min-w-[40px]"
            title="Lịch sử bảo trì / Sửa chữa"
          >
            <Wrench className="h-4 w-4" />
          </Button>
          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="min-h-[40px] min-w-[40px] text-red-500 hover:text-red-700"
                  title="Xóa"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Xác nhận xóa tài sản?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Hành động này không thể hoàn tác. Tài sản "
                    {asset.asset_name}" sẽ bị xóa khỏi hệ thống.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(asset.id)}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Xác nhận xóa
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Button
            size="sm"
            variant="default"
            onClick={() => onPrint([asset])}
            className="min-h-[40px] px-3 bg-blue-600 hover:bg-blue-700 text-white font-bold gap-2 ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            title="In tem"
          >
            <Printer className="h-4 w-4" />
            <span className="whitespace-nowrap">In tem</span>
          </Button>

          {asset.status === "DISPOSED" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onDisposalReport([asset])}
              className="min-h-[40px] px-3 border-red-200 text-red-600 hover:bg-red-50 font-bold gap-2 transition-colors"
              title="In biên bản thanh lý"
            >
              <FileText className="h-4 w-4" />
              <span className="whitespace-nowrap">In thanh lý</span>
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => onHistory(asset)}
            className="min-h-[40px] min-w-[40px] border-blue-200 text-blue-600 hover:bg-blue-50"
            title="Lịch sử luân chuyển / Cấp phát"
          >
            <History className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
};
