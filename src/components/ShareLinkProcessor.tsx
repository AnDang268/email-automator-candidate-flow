/**
 * 🔗 ShareLink Processor Component
 *
 * Main component for processing shared links and generating documents
 *
 * Security Features:
 * - XSS Prevention: All user inputs are sanitized before DOM manipulation
 * - URL Validation: URLs are validated before use in downloads
 * - Filename Sanitization: File names are cleaned to prevent path traversal
 * - Error Message Sanitization: Error messages are sanitized before display
 * - Stack Trace Protection: Stack traces only shown in development mode
 */

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { sanitizeFilename } from "@/utils/fileNameUtils";
import {
  Download,
  Loader2,
  FileText,
  File,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Eye,
  Plus,
  Trash2,
  Bot,
  Zap,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";

import {
  shareLinkParserService,
  DocumentFormat,
  DocumentResult,
  GeneratedDocument,
  SupportedPlatform,
} from "@/services/shareLinkParserService";
import { shareLinkDatabaseService } from "@/services/shareLinkDatabaseService";
import { useAuth } from "@/hooks/useAuth";

export interface ShareLinkProcessorProps {
  onDocumentGenerated?: (result: DocumentResult) => void;
  supportedFormats?: DocumentFormat[];
  maxFileSize?: number;
  className?: string;
}

const PLATFORM_INFO = {
  [SupportedPlatform.CHATGPT]: {
    name: "ChatGPT",
    color: "bg-gray-100 text-gray-700",
    example: "https://chatgpt.com/share/...",
  },
  [SupportedPlatform.GOOGLE_DOCS]: {
    name: "Google Docs",
    color: "bg-gray-100 text-gray-700",
    example: "https://docs.google.com/document/d/...",
  },
  [SupportedPlatform.NOTION]: {
    name: "Notion",
    color: "bg-gray-100 text-gray-700",
    example: "https://notion.so/...",
  },
  [SupportedPlatform.GITHUB_GIST]: {
    name: "GitHub Gist",
    color: "bg-gray-100 text-gray-700",
    example: "https://gist.github.com/...",
  },
  [SupportedPlatform.PASTEBIN]: {
    name: "Pastebin",
    color: "bg-gray-100 text-gray-700",
    example: "https://pastebin.com/...",
  },
  [SupportedPlatform.HACKMD]: {
    name: "HackMD",
    color: "bg-gray-100 text-gray-700",
    example: "https://hackmd.io/...",
  },
};

// Extended platform support for batch processing
const EXTENDED_PLATFORMS = [
  {
    name: "Claude AI",
    pattern: "claude.ai",
    color: "bg-gray-100 text-gray-700",
  },
  {
    name: "Perplexity",
    pattern: "perplexity.ai",
    color: "bg-gray-100 text-gray-700",
  },
  {
    name: "Bard",
    pattern: "bard.google.com",
    color: "bg-gray-100 text-gray-700",
  },
  {
    name: "Google Drive",
    pattern: "drive.google.com",
    color: "bg-gray-100 text-gray-700",
  },
  {
    name: "Dropbox",
    pattern: "dropbox.com",
    color: "bg-gray-100 text-gray-700",
  },
  {
    name: "OneDrive",
    pattern: "onedrive.live.com",
    color: "bg-gray-100 text-gray-700",
  },
  { name: "Medium", pattern: "medium.com", color: "bg-gray-100 text-gray-700" },
  { name: "Any Website", pattern: "", color: "bg-gray-50 text-gray-600" },
];

const FORMAT_INFO = {
  [DocumentFormat.MARKDOWN]: {
    icon: FileText,
    color: "text-gray-700",
    label: "Markdown",
    description: "Plain text with formatting",
  },
  [DocumentFormat.DOCX]: {
    icon: FileSpreadsheet,
    color: "text-gray-700",
    label: "Word Document",
    description: "Microsoft Word compatible",
  },
  [DocumentFormat.PDF]: {
    icon: File,
    color: "text-gray-700",
    label: "PDF Document",
    description: "Portable Document Format",
  },
};

export default function ShareLinkProcessor({
  onDocumentGenerated,
  supportedFormats = [DocumentFormat.MARKDOWN, DocumentFormat.PDF],
  className,
}: ShareLinkProcessorProps) {
  // Single URL processing (existing)
  const [url, setUrl] = useState("");
  const [selectedFormats, setSelectedFormats] = useState<DocumentFormat[]>([
    DocumentFormat.MARKDOWN,
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<DocumentResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string[]>([]);

  // Batch processing (new)
  const [urls, setUrls] = useState<string[]>([]);
  const [newUrl, setNewUrl] = useState("");
  const [activeTab, setActiveTab] = useState<"single" | "batch">("single");
  const [batchResults, setBatchResults] = useState<DocumentResult[]>([]);
  const [knowledgeTitle, setKnowledgeTitle] = useState(
    "ShareLink Knowledge Base",
  );
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState("Ready to process");

  const { toast } = useToast();
  const { user } = useAuth();

  // Security utility function to sanitize text content
  const sanitizeText = (text: string): string => {
    return text.replace(/[<>'"&]/g, (match) => {
      const entityMap: Record<string, string> = {
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#x27;",
        "&": "&amp;",
      };
      return entityMap[match];
    });
  };

  const addDebugInfo = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    // Sanitize debug message to prevent XSS in debug panel
    const sanitizedMessage = sanitizeText(message);
    setDebugInfo((prev) => [
      ...prev.slice(-10),
      `[${timestamp}] ${sanitizedMessage}`,
    ]);
  };

  const validateUrl = (url: string): string | null => {
    if (!url.trim()) {
      return "Please enter a URL";
    }

    try {
      const urlObj = new URL(url);

      // Must be http or https
      if (!["http:", "https:"].includes(urlObj.protocol)) {
        return "URL must use http:// or https://";
      }

      // Must have a valid hostname
      if (!urlObj.hostname || urlObj.hostname.length < 3) {
        return "URL must have a valid domain name";
      }
    } catch {
      return "Please enter a valid URL (e.g., https://example.com)";
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("🚀 ShareLink Processing Started:", {
      url,
      selectedFormats,
      timestamp: new Date().toISOString(),
    });
    addDebugInfo(`🚀 Processing started for: ${url}`);
    setDebugInfo([]); // Clear previous debug info

    const urlError = validateUrl(url);
    if (urlError) {
      console.error("❌ URL Validation Failed:", urlError);
      addDebugInfo(`❌ URL validation failed: ${urlError}`);
      setError(urlError);
      toast({
        title: "Invalid URL",
        description: urlError,
        variant: "destructive",
      });
      return;
    }

    if (selectedFormats.length === 0) {
      console.error("❌ No formats selected");
      addDebugInfo(`❌ No formats selected`);
      setError("Please select at least one output format");
      toast({
        title: "No Format Selected",
        description: "Please select at least one output format",
        variant: "destructive",
      });
      return;
    }

    console.log("✅ Validation passed, starting processing...");
    addDebugInfo(`✅ URL validation passed`);
    addDebugInfo(`📋 Selected formats: ${selectedFormats.join(", ")}`);
    setIsProcessing(true);
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      console.log("📞 Calling ShareLink service...");
      addDebugInfo(`📞 Calling ShareLink service...`);
      const processResult = await shareLinkParserService.processShareLink(url, {
        formats: selectedFormats,
        onProgress: (progressValue) => {
          console.log("📈 Progress update:", progressValue);
          setProgress(progressValue);
        },
      });

      console.log("📤 Service result:", {
        success: processResult.success,
        hasData: !!processResult.data,
        error: processResult.error,
      });

      if (!processResult.success) {
        console.error("❌ Service returned failure:", processResult.error);
        addDebugInfo(`❌ Service failed: ${processResult.error}`);
        throw new Error(processResult.error || "Processing failed");
      }

      const documentResult = processResult.data!;
      console.log("✅ Processing completed successfully:", {
        platform: documentResult.platform,
        documentsGenerated: documentResult.documents.length,
        title: documentResult.content.title,
        wordCount: documentResult.metadata.wordCount,
      });

      addDebugInfo(
        `✅ Success! Generated ${documentResult.documents.length} documents`,
      );
      addDebugInfo(`📄 Title: ${documentResult.content.title}`);
      addDebugInfo(`🔢 Word count: ${documentResult.metadata.wordCount}`);

      setResult(documentResult);
      onDocumentGenerated?.(documentResult);

      // Save to database if user is logged in
      if (user) {
        try {
          const saveResult = await shareLinkDatabaseService.saveDocument({
            user_id: user.id,
            source_url: url,
            source_platform: documentResult.platform,
            title: documentResult.content.title,
            content_summary: documentResult.content.summary,
            word_count: documentResult.metadata.wordCount,
            generated_formats: documentResult.documents.map(
              (doc) => doc.format,
            ),
            file_urls: documentResult.documents.reduce(
              (acc, doc) => {
                acc[doc.format] = doc.url;
                return acc;
              },
              {} as Record<string, string>,
            ),
            metadata: {
              processingTime: documentResult.metadata.processingTime,
              extractedAt: documentResult.metadata.extractedAt,
              keyPoints: documentResult.content.keyPoints,
              tags: documentResult.content.tags,
            },
          });

          if (saveResult.success) {
            addDebugInfo(`💾 Saved to database: ${saveResult.data?.id}`);
          } else {
            addDebugInfo(`⚠️ Database save failed: ${saveResult.error}`);
          }
        } catch (dbError) {
          addDebugInfo(
            `⚠️ Database error: ${dbError instanceof Error ? dbError.message : "Unknown error"}`,
          );
        }
      }

      toast({
        title: "Success!",
        description: `Generated ${documentResult.documents.length} document(s) from ${PLATFORM_INFO[documentResult.platform]?.name}`,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "An unexpected error occurred";
      console.error("❌ ShareLink processing failed:", {
        error: errorMessage,
        url,
        selectedFormats,
        stack: error instanceof Error ? error.stack : undefined,
      });

      addDebugInfo(`❌ Error: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        // Only log stack trace in development mode for security
        if (import.meta.env.DEV) {
          addDebugInfo(`📍 Stack: ${error.stack.split("\n")[0]}`);
        } else {
          addDebugInfo(`📍 Error occurred during processing`);
        }
      }

      setError(errorMessage);
      toast({
        title: "Processing Failed",
        description: `Error: ${sanitizeText(errorMessage)}`,
        variant: "destructive",
      });
    } finally {
      console.log("🏁 Processing finished, cleaning up...");
      addDebugInfo(`🏁 Processing finished`);
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const handleDownload = (doc: GeneratedDocument) => {
    // Sanitize filename to prevent XSS
    const sanitizedFilename = sanitizeFilename(doc.filename);

    try {
      // Create a fresh blob URL from the stored blob
      const blobUrl = URL.createObjectURL(doc.blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = sanitizedFilename; // Use sanitized filename
      link.style.display = "none"; // Hide the link element

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up the blob URL after download
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 100);

      toast({
        title: "Download Started",
        description: `Downloading ${sanitizedFilename}`,
      });
    } catch (error) {
      console.error("Download failed:", error);
      toast({
        title: "Download Failed",
        description: "Unable to download file",
        variant: "destructive",
      });
    }
  };

  const handlePreview = async (document: GeneratedDocument) => {
    if (document.format === DocumentFormat.MARKDOWN) {
      // Open in new window for preview - using safe DOM manipulation instead of document.write
      const newWindow = window.open("", "_blank");
      if (newWindow) {
        const sanitizedFilename = sanitizeText(document.filename);
        const bodyContent = document.blob
          ? await document.blob.text()
          : "Loading...";
        const sanitizedContent = sanitizeText(bodyContent);

        // Safe DOM manipulation instead of document.write to prevent XSS
        newWindow.document.title = `Preview: ${sanitizedFilename}`;

        // Create elements safely
        const style = newWindow.document.createElement("style");
        style.textContent =
          "body { font-family: monospace; padding: 20px; white-space: pre-wrap; }";
        newWindow.document.head.appendChild(style);

        // Set content as text (not HTML) to prevent XSS
        newWindow.document.body.textContent = sanitizedContent;
      }
    } else {
      window.open(document.url, "_blank");
    }
  };

  const resetForm = () => {
    setUrl("");
    setSelectedFormats([DocumentFormat.MARKDOWN]);
    setResult(null);
    setError(null);
    setProgress(0);
  };

  // Batch processing functions
  const addUrl = () => {
    if (newUrl.trim() && !urls.includes(newUrl.trim())) {
      const trimmedUrl = newUrl.trim();

      // Validate URL
      const urlError = validateUrl(trimmedUrl);
      if (urlError) {
        setError(urlError);
        toast({
          title: "Invalid URL",
          description: urlError,
          variant: "destructive",
        });
        return;
      }

      setUrls([...urls, trimmedUrl]);
      setNewUrl("");
      setError(null);

      toast({
        title: "URL Added",
        description: `Added ${sanitizeText(getPlatformName(trimmedUrl))} link to batch`,
      });
    }
  };

  const removeUrl = (index: number) => {
    setUrls(urls.filter((_, i) => i !== index));
  };

  const clearAllUrls = () => {
    setUrls([]);
    setBatchResults([]);
    setError(null);
  };

  const getPlatformName = (url: string): string => {
    if (url.includes("chatgpt.com") || url.includes("chat.openai.com"))
      return "ChatGPT";
    if (url.includes("docs.google.com")) return "Google Docs";
    if (url.includes("notion.so")) return "Notion";
    if (url.includes("github.com")) return "GitHub";
    if (url.includes("pastebin.com")) return "Pastebin";
    if (url.includes("hackmd.io")) return "HackMD";
    if (url.includes("claude.ai")) return "Claude AI";
    if (url.includes("bard.google.com")) return "Bard";
    if (url.includes("perplexity.ai")) return "Perplexity";
    if (url.includes("dropbox.com")) return "Dropbox";
    if (url.includes("onedrive.live.com")) return "OneDrive";
    if (url.includes("drive.google.com")) return "Google Drive";
    return "Web Document";
  };

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (urls.length === 0) {
      setError("Please add at least one URL to process");
      toast({
        title: "No URLs",
        description: "Please add at least one share link",
        variant: "destructive",
      });
      return;
    }

    if (selectedFormats.length === 0) {
      setError("Please select at least one output format");
      toast({
        title: "No Format Selected",
        description: "Please select at least one output format",
        variant: "destructive",
      });
      return;
    }

    setIsBatchProcessing(true);
    setProgress(0);
    setError(null);
    setBatchResults([]);
    setCurrentStep("Preparing batch processing...");
    addDebugInfo(`🚀 Batch processing started for ${urls.length} URLs`);

    // Create batch job in database if user is logged in
    let batchJobId: string | null = null;
    if (user) {
      try {
        const jobResult = await shareLinkDatabaseService.createBatchJob({
          user_id: user.id,
          job_title: knowledgeTitle,
          urls: urls,
          total_urls: urls.length,
          status: "processing",
        });

        if (jobResult.success && jobResult.data) {
          batchJobId = jobResult.data.id;
          addDebugInfo(`📝 Created batch job: ${batchJobId}`);
        }
      } catch (dbError) {
        addDebugInfo(
          `⚠️ Failed to create batch job: ${dbError instanceof Error ? dbError.message : "Unknown error"}`,
        );
      }
    }

    try {
      const results: DocumentResult[] = [];

      for (let i = 0; i < urls.length; i++) {
        const currentUrl = urls[i];
        const progressPercent = (i / urls.length) * 100;
        setProgress(progressPercent);
        setCurrentStep(
          `Processing ${i + 1}/${urls.length}: ${getPlatformName(currentUrl)}`,
        );

        addDebugInfo(
          `📡 Processing ${i + 1}/${urls.length}: ${getPlatformName(currentUrl)}`,
        );

        try {
          const processResult = await shareLinkParserService.processShareLink(
            currentUrl,
            {
              formats: selectedFormats,
              onProgress: (subProgress) => {
                const totalProgress =
                  progressPercent + subProgress / urls.length;
                setProgress(totalProgress);
                setCurrentStep(
                  `Processing ${i + 1}/${urls.length}: ${Math.round(subProgress)}% complete`,
                );
              },
            },
          );

          if (processResult.success && processResult.data) {
            results.push(processResult.data);
            addDebugInfo(`✅ Success: ${processResult.data.content.title}`);
          } else {
            addDebugInfo(`❌ Failed: ${processResult.error}`);
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Processing failed";
          addDebugInfo(`❌ Error: ${errorMessage}`);
        }

        // Rate limiting
        if (i < urls.length - 1) {
          setCurrentStep(
            `Waiting before next URL... (${i + 1}/${urls.length} completed)`,
          );
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      setProgress(100);
      setCurrentStep("Finalizing batch processing...");
      setBatchResults(results);

      if (results.length > 0) {
        addDebugInfo(
          `🎉 Batch completed: ${results.length}/${urls.length} successful`,
        );
        setCurrentStep(
          `Completed: ${results.length}/${urls.length} successful`,
        );

        // Update batch job status if created
        if (user && batchJobId) {
          try {
            await shareLinkDatabaseService.updateBatchJobProgress(batchJobId, {
              processed_urls: urls.length,
              successful_urls: results.length,
              status: "completed",
              completed_at: new Date().toISOString(),
            });
            addDebugInfo(`📝 Updated batch job status`);
          } catch (dbError) {
            addDebugInfo(
              `⚠️ Failed to update batch job: ${dbError instanceof Error ? dbError.message : "Unknown error"}`,
            );
          }
        }

        toast({
          title: "Batch Processing Complete!",
          description: `Successfully processed ${results.length} out of ${urls.length} links`,
        });
      } else {
        throw new Error("No documents were successfully processed");
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Batch processing failed";
      setError(errorMessage);
      setCurrentStep(`Failed: ${errorMessage}`);
      addDebugInfo(`❌ Batch failed: ${errorMessage}`);
      toast({
        title: "Batch Processing Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsBatchProcessing(false);
      if (!error) {
        setCurrentStep("Ready to process");
      }
    }
  };

  const downloadBatchAsKnowledgeFile = async () => {
    if (batchResults.length === 0) return;

    // Create knowledge file format for Custom GPT
    const knowledgeFile = {
      title: knowledgeTitle,
      description: `Knowledge base created from ${batchResults.length} shared links`,
      created_at: new Date().toISOString(),
      pages: batchResults.map((result) => ({
        title: result.content.title,
        url: result.url,
        content: formatResultAsKnowledgeContent(result),
        word_count: result.metadata.wordCount,
        extracted_at: result.metadata.extractedAt,
        platform: result.platform,
      })),
      metadata: {
        total_pages: batchResults.length,
        total_words: batchResults.reduce(
          (sum, r) => sum + r.metadata.wordCount,
          0,
        ),
        source_type: "mixed_sharelinks",
        export_format: "custom_gpt_knowledge",
      },
    };

    const blob = new Blob([JSON.stringify(knowledgeFile, null, 2)], {
      type: "application/json",
    });
    const fileUrl = URL.createObjectURL(blob);
    const filename = `${knowledgeTitle.replace(/[^a-zA-Z0-9]/g, "-")}-knowledge.json`;

    // Save knowledge file to database if user is logged in
    if (user) {
      try {
        const saveResult = await shareLinkDatabaseService.saveKnowledgeFile({
          user_id: user.id,
          title: knowledgeTitle,
          description: knowledgeFile.description,
          file_url: fileUrl,
          file_size: blob.size,
          total_pages: knowledgeFile.metadata.total_pages,
          total_words: knowledgeFile.metadata.total_words,
          source_type: "sharelinks",
          export_format: "custom_gpt",
          metadata: {
            batchResults: batchResults.length,
            platforms: [...new Set(batchResults.map((r) => r.platform))],
            generatedAt: new Date().toISOString(),
          },
        });

        if (saveResult.success) {
          addDebugInfo(
            `💾 Knowledge file saved to database: ${saveResult.data?.id}`,
          );
        } else {
          addDebugInfo(`⚠️ Database save failed: ${saveResult.error}`);
        }
      } catch (dbError) {
        addDebugInfo(
          `⚠️ Database error: ${dbError instanceof Error ? dbError.message : "Unknown error"}`,
        );
      }
    }

    // Download file with security validation
    try {
      // Sanitize filename to prevent XSS
      const sanitizedFilename = sanitizeFilename(filename);

      // Validate the blob URL format
      if (!fileUrl.startsWith("blob:") && !fileUrl.startsWith("data:")) {
        throw new Error("Invalid file URL format");
      }

      const a = document.createElement("a");
      a.href = fileUrl; // fileUrl is a blob URL created by us, so it's safe
      a.download = sanitizedFilename; // Use sanitized filename
      a.style.display = "none"; // Hide the link element

      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(fileUrl);

      toast({
        title: "Knowledge File Downloaded!",
        description: "Ready to upload to ChatGPT Custom GPT",
      });
    } catch (error) {
      console.error("Download failed:", error);
      toast({
        title: "Download Failed",
        description: "Unable to download knowledge file",
        variant: "destructive",
      });
      // Clean up the URL even if download failed
      URL.revokeObjectURL(fileUrl);
    }
  };

  const formatResultAsKnowledgeContent = (result: DocumentResult): string => {
    let content = `# ${result.content.title}\n\n`;
    content += `**Source**: ${getPlatformName(result.url)} Share Link\n`;
    content += `**URL**: ${result.url}\n`;
    content += `**Extracted**: ${new Date(result.metadata.extractedAt).toLocaleDateString("vi-VN")}\n\n`;

    if (result.content.summary) {
      content += `## Summary\n\n${result.content.summary}\n\n`;
    }

    if (result.content.sections && result.content.sections.length > 0) {
      content += `## Content\n\n`;
      result.content.sections.forEach((section) => {
        content += `### ${section.heading}\n\n${section.content}\n\n`;
      });
    }

    if (result.content.keyPoints && result.content.keyPoints.length > 0) {
      content += `## Key Points\n\n`;
      result.content.keyPoints.forEach((point) => {
        content += `- ${point}\n`;
      });
      content += `\n`;
    }

    content += `## Metadata\n\n`;
    content += `- **Platform**: ${getPlatformName(result.url)}\n`;
    content += `- **Word Count**: ${result.metadata.wordCount}\n`;
    content += `- **Processing Time**: ${(result.metadata.processingTime / 1000).toFixed(1)}s\n`;

    return content;
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Enhanced Header */}
      <Card className="border-gray-200">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-3 text-2xl font-semibold">
            <ExternalLink className="h-6 w-6 text-gray-700" />
            ShareLink Document Generator
          </CardTitle>
          <CardDescription className="text-base text-gray-600">
            Process single links or batch multiple AI/document share links into
            structured documents
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as "single" | "batch")}
          >
            <TabsList className="grid w-full grid-cols-2 bg-gray-100">
              <TabsTrigger
                value="single"
                className="flex items-center gap-2 data-[state=active]:bg-white"
              >
                <ExternalLink className="h-4 w-4" />
                Single Link
              </TabsTrigger>
              <TabsTrigger
                value="batch"
                className="flex items-center gap-2 data-[state=active]:bg-white"
              >
                <Bot className="h-4 w-4" />
                Batch Processing
              </TabsTrigger>
            </TabsList>

            {/* Single URL Processing Tab */}
            <TabsContent value="single" className="space-y-6 mt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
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
                        const pastedValue = (e.target as HTMLInputElement)
                          .value;
                        if (pastedValue && pastedValue !== url) {
                          console.log("Auto-detected pasted URL:", pastedValue);
                          setUrl(pastedValue);
                          setError(null);
                        }
                      }, 100);
                    }}
                    onFocus={() => {
                      // If input is empty, try to read clipboard
                      if (!url && navigator.clipboard?.readText) {
                        navigator.clipboard
                          .readText()
                          .then((text) => {
                            if (
                              text &&
                              text.startsWith("http") &&
                              text !== url
                            ) {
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
                    className={error ? "border-red-500" : ""}
                  />
                  {error && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                </div>

                {/* Supported Platforms */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-gray-700">
                    {activeTab === "single"
                      ? "Optimized Platforms"
                      : "Supported Platforms"}
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(PLATFORM_INFO).map(([platform, info]) => (
                      <Badge
                        key={platform}
                        variant="outline"
                        className={cn("text-xs border-gray-300", info.color)}
                      >
                        {info.name}
                      </Badge>
                    ))}
                    {activeTab === "batch" &&
                      EXTENDED_PLATFORMS.map((platform, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className={cn(
                            "text-xs border-gray-300",
                            platform.color,
                          )}
                        >
                          {platform.name}
                        </Badge>
                      ))}
                  </div>
                </div>

                {/* Format Selection */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium text-gray-700">
                    Output Formats
                  </Label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {supportedFormats.map((format) => {
                      const info = FORMAT_INFO[format];
                      const Icon = info.icon;

                      return (
                        <div
                          key={format}
                          className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-gray-300 hover:bg-gray-50 transition-colors"
                        >
                          <Checkbox
                            id={format}
                            checked={selectedFormats.includes(format)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedFormats([
                                  ...selectedFormats,
                                  format,
                                ]);
                              } else {
                                setSelectedFormats(
                                  selectedFormats.filter((f) => f !== format),
                                );
                              }
                            }}
                            disabled={isProcessing}
                          />
                          <div className="flex items-center space-x-3 flex-1">
                            <Icon className={cn("h-5 w-5", info.color)} />
                            <div>
                              <Label
                                htmlFor={format}
                                className="text-sm font-medium cursor-pointer text-gray-900"
                              >
                                {info.label}
                              </Label>
                              <p className="text-xs text-gray-500">
                                {info.description}
                              </p>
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
                      {progress < 25
                        ? "Analyzing URL..."
                        : progress < 50
                          ? "Extracting content..."
                          : progress < 75
                            ? "Processing with AI..."
                            : progress < 100
                              ? "Generating documents..."
                              : "Complete!"}
                    </div>
                  </div>
                )}

                {/* Single Form Action Buttons */}
                <div className="flex gap-2 mt-4">
                  <Button
                    type="submit"
                    disabled={
                      isProcessing ||
                      !url.trim() ||
                      selectedFormats.length === 0
                    }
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
                    <Button type="button" variant="outline" onClick={resetForm}>
                      New Link
                    </Button>
                  )}
                </div>
              </form>
            </TabsContent>

            {/* Batch Processing Tab */}
            <TabsContent value="batch" className="space-y-6 mt-6">
              <Alert className="border-gray-200 bg-gray-50">
                <Bot className="h-4 w-4 text-gray-700" />
                <AlertDescription className="text-gray-700">
                  <strong>Batch Mode:</strong> Process multiple AI share links
                  and create knowledge files for Custom GPT
                </AlertDescription>
              </Alert>

              <form onSubmit={handleBatchSubmit} className="space-y-6">
                {/* Batch URL Management */}
                <div className="space-y-3">
                  <Label>Share Links Collection</Label>

                  {/* Add URL */}
                  <div className="flex gap-2">
                    <Input
                      id="batch-url-input"
                      name="batch-url"
                      placeholder="Paste share link here... (ChatGPT, Claude, Google Docs, etc.)"
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && (e.preventDefault(), addUrl())
                      }
                      disabled={isBatchProcessing}
                      aria-label="Add URL for batch processing"
                    />
                    <Button
                      type="button"
                      onClick={addUrl}
                      disabled={isBatchProcessing || !newUrl.trim()}
                      size="sm"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* URL List */}
                  {urls.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary">
                          {urls.length} link(s) added
                        </Badge>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={clearAllUrls}
                          disabled={isBatchProcessing}
                        >
                          Clear All
                        </Button>
                      </div>

                      <div className="max-h-48 overflow-y-auto space-y-2">
                        {urls.map((linkUrl, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 p-2 border rounded"
                          >
                            <Badge variant="outline" className="text-xs">
                              {getPlatformName(linkUrl)}
                            </Badge>
                            <span className="flex-1 text-sm font-mono truncate">
                              {linkUrl}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => removeUrl(index)}
                              disabled={isBatchProcessing}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Knowledge File Settings */}
                <div className="space-y-2">
                  <Label htmlFor="knowledge-title">Knowledge File Title</Label>
                  <Input
                    id="knowledge-title"
                    value={knowledgeTitle}
                    onChange={(e) => setKnowledgeTitle(e.target.value)}
                    disabled={isBatchProcessing}
                    placeholder="e.g., AI Conversations Knowledge Base"
                  />
                  <p className="text-xs text-muted-foreground">
                    This will be the title of your Custom GPT knowledge file
                  </p>
                </div>

                {/* Format Selection (reuse existing) */}
                <div className="space-y-3">
                  <Label>Output Formats</Label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {supportedFormats.map((format) => {
                      const info = FORMAT_INFO[format];
                      const Icon = info.icon;

                      return (
                        <div
                          key={format}
                          className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50"
                        >
                          <Checkbox
                            id={`batch-${format}`}
                            checked={selectedFormats.includes(format)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedFormats([
                                  ...selectedFormats,
                                  format,
                                ]);
                              } else {
                                setSelectedFormats(
                                  selectedFormats.filter((f) => f !== format),
                                );
                              }
                            }}
                            disabled={isBatchProcessing}
                          />
                          <div className="flex items-center space-x-2 flex-1">
                            <Icon className={cn("h-4 w-4", info.color)} />
                            <div>
                              <Label
                                htmlFor={`batch-${format}`}
                                className="text-sm font-medium cursor-pointer"
                              >
                                {info.label}
                              </Label>
                              <p className="text-xs text-muted-foreground">
                                {info.description}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Batch Progress */}
                {isBatchProcessing && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span>{currentStep}</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )}

                {/* Batch Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={
                      isBatchProcessing ||
                      urls.length === 0 ||
                      selectedFormats.length === 0
                    }
                    className="flex-1"
                  >
                    {isBatchProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing {urls.length} Links...
                      </>
                    ) : (
                      <>
                        <Zap className="mr-2 h-4 w-4" />
                        Process Batch ({urls.length})
                      </>
                    )}
                  </Button>

                  {batchResults.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={downloadBatchAsKnowledgeFile}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Download Knowledge File
                    </Button>
                  )}
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <Card className="border-gray-200">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl font-semibold">
              <CheckCircle className="h-5 w-5 text-gray-700" />
              Documents Generated Successfully
            </CardTitle>
            <CardDescription className="text-sm text-gray-600">
              Processed from {PLATFORM_INFO[result.platform]?.name} •{" "}
              {result.metadata.wordCount} words •{" "}
              {(result.metadata.processingTime / 1000).toFixed(1)}s
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Content Preview */}
            <div>
              <h3 className="font-semibold mb-2 text-lg">
                {result.content.title}
              </h3>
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
              <h4 className="font-medium">
                Generated Documents ({result.documents.length})
              </h4>
              {result.documents.map((doc, index) => {
                const info = FORMAT_INFO[doc.format];
                const Icon = info.icon;

                return (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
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

      {/* Batch Results */}
      {batchResults.length > 0 && (
        <Card className="border-gray-200">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl font-semibold">
              <CheckCircle className="h-5 w-5 text-gray-700" />
              Batch Processing Results
            </CardTitle>
            <CardDescription className="text-sm text-gray-600">
              Successfully processed {batchResults.length} documents •{" "}
              {batchResults.reduce((sum, r) => sum + r.metadata.wordCount, 0)}{" "}
              total words
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Knowledge File Info */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900">
                  Knowledge File Ready
                </h4>
                <Button
                  onClick={downloadBatchAsKnowledgeFile}
                  size="sm"
                  className="bg-gray-900 hover:bg-gray-800 text-white"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Download for Custom GPT
                </Button>
              </div>
              <p className="text-sm text-gray-600">
                "{knowledgeTitle}" - Ready to upload to ChatGPT Custom GPT
              </p>
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {batchResults.map((batchResult, index) => (
                <Card
                  key={index}
                  className="border border-gray-200 hover:border-gray-300 transition-colors"
                >
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs">
                          {getPlatformName(batchResult.url)}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {batchResult.metadata.wordCount} words
                        </span>
                      </div>

                      <h4 className="font-medium text-sm line-clamp-2">
                        {batchResult.content.title}
                      </h4>

                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {batchResult.content.summary || "No summary available"}
                      </p>

                      <div className="flex gap-1 flex-wrap">
                        {batchResult.documents.map((doc, docIndex) => (
                          <Button
                            key={docIndex}
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownload(doc)}
                            className="text-xs h-7"
                          >
                            {doc.format.toUpperCase()}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Batch Summary */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <h4 className="font-semibold text-gray-900 mb-4">
                Batch Summary
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <span className="text-sm text-gray-600">Total Links</span>
                  <div className="text-2xl font-semibold text-gray-900 mt-1">
                    {batchResults.length}
                  </div>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Total Words</span>
                  <div className="text-2xl font-semibold text-gray-900 mt-1">
                    {batchResults
                      .reduce((sum, r) => sum + r.metadata.wordCount, 0)
                      .toLocaleString()}
                  </div>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Platforms</span>
                  <div className="text-2xl font-semibold text-gray-900 mt-1">
                    {
                      new Set(batchResults.map((r) => getPlatformName(r.url)))
                        .size
                    }
                  </div>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Documents</span>
                  <div className="text-2xl font-semibold text-gray-900 mt-1">
                    {batchResults.reduce(
                      (sum, r) => sum + r.documents.length,
                      0,
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Debug Info Panel - Only show in development or when there's debug info */}
      {(import.meta.env.DEV || debugInfo.length > 0) && (
        <Card className="border-gray-200">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl font-semibold">
              <CheckCircle className="h-5 w-5 text-gray-700" />
              Debug Information
            </CardTitle>
            <CardDescription className="text-sm text-gray-600">
              Real-time processing logs for troubleshooting
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs max-h-64 overflow-y-auto">
              {debugInfo.length === 0 ? (
                <div className="text-gray-400">
                  No debug information yet. Start processing to see logs.
                </div>
              ) : (
                debugInfo.map((info, index) => (
                  <div key={index} className="py-1 text-gray-300">
                    {info}
                  </div>
                ))
              )}
            </div>
            {debugInfo.length > 0 && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDebugInfo([])}
                  className="border-gray-300"
                >
                  Clear Logs
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const logs = debugInfo.join("\n");
                    navigator.clipboard.writeText(logs);
                    toast({ title: "Copied to clipboard" });
                  }}
                  className="border-gray-300"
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
