/**
 * 📏 Resizable Table Head Component
 *
 * Enhanced table header with column resize handles
 * - Draggable resize handle on right edge
 * - Visual feedback during resize
 * - Maintains minimum width constraints
 */

import * as React from "react";
import { cn } from "@/lib/utils";
import { GripVertical } from "lucide-react";

interface ResizableTableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  columnKey: string;
  width?: number;
  minWidth?: number;
  onResizeStart?: (columnKey: string, startX: number) => void;
  isResizing?: boolean;
}

export const ResizableTableHead = React.forwardRef<
  HTMLTableCellElement,
  ResizableTableHeadProps
>(({
  className,
  children,
  columnKey,
  width,
  minWidth = 80,
  onResizeStart,
  isResizing = false,
  style,
  ...props
}, ref) => {
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onResizeStart) {
      onResizeStart(columnKey, e.clientX);
    }
  };

  return (
    <th
      ref={ref}
      className={cn(
        "h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0 relative group",
        isResizing && "select-none",
        className
      )}
      style={{
        ...style,
        width: width ? `${width}px` : undefined,
        minWidth: minWidth ? `${minWidth}px` : undefined,
      }}
      {...props}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1 truncate">{children}</div>

        {/* Resize Handle */}
        {onResizeStart && (
          <div
            className={cn(
              "absolute right-0 top-0 h-full w-1 cursor-col-resize",
              "hover:bg-primary/50 active:bg-primary",
              "opacity-0 group-hover:opacity-100 transition-opacity",
              isResizing && "opacity-100 bg-primary"
            )}
            onMouseDown={handleMouseDown}
          >
            <div className="absolute right-0 top-1/2 -translate-y-1/2 -translate-x-1/2">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>
        )}
      </div>
    </th>
  );
});

ResizableTableHead.displayName = "ResizableTableHead";
