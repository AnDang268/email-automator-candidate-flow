/**
 * 🗑️ Bulk Action Toolbar - Vercel Standard
 *
 * Reusable bulk selection and action toolbar
 * Pattern 8: Bulk Operations (Selection & Batch Actions)
 */

import { Button } from "@/components/ui/button";
import { Trash2, CheckCircle, XCircle, Printer } from "lucide-react";

interface BulkActionToolbarProps {
  selectedCount: number;
  totalCount: number;
  allSelected: boolean;
  onSelectAll: () => void;
  onBulkDelete?: () => void;
  onBulkEnable?: () => void;
  onBulkDisable?: () => void;
  onPrint?: () => void;
  itemName?: string;
  actions?: React.ReactNode;
}

export function BulkActionToolbar({
  selectedCount,
  totalCount,
  allSelected,
  onSelectAll,
  onBulkDelete,
  onBulkEnable,
  onBulkDisable,
  onPrint,
  itemName = "mục",
  actions,
}: BulkActionToolbarProps) {
  if (totalCount === 0) return null;

  return (
    <div className="space-y-3">
      {/* Select All Checkbox */}
      <div className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={onSelectAll}
          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
        />
        <span className="text-muted-foreground">
          {selectedCount > 0
            ? `Đã chọn ${selectedCount} / ${totalCount} ${itemName}`
            : `Chọn tất cả ${totalCount} ${itemName}`}
        </span>
      </div>

      {/* Bulk Action Buttons */}
      {selectedCount > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          {onBulkDelete && (
            <Button
              onClick={onBulkDelete}
              variant="destructive"
              size="sm"
              className="min-h-[44px] md:min-h-[40px] font-bold shadow-md"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Xóa {selectedCount} {itemName}
            </Button>
          )}

          {onBulkEnable && (
            <Button
              onClick={onBulkEnable}
              variant="outline"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Bật {selectedCount} {itemName}
            </Button>
          )}

          {onBulkDisable && (
            <Button
              onClick={onBulkDisable}
              variant="outline"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Tắt {selectedCount} {itemName}
            </Button>
          )}

          {onPrint && (
            <Button
              onClick={onPrint}
              variant="default"
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white border-none gap-2 min-h-[44px] md:min-h-[40px] px-4 font-bold shadow-md"
            >
              <Printer className="h-4 w-4" />
              In {selectedCount} {itemName}
            </Button>
          )}

          {actions && (
            <div className="flex flex-wrap gap-2 items-center">
              {actions}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
