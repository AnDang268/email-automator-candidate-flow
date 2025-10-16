/**
 * 🔧 Auth Debug Panel
 * 
 * Debug panel to diagnose and fix auth issues
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bug,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  User,
  Database,
  Shield,
  Loader2
} from 'lucide-react';
import { AuthFixUtility } from '@/utils/authFix';
import { useAuth } from '@/hooks/useAuth';

export const AuthDebugPanel: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [authStatus, setAuthStatus] = useState<Record<string, unknown> | null>(null);
  const [fixResult, setFixResult] = useState<Record<string, unknown> | null>(null);
  const { user, loading: authLoading } = useAuth();

  const runDiagnosis = async () => {
    setIsLoading(true);
    try {
      const status = await AuthFixUtility.getAuthStatus();
      setAuthStatus(status);
    } catch (error) {
      console.error('Diagnosis failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const runAutoFix = async () => {
    setIsLoading(true);
    try {
      const result = await AuthFixUtility.autoFix();
      setFixResult(result);
      // Re-run diagnosis after fix
      setTimeout(() => runDiagnosis(), 1000);
    } catch (error) {
      console.error('Auto-fix failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runDiagnosis();
  }, []);

  const getStatusBadge = (success: boolean) => {
    return success ? (
      <Badge variant="default" className="bg-green-600">
        <CheckCircle className="h-3 w-3 mr-1" />
        OK
      </Badge>
    ) : (
      <Badge variant="destructive">
        <AlertCircle className="h-3 w-3 mr-1" />
        Error
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <Bug className="h-6 w-6 text-orange-600" />
            Auth Debug Panel
          </h3>
          <p className="text-muted-foreground">
            Diagnose and fix authentication issues
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={runDiagnosis} 
            disabled={isLoading}
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            onClick={runAutoFix}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Bug className="h-4 w-4 mr-2" />
            )}
            Auto-Fix
          </Button>
        </div>
      </div>

      {/* Current Auth State */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Current Auth State
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center justify-between">
              <span>Auth Loading:</span>
              {getStatusBadge(!authLoading)}
            </div>
            <div className="flex items-center justify-between">
              <span>User Logged In:</span>
              {getStatusBadge(!!user)}
            </div>
            <div className="flex items-center justify-between">
              <span>User Email:</span>
              <span className="text-sm">{user?.email || 'None'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Auto-Fix Result */}
      {fixResult && (
        <Alert variant={fixResult.success ? "default" : "destructive"}>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div>
              <strong>Auto-Fix Result:</strong> {fixResult.message}
            </div>
            {fixResult.actions.length > 0 && (
              <div className="mt-2">
                <strong>Actions taken:</strong>
                <ul className="list-disc list-inside text-sm mt-1">
                  {fixResult.actions.map((action: string, index: number) => (
                    <li key={index}>{action}</li>
                  ))}
                </ul>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Detailed Status */}
      {authStatus && (
        <Tabs defaultValue="diagnosis" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="diagnosis">Diagnosis</TabsTrigger>
            <TabsTrigger value="rls">RLS Test</TabsTrigger>
            <TabsTrigger value="environment">Environment</TabsTrigger>
          </TabsList>

          <TabsContent value="diagnosis">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  System Diagnosis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Connection Status */}
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span>Supabase Connection:</span>
                  {getStatusBadge(authStatus.diagnosis.supabaseConnection)}
                </div>

                {/* User Session */}
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span>User Session:</span>
                  {getStatusBadge(!!authStatus.diagnosis.userSession)}
                </div>

                {/* User Profile */}
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span>User Profile:</span>
                  {getStatusBadge(!!authStatus.diagnosis.userProfile)}
                </div>

                {/* Errors */}
                {authStatus.diagnosis.errors.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-red-600">Errors:</h4>
                    {authStatus.diagnosis.errors.map((error: string, index: number) => (
                      <Alert key={index} variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    ))}
                  </div>
                )}

                {/* Recommendations */}
                {authStatus.diagnosis.recommendations.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-blue-600">Recommendations:</h4>
                    <ul className="list-disc list-inside space-y-1">
                      {authStatus.diagnosis.recommendations.map((rec: string, index: number) => (
                        <li key={index} className="text-sm">{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rls">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  RLS Policy Tests
                </CardTitle>
                <CardDescription>
                  Row Level Security policy testing results
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {authStatus.rlsTest.results.map((test: Record<string, unknown>, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <div className="font-medium">{test.test}</div>
                        {test.error && (
                          <div className="text-sm text-red-600">{test.error}</div>
                        )}
                        {test.count > 0 && (
                          <div className="text-sm text-muted-foreground">
                            {test.count} records accessible
                          </div>
                        )}
                      </div>
                      {getStatusBadge(test.success)}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="environment">
            <Card>
              <CardHeader>
                <CardTitle>Environment Info</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Supabase URL:</span>
                    <span className="font-mono text-sm">{authStatus.environment.supabaseUrl}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Has Anon Key:</span>
                    {getStatusBadge(authStatus.environment.hasAnonKey)}
                  </div>
                  <div className="flex justify-between">
                    <span>Environment:</span>
                    <Badge variant="outline">{authStatus.environment.nodeEnv}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Timestamp:</span>
                    <span className="text-sm">{new Date(authStatus.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};