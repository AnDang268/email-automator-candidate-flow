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

interface ResizableTableHeadProps
  extends React.ThHTMLAttributes<HTMLTableCellElement> {
  columnKey: string;
  width?: number;
  minWidth?: number;
  onResizeStart?: (columnKey: string, startX: number) => void;
  isResizing?: boolean;
}

export const ResizableTableHead = React.forwardRef<
  HTMLTableCellElement,
  ResizableTableHeadProps
>(
  (
    {
      className,
      children,
      columnKey,
      width,
      minWidth = 80,
      onResizeStart,
      isResizing = false,
      style,
      ...props
    },
    ref,
  ) => {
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
          "h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0 relative group overflow-visible",
          isResizing && "select-none bg-muted/30",
          className,
        )}
        style={{
          ...style,
          width: width ? `${width}px` : undefined,
          minWidth: minWidth ? `${minWidth}px` : undefined,
          position: "relative",
        }}
        {...props}
      >
        <div className="flex items-center justify-between">
          <div className="flex-1 truncate pr-2">{children}</div>

          {/* Resize Handle - Wider and more visible */}
          {onResizeStart && (
            <div
              className={cn(
                "absolute -right-2 top-0 h-full w-4 cursor-col-resize z-10",
                "flex items-center justify-center",
                "hover:bg-primary/20 active:bg-primary/30",
                "transition-colors",
                isResizing && "bg-primary/30",
              )}
              onMouseDown={handleMouseDown}
              style={{ touchAction: "none" }}
            >
              <div
                className={cn(
                  "w-[1px] h-5 bg-zinc-200 dark:bg-zinc-800 rounded-full transition-colors duration-150",
                  "group-hover:bg-primary/50",
                  isResizing && "bg-primary",
                )}
              />
            </div>
          )}
        </div>
      </th>
    );
  },
);

ResizableTableHead.displayName = "ResizableTableHead";
