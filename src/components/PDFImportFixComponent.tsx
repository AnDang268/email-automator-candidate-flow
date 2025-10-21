/**
 * PDF Import Fix Component
 * 
 * This component provides a UI to fix PDF import issues
 * and re-process corrupted candidate data
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, XCircle, AlertCircle, Upload, RefreshCw } from 'lucide-react';
import { PDFImportBugFixer, PDFImportFixResult } from '@/services/pdfImportBugFixer';

interface FixResult {
  fileName: string;
  result: PDFImportFixResult;
}

export default function PDFImportFixComponent() {
  const [isFixing, setIsFixing] = useState(false);
  const [fixResults, setFixResults] = useState<FixResult[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setSelectedFiles(files);
    setFixResults([]);
  };

  const handleFixPDFs = async () => {
    if (selectedFiles.length === 0) return;

    setIsFixing(true);
    setFixResults([]);
    setProgress(0);

    const results: FixResult[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      console.log(`🔧 Processing file ${i + 1}/${selectedFiles.length}: ${file.name}`);

      try {
        const result = await PDFImportBugFixer.fixPDFImport(file);
        results.push({
          fileName: file.name,
          result
        });
      } catch (error) {
        results.push({
          fileName: file.name,
          result: {
            success: false,
            errors: [error instanceof Error ? error.message : 'Unknown error']
          }
        });
      }

      setProgress(((i + 1) / selectedFiles.length) * 100);
      setFixResults([...results]);
    }

    setIsFixing(false);
  };

  const handleBatchFixExisting = async () => {
    setIsFixing(true);
    try {
      await PDFImportBugFixer.fixExistingCandidates();
      alert('Batch fix completed! Check console for details.');
    } catch (error) {
      alert('Batch fix failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
    setIsFixing(false);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            PDF Import Fix Tool
          </CardTitle>
          <CardDescription>
            Fix common PDF import issues including corrupted names, missing contact info, and PDF metadata extraction
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Upload */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Select PDF files to fix:</label>
            <input
              type="file"
              accept=".pdf"
              multiple
              onChange={handleFileSelect}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            {selectedFiles.length > 0 && (
              <p className="text-sm text-gray-600">
                Selected {selectedFiles.length} file(s)
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleFixPDFs}
              disabled={isFixing || selectedFiles.length === 0}
              className="flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              {isFixing ? 'Processing...' : 'Fix Selected PDFs'}
            </Button>
            
            <Button
              variant="outline"
              onClick={handleBatchFixExisting}
              disabled={isFixing}
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Fix Existing Candidates
            </Button>
          </div>

          {/* Progress */}
          {isFixing && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-sm text-gray-600">
                Processing... {Math.round(progress)}% complete
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {fixResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Fix Results</CardTitle>
            <CardDescription>
              Review the corrected information extracted from your PDFs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {fixResults.map((fixResult, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    {fixResult.result.success ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span className="font-medium">{fixResult.fileName}</span>
                  </div>

                  {fixResult.result.success && fixResult.result.correctedInfo ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Original Data */}
                      <div className="space-y-2">
                        <h4 className="font-medium text-red-600">Original (Problematic)</h4>
                        <div className="text-sm space-y-1 bg-red-50 p-3 rounded">
                          <div><strong>Name:</strong> {fixResult.result.correctedInfo.original.name}</div>
                          <div><strong>Email:</strong> {fixResult.result.correctedInfo.original.email || 'None'}</div>
                          <div><strong>Phone:</strong> {fixResult.result.correctedInfo.original.phone || 'None'}</div>
                        </div>
                      </div>

                      {/* Corrected Data */}
                      <div className="space-y-2">
                        <h4 className="font-medium text-green-600">Corrected</h4>
                        <div className="text-sm space-y-1 bg-green-50 p-3 rounded">
                          <div><strong>Name:</strong> {fixResult.result.correctedInfo.corrected.name}</div>
                          <div><strong>Email:</strong> {fixResult.result.correctedInfo.corrected.email || 'None'}</div>
                          <div><strong>Phone:</strong> {fixResult.result.correctedInfo.corrected.phone || 'None'}</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        {fixResult.result.errors?.join(', ') || 'Processing failed'}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Help Section */}
      <Card>
        <CardHeader>
          <CardTitle>Common PDF Import Issues</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-medium mb-2">Issues this tool fixes:</h4>
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                <li>Names extracted as "Filter Flatedecode" or similar PDF metadata</li>
                <li>Technical strings like "TINj4" appearing as candidate names</li>
                <li>Missing or corrupted contact information</li>
                <li>Unicode/encoding issues with Vietnamese characters</li>
                <li>Font names (ArialMT, TimesRoman) mistaken for candidate names</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">How it works:</h4>
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                <li>Cleans PDF metadata from extracted text</li>
                <li>Uses advanced Vietnamese name pattern recognition</li>
                <li>Falls back to filename-based name extraction</li>
                <li>Validates extracted information for accuracy</li>
                <li>Preserves original text for manual review if needed</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}