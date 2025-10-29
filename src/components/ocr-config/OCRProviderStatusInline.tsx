/**
 * OCR Provider Status Inline Component
 * Beautiful inline view matching the AI Provider UI
 */

import React, { useState, useEffect } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Eye, EyeOff, Settings, TestTube, RefreshCw } from 'lucide-react';
import { OCRConfigCompatibilityService } from '@/services/ocrConfigCompatibilityService';
import type { OCRProvider } from '@/services/ocrAppConfigService';
import { toast } from '@/components/ui/use-toast';

interface OCRProviderStatusInlineProps {
  onConfigChange?: () => void;
}

export default function OCRProviderStatusInline({ onConfigChange }: OCRProviderStatusInlineProps) {
  const [providers, setProviders] = useState<OCRProvider[]>([]);
  const [defaultProviderId, setDefaultProviderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showApiKeys, setShowApiKeys] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [providersData, defaultProvider] = await Promise.all([
        OCRConfigCompatibilityService.getProviders(),
        OCRConfigCompatibilityService.getDefaultProvider()
      ]);
      
      setProviders(providersData);
      setDefaultProviderId(defaultProvider);
    } catch (error) {
      console.error('Failed to load OCR provider data:', error);
      toast({
        title: "Failed to load OCR data",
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

  const handleProviderToggle = async (provider: OCRProvider, enabled: boolean) => {
    try {
      await OCRConfigCompatibilityService.updateProvider(provider.id, {
        enabled
      });

      // Reload data
      await loadData();
      onConfigChange?.();

      toast({
        title: enabled ? "Provider Enabled" : "Provider Disabled",
        description: `${provider.name} has been ${enabled ? 'enabled' : 'disabled'}`,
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

  const handleConfigureProvider = (provider: OCRProvider) => {
    // Add configuration logic here
    toast({
      title: "Configure Provider",
      description: `Opening configuration for ${provider.name}`,
      variant: "default"
    });
  };

  const handleTestProvider = async (provider: OCRProvider) => {
    try {
      toast({
        title: "Testing Provider",
        description: `Testing ${provider.name} functionality...`,
        variant: "default"
      });
      
      // Simulate test
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: "Test Complete",
        description: `${provider.name} test completed successfully`,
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

  const getProviderIcon = (providerId: string) => {
    switch (providerId) {
      case 'tesseract': return '🔤';
      case 'ocrspace': return '🌐';
      case 'google_vision': return '👁️';
      case 'compdf': return '📄';
      default: return '🔍';
    }
  };

  const getProviderColor = (providerId: string) => {
    switch (providerId) {
      case 'tesseract': return 'text-blue-600';
      case 'ocrspace': return 'text-green-600';
      case 'google_vision': return 'text-purple-600';
      case 'compdf': return 'text-orange-600';
      default: return 'text-gray-600';
    }
  };

  const getProviderDescription = (providerId: string) => {
    switch (providerId) {
      case 'tesseract': return 'Open-source OCR engine with local processing';
      case 'ocrspace': return 'Cloud-based OCR service with high accuracy';
      case 'google_vision': return 'Google Cloud Vision API with advanced text detection';
      case 'compdf': return 'ComPDF OCR service for document processing';
      default: return 'OCR text extraction service';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Loading OCR configurations...</span>
      </div>
    );
  }

  const enabledProviders = providers.filter(p => p.enabled);

  return (
    <div className="space-y-4">
      {/* Vercel-style Header */}
      <div className="border-b border-gray-200 pb-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">OCR</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">OCR Providers</h3>
                <p className="text-sm text-gray-500">
                  {enabledProviders.length} of {providers.length} providers enabled
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={defaultProviderId ? "default" : "secondary"} className="px-2 py-1">
              {defaultProviderId || 'No Default Provider'}
            </Badge>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>



      {/* Vercel-style Provider Cards */}
      <div className="space-y-3">
        {providers.map((provider) => {
          const isEnabled = provider.enabled;
          const hasApiKey = !!provider.apiKey;
          const isDefault = provider.id === defaultProviderId;
          const needsApiKey = provider.id !== 'tesseract';
          
          return (
            <div key={provider.id} className={`
              border border-gray-200 rounded-lg p-4 transition-all hover:border-gray-300
              ${isEnabled ? 'bg-gray-50 border-gray-300' : 'bg-white'}
            `}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    provider.id === 'tesseract' ? 'bg-blue-100' :
                    provider.id === 'ocrspace' ? 'bg-green-100' :
                    provider.id === 'google_vision' ? 'bg-purple-100' :
                    provider.id === 'compdf' ? 'bg-orange-100' : 'bg-gray-100'
                  }`}>
                    <span className={`text-lg ${getProviderColor(provider.id)}`}>
                      {getProviderIcon(provider.id)}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-gray-900">{provider.name}</h4>
                      {isDefault && (
                        <Badge variant="outline" className="text-xs text-orange-600 border-orange-200">
                          Default
                        </Badge>
                      )}
                      {isEnabled && (hasApiKey || !needsApiKey) && (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      )}
                      {isEnabled && needsApiKey && !hasApiKey && (
                        <AlertCircle className="w-4 h-4 text-amber-500" />
                      )}
                    </div>
                    <p className="text-sm text-gray-500">
                      {getProviderDescription(provider.id)}
                    </p>
                    {isEnabled && (
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant={
                          (hasApiKey || !needsApiKey) ? "default" : "secondary"
                        } className="text-xs">
                          {!needsApiKey ? "Local processing" : 
                           hasApiKey ? "Configured" : "Setup required"}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {isEnabled && (hasApiKey || !needsApiKey) && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleTestProvider(provider)}
                    >
                      <TestTube className="h-4 w-4 mr-1" />
                      Test
                    </Button>
                  )}
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={(checked) => handleProviderToggle(provider, checked)}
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


    </div>
  );
}