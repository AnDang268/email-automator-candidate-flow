/**
 * 📚 ShareLink History Component
 *
 * Component hiển thị lịch sử xử lý ShareLink từ database
 */

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  History,
  ExternalLink,
  FileText,
  BarChart3,
  Globe,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
  shareLinkDatabaseService,
  ShareLinkDocument,
  KnowledgeFileRecord,
} from "@/services/shareLinkDatabaseService";

interface ShareLinkHistoryProps {
  className?: string;
  maxItems?: number;
}

export default function ShareLinkHistory({
  className,
  maxItems = 10,
}: ShareLinkHistoryProps) {
  const [documents, setDocuments] = useState<ShareLinkDocument[]>([]);
  const [knowledgeFiles, setKnowledgeFiles] = useState<KnowledgeFileRecord[]>(
    [],
  );
  const [stats, setStats] = useState<{
    totalDocuments: number;
    totalWords: number;
    platformBreakdown: Record<string, number>;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { user } = useAuth();
  const { toast } = useToast();

  const loadUserData = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setError(null);

    try {
      // Load documents
      const docsResult = await shareLinkDatabaseService.getUserDocuments(
        user.id,
        maxItems,
      );
      if (docsResult.success && docsResult.data) {
        setDocuments(docsResult.data);
      }

      // Load knowledge files
      const knowledgeResult =
        await shareLinkDatabaseService.getUserKnowledgeFiles(user.id);
      if (knowledgeResult.success && knowledgeResult.data) {
        setKnowledgeFiles(knowledgeResult.data);
      }

      // Load stats
      const statsResult = await shareLinkDatabaseService.getProcessingStats(
        user.id,
      );
      if (statsResult.success && statsResult.data) {
        setStats({
          totalDocuments: statsResult.data.totalDocuments,
          totalWords: statsResult.data.totalWords,
          platformBreakdown: statsResult.data.platformBreakdown,
        });
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to load data";

      // Check if it's a database connection error
      const isDatabaseError =
        errorMessage.includes("relation") ||
        errorMessage.includes("connection") ||
        errorMessage.includes("database") ||
        errorMessage.includes("SASL") ||
        errorMessage.includes("not exist");

      setError(
        isDatabaseError ? "Database connection unavailable" : errorMessage,
      );

      // Only show toast for non-database errors to avoid spam
      if (!isDatabaseError) {
        toast({
          title: "Error Loading History",
          description: errorMessage,
          variant: "destructive",
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [user, maxItems, toast]);

  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user, loadUserData]);

  const getPlatformColor = (platform: string): string => {
    const colors: Record<string, string> = {
      chatgpt: "bg-green-100 text-green-800",
      google_docs: "bg-blue-100 text-blue-800",
      notion: "bg-gray-100 text-gray-800",
      claude: "bg-amber-100 text-amber-800",
      perplexity: "bg-cyan-100 text-cyan-800",
    };
    return colors[platform] || "bg-gray-100 text-gray-800";
  };

  if (!user) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>Please login to view ShareLink history</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
            <p>Loading ShareLink history...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    // If it's a database error, show the fallback component
    if (error === "Database connection unavailable") {
      const ShareLinkFallback = React.lazy(() => import("./ShareLinkFallback"));
      return (
        <div className={className}>
          <React.Suspense fallback={<div>Loading...</div>}>
            <ShareLinkFallback
              error={error}
              onRetry={loadUserData}
              showDatabaseInfo={true}
            />
          </React.Suspense>
        </div>
      );
    }

    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="text-center text-destructive">
            <p>Error: {error}</p>
            <Button variant="outline" onClick={loadUserData} className="mt-2">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={className}>
      {/* Statistics Overview */}
      {stats && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Processing Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {stats.totalDocuments}
                </div>
                <div className="text-sm text-muted-foreground">Documents</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {stats.totalWords.toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground">Words</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {Object.keys(stats.platformBreakdown).length}
                </div>
                <div className="text-sm text-muted-foreground">Platforms</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {knowledgeFiles.length}
                </div>
                <div className="text-sm text-muted-foreground">
                  Knowledge Files
                </div>
              </div>
            </div>

            {/* Platform Breakdown */}
            {Object.keys(stats.platformBreakdown).length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-medium mb-2">Platform Usage:</h4>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(stats.platformBreakdown).map(
                    ([platform, count]) => (
                      <Badge
                        key={platform}
                        variant="outline"
                        className={getPlatformColor(platform)}
                      >
                        {platform}: {count}
                      </Badge>
                    ),
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Knowledge Files */}
      {knowledgeFiles.length > 0 && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Knowledge Files ({knowledgeFiles.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {knowledgeFiles.slice(0, 5).map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{file.title}</h4>
                    <p className="text-sm text-muted-foreground">
                      {file.total_pages} pages •{" "}
                      {file.total_words.toLocaleString()} words •{" "}
                      {new Date(file.created_at).toLocaleDateString("vi-VN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{file.export_format}</Badge>
                  </div>
                </div>
              ))}
              {knowledgeFiles.length > 5 && (
                <div className="text-center text-sm text-muted-foreground">
                  +{knowledgeFiles.length - 5} more knowledge files...
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-4 text-center">
              💡 Tip: Download files immediately after processing. History shows
              records only.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Recent Documents */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Recent ShareLink Processing
          </CardTitle>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <Globe className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No ShareLink processing history yet</p>
              <p className="text-sm">
                Process some share links to see them here
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents
                .filter(
                  (doc, index, self) =>
                    // Remove duplicates based on source_url and title
                    index ===
                    self.findIndex(
                      (d) =>
                        d.source_url === doc.source_url &&
                        d.title === doc.title,
                    ),
                )
                .slice(0, 5) // Only show 5 most recent
                .map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-sm">{doc.title}</h4>
                        <Badge
                          variant="outline"
                          className={getPlatformColor(doc.source_platform)}
                        >
                          {doc.source_platform}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {doc.word_count} words •{" "}
                        {doc.generated_formats.join(", ")} •{" "}
                        {new Date(doc.created_at).toLocaleDateString("vi-VN")}
                      </p>
                      {doc.content_summary && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                          {doc.content_summary}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(doc.source_url, "_blank")}
                        title="View original source"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}
          {documents.length > 0 && (
            <p className="text-xs text-muted-foreground mt-4 text-center">
              💡 Tip: Download files immediately after processing. History shows
              processing records only.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
