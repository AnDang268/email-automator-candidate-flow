/**
 * 🎯 OCR Provider Management UI
 *
 * Complete UI for managing OCR providers and instances
 * Supports database-driven configuration and testing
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  newOCRConfigService,
  type OCRProviderConfig,
  type OCRInstanceConfig,
  type OCRProviderWithInstances,
} from "@/services/newOCRConfigService";
import { OCRConfigCompatibilityService } from "@/services/ocrConfigCompatibilityService";
import OCRMigrationStatus from "./OCRMigrationStatus";
import {
  Plus,
  Settings,
  TestTube2,
  Star,
  Activity,
  AlertCircle,
  CheckCircle,
  Database,
} from "lucide-react";

export default function OCRProviderManagement() {
  const { toast } = useToast();

  // State
  const [providerConfigs, setProviderConfigs] = useState<OCRProviderConfig[]>(
    [],
  );
  const [instanceConfigs, setInstanceConfigs] = useState<
    (OCRInstanceConfig & { provider_config: OCRProviderConfig })[]
  >([]);
  const [configSummary, setConfigSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Dialog states
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingInstance, setEditingInstance] =
    useState<OCRInstanceConfig | null>(null);

  // Form states
  const [selectedProviderId, setSelectedProviderId] = useState("");
  const [instanceName, setInstanceName] = useState("");
  const [instanceDescription, setInstanceDescription] = useState("");
  const [configData, setConfigData] = useState<Record<string, any>>({});
  const [credentials, setCredentials] = useState<Record<string, any>>({});
  const [useAI, setUseAI] = useState(true);
  const [aiProvider, setAiProvider] = useState("gemini");
  const [aiModel, setAiModel] = useState("gemini-1.5-flash");

  // Load data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      console.log("🔄 Loading OCR data from NEW database tables...");

      const [instancesResult, providersResult, statsResult] = await Promise.all(
        [
          newOCRConfigService.getEnabledInstances(),
          newOCRConfigService.getProvidersWithInstances(),
          newOCRConfigService.getOCRStats(),
        ],
      );

      if (instancesResult.success && instancesResult.data) {
        setInstanceConfigs(instancesResult.data);
        console.log(`✅ Loaded ${instancesResult.data.length} instances`);
      }

      if (providersResult.success && providersResult.data) {
        setProviderConfigs(providersResult.data);
        console.log(`✅ Loaded ${providersResult.data.length} providers`);
      }

      if (statsResult.success && statsResult.data) {
        setConfigSummary(statsResult.data);
        console.log(`✅ Loaded stats:`, statsResult.data);
      }
    } catch (error) {
      console.error("❌ Failed to load OCR configuration:", error);
      toast({
        title: "Error",
        description:
          "Failed to load OCR configuration from new database tables",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInstance = async () => {
    if (!selectedProviderId || !instanceName) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const selectedProvider = providerConfigs.find(
      (p) => p.id === selectedProviderId,
    );
    if (!selectedProvider) {
      toast({
        title: "Error",
        description: "Selected provider not found",
        variant: "destructive",
      });
      return;
    }

    // Validate configuration
    const validation = DynamicOCRConfigService.validateInstanceConfig(
      selectedProvider,
      {
        ...configData,
        ...credentials,
      },
    );

    if (!validation.valid) {
      toast({
        title: "Configuration Error",
        description: validation.error,
        variant: "destructive",
      });
      return;
    }

    const result = await DynamicOCRConfigService.createInstanceConfig({
      provider_config_id: selectedProviderId,
      instance_name: instanceName,
      instance_description: instanceDescription,
      config_data: configData,
      credentials: credentials,
      use_ai_analysis: useAI,
      ai_provider: aiProvider,
      ai_model: aiModel,
    });

    if (result.success) {
      toast({
        title: "Success",
        description: "OCR instance created successfully",
      });

      // Reset form
      setSelectedProviderId("");
      setInstanceName("");
      setInstanceDescription("");
      setConfigData({});
      setCredentials({});
      setShowCreateDialog(false);

      // Reload data
      await loadData();
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to create OCR instance",
        variant: "destructive",
      });
    }
  };

  const handleSetDefault = async (instanceId: string) => {
    const result = await DynamicOCRConfigService.setDefaultInstance(instanceId);

    if (result.success) {
      toast({
        title: "Success",
        description: "Default OCR provider updated",
      });
      await loadData();
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to set default provider",
        variant: "destructive",
      });
    }
  };

  const handleDeleteInstance = async (instanceId: string) => {
    if (!confirm("Are you sure you want to delete this OCR instance?")) {
      return;
    }

    const result =
      await DynamicOCRConfigService.deleteInstanceConfig(instanceId);

    if (result.success) {
      toast({
        title: "Success",
        description: "OCR instance deleted successfully",
      });
      await loadData();
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to delete OCR instance",
        variant: "destructive",
      });
    }
  };

  const renderProviderCard = (provider: OCRProviderConfig) => (
    <Card key={provider.id} className="mb-4">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              {provider.display_name}
              {provider.is_default && (
                <Star className="w-4 h-4 text-yellow-500" />
              )}
              <Badge variant={provider.enabled ? "default" : "secondary"}>
                {provider.enabled ? "Enabled" : "Disabled"}
              </Badge>
              <Badge variant="outline">{provider.pricing_model}</Badge>
            </CardTitle>
            <CardDescription>{provider.description}</CardDescription>
          </div>
          <Badge variant="outline">Priority: {provider.priority}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <strong>Formats:</strong>
            <br />
            {provider.supported_formats.join(", ")}
          </div>
          <div>
            <strong>Max Size:</strong>
            <br />
            {provider.max_file_size_mb}MB
          </div>
          <div>
            <strong>AI Support:</strong>
            <br />
            {provider.supports_ai_analysis ? (
              <CheckCircle className="w-4 h-4 text-green-500 inline" />
            ) : (
              <AlertCircle className="w-4 h-4 text-gray-400 inline" />
            )}
          </div>
          <div>
            <strong>Usage:</strong>
            <br />
            {provider.total_requests} requests
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderInstanceCard = (
    instance: OCRInstanceConfig & { provider_config: OCRProviderConfig },
  ) => {
    const successRate =
      instance.total_requests > 0
        ? (instance.successful_requests / instance.total_requests) * 100
        : 0;

    return (
      <Card key={instance.id} className="mb-4">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                {instance.instance_name}
                {instance.is_default && (
                  <Star className="w-4 h-4 text-yellow-500" />
                )}
                <Badge variant={instance.enabled ? "default" : "secondary"}>
                  {instance.enabled ? "Active" : "Inactive"}
                </Badge>
                {instance.use_ai_analysis && (
                  <Badge variant="outline">AI Enhanced</Badge>
                )}
              </CardTitle>
              <CardDescription>
                {instance.instance_description} • Using{" "}
                {instance.provider_config.display_name}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSetDefault(instance.id)}
                disabled={instance.is_default}
              >
                <Star className="w-4 h-4" />
                {instance.is_default ? "Default" : "Set Default"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingInstance(instance);
                  setShowEditDialog(true);
                }}
              >
                <Settings className="w-4 h-4" />
                Edit
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDeleteInstance(instance.id)}
              >
                Delete
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <strong>Total Requests:</strong>
              <br />
              {instance.total_requests}
            </div>
            <div>
              <strong>Success Rate:</strong>
              <br />
              {successRate.toFixed(1)}%
            </div>
            <div>
              <strong>Last Success:</strong>
              <br />
              {instance.last_success_at
                ? new Date(instance.last_success_at).toLocaleDateString()
                : "Never"}
            </div>
            <div>
              <strong>AI Model:</strong>
              <br />
              {instance.use_ai_analysis
                ? `${instance.ai_provider}/${instance.ai_model}`
                : "Disabled"}
            </div>
          </div>

          {instance.last_error_message && (
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Last Error: {instance.last_error_message}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderConfigFields = (provider: OCRProviderConfig) => {
    if (!provider) return null;

    const fields = provider.required_fields || [];

    return (
      <div className="space-y-4">
        <div className="text-sm text-gray-600">
          Configure {provider.display_name} settings:
        </div>

        {fields.includes("api_key") && (
          <div>
            <Label htmlFor="api_key">API Key *</Label>
            <Input
              id="api_key"
              type="password"
              value={credentials.api_key || ""}
              onChange={(e) =>
                setCredentials((prev) => ({ ...prev, api_key: e.target.value }))
              }
              placeholder="Enter API key"
            />
          </div>
        )}

        {fields.includes("public_key") && (
          <div>
            <Label htmlFor="public_key">Public Key *</Label>
            <Input
              id="public_key"
              value={credentials.public_key || ""}
              onChange={(e) =>
                setCredentials((prev) => ({
                  ...prev,
                  public_key: e.target.value,
                }))
              }
              placeholder="Enter public key"
            />
          </div>
        )}

        {fields.includes("secret_key") && (
          <div>
            <Label htmlFor="secret_key">Secret Key *</Label>
            <Input
              id="secret_key"
              type="password"
              value={credentials.secret_key || ""}
              onChange={(e) =>
                setCredentials((prev) => ({
                  ...prev,
                  secret_key: e.target.value,
                }))
              }
              placeholder="Enter secret key"
            />
          </div>
        )}

        {fields.includes("endpoint") && (
          <div>
            <Label htmlFor="endpoint">API Endpoint</Label>
            <Input
              id="endpoint"
              value={
                configData.endpoint || provider.default_config?.endpoint || ""
              }
              onChange={(e) =>
                setConfigData((prev) => ({ ...prev, endpoint: e.target.value }))
              }
              placeholder="API endpoint URL"
            />
          </div>
        )}

        {/* Language settings */}
        <div>
          <Label htmlFor="language">OCR Language</Label>
          <Select
            value={configData.language || "eng"}
            onValueChange={(value) =>
              setConfigData((prev) => ({ ...prev, language: value }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="eng">English</SelectItem>
              <SelectItem value="vie">Vietnamese</SelectItem>
              <SelectItem value="auto">Auto Detect</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    );
  };

  if (loading) {
    return <div className="p-6">Loading OCR configuration...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">OCR Provider Management</h1>
          <p className="text-gray-600">
            Manage your OCR providers and instances
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add OCR Instance
        </Button>
      </div>

      {/* Summary Cards */}
      {configSummary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Total Providers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {configSummary.totalProviders}
              </div>
              <p className="text-xs text-gray-600">
                {configSummary.enabledProviders} enabled
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Your Instances
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {configSummary.totalInstances}
              </div>
              <p className="text-xs text-gray-600">
                {configSummary.enabledInstances} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Total Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {configSummary.totalRequests}
              </div>
              <p className="text-xs text-gray-600">
                {configSummary.successfulRequests} successful
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Success Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {configSummary.successRate}%
              </div>
              <p className="text-xs text-gray-600">
                Default: {configSummary.defaultInstance || "None"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content */}
      <Tabs defaultValue="instances" className="space-y-4">
        <TabsList>
          <TabsTrigger value="instances">My OCR Instances</TabsTrigger>
          <TabsTrigger value="providers">Available Providers</TabsTrigger>
          <TabsTrigger value="migration">Migration Status</TabsTrigger>
        </TabsList>

        <TabsContent value="instances" className="space-y-4">
          {instanceConfigs.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-gray-500">
                  <Activity className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No OCR Instances</h3>
                  <p className="mb-4">
                    Create your first OCR instance to get started
                  </p>
                  <Button onClick={() => setShowCreateDialog(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add OCR Instance
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            instanceConfigs.map(renderInstanceCard)
          )}
        </TabsContent>

        <TabsContent value="providers" className="space-y-4">
          {providerConfigs.map(renderProviderCard)}
        </TabsContent>

        <TabsContent value="migration" className="space-y-4">
          <OCRMigrationStatus />
        </TabsContent>
      </Tabs>

      {/* Create Instance Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create OCR Instance</DialogTitle>
            <DialogDescription>
              Configure a new OCR provider instance with your credentials and
              settings
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="provider">OCR Provider *</Label>
              <Select
                value={selectedProviderId}
                onValueChange={setSelectedProviderId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an OCR provider" />
                </SelectTrigger>
                <SelectContent>
                  {providerConfigs
                    .filter((p) => p.enabled)
                    .map((provider) => (
                      <SelectItem key={provider.id} value={provider.id}>
                        {provider.display_name} ({provider.pricing_model})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="instance_name">Instance Name *</Label>
              <Input
                id="instance_name"
                value={instanceName}
                onChange={(e) => setInstanceName(e.target.value)}
                placeholder="e.g., CompDF Production"
              />
            </div>

            <div>
              <Label htmlFor="instance_description">Description</Label>
              <Textarea
                id="instance_description"
                value={instanceDescription}
                onChange={(e) => setInstanceDescription(e.target.value)}
                placeholder="Optional description for this instance"
                rows={2}
              />
            </div>

            {/* Provider-specific configuration */}
            {selectedProviderId &&
              renderConfigFields(
                providerConfigs.find((p) => p.id === selectedProviderId)!,
              )}

            {/* AI Configuration */}
            <div className="space-y-4 border-t pt-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="use_ai"
                  checked={useAI}
                  onCheckedChange={setUseAI}
                />
                <Label htmlFor="use_ai">Enable AI Analysis</Label>
              </div>

              {useAI && (
                <>
                  <div>
                    <Label htmlFor="ai_provider">AI Provider</Label>
                    <Select value={aiProvider} onValueChange={setAiProvider}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gemini">Google Gemini</SelectItem>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="claude">Anthropic Claude</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="ai_model">AI Model</Label>
                    <Select value={aiModel} onValueChange={setAiModel}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {aiProvider === "gemini" && (
                          <>
                            <SelectItem value="gemini-1.5-flash">
                              Gemini 1.5 Flash
                            </SelectItem>
                            <SelectItem value="gemini-1.5-pro">
                              Gemini 1.5 Pro
                            </SelectItem>
                          </>
                        )}
                        {aiProvider === "openai" && (
                          <>
                            <SelectItem value="gpt-4o-mini">
                              GPT-4o Mini
                            </SelectItem>
                            <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                          </>
                        )}
                        {aiProvider === "claude" && (
                          <>
                            <SelectItem value="claude-3-haiku-20240307">
                              Claude 3 Haiku
                            </SelectItem>
                            <SelectItem value="claude-3-5-sonnet-20241022">
                              Claude 3.5 Sonnet
                            </SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateInstance}>Create Instance</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
