import React from "react";
import { ErrorBoundaryHelper } from "@/utils/errorHandler";
import { logger } from "@/utils/logger";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, Home, Bug } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<{ error: Error; retry: () => void }>;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo });

    // FORCE log to console immediately
    console.error("🔴 ERROR BOUNDARY CAUGHT:");
    console.error("Name:", error.name);
    console.error("Message:", error.message);
    console.error("Stack:", error.stack);
    console.error("Component Stack:", errorInfo.componentStack);

    // Check if it's a dynamic import failure (Vite build chunk 404 after deployment)
    if (
      error.message &&
      (error.message.includes("Failed to fetch dynamically imported module") ||
        error.message.includes("dynamically imported module") ||
        error.message.includes("Loading chunk"))
    ) {
      console.warn(
        "Dynamic import failed (likely due to new deployment). Reloading page...",
      );
      try {
        const lastReload = sessionStorage.getItem("chunk_error_reload");
        const now = Date.now();
        if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
          sessionStorage.setItem("chunk_error_reload", now.toString());
          window.location.reload();
          return;
        }
      } catch (e) {
        window.location.reload();
        return;
      }
    }

    // Also log to window for debugging
    (window as any).__lastError = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    };

    // Log error using our logger
    logger.error("React Error Boundary caught error", "ErrorBoundary", {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });

    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo);

    // Use our error handler utility
    ErrorBoundaryHelper.componentDidCatch(error, {
      componentStack: errorInfo.componentStack || "",
    });
  }

  retry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback;
        return (
          <FallbackComponent error={this.state.error!} retry={this.retry} />
        );
      }

      return (
        <DefaultErrorFallback error={this.state.error!} retry={this.retry} />
      );
    }

    return this.props.children;
  }
}

interface ErrorFallbackProps {
  error: Error;
  retry: () => void;
}

export const DefaultErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  retry,
}) => {
  // Show error details in production temporarily for debugging
  const isDevMode = true; // TEMP: Force show errors

  // Log full error to console for debugging
  console.error("=== ERROR BOUNDARY CAUGHT ===");
  console.error("Error:", error);
  console.error("Stack:", error.stack);
  console.error("=============================");

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-muted/50">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle
              className="h-8 w-8 text-destructive"
              aria-hidden="true"
            />
          </div>
          <CardTitle className="text-xl">Đã xảy ra lỗi</CardTitle>
          <CardDescription>
            Ứng dụng đã gặp lỗi không mong muốn. Vui lòng thử lại hoặc liên hệ
            hỗ trợ.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              onClick={retry}
              className="flex-1"
              aria-label="Thử lại tải trang"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Thử lại
            </Button>
            <Button
              variant="outline"
              onClick={() => (window.location.href = "/")}
              className="flex-1"
              aria-label="Về trang chủ"
            >
              <Home className="mr-2 h-4 w-4" />
              Trang chủ
            </Button>
          </div>

          {isDevMode && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Bug className="h-4 w-4" />
                Chi tiết lỗi (Development)
              </summary>
              <div className="mt-2 space-y-2">
                <Badge variant="destructive" className="font-mono text-xs">
                  {error.name}
                </Badge>
                <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-32">
                  {error.message}
                </pre>
                {error.stack && (
                  <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-40">
                    {error.stack}
                  </pre>
                )}
              </div>
            </details>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Specific error components for common scenarios
export const NetworkErrorFallback: React.FC<ErrorFallbackProps> = ({
  retry,
}) => (
  <div className="text-center py-8">
    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-warning/10">
      <AlertTriangle className="h-6 w-6 text-warning" />
    </div>
    <h3 className="text-lg font-semibold">Lỗi kết nối mạng</h3>
    <p className="text-muted-foreground mb-4">
      Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.
    </p>
    <Button onClick={retry} aria-label="Thử lại kết nối">
      <RefreshCw className="mr-2 h-4 w-4" />
      Thử lại
    </Button>
  </div>
);

export const LoadingErrorFallback: React.FC<ErrorFallbackProps> = ({
  retry,
}) => (
  <div className="text-center py-8">
    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
      <AlertTriangle className="h-6 w-6 text-destructive" />
    </div>
    <h3 className="text-lg font-semibold">Lỗi tải dữ liệu</h3>
    <p className="text-muted-foreground mb-4">
      Không thể tải dữ liệu. Vui lòng thử lại.
    </p>
    <Button onClick={retry} size="sm" aria-label="Tải lại dữ liệu">
      <RefreshCw className="mr-2 h-4 w-4" />
      Tải lại
    </Button>
  </div>
);
