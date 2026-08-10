import React from "react";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ExpiringAssetsPanel } from "@/components/ExpiringAssetsPanel";
import { ArrowLeft } from "lucide-react";

// Responsive Container Component
export const ResponsiveContainer = ({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl",
      className,
    )}
    {...props}
  >
    {children}
  </div>
);

// Mobile-First Grid System
export const ResponsiveGrid = ({
  children,
  cols = { base: 1, sm: 2, lg: 3, xl: 4 },
  gap = "gap-4",
  className,
  ...props
}: {
  children: React.ReactNode;
  cols?: { base?: number; sm?: number; md?: number; lg?: number; xl?: number };
  gap?: string;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>) => {
  const gridCols = cn(
    `grid ${gap}`,
    cols.base && `grid-cols-${cols.base}`,
    cols.sm && `sm:grid-cols-${cols.sm}`,
    cols.md && `md:grid-cols-${cols.md}`,
    cols.lg && `lg:grid-cols-${cols.lg}`,
    cols.xl && `xl:grid-cols-${cols.xl}`,
    className,
  );

  return (
    <div className={gridCols} {...props}>
      {children}
    </div>
  );
};

// Professional Page Header with Standardized Red Background
export const PageHeader = ({
  title,
  description,
  badge,
  actions,
  breadcrumbs,
  showBack = false,
  onBackClick,
  metadata,
  className,
  children,
}: {
  title: string;
  description?: string;
  badge?: string;
  actions?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  showBack?: boolean;
  onBackClick?: () => void;
  metadata?: { label: string; value: string }[];
  className?: string;
  children?: React.ReactNode;
}) => (
  <div
    className={cn(
      "bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm",
      className,
    )}
  >
    <ResponsiveContainer>
      <div className="py-3 lg:py-4">
        {breadcrumbs && (
          <nav className="mb-2 text-xs md:text-sm text-slate-400 dark:text-slate-500 font-medium">
            {breadcrumbs.map((crumb, index) => (
              <React.Fragment key={index}>
                {index > 0 && (
                  <span className="mx-2 text-slate-300 dark:text-slate-700">
                    /
                  </span>
                )}
                <span
                  className={
                    crumb.href
                      ? "hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer transition-colors duration-200"
                      : ""
                  }
                >
                  {crumb.label}
                </span>
              </React.Fragment>
            ))}
          </nav>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex-1 flex items-center gap-3 min-w-0">
            {showBack && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onBackClick}
                className="text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white -ml-2 shrink-0 h-8 w-8"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                  {title}
                </h1>
                {badge && (
                  <Badge
                    variant="outline"
                    className="border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-semibold whitespace-nowrap px-2 py-0.5"
                  >
                    {badge}
                  </Badge>
                )}
              </div>
              {description && (
                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed truncate-sm line-clamp-2 font-medium">
                  {description}
                </p>
              )}
              {metadata && metadata.length > 0 && (
                <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {metadata.map((item, index) => (
                    <div key={index} className="flex gap-1.5 items-center">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {item.label}:
                      </span>
                      <span className="opacity-95">{item.value}</span>
                    </div>
                  ))}
                </div>
              )}
              {children && <div className="mt-2">{children}</div>}
            </div>
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2 lg:gap-3 shrink-0">
              {actions}
              <ExpiringAssetsPanel />
            </div>
          )}
          {!actions && (
            <div className="shrink-0">
              <ExpiringAssetsPanel />
            </div>
          )}
        </div>
      </div>
    </ResponsiveContainer>
  </div>
);

// Stats Card Component
export const StatsCard = ({
  title,
  value,
  description,
  icon,
  trend,
  onClick,
  loading = false,
}: {
  title: string;
  value: string | number;
  description?: string;
  icon?: React.ReactNode;
  trend?: "up" | "down" | "stable" | undefined;
  onClick?: () => void;
  loading?: boolean;
}) => (
  <Card
    className={cn(
      "card-executive relative overflow-hidden transition-all duration-200 hover:shadow-lg",
      onClick && "cursor-pointer hover:scale-[1.02]",
    )}
    onClick={onClick}
  >
    <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] gradient-gold-line opacity-70"></span>
    <CardHeader className="flex flex-row items-start justify-between space-y-0 p-0 pb-2">
      <CardTitle className="eyebrow block w-full text-left line-clamp-2 min-h-[2.4em] leading-normal pr-2">
        {title}
      </CardTitle>
      {icon && (
        <div className="h-4.5 w-4.5 text-muted-foreground shrink-0 mt-0.5">
          {icon}
        </div>
      )}
    </CardHeader>
    <CardContent className="text-left p-0">
      <div className="text-3xl font-bold font-display text-primary num mt-1">
        {loading ? (
          <div className="h-8 w-16 bg-muted animate-pulse rounded" />
        ) : (
          value
        )}
      </div>
      {description && (
        <p className="text-xs text-muted-foreground font-sans font-semibold mt-1.5">
          {description}
        </p>
      )}
      {trend && (
        <div
          className={cn(
            "text-xs font-semibold mt-1 flex items-center gap-1 w-fit",
            trend === "up"
              ? "text-green-600"
              : trend === "down"
                ? "text-red-600"
                : "text-blue-600",
          )}
        >
          {trend === "up" && "↗"}
          {trend === "down" && "↘"}
          {trend === "stable" && "→"}
          {trend === "up" ? "Tăng" : trend === "down" ? "Giảm" : "Ổn định"}
        </div>
      )}
    </CardContent>
  </Card>
);

