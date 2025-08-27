/**
 * 🔗 ShareLink Demo Page
 * 
 * Demo page showcasing the ShareLink document generator feature
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ShareLinkProcessor from '@/components/ShareLinkProcessor';
import { useShareLink } from '@/hooks/useShareLink';
import { 
  ExternalLink, 
  FileText, 
  Clock, 
  BarChart3, 
  Trash2,
  Info,
  Lightbulb,
  Zap
} from 'lucide-react';
import { DocumentResult, SupportedPlatform, DocumentFormat } from '@/services/shareLinkParserService';

const EXAMPLE_LINKS = [
  {
    platform: SupportedPlatform.CHATGPT,
    url: 'https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea',
    description: 'AI conversation about React best practices'
  },
  {
    platform: SupportedPlatform.GOOGLE_DOCS,
    url: 'https://docs.google.com/document/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit',
    description: 'Google Docs sample document'
  }
];

const PLATFORM_STATS = {
  [SupportedPlatform.CHATGPT]: { name: 'ChatGPT', color: 'bg-green-100 text-green-800' },
  [SupportedPlatform.GOOGLE_DOCS]: { name: 'Google Docs', color: 'bg-blue-100 text-blue-800' },
  [SupportedPlatform.NOTION]: { name: 'Notion', color: 'bg-gray-100 text-gray-800' },
  [SupportedPlatform.GITHUB_GIST]: { name: 'GitHub Gist', color: 'bg-purple-100 text-purple-800' },
  [SupportedPlatform.PASTEBIN]: { name: 'Pastebin', color: 'bg-orange-100 text-orange-800' },
  [SupportedPlatform.HACKMD]: { name: 'HackMD', color: 'bg-indigo-100 text-indigo-800' }
};

export default function ShareLinkDemo() {
  const [activeResult, setActiveResult] = useState<DocumentResult | null>(null);
  const { history, clearHistory, downloadDocument } = useShareLink();

  const handleDocumentGenerated = (result: DocumentResult) => {
    setActiveResult(result);
  };

  const calculateStats = () => {
    const totalDocuments = history.reduce((sum, item) => sum + item.documentCount, 0);
    const totalWords = history.reduce((sum, item) => sum + item.wordCount, 0);
    const platformCounts = history.reduce((acc, item) => {
      acc[item.platform] = (acc[item.platform] || 0) + 1;
      return acc;
    }, {} as Record<SupportedPlatform, number>);

    return {
      totalProcessed: history.length,
      totalDocuments,
      totalWords,
      platformCounts
    };
  };

  const stats = calculateStats();

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold flex items-center justify-center gap-2">
          <ExternalLink className="h-8 w-8 text-blue-600" />
          ShareLink Document Generator
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Transform shared links from various platforms into well-structured documents. 
          Extract content from ChatGPT conversations, Google Docs, and more.
        </p>
      </div>

      <Tabs defaultValue="processor" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="processor">Processor</TabsTrigger>
          <TabsTrigger value="examples">Examples</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="about">About</TabsTrigger>
        </TabsList>

        {/* Main Processor */}
        <TabsContent value="processor" className="space-y-6">
          <ShareLinkProcessor 
            onDocumentGenerated={handleDocumentGenerated}
            supportedFormats={[DocumentFormat.MARKDOWN, DocumentFormat.DOCX, DocumentFormat.PDF]}
          />
        </TabsContent>

        {/* Examples */}
        <TabsContent value="examples" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5" />
                Example Links
              </CardTitle>
              <CardDescription>
                Try these example links to see how the processor works
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {EXAMPLE_LINKS.map((example, index) => (
                <div key={index} className="p-4 border rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge className={PLATFORM_STATS[example.platform].color}>
                      {PLATFORM_STATS[example.platform].name}
                    </Badge>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(example.url);
                      }}
                    >
                      Copy URL
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">{example.description}</p>
                  <code className="block text-xs bg-muted p-2 rounded break-all">
                    {example.url}
                  </code>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5" />
                Supported Platforms
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {Object.entries(PLATFORM_STATS).map(([platform, info]) => (
                  <div key={platform} className="p-3 border rounded-lg text-center">
                    <Badge className={info.color}>{info.name}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History */}
        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Processing History
                </CardTitle>
                <CardDescription>
                  Recent ShareLink processing activities
                </CardDescription>
              </div>
              {history.length > 0 && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={clearHistory}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No processing history yet</p>
                  <p className="text-sm">Process a ShareLink to see it here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={PLATFORM_STATS[item.platform].color}>
                            {PLATFORM_STATS[item.platform].name}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {item.processedAt.toLocaleDateString()} {item.processedAt.toLocaleTimeString()}
                          </span>
                        </div>
                        <h3 className="font-medium truncate">{item.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {item.documentCount} documents • {item.wordCount} words
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stats */}
          {history.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-3 border rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{stats.totalProcessed}</div>
                    <div className="text-sm text-muted-foreground">Links Processed</div>
                  </div>
                  <div className="text-center p-3 border rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{stats.totalDocuments}</div>
                    <div className="text-sm text-muted-foreground">Documents Generated</div>
                  </div>
                  <div className="text-center p-3 border rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">{stats.totalWords.toLocaleString()}</div>
                    <div className="text-sm text-muted-foreground">Words Processed</div>
                  </div>
                  <div className="text-center p-3 border rounded-lg">
                    <div className="text-2xl font-bold text-orange-600">
                      {Object.keys(stats.platformCounts).length}
                    </div>
                    <div className="text-sm text-muted-foreground">Platforms Used</div>
                  </div>
                </div>

                <Separator className="my-4" />

                <div>
                  <h4 className="font-medium mb-3">Platform Breakdown</h4>
                  <div className="space-y-2">
                    {Object.entries(stats.platformCounts).map(([platform, count]) => (
                      <div key={platform} className="flex items-center justify-between">
                        <Badge className={PLATFORM_STATS[platform as SupportedPlatform].color}>
                          {PLATFORM_STATS[platform as SupportedPlatform].name}
                        </Badge>
                        <span className="text-sm font-medium">{count} links</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* About */}
        <TabsContent value="about" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Features
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <h3 className="font-semibold mb-2">🔍 Smart Content Extraction</h3>
                  <p className="text-sm text-muted-foreground">
                    Automatically detects and extracts content from various sharing platforms with intelligent parsing.
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h3 className="font-semibold mb-2">🤖 AI-Powered Structuring</h3>
                  <p className="text-sm text-muted-foreground">
                    Uses advanced AI to analyze and structure content into logical sections with summaries and key points.
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h3 className="font-semibold mb-2">📄 Multiple Output Formats</h3>
                  <p className="text-sm text-muted-foreground">
                    Generate documents in Markdown, Word (DOCX), and PDF formats to suit different use cases.
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h3 className="font-semibold mb-2">⚡ Real-time Processing</h3>
                  <p className="text-sm text-muted-foreground">
                    Live progress updates during processing with detailed status information and error handling.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>How It Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">1</div>
                  <div>
                    <h4 className="font-semibold">URL Analysis</h4>
                    <p className="text-sm text-muted-foreground">System detects the platform and validates the share link format</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">2</div>
                  <div>
                    <h4 className="font-semibold">Content Extraction</h4>
                    <p className="text-sm text-muted-foreground">Platform-specific parsers extract raw content from the shared resource</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">3</div>
                  <div>
                    <h4 className="font-semibold">AI Processing</h4>
                    <p className="text-sm text-muted-foreground">Gemini AI analyzes and structures the content into logical sections</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">4</div>
                  <div>
                    <h4 className="font-semibold">Document Generation</h4>
                    <p className="text-sm text-muted-foreground">Multiple format generators create downloadable documents</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Technical Implementation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <p><strong>Service Layer:</strong> Built on the existing BaseService architecture with consistent error handling and logging</p>
                <p><strong>AI Integration:</strong> Leverages the existing Gemini AI service for content analysis and structuring</p>
                <p><strong>Document Generation:</strong> Modular generators for different output formats with extensible architecture</p>
                <p><strong>Type Safety:</strong> Full TypeScript support with comprehensive type definitions</p>
                <p><strong>Error Handling:</strong> Robust error handling with user-friendly error messages and retry mechanisms</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}