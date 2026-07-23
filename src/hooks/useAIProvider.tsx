/**
 * 🤖 useAIProvider Hook
 *
 * React hook for managing AI provider state and operations
 */

import { useState, useEffect, useCallback } from "react";
import {
  AIProviderService,
  AIProvider,
  AIProviderConfig,
  AISystemStatus,
} from "@/services/aiProviderService";
import { useToast } from "@/hooks/use-toast";

interface UseAIProviderReturn {
  // State
  activeProvider: AIProvider | null;
  systemStatus: AISystemStatus | null;
  isLoading: boolean;
  isAvailable: boolean;

  // Providers
  enabledProviders: AIProvider[];
  availableProviders: AIProvider[];

  // Operations
  switchProvider: (provider: AIProvider) => Promise<void>;
  testProvider: (
    provider: AIProvider,
  ) => Promise<{ success: boolean; message: string }>;
  refreshStatus: () => Promise<void>;

  // Configuration
  getProviderConfig: (provider: AIProvider) => Promise<AIProviderConfig | null>;
  saveProviderConfig: (config: AIProviderConfig) => Promise<void>;

  // Usage logging
  logUsage: (params: {
    feature: string;
    tokensUsed?: number;
    costUsd?: number;
    durationMs?: number;
    success?: boolean;
    errorMessage?: string;
    metadata?: Record<string, any>;
  }) => Promise<void>;
}

export const useAIProvider = (): UseAIProviderReturn => {
  const [systemStatus, setSystemStatus] = useState<AISystemStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Load AI system status
  const refreshStatus = useCallback(async () => {
    setIsLoading(true);
    try {
      const status = await AIProviderService.getSystemStatus();
      setSystemStatus(status);
    } catch (error) {
      console.error("❌ Failed to load AI system status:", error);
      setSystemStatus(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Switch active AI provider
  const switchProvider = useCallback(
    async (provider: AIProvider) => {
      try {
        await AIProviderService.switchActiveProvider(provider);
        await refreshStatus();

        toast({
          title: "AI Provider Switched",
          description: `Successfully switched to ${provider.toUpperCase()}`,
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to switch provider";
        toast({
          title: "Switch Failed",
          description: message,
          variant: "destructive",
        });
        throw error;
      }
    },
    [refreshStatus, toast],
  );

  // Test AI provider
  const testProvider = useCallback(async (provider: AIProvider) => {
    return await AIProviderService.testProvider(provider);
  }, []);

  // Get provider configuration
  const getProviderConfig = useCallback(async (provider: AIProvider) => {
    return await AIProviderService.getProviderConfig(provider);
  }, []);

  // Save provider configuration
  const saveProviderConfig = useCallback(
    async (config: AIProviderConfig) => {
      try {
        await AIProviderService.saveProviderConfig(config);
        await refreshStatus();

        toast({
          title: "Configuration Saved",
          description: `${config.provider.toUpperCase()} configuration saved successfully`,
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to save configuration";
        toast({
          title: "Save Failed",
          description: message,
          variant: "destructive",
        });
        throw error;
      }
    },
    [refreshStatus, toast],
  );

  // Log AI usage
  const logUsage = useCallback(
    async (params: {
      feature: string;
      tokensUsed?: number;
      costUsd?: number;
      durationMs?: number;
      success?: boolean;
      errorMessage?: string;
      metadata?: Record<string, any>;
    }) => {
      if (!systemStatus?.activeProvider) {
        console.warn("⚠️ No active AI provider for usage logging");
        return;
      }

      try {
        await AIProviderService.logUsage({
          provider: systemStatus.activeProvider,
          ...params,
        });
      } catch (error) {
        console.error("❌ Failed to log AI usage:", error);
        // Don't throw - usage logging failures shouldn't break functionality
      }
    },
    [systemStatus?.activeProvider],
  );

  // Load status on mount
  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  return {
    // State
    activeProvider: systemStatus?.activeProvider || null,
    systemStatus,
    isLoading,
    isAvailable: systemStatus
      ? systemStatus.enabledProviders.length > 0 &&
        systemStatus.activeProvider !== null
      : false,

    // Providers
    enabledProviders: systemStatus?.enabledProviders || [],
    availableProviders: systemStatus?.availableProviders || [],

    // Operations
    switchProvider,
    testProvider,
    refreshStatus,

    // Configuration
    getProviderConfig,
    saveProviderConfig,

    // Usage logging
    logUsage,
  };
};
