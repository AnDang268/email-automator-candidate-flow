/**
 * 📄 Contract Management Page
 *
 * Complete contract and service management with CRUD operations
 *
 * @version 1.1.0 - Added debug panel for error tracking
 */

import { ContractsManager } from '@/components/ContractsManager';
import {
  PageHeader,
  ResponsiveContainer
} from "@/components/ui/responsive-layout";
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from "@/hooks/usePermissions";
import { useState, useEffect, Component, ReactNode } from 'react';

// DEBUG: Capture console logs and errors
const capturedLogs: string[] = [];

// Override console methods to capture logs
const originalError = console.error;
const originalWarn = console.warn;
const originalLog = console.log;

console.error = (...args: any[]) => {
  const message = args.map(arg =>
    typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
  ).join(' ');
  capturedLogs.push(`[ERROR] ${new Date().toISOString()}: ${message}`);
  originalError(...args);
};

console.warn = (...args: any[]) => {
  const message = args.map(arg =>
    typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
  ).join(' ');
  capturedLogs.push(`[WARN] ${new Date().toISOString()}: ${message}`);
  originalWarn(...args);
};

console.log = (...args: any[]) => {
  const message = args.map(arg =>
    typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
  ).join(' ');
  capturedLogs.push(`[LOG] ${new Date().toISOString()}: ${message}`);
  originalLog(...args);
};

// Debug Error Boundary
class DebugErrorBoundary extends Component<
  { children: ReactNode; onError: (error: Error, errorInfo: any) => void },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    this.props.onError(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return null; // Let parent handle display
    }
    return this.props.children;
  }
}

export default function ContractManagement() {
  const { profile } = useAuth();
  const { can } = usePermissions();
  const [debugError, setDebugError] = useState<Error | null>(null);
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [showDebug, setShowDebug] = useState(false);

  // Update logs every second
  useEffect(() => {
    const interval = setInterval(() => {
      setDebugLogs([...capturedLogs]);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleError = (error: Error, errorInfo: any) => {
    console.error('🔴 DEBUG ERROR BOUNDARY CAUGHT:', error);
    console.error('Component Stack:', errorInfo.componentStack);
    setDebugError(error);
    setShowDebug(true);
  };

  return (
    <ResponsiveContainer className="page-background">
      <div className="space-y-6">
        <PageHeader
          title="📄 Quản Lý Hợp Đồng & Dịch Vụ"
          description="Hệ thống quản lý hợp đồng mua sắm, dịch vụ, bảo trì và các cam kết pháp lý toàn diện"
          showBack={false}
          metadata={[
            { label: "Người dùng", value: profile?.email || "Unknown" },
            { label: "Quyền", value: profile?.role || "user" },
            { label: "Module", value: "Contract Management" }
          ]}
        />

        {/* DEBUG PANEL */}
        <div className="fixed bottom-4 right-4 z-50">
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-red-700"
          >
            🐛 Debug {debugError ? '(ERROR!)' : `(${debugLogs.length} logs)`}
          </button>
        </div>

        {showDebug && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[80vh] overflow-hidden flex flex-col">
              <div className="bg-red-600 text-white p-4 flex justify-between items-center">
                <h2 className="text-xl font-bold">🐛 Debug Panel</h2>
                <button
                  onClick={() => setShowDebug(false)}
                  className="text-white hover:text-gray-200"
                >
                  ✕
                </button>
              </div>

              <div className="p-4 overflow-y-auto flex-1">
                {debugError && (
                  <div className="mb-6 p-4 bg-red-50 border-2 border-red-500 rounded">
                    <h3 className="text-lg font-bold text-red-700 mb-2">❌ Error Caught:</h3>
                    <div className="space-y-2 text-sm">
                      <div>
                        <strong>Name:</strong> <code>{debugError.name}</code>
                      </div>
                      <div>
                        <strong>Message:</strong> <code>{debugError.message}</code>
                      </div>
                      <div>
                        <strong>Stack:</strong>
                        <pre className="mt-2 p-2 bg-white rounded text-xs overflow-x-auto">
                          {debugError.stack}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-4 bg-gray-900 text-green-400 rounded font-mono text-xs">
                  <h3 className="text-white font-bold mb-2">📝 Console Logs ({debugLogs.length}):</h3>
                  {debugLogs.length === 0 ? (
                    <div className="text-gray-500">No logs yet...</div>
                  ) : (
                    <div className="space-y-1 max-h-96 overflow-y-auto">
                      {debugLogs.map((log, i) => (
                        <div key={i} className="border-b border-gray-700 pb-1">
                          {log}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <DebugErrorBoundary onError={handleError}>
          <ContractsManager />
        </DebugErrorBoundary>
      </div>
    </ResponsiveContainer>
  );
}