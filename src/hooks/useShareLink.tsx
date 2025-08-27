/**
 * 🔗 ShareLink Hook
 * 
 * Custom hook for managing ShareLink processing operations
 */

import { useState } from 'react';
import { useToast } from './use-toast';
import { 
  shareLinkParserService,
  DocumentResult,
  ParseOptions,
  DocumentFormat,
  SupportedPlatform
} from '@/services/shareLinkParserService';

export interface ShareLinkHistory {
  id: string;
  url: string;
  platform: SupportedPlatform;
  title: string;
  processedAt: Date;
  documentCount: number;
  wordCount: number;
}

export function useShareLink() {
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<ShareLinkHistory[]>([]);
  const { toast } = useToast();

  const processLink = async (
    url: string,
    options: ParseOptions
  ): Promise<DocumentResult | null> => {
    setIsLoading(true);
    
    try {
      const result = await shareLinkParserService.processShareLink(url, options);
      
      if (!result.success) {
        toast({
          title: "Processing Failed",
          description: result.error || "Failed to process share link",
          variant: "destructive"
        });
        return null;
      }

      const documentResult = result.data!;

      // Add to history
      const historyEntry: ShareLinkHistory = {
        id: crypto.randomUUID(),
        url: documentResult.url,
        platform: documentResult.platform,
        title: documentResult.content.title,
        processedAt: new Date(),
        documentCount: documentResult.documents.length,
        wordCount: documentResult.metadata.wordCount
      };

      setHistory(prev => [historyEntry, ...prev.slice(0, 9)]); // Keep last 10

      toast({
        title: "Success!",
        description: `Generated ${documentResult.documents.length} document(s) successfully`,
      });

      return documentResult;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      return null;
      
    } finally {
      setIsLoading(false);
    }
  };

  const executeWithToast = async <T,>(
    operation: () => Promise<T>,
    successMessage?: string
  ): Promise<T | null> => {
    setIsLoading(true);
    
    try {
      const result = await operation();
      
      if (successMessage) {
        toast({ title: successMessage });
      }

      return result;
      
    } catch (error) {
      toast({
        title: "Operation Failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive"
      });
      return null;
      
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    toast({
      title: "History Cleared",
      description: "ShareLink processing history has been cleared"
    });
  };

  const downloadDocument = (document: { url: string; filename: string }) => {
    try {
      const link = document.createElement('a');
      link.href = document.url;
      link.download = document.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Download Started",
        description: `Downloading ${document.filename}`,
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download document",
        variant: "destructive"
      });
    }
  };

  return {
    // State
    isLoading,
    history,
    
    // Methods
    processLink,
    executeWithToast,
    clearHistory,
    downloadDocument,
    
    // Service access
    service: shareLinkParserService
  };
}