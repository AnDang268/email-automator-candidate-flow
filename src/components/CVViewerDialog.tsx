import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CVViewerDialogProps {
  candidateId: string;
  candidateName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CVViewerDialog({ 
  candidateId,
  candidateName = 'ứng viên',
  open, 
  onOpenChange 
}: CVViewerDialogProps) {
  const [cvUrl, setCvUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (open && candidateId) {
      fetchCVUrl();
    }
    
    // Reset state when dialog closes
    if (!open) {
      setCvUrl(null);
      setLoading(true);
    }
  }, [open, candidateId]);

  const fetchCVUrl = async () => {
    console.log('🔍 [CVViewerDialog] Fetching CV for candidate:', candidateId);
    setLoading(true);
    
    try {
      const { data, error } = await supabase
        .from('candidates')
        .select('resume_url')
        .eq('id', candidateId)
        .single();
      
      if (error) {
        console.error('❌ [CVViewerDialog] Error fetching CV:', error);
        throw error;
      }
      
      console.log('📦 [CVViewerDialog] CV URL:', data?.resume_url || 'null');
      setCvUrl(data?.resume_url || null);
    } catch (error) {
      console.error('Failed to fetch CV:', error);
      toast({
        title: "Lỗi tải CV",
        description: "Không thể tải CV của ứng viên. Vui lòng thử lại.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!cvUrl) return;
    
    try {
      const a = document.createElement('a');
      a.href = cvUrl;
      a.download = `CV-${candidateName.replace(/\s+/g, '-')}.pdf`;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      toast({
        title: "Đang tải xuống",
        description: "CV đang được tải xuống..."
      });
    } catch (error) {
      console.error('Failed to download CV:', error);
      toast({
        title: "Lỗi tải xuống",
        description: "Không thể tải xuống CV. Vui lòng thử mở trong tab mới.",
        variant: "destructive"
      });
    }
  };

  const handleOpenNewTab = () => {
    if (!cvUrl) return;
    window.open(cvUrl, '_blank', 'noopener,noreferrer');
  };

  // Check if URL is a PDF or needs Google Docs viewer
  const getViewerUrl = (url: string) => {
    if (!url) return '';
    
    // If it's already a PDF, use it directly
    if (url.toLowerCase().endsWith('.pdf')) {
      return url;
    }
    
    // For other formats (DOCX, etc.), use Google Docs viewer
    return `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              CV {candidateName}
            </span>
            <div className="flex gap-2">
              {cvUrl && !loading && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleOpenNewTab}
                    className="hover:bg-blue-50"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Mở tab mới
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleDownload}
                    className="hover:bg-green-50"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Tải xuống
                  </Button>
                </>
              )}
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden rounded-lg border bg-muted/10">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Đang tải CV...</p>
            </div>
          ) : cvUrl ? (
            <iframe
              src={getViewerUrl(cvUrl)}
              className="w-full h-full"
              title="CV Preview"
              sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-4">
              <FileText className="h-16 w-16 opacity-30" />
              <div className="text-center space-y-2">
                <p className="font-medium">Không tìm thấy CV</p>
                <p className="text-sm">
                  Ứng viên chưa upload CV hoặc link đã hết hạn
                </p>
                <p className="text-xs text-muted-foreground/60">
                  Vui lòng yêu cầu ứng viên gửi lại CV hoặc upload CV thủ công
                </p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
