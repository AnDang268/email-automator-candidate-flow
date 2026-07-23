/**
 * Error Boundary Wrapper for debugging
 */

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

export class ErrorBoundaryWrapper extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ error, errorInfo });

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
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <Card className="w-full max-w-2xl mx-auto mt-8">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              {this.props.fallbackTitle || "Đã xảy ra lỗi"}
            </h2>
            <p className="text-gray-600 mb-4">
              {this.props.fallbackMessage ||
                "Có lỗi xảy ra khi tải component này."}
            </p>

            {process.env.NODE_ENV === "development" && this.state.error && (
              <div className="mt-4 p-4 bg-gray-100 rounded-lg text-left">
                <h3 className="font-semibold mb-2 text-red-600">
                  Error Details (Development Only):
                </h3>
                <pre className="text-xs text-red-800 overflow-auto max-h-40">
                  {this.state.error.toString()}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </div>
            )}

            <Button
              onClick={this.handleReset}
              className="mt-4"
              variant="outline"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Thử lại
            </Button>
            <Button
              onClick={() => window.location.reload()}
              className="mt-4 ml-2"
            >
              Tải lại trang
            </Button>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}
