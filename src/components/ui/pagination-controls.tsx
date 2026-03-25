import React from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  itemsPerPage: number;
  label: string;
}

/**
 * Unified Pagination Controls used across Master Data tabs
 */
export const PaginationControls = ({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  totalItems, 
  itemsPerPage, 
  label 
}: PaginationControlsProps) => {
  if (totalItems === 0) return null;
  
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 px-4 py-5 border-t border-gray-100 bg-white/50 backdrop-blur-sm rounded-b-lg">
      <div className="text-sm text-muted-foreground order-2 sm:order-1 flex items-center gap-2">
        <span className="flex h-2 w-2 rounded-full bg-primary/40 animate-pulse" />
        Hiển thị <span className="font-semibold text-foreground">{(currentPage - 1) * itemsPerPage + 1}</span> đến <span className="font-semibold text-foreground">{Math.min(currentPage * itemsPerPage, totalItems)}</span> trong <span className="font-semibold text-foreground">{totalItems}</span> {label}
      </div>
      <div className="flex items-center gap-2 order-1 sm:order-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="h-9 px-3 gap-1 hover:bg-primary/5 transition-colors border-gray-200"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden xs:inline">Trước</span>
        </Button>
        <div className="flex items-center justify-center h-9 px-3 text-sm font-semibold bg-primary/5 text-primary rounded-md min-w-[5rem]">
          {currentPage} / {totalPages}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="h-9 px-3 gap-1 hover:bg-primary/5 transition-colors border-gray-200"
        >
          <span className="hidden xs:inline">Sau</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
