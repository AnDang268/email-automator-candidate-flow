/**
 * 🤖 AI Provider Configuration Card
 *
 * Individual provider configuration card with enable/disable, settings, and test functionality
 */

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Brain,
  Settings,
  TestTube2,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { AIProvider, AIProviderConfig } from "@/services/aiProviderService";
import { useToast } from "@/hooks/use-toast";

interface AIProviderCardProps {
  provider: AIProvider;
  config: AIProviderConfig;
  isActive: boolean;
  onConfigChange: (config: AIProviderConfig) => void;
  onTest: (
    provider: AIProvider,
  ) => Promise<{ success: boolean; message: string }>;
  onMakeActive: (provider: AIProvider) => void;
  disabled?: boolean;
}

const PROVIDER_INFO = {
  gemini: {
    name: "Google Gemini",
    description: "Google's advanced AI model with multimodal capabilities",
    color: "blue",
    icon: "🤖",
    getApiKeyUrl: "https://aistudio.google.com/app/apikey",
    defaultModel: "gemini-1.5-flash-latest",
    models: ["gemini-1.5-flash-latest", "gemini-1.5-pro", "gemini-pro"],
  },
  openai: {
    name: "OpenAI GPT",
    description:
      "OpenAI's powerful language models including GPT-4 and GPT-3.5",
    color: "green",
    icon: "🧠",
    getApiKeyUrl: "https://platform.openai.com/api-keys",
    defaultModel: "gpt-3.5-turbo",
    models: ["gpt-4", "gpt-3.5-turbo", "gpt-4-turbo-preview"],
  },
  claude: {
    name: "Anthropic Claude",
    description: "Anthropic's helpful, harmless, and honest AI assistant",
    color: "purple",
    icon: "🎭",
    getApiKeyUrl: "https://console.anthropic.com/",
    defaultModel: "claude-3-sonnet-20240229",
    models: [
      "claude-3-opus-20240229",
      "claude-3-sonnet-20240229",
      "claude-3-haiku-20240307",
    ],
  },
} as const;

export const AIProviderCard: React.FC<AIProviderCardProps> = ({
  provider,
  config,
  isActive,
  onConfigChange,
  onTest,
  onMakeActive,
  disabled = false,
}) => {
  const [showApiKey, setShowApiKey] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const { toast } = useToast();

  const providerInfo = PROVIDER_INFO[provider];

  const handleConfigUpdate = (
    field: keyof AIProviderConfig,
    value: string | number | boolean | Record<string, unknown>,
  ) => {
    onConfigChange({
      ...config,
      [field]: value,
    });
  };

  const handleTest = async () => {
    setIsTesting(true);
    try {
      const result = await onTest(provider);
      toast({
        title: result.success ? "Test Successful" : "Test Failed",
        description: result.message,
        variant: result.success ? "default" : "destructive",
      });
    } catch (error) {
      toast({
        title: "Test Error",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const getStatusBadge = () => {
    if (!config.enabled) {
      return <Badge variant="secondary">Disabled</Badge>;
    }
    if (isActive) {
      return (
        <Badge variant="default" className="bg-green-600">
          Active
        </Badge>
      );
    }
    return <Badge variant="outline">Enabled</Badge>;
  };

  return (
    <Card
      className={`transition-all ${isActive ? "ring-2 ring-green-500" : ""}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{providerInfo.icon}</span>
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                {providerInfo.name}
                {getStatusBadge()}
              </CardTitle>
              <CardDescription className="text-sm">
                {providerInfo.description}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={config.enabled}
              onCheckedChange={(enabled) =>
                handleConfigUpdate("enabled", enabled)
              }
              disabled={disabled}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {config.enabled && (
        <CardContent className="space-y-4">
          {/* Quick Status */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2">
              {config.apiKey ? (
                <>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm">API Key configured</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-orange-600" />
                  <span className="text-sm">API Key required</span>
                </>
              )}
            </div>
            <div className="flex gap-2">
              {config.apiKey && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTest}
                  disabled={isTesting}
                >
                  {isTesting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <TestTube2 className="h-4 w-4" />
                  )}
                  Test
                </Button>
              )}
              {config.enabled && !isActive && config.apiKey && (
                <Button
                  size="sm"
                  onClick={() => onMakeActive(provider)}
                  disabled={disabled}
                >
                  Make Active
                </Button>
              )}
            </div>
          </div>

          {/* API Key Configuration */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={`${provider}-api-key`}>API Key</Label>
              <Button variant="ghost" size="sm" asChild>
                <a
                  href={providerInfo.getApiKeyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1"
                >
                  Get API Key
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Button>
            </div>
            <div className="relative">
              <Input
                id={`${provider}-api-key`}
                type={showApiKey ? "text" : "password"}
                value={config.apiKey}
                onChange={(e) => handleConfigUpdate("apiKey", e.target.value)}
                placeholder={`Enter your ${providerInfo.name} API key`}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setShowApiKey(!showApiKey)}
              >
                {showApiKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Advanced Configuration (Collapsible) */}
          {isExpanded && (
            <div className="space-y-4 pt-4 border-t">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor={`${provider}-model`}>Model</Label>
                  <select
                    id={`${provider}-model`}
                    value={config.model}
                    onChange={(e) =>
                      handleConfigUpdate("model", e.target.value)
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  >
                    {providerInfo.models.map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor={`${provider}-temperature`}>
                    Temperature ({config.temperature})
                  </Label>
                  <Input
                    id={`${provider}-temperature`}
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={config.temperature}
                    onChange={(e) =>
                      handleConfigUpdate(
                        "temperature",
                        parseFloat(e.target.value),
                      )
                    }
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>Focused</span>
                    <span>Creative</span>
                  </div>
                </div>

                <div>
                  <Label htmlFor={`${provider}-max-tokens`}>Max Tokens</Label>
                  <Input
                    id={`${provider}-max-tokens`}
                    type="number"
                    min="100"
                    max="10000"
                    step="100"
                    value={config.maxTokens}
                    onChange={(e) =>
                      handleConfigUpdate("maxTokens", parseInt(e.target.value))
                    }
                  />
                </div>

                <div>
                  <Label htmlFor={`${provider}-timeout`}>
                    Timeout (seconds)
                  </Label>
                  <Input
                    id={`${provider}-timeout`}
                    type="number"
                    min="5"
                    max="60"
                    value={config.timeoutMs / 1000}
                    onChange={(e) =>
                      handleConfigUpdate(
                        "timeoutMs",
                        parseInt(e.target.value) * 1000,
                      )
                    }
                  />
                </div>
              </div>

              <div>
                <Label htmlFor={`${provider}-endpoint`}>API Endpoint</Label>
                <Input
                  id={`${provider}-endpoint`}
                  value={config.endpoint}
                  onChange={(e) =>
                    handleConfigUpdate("endpoint", e.target.value)
                  }
                  className="font-mono text-xs"
                />
              </div>
            </div>
          )}

          {/* Validation Errors */}
          {config.enabled && !config.apiKey && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                API Key is required to enable this provider.{" "}
                <a
                  href={providerInfo.getApiKeyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  Get your API key here
                </a>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      )}
    </Card>
  );
};
