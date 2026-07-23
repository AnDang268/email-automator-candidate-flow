/**
 * AI Provider Manager Component
 * Quản lý nhiều AI providers (Gemini, OpenAI, Claude...)
 */

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings, Plus, Trash2, CheckCircle2, RefreshCw } from "lucide-react";
import { AIConfigService, AIProvider } from "@/services/aiConfigService";
import { toast } from "sonner";

interface AIProviderManagerProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AIProviderManager({
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: AIProviderManagerProps) {
  console.log("🎨 AIProviderManager component mounted/rendered");

  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [activeProviderId, setActiveProviderId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [providerToDelete, setProviderToDelete] = useState<string | null>(null);

  // Internal state for uncontrolled mode
  const [internalOpen, setInternalOpen] = useState(false);

  // Use controlled if provided, otherwise use internal
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = controlledOnOpenChange || setInternalOpen;

  // Load providers when dialog opens
  useEffect(() => {
    console.log("🔍 useEffect triggered, isOpen=", isOpen);
    if (isOpen) {
      console.log("🔄 AIProviderManager: Dialog opened, loading providers...");
      loadProviders();
    }
  }, [isOpen]);

  const loadProviders = async () => {
    console.log("🔄 AIProviderManager: Starting loadProviders...");
    setIsLoading(true);

    // Safety timeout - force stop loading after 10 seconds
    let timeoutId: NodeJS.Timeout | null = null;
    let isTimedOut = false;

    timeoutId = setTimeout(() => {
      console.error(
        "⏱️ AIProviderManager: Loading timeout after 10 seconds - forcing stop",
      );
      isTimedOut = true;
      setIsLoading(false);
      toast.error("Loading providers timed out. Please check your connection.");
    }, 10000);

    try {
      console.log("📋 Fetching providers list...");
      const providersList = await AIConfigService.getProvidersList();
      console.log(`✅ Got ${providersList.length} providers`);

      if (isTimedOut) {
        console.warn("⚠️ Timeout already triggered, skipping state update");
        return;
      }

      setProviders(providersList);

      console.log("🎯 Fetching active provider...");
      const activeProvider = await AIConfigService.getActiveProvider();
      console.log(`✅ Active provider: ${activeProvider?.id || "none"}`);
      setActiveProviderId(activeProvider?.id || "");

      console.log("✅ Successfully loaded providers");
    } catch (error) {
      console.error("❌ Error loading providers:", error);
      if (!isTimedOut) {
        toast.error(
          `Failed to load AI providers: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
        setProviders([]);
      }
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      if (!isTimedOut) {
        console.log("🏁 loadProviders complete, setting isLoading = false");
        setIsLoading(false);
      }
    }
  };

  const handleSaveProviders = async () => {
    setIsSaving(true);
    try {
      // Validation
      const enabledProviders = providers.filter((p) => p.enabled);
      if (enabledProviders.length === 0) {
        toast.error("Please enable at least one provider before saving");
        setIsSaving(false);
        return;
      }

      // Check if enabled providers have API keys
      const missingKeys = enabledProviders.filter(
        (p) => !p.apiKey || p.apiKey.trim() === "",
      );
      if (missingKeys.length > 0) {
        toast.error(
          `Please provide API keys for: ${missingKeys.map((p) => p.name).join(", ")}`,
        );
        setIsSaving(false);
        return;
      }

      await AIConfigService.saveProvidersList(providers);

      if (activeProviderId) {
        await AIConfigService.setActiveProvider(activeProviderId);
      }

      toast.success("AI providers saved successfully!");
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to save providers:", error);
      toast.error("Failed to save AI providers");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddProvider = async () => {
    // Get default model from config instead of hardcoding
    const defaultModel = await configService.getConfig(
      "ai.default_model",
      "gemini-1.5-flash-latest",
    );

    const newProvider: AIProvider = {
      id: `provider-${Date.now()}`,
      name: "New Provider",
      provider: "google",
      model: defaultModel,
      apiKey: "",
      enabled: false,
    };
    setProviders([...providers, newProvider]);
    setEditingProvider(newProvider);
  };

  const handleDeleteClick = (providerId: string) => {
    setProviderToDelete(providerId);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (providerToDelete) {
      setProviders(providers.filter((p) => p.id !== providerToDelete));
      if (activeProviderId === providerToDelete) {
        setActiveProviderId("");
      }
      toast.success("Provider removed");
    }
    setDeleteConfirmOpen(false);
    setProviderToDelete(null);
  };

  const handleToggleProvider = (providerId: string, enabled: boolean) => {
    setProviders(
      providers.map((p) => (p.id === providerId ? { ...p, enabled } : p)),
    );
  };

  const handleUpdateProvider = (
    providerId: string,
    updates: Partial<AIProvider>,
  ) => {
    setProviders(
      providers.map((p) => (p.id === providerId ? { ...p, ...updates } : p)),
    );
  };

  const defaultTrigger = (
    <Button variant="outline" size="sm">
      <Settings className="w-4 h-4 mr-2" />
      Manage AI Providers
    </Button>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{trigger || defaultTrigger}</DialogTrigger>

      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-500" />
              AI Provider Management
            </div>
            {providers.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  if (
                    confirm(
                      "Replace all providers with 9 default providers? This will remove existing providers.",
                    )
                  ) {
                    try {
                      await AIConfigService.initializeProvidersList();
                      await loadProviders();
                      toast.success("Replaced with 9 default AI providers!");
                    } catch (error) {
                      console.error("Failed to initialize providers:", error);
                      toast.error("Failed to initialize providers.");
                    }
                  }
                }}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Reset to 9 Defaults
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Active Provider Selection */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Active Provider</CardTitle>
              <CardDescription>
                Select which AI provider to use for processing
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Select
                value={activeProviderId}
                onValueChange={setActiveProviderId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select active provider" />
                </SelectTrigger>
                <SelectContent>
                  {providers.length === 0 ? (
                    <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                      No providers available
                    </div>
                  ) : (
                    providers.map((provider) => (
                      <SelectItem key={provider.id} value={provider.id}>
                        {provider.name} ({provider.provider}){" "}
                        {!provider.enabled && "(Disabled)"}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Separator />

          {/* Providers List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Available Providers</h3>
              <div className="flex gap-2">
                {providers.length > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      if (
                        confirm(
                          "Replace all providers with 9 default providers? This will remove existing providers.",
                        )
                      ) {
                        try {
                          await AIConfigService.initializeProvidersList();
                          await loadProviders();
                          toast.success(
                            "Replaced with 9 default AI providers!",
                          );
                        } catch (error) {
                          console.error(
                            "Failed to initialize providers:",
                            error,
                          );
                          toast.error("Failed to initialize providers.");
                        }
                      }
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Reset to Defaults
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={handleAddProvider}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Provider
                </Button>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8 space-y-3">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                <p className="text-sm text-muted-foreground">
                  Loading providers...
                </p>
                <p className="text-xs text-muted-foreground">
                  If this takes too long, check browser console for errors
                </p>
              </div>
            ) : providers.length === 0 ? (
              <div className="text-center py-8 space-y-4">
                <div className="text-muted-foreground">
                  No AI providers configured yet.
                </div>
                <div className="space-x-2">
                  <Button
                    variant="default"
                    onClick={async () => {
                      try {
                        await AIConfigService.initializeProvidersList();
                        await loadProviders();
                        toast.success(
                          "Initialized 9 AI providers successfully!",
                        );
                      } catch (error) {
                        console.error("Failed to initialize providers:", error);
                        toast.error(
                          "Failed to initialize providers. Please check permissions.",
                        );
                      }
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Initialize Default Providers
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddProvider}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Custom Provider
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {providers.map((provider) => (
                  <Card
                    key={provider.id}
                    className={
                      activeProviderId === provider.id
                        ? "border-2 border-blue-500 bg-blue-50/50"
                        : ""
                    }
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-sm">
                            {provider.name}
                          </CardTitle>
                          {activeProviderId === provider.id && (
                            <Badge variant="default">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Active
                            </Badge>
                          )}
                          {provider.enabled && (
                            <Badge variant="outline">Enabled</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={provider.enabled}
                            onCheckedChange={(enabled) =>
                              handleToggleProvider(provider.id, enabled)
                            }
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteClick(provider.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Provider Type</Label>
                          <Select
                            value={provider.provider}
                            onValueChange={(value) =>
                              handleUpdateProvider(provider.id, {
                                provider: value as
                                  | "google"
                                  | "openai"
                                  | "anthropic",
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="google">
                                Google (Gemini)
                              </SelectItem>
                              <SelectItem value="openai">
                                OpenAI (GPT)
                              </SelectItem>
                              <SelectItem value="anthropic">
                                Anthropic (Claude)
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label>Model</Label>
                          <Input
                            value={provider.model}
                            onChange={(e) =>
                              handleUpdateProvider(provider.id, {
                                model: e.target.value,
                              })
                            }
                            placeholder="e.g., gemini-2.5-flash"
                          />
                        </div>
                      </div>

                      <div>
                        <Label>API Key</Label>
                        <Input
                          type="password"
                          value={provider.apiKey || ""}
                          onChange={(e) =>
                            handleUpdateProvider(provider.id, {
                              apiKey: e.target.value,
                            })
                          }
                          placeholder="Enter API key"
                          className="font-mono"
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveProviders} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Configuration"}
            </Button>
          </div>
        </div>
      </DialogContent>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa provider</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa provider này? Hành động này không thể
              hoàn tác.
              {providerToDelete === activeProviderId && (
                <span className="block mt-2 text-red-600 font-semibold">
                  ⚠️ Provider này đang được chọn làm Active Provider!
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700"
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
