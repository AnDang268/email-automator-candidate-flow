import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Database, Shield, CheckCircle, AlertCircle } from 'lucide-react';
import { DatabaseSetupService } from '@/services/databaseSetupService';

/**
 * Emergency Database Fix Page
 * For fixing SystemAdmin access issues
 */
export const DatabaseFix = () => {
  const [fixing, setFixing] = useState(false);
  const [results, setResults] = useState<any>(null);
  const { toast } = useToast();

  const handleFullDatabaseFix = async () => {
    setFixing(true);
    try {
      console.log('🔧 Starting comprehensive database fix...');
      
      // Run comprehensive setup
      const setupResult = await DatabaseSetupService.setupRequiredTables();
      setResults(setupResult);
      
      if (setupResult.success) {
        toast({
          title: "Database fix hoàn thành",
          description: "Tất cả tables và permissions đã được setup. Đang redirect...",
        });
        
        // Redirect to SystemAdmin after successful fix
        setTimeout(() => {
          window.location.href = '/system-admin';
        }, 2000);
      } else {
        toast({
          title: "Fix thất bại", 
          description: `${setupResult.errors.length} lỗi xảy ra`,
          variant: "destructive"
        });
      }
      
    } catch (error) {
      console.error('Database fix error:', error);
      toast({
        title: "Lỗi database fix",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setFixing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-2xl mx-auto px-4">
        <Card>
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Database className="w-8 h-8 text-blue-600" />
            </div>
            <CardTitle className="text-2xl">Database Fix Tool</CardTitle>
            <p className="text-gray-600">Fix SystemAdmin access issues</p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Vấn đề:</strong> Không thể truy cập SystemAdmin page do database permissions.
                <br />
                <strong>Giải pháp:</strong> Tool này sẽ fix tất cả tables, policies và permissions cần thiết.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <Button 
                onClick={handleFullDatabaseFix}
                disabled={fixing}
                className="w-full h-12 text-lg"
                size="lg"
              >
                <Shield className={`h-5 w-5 mr-2 ${fixing ? 'animate-spin' : ''}`} />
                {fixing ? 'Đang fix database...' : 'Fix Database & Permissions'}
              </Button>

              <div className="text-sm text-gray-600 space-y-2">
                <p><strong>Tool này sẽ:</strong></p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Tạo missing tables (app_config, assets)</li>
                  <li>Fix RLS policies cho frontend access</li>
                  <li>Tạo database functions (switch_ai_provider)</li>
                  <li>Grant proper permissions cho user roles</li>
                  <li>Setup default configurations</li>
                </ul>
              </div>
            </div>

            {/* Results Display */}
            {results && (
              <Alert variant={results.success ? "default" : "destructive"}>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {results.success ? (
                        <>
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="font-medium">Database fix thành công!</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-4 w-4 text-red-600" />
                          <span className="font-medium">Database fix thất bại</span>
                        </>
                      )}
                    </div>
                    
                    {/* Show setup results */}
                    <div className="text-sm space-y-1">
                      {Object.entries(results.results || {}).map(([key, result]: [string, any]) => (
                        <div key={key} className="flex items-center justify-between">
                          <span>{key}:</span>
                          <span className={result.success ? 'text-green-600' : 'text-red-600'}>
                            {result.success ? '✓' : '✗'} {result.message || (result.success ? 'OK' : 'Failed')}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Show errors if any */}
                    {results.errors && results.errors.length > 0 && (
                      <div className="mt-2">
                        <p className="text-sm font-medium">Errors:</p>
                        <ul className="text-xs text-red-600 list-disc list-inside space-y-1">
                          {results.errors.map((error: string, index: number) => (
                            <li key={index}>{error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            <div className="text-center">
              <p className="text-sm text-gray-500">
                Sau khi fix xong, bạn sẽ được redirect tới SystemAdmin page
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};