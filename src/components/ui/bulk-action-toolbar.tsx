/**
 * 🗑️ Bulk Action Toolbar - Vercel Standard
 *
 * Reusable bulk selection and action toolbar
 * Pattern 8: Bulk Operations (Selection & Batch Actions)
 */

import { Button } from "@/components/ui/button";
import { Trash2, CheckCircle, XCircle } from "lucide-react";

interface BulkActionToolbarProps {
  selectedCount: number;
  totalCount: number;
  allSelected: boolean;
  onSelectAll: () => void;
  onBulkDelete?: () => void;
  onBulkEnable?: () => void;
  onBulkDisable?: () => void;
  itemName?: string;
}

export function BulkActionToolbar({
  selectedCount,
  totalCount,
  allSelected,
  onSelectAll,
  onBulkDelete,
  onBulkEnable,
  onBulkDisable,
  itemName = "mục",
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
        <div className="flex flex-wrap gap-2">
          {onBulkDelete && (
            <Button
              onClick={onBulkDelete}
              variant="destructive"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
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
        </div>
      )}
    </div>
  );
}
