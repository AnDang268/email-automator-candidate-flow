/**
 * 📧 Smart Email Composer Page
 * 
 * Page wrapper cho Smart Email Composer component với layout và breadcrumb
 */

import { useState, Component, ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Bot, Mail, Zap, AlertCircle, Info } from 'lucide-react';
import SmartEmailComposer from '@/components/SmartEmailComposer';

// Error Boundary component
interface ErrorBoundaryProps {
  children: ReactNode;
  onError: (error: Error) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.props.onError(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 border rounded-lg border-red-200 bg-red-50">
          <p className="text-red-800 font-medium">Component failed to load</p>
          <p className="text-red-600 text-sm mt-1">
            {this.state.error?.message || 'Unknown error occurred'}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: undefined });
              window.location.reload();
            }}
            className="mt-2 text-xs bg-red-600 text-white px-2 py-1 rounded"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const SmartEmailComposerPage = () => {
  const [error, setError] = useState<string | null>(null);

  const handleEmailComposerError = (error: Error) => {
    console.error('🚨 SmartEmailComposer Error:', error);
    setError(error.message);
  };

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Email Composer Error:</strong> {error}
            <button 
              onClick={() => setError(null)} 
              className="ml-2 text-xs underline"
            >
              Dismiss
            </button>
          </AlertDescription>
        </Alert>
      )}
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Bot className="h-8 w-8 text-green-600" />
            <h1 className="text-3xl font-bold text-gray-900">Smart Email Composer</h1>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              AI-Powered
            </Badge>
          </div>
          <p className="text-gray-600">
            Compose and send emails using AI content generation and smart templates
          </p>
          <div className="mt-2">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-sm">
                💡 <strong>AI Settings:</strong> Local AI settings are in the composer below. 
                For global Gemini API configuration, use "Global AI Settings" in sidebar.
              </AlertDescription>
            </Alert>
          </div>
        </div>
      </div>

      {/* Quick Features Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">Template Selection</p>
                <p className="text-sm text-gray-500">Choose from pre-built templates</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Bot className="h-5 w-5 text-purple-600" />
              <div>
                <p className="font-medium">AI Generation</p>
                <p className="text-sm text-gray-500">Generate from ChatGPT links</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Zap className="h-5 w-5 text-orange-600" />
              <div>
                <p className="font-medium">Dual Sending</p>
                <p className="text-sm text-gray-500">N8n workflow or Supabase</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Email Composer */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            Email Composer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ErrorBoundary onError={handleEmailComposerError}>
            <SmartEmailComposer 
              onEmailSent={(result) => {
                console.log('Email sent successfully:', result);
              }}
            />
          </ErrorBoundary>
        </CardContent>
      </Card>
    </div>
  );
};

export default SmartEmailComposerPage;