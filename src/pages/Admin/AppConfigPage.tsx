/**
 * 🔧 Application Configuration Management Page
 *
 * Admin interface for managing database-stored configurations
 * Replaces hardcoded values with configurable database settings
 */

import { useState, useEffect } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Settings,
  RefreshCw,
  Eye,
  EyeOff,
  Database,
  Brain,
  CheckCircle,
  XCircle,
  Trash2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { configService } from "@/services/configService";
import { AIProviderManagement } from "@/components/AIProviderManagement";

interface ConfigItem {
  id: string;
  key: string;
  value: string | null;
  description: string | null;
  category: string;
  data_type: "string" | "number" | "boolean" | "json";
  is_public: boolean;
  is_encrypted: boolean;
}

// Configuration categories with expected config counts and descriptions
const categories = [
  {
    id: "ai",
    name: "AI/ML Providers",
    icon: "🤖",
    description: "AI provider configurations (Gemini, OpenAI, etc.)",
    expectedConfigs: "8-12 configs",
    note: "API keys, endpoints, models, parameters",
  },
  {
    id: "database",
    name: "Database Settings",
    icon: "💾",
    description: "Database connection and performance settings",
    expectedConfigs: "4-6 configs",
    note: "Timeouts, pools, connections",
  },
  {
    id: "supabase",
    name: "Supabase Configuration",
    icon: "🗄️",
    description: "Supabase project settings and API keys",
    expectedConfigs: "6-8 configs",
    note: "Project URL, keys, auth, realtime",
  },
  {
    id: "email",
    name: "Email & SMTP",
    icon: "📧",
    description: "Email service configurations (SendGrid, Gmail SMTP)",
    expectedConfigs: "6-8 configs",
    note: "SMTP settings, API keys, templates",
  },
  {
    id: "ui",
    name: "User Interface",
    icon: "🎨",
    description: "UI appearance and sidebar settings",
    expectedConfigs: "4-6 configs",
    note: "Theme, sidebar, cookies, layout",
  },
  {
    id: "excel",
    name: "File Processing",
    icon: "📊",
    description: "Excel/CSV import and export settings",
    expectedConfigs: "5-7 configs",
    note: "File limits, formats, validation",
  },
  {
    id: "security",
    name: "Security Settings",
    icon: "🔒",
    description: "Authentication and access control",
    expectedConfigs: "4-6 configs",
    note: "Sessions, passwords, encryption",
  },
  {
    id: "webhook",
    name: "External APIs",
    icon: "🔗",
    description: "N8N webhooks and third-party integrations",
    expectedConfigs: "3-5 configs",
    note: "Webhook URLs, timeouts, retries",
  },
  {
    id: "general",
    name: "System Settings",
    icon: "⚙️",
    description: "Application-wide system configurations",
    expectedConfigs: "4-6 configs",
    note: "Debug, logging, maintenance",
  },
];

