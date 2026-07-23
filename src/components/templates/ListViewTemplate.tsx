/**
 * List View Template Component
 *
 * Reusable layout for list-based pages with filters, search, bulk operations
 * Following Vercel UI Design Standards v2.1
 *
 * Usage:
 * <ListViewTemplate
 *   title="Manage Items"
 *   items={items}
 *   renderItem={(item) => <ItemCard item={item} />}
 *   onBulkDelete={handleBulkDelete}
 *   filterOptions={['all', 'active', 'inactive']}
 * />
 */

import React, { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Plus,
  Search,
  Trash2,
  RefreshCw,
  AlertCircle,
  Download,
  CheckCircle,
  XCircle,
} from "lucide-react";

export interface ListViewTemplateProps<T> {
  // Data
  items: T[];
  isLoading?: boolean;

  // Display
  title?: string;
  description?: string;
  emptyMessage?: string;

  // Render functions
  renderItem: (item: T, index: number) => ReactNode;
  getItemId: (item: T) => string;
  isItemProtected?: (item: T) => boolean;

  // Actions
  onAdd?: () => void;
  onRefresh?: () => void;
  onSearch?: (query: string) => void;

  // Bulk operations
  enableBulkSelect?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (selectedIds: Set<string>) => void;
  bulkActions?: BulkAction[];

  // Filters
  filters?: FilterOption[];
  activeFilter?: string;
  onFilterChange?: (filter: string) => void;

  // Custom toolbar
  toolbarActions?: ReactNode;
}

export interface BulkAction {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  variant?: "default" | "outline" | "destructive";
  onClick: (selectedIds: Set<string>) => void | Promise<void>;
  confirmMessage?: string;
}

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export function ListViewTemplate<T>({
  items,
  isLoading = false,
  title,
  description,
  emptyMessage = "Chưa có dữ liệu",
  renderItem,
  getItemId,
  isItemProtected,
  onAdd,
  onRefresh,
  onSearch,
  enableBulkSelect = false,
  selectedIds = new Set(),
  onSelectionChange,
  bulkActions = [],
  filters,
  activeFilter,
  onFilterChange,
  toolbarActions,
}: ListViewTemplateProps<T>) {
  const handleSelectAll = () => {
    if (!onSelectionChange) return;

    if (selectedIds.size === items.length) {
      onSelectionChange(new Set());
    } else {
      const selectableIds = items
        .filter((item) => !isItemProtected?.(item))
        .map((item) => getItemId(item));
      onSelectionChange(new Set(selectableIds));
    }
  };

  const handleSelectToggle = (id: string) => {
    if (!onSelectionChange) return;

    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    onSelectionChange(newSelected);
  };

  const handleBulkAction = async (action: BulkAction) => {
    if (selectedIds.size === 0) return;

    if (action.confirmMessage) {
      const confirmed = confirm(
        action.confirmMessage.replace("{count}", String(selectedIds.size)),
      );
      if (!confirmed) return;
    }

    await action.onClick(selectedIds);
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <RefreshCw className="h-8 w-8 mx-auto mb-4 animate-spin text-muted-foreground" />
        <p className="text-muted-foreground">Đang tải dữ liệu...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      {(title || description) && (
        <div>
          {title && <h2 className="text-2xl font-bold">{title}</h2>}
          {description && (
            <p className="text-muted-foreground mt-1">{description}</p>
          )}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        {/* Left: Filters & Search */}
        <div className="flex flex-col sm:flex-row gap-3 flex-1 w-full sm:w-auto">
          {/* Filters */}
          {filters && filters.length > 0 && (
            <div className="flex gap-2">
              {filters.map((filter) => (
                <Button
                  key={filter.value}
                  variant={
                    activeFilter === filter.value ? "default" : "outline"
                  }
                  size="sm"
                  onClick={() => onFilterChange?.(filter.value)}
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  {filter.label}
                  {filter.count !== undefined && ` (${filter.count})`}
                </Button>
              ))}
            </div>
          )}

          {/* Search */}
          {onSearch && (
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                onChange={(e) => onSearch(e.target.value)}
                className="pl-9 min-h-[44px] md:min-h-[40px]"
              />
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex gap-2 w-full sm:w-auto">
          {/* Bulk actions */}
          {enableBulkSelect &&
            selectedIds.size > 0 &&
            bulkActions.map((action, index) => (
              <Button
                key={index}
                onClick={() => handleBulkAction(action)}
                variant={action.variant || "outline"}
                size="sm"
                className="min-h-[44px] md:min-h-[40px]"
              >
                {action.icon && <action.icon className="h-4 w-4 mr-2" />}
                {action.label.replace("{count}", String(selectedIds.size))}
              </Button>
            ))}

          {/* Custom toolbar actions */}
          {toolbarActions}

          {/* Refresh */}
          {onRefresh && (
            <Button
              onClick={onRefresh}
              variant="outline"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}

          {/* Add */}
          {onAdd && (
            <Button
              onClick={onAdd}
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add
            </Button>
          )}
        </div>
      </div>

      {/* Bulk selection toolbar */}
      {enableBulkSelect && items.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={selectedIds.size === items.length && items.length > 0}
            onChange={handleSelectAll}
            className="h-4 w-4 rounded border-gray-300"
          />
          <span className="text-muted-foreground">
            {selectedIds.size > 0
              ? `Đã chọn ${selectedIds.size} / ${items.length}`
              : "Chọn tất cả"}
          </span>
        </div>
      )}

      {/* List */}
      {items.length > 0 ? (
        <div className="space-y-2">
          {items.map((item, index) => {
            const itemId = getItemId(item);
            const isProtected = isItemProtected?.(item) || false;

            return (
              <div key={itemId} className="flex items-start gap-3">
                {/* Checkbox */}
                {enableBulkSelect && (
                  <input
                    type="checkbox"
                    checked={selectedIds.has(itemId)}
                    onChange={() => handleSelectToggle(itemId)}
                    disabled={isProtected}
                    className="h-4 w-4 mt-4 rounded border-gray-300"
                  />
                )}

                {/* Item content */}
                <div className="flex-1">{renderItem(item, index)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{emptyMessage}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

// Example usage:
/**
 * ```tsx
 * <ListViewTemplate
 *   title="AI Providers"
 *   description="Manage AI provider configurations"
 *   items={providers}
 *   getItemId={(p) => p.id}
 *   isItemProtected={(p) => p.isActive}
 *   renderItem={(provider) => (
 *     <Card>
 *       <CardContent className="p-4">
 *         <h4>{provider.name}</h4>
 *         <p>{provider.model}</p>
 *       </CardContent>
 *     </Card>
 *   )}
 *   enableBulkSelect
 *   selectedIds={selectedIds}
 *   onSelectionChange={setSelectedIds}
 *   bulkActions={[
 *     {
 *       label: 'Xóa {count} mục',
 *       icon: Trash2,
 *       variant: 'destructive',
 *       onClick: handleBulkDelete,
 *       confirmMessage: 'Xóa {count} item(s)?'
 *     }
 *   ]}
 *   filters={[
 *     { value: 'all', label: 'All', count: 10 },
 *     { value: 'active', label: 'Active', count: 3 },
 *     { value: 'inactive', label: 'Inactive', count: 7 },
 *   ]}
 *   activeFilter={filterType}
 *   onFilterChange={setFilterType}
 *   onAdd={handleAddNew}
 *   onRefresh={loadProviders}
 *   onSearch={handleSearch}
 * />
 * ```
 */
