/**
 * 🔗 ShareLink Processor Page
 * 
 * Page wrapper cho ShareLink Processor component
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Link2, FileText, Download, Info, Bot, Upload, ExternalLink, Database } from 'lucide-react';
import ShareLinkProcessor from '@/components/ShareLinkProcessor';
import ShareLinkHistory from '@/components/ShareLinkHistory';
import ShareLinkErrorBoundary from '@/components/ShareLinkErrorBoundary';

const ShareLinkProcessorPage = () => {
  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Link2 className="h-10 w-10 text-gray-700" />
        <div>
          <h1 className="text-4xl font-bold text-gray-900 tracking-tight">ShareLink Document Processor</h1>
          <p className="text-lg text-gray-600 mt-2">
            Process AI conversations and documents into structured formats
          </p>
        </div>
      </div>

      {/* ShareLink Processor Component */}
      <ShareLinkErrorBoundary>
        <ShareLinkProcessor 
          onDocumentGenerated={(result) => {
            console.log('Document generated:', result);
            // Refresh history when new document is generated
            window.location.reload();
          }}
          maxFileSize={50 * 1024 * 1024} // 50MB
        />
      </ShareLinkErrorBoundary>

      {/* ShareLink History & Advanced Features */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
          <Database className="h-6 w-6 text-gray-700" />
          Processing History
        </h2>

        {/* Error boundary để bắt lỗi database */}
        <ShareLinkErrorBoundary>
          <ShareLinkHistory maxItems={10} />
        </ShareLinkErrorBoundary>
      </div>
    </div>
  );
};

export default ShareLinkProcessorPage;