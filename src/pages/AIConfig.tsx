/**
 * 🧠 AI Configuration Page
 * 
 * Page for configuring Gemini AI settings for Smart Email Composer and ShareLink Processing
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Brain, Settings, CheckCircle, AlertCircle, ExternalLink, Key, Bot, Link2, FileText, Mail, Info } from 'lucide-react';
import { AIConfigDialog } from '@/components/AIConfigDialog';
import { AIConfigService } from '@/services/aiConfigService';
import { useToast } from '@/hooks/use-toast';

const AIConfigPage = () => {
  const [isAIAvailable, setIsAIAvailable] = useState(false);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const checkAIStatus = () => {
      try {
        console.log('🧠 Checking AI status...');
        const available = AIConfigService.isAIAvailable();
        console.log('✅ AI status checked:', available);
        setIsAIAvailable(available);
        setError(null); // Clear any previous errors
      } catch (err) {
        console.error('❌ Error checking AI status:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        setIsAIAvailable(false);
      }
    };

    checkAIStatus();
    
    // Check every 2 seconds if dialog is closed
    const interval = setInterval(checkAIStatus, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleTestAI = async () => {
    try {
      const config = AIConfigService.getConfig();
      if (!config.enabled || !config.apiKey) {
        toast({
          title: "AI Configuration Required",
          description: "Please configure your Gemini API key first",
          variant: "destructive"
        });
        setConfigDialogOpen(true);
        return;
      }

      toast({
        title: "AI Test",
        description: "AI configuration appears valid. Try using Smart Composer or ShareLink Processor to test functionality.",
      });
    } catch (error) {
      toast({
        title: "AI Test Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Configuration Error:</strong> {error}
          </AlertDescription>
        </Alert>
      )}

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Brain className="h-8 w-8 text-blue-600" />
            <h1 className="text-2xl font-bold">Global AI Configuration</h1>
            <Badge variant={isAIAvailable ? "default" : error ? "destructive" : "secondary"} className="ml-2">
              {error ? "ERROR" : isAIAvailable ? "ACTIVE" : "INACTIVE"}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Configure Gemini AI API key and global settings for all AI features
          </p>
          <div className="mt-2">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-sm">
                💡 <strong>Global Settings:</strong> This page configures the Gemini AI API key used by all AI features. 
                Individual features may have additional local settings.
              </AlertDescription>
            </Alert>
          </div>
        </div>
      </div>

      {/* AI Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {isAIAvailable ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : (
              <AlertCircle className="h-5 w-5 text-orange-600" />
            )}
            AI Status
          </CardTitle>
          <CardDescription>
            Current status of AI integration
            {process.env.NODE_ENV === 'development' && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="ml-2"
                onClick={() => {
                  try {
                    const config = AIConfigService.getConfig();
                    const validation = AIConfigService.validateConfig(config);
                    console.log('🧪 Debug Info:', {
                      config: AIConfigService.getMaskedConfig(),
                      validation,
                      localStorage: typeof localStorage !== 'undefined',
                      storageContent: localStorage?.getItem('ai_config')
                    });
                    toast({
                      title: "Debug Info Logged",
                      description: "Check console for detailed configuration info"
                    });
                  } catch (err) {
                    console.error('Debug error:', err);
                    toast({
                      title: "Debug Error",
                      description: err instanceof Error ? err.message : 'Unknown error',
                      variant: "destructive"
                    });
                  }
                }}
              >
                🐛 Debug
              </Button>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isAIAvailable ? (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                ✅ AI is configured and ready to use. You can now use Smart Email Composer and ShareLink Processor with AI enhancement.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="border-orange-200 bg-orange-50">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800">
                ⚠️ AI is not configured. Features will work with basic functionality only. Configure Gemini API key for enhanced features.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3">
            <Button 
              onClick={() => setConfigDialogOpen(true)}
              variant={isAIAvailable ? "outline" : "default"}
            >
              <Settings className="h-4 w-4 mr-2" />
              {isAIAvailable ? "Update Configuration" : "Configure AI"}
            </Button>
            
            {isAIAvailable && (
              <Button variant="outline" onClick={handleTestAI}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Test Configuration
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Setup Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5 text-indigo-600" />
            Setup Instructions
          </CardTitle>
          <CardDescription>
            Follow these steps to configure Gemini AI
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-semibold">
                1
              </div>
              <div>
                <p className="font-medium">Get Gemini API Key</p>
                <p className="text-sm text-muted-foreground">
                  Visit Google AI Studio to create your free Gemini API key
                </p>
                <Button variant="outline" size="sm" className="mt-2" asChild>
                  <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Get API Key
                  </a>
                </Button>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-semibold">
                2
              </div>
              <div>
                <p className="font-medium">Configure in Application</p>
                <p className="text-sm text-muted-foreground">
                  Click "Configure AI" button above and enter your API key
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-semibold">
                3
              </div>
              <div>
                <p className="font-medium">Test & Use</p>
                <p className="text-sm text-muted-foreground">
                  Test your configuration and start using AI features
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Features Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            AI-Powered Features
          </CardTitle>
          <CardDescription>
            Features that benefit from AI configuration
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Bot className="h-5 w-5 text-green-600" />
                <h3 className="font-medium">Smart Email Composer</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                AI-powered email generation with context awareness and personalization
              </p>
              <div className="mt-2">
                <Badge variant={isAIAvailable ? "default" : "outline"} size="sm">
                  {isAIAvailable ? "Enhanced" : "Basic Mode"}
                </Badge>
              </div>
            </div>

            <div className="p-4 border rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Link2 className="h-5 w-5 text-purple-600" />
                <h3 className="font-medium">ShareLink Processor</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Advanced content structuring and document generation from shared links
              </p>
              <div className="mt-2">
                <Badge variant={isAIAvailable ? "default" : "outline"} size="sm">
                  {isAIAvailable ? "Enhanced" : "Fallback Mode"}
                </Badge>
              </div>
            </div>

            <div className="p-4 border rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-5 w-5 text-orange-600" />
                <h3 className="font-medium">CV Parsing</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Enhanced CV data extraction with intelligent field recognition
              </p>
              <div className="mt-2">
                <Badge variant={isAIAvailable ? "default" : "outline"} size="sm">
                  {isAIAvailable ? "AI Enhanced" : "Standard OCR"}
                </Badge>
              </div>
            </div>

            <div className="p-4 border rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Mail className="h-5 w-5 text-pink-600" />
                <h3 className="font-medium">Email Templates</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Dynamic email template generation with context awareness
              </p>
              <div className="mt-2">
                <Badge variant={isAIAvailable ? "default" : "outline"} size="sm">
                  {isAIAvailable ? "Smart Templates" : "Static Templates"}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Configuration Dialog */}
      <AIConfigDialog
        open={configDialogOpen}
        onOpenChange={setConfigDialogOpen}
      />
    </div>
  );
};

export default AIConfigPage;