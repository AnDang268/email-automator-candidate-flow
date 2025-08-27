/**
 * 📧 Smart Email Composer Page
 * 
 * Page wrapper cho Smart Email Composer component với layout và breadcrumb
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bot, Mail, Zap } from 'lucide-react';
import SmartEmailComposer from '@/components/SmartEmailComposer';

const SmartEmailComposerPage = () => {
  return (
    <div className="space-y-6">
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
          <SmartEmailComposer 
            onEmailSent={(result) => {
              console.log('Email sent successfully:', result);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default SmartEmailComposerPage;