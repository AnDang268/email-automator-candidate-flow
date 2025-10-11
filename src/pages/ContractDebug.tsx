/**
 * 🐛 Contract Debug Page
 *
 * Page để debug lỗi ContractsManager - hiển thị lỗi trực tiếp trên UI
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, Bug } from "lucide-react";
import { ContractsManager } from '@/components/ContractsManager';

export default function ContractDebug() {
  const [error, setError] = useState<Error | null>(null);
  const [errorInfo, setErrorInfo] = useState<string>('');
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    // Override console.error để capture logs
    const originalError = console.error;
    console.error = (...args: any[]) => {
      const message = args.map(arg =>
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');

      setLogs(prev => [...prev, `[ERROR] ${new Date().toISOString()}: ${message}`]);
      originalError(...args);
    };

    // Override console.warn
    const originalWarn = console.warn;
    console.warn = (...args: any[]) => {
      const message = args.map(arg =>
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');

      setLogs(prev => [...prev, `[WARN] ${new Date().toISOString()}: ${message}`]);
      originalWarn(...args);
    };

    // Override console.log
    const originalLog = console.log;
    console.log = (...args: any[]) => {
      const message = args.map(arg =>
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ');

      setLogs(prev => [...prev, `[LOG] ${new Date().toISOString()}: ${message}`]);
      originalLog(...args);
    };

    // Cleanup
    return () => {
      console.error = originalError;
      console.warn = originalWarn;
      console.log = originalLog;
    };
  }, []);

  // Custom Error Boundary logic
  class ErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean; error: Error | null }
  > {
    constructor(props: any) {
      super(props);
      this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error) {
      return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: any) {
      setError(error);
      setErrorInfo(JSON.stringify({
        name: error.name,
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack
      }, null, 2));

      setLogs(prev => [...prev,
        `[CAUGHT] Error: ${error.name}`,
        `[CAUGHT] Message: ${error.message}`,
        `[CAUGHT] Stack: ${error.stack}`,
        `[CAUGHT] Component Stack: ${errorInfo.componentStack}`
      ]);
    }

    render() {
      if (this.state.hasError) {
        return (
          <div className="p-8">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="font-bold">Error Caught!</div>
                <div className="mt-2">
                  <strong>Name:</strong> {this.state.error?.name}
                </div>
                <div>
                  <strong>Message:</strong> {this.state.error?.message}
                </div>
              </AlertDescription>
            </Alert>
          </div>
        );
      }

      return this.props.children;
    }
  }

  const clearLogs = () => {
    setLogs([]);
    setError(null);
    setErrorInfo('');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Debug Info */}
        <Card className="border-yellow-500 bg-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bug className="h-5 w-5" />
              🐛 Contract Debug Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <p>✅ Console logging enabled</p>
              <p>✅ Error boundary active</p>
              <p>✅ All errors will be displayed below</p>
              <Button onClick={clearLogs} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Clear Logs
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Error Display */}
        {error && (
          <Card className="border-red-500">
            <CardHeader>
              <CardTitle className="text-red-600">❌ Error Caught!</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <strong className="text-red-600">Error Name:</strong>
                  <pre className="mt-1 p-2 bg-red-50 rounded text-sm overflow-auto">
                    {error.name}
                  </pre>
                </div>

                <div>
                  <strong className="text-red-600">Error Message:</strong>
                  <pre className="mt-1 p-2 bg-red-50 rounded text-sm overflow-auto">
                    {error.message}
                  </pre>
                </div>

                <div>
                  <strong className="text-red-600">Stack Trace:</strong>
                  <pre className="mt-1 p-2 bg-red-50 rounded text-sm overflow-auto max-h-64">
                    {error.stack}
                  </pre>
                </div>

                {errorInfo && (
                  <div>
                    <strong className="text-red-600">Component Info:</strong>
                    <pre className="mt-1 p-2 bg-red-50 rounded text-sm overflow-auto max-h-64">
                      {errorInfo}
                    </pre>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Console Logs */}
        <Card>
          <CardHeader>
            <CardTitle>📝 Console Logs ({logs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-black text-green-400 p-4 rounded font-mono text-xs max-h-96 overflow-auto">
              {logs.length === 0 ? (
                <div className="text-gray-500">No logs yet...</div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className="mb-1 whitespace-pre-wrap break-all">
                    {log}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* ContractsManager Component */}
        <Card>
          <CardHeader>
            <CardTitle>📄 Contracts Manager (Testing)</CardTitle>
          </CardHeader>
          <CardContent>
            <ErrorBoundary>
              <ContractsManager />
            </ErrorBoundary>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
