import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Enhanced Typography Components - Consistent styling for titles across the app
 */

// Enhanced Tab Trigger Component
export const EnhancedTabTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    value: string;
    children: React.ReactNode;
  }
>(({ className, children, ...props }, ref) => (
  <button
    ref={ref}
    className={cn(
      "tabs-trigger-enhanced inline-flex items-center justify-center whitespace-nowrap",
      "px-4 py-3 text-base font-semibold rounded-lg",
      "text-gray-600 hover:text-gray-800 hover:bg-white/50",
      "transition-all duration-200",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
      "disabled:pointer-events-none disabled:opacity-50",
      "data-[state=active]:bg-white data-[state=active]:text-blue-600",
      "data-[state=active]:shadow-md data-[state=active]:border",
      "data-[state=active]:border-blue-200 data-[state=active]:shadow-blue-500/10",
      className
    )}
    {...props}
  >
    {children}
  </button>
));
EnhancedTabTrigger.displayName = "EnhancedTabTrigger";

// Enhanced Stats Card Component
export const StatsCard = ({
  title,
  value,
  description,
  icon,
  trend,
  onClick,
  loading = false,
  className
}: {
  title: string;
  value: string | number;
  description?: string;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'stable';
  onClick?: () => void;
  loading?: boolean;
  className?: string;
}) => (
  <div
    className={cn(
      "bg-white rounded-lg border p-6 shadow-sm",
      "transition-all duration-200 hover:shadow-lg",
      onClick && "cursor-pointer hover:scale-[1.02]",
      className
    )}
    onClick={onClick}
  >
    <div className="flex items-center justify-between mb-3">
      <h3 className="stats-card-title text-base font-semibold text-gray-700">
        {title}
      </h3>
      {icon && <div className="h-5 w-5 text-gray-500">{icon}</div>}
    </div>

    <div className="mb-2">
      {loading ? (
        <div className="h-8 w-16 bg-gray-200 animate-pulse rounded" />
      ) : (
        <p className="text-3xl font-bold text-gray-900">{value}</p>
      )}
    </div>

    {description && (
      <p className="stats-card-description text-sm text-gray-600">
        {description}
      </p>
    )}

    {trend && (
      <div className={cn(
        "text-sm font-medium mt-2 flex items-center gap-1",
        trend === 'up' ? 'text-green-600' :
        trend === 'down' ? 'text-red-600' :
        'text-blue-600'
      )}>
        {trend === 'up' && '↗'}
        {trend === 'down' && '↘'}
        {trend === 'stable' && '→'}
        <span>
          {trend === 'up' ? 'Tăng' :
           trend === 'down' ? 'Giảm' :
           'Ổn định'}
        </span>
      </div>
    )}
  </div>
);

// Enhanced Page Header
export const PageHeader = ({
  title,
  description,
  badge,
  actions,
  breadcrumbs,
  className
}: {
  title: string;
  description?: string;
  badge?: string;
  actions?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  className?: string;
}) => (
  <div className={cn(
    'bg-gradient-to-r from-red-100 via-red-200 to-red-300 text-gray-900 shadow-lg border-b border-red-400',
    className
  )}>
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
      <div className="py-6 lg:py-8">
        {breadcrumbs && (
          <nav className="mb-4 text-sm text-gray-600">
            {breadcrumbs.map((crumb, index) => (
              <React.Fragment key={index}>
                {index > 0 && <span className="mx-2">/</span>}
                <span className={crumb.href ? 'hover:text-red-800 cursor-pointer font-medium' : ''}>
                  {crumb.label}
                </span>
              </React.Fragment>
            ))}
          </nav>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="page-header-title text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight" style={{color: '#b91c1c'}}>
                {title}
              </h1>
              {badge && (
                <span className="inline-flex px-3 py-1 text-xs font-medium bg-red-200 text-red-800 border border-red-400 rounded-full">
                  {badge}
                </span>
              )}
            </div>
            {description && (
              <p className="page-header-description text-lg text-gray-600 max-w-2xl">
                {description}
              </p>
            )}
          </div>

          {actions && (
            <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-2 lg:gap-3">
              {actions}
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);

// Enhanced Card Title
export const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, children, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      "card-title text-lg font-semibold text-gray-900 leading-tight",
      className
    )}
    {...props}
  >
    {children}
  </h3>
));
CardTitle.displayName = "CardTitle";

// Enhanced Section Header
export const SectionHeader = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, children, ...props }, ref) => (
  <h2
    ref={ref}
    className={cn(
      "section-header text-xl font-semibold text-gray-900 mb-4",
      className
    )}
    {...props}
  >
    {children}
  </h2>
));
SectionHeader.displayName = "SectionHeader";

// Utility function to apply enhanced styles
export const applyEnhancedStyles = {
  tabTrigger: "tabs-trigger-enhanced",
  statsTitle: "stats-card-title",
  statsDescription: "stats-card-description",
  pageTitle: "page-header-title",
  pageDescription: "page-header-description",
  cardTitle: "card-title",
  sectionHeader: "section-header",
  titleLarge: "title-large",
  titleMedium: "title-medium",
  titleSmall: "title-small"
};

// Export all utility classes for easy application
export const enhancedClasses = {
  // Tab styles
  tabTrigger: "px-4 py-3 text-base font-semibold rounded-lg text-gray-600 hover:text-gray-800 hover:bg-white/50 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-md data-[state=active]:border data-[state=active]:border-blue-200",

  // Stats styles
  statsTitle: "text-base font-semibold text-gray-700",
  statsDescription: "text-sm text-gray-600 mt-1",

  // Header styles
  pageTitle: "text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight",
  pageDescription: "text-lg text-gray-600 max-w-2xl",

  // Card styles
  cardTitle: "text-lg font-semibold text-gray-900 leading-tight mb-2",

  // Section styles
  sectionHeader: "text-xl font-semibold text-gray-900 mb-4",

  // Header button styles for better visibility
  headerButtonSecondary: "bg-red-200 text-red-800 border-red-400 hover:bg-red-300 hover:text-red-900",
  headerButtonOutline: "border-red-500 text-red-800 hover:bg-red-200 hover:text-red-900 bg-white"
};