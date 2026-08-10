/**
 * 🔧 useResizableColumns Hook
 *
 * Custom hook for managing resizable table columns
 * - Handles column width state
 * - Persists widths to localStorage
 * - Provides resize handlers
 */

import { useState, useCallback, useEffect, useRef } from "react";

export interface ColumnConfig {
  key: string;
  minWidth?: number;
  defaultWidth?: number;
}

interface UseResizableColumnsProps {
  columns: ColumnConfig[];
  storageKey?: string;
}

export const useResizableColumns = ({
  columns,
  storageKey = "table-column-widths",
}: UseResizableColumnsProps) => {
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(
    () => {
      // Default widths to fall back on
      const defaultWidths = columns.reduce(
        (acc, col) => {
          acc[col.key] = col.defaultWidth || 150;
          return acc;
        },
        {} as Record<string, number>,
      );

      // Try to load from localStorage
      if (storageKey) {
        try {
          const saved = localStorage.getItem(storageKey);
          if (saved) {
            const parsed = JSON.parse(saved);
            // Merge defaults with saved to handle any new columns
            return {
              ...defaultWidths,
              ...parsed,
            };
          }
        } catch (error) {
          console.warn("Failed to load column widths from localStorage", error);
        }
      }

      return defaultWidths;
    },
  );

  const [resizingColumn, setResizingColumn] = useState<string | null>(null);
  const startXRef = useRef<number>(0);
  const startWidthRef = useRef<number>(0);

  // Save to localStorage when widths change
  useEffect(() => {
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(columnWidths));
      } catch (error) {
        console.warn("Failed to save column widths to localStorage", error);
      }
    }
  }, [columnWidths, storageKey]);

  const handleResizeStart = useCallback(
    (columnKey: string, startX: number) => {
      setResizingColumn(columnKey);
      startXRef.current = startX;
      startWidthRef.current = columnWidths[columnKey] || 150;
    },
    [columnWidths],
  );

  const handleResizeMove = useCallback(
    (currentX: number) => {
      if (!resizingColumn) return;

      const diff = currentX - startXRef.current;
      const column = columns.find((col) => col.key === resizingColumn);
      const minWidth = column?.minWidth || 80;
      const newWidth = Math.max(minWidth, startWidthRef.current + diff);

      setColumnWidths((prev) => ({
        ...prev,
        [resizingColumn]: newWidth,
      }));
    },
    [resizingColumn, columns],
  );

  const handleResizeEnd = useCallback(() => {
    setResizingColumn(null);
  }, []);

  // Mouse event handlers
  useEffect(() => {
    if (!resizingColumn) return;

    const handleMouseMove = (e: MouseEvent) => {
      handleResizeMove(e.clientX);
    };

    const handleMouseUp = () => {
      handleResizeEnd();
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [resizingColumn, handleResizeMove, handleResizeEnd]);

  const resetColumnWidths = useCallback(() => {
    const defaultWidths = columns.reduce(
      (acc, col) => {
        acc[col.key] = col.defaultWidth || 150;
        return acc;
      },
      {} as Record<string, number>,
    );

    setColumnWidths(defaultWidths);

    if (storageKey) {
      localStorage.removeItem(storageKey);
    }
  }, [columns, storageKey]);

  return {
    columnWidths,
    resizingColumn,
    handleResizeStart,
    resetColumnWidths,
  };
};
