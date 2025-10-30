/**
 * AI Provider Status Inline Component
 * Loads directly from database app_config.ai_providers_list
 * Supports 9+ providers from database
 */

import React, { useState, useEffect } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings, TestTube, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/use-toast';

interface AIProviderStatusInlineProps {
  onConfigChange?: () => void;
}

interface AIProviderFromDB {
  id: string;
  name: string;
  provider: string;
  model: string;
  apiKey: string;
  enabled: boolean;
  description?: string;
  endpoint?: string;
  maxTokens?: number;
  temperature?: number;
}

interface ConfigFormData {
  providerId: string;
  name: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

export default function AIProviderStatusInline({ onConfigChange }: AIProviderStatusInlineProps) {
  const [providers, setProviders] = useState<AIProviderFromDB[]>([]);
  const [activeProviderId, setActiveProviderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [formData, setFormData] = useState<ConfigFormData>({
    providerId: '',
    name: '',
    apiKey: '',
    model: '',
    temperature: 0.7,
    maxTokens: 2000
  });

  const loadData = async () => {
    try {
      setIsLoading(true);

      // Load ai_providers_list from app_config
      const { data: configData, error } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ai_providers_list')
        .maybeSingle();

      if (error) throw error;

      if (configData && configData.value) {
        // Parse JSON string to array
        const providersList = typeof configData.value === 'string'
          ? JSON.parse(configData.value)
          : configData.value;

        setProviders(Array.isArray(providersList) ? providersList : []);
      }

      // Load active provider
      const { data: activeData } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ai.active_provider')
        .maybeSingle();

      if (activeData?.value) {
        setActiveProviderId(activeData.value as string);
      }

    } catch (error) {
      console.error('Failed to load AI provider data:', error);
      toast({
        title: "Failed to load AI data",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleProviderToggle = async (providerId: string, enabled: boolean) => {
    try {
      // Update provider in array
      const updatedProviders = providers.map(p =>
        p.id === providerId ? { ...p, enabled } : p
      );

      // Save back to database
      const { error } = await supabase
        .from('app_config')
        .update({
          value: JSON.stringify(updatedProviders)
        })
        .eq('key', 'ai_providers_list');

      if (error) throw error;

      // Update local state
      setProviders(updatedProviders);
      onConfigChange?.();

      const provider = providers.find(p => p.id === providerId);
      toast({
        title: enabled ? "Provider Enabled" : "Provider Disabled",
        description: `${provider?.name} has been ${enabled ? 'enabled' : 'disabled'}`,
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Failed to update provider",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const handleRefresh = () => {
    loadData();
  };

  const handleConfigureProvider = (provider: AIProviderFromDB) => {
    setFormData({
      providerId: provider.id,
      name: provider.name,
      apiKey: provider.apiKey || '',
      model: provider.model || '',
      temperature: provider.temperature || 0.7,
      maxTokens: provider.maxTokens || 2000
    });
    setConfigDialogOpen(true);
  };

  const handleSaveConfig = async () => {
    try {
      // Update provider in array
      const updatedProviders = providers.map(p =>
        p.id === formData.providerId
          ? {
              ...p,
              apiKey: formData.apiKey,
              model: formData.model,
              temperature: formData.temperature,
              maxTokens: formData.maxTokens
            }
          : p
      );

      // Save to database
      const { error } = await supabase
        .from('app_config')
        .update({
          value: JSON.stringify(updatedProviders)
        })
        .eq('key', 'ai_providers_list');

      if (error) throw error;

      setProviders(updatedProviders);
      onConfigChange?.();
      setConfigDialogOpen(false);

      toast({
        title: "Configuration Saved",
        description: `${formData.name} has been configured`,
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Failed to save configuration",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const getProviderIcon = (providerType: string) => {
    const type = providerType.toLowerCase();
    if (type.includes('gemini') || type.includes('google')) return '🤖';
    if (type.includes('openai') || type.includes('gpt')) return '🧠';
    if (type.includes('claude') || type.includes('anthropic')) return '💭';
    return '🔬';
  };

  const getProviderColor = (providerType: string) => {
    const type = providerType.toLowerCase();
    if (type.includes('gemini') || type.includes('google')) return 'bg-blue-100 text-blue-600';
    if (type.includes('openai') || type.includes('gpt')) return 'bg-green-100 text-green-600';
    if (type.includes('claude') || type.includes('anthropic')) return 'bg-purple-100 text-purple-600';
    return 'bg-gray-100 text-gray-600';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Loading AI configurations...</span>
      </div>
    );
  }

  const enabledProviders = providers.filter(p => p.enabled);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="border-b border-gray-200 pb-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-black rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">AI</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">AI Providers</h3>
                <p className="text-sm text-gray-500">
                  {enabledProviders.length} of {providers.length} providers enabled
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={activeProviderId ? "default" : "secondary"} className="px-2 py-1">
              {activeProviderId || 'No Active Provider'}
            </Badge>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Provider Cards */}
      <div className="space-y-3">
        {providers.map((provider) => {
          const isEnabled = provider.enabled;
          const hasApiKey = !!provider.apiKey;

          return (
            <div key={provider.id} className={`
              border border-gray-200 rounded-lg p-4 transition-all hover:border-gray-300
              ${isEnabled ? 'bg-gray-50 border-gray-300' : 'bg-white'}
            `}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getProviderColor(provider.provider)}`}>
                    <span className="text-lg">
                      {getProviderIcon(provider.provider)}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-gray-900">{provider.name}</h4>
                      {isEnabled && hasApiKey && (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      )}
                      {isEnabled && !hasApiKey && (
                        <AlertCircle className="w-4 h-4 text-amber-500" />
                      )}
                    </div>
                    <p className="text-sm text-gray-500">{provider.model}</p>
                    {provider.description && (
                      <p className="text-xs text-gray-400 mt-1">{provider.description}</p>
                    )}
                    {isEnabled && (
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant={hasApiKey ? "default" : "secondary"} className="text-xs">
                          {hasApiKey ? "Configured" : "Setup required"}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={(checked) => handleProviderToggle(provider.id, checked)}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-500 hover:text-gray-700"
                    onClick={() => handleConfigureProvider(provider)}
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {providers.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>No AI providers found. Please initialize providers first.</p>
        </div>
      )}

      {/* Configuration Dialog */}
      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Configure {formData.name}</DialogTitle>
            <DialogDescription>
              Enter your API credentials and configuration
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="apiKey">API Key *</Label>
              <Input
                id="apiKey"
                type="password"
                placeholder="Enter API key"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                placeholder="e.g., gemini-1.5-pro, gpt-4"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="temperature">Temperature</Label>
                <Input
                  id="temperature"
                  type="number"
                  min="0"
                  max="2"
                  step="0.1"
                  value={formData.temperature}
                  onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxTokens">Max Tokens</Label>
                <Input
                  id="maxTokens"
                  type="number"
                  min="100"
                  max="10000"
                  step="100"
                  value={formData.maxTokens}
                  onChange={(e) => setFormData({ ...formData, maxTokens: parseInt(e.target.value) })}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfigDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveConfig}>
              Save Configuration
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
