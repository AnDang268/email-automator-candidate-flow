/**
 * 🔧 Application Configuration Management Page
 * 
 * Admin interface for managing database-stored configurations
 * Replaces hardcoded values with configurable database settings
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Settings, Save, RefreshCw, Eye, EyeOff, Database, Brain } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { configService } from '@/services/configService';
import { AIProviderManagement } from '@/components/AIProviderManagement';

interface ConfigItem {
  id: string;
  key: string;
  value: string | null;
  description: string | null;
  category: string;
  data_type: 'string' | 'number' | 'boolean' | 'json';
  is_public: boolean;
  is_encrypted: boolean;
}

// Configuration categories with expected config counts and descriptions
const categories = [
  { 
    id: 'ai', 
    name: 'AI/ML Providers', 
    icon: '🤖',
    description: 'AI provider configurations (Gemini, OpenAI, etc.)',
    expectedConfigs: '8-12 configs',
    note: 'API keys, endpoints, models, parameters'
  },
  { 
    id: 'database', 
    name: 'Database Settings', 
    icon: '💾',
    description: 'Database connection and performance settings',
    expectedConfigs: '4-6 configs',
    note: 'Timeouts, pools, connections'
  },
  { 
    id: 'supabase', 
    name: 'Supabase Configuration', 
    icon: '🗄️',
    description: 'Supabase project settings and API keys',
    expectedConfigs: '6-8 configs', 
    note: 'Project URL, keys, auth, realtime'
  },
  { 
    id: 'email', 
    name: 'Email & SMTP', 
    icon: '📧',
    description: 'Email service configurations (SendGrid, Gmail SMTP)',
    expectedConfigs: '6-8 configs',
    note: 'SMTP settings, API keys, templates'
  },
  { 
    id: 'ui', 
    name: 'User Interface', 
    icon: '🎨',
    description: 'UI appearance and sidebar settings',
    expectedConfigs: '4-6 configs',
    note: 'Theme, sidebar, cookies, layout'
  },
  { 
    id: 'excel', 
    name: 'File Processing', 
    icon: '📊',
    description: 'Excel/CSV import and export settings',
    expectedConfigs: '5-7 configs',
    note: 'File limits, formats, validation'
  },
  { 
    id: 'security', 
    name: 'Security Settings', 
    icon: '🔒',
    description: 'Authentication and access control',
    expectedConfigs: '4-6 configs',
    note: 'Sessions, passwords, encryption'
  },
  { 
    id: 'webhook', 
    name: 'External APIs', 
    icon: '🔗',
    description: 'N8N webhooks and third-party integrations',
    expectedConfigs: '3-5 configs',
    note: 'Webhook URLs, timeouts, retries'
  },
  { 
    id: 'general', 
    name: 'System Settings', 
    icon: '⚙️',
    description: 'Application-wide system configurations',
    expectedConfigs: '4-6 configs',
    note: 'Debug, logging, maintenance'
  }
];

export default function AppConfigPage() {
  const [configs, setConfigs] = useState<ConfigItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('ui');
  const [editingConfig, setEditingConfig] = useState<string | null>(null);
  const [showValues, setShowValues] = useState<Record<string, boolean>>({});
  const [configSummary, setConfigSummary] = useState<Record<string, any>>({});
  const [migrating, setMigrating] = useState(false);
  const [aiProviderDialogOpen, setAiProviderDialogOpen] = useState(false);
  const { toast } = useToast();

  // Load configurations
  const loadConfigs = async () => {
    setLoading(true);
    try {
      const configs = await configService.getConfigsByCategory(selectedCategory);
      const configItems: ConfigItem[] = configs.map(config => ({
        id: config.key,
        key: config.key,
        value: config.value || config.encrypted_value,
        description: config.description,
        category: config.category,
        data_type: config.data_type,
        is_public: config.is_public,
        is_encrypted: config.is_encrypted,
      }));
      setConfigs(configItems);
    } catch (error) {
      toast({
        title: 'Error Loading Configurations',
        description: error instanceof Error ? error.message : 'Failed to load configurations',
        variant: 'destructive',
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
          encrypted: configs.filter(c => c.is_encrypted).length,
          public: configs.filter(c => c.is_public).length
        };
      }
      setConfigSummary(summary);
    } catch (error) {
      console.error('Failed to load config summary:', error);
    }
  };

  // Check migration status
  const checkMigrationStatus = async () => {
    setMigrating(true);
    try {
      const needsMigration = await configService.needsMigration();
      if (needsMigration) {
        toast({
          title: 'Migration Needed',
          description: 'Old configuration tables detected. Please run migration script.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Migration Status',
          description: 'All configurations have been migrated successfully.',
        });
      }
      await loadConfigs();
      await loadConfigSummary();
    } catch (error) {
      toast({
        title: 'Migration Check Failed',
        description: error instanceof Error ? error.message : 'Failed to check migration status',
        variant: 'destructive',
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
      const isEncrypted = key.toLowerCase().includes('password') || 
                         key.toLowerCase().includes('secret') || 
                         key.toLowerCase().includes('key');
      
      await configService.setConfig(key, value, {
        category: selectedCategory,
        data_type: dataType as any,
        description: `Configuration for ${key}`,
        is_encrypted: isEncrypted,
        is_public: false
      });
      
      toast({
        title: 'Configuration Updated',
        description: `Successfully updated ${key}`,
      });
      
      setEditingConfig(null);
      await loadConfigs();
    } catch (error) {
      toast({
        title: 'Error Saving Configuration',
        description: error instanceof Error ? error.message : 'Failed to save configuration',
        variant: 'destructive',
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
        title: 'Configurations Refreshed',
        description: 'All configurations have been reloaded',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to refresh configurations',
        variant: 'destructive',
      });
    }
  };

  // Toggle value visibility
  const toggleValueVisibility = (key: string) => {
    setShowValues(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Render config value based on type
  const renderConfigValue = (config: ConfigItem) => {
    const isEditing = editingConfig === config.key;
    const isVisible = showValues[config.key];
    
    if (!isEditing) {
      let displayValue = config.value || '';
      
      // Mask sensitive values
      if (!isVisible && (config.key.toLowerCase().includes('key') || 
                        config.key.toLowerCase().includes('secret') || 
                        config.key.toLowerCase().includes('password'))) {
        displayValue = '••••••••';
      }
      
      return (
        <div className="flex items-center gap-2">
          <code className="bg-muted px-2 py-1 rounded text-sm flex-1">
            {displayValue}
          </code>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggleValueVisibility(config.key)}
          >
            {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditingConfig(config.key)}
          >
            Edit
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {config.data_type === 'boolean' ? (
          <Switch
            checked={config.value === 'true'}
            onCheckedChange={(checked) => {
              const newValue = checked.toString();
              saveConfig(config.key, newValue, config.data_type);
            }}
          />
        ) : config.data_type === 'json' ? (
          <Textarea
            defaultValue={config.value || ''}
            placeholder="Enter JSON value"
            onBlur={(e) => {
              try {
                JSON.parse(e.target.value);
                saveConfig(config.key, e.target.value, config.data_type);
              } catch (error) {
                toast({
                  title: 'Invalid JSON',
                  description: 'Please enter valid JSON',
                  variant: 'destructive',
                });
              }
            }}
          />
        ) : (
          <div className="flex gap-2">
            <Input
              type={config.data_type === 'number' ? 'number' : 'text'}
              defaultValue={config.value || ''}
              placeholder={`Enter ${config.data_type} value`}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  saveConfig(config.key, e.currentTarget.value, config.data_type);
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

  const currentCategory = categories.find(c => c.id === selectedCategory);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Settings className="h-8 w-8" />
            Application Configuration
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage database-stored configuration values to replace hardcoded settings
          </p>
        </div>
        <div className="flex gap-2">
          {selectedCategory === 'ai' && (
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
            <RefreshCw className={`h-4 w-4 mr-2 ${migrating ? 'animate-spin' : ''}`} />
            Check Migration
          </Button>
          <Button
            variant="outline"
            onClick={refreshConfigs}
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={refreshConfigs}
            disabled={loading}
          >
            <Database className="h-4 w-4 mr-2" />
            Reload
          </Button>
        </div>
      </div>

      <Alert>
        <Database className="h-4 w-4" />
        <AlertDescription>
          These configurations are stored in the database and cached for performance. 
          Changes take effect immediately but may require cache refresh for some components.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        {/* Category Filter Dropdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Database className="h-5 w-5" />
              Configuration Categories
            </CardTitle>
            <CardDescription>
              Select a category to manage its configurations. Each category contains specific settings for different parts of the system.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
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
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="grid grid-cols-4 lg:grid-cols-9 w-full">
            {categories.map((category) => (
              <TabsTrigger key={category.id} value={category.id} className="text-xs">
                <span className="mr-1">{category.icon}</span>
                <span className="hidden sm:inline text-xs">{category.name.split(' ')[0]}</span>
              </TabsTrigger>
            ))}
          </TabsList>

        {categories.map((category) => (
          <TabsContent key={category.id} value={category.id} className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span>{category.icon}</span>
                  {category.name}
                  <Badge variant="outline" className="text-xs">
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
              <CardContent>
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="animate-pulse">
                        <div className="h-4 bg-muted rounded w-1/3 mb-2"></div>
                        <div className="h-10 bg-muted rounded"></div>
                      </div>
                    ))}
                  </div>
                ) : configs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No configurations found for this category</p>
                    <p className="text-sm">Configurations will be created when first accessed</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {configs.map((config) => (
                      <div key={config.key} className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Label className="text-sm font-medium">{config.key}</Label>
                          <Badge variant="secondary" className="text-xs">
                            {config.data_type}
                          </Badge>
                          {config.is_public && (
                            <Badge variant="outline" className="text-xs">
                              Public
                            </Badge>
                          )}
                        </div>
                        {config.description && (
                          <p className="text-sm text-muted-foreground">
                            {config.description}
                          </p>
                        )}
                        {renderConfigValue(config)}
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