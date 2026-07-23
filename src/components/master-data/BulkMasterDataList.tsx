/**
 * Bulk Master Data List Component
 * Unified pattern for all master data tabs with:
 * - Filter buttons (All/Active/Inactive)
 * - Bulk selection checkboxes
 * - Bulk actions (Enable/Disable/Delete)
 * - Protection rules (active items cannot be deleted)
 * - Pagination support
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  CheckCircle,
  XCircle,
  Trash2,
  Plus,
  Edit,
  AlertTriangle,
} from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { toast } from "@/components/ui/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type FilterType = "all" | "active" | "inactive";

interface MasterDataItem {
  id?: string | number;
  code?: string;
  label?: string;
  name?: string;
  is_active: boolean;
  isDefault?: boolean;
  sort_order?: number;
}

interface BulkMasterDataListProps<T extends MasterDataItem> {
  title: string;
  description: string;
  items: T[];
  loading?: boolean;
  onAdd: () => void;
  onEdit: (item: T) => void;
  onDelete: (id: string | number) => Promise<void>;
  onBulkEnable: (ids: (string | number)[], enabled: boolean) => Promise<void>;
  onBulkDelete: (ids: (string | number)[]) => Promise<void>;
  renderItem?: (item: T) => React.ReactNode;
  emptyState?: React.ReactNode;
  addButtonText?: string;
  // Pagination props
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
}

export default function BulkMasterDataList<T extends MasterDataItem>({
  title,
  description,
  items,
  loading = false,
  onAdd,
  onEdit,
  onDelete,
  onBulkEnable,
  onBulkDelete,
  renderItem,
  emptyState,
  addButtonText = "Thêm mục",
  currentPage = 1,
  totalPages = 1,
  onPageChange,
}: BulkMasterDataListProps<T>) {
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(
    new Set(),
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<T | null>(null);

  // Debug items and selection state
  useEffect(() => {
    console.log("BulkMasterDataList items changed:", {
      title,
      itemsLength: items.length,
      sampleItem: items[0],
      itemIds: items
        .map((item) => ({ id: item.id, type: typeof item.id }))
        .slice(0, 3),
      currentSelection: Array.from(selectedIds),
    });
    // Temporarily disable clearing selection to debug
    // setSelectedIds(_ => {
    //   const currentIds = new Set(items.map(item => item.id).filter(id => id !== undefined));
    //   const filteredSelected = new Set(Array.from(prev).filter(id => currentIds.has(id)));
    //   return filteredSelected;
    // });
  }, [items, title, selectedIds]);

  // Filter items based on current filter
  const filteredItems = items.filter((item) => {
    switch (filterType) {
      case "active":
        return item.is_active;
      case "inactive":
        return !item.is_active;
      default:
        return true;
    }
  });

  // Calculate counts
  const totalCount = items.length;
  const activeCount = items.filter((item) => item.is_active).length;
  const inactiveCount = totalCount - activeCount;

  // Check if item is protected (only default items should be protected from deletion)
  const isProtected = (item: T) => item.isDefault === true;

  // Handle select all
  const handleSelectAll = (checked: boolean | string) => {
    console.log("handleSelectAll called:", {
      checked,
      type: typeof checked,
      filteredItemsLength: filteredItems.length,
    });

    setSelectedIds((prev) => {
      const isChecked = checked === true || checked === "true";

      if (isChecked) {
        const selectableIds = filteredItems
          .filter((item) => !isProtected(item) && item.id !== undefined)
          .map((item) => item.id!)
          .filter((id): id is string | number => id !== undefined);
        console.log(
          "Selecting all IDs:",
          selectableIds,
          "from filtered items:",
          filteredItems.length,
        );
        console.log(
          "Protection check:",
          filteredItems.map((item) => ({
            id: item.id,
            name: item.label || item.name,
            isActive: item.is_active,
            isDefault: item.isDefault,
            isProtected: isProtected(item),
          })),
        );
        return new Set(selectableIds);
      } else {
        console.log("Clearing all selections");
        return new Set();
      }
    });
  };

  // Handle individual selection
  const handleSelectToggle = (
    id: string | number,
    checked: boolean | string,
  ) => {
    console.log("handleSelectToggle called:", {
      id,
      checked,
      type: typeof checked,
      currentSelected: Array.from(selectedIds),
    });

    // Force update by creating completely new Set
    setSelectedIds((prev: Set<string | number>) => {
      const newSelected = new Set(prev);
      const isChecked = checked === true || checked === "true";

      if (isChecked) {
        newSelected.add(id);
        console.log(
          "Added to selection:",
          id,
          "New selection:",
          Array.from(newSelected),
        );
      } else {
        newSelected.delete(id);
        console.log(
          "Removed from selection:",
          id,
          "New selection:",
          Array.from(newSelected),
        );
      }

      return newSelected;
    });
  };

  // Handle bulk enable/disable
  const handleBulkEnable = async (enabled: boolean) => {
    try {
      await onBulkEnable(Array.from(selectedIds), enabled);

      const action = enabled ? "bật" : "tắt";
      toast({
        title: "Thành công",
        description: `Đã ${action} ${selectedIds.size} mục`,
      });

      setSelectedIds(new Set());
    } catch (error) {
      console.error("Bulk enable error:", error);
      toast({
        title: "Lỗi",
        description: "Không thể thực hiện thao tác hàng loạt",
        variant: "destructive",
      });
    }
  };

  // Handle bulk delete
  const handleBulkDelete = async () => {
    // Check for protected items
    const protectedItems = Array.from(selectedIds).filter((id) => {
      const item = items.find((i) => i.id === id);
      return item && isProtected(item);
    });

    if (protectedItems.length > 0) {
      toast({
        title: "Không thể xóa",
        description: "Không thể xóa các mục đang hoạt động hoặc mặc định",
        variant: "destructive",
      });
      return;
    }

    setBulkDeleteDialogOpen(true);
  };

  const confirmBulkDelete = async () => {
    try {
      await onBulkDelete(Array.from(selectedIds));

      toast({
        title: "Thành công",
        description: `Đã xóa ${selectedIds.size} mục`,
      });

      setSelectedIds(new Set());
      setBulkDeleteDialogOpen(false);
    } catch (error) {
      console.error("Bulk delete error:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa các mục đã chọn",
        variant: "destructive",
      });
    }
  };

  // Handle single delete
  const handleSingleDelete = async (item: T) => {
    if (isProtected(item)) {
      toast({
        title: "Không thể xóa",
        description: "Không thể xóa mục đang hoạt động hoặc mặc định",
        variant: "destructive",
      });
      return;
    }

    setItemToDelete(item);
    setDeleteDialogOpen(true);
  };

  const confirmSingleDelete = async () => {
    if (!itemToDelete || itemToDelete.id === undefined) return;

    try {
      await onDelete(itemToDelete.id);

      toast({
        title: "Thành công",
        description: "Đã xóa mục thành công",
      });

      setDeleteDialogOpen(false);
      setItemToDelete(null);
    } catch (error) {
      console.error("Delete error:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa mục này",
        variant: "destructive",
      });
    }
  };

  // Default item renderer
  const defaultRenderItem = (item: T) => (
    <Card key={item.id} className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Checkbox
            checked={item.id !== undefined && selectedIds.has(item.id)}
            onCheckedChange={(checked) => {
              console.log("Individual checkbox clicked:", {
                itemId: item.id,
                itemName: item.label || item.name,
                checked,
                hasId: item.id !== undefined,
                isProtected: isProtected(item),
                currentSelection: Array.from(selectedIds),
              });
              return (
                item.id !== undefined && handleSelectToggle(item.id, checked)
              );
            }}
            disabled={isProtected(item) || item.id === undefined}
            className={
              isProtected(item) || item.id === undefined
                ? "opacity-50 cursor-not-allowed"
                : ""
            }
            aria-label={`Select ${item.label || item.name}`}
          />

          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium">{item.label || item.name}</span>
              {item.code && (
                <Badge variant="outline" className="text-xs">
                  {item.code}
                </Badge>
              )}
              <Badge variant={item.is_active ? "default" : "secondary"}>
                {item.is_active ? "Hoạt động" : "Không hoạt động"}
              </Badge>
              {item.isDefault && (
                <Badge
                  variant="outline"
                  className="bg-yellow-50 text-yellow-600 border-yellow-200"
                >
                  Mặc định
                </Badge>
              )}
            </div>
            {item.sort_order && (
              <span className="text-sm text-muted-foreground">
                Thứ tự: {item.sort_order}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(item)}
            className="min-h-[40px]"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleSingleDelete(item)}
            disabled={isProtected(item)}
            className={`min-h-[40px] ${isProtected(item) ? "opacity-50 cursor-not-allowed" : "text-red-600 hover:text-red-700"}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="p-4">
            <div className="animate-pulse space-y-2">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header handled by parent or simplified here */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between pb-2">
        <div>
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Button onClick={onAdd} className="min-h-[44px] md:min-h-[40px]">
          <Plus className="h-4 w-4 mr-2" />
          {addButtonText}
        </Button>
      </div>

      {/* Filter & Bulk Actions */}
      <div className="flex flex-col gap-4">
        {/* Filter Buttons */}
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={filterType === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("all")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            Tất cả ({totalCount})
          </Button>
          <Button
            variant={filterType === "active" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("active")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            Hoạt động ({activeCount})
          </Button>
          <Button
            variant={filterType === "inactive" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("inactive")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            Không hoạt động ({inactiveCount})
          </Button>
        </div>

        {/* Bulk Selection Status */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={
                selectedIds.size > 0 &&
                selectedIds.size ===
                  filteredItems.filter(
                    (item) => !isProtected(item) && item.id !== undefined,
                  ).length
              }
              onCheckedChange={handleSelectAll}
              aria-label="Chọn tất cả"
            />
            <span className="text-sm text-muted-foreground">
              {selectedIds.size > 0
                ? `Đã chọn ${selectedIds.size} / ${filteredItems.filter((item) => !isProtected(item)).length}`
                : "Chọn tất cả"}
            </span>
          </div>

          {/* Bulk Actions */}
          {selectedIds.size > 0 && (
            <div className="flex gap-2 flex-wrap">
              <Button
                onClick={() => handleBulkEnable(true)}
                variant="outline"
                size="sm"
                className="min-h-[44px] md:min-h-[40px]"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Bật {selectedIds.size} mục
              </Button>
              <Button
                onClick={() => handleBulkEnable(false)}
                variant="outline"
                size="sm"
                className="min-h-[44px] md:min-h-[40px]"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Tắt {selectedIds.size} mục
              </Button>
              <Button
                onClick={handleBulkDelete}
                variant="destructive"
                size="sm"
                className="min-h-[44px] md:min-h-[40px]"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Xóa {selectedIds.size} mục
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Items List */}
      <div className="space-y-3">
        {filteredItems.length === 0
          ? emptyState || (
              <Card className="p-8">
                <div className="text-center">
                  <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">
                    Không có dữ liệu
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    {filterType === "all"
                      ? "Chưa có mục nào được tạo"
                      : `Không có mục nào ở trạng thái ${filterType === "active" ? "hoạt động" : "không hoạt động"}`}
                  </p>
                  <Button onClick={onAdd}>
                    <Plus className="h-4 w-4 mr-2" />
                    {addButtonText}
                  </Button>
                </div>
              </Card>
            )
          : filteredItems.map((item) =>
              renderItem ? renderItem(item) : defaultRenderItem(item),
            )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && onPageChange && (
        <PaginationControls
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
          totalItems={filteredItems.length}
          itemsPerPage={items.length / totalPages || 15}
          label="mục"
        />
      )}

      {/* Delete Confirmation Dialogs */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa "
              {itemToDelete?.label || itemToDelete?.name}"? Hành động này không
              thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmSingleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={bulkDeleteDialogOpen}
        onOpenChange={setBulkDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa hàng loạt</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa {selectedIds.size} mục đã chọn? Hành
              động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmBulkDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Xóa {selectedIds.size} mục
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
