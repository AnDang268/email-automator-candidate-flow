import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, CheckCircle, XCircle, Brain, Zap, Settings } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { SmartDuplicateDetectionService } from '@/services/smartDuplicateDetectionService';
import { AutoCategorizationService } from '@/services/autoCategorizationService';
import { CandidateService } from '@/services/candidateService';
import { GeminiAIService } from '@/services/geminiAIService';
import { toast } from 'sonner';

interface TestResult {
  fileName: string;
  status: 'success' | 'failed' | 'duplicate';
  candidate?: any;
  categorization?: any;
  duplicateResult?: any;
  processing_time: number;
  error?: string;
}

export function SimpleImportTest() {
  const [files, setFiles] = useState<File[]>([]);
  const [testing, setTesting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState('');
  const [results, setResults] = useState<TestResult[]>([]);
  const [useAI, setUseAI] = useState(false);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    setFiles(selectedFiles.slice(0, 3)); // Limit to 3 files for testing
  };

  const simulateTextExtraction = (file: File): string => {
    // Simulate extracted text based on filename
    const fileName = file.name.toLowerCase();
    
    if (fileName.includes('frontend') || fileName.includes('react')) {
      return `
        John Doe Software Engineer
        Email: john.doe@email.com
        Phone: 0123456789
        
        EXPERIENCE:
        - 3 years Frontend Developer
        - React, Vue, Angular, JavaScript, TypeScript
        - HTML, CSS, responsive design
        - Experience with modern frontend frameworks
        
        EDUCATION:
        - Bachelor Computer Science
        
        SKILLS:
        React, Vue.js, Angular, JavaScript, TypeScript, HTML5, CSS3, responsive design
      `;
    } else if (fileName.includes('backend') || fileName.includes('node')) {
      return `
        Jane Smith Backend Developer
        Email: jane.smith@email.com
        Phone: 0987654321
        
        EXPERIENCE:
        - 5 years Backend Developer
        - Node.js, Python, Java, PHP
        - API development, microservices
        - Database design and optimization
        
        EDUCATION:
        - Master Computer Science
        
        SKILLS:
        Node.js, Python, Java, REST API, GraphQL, MongoDB, PostgreSQL
      `;
    } else if (fileName.includes('data') || fileName.includes('analyst')) {
      return `
        Bob Wilson Data Analyst
        Email: bob.wilson@email.com
        Phone: 0123987456
        
        EXPERIENCE:
        - 2 years Data Analyst
        - Excel, SQL, Power BI, Tableau
        - Statistical analysis, reporting
        - Data visualization and insights
        
        EDUCATION:
        - Bachelor Statistics
        
        SKILLS:
        Excel, SQL, Power BI, Tableau, Python, R, statistics
      `;
    } else {
      return `
        Alex Johnson Software Developer
        Email: alex.johnson@email.com
        Phone: 0456789123
        
        EXPERIENCE:
        - 4 years Software Developer
        - Full-stack development
        - Web applications, mobile apps
        - Team collaboration and agile
        
        EDUCATION:
        - Bachelor Information Technology
        
        SKILLS:
        JavaScript, Python, React, Node.js, databases
      `;
    }
  };

  const extractCandidateFromText = (text: string): any => {
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = text.match(/0[0-9]{9,10}/);
    const nameMatch = text.match(/^([A-Z][a-z]+ [A-Z][a-z]+)/m);
    
    // Simulate address extraction (for testing)
    const addresses = [
      'Ho Chi Minh City, Vietnam',
      'Hanoi, Vietnam', 
      'Da Nang, Vietnam',
      'Can Tho, Vietnam',
      'Hai Phong, Vietnam'
    ];
    const randomAddress = addresses[Math.floor(Math.random() * addresses.length)];
    
    return {
      full_name: nameMatch?.[1] || 'Unknown Name',
      email: emailMatch?.[0] || `test_${Date.now()}@example.com`,
      phone: phoneMatch?.[0] || '',
      address: randomAddress,
      linkedin_url: null,
      cv_url: null,
      source: 'enhanced_import',
      gender: Math.random() > 0.5 ? 'male' : 'female'
    };
  };

  const testEnhancedImport = async () => {
    if (files.length === 0) {
      toast.error('Please select PDF files to test');
      return;
    }

    setTesting(true);
    setProgress(0);
    setResults([]);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const startTime = Date.now();
      
      try {
        setCurrentStage(`Processing ${file.name}...`);
        setProgress(((i + 0.1) / files.length) * 100);

        // Stage 1: Compression (simulated)
        setCurrentStage('Compressing file...');
        await new Promise(resolve => setTimeout(resolve, 500));
        setProgress(((i + 0.2) / files.length) * 100);

        // Stage 2: Text Extraction - Real PDF or Simulated
        setCurrentStage(useAI ? 'Real PDF extraction...' : 'Simulated text extraction...');
        let extractedText: string;
        let candidateData: any;
        
        if (useAI) {
          // Use real PDF processing
          try {
            const { ClientSidePDFParser } = await import('@/services/clientSidePDFParser');
            extractedText = await ClientSidePDFParser.extractTextFromPDF(file);
            setProgress(((i + 0.3) / files.length) * 100);
            
            // Stage 3: AI Processing
            setCurrentStage('AI processing with Gemini...');
            const aiResult = await GeminiAIService.extractStructuredData(extractedText);
            candidateData = {
              full_name: aiResult.candidates.full_name,
              email: aiResult.candidates.email,
              phone: aiResult.candidates.phone,
              linkedin_url: aiResult.candidates.linkedin_url,
              cv_url: null,
              source: 'enhanced_import',
              gender: aiResult.candidates.gender,
              address: aiResult.candidates.address
            };
            setProgress(((i + 0.5) / files.length) * 100);
          } catch (aiError) {
            console.warn('AI processing failed, falling back to regex:', aiError);
            // Fallback to regex
            const { ClientSidePDFParser } = await import('@/services/clientSidePDFParser');
            const pdfData = await ClientSidePDFParser.processPDFFile(file);
            extractedText = pdfData.extractedText;
            candidateData = {
              full_name: pdfData.full_name,
              email: pdfData.email,
              phone: pdfData.phone,
              linkedin_url: pdfData.linkedin_url,
              cv_url: null,
              source: 'enhanced_import',
              gender: pdfData.gender,
              address: pdfData.address
            };
          }
        } else {
          // Use simulated extraction
          extractedText = simulateTextExtraction(file);
          await new Promise(resolve => setTimeout(resolve, 800));
          setProgress(((i + 0.4) / files.length) * 100);

          // Stage 3: Parse candidate data
          setCurrentStage('Parsing candidate data...');
          candidateData = extractCandidateFromText(extractedText);
          await new Promise(resolve => setTimeout(resolve, 300));
          setProgress(((i + 0.5) / files.length) * 100);
        }

        // Stage 4: Duplicate Detection
        setCurrentStage('Smart duplicate detection...');
        const duplicateResult = await SmartDuplicateDetectionService.detectDuplicates(
          candidateData,
          extractedText,
          file.name
        );
        setProgress(((i + 0.7) / files.length) * 100);

        if (duplicateResult.recommendation === 'block') {
          const result: TestResult = {
            fileName: file.name,
            status: 'duplicate',
            duplicateResult,
            processing_time: Date.now() - startTime
          };
          setResults(prev => [...prev, result]);
          continue;
        }

        // Stage 5: AI Categorization
        setCurrentStage('AI categorization...');
        const categorization = await AutoCategorizationService.categorizeCV(extractedText, candidateData);
        setProgress(((i + 0.85) / files.length) * 100);

        // Stage 6: Save to Database
        setCurrentStage('Saving to database...');
        const enhancedCandidateData = {
          ...candidateData,
          suggested_position: categorization.primary.position,
          career_level: categorization.primary.level,
          department: categorization.primary.department,
          ai_confidence_score: categorization.primary.confidence,
          processing_metadata: {
            categorization_results: categorization,
            duplicate_check: duplicateResult,
            processing_timestamp: new Date().toISOString(),
            file_metadata: {
              original_name: file.name,
              file_size: file.size,
              simulated_processing: true
            }
          },
          source: 'enhanced_import'
        };

        const newCandidate = await CandidateService.createCandidate(enhancedCandidateData);
        setProgress(((i + 1) / files.length) * 100);

        const result: TestResult = {
          fileName: file.name,
          status: 'success',
          candidate: newCandidate,
          categorization,
          duplicateResult,
          processing_time: Date.now() - startTime
        };
        setResults(prev => [...prev, result]);

        toast.success(`✅ ${file.name} processed successfully!`);

      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        
        const result: TestResult = {
          fileName: file.name,
          status: 'failed',
          processing_time: Date.now() - startTime,
          error: error.message
        };
        setResults(prev => [...prev, result]);
        
        toast.error(`❌ ${file.name} failed: ${error.message}`);
      }
    }

    setCurrentStage('Completed!');
    setProgress(100);
    setTesting(false);
    
    const successCount = results.filter(r => r.status === 'success').length;
    const duplicateCount = results.filter(r => r.status === 'duplicate').length;
    const failedCount = results.filter(r => r.status === 'failed').length;
    
    toast.success(`🎉 Test completed: ${successCount} success, ${duplicateCount} duplicates, ${failedCount} failed`);
  };

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    return seconds > 0 ? `${seconds}s` : `${ms}ms`;
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-blue-500" />
          {useAI ? 'AI Import Test (Gemini + Real PDF)' : 'Standard Import Test (Regex + Simulated)'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* AI Mode Toggle */}
        <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <Settings className="w-5 h-5 text-blue-600" />
            <div>
              <Label htmlFor="ai-mode" className="text-sm font-medium">
                {useAI ? '🤖 AI Mode (Gemini + Real PDF)' : '📄 Standard Mode (Regex + Simulated)'}
              </Label>
              <p className="text-xs text-gray-600">
                {useAI 
                  ? 'Uses real PDF extraction + Gemini AI for structured data'
                  : 'Uses simulated data + regex extraction for testing'
                }
              </p>
            </div>
          </div>
          <Switch
            id="ai-mode"
            checked={useAI}
            onCheckedChange={setUseAI}
            disabled={testing}
          />
        </div>

        {/* File Selection */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
          <input
            type="file"
            multiple
            accept=".pdf"
            onChange={handleFileSelect}
            className="hidden"
            id="test-file-upload"
          />
          <label htmlFor="test-file-upload" className="cursor-pointer">
            <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium">Select PDF Files (Max 3 for testing)</p>
            <p className="text-sm text-gray-500">
              {useAI 
                ? 'Real workflow: PDF extraction → Gemini AI → Duplicate Detection → Database Save'
                : 'Test workflow: Simulated data → Regex extraction → Duplicate Detection → Database Save'
              }
            </p>
          </label>
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">Selected Files ({files.length}/3):</h4>
            {files.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="text-sm">{file.name}</span>
                <span className="text-xs text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
            ))}
          </div>
        )}

        {/* Progress */}
        {testing && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Progress</span>
              <span className="text-sm text-gray-600">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-gray-600">{currentStage}</p>
          </div>
        )}

        {/* Test Results */}
        {results.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium">Test Results:</h4>
            {results.map((result, index) => (
              <Card key={index} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm">{result.fileName}</span>
                  <Badge variant={
                    result.status === 'success' ? 'default' :
                    result.status === 'failed' ? 'destructive' :
                    'secondary'
                  }>
                    {result.status === 'success' && <><CheckCircle className="w-3 h-3 mr-1" /> Success</>}
                    {result.status === 'failed' && <><XCircle className="w-3 h-3 mr-1" /> Failed</>}
                    {result.status === 'duplicate' && <><Zap className="w-3 h-3 mr-1" /> Duplicate</>}
                  </Badge>
                </div>

                {result.categorization && (
                  <div className="text-sm text-gray-600 mb-1">
                    🎯 <strong>Position:</strong> {result.categorization.primary.position} ({result.categorization.primary.level})
                    <br />
                    🏢 <strong>Department:</strong> {result.categorization.primary.department}
                    <br />
                    📊 <strong>AI Confidence:</strong> {Math.round(result.categorization.primary.confidence * 100)}%
                    <br />
                    📍 <strong>Address:</strong> {result.candidate?.address || 'Not extracted'}
                    <br />
                    👤 <strong>Gender:</strong> {result.candidate?.gender || 'Not specified'}
                  </div>
                )}

                {result.duplicateResult && (
                  <div className="text-sm text-gray-600 mb-1">
                    🔍 <strong>Duplicate Check:</strong> {result.duplicateResult.recommendation} 
                    (confidence: {Math.round(result.duplicateResult.confidence * 100)}%)
                  </div>
                )}

                {result.error && (
                  <div className="text-sm text-red-600 mb-1">
                    ❌ <strong>Error:</strong> {result.error}
                  </div>
                )}

                <div className="text-xs text-gray-500">
                  ⏱️ Processing time: {formatDuration(result.processing_time)}
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() => {
              setFiles([]);
              setResults([]);
              setProgress(0);
              setCurrentStage('');
            }}
            disabled={testing}
          >
            Reset
          </Button>
          
          <Button
            onClick={testEnhancedImport}
            disabled={files.length === 0 || testing}
            className="bg-gradient-to-r from-blue-500 to-purple-600"
          >
            {testing ? 'Testing...' : useAI ? '🤖 Test AI Import' : '📄 Test Standard Import'}
          </Button>
        </div>

        <Alert>
          <Brain className="w-4 h-4" />
          <AlertDescription>
            <strong>{useAI ? 'AI Mode:' : 'Standard Mode:'}</strong> {useAI 
              ? 'Tests real PDF extraction with Gemini AI processing. Uses actual Gemini API for structured data extraction.'
              : 'Tests with simulated data and regex extraction. No external API calls - perfect for development testing.'
            }
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
} 