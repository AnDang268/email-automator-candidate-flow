/**
 * 🔍 Asset Table Header - Vercel Standard
 *
 * Reusable search and filter controls for asset management
 * Pattern 2: Search & Filter Controls
 */

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

interface AssetTableHeaderProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterOption[];
  activeFilter?: string;
  onFilterChange?: (value: string) => void;
}

export function AssetTableHeader({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Tìm kiếm...",
  filters,
  activeFilter,
  onFilterChange,
}: AssetTableHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between flex-wrap">
      {/* Search Input - Left side */}
      <div className="flex-1 w-full sm:max-w-none min-w-[280px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 min-h-[44px] md:min-h-[40px]"
          />
        </div>
      </div>

      {/* Filter Buttons - Right side */}
      {filters && filters.length > 0 && onFilterChange && (
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {filters.map((filter) => (
            <Button
              key={filter.value}
              variant={activeFilter === filter.value ? "default" : "outline"}
              size="sm"
              onClick={() => onFilterChange(filter.value)}
              className="min-h-[44px] md:min-h-[40px]"
            >
              {filter.label}
              {filter.count !== undefined && (
                <span className="ml-2 text-xs opacity-70">
                  ({filter.count})
                </span>
              )}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
