/**
 * Candidate Data Fix Manager
 * 
 * Admin page to identify and fix candidates with corrupted PDF import data
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DataTable } from '@/components/ui/data-table';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  RefreshCw, 
  Search,
  Edit,
  Trash2,
  Download
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { generateSampleReport } from '@/utils/pdfImportTester';

interface CorruptedCandidate {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  created_at: string;
  source: string;
  issue_type: string[];
  confidence: 'high' | 'medium' | 'low';
}

export default function CandidateDataFixManager() {
  const [corruptedCandidates, setCorruptedCandidates] = useState<CorruptedCandidate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    highConfidence: 0,
    mediumConfidence: 0,
    lowConfidence: 0
  });

  useEffect(() => {
    loadCorruptedCandidates();
  }, []);

  const detectIssueType = (candidate: any): { types: string[], confidence: 'high' | 'medium' | 'low' } => {
    const issues: string[] = [];
    let confidence: 'high' | 'medium' | 'low' = 'low';

    const name = candidate.full_name?.toLowerCase() || '';
    
    // High confidence issues (definitely corrupted)
    if (name.includes('filter') && name.includes('decode')) {
      issues.push('PDF Filter Metadata');
      confidence = 'high';
    }
    
    if (/^ti[a-z0-9]+$/i.test(name)) {
      issues.push('Technical ID as Name');
      confidence = 'high';
    }
    
    if (name.includes('arialmt') || name.includes('calibri') || name.includes('times')) {
      issues.push('Font Name as Name');
      confidence = 'high';
    }
    
    if (/^[a-z]{2,}[0-9]+[a-z]*$/i.test(name.replace(/\s/g, ''))) {
      issues.push('Technical Code');
      confidence = 'high';
    }

    // Medium confidence issues
    if (name.includes('obj') || name.includes('endobj') || name.includes('stream')) {
      issues.push('PDF Structure Keywords');
      confidence = confidence === 'high' ? 'high' : 'medium';
    }
    
    if (!candidate.email || candidate.email.includes('candidate.local') || candidate.email.includes('example.com')) {
      issues.push('Missing/Fake Email');
      if (confidence === 'low') confidence = 'medium';
    }
    
    if (!candidate.phone || candidate.phone.length < 8) {
      issues.push('Missing/Invalid Phone');
      if (confidence === 'low') confidence = 'medium';
    }

    // Vietnamese encoding issues
    if (/[ÄÃáº¡á»]/g.test(name)) {
      issues.push('Encoding Issues');
      if (confidence === 'low') confidence = 'medium';
    }

    return { types: issues, confidence };
  };

  const loadCorruptedCandidates = async () => {
    setIsLoading(true);
    try {
      const { data: candidates, error } = await supabase
        .from('candidates')
        .select('id, full_name, email, phone, created_at, source')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) throw error;

      // Analyze each candidate for potential issues
      const analyzed = candidates?.map(candidate => {
        const { types, confidence } = detectIssueType(candidate);
        return {
          ...candidate,
          issue_type: types,
          confidence
        };
      }).filter(candidate => candidate.issue_type.length > 0) || [];

      setCorruptedCandidates(analyzed);
      
      // Calculate stats
      const newStats = {
        total: analyzed.length,
        highConfidence: analyzed.filter(c => c.confidence === 'high').length,
        mediumConfidence: analyzed.filter(c => c.confidence === 'medium').length,
        lowConfidence: analyzed.filter(c => c.confidence === 'low').length
      };
      setStats(newStats);

    } catch (error) {
      console.error('Failed to load candidates:', error);
    }
    setIsLoading(false);
  };

  const handleFixCandidate = async (candidateId: string) => {
    try {
      // Mark for manual review instead of automatic fixing
      const { error } = await supabase
        .from('candidates')
        .update({ 
          full_name: `[REVIEW_NEEDED] ${corruptedCandidates.find(c => c.id === candidateId)?.full_name}`,
          source: 'Manual Review Required'
        })
        .eq('id', candidateId);

      if (error) throw error;

      // Refresh the list
      await loadCorruptedCandidates();
      
      alert('Candidate marked for manual review');
    } catch (error) {
      alert('Failed to update candidate: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const handleDeleteCandidate = async (candidateId: string) => {
    if (!confirm('Are you sure you want to delete this candidate? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('candidates')
        .delete()
        .eq('id', candidateId);

      if (error) throw error;

      await loadCorruptedCandidates();
      alert('Candidate deleted successfully');
    } catch (error) {
      alert('Failed to delete candidate: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const handleBatchFix = async () => {
    if (selectedCandidates.length === 0) {
      alert('Please select candidates to fix');
      return;
    }

    if (!confirm(`Fix ${selectedCandidates.length} selected candidates?`)) {
      return;
    }

    setIsLoading(true);
    try {
      for (const candidateId of selectedCandidates) {
        await handleFixCandidate(candidateId);
      }
      setSelectedCandidates([]);
    } catch (error) {
      alert('Batch fix failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
    setIsLoading(false);
  };

  const getConfidenceBadge = (confidence: 'high' | 'medium' | 'low') => {
    const variants = {
      high: 'destructive',
      medium: 'default',
      low: 'secondary'
    } as const;
    
    return (
      <Badge variant={variants[confidence]}>
        {confidence.toUpperCase()}
      </Badge>
    );
  };

  const filteredCandidates = corruptedCandidates.filter(candidate =>
    candidate.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    candidate.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    candidate.issue_type.some(issue => issue.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const columns = [
    {
      accessorKey: 'select',
      header: () => (
        <input
          type="checkbox"
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedCandidates(filteredCandidates.map(c => c.id));
            } else {
              setSelectedCandidates([]);
            }
          }}
        />
      ),
      cell: ({ row }: any) => (
        <input
          type="checkbox"
          checked={selectedCandidates.includes(row.original.id)}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedCandidates([...selectedCandidates, row.original.id]);
            } else {
              setSelectedCandidates(selectedCandidates.filter(id => id !== row.original.id));
            }
          }}
        />
      ),
    },
    {
      accessorKey: 'full_name',
      header: 'Name',
      cell: ({ row }: any) => (
        <div className="font-medium">
          {row.original.full_name}
        </div>
      ),
    },
    {
      accessorKey: 'email',
      header: 'Email',
    },
    {
      accessorKey: 'phone',
      header: 'Phone',
    },
    {
      accessorKey: 'issue_type',
      header: 'Issues',
      cell: ({ row }: any) => (
        <div className="flex flex-wrap gap-1">
          {row.original.issue_type.map((issue: string, index: number) => (
            <Badge key={index} variant="outline" className="text-xs">
              {issue}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      accessorKey: 'confidence',
      header: 'Confidence',
      cell: ({ row }: any) => getConfidenceBadge(row.original.confidence),
    },
    {
      accessorKey: 'created_at',
      header: 'Created',
      cell: ({ row }: any) => new Date(row.original.created_at).toLocaleDateString(),
    },
    {
      accessorKey: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleFixCandidate(row.original.id)}
          >
            <Edit className="h-3 w-3" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => handleDeleteCandidate(row.original.id)}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            title="Xóa ứng viên"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="container mx-auto max-w-[1170px] p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Candidate Data Fix Manager</h1>
          <p className="text-gray-600">Identify and fix candidates with corrupted PDF import data</p>
        </div>
        <Button onClick={loadCorruptedCandidates} disabled={isLoading}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              <div>
                <p className="text-sm text-gray-600">Total Issues</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-500" />
              <div>
                <p className="text-sm text-gray-600">High Confidence</p>
                <p className="text-2xl font-bold">{stats.highConfidence}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="text-sm text-gray-600">Medium Confidence</p>
                <p className="text-2xl font-bold">{stats.mediumConfidence}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-gray-600">Low Confidence</p>
                <p className="text-2xl font-bold">{stats.lowConfidence}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4 items-center">
            <div className="flex-1">
              <Input
                placeholder="Search candidates..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>
            <Button onClick={handleBatchFix} disabled={selectedCandidates.length === 0}>
              Fix Selected ({selectedCandidates.length})
            </Button>
            <Button 
              variant="outline"
              onClick={() => {
                const report = generateSampleReport();
                const blob = new Blob([report], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'pdf-import-issues-report.txt';
                a.click();
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Candidates Table */}
      <Card>
        <CardHeader>
          <CardTitle>Corrupted Candidates</CardTitle>
          <CardDescription>
            {filteredCandidates.length} candidates found with potential data issues
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center p-8">
              <RefreshCw className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <DataTable 
              columns={columns} 
              data={filteredCandidates}
              pagination={true}
            />
          )}
        </CardContent>
      </Card>

      {/* Help */}
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          <strong>Fix Process:</strong> This tool identifies candidates with corrupted PDF import data.
          Use "Fix Selected" to mark candidates for manual review, or use the Enhanced PDF Import
          tool for future uploads to prevent these issues.
        </AlertDescription>
      </Alert>
    </div>
  );
}