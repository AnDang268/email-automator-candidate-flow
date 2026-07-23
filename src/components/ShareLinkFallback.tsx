/**
 * 🛡️ ShareLink Fallback Component
 *
 * Fallback UI khi database không khả dụng
 */

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Database,
  AlertCircle,
  Wrench,
  ExternalLink,
  RefreshCw,
  CheckCircle,
} from "lucide-react";

interface ShareLinkFallbackProps {
  error?: string;
  onRetry?: () => void;
  showDatabaseInfo?: boolean;
}

export const ShareLinkFallback: React.FC<ShareLinkFallbackProps> = ({
  error,
  onRetry,
  showDatabaseInfo = true,
}) => {
  return (
    <div className="space-y-4">
      {/* Database Status Alert */}
      <Alert className="border-yellow-200 bg-yellow-50">
        <AlertCircle className="h-4 w-4 text-yellow-600" />
        <AlertDescription>
          <div className="flex items-center justify-between">
            <div>
              <strong>Database Features Unavailable:</strong> ShareLink history
              and batch processing require database connection.
            </div>
            <Badge
              variant="outline"
              className="text-yellow-700 border-yellow-300"
            >
              DB Required
            </Badge>
          </div>
        </AlertDescription>
      </Alert>

      {/* Core Features Still Work Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            Available Features
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-semibold text-green-700">
                ✅ Working Features
              </h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Single ShareLink processing</li>
                <li>• Document generation (MD, PDF)</li>
                <li>• AI content extraction</li>
                <li>• Direct downloads</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-yellow-700">
                ⚠️ Database Required
              </h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Processing history</li>
                <li>• Batch processing</li>
                <li>• Knowledge file management</li>
                <li>• Usage statistics</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Database Setup Instructions */}
      {showDatabaseInfo && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-600" />
              Database Setup (Developer)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              To enable full ShareLink features, ensure Supabase is running and
              migrations are applied:
            </p>

            <div className="bg-slate-100 p-3 rounded-lg font-mono text-sm">
              <div>npx supabase start</div>
              <div>npx supabase db push</div>
            </div>

            <div className="flex gap-2">
              {onRetry && (
                <Button onClick={onRetry} variant="outline" size="sm">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry Connection
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <a
                  href="https://supabase.com/docs/guides/getting-started"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Supabase Docs
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error Details */}
      {error && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <Wrench className="h-5 w-5" />
              Technical Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-red-50 p-3 rounded-lg">
              <code className="text-sm text-red-800">{error}</code>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ShareLinkFallback;
