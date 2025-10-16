/**
 * 🚨 EMERGENCY TEST PAGE - NO AUTH REQUIRED
 *
 * Test email templates without authentication
 * Use this when Supabase auth is down
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createClient } from '@supabase/supabase-js';

// Emergency Supabase client without auth
const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const emergencySupabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

interface EmergencyTemplate {
  id: string;
  template_code: string;
  template_name: string;
  subject_template: string;
  body_template: string;
  is_active: boolean;
}

export default function TestEmailNoAuth() {
  const [templates, setTemplates] = useState<EmergencyTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<EmergencyTemplate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    console.log(message);
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testDirectDatabaseAccess = async () => {
    setLoading(true);
    setError('');
    setLogs([]);

    addLog('🔍 EMERGENCY TEST: Testing direct database access...');

    try {
      // Test 1: Basic connection
      addLog('📡 Testing basic Supabase connection...');

      // Test 2: Get all templates without auth
      addLog('📊 Fetching all email templates (no auth)...');

      const { data: allData, error: allError } = await emergencySupabase
        .from('email_templates')
        .select('*')
        .order('template_name', { ascending: true });

      if (allError) {
        addLog(`❌ Database error: ${allError.message}`);
        throw allError;
      }

      addLog(`✅ Raw database response: Found ${allData?.length || 0} templates`);

      if (allData && allData.length > 0) {
        addLog('📋 Template codes found:');
        allData.forEach((template, index) => {
          addLog(`  ${index + 1}. ${template.template_code} (${template.template_name}) - Active: ${template.is_active}`);
        });
      }

      // Test 3: Filter candidate templates
      const candidateTemplateCodes = [
        'TEMPLATE_POLITE_REJECTION',
        'TEMPLATE_INTERVIEW_INVITATION',
        'TEMPLATE_JOB_OFFER',
        'TEMPLATE_WELCOME',
        'TEMPLATE_THANKS_AFTER_INTERVIEW',
        'TEMPLATE_THANKS_INTERN_APPLICANT',
        'TEMPLATE_THANKS_APPLICATION'
      ];

      addLog('🎯 Filtering for candidate templates...');
      const candidateTemplates = allData?.filter(t =>
        candidateTemplateCodes.includes(t.template_code) && t.is_active
      ) || [];

      addLog(`✅ Found ${candidateTemplates.length} active candidate templates`);

      if (candidateTemplates.length > 0) {
        addLog('📧 Active candidate templates:');
        candidateTemplates.forEach((template, index) => {
          addLog(`  ${index + 1}. ${template.template_code} - ${template.template_name}`);
        });
      }

      setTemplates(candidateTemplates);

      if (candidateTemplates.length === 0) {
        setError('⚠️ No active candidate templates found in database');
      } else {
        addLog(`🎉 SUCCESS: Loaded ${candidateTemplates.length} templates successfully!`);
      }

    } catch (error: any) {
      const errorMsg = error.message || 'Unknown error';
      addLog(`💥 CRITICAL ERROR: ${errorMsg}`);
      setError(`Database access failed: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateSelect = (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setSelectedTemplate(template);
      addLog(`📧 Selected template: ${template.template_code}`);
    }
  };

  useEffect(() => {
    testDirectDatabaseAccess();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">🚨 EMERGENCY TEMPLATE TEST (NO AUTH)</CardTitle>
            <p className="text-sm text-gray-600">
              This page tests email templates without authentication - use when Supabase auth is down
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Button
                onClick={testDirectDatabaseAccess}
                disabled={loading}
                variant="destructive"
              >
                {loading ? 'Testing...' : '🔄 Retry Database Test'}
              </Button>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {templates.length > 0 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Select Email Template ({templates.length} found):
                  </label>
                  <Select onValueChange={handleTemplateSelect}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a template..." />
                    </SelectTrigger>
                    <SelectContent>
                      {templates.map((template) => (
                        <SelectItem key={template.id} value={template.id}>
                          {template.template_code} - {template.template_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedTemplate && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Template Preview</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <strong>Code:</strong> {selectedTemplate.template_code}
                      </div>
                      <div>
                        <strong>Name:</strong> {selectedTemplate.template_name}
                      </div>
                      <div>
                        <strong>Subject:</strong> {selectedTemplate.subject_template}
                      </div>
                      <div>
                        <strong>Body (first 200 chars):</strong>
                        <div className="mt-2 p-3 bg-gray-100 rounded text-sm">
                          {selectedTemplate.body_template?.substring(0, 200)}...
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Debug Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-black text-green-400 p-4 rounded-lg text-sm font-mono h-64 overflow-y-auto">
              {logs.map((log, index) => (
                <div key={index}>{log}</div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}