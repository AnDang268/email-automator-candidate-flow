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
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Link2 className="h-10 w-10 text-gray-700" />
          <div>
            <h1 className="text-4xl font-bold text-gray-900 tracking-tight">ShareLink Document Processor</h1>
            <p className="text-lg text-gray-600 mt-2">
              Process single links or batch multiple AI/document share links. Create knowledge files for Custom GPT.
            </p>
          </div>
        </div>

        <Alert className="border-gray-200 bg-gray-50">
          <Bot className="h-4 w-4 text-gray-700" />
          <AlertDescription className="text-gray-700">
            Cấu hình AI tại: <strong>System Admin</strong> → <strong>AI/ML</strong> để sử dụng tính năng AI
          </AlertDescription>
        </Alert>
      </div>

      {/* Supported Platforms Info */}
      <Alert className="border-gray-200 bg-white">
        <Info className="h-4 w-4 text-gray-700" />
        <AlertDescription className="text-gray-700">
          <strong>Supported Platforms:</strong> ChatGPT, Claude AI, Google Docs, Notion, GitHub Gists,
          Pastebin, HackMD, Perplexity, Dropbox, OneDrive, and any public web documents.
        </AlertDescription>
      </Alert>

      {/* Enhanced Features Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-gray-200 hover:border-gray-300 transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Link2 className="h-5 w-5 text-gray-700" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Single Processing</p>
                <p className="text-sm text-gray-600">Process one link at a time</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 hover:border-gray-300 transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Bot className="h-5 w-5 text-gray-700" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Batch Processing</p>
                <p className="text-sm text-gray-600">Process multiple links together</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 hover:border-gray-300 transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <FileText className="h-5 w-5 text-gray-700" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Multiple Formats</p>
                <p className="text-sm text-gray-600">Markdown, DOCX, PDF output</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 hover:border-gray-300 transition-colors">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Upload className="h-5 w-5 text-gray-700" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Custom GPT Ready</p>
                <p className="text-sm text-gray-600">Knowledge files for ChatGPT</p>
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
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
          <Database className="h-6 w-6 text-gray-700" />
          Processing History & Advanced Features
        </h2>

        {/* Error boundary để bắt lỗi database */}
        <ShareLinkErrorBoundary>
          <ShareLinkHistory maxItems={10} />
        </ShareLinkErrorBoundary>
      </div>

      {/* Enhanced Usage Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-gray-200">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl font-semibold">
              <ExternalLink className="h-5 w-5 text-gray-700" />
              Single Link Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center text-sm font-semibold">
                  1
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Paste Share Link</p>
                  <p className="text-sm text-gray-600">
                    Any AI conversation or document share link
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center text-sm font-semibold">
                  2
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Choose Formats</p>
                  <p className="text-sm text-gray-600">
                    Select Markdown, DOCX, or PDF output
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center text-sm font-semibold">
                  3
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Generate & Download</p>
                  <p className="text-sm text-gray-600">
                    Get individual document files
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl font-semibold">
              <Bot className="h-5 w-5 text-gray-700" />
              Batch Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center text-sm font-semibold">
                  1
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Collect Multiple Links</p>
                  <p className="text-sm text-gray-600">
                    Add ChatGPT, Claude, docs links to batch
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center text-sm font-semibold">
                  2
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Process Batch</p>
                  <p className="text-sm text-gray-600">
                    Automatic processing with progress tracking
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center text-sm font-semibold">
                  3
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Download Knowledge File</p>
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