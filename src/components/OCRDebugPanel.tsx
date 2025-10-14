/**
 * 🐛 DEBUG: Test OCR Providers Loading
 * Component để test xem providers có load được từ database không
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ocrAppConfigService } from '@/services/ocrAppConfigService';
import type { OCRProvider } from '@/services/ocrAppConfigService';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export function OCRDebugPanel() {
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<OCRProvider[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    console.log('🔍 DEBUG: Starting to load OCR providers...');
    setLoading(true);
    setError(null);

    try {
      const data = await ocrAppConfigService.getProviders();
      console.log('✅ DEBUG: Providers loaded:', data);
      setProviders(data);
      
      if (data.length === 0) {
        setError('⚠️ Providers array is empty!');
      }
    } catch (err: any) {
      console.error('❌ DEBUG: Error loading providers:', err);
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>🐛 DEBUG: Loading OCR Providers...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading from database...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2 border-orange-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🐛 DEBUG: OCR Providers Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Error Display */}
        {error && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Providers Count */}
        <div className="p-4 bg-muted rounded-lg">
          <div className="text-sm text-muted-foreground">Providers Count</div>
          <div className="text-2xl font-bold">{providers.length}</div>
        </div>

        {/* Providers List */}
        {providers.length > 0 ? (
          <div className="space-y-2">
            <div className="font-medium">Providers Loaded:</div>
            {providers.map((provider) => (
              <div
                key={provider.id}
                className="p-3 bg-muted/50 rounded-lg border flex items-center justify-between"
              >
                <div>
                  <div className="font-medium">{provider.display_name}</div>
                  <div className="text-sm text-muted-foreground">
                    ID: {provider.id} | Priority: {provider.priority}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {provider.enabled ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-gray-400" />
                  )}
                  {provider.is_default && (
                    <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded">
                      DEFAULT
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Alert>
            <AlertDescription>
              ⚠️ No providers found! Migration may not have run or data format is incorrect.
            </AlertDescription>
          </Alert>
        )}

        {/* Raw JSON Display */}
        <details className="bg-black/5 p-4 rounded-lg">
          <summary className="cursor-pointer font-medium">
            📊 Raw Data (Click to expand)
          </summary>
          <pre className="mt-2 text-xs overflow-auto">
            {JSON.stringify(providers, null, 2)}
          </pre>
        </details>

        {/* Database Check */}
        <Alert>
          <AlertDescription>
            <div className="space-y-2">
              <div className="font-medium">💡 Troubleshooting Tips:</div>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>If count = 0: Migration not run or wrong key in app_config</li>
                <li>If count = 3 but UI empty: Check OCRConfigManagerSimple rendering</li>
                <li>Check Console (F12) for errors</li>
                <li>Verify: SELECT * FROM app_config WHERE key = 'ocr_providers_list'</li>
              </ul>
            </div>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
