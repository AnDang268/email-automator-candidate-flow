/**
 * 🕷️ GPT Crawler Processor Component
 * 
 * Component for advanced ChatGPT crawling with knowledge file generation
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { 
  Bot, 
  Download, 
  Loader2, 
  Plus,
  Trash2,
  FileText,
  Zap,
  Info,
  ExternalLink,
  Upload
} from 'lucide-react';

import { gptCrawlerService, ChatGPTConversation, KnowledgeFile } from '@/services/gptCrawlerService';

export interface GPTCrawlerProcessorProps {
  onKnowledgeFileGenerated?: (knowledgeFile: KnowledgeFile) => void;
  className?: string;
}

export default function GPTCrawlerProcessor({
  onKnowledgeFileGenerated,
  className
}: GPTCrawlerProcessorProps) {
  const [urls, setUrls] = useState<string[]>(['https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea']);
  const [newUrl, setNewUrl] = useState('');
  const [knowledgeTitle, setKnowledgeTitle] = useState('ChatGPT Knowledge Base');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [result, setResult] = useState<KnowledgeFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('batch');

  const { toast } = useToast();

  const addUrl = () => {
    if (newUrl.trim() && !urls.includes(newUrl.trim())) {
      if (gptCrawlerService.isChatGPTShareLink && !gptCrawlerService.isChatGPTShareLink(newUrl.trim())) {
        toast({
          title: "Invalid URL",
          description: "Please enter a valid ChatGPT share link",
          variant: "destructive"
        });
        return;
      }
      setUrls([...urls, newUrl.trim()]);
      setNewUrl('');
    }
  };

  const removeUrl = (index: number) => {
    setUrls(urls.filter((_, i) => i !== index));
  };

  const processBatchCrawling = async () => {
    if (urls.length === 0) {
      toast({
        title: "No URLs",
        description: "Please add at least one ChatGPT share link",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setError(null);
    setResult(null);
    setCurrentStep('Initializing...');

    try {
      // Step 1: Crawl all URLs
      setCurrentStep('Crawling ChatGPT conversations...');
      const crawlResult = await gptCrawlerService.crawlMultipleChatGPTLinks(
        urls,
        (completed, total) => {
          const progressPercent = (completed / total) * 70; // 70% for crawling
          setProgress(progressPercent);
          setCurrentStep(`Processing ${completed}/${total} conversations...`);
        }
      );

      if (!crawlResult.success || !crawlResult.data) {
        throw new Error(crawlResult.error || 'Crawling failed');
      }

      const conversations = crawlResult.data;
      setProgress(75);
      setCurrentStep('Creating knowledge file...');

      // Step 2: Create knowledge file
      const knowledgeResult = await gptCrawlerService.createKnowledgeFile(
        conversations,
        knowledgeTitle
      );

      if (!knowledgeResult.success || !knowledgeResult.data) {
        throw new Error(knowledgeResult.error || 'Knowledge file creation failed');
      }

      setProgress(100);
      setCurrentStep('Complete!');
      setResult(knowledgeResult.data);
      onKnowledgeFileGenerated?.(knowledgeResult.data);

      toast({
        title: "Success!",
        description: `Created knowledge file with ${conversations.length} conversations`,
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Processing failed';
      setError(errorMessage);
      toast({
        title: "Processing Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadKnowledgeFile = async (format: 'json' | 'markdown') => {
    if (!result) return;

    try {
      let blob: Blob;
      let filename: string;

      if (format === 'json') {
        const exportResult = await gptCrawlerService.exportForCustomGPT(result);
        if (!exportResult.success || !exportResult.data) {
          throw new Error('Export failed');
        }
        blob = exportResult.data;
        filename = `${result.title.replace(/[^a-zA-Z0-9]/g, '-')}-knowledge.json`;
      } else {
        // Markdown format
        const markdownContent = generateMarkdownReport(result);
        blob = new Blob([markdownContent], { type: 'text/markdown' });
        filename = `${result.title.replace(/[^a-zA-Z0-9]/g, '-')}-report.md`;
      }

      // Download file
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Downloaded!",
        description: `${filename} has been downloaded`,
      });

    } catch (error) {
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : 'Download failed',
        variant: "destructive"
      });
    }
  };

  const generateMarkdownReport = (knowledgeFile: KnowledgeFile): string => {
    return `# ${knowledgeFile.title}

**Mô tả**: ${knowledgeFile.description}  
**Tạo lúc**: ${new Date(knowledgeFile.metadata.crawledAt).toLocaleDateString('vi-VN')}  
**Tổng số trang**: ${knowledgeFile.metadata.totalPages}  
**Tổng số từ**: ${knowledgeFile.metadata.totalWords.toLocaleString()}

## 📊 Thống kê

| Metric | Value |
|--------|-------|
| Conversations | ${knowledgeFile.pages.length} |
| Total Words | ${knowledgeFile.metadata.totalWords.toLocaleString()} |
| Average Words/Conversation | ${Math.round(knowledgeFile.metadata.totalWords / knowledgeFile.pages.length)} |
| Processing Time | ${(knowledgeFile.metadata.processingTime / 1000).toFixed(1)}s |

## 📝 Conversations

${knowledgeFile.pages.map((page, index) => `
### ${index + 1}. ${page.title}

**URL**: [${page.url}](${page.url})  
**Words**: ${page.wordCount}  
**Extracted**: ${new Date(page.extractedAt).toLocaleDateString('vi-VN')}

${page.content.substring(0, 500)}${page.content.length > 500 ? '...' : ''}

---
`).join('\n')}

## 🎯 Cách sử dụng Knowledge File

### Upload vào ChatGPT Custom GPT:
1. Truy cập [ChatGPT](https://chat.openai.com/)
2. My GPTs → Create a GPT → Configure
3. Knowledge → Upload file JSON đã tạo

### Sử dụng với OpenAI Assistants:
1. Truy cập [OpenAI Platform](https://platform.openai.com/assistants)
2. Create Assistant → Upload file JSON

---
*Generated by GPT Crawler Service - ${new Date().toLocaleString('vi-VN')}*
`;
  };

  const generateExternalCrawlerInstructions = async () => {
    try {
      const instructionsResult = await gptCrawlerService.processWithExternalCrawler(urls);
      if (instructionsResult.success && instructionsResult.data) {
        // Create and download instructions file
        const blob = new Blob([instructionsResult.data], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'gpt-crawler-instructions.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        toast({
          title: "Instructions Generated!",
          description: "GPT-Crawler setup instructions downloaded",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate instructions",
        variant: "destructive"
      });
    }
  };

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-6 w-6 text-purple-600" />
            GPT Crawler Processor
          </CardTitle>
          <CardDescription>
            Advanced crawling for ChatGPT share links with knowledge file generation
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="batch">Batch Processing</TabsTrigger>
              <TabsTrigger value="external">External Crawler</TabsTrigger>
            </TabsList>

            <TabsContent value="batch" className="space-y-4">
              {/* URL Management */}
              <div className="space-y-3">
                <Label>ChatGPT Share Links</Label>
                
                {/* Add URL */}
                <div className="flex gap-2">
                  <Input
                    placeholder="https://chatgpt.com/share/..."
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addUrl()}
                    disabled={isProcessing}
                  />
                  <Button onClick={addUrl} disabled={isProcessing} size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>

                {/* URL List */}
                {urls.length > 0 && (
                  <div className="space-y-2">
                    {urls.map((url, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 border rounded">
                        <ExternalLink className="h-4 w-4 text-gray-400" />
                        <span className="flex-1 text-sm font-mono truncate">{url}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeUrl(index)}
                          disabled={isProcessing}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Badge variant="secondary">{urls.length} conversation(s)</Badge>
                  </div>
                )}
              </div>

              {/* Knowledge File Title */}
              <div className="space-y-2">
                <Label htmlFor="knowledge-title">Knowledge File Title</Label>
                <Input
                  id="knowledge-title"
                  value={knowledgeTitle}
                  onChange={(e) => setKnowledgeTitle(e.target.value)}
                  disabled={isProcessing}
                  placeholder="e.g., Business Strategy Knowledge Base"
                />
              </div>

              {/* Progress */}
              {isProcessing && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{currentStep}</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}

              {/* Process Button */}
              <Button
                onClick={processBatchCrawling}
                disabled={isProcessing || urls.length === 0}
                className="w-full"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    Create Knowledge File
                  </>
                )}
              </Button>
            </TabsContent>

            <TabsContent value="external" className="space-y-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Sử dụng GPT-Crawler external tool để crawling mạnh mẽ hơn với Puppeteer
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div>
                  <Label>URLs to Crawl</Label>
                  <Textarea
                    placeholder="Paste multiple ChatGPT share links, one per line..."
                    value={urls.join('\n')}
                    onChange={(e) => setUrls(e.target.value.split('\n').filter(url => url.trim()))}
                    rows={6}
                  />
                </div>

                <Button onClick={generateExternalCrawlerInstructions} className="w-full">
                  <Download className="mr-2 h-4 w-4" />
                  Generate GPT-Crawler Setup Instructions
                </Button>

                <div className="bg-gray-50 p-4 rounded-lg text-sm">
                  <h4 className="font-medium mb-2">🚀 External Crawler Benefits:</h4>
                  <ul className="space-y-1 text-gray-600">
                    <li>• JavaScript rendering với Puppeteer</li>
                    <li>• Crawling sâu hơn và chính xác hơn</li>
                    <li>• Hỗ trợ authentication nếu cần</li>
                    <li>• Tạo file JSON chuẩn cho Custom GPT</li>
                  </ul>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Error Display */}
          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Results */}
          {result && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-green-600" />
                  Knowledge File Created
                </CardTitle>
                <CardDescription>
                  {result.metadata.totalPages} conversations • {result.metadata.totalWords.toLocaleString()} words
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Summary */}
                <div>
                  <h4 className="font-medium mb-2">{result.title}</h4>
                  <p className="text-sm text-gray-600">{result.description}</p>
                </div>

                {/* Conversations List */}
                <div className="space-y-2">
                  <h4 className="font-medium">📝 Conversations Processed:</h4>
                  {result.pages.slice(0, 5).map((page, index) => (
                    <div key={index} className="flex items-center justify-between p-2 border rounded text-sm">
                      <div>
                        <div className="font-medium">{page.title}</div>
                        <div className="text-gray-500">{page.wordCount} words</div>
                      </div>
                      <a 
                        href={page.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  ))}
                  {result.pages.length > 5 && (
                    <div className="text-sm text-gray-500 text-center">
                      +{result.pages.length - 5} more conversations...
                    </div>
                  )}
                </div>

                {/* Download Options */}
                <div className="space-y-2">
                  <h4 className="font-medium">📁 Download Options:</h4>
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      onClick={() => downloadKnowledgeFile('json')}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Custom GPT JSON
                      <Badge variant="secondary" className="ml-2">Recommended</Badge>
                    </Button>
                    
                    <Button
                      variant="outline"
                      onClick={() => downloadKnowledgeFile('markdown')}
                      className="flex items-center gap-2"
                    >
                      <FileText className="h-4 w-4" />
                      Markdown Report
                    </Button>
                  </div>
                </div>

                {/* Usage Instructions */}
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Cách sử dụng file JSON:</strong><br />
                    1. Tải file "Custom GPT JSON"<br />
                    2. Vào ChatGPT → My GPTs → Create a GPT<br />
                    3. Configure → Knowledge → Upload file JSON<br />
                    4. Your Custom GPT sẽ có kiến thức từ các conversations này!
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}