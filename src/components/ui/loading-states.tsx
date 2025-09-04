import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// Base loading spinner component
export const LoadingSpinner: React.FC<{
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ size = 'md', className }) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  };

  return (
    <div
      className={cn(
        'animate-spin rounded-full border-2 border-current border-t-transparent',
        sizeClasses[size],
        className
      )}
      role="status"
      aria-label="Đang tải"
    >
      <span className="sr-only">Đang tải...</span>
    </div>
  );
};

// Full page loading component
export const PageLoading: React.FC<{
  message?: string;
}> = ({ message = "Đang tải..." }) => (
  <div 
    className="min-h-[400px] flex items-center justify-center"
    role="status"
    aria-live="polite"
  >
    <div className="text-center space-y-4">
      <LoadingSpinner size="lg" />
      <p className="text-muted-foreground">{message}</p>
    </div>
  </div>
);

// Button loading state
export const ButtonLoading: React.FC<{
  children: React.ReactNode;
  loading: boolean;
  loadingText?: string;
}> = ({ children, loading, loadingText }) => (
  <>
    {loading && (
      <LoadingSpinner size="sm" className="mr-2" />
    )}
    <span className={loading && loadingText ? "sr-only sm:not-sr-only" : ""}>
      {loading && loadingText ? loadingText : children}
    </span>
    {loading && <span className="sr-only">Đang xử lý...</span>}
  </>
);

// Skeleton components for different content types
export const SkeletonCard: React.FC<{
  className?: string;
  showHeader?: boolean;
  lines?: number;
}> = ({ className, showHeader = true, lines = 3 }) => (
  <Card className={className}>
    {showHeader && (
      <CardHeader>
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </CardHeader>
    )}
    <CardContent className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton 
          key={i} 
          className={cn(
            "h-4",
            i === lines - 1 ? "w-2/3" : "w-full"
          )}
        />
      ))}
    </CardContent>
  </Card>
);

export const SkeletonTable: React.FC<{
  rows?: number;
  columns?: number;
  showHeader?: boolean;
}> = ({ rows = 5, columns = 4, showHeader = true }) => (
  <div className="space-y-4">
    {showHeader && (
      <div className="flex space-x-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-5 w-24" />
        ))}
      </div>
    )}
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <div key={rowIndex} className="flex space-x-4">
        {Array.from({ length: columns }).map((_, colIndex) => (
          <Skeleton 
            key={colIndex} 
            className={cn(
              "h-4",
              colIndex === 0 ? "w-32" : "w-24"
            )}
          />
        ))}
      </div>
    ))}
  </div>
);

export const SkeletonList: React.FC<{
  items?: number;
  showAvatar?: boolean;
}> = ({ items = 5, showAvatar = false }) => (
  <div className="space-y-4">
    {Array.from({ length: items }).map((_, i) => (
      <div key={i} className="flex items-start space-x-4">
        {showAvatar && (
          <Skeleton className="h-10 w-10 rounded-full" />
        )}
        <div className="space-y-2 flex-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
    ))}
  </div>
);

export const SkeletonForm: React.FC<{
  fields?: number;
}> = ({ fields = 4 }) => (
  <div className="space-y-6">
    {Array.from({ length: fields }).map((_, i) => (
      <div key={i} className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full" />
      </div>
    ))}
    <div className="flex space-x-2 pt-4">
      <Skeleton className="h-10 w-24" />
      <Skeleton className="h-10 w-20" />
    </div>
  </div>
);

// Statistics/Dashboard skeletons
export const SkeletonStats: React.FC<{
  cards?: number;
}> = ({ cards = 4 }) => (
  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: cards }).map((_, i) => (
      <Card key={i}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-4" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-16 mb-2" />
          <Skeleton className="h-3 w-32" />
        </CardContent>
      </Card>
    ))}
  </div>
);

// Candidate card skeleton
export const SkeletonCandidateCard: React.FC = () => (
  <Card>
    <CardHeader>
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex items-center space-x-2">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="flex space-x-2">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-16" />
      </div>
    </CardContent>
  </Card>
);

// Loading overlay for existing content
export const LoadingOverlay: React.FC<{
  visible: boolean;
  message?: string;
  children: React.ReactNode;
}> = ({ visible, message = "Đang tải...", children }) => (
  <div className="relative">
    {children}
    {visible && (
      <div 
        className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50"
        role="status"
        aria-live="polite"
      >
        <div className="text-center space-y-2">
          <LoadingSpinner size="lg" />
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
    )}
  </div>
);

// Progressive loading component
export const ProgressiveLoading: React.FC<{
  steps: string[];
  currentStep: number;
}> = ({ steps, currentStep }) => (
  <div className="space-y-4">
    <div className="text-center">
      <LoadingSpinner size="lg" className="mb-4" />
      <p className="font-medium">{steps[currentStep]}</p>
      <p className="text-sm text-muted-foreground mt-1">
        Bước {currentStep + 1} / {steps.length}
      </p>
    </div>
    <div className="w-full bg-muted rounded-full h-2">
      <div 
        className="bg-primary h-2 rounded-full transition-all duration-500 ease-out"
        style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
        role="progressbar"
        aria-valuenow={currentStep + 1}
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-label={`Tiến trình: ${currentStep + 1} / ${steps.length}`}
      />
    </div>
  </div>
);