export default function AppConfigPage() {
  const [configs, setConfigs] = useState<ConfigItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("ui");
  const [editingConfig, setEditingConfig] = useState<string | null>(null);
  const [showValues, setShowValues] = useState<Record<string, boolean>>({});
  const [migrating, setMigrating] = useState(false);
  const [aiProviderDialogOpen, setAiProviderDialogOpen] = useState(false);

  // Bulk selection and filtering states
  const [filterType, setFilterType] = useState<"all" | "active" | "inactive">(
    "all",
  );
  const [selectedConfigIds, setSelectedConfigIds] = useState<Set<string>>(
    new Set(),
  );
  const [saving, setSaving] = useState(false);
  const [configSummary, setConfigSummary] = useState<{
    total: number;
    active: number;
    inactive: number;
  }>({ total: 0, active: 0, inactive: 0 });
  const { toast } = useToast();

  // Load configurations
  const loadConfigs = async () => {
    setLoading(true);
    try {
      const configs =
        await configService.getConfigsByCategory(selectedCategory);
      const configItems: ConfigItem[] = configs.map((config) => ({
        id: config.key,
        key: config.key,
        value: config.value || config.encrypted_value || null,
        description: config.description || null,
        category: config.category,
        data_type: config.data_type,
        is_public: config.is_public,
        is_encrypted: config.is_encrypted,
      }));
      setConfigs(configItems);
    } catch (error) {
      toast({
        title: "Error Loading Configurations",
        description:
          error instanceof Error
            ? error.message
            : "Failed to load configurations",
        variant: "destructive",
      });
      setConfigs([]);
    } finally {
      setLoading(false);
    }
  };

  // Load configuration summary
  const loadConfigSummary = async () => {
    try {
      // Get counts by category
      const summary: Record<string, any> = {};
      for (const category of categories) {
        const configs = await configService.getConfigsByCategory(category.id);
        summary[category.id] = {
          total: configs.length,
          encrypted: configs.filter((c) => c.is_encrypted).length,
          public: configs.filter((c) => c.is_public).length,
        };
      }
      setConfigSummary(summary);
    } catch (error) {
      console.error("Failed to load config summary:", error);
    }
  };

  // Check migration status
  const checkMigrationStatus = async () => {
    setMigrating(true);
    try {
      const needsMigration = await configService.needsMigration();
      if (needsMigration) {
        toast({
          title: "Migration Needed",
          description:
            "Old configuration tables detected. Please run migration script.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Migration Status",
          description: "All configurations have been migrated successfully.",
        });
      }
      await loadConfigs();
      await loadConfigSummary();
    } catch (error) {
      toast({
        title: "Migration Check Failed",
        description:
          error instanceof Error
            ? error.message
            : "Failed to check migration status",
        variant: "destructive",
      });
    } finally {
      setMigrating(false);
    }
  };

  useEffect(() => {
    loadConfigs();
    loadConfigSummary();
  }, [selectedCategory, loadConfigs]);

  // Save configuration
  const saveConfig = async (key: string, value: string, dataType: string) => {
    setSaving(true);
    try {
      const isEncrypted =
        key.toLowerCase().includes("password") ||
        key.toLowerCase().includes("secret") ||
        key.toLowerCase().includes("key");

      await configService.setConfig(key, value, {
        category: selectedCategory,
        data_type: dataType as any,
        description: `Configuration for ${key}`,
        is_encrypted: isEncrypted,
        is_public: false,
      });

      toast({
        title: "Configuration Updated",
        description: `Successfully updated ${key}`,
      });

      setEditingConfig(null);
      await loadConfigs();
    } catch (error) {
      toast({
        title: "Error Saving Configuration",
        description:
          error instanceof Error
            ? error.message
            : "Failed to save configuration",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Refresh configurations
  const refreshConfigs = async () => {
    try {
      await loadConfigs();
      await loadConfigSummary();
      toast({
        title: "Configurations Refreshed",
        description: "All configurations have been reloaded",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to refresh configurations",
        variant: "destructive",
      });
    }
  };

  // Toggle value visibility
  const toggleValueVisibility = (key: string) => {
    setShowValues((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Render config value based on type
  const renderConfigValue = (config: ConfigItem) => {
    const isEditing = editingConfig === config.key;
    const isVisible = showValues[config.key];

    if (!isEditing) {
      let displayValue = config.value || "";

      // Mask sensitive values
      if (
        !isVisible &&
        (config.key.toLowerCase().includes("key") ||
          config.key.toLowerCase().includes("secret") ||
          config.key.toLowerCase().includes("password"))
      ) {
        displayValue = "••••••••";
      }

      return (
        <div className="flex items-center gap-2 min-w-0">
          <code className="bg-muted px-2 py-1 rounded text-sm flex-1 min-w-0 break-all overflow-hidden">
            {displayValue}
          </code>
          <div className="flex gap-1 flex-shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleValueVisibility(config.key)}
            >
              {isVisible ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditingConfig(config.key)}
            >
              Edit
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {config.data_type === "boolean" ? (
          <Switch
            checked={config.value === "true"}
            onCheckedChange={(checked) => {
              const newValue = checked.toString();
              saveConfig(config.key, newValue, config.data_type);
            }}
          />
        ) : config.data_type === "json" ? (
          <Textarea
            className="font-mono text-sm resize-none max-h-32 overflow-y-auto"
            defaultValue={config.value || ""}
            placeholder="Enter JSON value"
            onBlur={(e) => {
              try {
                JSON.parse(e.target.value);
                saveConfig(config.key, e.target.value, config.data_type);
              } catch (error) {
                toast({
                  title: "Invalid JSON",
                  description: "Please enter valid JSON",
                  variant: "destructive",
                });
              }
            }}
          />
        ) : (
          <div className="flex gap-2">
            <Input
              type={config.data_type === "number" ? "number" : "text"}
              defaultValue={config.value || ""}
              placeholder={`Enter ${config.data_type} value`}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  saveConfig(
                    config.key,
                    e.currentTarget.value,
                    config.data_type,
                  );
                }
              }}
              onBlur={(e) => {
                if (e.target.value !== config.value) {
                  saveConfig(config.key, e.target.value, config.data_type);
                }
              }}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditingConfig(null)}
            >
              Cancel
            </Button>
          </div>
        )}
      </div>
    );
  };

  // Filter configs based on category and status
  const filteredConfigs = configs.filter((config) => {
    // Category filter
    if (selectedCategory !== "all" && config.category !== selectedCategory) {
      return false;
    }

    // Status filter - treating is_active as the status flag
    if (filterType === "all") return true;
    if (filterType === "active") return config.is_public; // Using is_public as proxy for active
    if (filterType === "inactive") return !config.is_public;

    return true;
  });

  // Bulk selection handlers
  const handleSelectAll = () => {
    if (
      selectedConfigIds.size === filteredConfigs.length &&
      filteredConfigs.length > 0
    ) {
      setSelectedConfigIds(new Set());
    } else {
      setSelectedConfigIds(new Set(filteredConfigs.map((c) => c.id)));
    }
  };

  const handleSelectConfig = (configId: string) => {
    const newSelection = new Set(selectedConfigIds);
    if (newSelection.has(configId)) {
      newSelection.delete(configId);
    } else {
      newSelection.add(configId);
    }
    setSelectedConfigIds(newSelection);
  };

  // Check if config is protected (cannot be deleted)
  const isConfigProtected = (config: ConfigItem) => {
    // Protect essential system configs
    return (
      config.key.includes("supabase") ||
      config.key.includes("sidebar") ||
      config.is_encrypted
    );
  };

  // Bulk operations
  const handleBulkTogglePublic = async (makePublic: boolean) => {
    if (selectedConfigIds.size === 0) return;

    const action = makePublic ? "công khai" : "riêng tư";

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const configId of selectedConfigIds) {
        try {
          const config = configs.find((c) => c.id === configId);
          if (config) {
            await configService.setConfig(config.key, config.value || "", {
              description: config.description || undefined,
              category: config.category,
              data_type: config.data_type,
              is_public: makePublic,
              is_encrypted: config.is_encrypted,
            });
            successCount++;
          }
        } catch (error) {
          errorCount++;
          console.error(`Failed to update config ${configId}:`, error);
        }
      }

      if (successCount > 0) {
        toast({
          title: "Bulk Update Success",
          description: `Đã ${action} ${successCount} cấu hình`,
          variant: "default",
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Bulk Update Warning",
          description: `Lỗi khi cập nhật ${errorCount} cấu hình`,
          variant: "destructive",
        });
      }

      setSelectedConfigIds(new Set());
      refreshConfigs();
    } catch (error) {
      toast({
        title: "Bulk Operation Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleBulkDelete = async () => {
    if (selectedConfigIds.size === 0) return;

    // Check for protected configs
    const protectedConfigs = Array.from(selectedConfigIds).filter((id) => {
      const config = configs.find((c) => c.id === id);
      return config && isConfigProtected(config);
    });

    if (protectedConfigs.length > 0) {
      toast({
        title: "Cannot Delete Protected Configs",
        description: "Some selected configs are protected from deletion",
        variant: "destructive",
      });
      return;
    }

    const count = selectedConfigIds.size;
    if (!confirm(`Xóa ${count} cấu hình? Hành động này không thể hoàn tác.`))
      return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const configId of selectedConfigIds) {
        try {
          const config = configs.find((c) => c.id === configId);
          if (config) {
            await configService.deleteConfig(config.key);
            successCount++;
          }
        } catch (error) {
          errorCount++;
          console.error(`Failed to delete config ${configId}:`, error);
        }
      }

      if (successCount > 0) {
        toast({
          title: "Bulk Delete Success",
          description: `Đã xóa ${successCount} cấu hình`,
          variant: "default",
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Bulk Delete Warning",
          description: `Lỗi khi xóa ${errorCount} cấu hình`,
          variant: "destructive",
        });
      }

      setSelectedConfigIds(new Set());
      refreshConfigs();
    } catch (error) {
      toast({
        title: "Bulk Delete Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const currentCategory = categories.find((c) => c.id === selectedCategory);

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 max-w-full">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2 break-words">
            <Settings className="h-6 w-6 md:h-8 md:w-8 flex-shrink-0" />
            Application Configuration
          </h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">
            Manage database-stored configuration values to replace hardcoded
            settings
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
          {selectedCategory === "ai" && (
            <Button
              variant="default"
              onClick={() => setAiProviderDialogOpen(true)}
            >
              <Brain className="h-4 w-4 mr-2" />
              Quản lý AI Providers
            </Button>
          )}
          <Button
            variant="outline"
            onClick={checkMigrationStatus}
            disabled={loading || migrating}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${migrating ? "animate-spin" : ""}`}
            />
            Check Migration
          </Button>
          <Button variant="outline" onClick={refreshConfigs} disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={refreshConfigs} disabled={loading}>
            <Database className="h-4 w-4 mr-2" />
            Reload
          </Button>
        </div>
      </div>

      <Alert>
        <Database className="h-4 w-4" />
        <AlertDescription>
          These configurations are stored in the database and cached for
          performance. Changes take effect immediately but may require cache
          refresh for some components.
        </AlertDescription>
      </Alert>

      {/* Filter & Bulk Actions Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        {/* Filter Buttons */}
        <div className="flex gap-2">
          <Button
            variant={filterType === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("all")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            All (
            {
              configs.filter(
                (c) =>
                  selectedCategory === "all" || c.category === selectedCategory,
              ).length
            }
            )
          </Button>
          <Button
            variant={filterType === "active" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("active")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            Public (
            {
              configs.filter(
                (c) =>
                  (selectedCategory === "all" ||
                    c.category === selectedCategory) &&
                  c.is_public,
              ).length
            }
            )
          </Button>
          <Button
            variant={filterType === "inactive" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("inactive")}
            className="min-h-[44px] md:min-h-[40px]"
          >
            Private (
            {
              configs.filter(
                (c) =>
                  (selectedCategory === "all" ||
                    c.category === selectedCategory) &&
                  !c.is_public,
              ).length
            }
            )
          </Button>
        </div>

        {/* Bulk Actions */}
        {selectedConfigIds.size > 0 && (
          <div className="flex gap-2">
            <Button
              onClick={() => handleBulkTogglePublic(true)}
              variant="outline"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Public {selectedConfigIds.size} mục
            </Button>
            <Button
              onClick={() => handleBulkTogglePublic(false)}
              variant="outline"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Private {selectedConfigIds.size} mục
            </Button>
            <Button
              onClick={handleBulkDelete}
              variant="destructive"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Xóa {selectedConfigIds.size} mục
            </Button>
          </div>
        )}
      </div>

      {/* Select All Toolbar */}
      {filteredConfigs.length > 0 && (
        <div className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            checked={
              selectedConfigIds.size === filteredConfigs.length &&
              filteredConfigs.length > 0
            }
            onChange={handleSelectAll}
            className="h-4 w-4 rounded border-gray-300"
            aria-label="Chọn tất cả configs"
          />
          <span className="text-muted-foreground">
            {selectedConfigIds.size > 0
              ? `Đã chọn ${selectedConfigIds.size} / ${filteredConfigs.length}`
              : "Chọn tất cả"}
          </span>
        </div>
      )}

      <div className="space-y-4">
        {/* Category Filter Dropdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Database className="h-5 w-5" />
              Configuration Categories
            </CardTitle>
            <CardDescription>
              Select a category to manage its configurations. Each category
              contains specific settings for different parts of the system.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              value={selectedCategory}
              onValueChange={setSelectedCategory}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {currentCategory && (
                    <div className="flex items-center gap-2">
                      <span>{currentCategory.icon}</span>
                      <span>{currentCategory.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {currentCategory.expectedConfigs}
                      </Badge>
                    </div>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <div className="flex items-center gap-2">
                      <span>{category.icon}</span>
                      <span>{category.name}</span>
                      <Badge variant="outline" className="text-xs ml-2">
                        {category.expectedConfigs}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Legacy tabs for quick access */}
        <Tabs
          value={selectedCategory}
          onValueChange={setSelectedCategory}
          className="w-full"
        >
          <div className="overflow-x-auto">
            <TabsList className="grid grid-cols-4 lg:grid-cols-9 w-full min-w-max">
              {categories.map((category) => (
                <TabsTrigger
                  key={category.id}
                  value={category.id}
                  className="text-xs whitespace-nowrap px-2"
                >
                  <span className="mr-1">{category.icon}</span>
                  <span className="hidden sm:inline text-xs">
                    {category.name.split(" ")[0]}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {categories.map((category) => (
            <TabsContent
              key={category.id}
              value={category.id}
              className="space-y-4"
            >
              <Card className="w-full overflow-hidden">
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    <span className="flex-shrink-0">{category.icon}</span>
                    <span className="min-w-0 break-words">{category.name}</span>
                    <Badge variant="outline" className="text-xs flex-shrink-0">
                      {category.expectedConfigs}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="space-y-1">
                    <div>{category.description}</div>
                    <div className="text-xs text-muted-foreground">
                      💡 {category.note}
                    </div>
                  </CardDescription>
                </CardHeader>
                <CardContent className="overflow-hidden">
                  {loading ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="animate-pulse">
                          <div className="h-4 bg-muted rounded w-1/3 mb-2"></div>
                          <div className="h-10 bg-muted rounded"></div>
                        </div>
                      ))}
                    </div>
                  ) : filteredConfigs.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>
                        No configurations found for this category and filter
                      </p>
                      <p className="text-sm">
                        Try changing the filter or category
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {filteredConfigs.map((config) => (
                        <div key={config.key} className="space-y-2 min-w-0">
                          <div className="flex items-start gap-3">
                            {/* Bulk Selection Checkbox */}
                            <input
                              type="checkbox"
                              checked={selectedConfigIds.has(config.id)}
                              onChange={() => handleSelectConfig(config.id)}
                              disabled={isConfigProtected(config)}
                              className={`mt-1 h-4 w-4 rounded border-gray-300 flex-shrink-0 ${
                                isConfigProtected(config)
                                  ? "opacity-50 cursor-not-allowed"
                                  : "cursor-pointer"
                              }`}
                              aria-label={`Select ${config.key}`}
                            />

                            {/* Config Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Label className="text-sm font-medium break-all min-w-0">
                                  {config.key}
                                </Label>
                                <Badge
                                  variant="secondary"
                                  className="text-xs flex-shrink-0"
                                >
                                  {config.data_type}
                                </Badge>
                                {config.is_public && (
                                  <Badge
                                    variant="outline"
                                    className="text-xs flex-shrink-0"
                                  >
                                    Public
                                  </Badge>
                                )}
                                {isConfigProtected(config) && (
                                  <Badge
                                    variant="destructive"
                                    className="text-xs flex-shrink-0"
                                  >
                                    Protected
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          {config.description && (
                            <p className="text-sm text-muted-foreground break-words">
                              {config.description}
                            </p>
                          )}
                          <div className="min-w-0">
                            {renderConfigValue(config)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* AI Provider Management Dialog */}
      <AIProviderManagement
        open={aiProviderDialogOpen}
        onOpenChange={setAiProviderDialogOpen}
      />
    </div>
  );
}
