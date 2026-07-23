/**
 * 🤖 AI Provider Management Component
 *
 * Main component for managing multiple AI providers
 */

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Brain,
  Zap,
  Settings,
  Activity,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { AIProviderCard } from "./AIProviderCard";
import {
  AIProviderService,
  AIProvider,
  AIProviderConfig,
  AISystemStatus,
} from "@/services/aiProviderService";
import { useToast } from "@/hooks/use-toast";

interface AIProviderManagementProps {
  onConfigSaved?: () => void;
}

export const AIProviderManagement: React.FC<AIProviderManagementProps> = ({
  onConfigSaved,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [systemStatus, setSystemStatus] = useState<AISystemStatus | null>(null);
  const [providerConfigs, setProviderConfigs] = useState<
    Record<AIProvider, AIProviderConfig>
  >({} as any);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const { toast } = useToast();

  // Load configurations
  const loadConfigurations = async () => {
    console.log("🔍 AIProviderManagement.loadConfigurations() - Starting...");
    setIsLoading(true);
    try {
      console.log("📡 Calling AIProviderService methods...");
      const [status, configs] = await Promise.all([
        AIProviderService.getSystemStatus(),
        AIProviderService.getAllProviderConfigs(),
      ]);

      console.log("📊 Received data:", { status, configs });

      setSystemStatus(status);
      setProviderConfigs(configs);
      setHasUnsavedChanges(false);
    } catch (error) {
      toast({
        title: "Failed to load AI configurations",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Save all configurations
  const saveConfigurations = async () => {
    setIsSaving(true);
    try {
      const providers = Object.keys(providerConfigs) as AIProvider[];

      for (const provider of providers) {
        await AIProviderService.saveProviderConfig(providerConfigs[provider]);
      }

      // Refresh status after saving
      await loadConfigurations();

      toast({
        title: "Configurations Saved",
        description:
          "All AI provider configurations have been saved successfully",
      });

      onConfigSaved?.();
    } catch (error) {
      toast({
        title: "Save Failed",
        description:
          error instanceof Error
            ? error.message
            : "Failed to save configurations",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Handle provider configuration changes
  const handleProviderConfigChange = (
    provider: AIProvider,
    config: AIProviderConfig,
  ) => {
    setProviderConfigs((prev) => ({
      ...prev,
      [provider]: config,
    }));
    setHasUnsavedChanges(true);
  };

  // Handle provider testing
  const handleTestProvider = async (provider: AIProvider) => {
    return await AIProviderService.testProvider(provider);
  };

  // Handle making provider active
  const handleMakeProviderActive = async (provider: AIProvider) => {
    try {
      await AIProviderService.switchActiveProvider(provider);
      await loadConfigurations();
      toast({
        title: "Active Provider Changed",
        description: `${provider} is now the active AI provider`,
      });
    } catch (error) {
      toast({
        title: "Failed to Switch Provider",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  // Load configurations on mount
  useEffect(() => {
    loadConfigurations();
  }, []); // Empty dependency array to run only once

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p>Loading AI configurations...</p>
        </div>
      </div>
    );
  }

  const getSystemStatusBadge = () => {
    if (!systemStatus) return null;

    if (systemStatus.enabledProviders.length === 0) {
      return <Badge variant="secondary">No Providers Enabled</Badge>;
    }

    if (systemStatus.activeProvider) {
      return (
        <Badge variant="default" className="bg-green-600">
          Active: {systemStatus.activeProvider}
        </Badge>
      );
    }

    return <Badge variant="outline">Configured</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Brain className="h-8 w-8 text-blue-600" />
            <h2 className="text-2xl font-bold">AI Provider Management</h2>
            {getSystemStatusBadge()}
          </div>
          <p className="text-muted-foreground">
            Configure and manage multiple AI providers for enhanced
            functionality
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={loadConfigurations}
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          {hasUnsavedChanges && (
            <Button onClick={saveConfigurations} disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Settings className="h-4 w-4 mr-2" />
              )}
              Save Changes
            </Button>
          )}
        </div>
      </div>

      {/* System Status Overview */}
      {systemStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              System Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    systemStatus.activeProvider ? "bg-green-500" : "bg-gray-400"
                  }`}
                />
                <span className="text-sm">
                  Active Provider: {systemStatus.activeProvider || "None"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm">
                  Enabled Providers: {systemStatus.enabledProviders.length}/
                  {systemStatus.availableProviders.length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm">
                  Fallback:{" "}
                  {systemStatus.fallbackEnabled ? "Enabled" : "Disabled"}
                </span>
              </div>
            </div>

            {/* Features Status */}
            <div className="mt-4 pt-4 border-t">
              <h4 className="font-medium mb-2">AI Features</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {Object.entries(systemStatus.features).map(
                  ([feature, enabled]) => (
                    <Badge
                      key={feature}
                      variant={enabled ? "default" : "secondary"}
                      className="justify-center"
                    >
                      {feature
                        .replace(/([A-Z])/g, " $1")
                        .replace(/^./, (str) => str.toUpperCase())}
                    </Badge>
                  ),
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Provider Configuration Tabs */}
      <Tabs defaultValue="providers" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="providers" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Providers
          </TabsTrigger>
          <TabsTrigger value="features" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Features
          </TabsTrigger>
        </TabsList>

        {/* Providers Tab */}
        <TabsContent value="providers" className="space-y-4">
          {systemStatus?.availableProviders.map((provider) => (
            <AIProviderCard
              key={provider}
              provider={provider}
              config={providerConfigs[provider]}
              isActive={systemStatus.activeProvider === provider}
              onConfigChange={(config) =>
                handleProviderConfigChange(provider, config)
              }
              onTest={handleTestProvider}
              onMakeActive={handleMakeProviderActive}
              disabled={isSaving}
            />
          ))}

          {/* No Providers Warning */}
          {systemStatus?.enabledProviders.length === 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No AI providers are currently enabled. Enable at least one
                provider to use AI features.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>AI-Powered Features</CardTitle>
              <CardDescription>
                Configure which features use AI enhancement
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Smart Email Composer */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          Smart Email Composer
                        </CardTitle>
                        <CardDescription>
                          AI-powered email generation
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          systemStatus?.features.smartComposer
                            ? "default"
                            : "secondary"
                        }
                      >
                        {systemStatus?.features.smartComposer
                          ? "Enabled"
                          : "Disabled"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Generate contextual email content with AI assistance
                    </p>
                  </CardContent>
                </Card>

                {/* ShareLink Processor */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          ShareLink Processor
                        </CardTitle>
                        <CardDescription>
                          AI content extraction and summary
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          systemStatus?.features.shareLinkProcessor
                            ? "default"
                            : "secondary"
                        }
                      >
                        {systemStatus?.features.shareLinkProcessor
                          ? "Enabled"
                          : "Disabled"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Extract and summarize content from shared links
                    </p>
                  </CardContent>
                </Card>

                {/* CV Parser */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">CV Parser</CardTitle>
                        <CardDescription>
                          Enhanced CV data extraction
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          systemStatus?.features.cvParser
                            ? "default"
                            : "secondary"
                        }
                      >
                        {systemStatus?.features.cvParser
                          ? "Enabled"
                          : "Disabled"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Intelligent parsing of CV/resume documents
                    </p>
                  </CardContent>
                </Card>

                {/* Email Templates */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          Email Templates
                        </CardTitle>
                        <CardDescription>
                          Dynamic template generation
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          systemStatus?.features.emailTemplates
                            ? "default"
                            : "secondary"
                        }
                      >
                        {systemStatus?.features.emailTemplates
                          ? "Enabled"
                          : "Disabled"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Generate contextual email templates automatically
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Unsaved Changes Warning */}
      {hasUnsavedChanges && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You have unsaved changes. Click "Save Changes" to apply your
            configuration updates.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};
