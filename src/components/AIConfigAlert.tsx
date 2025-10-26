/**
 * 🚨 AI Configuration Alert Component
 * 
 * Shows user-friendly warnings when AI is not properly configured
 */

import React, { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Settings, ExternalLink } from 'lucide-react';
import { AIErrorHandler, type AIErrorInfo } from '@/services/aiErrorHandler';

interface AIConfigAlertProps {
  className?: string;
  showOnlyIfIssues?: boolean;
}

export const AIConfigAlert: React.FC<AIConfigAlertProps> = ({ 
  className = "",
  showOnlyIfIssues = true 
}) => {
  const [configStatus, setConfigStatus] = useState<{
    isConfigured: boolean;
    missingProviders: string[];
    issues: AIErrorInfo[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkConfiguration();
  }, []);

  const checkConfiguration = async () => {
    try {
      const status = await AIErrorHandler.checkAIConfiguration();
      setConfigStatus(status);
    } catch (error) {
      console.error('Failed to check AI configuration:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenSystemAdmin = () => {
    // Navigate to System Admin page
    window.location.href = '/system-admin';
  };

  const handleOpenGeminiSetup = () => {
    window.open('https://makersuite.google.com/app/apikey', '_blank');
  };

  if (isLoading) {
    return null;
  }

  if (showOnlyIfIssues && configStatus?.isConfigured) {
    return null; // Don't show if everything is configured
  }

  if (!configStatus || configStatus.isConfigured) {
    return (
      <Alert className={`border-green-200 bg-green-50 ${className}`}>
        <Settings className="h-4 w-4 text-green-600" />
        <AlertTitle className="text-green-800">AI Configuration OK</AlertTitle>
        <AlertDescription className="text-green-700">
          ✅ AI providers đã được cấu hình đúng và sẵn sàng sử dụng.
        </AlertDescription>
      </Alert>
    );
  }

  const { missingProviders, issues } = configStatus;
  const primaryIssue = issues[0];

  return (
    <Alert className={`border-amber-200 bg-amber-50 ${className}`}>
      <AlertTriangle className="h-4 w-4 text-amber-600" />
      <AlertTitle className="text-amber-800">
        Cần Cấu Hình AI
      </AlertTitle>
      <AlertDescription className="text-amber-700 space-y-3">
        <div>
          {primaryIssue ? (
            <p>{primaryIssue.userMessage}</p>
          ) : (
            <p>
              🤖 AI providers chưa được cấu hình đúng. 
              Các tính năng AI sẽ không hoạt động cho đến khi được thiết lập.
            </p>
          )}
        </div>
        
        {missingProviders.length > 0 && (
          <div>
            <p className="font-medium">Providers cần cấu hình:</p>
            <ul className="list-disc list-inside ml-4 text-sm">
              {missingProviders.map(provider => (
                <li key={provider}>
                  {provider.charAt(0).toUpperCase() + provider.slice(1)}
                  {provider === 'gemini' && ' (Được khuyến nghị)'}
                </li>
              ))}
            </ul>
          </div>
        )}

        {primaryIssue && (
          <div>
            <p className="font-medium">Cách khắc phục:</p>
            <ol className="list-decimal list-inside ml-4 text-sm space-y-1">
              {primaryIssue.resolution.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-4">
          <Button 
            onClick={handleOpenSystemAdmin}
            variant="outline"
            size="sm"
            className="bg-white"
          >
            <Settings className="h-3 w-3 mr-1" />
            Mở System Admin
          </Button>
          
          {missingProviders.includes('gemini') && (
            <Button 
              onClick={handleOpenGeminiSetup}
              variant="outline"
              size="sm"
              className="bg-white"
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              Lấy Gemini API Key
            </Button>
          )}
          
          <Button 
            onClick={checkConfiguration}
            variant="outline"
            size="sm"
            className="bg-white"
          >
            🔄 Kiểm Tra Lại
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default AIConfigAlert;