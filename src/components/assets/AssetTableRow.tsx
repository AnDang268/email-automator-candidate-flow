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
  MoreVertical,
  Folder,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AssetTableRowProps {
  asset: any;
  index: number;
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
  index,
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
      <TableCell style={{ width: `${columnWidths.checkbox || 50}px` }}>
        <input
          type="checkbox"
          checked={selectedIds.has(asset.id)}
          onChange={() => onSelectToggle(asset)}
          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
        />
      </TableCell>
      <TableCell style={{ width: `${columnWidths.stt || 60}px` }} className="font-mono text-center text-xs num">
        {index}
      </TableCell>
      <TableCell style={{ width: `${columnWidths.asset_code || 130}px` }}>
        <div className="font-mono text-sm truncate">{asset.asset_code}</div>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.label_asset_code || 120}px` }}>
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
      <TableCell style={{ width: `${columnWidths.printQty || 80}px` }}>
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
      <TableCell style={{ width: `${columnWidths.asset_name || 220}px` }}>
        <div className="flex flex-col gap-0.5">
          <div className="font-medium truncate" title={asset.asset_name}>
            {asset.asset_name}
          </div>
          {asset.employee_id ? (
            <div className="text-xs text-muted-foreground flex items-center gap-1 truncate">
              <User className="h-3 w-3 flex-shrink-0" />
              {employees.find((e) => e.id === asset.employee_id)?.full_name ||
                "N/A"}
            </div>
          ) : null}
          {(() => {
            const folderMatch = asset.notes?.match(/\[Thư mục:\s*([^\]]+)\]/i);
            const folderName = folderMatch ? folderMatch[1].trim() : null;
            if (folderName) {
              return (
                <div className="flex items-center gap-1 mt-0.5">
                  <span
                    className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200/70 px-1.5 py-0.5 rounded text-[11px] font-medium max-w-[200px] truncate"
                    title={`Thư mục lưu trữ: ${folderName}`}
                  >
                    <Folder className="h-3 w-3 text-amber-600 shrink-0" />
                    <span className="truncate">{folderName}</span>
                  </span>
                </div>
              );
            }
            return null;
          })()}
        </div>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.category || 120}px` }}>
        <Badge variant="outline" className="gap-1 truncate">
          <span>{categoryInfo.icon}</span>
          {categoryInfo.label}
        </Badge>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.department || 120}px` }}>
        <Badge variant="secondary" className="truncate">
          {asset.department}
        </Badge>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.status || 120}px` }}>
        <Badge className={`${statusInfo.color} truncate`}>
          {statusInfo.icon} {statusInfo.label}
        </Badge>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.condition || 110}px` }}>
        <Badge className={`${conditionInfo.color} truncate`}>
          {conditionInfo.icon} {conditionInfo.label}
        </Badge>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.quantity || 90}px` }}>
        <div className="flex flex-col">
          <span className="font-medium">{asset.quantity || 1}</span>
          {asset.quantity_allocated && asset.quantity_allocated > 0 ? (
            <span className="text-xs text-muted-foreground">
              Đã dùng: {asset.quantity_allocated}
            </span>
          ) : null}
        </div>
      </TableCell>
      <TableCell style={{ width: `${columnWidths.price || 120}px` }}>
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
      <TableCell style={{ width: `${columnWidths.actions || 100}px` }}>
        <div className="flex items-center justify-end gap-1">
          {canEdit && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onEdit(asset)}
              className="h-8 w-8 p-0 hover:bg-zinc-100"
              title="Sửa"
            >
              <Edit className="h-4 w-4 text-zinc-600" />
            </Button>
          )}

          <AlertDialog>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 hover:bg-zinc-100"
                  title="Thao tác khác"
                >
                  <MoreVertical className="h-4 w-4 text-zinc-600" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 p-1.5 rounded-xl shadow-xl border-zinc-100">
                <DropdownMenuItem
                  onClick={() => onPrint([asset])}
                  className="rounded-lg gap-2 cursor-pointer py-2"
                >
                  <Printer className="h-4 w-4 text-zinc-500" />
                  <span>In tem nhãn</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => onMaintenance(asset)}
                  className="rounded-lg gap-2 cursor-pointer py-2"
                >
                  <Wrench className="h-4 w-4 text-zinc-500" />
                  <span>Bảo trì / Sửa chữa</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => onHistory(asset)}
                  className="rounded-lg gap-2 cursor-pointer py-2"
                >
                  <History className="h-4 w-4 text-zinc-500" />
                  <span>Lịch sử luân chuyển</span>
                </DropdownMenuItem>

                {asset.status === "DISPOSED" && (
                  <DropdownMenuItem
                    onClick={() => onDisposalReport([asset])}
                    className="rounded-lg gap-2 cursor-pointer py-2 text-orange-600 hover:text-orange-700"
                  >
                    <FileText className="h-4 w-4 text-orange-500" />
                    <span>In biên bản thanh lý</span>
                  </DropdownMenuItem>
                )}

                {canDelete && (
                  <>
                    <div className="my-1 border-t border-zinc-100" />
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem
                        className="rounded-lg gap-2 cursor-pointer py-2 text-red-600 hover:text-red-700 focus:text-red-700 focus:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                        <span>Xóa tài sản</span>
                      </DropdownMenuItem>
                    </AlertDialogTrigger>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <AlertDialogContent className="rounded-2xl max-w-md border-zinc-100 shadow-2xl">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-zinc-900 font-bold text-lg">
                  Xác nhận xóa tài sản?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-zinc-500 text-sm">
                  Hành động này không thể hoàn tác. Tài sản{" "}
                  <strong className="text-zinc-800 font-semibold">
                    "{asset.asset_name}"
                  </strong>{" "}
                  sẽ bị xóa vĩnh viễn khỏi hệ thống.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="gap-2">
                <AlertDialogCancel className="rounded-xl border-zinc-200 text-zinc-600 hover:bg-zinc-50">
                  Hủy
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(asset.id)}
                  className="rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold transition-all"
                >
                  Xác nhận xóa
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </TableCell>
    </TableRow>
  );
};
