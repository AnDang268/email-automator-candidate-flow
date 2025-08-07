import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Settings,
  Brain,
  TestTube,
  CheckCircle,
  XCircle,
  RotateCcw,
  Loader2,
  AlertTriangle,
  Info,
} from "lucide-react";
import {
  AIConfigService,
  AIConfig,
  AIConfigValidation,
} from "@/services/aiConfigService";
import { toast } from "sonner";

interface AIConfigDialogProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AIConfigDialog({
  trigger,
  open,
  onOpenChange,
}: AIConfigDialogProps) {
  const [config, setConfig] = useState<AIConfig>(AIConfigService.getConfig());
  const [validation, setValidation] = useState<AIConfigValidation>({
    isValid: true,
    errors: [],
  });
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{
    success?: boolean;
    message?: string;
  }>({});
  const [isSaving, setIsSaving] = useState(false);

  // Validate config whenever it changes
  useEffect(() => {
    const newValidation = AIConfigService.validateConfig(config);
    setValidation(newValidation);
    setTestResult({}); // Clear test result when config changes
  }, [config]);

  const handleConfigChange = (field: keyof AIConfig, value: string | number | boolean) => {
    setConfig((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleTestConnection = async () => {
    setIsTestingConnection(true);
    setTestResult({});

    try {
      const result = await AIConfigService.testConfig(config);
      setTestResult(result);

      if (result.success) {
        toast.success("AI connection test successful!");
      } else {
        toast.error(`Connection test failed: ${result.message}`);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      setTestResult({ success: false, message: errorMessage });
      toast.error(`Connection test failed: ${errorMessage}`);
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!validation.isValid) {
      toast.error("Please fix validation errors before saving");
      return;
    }

    setIsSaving(true);
    try {
      AIConfigService.saveConfig(config);
      toast.success("AI configuration saved successfully!");
      onOpenChange?.(false);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to save configuration";
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetConfig = () => {
    const resetConfig = AIConfigService.resetConfig();
    setConfig(resetConfig);
    toast.info("Configuration reset to defaults");
  };

  const defaultTrigger = (
    <Button variant="outline" size="sm">
      <Settings className="w-4 h-4 mr-2" />
      AI Config
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger || defaultTrigger}</DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-blue-500" />
            AI Configuration
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">AI Status</CardTitle>
                <Badge
                  variant={
                    config.enabled && validation.isValid
                      ? "default"
                      : "secondary"
                  }
                >
                  {config.enabled && validation.isValid ? "Active" : "Inactive"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <Switch
                  id="ai-enabled"
                  checked={config.enabled}
                  onCheckedChange={(enabled) =>
                    handleConfigChange("enabled", enabled)
                  }
                />
                <Label htmlFor="ai-enabled">Enable AI processing</Label>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                When enabled, AI will be used for structured data extraction
                from PDFs
              </p>
            </CardContent>
          </Card>

          {config.enabled && (
            <>
              {/* API Configuration */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">API Configuration</CardTitle>
                  <CardDescription>
                    Configure your AI service connection
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="api-key">API Key *</Label>
                      <Input
                        id="api-key"
                        type="password"
                        value={config.apiKey}
                        onChange={(e) =>
                          handleConfigChange("apiKey", e.target.value)
                        }
                        placeholder="Enter your Gemini API key"
                        className="font-mono"
                      />
                    </div>

                    <div>
                      <Label htmlFor="endpoint">API Endpoint *</Label>
                      <Input
                        id="endpoint"
                        value={config.endpoint}
                        onChange={(e) =>
                          handleConfigChange("endpoint", e.target.value)
                        }
                        placeholder="https://generativelanguage.googleapis.com/..."
                        className="font-mono text-xs"
                      />
                    </div>

                    <div>
                      <Label htmlFor="model">Model *</Label>
                      <Input
                        id="model"
                        value={config.model}
                        onChange={(e) =>
                          handleConfigChange("model", e.target.value)
                        }
                        placeholder="gemini-1.5-flash-latest"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Advanced Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Advanced Settings</CardTitle>
                  <CardDescription>
                    Fine-tune AI behavior and performance
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="temperature">
                        Temperature ({config.temperature})
                      </Label>
                      <Input
                        id="temperature"
                        type="number"
                        min="0"
                        max="2"
                        step="0.1"
                        value={config.temperature}
                        onChange={(e) =>
                          handleConfigChange(
                            "temperature",
                            parseFloat(e.target.value),
                          )
                        }
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        0 = deterministic, 2 = creative
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="max-tokens">
                        Max Tokens ({config.maxTokens})
                      </Label>
                      <Input
                        id="max-tokens"
                        type="number"
                        min="100"
                        max="10000"
                        step="100"
                        value={config.maxTokens}
                        onChange={(e) =>
                          handleConfigChange(
                            "maxTokens",
                            parseInt(e.target.value),
                          )
                        }
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Maximum response length
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="timeout">Timeout (seconds)</Label>
                    <Input
                      id="timeout"
                      type="number"
                      min="5"
                      max="60"
                      value={config.timeout / 1000}
                      onChange={(e) =>
                        handleConfigChange(
                          "timeout",
                          parseInt(e.target.value) * 1000,
                        )
                      }
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Request timeout in seconds
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Validation Errors */}
              {!validation.isValid && (
                <Alert variant="destructive">
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    <div className="space-y-1">
                      <strong>Configuration Issues:</strong>
                      <ul className="list-disc list-inside text-sm">
                        {validation.errors.map((error, index) => (
                          <li key={index}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Connection Test */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Connection Test</CardTitle>
                  <CardDescription>Test your AI configuration</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    onClick={handleTestConnection}
                    disabled={!validation.isValid || isTestingConnection}
                    variant="outline"
                    className="w-full"
                  >
                    {isTestingConnection ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <TestTube className="w-4 h-4 mr-2" />
                    )}
                    {isTestingConnection
                      ? "Testing Connection..."
                      : "Test Connection"}
                  </Button>

                  {testResult.message && (
                    <Alert
                      variant={testResult.success ? "default" : "destructive"}
                    >
                      {testResult.success ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <AlertDescription>{testResult.message}</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {/* Info Card */}
          <Alert>
            <Info className="w-4 h-4" />
            <AlertDescription>
              <strong>Note:</strong> AI processing uses external APIs which may
              incur costs. Standard regex parsing is available as a free
              alternative.
            </AlertDescription>
          </Alert>

          <Separator />

          {/* Action Buttons */}
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={handleResetConfig}
              className="flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset to Defaults
            </Button>

            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => onOpenChange?.(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSaveConfig}
                disabled={!validation.isValid || isSaving}
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                Save Configuration
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
