/**
 * AI Provider Manager Component
 * Quản lý nhiều AI providers (Gemini, OpenAI, Claude...)
 */

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Settings, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { AIConfigService, AIProvider } from '@/services/aiConfigService';
import { toast } from 'sonner';

interface AIProviderManagerProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AIProviderManager({
  trigger,
  open,
  onOpenChange,
}: AIProviderManagerProps) {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [activeProviderId, setActiveProviderId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(null);

  // Load providers on mount
  useEffect(() => {
    if (open) {
      loadProviders();
    }
  }, [open]);

  const loadProviders = async () => {
    setIsLoading(true);
    console.log('🔄 Starting to load AI providers...');

    try {
      // Add timeout to prevent infinite loading
      const timeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout loading providers')), 10000)
      );

      const loadPromise = AIConfigService.getProvidersList();
      const providersList = await Promise.race([loadPromise, timeout]) as AIProvider[];

      console.log('📋 Loaded providers from database:', providersList);
      console.log('📊 Providers count:', providersList?.length || 0);

      // Check if providers were synced and need saving
      const hasApiKeys = providersList.some(p => p.apiKey && p.apiKey !== '');
      if (hasApiKeys && providersList.length > 0) {
        console.log('💾 Providers have API keys, saving to persist sync...');
        await AIConfigService.saveProvidersList(providersList);
      }

      setProviders(providersList || []);

      const activeProvider = await AIConfigService.getActiveProvider();
      console.log('🎯 Active provider:', activeProvider);
      setActiveProviderId(activeProvider?.id || '');
    } catch (error) {
      console.error('❌ Failed to load AI providers:', error);
      toast.error(`Failed to load AI providers: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setProviders([]);
      setActiveProviderId('');
    } finally {
      console.log('✅ Loading complete, setting isLoading = false');
      setIsLoading(false);
    }
  };

  const handleSaveProviders = async () => {
    try {
      await AIConfigService.saveProvidersList(providers);
      
      if (activeProviderId) {
        await AIConfigService.setActiveProvider(activeProviderId);
      }

      toast.success('AI providers saved successfully!');
      onOpenChange?.(false);
    } catch (error) {
      console.error('Failed to save providers:', error);
      toast.error('Failed to save AI providers');
    }
  };

  const handleAddProvider = () => {
    const newProvider: AIProvider = {
      id: `provider-${Date.now()}`,
      name: 'New Provider',
      provider: 'google',
      model: 'gemini-2.5-flash',
      apiKey: '',
      enabled: false,
    };
    setProviders([...providers, newProvider]);
    setEditingProvider(newProvider);
  };

  const handleDeleteProvider = (providerId: string) => {
    setProviders(providers.filter(p => p.id !== providerId));
    if (activeProviderId === providerId) {
      setActiveProviderId('');
    }
  };

  const handleToggleProvider = (providerId: string, enabled: boolean) => {
    setProviders(
      providers.map(p =>
        p.id === providerId ? { ...p, enabled } : p
      )
    );
  };

  const handleUpdateProvider = (providerId: string, updates: Partial<AIProvider>) => {
    setProviders(
      providers.map(p =>
        p.id === providerId ? { ...p, ...updates } : p
      )
    );
  };

  const defaultTrigger = (
    <Button variant="outline" size="sm">
      <Settings className="w-4 h-4 mr-2" />
      Manage AI Providers
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger || defaultTrigger}</DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-500" />
            AI Provider Management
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
                  {providers
                    .filter(p => p.enabled)
                    .map(provider => (
                      <SelectItem key={provider.id} value={provider.id}>
                        {provider.name} ({provider.provider})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Separator />

          {/* Providers List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Available Providers</h3>
              <Button variant="outline" size="sm" onClick={handleAddProvider}>
                <Plus className="w-4 h-4 mr-2" />
                Add Provider
              </Button>
            </div>

            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading providers...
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
                        toast.success('Initialized 9 AI providers successfully!');
                      } catch (error) {
                        console.error('Failed to initialize providers:', error);
                        toast.error('Failed to initialize providers. Please check permissions.');
                      }
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Initialize Default Providers
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleAddProvider}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Custom Provider
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {providers.map(provider => (
                  <Card key={provider.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-sm">{provider.name}</CardTitle>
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
                            onClick={() => handleDeleteProvider(provider.id)}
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
                                provider: value as 'google' | 'openai' | 'anthropic',
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="google">Google (Gemini)</SelectItem>
                              <SelectItem value="openai">OpenAI (GPT)</SelectItem>
                              <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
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
                          value={provider.apiKey || ''}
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
            <Button variant="outline" onClick={() => onOpenChange?.(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveProviders}>
              Save Configuration
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
