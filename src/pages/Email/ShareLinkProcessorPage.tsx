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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link2 className="h-8 w-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-900">ShareLink Document Processor</h1>
            <Badge variant="secondary" className="bg-purple-100 text-purple-800">
              Enhanced
            </Badge>
            <Badge variant="outline" className="bg-green-100 text-green-800">
              Batch Mode
            </Badge>
          </div>
          <p className="text-gray-600">
            Process single links or batch multiple AI/document share links. Create knowledge files for Custom GPT.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Alert>
            <Bot className="h-4 w-4" />
            <AlertDescription>
              Cấu hình AI tại: <strong>System Admin</strong> → <strong>AI/ML</strong> để sử dụng tính năng AI
            </AlertDescription>
          </Alert>
        </div>
      </div>

      {/* Supported Platforms Info */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Supported Platforms:</strong> ChatGPT, Claude AI, Google Docs, Notion, GitHub Gists, 
          Pastebin, HackMD, Perplexity, Dropbox, OneDrive, and any public web documents.
        </AlertDescription>
      </Alert>

      {/* Enhanced Features Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Link2 className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">Single Processing</p>
                <p className="text-sm text-gray-500">Process one link at a time</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Bot className="h-5 w-5 text-purple-600" />
              <div>
                <p className="font-medium">Batch Processing</p>
                <p className="text-sm text-gray-500">Process multiple links together</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">Multiple Formats</p>
                <p className="text-sm text-gray-500">Markdown, DOCX, PDF output</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Upload className="h-5 w-5 text-orange-600" />
              <div>
                <p className="font-medium">Custom GPT Ready</p>
                <p className="text-sm text-gray-500">Knowledge files for ChatGPT</p>
              </div>
            </div>
          </CardContent>
        </Card>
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
      <div className="space-y-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Database className="h-5 w-5" />
          Processing History & Advanced Features
        </h2>
        
        {/* Error boundary để bắt lỗi database */}
        <ShareLinkErrorBoundary>
          <ShareLinkHistory maxItems={10} />
        </ShareLinkErrorBoundary>
      </div>

      {/* Enhanced Usage Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ExternalLink className="h-5 w-5" />
              Single Link Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-sm font-medium">
                  1
                </div>
                <div>
                  <p className="font-medium">Paste Share Link</p>
                  <p className="text-sm text-gray-600">
                    Any AI conversation or document share link
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-sm font-medium">
                  2
                </div>
                <div>
                  <p className="font-medium">Choose Formats</p>
                  <p className="text-sm text-gray-600">
                    Select Markdown, DOCX, or PDF output
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-sm font-medium">
                  3
                </div>
                <div>
                  <p className="font-medium">Generate & Download</p>
                  <p className="text-sm text-gray-600">
                    Get individual document files
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              Batch Mode (NEW)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">
                  1
                </div>
                <div>
                  <p className="font-medium">Collect Multiple Links</p>
                  <p className="text-sm text-gray-600">
                    Add ChatGPT, Claude, docs links to batch
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">
                  2
                </div>
                <div>
                  <p className="font-medium">Process Batch</p>
                  <p className="text-sm text-gray-600">
                    Automatic processing with progress tracking
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">
                  3
                </div>
                <div>
                  <p className="font-medium">Download Knowledge File</p>
                  <p className="text-sm text-gray-600">
                    Ready for ChatGPT Custom GPT upload
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ShareLinkProcessorPage;