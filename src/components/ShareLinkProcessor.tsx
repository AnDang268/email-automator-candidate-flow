/**
 * 🔗 ShareLink Processor Component
 * 
 * Main component for processing shared links and generating documents
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { 
  Download, 
  Loader2, 
  FileText, 
  File, 
  FileSpreadsheet, 
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Eye
} from 'lucide-react';
import { cn } from '@/lib/utils';

import { 
  shareLinkParserService,
  DocumentFormat,
  DocumentResult,
  GeneratedDocument,
  SupportedPlatform
} from '@/services/shareLinkParserService';

export interface ShareLinkProcessorProps {
  onDocumentGenerated?: (result: DocumentResult) => void;
  supportedFormats?: DocumentFormat[];
  maxFileSize?: number;
  className?: string;
}

const PLATFORM_INFO = {
  [SupportedPlatform.CHATGPT]: {
    name: 'ChatGPT',
    color: 'bg-green-100 text-green-800',
    example: 'https://chatgpt.com/share/...'
  },
  [SupportedPlatform.GOOGLE_DOCS]: {
    name: 'Google Docs',
    color: 'bg-blue-100 text-blue-800',
    example: 'https://docs.google.com/document/d/...'
  },
  [SupportedPlatform.NOTION]: {
    name: 'Notion',
    color: 'bg-gray-100 text-gray-800',
    example: 'https://notion.so/...'
  },
  [SupportedPlatform.GITHUB_GIST]: {
    name: 'GitHub Gist',
    color: 'bg-purple-100 text-purple-800',
    example: 'https://gist.github.com/...'
  },
  [SupportedPlatform.PASTEBIN]: {
    name: 'Pastebin',
    color: 'bg-orange-100 text-orange-800',
    example: 'https://pastebin.com/...'
  },
  [SupportedPlatform.HACKMD]: {
    name: 'HackMD',
    color: 'bg-indigo-100 text-indigo-800',
    example: 'https://hackmd.io/...'
  }
};

const FORMAT_INFO = {
  [DocumentFormat.MARKDOWN]: { 
    icon: FileText, 
    color: 'text-blue-600', 
    label: 'Markdown',
    description: 'Plain text with formatting'
  },
  [DocumentFormat.DOCX]: { 
    icon: FileSpreadsheet, 
    color: 'text-green-600', 
    label: 'Word Document',
    description: 'Microsoft Word compatible'
  },
  [DocumentFormat.PDF]: { 
    icon: File, 
    color: 'text-red-600', 
    label: 'PDF Document',
    description: 'Portable Document Format'
  }
};

export default function ShareLinkProcessor({
  onDocumentGenerated,
  supportedFormats = [DocumentFormat.MARKDOWN, DocumentFormat.PDF],
  className
}: ShareLinkProcessorProps) {
  const [url, setUrl] = useState('');
  const [selectedFormats, setSelectedFormats] = useState<DocumentFormat[]>([DocumentFormat.MARKDOWN]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<DocumentResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string[]>([]);

  const { toast } = useToast();

  const addDebugInfo = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setDebugInfo(prev => [...prev.slice(-10), `[${timestamp}] ${message}`]);
  };

  const validateUrl = (url: string): string | null => {
    if (!url.trim()) {
      return 'Please enter a URL';
    }

    try {
      const urlObj = new URL(url);
      
      // Must be http or https
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return 'URL must use http:// or https://';
      }
      
      // Must have a valid hostname
      if (!urlObj.hostname || urlObj.hostname.length < 3) {
        return 'URL must have a valid domain name';
      }
      
    } catch {
      return 'Please enter a valid URL (e.g., https://example.com)';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('🚀 ShareLink Processing Started:', { url, selectedFormats, timestamp: new Date().toISOString() });
    addDebugInfo(`🚀 Processing started for: ${url}`);
    setDebugInfo([]); // Clear previous debug info
    
    const urlError = validateUrl(url);
    if (urlError) {
      console.error('❌ URL Validation Failed:', urlError);
      addDebugInfo(`❌ URL validation failed: ${urlError}`);
      setError(urlError);
      toast({
        title: "Invalid URL",
        description: urlError,
        variant: "destructive"
      });
      return;
    }

    if (selectedFormats.length === 0) {
      console.error('❌ No formats selected');
      addDebugInfo(`❌ No formats selected`);
      setError('Please select at least one output format');
      toast({
        title: "No Format Selected",
        description: "Please select at least one output format",
        variant: "destructive"
      });
      return;
    }

    console.log('✅ Validation passed, starting processing...');
    addDebugInfo(`✅ URL validation passed`);
    addDebugInfo(`📋 Selected formats: ${selectedFormats.join(', ')}`);
    setIsProcessing(true);
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      console.log('📞 Calling ShareLink service...');
      addDebugInfo(`📞 Calling ShareLink service...`);
      const processResult = await shareLinkParserService.processShareLink(url, {
        formats: selectedFormats,
        onProgress: (progressValue) => {
          console.log('📈 Progress update:', progressValue);
          setProgress(progressValue);
        }
      });

      console.log('📤 Service result:', { 
        success: processResult.success, 
        hasData: !!processResult.data, 
        error: processResult.error 
      });

      if (!processResult.success) {
        console.error('❌ Service returned failure:', processResult.error);
        addDebugInfo(`❌ Service failed: ${processResult.error}`);
        throw new Error(processResult.error || 'Processing failed');
      }

      const documentResult = processResult.data!;
      console.log('✅ Processing completed successfully:', {
        platform: documentResult.platform,
        documentsGenerated: documentResult.documents.length,
        title: documentResult.content.title,
        wordCount: documentResult.metadata.wordCount
      });
      
      addDebugInfo(`✅ Success! Generated ${documentResult.documents.length} documents`);
      addDebugInfo(`📄 Title: ${documentResult.content.title}`);
      addDebugInfo(`🔢 Word count: ${documentResult.metadata.wordCount}`);
      
      setResult(documentResult);
      onDocumentGenerated?.(documentResult);

      toast({
        title: "Success!",
        description: `Generated ${documentResult.documents.length} document(s) from ${PLATFORM_INFO[documentResult.platform]?.name}`,
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      console.error('❌ ShareLink processing failed:', {
        error: errorMessage,
        url,
        selectedFormats,
        stack: error instanceof Error ? error.stack : undefined
      });
      
      addDebugInfo(`❌ Error: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        addDebugInfo(`📍 Stack: ${error.stack.split('\n')[0]}`);
      }
      
      setError(errorMessage);
      toast({
        title: "Processing Failed",
        description: `Error: ${errorMessage}`,
        variant: "destructive"
      });
    } finally {
      console.log('🏁 Processing finished, cleaning up...');
      addDebugInfo(`🏁 Processing finished`);
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const handleDownload = (doc: GeneratedDocument) => {
    const link = document.createElement('a');
    link.href = doc.url;
    link.download = doc.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Download Started",
      description: `Downloading ${doc.filename}`,
    });
  };

  const handlePreview = (document: GeneratedDocument) => {
    if (document.format === DocumentFormat.MARKDOWN) {
      // Open in new window for preview
      const newWindow = window.open('', '_blank');
      if (newWindow) {
        newWindow.document.write(`
          <html>
            <head><title>Preview: ${document.filename}</title></head>
            <body style="font-family: monospace; padding: 20px; white-space: pre-wrap;">
              ${document.blob.text ? document.blob.text() : 'Loading...'}
            </body>
          </html>
        `);
      }
    } else {
      window.open(document.url, '_blank');
    }
  };

  const resetForm = () => {
    setUrl('');
    setSelectedFormats([DocumentFormat.MARKDOWN]);
    setResult(null);
    setError(null);
    setProgress(0);
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Input Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5" />
            ShareLink Document Generator
          </CardTitle>
          <CardDescription>
            Import content from shared links and generate structured documents
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {/* URL Input */}
            <div className="space-y-2">
              <Label htmlFor="sharelink-url">Share Link URL</Label>
              <Input
                id="sharelink-url"
                type="url"
                placeholder="Paste your share link here... (Ctrl+V or right-click to paste)"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setError(null);
                }}
                onPaste={async (e) => {
                  // Auto-detect pasted content
                  setTimeout(() => {
                    const pastedValue = (e.target as HTMLInputElement).value;
                    if (pastedValue && pastedValue !== url) {
                      console.log('Auto-detected pasted URL:', pastedValue);
                      setUrl(pastedValue);
                      setError(null);
                    }
                  }, 100);
                }}
                onFocus={() => {
                  // If input is empty, try to read clipboard
                  if (!url && navigator.clipboard?.readText) {
                    navigator.clipboard.readText()
                      .then(text => {
                        if (text && text.startsWith('http') && text !== url) {
                          setUrl(text);
                          setError(null);
                        }
                      })
                      .catch(() => {
                        // Ignore clipboard errors
                      });
                  }
                }}
                disabled={isProcessing}
                className={error ? 'border-red-500' : ''}
              />
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <p className="text-xs text-muted-foreground">
                💡 Tip: This tool can extract content from any website, not just supported platforms
              </p>
            </div>

            {/* Supported Platforms */}
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Optimized Platforms</Label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PLATFORM_INFO).map(([platform, info]) => (
                  <Badge 
                    key={platform} 
                    variant="outline" 
                    className={cn("text-xs", info.color)}
                  >
                    {info.name}
                  </Badge>
                ))}
                <Badge variant="outline" className="text-xs bg-gray-50 text-gray-700">
                  + Any Website
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                ⚡ Optimized extraction for listed platforms, universal extraction for others
              </p>
            </div>

            {/* Format Selection */}
            <div className="space-y-3">
              <Label>Output Formats</Label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {supportedFormats.map(format => {
                  const info = FORMAT_INFO[format];
                  const Icon = info.icon;
                  
                  return (
                    <div 
                      key={format} 
                      className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50"
                    >
                      <Checkbox
                        id={format}
                        checked={selectedFormats.includes(format)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedFormats([...selectedFormats, format]);
                          } else {
                            setSelectedFormats(selectedFormats.filter(f => f !== format));
                          }
                        }}
                        disabled={isProcessing}
                      />
                      <div className="flex items-center space-x-2 flex-1">
                        <Icon className={cn("h-4 w-4", info.color)} />
                        <div>
                          <Label htmlFor={format} className="text-sm font-medium cursor-pointer">
                            {info.label}
                          </Label>
                          <p className="text-xs text-muted-foreground">{info.description}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Progress Bar */}
            {isProcessing && (
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span>Processing ShareLink...</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
                <div className="text-xs text-muted-foreground">
                  {progress < 25 ? 'Analyzing URL...' :
                   progress < 50 ? 'Extracting content...' :
                   progress < 75 ? 'Processing with AI...' :
                   progress < 100 ? 'Generating documents...' :
                   'Complete!'}
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex gap-2">
            <Button
              type="submit"
              disabled={isProcessing || !url.trim() || selectedFormats.length === 0}
              className="flex-1"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Generate Documents
                </>
              )}
            </Button>
            
            {result && (
              <Button
                type="button"
                variant="outline"
                onClick={resetForm}
              >
                New Link
              </Button>
            )}
          </CardFooter>
        </form>
      </Card>

      {/* Results */}
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Documents Generated Successfully
            </CardTitle>
            <CardDescription>
              Processed from {PLATFORM_INFO[result.platform]?.name} • {result.metadata.wordCount} words • {(result.metadata.processingTime / 1000).toFixed(1)}s
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Content Preview */}
            <div>
              <h3 className="font-semibold mb-2 text-lg">{result.content.title}</h3>
              <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                {result.content.summary}
              </p>
              
              <div className="flex flex-wrap gap-2 mb-4">
                {result.content.keyPoints.slice(0, 3).map((point, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {point.substring(0, 40)}...
                  </Badge>
                ))}
                {result.content.keyPoints.length > 3 && (
                  <Badge variant="outline" className="text-xs">
                    +{result.content.keyPoints.length - 3} more
                  </Badge>
                )}
              </div>
            </div>

            <Separator />

            {/* Generated Documents */}
            <div className="space-y-3">
              <h4 className="font-medium">Generated Documents ({result.documents.length})</h4>
              {result.documents.map((doc, index) => {
                const info = FORMAT_INFO[doc.format];
                const Icon = info.icon;
                
                return (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Icon className={cn("h-5 w-5", info.color)} />
                      <div>
                        <p className="font-medium">{doc.filename}</p>
                        <p className="text-sm text-muted-foreground">
                          {info.label} • {(doc.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {doc.format === DocumentFormat.MARKDOWN && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePreview(doc)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Preview
                        </Button>
                      )}
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(doc)}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Debug Info Panel - Only show in development or when there's debug info */}
      {(import.meta.env.DEV || debugInfo.length > 0) && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-blue-600" />
              Debug Information
            </CardTitle>
            <CardDescription>
              Real-time processing logs for troubleshooting
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm max-h-64 overflow-y-auto">
              {debugInfo.length === 0 ? (
                <div className="text-gray-500 italic">No debug information yet. Start processing to see logs.</div>
              ) : (
                debugInfo.map((info, index) => (
                  <div key={index} className="py-1">
                    {info}
                  </div>
                ))
              )}
            </div>
            {debugInfo.length > 0 && (
              <div className="mt-2 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDebugInfo([])}
                >
                  Clear Logs
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const logs = debugInfo.join('\n');
                    navigator.clipboard.writeText(logs);
                    toast({ title: "Copied to clipboard" });
                  }}
                >
                  Copy Logs
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}