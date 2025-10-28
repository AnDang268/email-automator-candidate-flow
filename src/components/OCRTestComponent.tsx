/**
 * 🧪 OCR Test Component
 * 
 * Test new dynamic OCR system with database providers
 * Supports testing individual instances and full workflow
 */

import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { EnhancedDynamicOCRService, type EnhancedOCRResult } from '@/services/enhancedDynamicOCRService';
import { DynamicOCRConfigService } from '@/services/dynamicOCRConfigService';
import { Upload, Play, TestTube2, CheckCircle, AlertCircle, Clock, Zap } from 'lucide-react';

export default function OCRTestComponent() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResults, setTestResults] = useState<EnhancedOCRResult | null>(null);
  const [testError, setTestError] = useState<string>('');
  const [progress, setProgress] = useState(0);
  const [testingInstanceId, setTestingInstanceId] = useState<string>('');
  const [instances, setInstances] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  
  // Load instances and stats
  React.useEffect(() => {
    loadInstances();
    loadStats();
  }, []);
  
  const loadInstances = async () => {
    try {
      const instanceConfigs = await DynamicOCRConfigService.getUserInstanceConfigs();
      setInstances(instanceConfigs);
    } catch (error) {
      console.error('Failed to load instances:', error);
    }
  };
  
  const loadStats = async () => {
    try {
      const processingStats = await EnhancedDynamicOCRService.getProcessingStats();
      setStats(processingStats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };
  
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setTestResults(null);
      setTestError('');
    }
  };
  
  const handleFullWorkflowTest = async () => {
    if (!selectedFile) {
      toast({
        title: 'Error',
        description: 'Please select a file first',
        variant: 'destructive'
      });
      return;
    }
    
    setTesting(true);
    setProgress(0);
    setTestError('');
    setTestResults(null);
    
    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 500);
      
      const result = await EnhancedDynamicOCRService.performOCR(selectedFile, true);
      
      clearInterval(progressInterval);
      setProgress(100);
      setTestResults(result);
      
      toast({
        title: 'Success',
        description: `OCR completed with ${result.instanceName}`
      });
      
      // Reload stats
      await loadStats();
      
    } catch (error: any) {
      setTestError(error.message);
      toast({
        title: 'OCR Test Failed',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setTesting(false);
      setProgress(0);
    }
  };
  
  const handleInstanceTest = async (instanceId: string) => {
    setTestingInstanceId(instanceId);
    setTestError('');
    
    try {
      const testResult = await EnhancedDynamicOCRService.testInstance(instanceId, selectedFile);
      
      if (testResult.success) {
        toast({
          title: 'Instance Test Passed',
          description: `Test completed in ${testResult.duration}ms`,
        });
        
        if (testResult.result) {
          setTestResults(testResult.result);
        }
      } else {
        toast({
          title: 'Instance Test Failed',
          description: testResult.error,
          variant: 'destructive'
        });
        setTestError(testResult.error || 'Unknown error');
      }
      
      // Reload stats
      await loadStats();
      
    } catch (error: any) {
      toast({
        title: 'Test Error',
        description: error.message,
        variant: 'destructive'
      });
      setTestError(error.message);
    } finally {
      setTestingInstanceId('');
    }
  };
  
  const renderStats = () => {
    if (!stats) return null;
    
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Instances</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalInstances}</div>
            <p className="text-xs text-gray-600">{stats.activeInstances} active</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Processed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProcessed}</div>
            <p className="text-xs text-gray-600">documents</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.successRate}%</div>
            <p className="text-xs text-gray-600">overall performance</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Processing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.averageProcessingTime}ms</div>
            <p className="text-xs text-gray-600">per document</p>
          </CardContent>
        </Card>
      </div>
    );
  };
  
  const renderTestResults = () => {
    if (!testResults) return null;
    
    return (
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            OCR Test Results
          </CardTitle>
          <CardDescription>
            Processed with {testResults.instanceName} ({testResults.providerName})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Metadata */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">
              <Clock className="w-3 h-3 mr-1" />
              {testResults.processingTime}ms
            </Badge>
            <Badge variant="outline">
              Confidence: {(testResults.confidence * 100).toFixed(1)}%
            </Badge>
            <Badge variant="outline">
              Method: {testResults.method}
            </Badge>
            {testResults.fallbackUsed && (
              <Badge variant="secondary">Fallback Used</Badge>
            )}
            {testResults.aiAnalysisUsed && (
              <Badge variant="default">
                <Zap className="w-3 h-3 mr-1" />
                AI Enhanced
              </Badge>
            )}
          </div>
          
          {/* File Info */}
          <div className="text-sm text-gray-600">
            File: {testResults.metadata.fileName} ({(testResults.metadata.fileSize / 1024).toFixed(1)} KB)
          </div>
          
          {/* Extracted Text */}
          <div>
            <Label className="text-sm font-semibold">Extracted Text:</Label>
            <div className="mt-2 p-3 bg-gray-50 rounded-md border max-h-40 overflow-y-auto">
              <pre className="text-sm whitespace-pre-wrap">{testResults.text}</pre>
            </div>
          </div>
          
          {/* AI Enhanced Data */}
          {testResults.aiEnhancedData && (
            <div>
              <Label className="text-sm font-semibold">AI Analysis:</Label>
              <div className="mt-2 p-3 bg-blue-50 rounded-md border">
                <pre className="text-sm">{JSON.stringify(testResults.aiEnhancedData, null, 2)}</pre>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };
  
  const renderInstanceList = () => {
    return (
      <div className="space-y-4">
        {instances.map((instance) => (
          <Card key={instance.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-base">{instance.instance_name}</CardTitle>
                  <CardDescription>
                    {instance.provider_config.display_name} • 
                    {instance.total_requests} requests • 
                    {instance.total_requests > 0 
                      ? ((instance.successful_requests / instance.total_requests) * 100).toFixed(1)
                      : 0}% success rate
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  {instance.is_default && <Badge>Default</Badge>}
                  <Badge variant={instance.enabled ? "default" : "secondary"}>
                    {instance.enabled ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-600">
                  {instance.use_ai_analysis 
                    ? `AI: ${instance.ai_provider}/${instance.ai_model}` 
                    : 'No AI analysis'}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleInstanceTest(instance.id)}
                  disabled={testingInstanceId === instance.id || !instance.enabled}
                >
                  {testingInstanceId === instance.id ? (
                    <>
                      <Clock className="w-4 h-4 mr-2 animate-spin" />
                      Testing...
                    </>
                  ) : (
                    <>
                      <TestTube2 className="w-4 h-4 mr-2" />
                      Test
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {instances.length === 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-gray-500">
                <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No OCR Instances</h3>
                <p>Configure OCR providers in settings to enable testing</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };
  
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">OCR System Test</h1>
        <p className="text-gray-600">Test the new dynamic OCR system with database providers</p>
      </div>
      
      {/* Stats */}
      {renderStats()}
      
      {/* File Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Upload Test File</CardTitle>
          <CardDescription>
            Upload an image or PDF document to test OCR processing
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label htmlFor="file-upload">Select File</Label>
              <Input
                id="file-upload"
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*,application/pdf"
                className="mt-1"
              />
            </div>
            
            {selectedFile && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Upload className="w-4 h-4" />
                {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
              </div>
            )}
            
            <Button
              onClick={handleFullWorkflowTest}
              disabled={!selectedFile || testing}
              className="w-full"
            >
              {testing ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Processing OCR...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Test Full OCR Workflow
                </>
              )}
            </Button>
            
            {testing && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Processing...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="w-full" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Error Display */}
      {testError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{testError}</AlertDescription>
        </Alert>
      )}
      
      {/* Main Content */}
      <Tabs defaultValue="results" className="space-y-4">
        <TabsList>
          <TabsTrigger value="results">Test Results</TabsTrigger>
          <TabsTrigger value="instances">Instance Testing</TabsTrigger>
        </TabsList>
        
        <TabsContent value="results">
          {renderTestResults()}
        </TabsContent>
        
        <TabsContent value="instances">
          {renderInstanceList()}
        </TabsContent>
      </Tabs>
    </div>
  );
}