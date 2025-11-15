/**
 * 📄 Pagination Controls - Vercel Standard
 *
 * Reusable pagination component following Vercel Design Guidelines
 * Pattern 9: Pagination & Sorting
 */

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

export function PaginationControls({
  currentPage,
  totalPages,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
}: PaginationControlsProps) {
  // Calculate display info
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  // Generate smart page numbers (GitHub style)
  const getPageNumbers = (current: number, total: number): (number | 'ellipsis')[] => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    if (current <= 4) return [1, 2, 3, 4, 5, 'ellipsis', total];
    if (current >= total - 3) return [1, 'ellipsis', total - 4, total - 3, total - 2, total - 1, total];

    return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', total];
  };

  if (totalCount === 0) {
    return null;
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
      {/* Left: Result count */}
      <div className="text-sm text-muted-foreground">
        Hiển thị <span className="font-medium">{startItem}-{endItem}</span> trong tổng số <span className="font-medium">{totalCount}</span> kết quả
      </div>

      {/* Center: Page navigation */}
      {totalPages > 1 && (
        <Pagination className="sm:gap-1">
          <PaginationContent className="gap-1">
            <PaginationItem>
              <PaginationPrevious
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                className={`h-10 px-4 sm:h-9 sm:px-3 ${
                  currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'
                }`}
              />
            </PaginationItem>

            {getPageNumbers(currentPage, totalPages).map((pageNum, idx) => (
              pageNum === 'ellipsis' ? (
                <PaginationEllipsis key={`ellipsis-${idx}`} />
              ) : (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    onClick={() => onPageChange(pageNum as number)}
                    isActive={currentPage === pageNum}
                    className="cursor-pointer h-10 w-10 sm:h-9 sm:w-9"
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              )
            ))}

            <PaginationItem>
              <PaginationNext
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                className={`h-10 px-4 sm:h-9 sm:px-3 ${
                  currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'
                }`}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      {/* Right: Page size selector */}
      <Select
        value={pageSize.toString()}
        onValueChange={(val) => onPageSizeChange(Number(val))}
      >
        <SelectTrigger className="w-[130px] h-10 sm:h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {pageSizeOptions.map((size) => (
            <SelectItem key={size} value={size.toString()}>
              {size} / trang
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
