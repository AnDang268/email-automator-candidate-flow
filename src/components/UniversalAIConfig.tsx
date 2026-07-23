/**
 * Universal AI Configuration Panel
 * Multi-provider management với linh hoạt thay đổi providers
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { universalAI } from "@/services/ai/UniversalAIManager";
import { cvProcessingService } from "@/services/CVProcessingService";
import { toast } from "@/hooks/use-toast";

interface ProviderInfo {
  id: string;
  name: string;
  enabled: boolean;
  status: "active" | "inactive" | "error";
  model: string;
  capabilities: string[];
  priority: number;
}

export function UniversalAIConfig() {
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [preferredProvider, setPreferredProvider] = useState<string>("auto");
  const [testText, setTestText] = useState(
    "John Doe, Software Engineer, john@email.com, 5 years experience in React and Node.js",
  );

  useEffect(() => {
    initializeManager();
  }, []);

  const initializeManager = async () => {
    try {
      setIsLoading(true);

      // Initialize Universal AI Manager
      await universalAI.initialize();

      // Load provider information from actual loaded providers
      const availableProviders = universalAI.getAvailableProviders();
      console.log("🔍 Available providers:", availableProviders);

      const providerList: ProviderInfo[] = availableProviders.map(
        (provider) => ({
          id: provider.id,
          name: `${provider.info.name} (${provider.info.model})`,
          enabled: true, // If it's in availableProviders, it's enabled
          status: "active" as const,
          model: provider.info.model,
          capabilities: provider.info.capabilities || ["text_generation"],
          priority:
            provider.id === "gemini" ? 90 : provider.id === "openai" ? 80 : 70,
        }),
      );

      // Add placeholder for disabled providers if none are available
      if (providerList.length === 0) {
        providerList.push(
          {
            id: "gemini",
            name: "Google Gemini 1.5 Flash (Not Configured)",
            enabled: false,
            status: "inactive",
            model: "gemini-1.5-flash-latest", // TODO: Load from config
            capabilities: [
              "text_generation",
              "json_mode",
              "function_calling",
              "fast_response",
            ],
            priority: 90,
          },
          {
            id: "openai",
            name: "OpenAI GPT-4 (Not Configured)",
            enabled: false,
            status: "inactive",
            model: "gpt-4",
            capabilities: [
              "text_generation",
              "json_mode",
              "vision",
              "function_calling",
              "high_quality",
            ],
            priority: 80,
          },
          {
            id: "claude",
            name: "Anthropic Claude 3 (Not Configured)",
            enabled: false,
            status: "inactive",
            model: "claude-3-sonnet",
            capabilities: [
              "text_generation",
              "large_context",
              "reasoning",
              "analysis",
            ],
            priority: 70,
          },
        );
      }

      setProviders(providerList);

      toast({
        title: "AI Manager Initialized",
        description: `${availableProviders.length} providers available`,
        variant: "default",
      });
    } catch (error) {
      console.error("Failed to initialize AI Manager:", error);
      toast({
        title: "Initialization Failed",
        description: "Failed to initialize AI providers",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const testProvider = async (providerId: string) => {
    try {
      setTestingProvider(providerId);

      // Test với business logic service (không care provider)
      const result = await cvProcessingService.extractCVData(
        testText,
        providerId,
      );

      if (result.success && result.data) {
        toast({
          title: "Test Successful",
          description: `${providerId} extracted: ${result.data.metadata.provider} model`,
          variant: "default",
        });

        // Update provider status
        setProviders((prev) =>
          prev.map((p) =>
            p.id === providerId ? { ...p, status: "active" as const } : p,
          ),
        );
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      toast({
        title: "Test Failed",
        description: `${providerId} test failed: ${errorMessage}`,
        variant: "destructive",
      });

      setProviders((prev) =>
        prev.map((p) =>
          p.id === providerId ? { ...p, status: "error" as const } : p,
        ),
      );
    } finally {
      setTestingProvider(null);
    }
  };

  const testAutoFallback = async () => {
    try {
      setIsLoading(true);

      // Test auto-fallback (không specify provider)
      const result = await cvProcessingService.extractCVData(testText);

      if (result.success && result.data) {
        toast({
          title: "Auto-Fallback Success",
          description: `Used provider: ${result.data.metadata.provider} (${result.data.metadata.model})`,
          variant: "default",
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      toast({
        title: "Auto-Fallback Failed",
        description: `All providers failed: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProviders = async () => {
    try {
      setIsLoading(true);
      await universalAI.refresh();
      await initializeManager();

      toast({
        title: "Refreshed Successfully",
        description: "All AI providers have been refreshed",
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh providers",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge variant="default" className="bg-green-500">
            ✓ Active
          </Badge>
        );
      case "inactive":
        return <Badge variant="secondary">○ Inactive</Badge>;
      case "error":
        return <Badge variant="destructive">✗ Error</Badge>;
      default:
        return <Badge variant="outline">? Unknown</Badge>;
    }
  };

  const getPriorityBadge = (priority: number) => {
    if (priority >= 90) return <Badge variant="default">High Priority</Badge>;
    if (priority >= 80)
      return <Badge variant="secondary">Medium Priority</Badge>;
    return <Badge variant="outline">Low Priority</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Universal AI Manager</h2>
          <p className="text-muted-foreground">
            Switch AI providers without changing business logic
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={testAutoFallback}
            disabled={isLoading}
            variant="default"
          >
            Test Auto-Fallback
          </Button>
          <Button
            onClick={refreshProviders}
            disabled={isLoading}
            variant="outline"
          >
            {isLoading ? "Refreshing..." : "Refresh All"}
          </Button>
        </div>
      </div>

      {/* Test Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Test Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Preferred Provider (Business Logic Level)</Label>
            <Select
              value={preferredProvider}
              onValueChange={setPreferredProvider}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto (Smart Fallback)</SelectItem>
                <SelectItem value="gemini">Force Gemini</SelectItem>
                <SelectItem value="openai">Force OpenAI</SelectItem>
                <SelectItem value="claude">Force Claude</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Test CV Text</Label>
            <Input
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder="Enter sample CV text for testing..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Provider Cards */}
      <div className="grid gap-6">
        {providers.map((provider) => (
          <Card key={provider.id} className="w-full">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-3">
                  <span>{provider.name}</span>
                  {getStatusBadge(provider.status)}
                  {getPriorityBadge(provider.priority)}
                </CardTitle>
                <div className="flex gap-2">
                  <Button
                    onClick={() => testProvider(provider.id)}
                    disabled={
                      testingProvider === provider.id || !provider.enabled
                    }
                    variant="outline"
                    size="sm"
                  >
                    {testingProvider === provider.id
                      ? "Testing..."
                      : "Test Provider"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Model</Label>
                  <Input value={provider.model} readOnly className="bg-muted" />
                </div>
                <div>
                  <Label>Priority</Label>
                  <Input
                    value={provider.priority}
                    readOnly
                    className="bg-muted"
                  />
                </div>
                <div>
                  <Label>Status</Label>
                  <div className="flex items-center gap-2 pt-2">
                    <Switch
                      checked={provider.enabled}
                      disabled={true}
                      aria-label={`${provider.name} enabled`}
                    />
                    <span className="text-sm text-muted-foreground">
                      {provider.enabled ? "Available" : "Not Configured"}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <Label>Capabilities</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {provider.capabilities.map((capability) => (
                    <Badge
                      key={capability}
                      variant="outline"
                      className="text-xs"
                    >
                      {capability.replace("_", " ").toUpperCase()}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Architecture Explanation */}
      <Card>
        <CardHeader>
          <CardTitle>🏗️ Architecture Benefits</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-green-600 mb-2">
                ✅ What This Solves:
              </h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>
                  • <strong>Provider Independence:</strong> Business logic không
                  phụ thuộc AI provider
                </li>
                <li>
                  • <strong>Smart Fallback:</strong> Tự động chuyển provider khi
                  gặp lỗi
                </li>
                <li>
                  • <strong>Zero Code Change:</strong> Thêm provider mới không
                  cần sửa code
                </li>
                <li>
                  • <strong>CORS Solution:</strong> Proxy qua backend an toàn
                </li>
                <li>
                  • <strong>Cost Optimization:</strong> Dùng provider rẻ nhất
                  available
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-blue-600 mb-2">
                🔄 How It Works:
              </h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>
                  • <strong>Universal Interface:</strong> Tất cả providers
                  implement same interface
                </li>
                <li>
                  • <strong>Priority Queue:</strong> Gemini → OpenAI → Claude
                  fallback
                </li>
                <li>
                  • <strong>Health Monitoring:</strong> Auto-detect provider
                  failures
                </li>
                <li>
                  • <strong>Config-Driven:</strong> Database controls which
                  providers enabled
                </li>
                <li>
                  • <strong>Performance Tracking:</strong> Monitor usage và
                  costs
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-semibold mb-2">📝 Example Usage In Code:</h4>
            <pre className="text-xs text-muted-foreground">
              {`// Business logic - provider agnostic
const result = await cvProcessingService.extractCVData(cvText);

// With preferred provider
const result = await cvProcessingService.extractCVData(cvText, 'gemini');

// The service automatically handles:
// - Provider selection
// - Fallback on failure  
// - Response normalization
// - Error handling`}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
