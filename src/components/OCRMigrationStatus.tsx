/**
 * 🔄 OCR Migration Status Component
 * 
 * Shows migration status and allows manual migration
 * Displays which system is active and provides migration options
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { OCRConfigCompatibilityService } from '@/services/ocrConfigCompatibilityService';
import { Database, ArrowRight, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';

interface SystemStatus {
  newSystemActive: boolean;
  oldSystemActive: boolean;
  recommendedAction: string;
  instanceCount?: number;
  providerCount?: number;
  error?: string;
}

export default function OCRMigrationStatus() {
  const { toast } = useToast();
  
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [migrating, setMigrating] = useState(false);
  
  useEffect(() => {
    loadStatus();
  }, []);
  
  const loadStatus = async () => {
    setLoading(true);
    try {
      const systemStatus = await OCRConfigCompatibilityService.getSystemStatus();
      setStatus(systemStatus);
    } catch (error) {
      console.error('Failed to load OCR system status:', error);
      setStatus({
        newSystemActive: false,
        oldSystemActive: false,
        recommendedAction: 'Error loading system status',
        error: error?.message || 'Unknown error'
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleRefresh = () => {
    loadStatus();
  };
  
  const getStatusColor = () => {
    if (!status) return 'text-gray-500';
    
    if (status.newSystemActive) return 'text-green-600';
    if (status.oldSystemActive) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  const getStatusIcon = () => {
    if (!status) return <RefreshCw className="w-5 h-5 animate-spin" />;
    
    if (status.newSystemActive) return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (status.oldSystemActive) return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
    return <AlertTriangle className="w-5 h-5 text-red-500" />;
  };
  
  const renderSystemComparison = () => {
    if (!status) return null;
    
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Old System */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Old System (app_config)
            </CardTitle>
            <CardDescription>
              OCR providers stored in app_config table
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span>Status:</span>
                <Badge variant={status.oldSystemActive ? "secondary" : "outline"}>
                  {status.oldSystemActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span>Providers:</span>
                <Badge variant="outline">{status.providerCount || 0}</Badge>
              </div>
              <div className="text-sm text-gray-600">
                • Single table storage
                • Limited configuration options
                • Manual credential management
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* New System */}
        <Card className="border-2 border-green-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              New System (dedicated tables)
              <Badge className="ml-2">Recommended</Badge>
            </CardTitle>
            <CardDescription>
              OCR providers in dedicated database tables
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span>Status:</span>
                <Badge variant={status.newSystemActive ? "default" : "outline"}>
                  {status.newSystemActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span>Instances:</span>
                <Badge variant="outline">{status.instanceCount || 0}</Badge>
              </div>
              <div className="text-sm text-gray-600">
                • Dedicated provider configurations
                • UI-driven instance management
                • Secure credential storage
                • Advanced statistics tracking
                • AI integration support
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };
  
  const renderMigrationActions = () => {
    if (!status) return null;
    
    if (status.newSystemActive) {
      return (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            ✅ You're using the new OCR system! All features are available.
          </AlertDescription>
        </Alert>
      );
    }
    
    if (status.oldSystemActive) {
      return (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <div>
                ⚠️ You're using the legacy OCR system. Consider migrating to the new system for better features.
              </div>
              <div className="text-sm">
                <strong>Migration Benefits:</strong>
                <ul className="list-disc list-inside mt-1">
                  <li>UI-driven provider management</li>
                  <li>Better credential security</li>
                  <li>Advanced statistics and monitoring</li>
                  <li>AI integration support</li>
                  <li>Multiple instance configurations per provider</li>
                </ul>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      );
    }
    
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          ❌ No OCR system is configured. Please set up OCR providers to use document processing features.
        </AlertDescription>
      </Alert>
    );
  };
  
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" />
            Loading OCR System Status...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                {getStatusIcon()}
                OCR System Status
              </CardTitle>
              <CardDescription>
                Current OCR system configuration and migration status
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="font-medium">Current Status:</span>
              <span className={getStatusColor()}>{status?.recommendedAction}</span>
            </div>
            
            {status?.error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>Error: {status.error}</AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>
      
      {renderSystemComparison()}
      {renderMigrationActions()}
      
      <Card>
        <CardHeader>
          <CardTitle>Migration Instructions</CardTitle>
          <CardDescription>
            How to migrate from old to new OCR system
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">1</div>
              <div>
                <div className="font-medium">Run Database Migration</div>
                <div className="text-sm text-gray-600">Execute: <code>npx supabase db push</code></div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">2</div>
              <div>
                <div className="font-medium">Verify Migration</div>
                <div className="text-sm text-gray-600">Check that OCR instances appear in the new system</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">3</div>
              <div>
                <div className="font-medium">Configure Additional Instances</div>
                <div className="text-sm text-gray-600">Use the OCR Provider Management UI to add more configurations</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-sm font-bold">✓</div>
              <div>
                <div className="font-medium">Enjoy Enhanced Features</div>
                <div className="text-sm text-gray-600">UI management, statistics, AI integration, and more!</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}