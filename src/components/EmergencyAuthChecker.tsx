/**
 * 🚨 Emergency Auth Checker
 *
 * Component để debug auth issues và provide emergency access
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  User,
  Shield,
  Database,
  RefreshCw,
  Eye,
  Settings,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface AuthStatus {
  hasUsers: boolean;
  currentUser: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
  } | null;
  profileCount: number;
  authWorking: boolean;
  error?: string;
}

export default function EmergencyAuthChecker() {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [debugMode, setDebugMode] = useState(false);

  const checkAuthStatus = async () => {
    setLoading(true);
    try {
      // Check auth health
      const { data: healthData, error: healthError } =
        await supabase.rpc("auth_health_check");

      if (healthError) {
        throw healthError;
      }

      setAuthStatus({
        hasUsers: healthData.user_count > 0,
        currentUser: healthData.current_user_id,
        profileCount: healthData.profile_count,
        authWorking: healthData.auth_working,
      });
    } catch (error) {
      console.error("Auth status check failed:", error);
      setAuthStatus({
        hasUsers: false,
        currentUser: null,
        profileCount: 0,
        authWorking: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  };

  const enableDebugMode = () => {
    localStorage.setItem("auth_debug_mode", "true");
    setDebugMode(true);
    // Reload page to activate debug mode
    window.location.search = "?debug=true";
  };

  const goToAuth = () => {
    window.location.href = "/auth";
  };

  const goToSupabaseDashboard = () => {
    window.open(
      "https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/auth/users",
      "_blank",
    );
  };

  useEffect(() => {
    checkAuthStatus();
    setDebugMode(localStorage.getItem("auth_debug_mode") === "true");
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-96">
          <CardContent className="pt-6">
            <div className="flex items-center justify-center space-x-2">
              <RefreshCw className="h-6 w-6 animate-spin" />
              <span>Checking authentication status...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-red-500" />
            Authentication System Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status Overview */}
          <Alert variant={authStatus?.authWorking ? "default" : "destructive"}>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span>Authentication Status:</span>
                  <Badge
                    variant={
                      authStatus?.authWorking ? "default" : "destructive"
                    }
                  >
                    {authStatus?.authWorking ? "Working" : "Failed"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span>Users in System:</span>
                  <Badge
                    variant={authStatus?.hasUsers ? "default" : "secondary"}
                  >
                    {authStatus?.hasUsers ? "Yes" : "No Users"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span>Current User:</span>
                  <Badge
                    variant={authStatus?.currentUser ? "default" : "secondary"}
                  >
                    {authStatus?.currentUser ? "Logged In" : "Not Logged In"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span>Profiles Count:</span>
                  <Badge variant="outline">
                    {authStatus?.profileCount || 0}
                  </Badge>
                </div>
              </div>
            </AlertDescription>
          </Alert>

          {/* Error Message */}
          {authStatus?.error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Error:</strong> {authStatus.error}
              </AlertDescription>
            </Alert>
          )}

          {/* Debug Mode Status */}
          {debugMode && (
            <Alert>
              <Eye className="h-4 w-4" />
              <AlertDescription>
                <strong>Debug Mode Active:</strong> Emergency authentication
                bypass is enabled. You can access the application without real
                authentication.
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* If no users exist */}
            {!authStatus?.hasUsers && (
              <Button onClick={goToSupabaseDashboard} className="w-full">
                <Database className="h-4 w-4 mr-2" />
                Create User in Supabase
              </Button>
            )}

            {/* If users exist but not logged in */}
            {authStatus?.hasUsers && !authStatus?.currentUser && (
              <Button onClick={goToAuth} className="w-full">
                <User className="h-4 w-4 mr-2" />
                Go to Login Page
              </Button>
            )}

            {/* Debug mode toggle */}
            <Button
              onClick={enableDebugMode}
              variant={debugMode ? "secondary" : "outline"}
              className="w-full"
              disabled={debugMode}
            >
              <Settings className="h-4 w-4 mr-2" />
              {debugMode ? "Debug Mode Active" : "Enable Debug Mode"}
            </Button>

            {/* Refresh status */}
            <Button
              onClick={checkAuthStatus}
              variant="outline"
              className="w-full"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Status
            </Button>
          </div>

          {/* Instructions */}
          <div className="text-sm text-gray-600 space-y-2">
            <p>
              <strong>Quick Fixes:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>If no users exist: Create a user in Supabase Dashboard</li>
              <li>If users exist: Try logging in via the Auth page</li>
              <li>For immediate access: Enable Debug Mode (dev only)</li>
              <li>Check browser console for detailed error messages</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
