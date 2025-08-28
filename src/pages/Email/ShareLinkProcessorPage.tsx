/**
 * 🔗 ShareLink Processor Page
 * 
 * Page wrapper cho ShareLink Processor component
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Link2, FileText, Download, Info } from 'lucide-react';
import ShareLinkProcessor from '@/components/ShareLinkProcessor';
import { AIConfigTrigger } from '@/components/AIConfigTrigger';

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
              AI-Enhanced
            </Badge>
          </div>
          <p className="text-gray-600">
            Convert AI shared links (ChatGPT, Google Docs, Notion) into downloadable documents
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AIConfigTrigger 
            variant="outline"
            showBadge={true}
            badgePosition="top"
          />
        </div>
      </div>

      {/* Supported Platforms Info */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Supported Platforms:</strong> ChatGPT shared conversations, Google Docs public links, 
          Notion public pages, GitHub Gists, Pastebin, and HackMD documents.
        </AlertDescription>
      </Alert>

      {/* Quick Features Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Link2 className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">Link Processing</p>
                <p className="text-sm text-gray-500">Extract content from share links</p>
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
              <Download className="h-5 w-5 text-orange-600" />
              <div>
                <p className="font-medium">Bulk Download</p>
                <p className="text-sm text-gray-500">Process and download multiple files</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ShareLink Processor Component */}
      <ShareLinkProcessor 
        onDocumentGenerated={(result) => {
          console.log('Document generated:', result);
        }}
        maxFileSize={50 * 1024 * 1024} // 50MB
      />

      {/* Usage Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>How to Use</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">
                1
              </div>
              <div>
                <p className="font-medium">Copy Share Link</p>
                <p className="text-sm text-gray-600">
                  Get a shareable link from ChatGPT, Google Docs, Notion, or other supported platforms
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">
                2
              </div>
              <div>
                <p className="font-medium">Select Output Formats</p>
                <p className="text-sm text-gray-600">
                  Choose which document formats you want (Markdown, DOCX, PDF)
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">
                3
              </div>
              <div>
                <p className="font-medium">Generate & Download</p>
                <p className="text-sm text-gray-600">
                  Click "Generate Documents" and download your processed files
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ShareLinkProcessorPage;