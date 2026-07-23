import React from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ChevronRight } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

// Mobile-first responsive modal
interface ResponsiveModalProps {
  children: React.ReactNode;
  trigger: React.ReactNode;
  title: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "full";
}

export const ResponsiveModal: React.FC<ResponsiveModalProps> = ({
  children,
  trigger,
  title,
  description,
  size = "md",
}) => {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Drawer>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            {description && (
              <DrawerDescription>{description}</DrawerDescription>
            )}
          </DrawerHeader>
          <ScrollArea className="flex-1 px-4 pb-4">{children}</ScrollArea>
        </DrawerContent>
      </Drawer>
    );
  }

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    full: "max-w-[90vw] max-h-[90vh]",
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn(sizeClasses[size])}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <ScrollArea className="max-h-[60vh]">{children}</ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

// Mobile-optimized action sheet
interface ActionSheetProps {
  trigger: React.ReactNode;
  actions: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    variant?: "default" | "destructive";
    disabled?: boolean;
  }[];
  title?: string;
}

export const ActionSheet: React.FC<ActionSheetProps> = ({
  trigger,
  actions,
  title = "Tùy chọn",
}) => {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Sheet>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-lg">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-2">
            {actions.map((action, index) => (
              <Button
                key={index}
                variant={
                  action.variant === "destructive" ? "destructive" : "ghost"
                }
                className="w-full justify-start h-12 text-left"
                onClick={action.onClick}
                disabled={action.disabled}
              >
                {action.icon && <div className="mr-3">{action.icon}</div>}
                {action.label}
              </Button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: Use dropdown menu
  return (
    <div className="relative inline-block">
      {/* This would integrate with your existing dropdown menu component */}
      {trigger}
    </div>
  );
};

// Mobile-optimized list item
interface MobileListItemProps {
  title: string;
  subtitle?: string;
  description?: string;
  status?: {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
  };
  avatar?: React.ReactNode;
  metadata?: { label: string; value: string }[];
  actions?: React.ReactNode;
  onClick?: () => void;
  showChevron?: boolean;
}

export const MobileListItem: React.FC<MobileListItemProps> = ({
  title,
  subtitle,
  description,
  status,
  avatar,
  metadata,
  actions,
  onClick,
  showChevron = false,
}) => {
  return (
    <Card
      className={cn(
        "p-4 transition-all duration-200",
        onClick && "cursor-pointer hover:shadow-md active:scale-[0.98]",
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {avatar && <div className="flex-shrink-0 mt-0.5">{avatar}</div>}

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-semibold text-sm leading-5 truncate flex-1">
                {title}
              </h3>
              {status && (
                <Badge
                  variant={status.variant}
                  className="text-xs whitespace-nowrap"
                >
                  {status.label}
                </Badge>
              )}
            </div>

            {subtitle && (
              <p className="text-xs text-muted-foreground mb-1 truncate">
                {subtitle}
              </p>
            )}

            {description && (
              <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                {description}
              </p>
            )}

            {metadata && metadata.length > 0 && (
              <div className="space-y-1">
                {metadata.map((item, index) => (
                  <div key={index} className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{item.label}:</span>
                    <span className="font-medium truncate ml-2">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {actions}
          {showChevron && (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </div>
    </Card>
  );
};

// Mobile-optimized table alternative
interface MobileTableProps {
  data: Record<string, unknown>[];
  columns: {
    key: string;
    label: string;
    render?: (value: unknown, row: Record<string, unknown>) => React.ReactNode;
    priority: "high" | "medium" | "low"; // Controls visibility on mobile
  }[];
  onRowClick?: (row: Record<string, unknown>) => void;
  emptyState?: React.ReactNode;
}

export const MobileTable: React.FC<MobileTableProps> = ({
  data,
  columns,
  onRowClick,
  emptyState,
}) => {
  const isMobile = useIsMobile();

  if (data.length === 0 && emptyState) {
    return <div>{emptyState}</div>;
  }

  if (isMobile) {
    return (
      <div className="space-y-3">
        {data.map((row, index) => {
          const highPriorityCols = columns.filter(
            (col) => col.priority === "high",
          );
          const otherCols = columns.filter((col) => col.priority !== "high");

          return (
            <MobileListItem
              key={index}
              title={
                highPriorityCols[0]?.render
                  ? String(
                      highPriorityCols[0].render(
                        row[highPriorityCols[0].key],
                        row,
                      ),
                    )
                  : String(row[highPriorityCols[0]?.key] || "")
              }
              subtitle={
                highPriorityCols[1]
                  ? highPriorityCols[1].render
                    ? String(
                        highPriorityCols[1].render(
                          row[highPriorityCols[1].key],
                          row,
                        ),
                      )
                    : String(row[highPriorityCols[1].key] || "")
                  : undefined
              }
              metadata={otherCols.map((col) => ({
                label: col.label,
                value: col.render
                  ? String(col.render(row[col.key], row))
                  : String(row[col.key] || ""),
              }))}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              showChevron={!!onRowClick}
            />
          );
        })}
      </div>
    );
  }

  // Desktop: render as regular table
  return (
    <div className="rounded-md border">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            {columns.map((column) => (
              <th
                key={column.key}
                className="px-4 py-3 text-left font-medium text-muted-foreground"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr
              key={index}
              className={cn(
                "border-b hover:bg-muted/50",
                onRowClick && "cursor-pointer",
              )}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((column) => (
                <td key={column.key} className="px-4 py-3">
                  {column.render
                    ? column.render(row[column.key], row)
                    : String(row[column.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Mobile-optimized form layout
export const MobileFormLayout: React.FC<{
  children: React.ReactNode;
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}> = ({ children, title, description, actions }) => {
  return (
    <div className="space-y-6">
      {(title || description) && (
        <div className="space-y-1">
          {title && <h2 className="text-lg font-semibold">{title}</h2>}
          {description && (
            <p className="text-muted-foreground text-sm">{description}</p>
          )}
        </div>
      )}

      <div className="space-y-4">{children}</div>

      {actions && (
        <div className="sticky bottom-0 bg-background border-t p-4 -mx-4 mt-6">
          <div className="flex flex-col sm:flex-row gap-2">{actions}</div>
        </div>
      )}
    </div>
  );
};

// Touch-friendly button group
export const TouchButtonGroup: React.FC<{
  buttons: {
    label: string;
    onClick: () => void;
    variant?: "default" | "outline" | "secondary" | "destructive";
    disabled?: boolean;
    icon?: React.ReactNode;
  }[];
  orientation?: "horizontal" | "vertical";
}> = ({ buttons, orientation = "horizontal" }) => {
  return (
    <div
      className={cn(
        "flex gap-2 w-full",
        orientation === "vertical" ? "flex-col" : "flex-row",
      )}
    >
      {buttons.map((button, index) => (
        <Button
          key={index}
          variant={button.variant || "default"}
          onClick={button.onClick}
          disabled={button.disabled}
          className={cn(
            "min-h-[44px] touch-manipulation", // iOS recommended touch target size
            orientation === "horizontal" ? "flex-1" : "w-full",
          )}
        >
          {button.icon && <div className="mr-2">{button.icon}</div>}
          {button.label}
        </Button>
      ))}
    </div>
  );
};
