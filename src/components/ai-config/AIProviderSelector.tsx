/**
 * 🤖 AI Provider Selector Component
 *
 * Quick provider switching component for headers/toolbars
 */

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Brain,
  ChevronDown,
  Settings,
  TestTube2,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { AIProvider } from "@/services/aiProviderService";
import { useAIProvider } from "@/hooks/useAIProvider";

interface AIProviderSelectorProps {
  showLabel?: boolean;
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
  onConfigureClick?: () => void;
}

const PROVIDER_INFO = {
  gemini: {
    name: "Gemini",
    icon: "🤖",
    color: "blue",
  },
  openai: {
    name: "OpenAI",
    icon: "🧠",
    color: "green",
  },
  claude: {
    name: "Claude",
    icon: "🎭",
    color: "purple",
  },
} as const;

export const AIProviderSelector: React.FC<AIProviderSelectorProps> = ({
  showLabel = true,
  variant = "outline",
  size = "default",
  onConfigureClick,
}) => {
  const {
    activeProvider,
    enabledProviders,
    systemStatus,
    isLoading,
    isAvailable,
    switchProvider,
    testProvider,
  } = useAIProvider();

  const [isSwitching, setIsSwitching] = useState(false);
  const [testingProvider, setTestingProvider] = useState<AIProvider | null>(
    null,
  );

  const handleSwitchProvider = async (provider: AIProvider) => {
    if (provider === activeProvider) return;

    setIsSwitching(true);
    try {
      await switchProvider(provider);
    } catch (error) {
      console.error("Failed to switch provider:", error);
    } finally {
      setIsSwitching(false);
    }
  };

  const handleTestProvider = async (
    provider: AIProvider,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();
    setTestingProvider(provider);
    try {
      await testProvider(provider);
    } catch (error) {
      console.error("Failed to test provider:", error);
    } finally {
      setTestingProvider(null);
    }
  };

  const getStatusIcon = () => {
    if (isLoading || isSwitching) {
      return <Loader2 className="h-4 w-4 animate-spin" />;
    }
    if (isAvailable) {
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    }
    return <AlertCircle className="h-4 w-4 text-orange-600" />;
  };

  const getProviderDisplay = () => {
    if (!activeProvider) return "No AI";
    const info = PROVIDER_INFO[activeProvider];
    return showLabel ? `${info.icon} ${info.name}` : info.icon;
  };

  if (enabledProviders.length === 0) {
    return (
      <Button
        variant={variant}
        size={size}
        onClick={onConfigureClick}
        className="gap-2"
      >
        <Brain className="h-4 w-4" />
        {showLabel && "Configure AI"}
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          disabled={isLoading || isSwitching}
          className="gap-2"
        >
          {getStatusIcon()}
          <span>{getProviderDisplay()}</span>
          <ChevronDown className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex items-center gap-2">
          <Brain className="h-4 w-4" />
          AI Providers
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        {enabledProviders.map((provider) => {
          const info = PROVIDER_INFO[provider];
          const isActive = provider === activeProvider;
          const isTesting = testingProvider === provider;

          return (
            <DropdownMenuItem
              key={provider}
              onClick={() => handleSwitchProvider(provider)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span>{info.icon}</span>
                <span>{info.name}</span>
                {isActive && (
                  <Badge variant="default" className="text-xs">
                    Active
                  </Badge>
                )}
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => handleTestProvider(provider, e)}
                disabled={isTesting}
                className="h-6 w-6 p-0"
              >
                {isTesting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <TestTube2 className="h-3 w-3" />
                )}
              </Button>
            </DropdownMenuItem>
          );
        })}

        {enabledProviders.length === 0 && (
          <DropdownMenuItem disabled>No providers enabled</DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={onConfigureClick}>
          <Settings className="h-4 w-4 mr-2" />
          Configure Providers
        </DropdownMenuItem>

        {systemStatus && (
          <>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5">
              <div className="text-xs text-muted-foreground space-y-1">
                <div>
                  Enabled: {systemStatus.enabledProviders.length}/
                  {systemStatus.availableProviders.length}
                </div>
                <div>
                  Features:{" "}
                  {Object.values(systemStatus.features).filter(Boolean).length}
                  /4 active
                </div>
              </div>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
