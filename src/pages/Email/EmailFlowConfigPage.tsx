/**
 * ⚙️ Email Flow Configuration Page
 * 
 * Page để cấu hình email flow: n8n workflow vs Supabase direct sending
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Cog, 
  Zap, 
  Mail, 
  TestTube, 
  CheckCircle, 
  XCircle, 
  Loader2,
  Settings,
  Bot,
  Download,
  Upload
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { emailFlowConfigService, EmailFlowConfig } from '@/services/emailFlowConfigService';

const EmailFlowConfigPage = () => {
  const [config, setConfig] = useState<EmailFlowConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  
  const { toast } = useToast();

  // Load configuration on mount
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const result = await emailFlowConfigService.getConfig();
      if (result.success) {
        setConfig(result.data);
        setWebhookUrl(result.data?.n8nWebhookUrl || '');
      }
    } catch (error) {
      toast({
        title: "Error loading configuration",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleN8n = async (enabled: boolean) => {
    try {
      const result = await emailFlowConfigService.toggleN8nFlow(enabled);
      if (result.success) {
        setConfig(result.data);
        toast({
          title: "Configuration updated",
          description: `N8n flow ${enabled ? 'enabled' : 'disabled'} successfully`
        });
      }
    } catch (error) {
      toast({
        title: "Error updating configuration",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const handleToggleSupabase = async (enabled: boolean) => {
    try {
      const result = await emailFlowConfigService.toggleSupabaseEmail(enabled);
      if (result.success) {
        setConfig(result.data);
        toast({
          title: "Configuration updated", 
          description: `Supabase email ${enabled ? 'enabled' : 'disabled'} successfully`
        });
      }
    } catch (error) {
      toast({
        title: "Error updating configuration",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const handleTestWebhook = async () => {
    if (!webhookUrl.trim()) {
      toast({
        title: "No webhook URL",
        description: "Please enter a webhook URL to test",
        variant: "destructive"
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const result = await emailFlowConfigService.testN8nWebhook(webhookUrl);
      setTestResult(result.data);
      
      if (result.data?.success) {
        toast({
          title: "Webhook test successful",
          description: `Response time: ${result.data.responseTime}ms`
        });
      } else {
        toast({
          title: "Webhook test failed",
          description: result.data?.error || "Unknown error",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Webhook test failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveWebhookUrl = async () => {
    try {
      const result = await emailFlowConfigService.updateConfig({
        n8nWebhookUrl: webhookUrl
      });
      
      if (result.success) {
        setConfig(result.data);
        toast({
          title: "Webhook URL saved",
          description: "Configuration updated successfully"
        });
      }
    } catch (error) {
      toast({
        title: "Error saving webhook URL",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const getSendingMethodStatus = () => {
    if (!config) return 'none';
    
    if (config.useN8nFlow && config.useSupabaseEmail) return 'both';
    if (config.useN8nFlow) return 'n8n';
    if (config.useSupabaseEmail) return 'supabase';
    return 'none';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Cog className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Email Flow Configuration</h1>
            <Badge variant="outline" className="bg-blue-100 text-blue-800">
              {getSendingMethodStatus().toUpperCase()}
            </Badge>
          </div>
          <p className="text-gray-600">
            Configure email sending methods and AI generation settings
          </p>
        </div>
        <Button onClick={loadConfig} variant="outline">
          <Settings className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Current Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Zap className={`h-5 w-5 ${config?.useN8nFlow ? 'text-green-600' : 'text-gray-400'}`} />
              <div>
                <p className="font-medium">N8n Workflow</p>
                <p className={`text-sm ${config?.useN8nFlow ? 'text-green-600' : 'text-gray-500'}`}>
                  {config?.useN8nFlow ? 'Enabled' : 'Disabled'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Mail className={`h-5 w-5 ${config?.useSupabaseEmail ? 'text-green-600' : 'text-gray-400'}`} />
              <div>
                <p className="font-medium">Supabase Email</p>
                <p className={`text-sm ${config?.useSupabaseEmail ? 'text-green-600' : 'text-gray-500'}`}>
                  {config?.useSupabaseEmail ? 'Enabled' : 'Disabled'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Bot className={`h-5 w-5 ${config?.enableAIGeneration ? 'text-green-600' : 'text-gray-400'}`} />
              <div>
                <p className="font-medium">AI Generation</p>
                <p className={`text-sm ${config?.enableAIGeneration ? 'text-green-600' : 'text-gray-500'}`}>
                  {config?.enableAIGeneration ? 'Enabled' : 'Disabled'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sending" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="sending">Sending Methods</TabsTrigger>
          <TabsTrigger value="webhook">Webhook Testing</TabsTrigger>
          <TabsTrigger value="ai">AI Settings</TabsTrigger>
        </TabsList>

        {/* Sending Methods Tab */}
        <TabsContent value="sending" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Email Sending Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base font-medium">N8n Workflow</Label>
                  <p className="text-sm text-gray-500">Send emails through N8n workflow automation</p>
                </div>
                <Switch
                  checked={config?.useN8nFlow || false}
                  onCheckedChange={handleToggleN8n}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base font-medium">Supabase Direct Email</Label>
                  <p className="text-sm text-gray-500">Send emails directly through Supabase email service</p>
                </div>
                <Switch
                  checked={config?.useSupabaseEmail || false}
                  onCheckedChange={handleToggleSupabase}
                />
              </div>

              {!config?.useN8nFlow && !config?.useSupabaseEmail && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    At least one sending method must be enabled. Emails will not be sent otherwise.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Webhook Testing Tab */}
        <TabsContent value="webhook" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>N8n Webhook Testing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="webhook-url">Webhook URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="webhook-url"
                    type="url"
                    placeholder="https://your-n8n-instance.com/webhook"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                  />
                  <Button onClick={handleSaveWebhookUrl} variant="outline">
                    Save
                  </Button>
                </div>
              </div>

              <Button 
                onClick={handleTestWebhook} 
                disabled={testing || !webhookUrl.trim()}
                className="w-full"
              >
                {testing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Testing Webhook...
                  </>
                ) : (
                  <>
                    <TestTube className="h-4 w-4 mr-2" />
                    Test Webhook
                  </>
                )}
              </Button>

              {testResult && (
                <Alert variant={testResult.success ? "default" : "destructive"}>
                  {testResult.success ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  <AlertDescription>
                    <div className="space-y-1">
                      <p><strong>Status:</strong> {testResult.success ? 'Success' : 'Failed'}</p>
                      <p><strong>Response Time:</strong> {testResult.responseTime}ms</p>
                      <p><strong>Status Code:</strong> {testResult.statusCode}</p>
                      {testResult.error && <p><strong>Error:</strong> {testResult.error}</p>}
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Settings Tab */}
        <TabsContent value="ai" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>AI Generation Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base font-medium">Enable AI Generation</Label>
                  <p className="text-sm text-gray-500">Allow AI content generation from share links</p>
                </div>
                <Switch
                  checked={config?.enableAIGeneration || false}
                  onCheckedChange={async (enabled) => {
                    const result = await emailFlowConfigService.toggleAIGeneration(enabled);
                    if (result.success) {
                      setConfig(result.data);
                    }
                  }}
                />
              </div>

              {config?.enableAIGeneration && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <Label>AI Provider</Label>
                    <Select defaultValue={config?.aiProvider || 'gemini'}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gemini">Google Gemini</SelectItem>
                        <SelectItem value="openai">OpenAI GPT</SelectItem>
                        <SelectItem value="claude">Anthropic Claude</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Default Language</Label>
                    <Select defaultValue={config?.aiSettings?.defaultLanguage || 'vi'}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="vi">Tiếng Việt</SelectItem>
                        <SelectItem value="en">English</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EmailFlowConfigPage;