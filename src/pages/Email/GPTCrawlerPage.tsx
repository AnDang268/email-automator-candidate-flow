/**
 * 🕷️ GPT Crawler Page
 * 
 * Page for advanced ChatGPT crawling and knowledge file generation
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Bot, Zap, FileText, Upload, Info } from 'lucide-react';
import GPTCrawlerProcessor from '@/components/GPTCrawlerProcessor';
import { AIConfigTrigger } from '@/components/AIConfigTrigger';

const GPTCrawlerPage = () => {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Bot className="h-8 w-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-900">GPT Crawler</h1>
            <Badge variant="secondary" className="bg-purple-100 text-purple-800">
              Advanced
            </Badge>
          </div>
          <p className="text-gray-600">
            Crawl multiple ChatGPT conversations and create knowledge files for Custom GPT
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

      {/* Features Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Bot className="h-5 w-5 text-purple-600" />
              <div>
                <p className="font-medium">Batch Processing</p>
                <p className="text-sm text-gray-500">Process multiple links at once</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Zap className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">Smart Extraction</p>
                <p className="text-sm text-gray-500">Advanced content parsing</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">Knowledge Files</p>
                <p className="text-sm text-gray-500">Structured JSON output</p>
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
                <p className="text-sm text-gray-500">Direct upload to ChatGPT</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Processor */}
      <GPTCrawlerProcessor 
        onKnowledgeFileGenerated={(knowledgeFile) => {
          console.log('Knowledge file generated:', knowledgeFile);
        }}
      />

      {/* Comparison with ShareLink Processor */}
      <Card>
        <CardHeader>
          <CardTitle>🔄 So sánh với ShareLink Processor</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-3 text-blue-600">📄 ShareLink Processor</h4>
              <ul className="space-y-2 text-sm">
                <li>✅ Xử lý 1 link tại một thời điểm</li>
                <li>✅ Tạo documents (MD, DOCX, PDF)</li>
                <li>✅ UI đơn giản, dễ sử dụng</li>
                <li>⚠️ Limited extraction cho ChatGPT</li>
                <li>⚠️ Không tối ưu cho Custom GPT</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium mb-3 text-purple-600">🕷️ GPT Crawler</h4>
              <ul className="space-y-2 text-sm">
                <li>✅ Batch processing nhiều links</li>
                <li>✅ Tạo knowledge files cho Custom GPT</li>
                <li>✅ Advanced extraction methods</li>
                <li>✅ Tích hợp external GPT-Crawler tool</li>
                <li>✅ Tối ưu cho AI training</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Usage Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>📚 Hướng dẫn sử dụng</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <h4 className="font-medium mb-3">🎯 Mục tiêu: Tạo Custom GPT từ ChatGPT conversations</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">1</div>
                    <span className="font-medium">Collect Links</span>
                  </div>
                  <p className="text-sm text-gray-600 ml-8">
                    Thu thập các ChatGPT share links có giá trị
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">2</div>
                    <span className="font-medium">Process & Extract</span>
                  </div>
                  <p className="text-sm text-gray-600 ml-8">
                    Xử lý batch và trích xuất nội dung
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-purple-100 text-purple-800 rounded-full flex items-center justify-center text-sm font-medium">3</div>
                    <span className="font-medium">Upload to ChatGPT</span>
                  </div>
                  <p className="text-sm text-gray-600 ml-8">
                    Upload JSON file vào Custom GPT
                  </p>
                </div>
              </div>
            </div>

            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>💡 Pro Tip:</strong> Để có kết quả tốt nhất, hãy chọn các ChatGPT conversations 
                có nội dung liên quan đến cùng một chủ đề hoặc domain kiến thức.
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GPTCrawlerPage;