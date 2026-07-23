import React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  RefreshCw,
  Search,
  Wifi,
  Database,
  Lock,
  FileX,
  AlertCircle,
  Info,
} from "lucide-react";

interface ErrorStateProps {
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    loading?: boolean;
  };
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "error" | "warning" | "info";
  children?: React.ReactNode;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  description,
  action,
  className,
  size = "md",
  variant = "error",
  children,
}) => {
  const sizeClasses = {
    sm: "py-6",
    md: "py-8",
    lg: "py-12",
  };

  const iconSizes = {
    sm: "h-8 w-8",
    md: "h-12 w-12",
    lg: "h-16 w-16",
  };

  const variants = {
    error: {
      icon: AlertTriangle,
      iconColor: "text-destructive",
      bgColor: "bg-destructive/10",
    },
    warning: {
      icon: AlertCircle,
      iconColor: "text-warning",
      bgColor: "bg-warning/10",
    },
    info: {
      icon: Info,
      iconColor: "text-info",
      bgColor: "bg-info/10",
    },
  };

  const { icon: Icon, iconColor, bgColor } = variants[variant];

  return (
    <div className={cn("text-center", sizeClasses[size], className)}>
      <div
        className={cn(
          "mx-auto mb-4 flex items-center justify-center rounded-full",
          iconSizes[size],
          bgColor,
        )}
      >
        <Icon
          className={cn(
            size === "sm" ? "h-4 w-4" : size === "md" ? "h-6 w-6" : "h-8 w-8",
            iconColor,
          )}
          aria-hidden="true"
        />
      </div>

      <h3
        className={cn(
          "font-semibold",
          size === "sm" ? "text-sm" : size === "md" ? "text-base" : "text-lg",
        )}
      >
        {title}
      </h3>

      {description && (
        <p
          className={cn(
            "text-muted-foreground mt-2",
            size === "sm" ? "text-xs" : "text-sm",
          )}
        >
          {description}
        </p>
      )}

      {children && <div className="mt-4">{children}</div>}

      {action && (
        <Button
          onClick={action.onClick}
          disabled={action.loading}
          size={size === "sm" ? "sm" : "default"}
          className="mt-4"
          aria-label={action.label}
        >
          {action.loading ? (
            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          {action.label}
        </Button>
      )}
    </div>
  );
};

// Specific error state components
export const NetworkError: React.FC<{
  onRetry: () => void;
  loading?: boolean;
}> = ({ onRetry, loading }) => (
  <ErrorState
    title="Lỗi kết nối mạng"
    description="Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng của bạn."
    action={{
      label: "Thử lại",
      onClick: onRetry,
      loading,
    }}
    variant="warning"
  >
    <Wifi
      className="mx-auto h-8 w-8 text-muted-foreground/50 mt-2"
      aria-hidden="true"
    />
  </ErrorState>
);

export const DataError: React.FC<{
  onRetry: () => void;
  loading?: boolean;
}> = ({ onRetry, loading }) => (
  <ErrorState
    title="Lỗi tải dữ liệu"
    description="Không thể tải dữ liệu từ cơ sở dữ liệu. Vui lòng thử lại."
    action={{
      label: "Tải lại",
      onClick: onRetry,
      loading,
    }}
  >
    <Database
      className="mx-auto h-8 w-8 text-muted-foreground/50 mt-2"
      aria-hidden="true"
    />
  </ErrorState>
);

export const PermissionError: React.FC<{ message?: string }> = ({
  message,
}) => (
  <ErrorState
    title="Không có quyền truy cập"
    description={
      message ||
      "Bạn không có quyền truy cập tính năng này. Vui lòng liên hệ quản trị viên."
    }
    variant="warning"
  >
    <Lock
      className="mx-auto h-8 w-8 text-muted-foreground/50 mt-2"
      aria-hidden="true"
    />
  </ErrorState>
);

export const NotFoundError: React.FC<{
  resource?: string;
  onGoHome?: () => void;
}> = ({ resource = "trang", onGoHome }) => (
  <ErrorState
    title={`Không tìm thấy ${resource}`}
    description={`${resource.charAt(0).toUpperCase() + resource.slice(1)} bạn tìm kiếm không tồn tại hoặc đã bị xóa.`}
    action={
      onGoHome
        ? {
            label: "Về trang chủ",
            onClick: onGoHome,
          }
        : undefined
    }
  >
    <FileX
      className="mx-auto h-8 w-8 text-muted-foreground/50 mt-2"
      aria-hidden="true"
    />
  </ErrorState>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  icon?: React.ReactNode;
}> = ({ title, description, action, icon }) => (
  <ErrorState
    title={title}
    description={description}
    action={action}
    variant="info"
    size="lg"
  >
    {icon || (
      <Search
        className="mx-auto h-12 w-12 text-muted-foreground/30 mt-2"
        aria-hidden="true"
      />
    )}
  </ErrorState>
);

// Inline error component for forms and small spaces
export const InlineError: React.FC<{
  message: string;
  className?: string;
}> = ({ message, className }) => (
  <div
    className={cn(
      "flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md",
      className,
    )}
    role="alert"
    aria-live="polite"
  >
    <AlertTriangle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
    <span>{message}</span>
  </div>
);

// Success state component
export const SuccessState: React.FC<{
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}> = ({ title, description, action }) => (
  <div className="text-center py-8">
    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
      <div className="h-6 w-6 rounded-full bg-success flex items-center justify-center">
        <div className="h-3 w-3 rounded-full bg-white" />
      </div>
    </div>
    <h3 className="text-base font-semibold text-success">{title}</h3>
    {description && (
      <p className="text-sm text-muted-foreground mt-2">{description}</p>
    )}
    {action && (
      <Button
        onClick={action.onClick}
        variant="outline"
        size="sm"
        className="mt-4"
      >
        {action.label}
      </Button>
    )}
  </div>
);
