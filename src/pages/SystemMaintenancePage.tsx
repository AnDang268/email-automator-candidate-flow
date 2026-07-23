import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { systemMaintenanceService } from "@/services/systemMaintenanceService";
import { toast } from "@/hooks/use-toast";
import type { SystemHealthCheck } from "@/services/systemMaintenanceService";

/**
 * REPLACES ALL .cjs HOTFIX SCRIPTS
 *
 * This component provides a UI for system maintenance operations that were
 * previously handled by scattered .cjs scripts like:
 * - quick-ai-fix.cjs
 * - fix-all-cv-issues.cjs
 * - emergency-fix.cjs
 * - setup-ai-for-cv.cjs
 * - debug-app-config.cjs
 */
export default function SystemMaintenancePage() {
  const [isFixing, setIsFixing] = useState(false);
  const [isDebugging, setIsDebugging] = useState(false);
  const [healthCheck, setHealthCheck] = useState<SystemHealthCheck | null>(
    null,
  );
  const [debugInfo, setDebugInfo] = useState<Record<string, any> | null>(null);

  const handleEmergencyFix = async () => {
    setIsFixing(true);
    try {
      const result = await systemMaintenanceService.performEmergencyFix();
      if (result.success && result.data) {
        setHealthCheck(result.data);
        toast({
          title: "Emergency Fix Complete",
          description: `System status: ${result.data.overall_status}. Applied ${result.data.fixes_applied.length} fixes.`,
          variant:
            result.data.overall_status === "healthy"
              ? "default"
              : "destructive",
        });
      } else {
        toast({
          title: "Fix Failed",
          description: result.error || "Emergency fix encountered errors",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Fix Error",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsFixing(false);
    }
  };

  const handleDebugConfig = async () => {
    setIsDebugging(true);
    try {
      const result = await systemMaintenanceService.debugConfiguration();
      if (result.success && result.data) {
        setDebugInfo(result.data);
        toast({
          title: "Debug Complete",
          description: "Configuration analysis complete",
        });
      } else {
        toast({
          title: "Debug Failed",
          description: result.error || "Debug operation failed",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Debug Error",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsDebugging(false);
    }
  };

  const handleVerifyCV = async () => {
    try {
      const result = await systemMaintenanceService.verifyCVImportReadiness();
      toast({
        title: result.success ? "CV Import Ready" : "CV Import Not Ready",
        description: result.success
          ? "System is configured correctly for CV import"
          : result.error || "CV import verification failed",
        variant: result.success ? "default" : "destructive",
      });
    } catch (error) {
      toast({
        title: "Verification Error",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "healthy":
        return "default";
      case "degraded":
        return "secondary";
      case "critical":
        return "destructive";
      default:
        return "outline";
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">System Maintenance</h1>
        <Badge variant="outline">Replaces .cjs hotfix scripts</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Emergency Fix</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Performs comprehensive system fixes including AI providers,
              database configs, and CV import setup.
            </p>
            <Button
              onClick={handleEmergencyFix}
              disabled={isFixing}
              className="w-full"
            >
              {isFixing ? "Fixing..." : "Run Emergency Fix"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Debug Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Analyzes current system configuration and identifies potential
              issues.
            </p>
            <Button
              onClick={handleDebugConfig}
              disabled={isDebugging}
              variant="outline"
              className="w-full"
            >
              {isDebugging ? "Debugging..." : "Debug Config"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Verify CV Import</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Tests if the system is ready for CV import operations.
            </p>
            <Button
              onClick={handleVerifyCV}
              variant="secondary"
              className="w-full"
            >
              Verify CV Import
            </Button>
          </CardContent>
        </Card>
      </div>

      {healthCheck && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              System Health Check
              <Badge
                variant={getStatusBadgeVariant(healthCheck.overall_status)}
              >
                {healthCheck.overall_status}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div
                  className={`text-2xl ${healthCheck.database_connectivity ? "text-green-600" : "text-red-600"}`}
                >
                  {healthCheck.database_connectivity ? "✅" : "❌"}
                </div>
                <div className="text-sm">Database</div>
              </div>
              <div className="text-center">
                <div
                  className={`text-2xl ${healthCheck.ai_providers_configured ? "text-green-600" : "text-red-600"}`}
                >
                  {healthCheck.ai_providers_configured ? "✅" : "❌"}
                </div>
                <div className="text-sm">AI Providers</div>
              </div>
              <div className="text-center">
                <div
                  className={`text-2xl ${healthCheck.active_provider_set ? "text-green-600" : "text-red-600"}`}
                >
                  {healthCheck.active_provider_set ? "✅" : "❌"}
                </div>
                <div className="text-sm">Active Provider</div>
              </div>
              <div className="text-center">
                <div
                  className={`text-2xl ${healthCheck.service_role_access ? "text-green-600" : "text-red-600"}`}
                >
                  {healthCheck.service_role_access ? "✅" : "❌"}
                </div>
                <div className="text-sm">Service Access</div>
              </div>
              <div className="text-center">
                <div
                  className={`text-2xl ${healthCheck.basic_configs_present ? "text-green-600" : "text-red-600"}`}
                >
                  {healthCheck.basic_configs_present ? "✅" : "❌"}
                </div>
                <div className="text-sm">Basic Configs</div>
              </div>
              <div className="text-center">
                <div
                  className={`text-2xl ${healthCheck.cv_import_ready ? "text-green-600" : "text-red-600"}`}
                >
                  {healthCheck.cv_import_ready ? "✅" : "❌"}
                </div>
                <div className="text-sm">CV Import Ready</div>
              </div>
            </div>

            {healthCheck.fixes_applied.length > 0 && (
              <div>
                <h4 className="font-semibold text-green-600 mb-2">
                  Fixes Applied:
                </h4>
                <ul className="text-sm space-y-1">
                  {healthCheck.fixes_applied.map((fix, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <span className="text-green-600">✅</span>
                      {fix}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {healthCheck.issues.length > 0 && (
              <div>
                <h4 className="font-semibold text-red-600 mb-2">
                  Issues Found:
                </h4>
                <ul className="text-sm space-y-1">
                  {healthCheck.issues.map((issue, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <span className="text-red-600">❌</span>
                      {issue}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {debugInfo && (
        <Card>
          <CardHeader>
            <CardTitle>Configuration Debug Info</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted p-4 rounded overflow-auto max-h-96">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
