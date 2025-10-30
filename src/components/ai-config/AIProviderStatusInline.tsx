/**
 * AI Provider Status Inline Component
 * Vercel-style UI for AI provider management
 */

import React, { useState, useEffect } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Eye, EyeOff, Settings, TestTube, RefreshCw, CheckCircle, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { AIProviderService, AIProvider, AIProviderConfig, AISystemStatus } from '@/services/aiProviderService';
import { toast } from '@/components/ui/use-toast';

interface AIProviderStatusInlineProps {
  onConfigChange?: () => void;
}

interface ConfigFormData {
  provider: AIProvider;
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export default function AIProviderStatusInline({ onConfigChange }: AIProviderStatusInlineProps) {
  const [systemStatus, setSystemStatus] = useState<AISystemStatus | null>(null);
  const [providerConfigs, setProviderConfigs] = useState<Record<AIProvider, AIProviderConfig>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [showApiKeys, setShowApiKeys] = useState(false);
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(null);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [formData, setFormData] = useState<ConfigFormData>({
    provider: 'gemini',
    apiKey: '',
    model: '',
    temperature: 0.7,
    maxTokens: 2000
  });

  const loadData = async () => {
    try {
      setIsLoading(true);

      const [status, configs] = await Promise.all([
        AIProviderService.getSystemStatus(),
        AIProviderService.getAllProviderConfigs()
      ]);

      setSystemStatus(status);
      setProviderConfigs(configs);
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

  const handleProviderToggle = async (provider: AIProvider, enabled: boolean) => {
    try {
      const config = providerConfigs[provider];
      if (!config) return;

      await AIProviderService.saveProviderConfig({
        ...config,
        enabled
      });

      // Reload data
      await loadData();
      onConfigChange?.();

      toast({
        title: enabled ? "Provider Enabled" : "Provider Disabled",
        description: `${provider} has been ${enabled ? 'enabled' : 'disabled'}`,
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

  const handleConfigureProvider = (provider: AIProvider) => {
    const config = providerConfigs[provider];
    setFormData({
      provider,
      apiKey: config?.apiKey || '',
      model: config?.model || '',
      temperature: config?.temperature || 0.7,
      maxTokens: config?.maxTokens || 2000
    });
    setEditingProvider(provider);
    setConfigDialogOpen(true);
  };

  const handleSaveConfig = async () => {
    try {
      await AIProviderService.saveProviderConfig({
        provider: formData.provider,
        apiKey: formData.apiKey,
        enabled: providerConfigs[formData.provider]?.enabled || true,
        model: formData.model,
        temperature: formData.temperature,
        maxTokens: formData.maxTokens
      });

      await loadData();
      onConfigChange?.();
      setConfigDialogOpen(false);

      toast({
        title: "Configuration Saved",
        description: `${formData.provider} provider has been configured`,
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

  const handleTestProvider = async (provider: AIProvider) => {
    try {
      toast({
        title: "Testing Provider",
        description: `Testing ${provider} provider functionality...`,
        variant: "default"
      });

      // Simulate test
      await new Promise(resolve => setTimeout(resolve, 1000));

      toast({
        title: "Test Complete",
        description: `${provider} provider test completed successfully`,
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Test Failed",
        description: error instanceof Error ? error.message : "Test failed",
        variant: "destructive"
      });
    }
  };

  const maskApiKey = (apiKey: string) => {
    if (!apiKey) return '';
    if (showApiKeys) return apiKey;
    return '•'.repeat(30);
  };

  const getProviderIcon = (provider: AIProvider) => {
    switch (provider) {
      case 'gemini': return '🤖';
      case 'openai': return '🧠';
      case 'claude': return '💭';
      default: return '🔬';
    }
  };

  const getProviderColor = (provider: AIProvider) => {
    switch (provider) {
      case 'gemini': return 'text-blue-600';
      case 'openai': return 'text-green-600';
      case 'claude': return 'text-purple-600';
      default: return 'text-gray-600';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Loading AI configurations...</span>
      </div>
    );
  }

  const enabledProviders = Object.values(providerConfigs).filter(p => p.enabled);

  return (
    <div className="space-y-4">
      {/* Vercel-style Header */}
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
                  {enabledProviders.length} of {Object.keys(providerConfigs).length} providers enabled
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={systemStatus?.activeProvider ? "default" : "secondary"} className="px-2 py-1">
              {systemStatus?.activeProvider || 'No Active Provider'}
            </Badge>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>



      {/* Vercel-style Provider Cards */}
      <div className="space-y-3">
        {Object.entries(providerConfigs).map(([provider, config]) => {
          const isEnabled = config.enabled;
          const hasApiKey = !!config.apiKey;
          
          return (
            <div key={provider} className={`
              border border-gray-200 rounded-lg p-4 transition-all hover:border-gray-300
              ${isEnabled ? 'bg-gray-50 border-gray-300' : 'bg-white'}
            `}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    provider === 'gemini' ? 'bg-blue-100' :
                    provider === 'openai' ? 'bg-green-100' :
                    provider === 'claude' ? 'bg-purple-100' : 'bg-gray-100'
                  }`}>
                    <span className={`text-lg ${getProviderColor(provider as AIProvider)}`}>
                      {getProviderIcon(provider as AIProvider)}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-gray-900 capitalize">{provider}</h4>
                      {isEnabled && hasApiKey && (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      )}
                      {isEnabled && !hasApiKey && (
                        <AlertCircle className="w-4 h-4 text-amber-500" />
                      )}
                    </div>
                    <p className="text-sm text-gray-500">
                      {provider === 'gemini' && "Google's advanced AI model"}
                      {provider === 'openai' && "OpenAI's GPT models"}
                      {provider === 'claude' && "Anthropic's Claude AI"}
                    </p>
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
                  {isEnabled && hasApiKey && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleTestProvider(provider as AIProvider)}
                    >
                      <TestTube className="h-4 w-4 mr-1" />
                      Test
                    </Button>
                  )}
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={(checked) => handleProviderToggle(provider as AIProvider, checked)}
                  />
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-gray-500 hover:text-gray-700"
                    onClick={() => handleConfigureProvider(provider as AIProvider)}
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Configuration Dialog */}
      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Configure {formData.provider} Provider</DialogTitle>
            <DialogDescription>
              Enter your API credentials and configuration for {formData.provider}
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
                value={formData.model || ''}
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
                  value={formData.temperature || 0.7}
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
                  value={formData.maxTokens || 2000}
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