// Action Button Group
export const ActionButtonGroup = ({
  actions,
  orientation = "horizontal",
  size = "default",
  context = "default",
}: {
  actions: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost";
    disabled?: boolean;
    loading?: boolean;
  }[];
  orientation?: "horizontal" | "vertical";
  size?: "sm" | "default" | "lg";
  context?: "default" | "header";
}) => (
  <div
    className={cn(
      "flex gap-2",
      orientation === "vertical" ? "flex-col" : "flex-row",
      "flex-wrap sm:flex-nowrap",
    )}
  >
    {actions.map((action, index) => (
      <Button
        key={index}
        variant={action.variant || "default"}
        size={size}
        onClick={action.onClick}
        disabled={action.disabled || action.loading}
        className={cn(
          "whitespace-nowrap font-medium transition-all duration-200 min-h-[44px] md:min-h-[40px] action-button",
          size === "sm" ? "px-3 py-2 text-xs" : "px-4 py-2 text-sm",
          context === "header" &&
            action.variant === "secondary" &&
            "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white",
          context === "header" &&
            action.variant === "outline" &&
            "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900",
        )}
        data-short-label={action.label}
      >
        {action.loading ? (
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
        ) : (
          action.icon && <span className="mr-2">{action.icon}</span>
        )}
        <span>{action.label}</span>
      </Button>
    ))}
  </div>
);

// List View Component with Filters
export const ListView = ({
  title,
  description,
  items,
  renderItem,
  filters,
  actions,
  loading = false,
  emptyState,
  pagination,
}: {
  title?: string;
  description?: string;
  items: unknown[];
  renderItem: (item: unknown, index: number) => React.ReactNode;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  loading?: boolean;
  emptyState?: React.ReactNode;
  pagination?: React.ReactNode;
}) => (
  <Card className="w-full">
    {(title || description || filters || actions) && (
      <CardHeader>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            {title && <CardTitle>{title}</CardTitle>}
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {actions && <div className="flex gap-2">{actions}</div>}
        </div>
        {filters && (
          <>
            <Separator className="my-4" />
            <div className="space-y-4">{filters}</div>
          </>
        )}
      </CardHeader>
    )}
    <CardContent>
      <ScrollArea className="w-full">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded" />
            ))}
          </div>
        ) : (items?.length || 0) === 0 ? (
          emptyState || (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Không có dữ liệu</p>
            </div>
          )
        ) : (
          <div className="space-y-2">
            {items.map((item, index) => (
              <div key={index}>{renderItem(item, index)}</div>
            ))}
          </div>
        )}
      </ScrollArea>
      {pagination && (
        <>
          <Separator className="my-4" />
          <div className="flex justify-center">{pagination}</div>
        </>
      )}
    </CardContent>
  </Card>
);

// Mobile-Optimized Card Layout
export const MobileCard = ({
  title,
  subtitle,
  content,
  actions,
  status,
  avatar,
  metadata,
}: {
  title: string;
  subtitle?: string;
  content?: React.ReactNode;
  actions?: React.ReactNode;
  status?: {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
  };
  avatar?: React.ReactNode;
  metadata?: { label: string; value: string }[];
}) => (
  <Card className="p-4 hover:shadow-md transition-shadow">
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        {avatar && <div className="flex-shrink-0">{avatar}</div>}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-sm truncate">{title}</h3>
            {status && (
              <Badge variant={status.variant} className="text-xs">
                {status.label}
              </Badge>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-muted-foreground mb-2 truncate">
              {subtitle}
            </p>
          )}
          {content && <div className="mb-3">{content}</div>}
          {metadata && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {metadata.map((item, index) => (
                <div key={index}>
                  <span className="font-medium">{item.label}:</span>{" "}
                  {item.value}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {actions && <div className="flex-shrink-0">{actions}</div>}
    </div>
  </Card>
);
