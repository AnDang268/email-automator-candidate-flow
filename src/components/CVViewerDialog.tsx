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
        .select('cv_url')
        .eq('id', candidateId)
        .single();
      
      if (error) {
        console.error('❌ [CVViewerDialog] Error fetching CV:', error);
        throw error;
      }
      
      console.log('📦 [CVViewerDialog] CV URL:', data?.cv_url || 'null');
      setCvUrl(data?.cv_url || null);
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

  // Enhanced viewer URL logic for different file formats
  const getViewerUrl = (url: string) => {
    if (!url) return '';

    const lowerUrl = url.toLowerCase();

    // ⚡ PDF viewing via Google Docs Viewer (fixes Supabase CORS/iframe issues)
    if (lowerUrl.endsWith('.pdf') || lowerUrl.includes('.pdf')) {
      // Use Google Docs Viewer for reliable iframe embedding
      return `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
    }
    
    // Google Drive special handling
    if (url.includes('drive.google.com')) {
      // Convert Google Drive sharing URL to embedded viewer
      const fileIdMatch = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (fileIdMatch) {
        return `https://drive.google.com/file/d/${fileIdMatch[1]}/preview`;
      }
    }
    
    // Microsoft Office formats via Google Docs viewer
    if (lowerUrl.endsWith('.docx') || lowerUrl.endsWith('.doc') || 
        lowerUrl.endsWith('.xlsx') || lowerUrl.endsWith('.pptx')) {
      return `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
    }
    
    // Fallback: try direct access first, then Google Docs viewer
    return url;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl h-[95vh] flex flex-col p-4">
        <DialogHeader className="pb-4">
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

        <div className="flex-1 overflow-hidden rounded-lg border bg-muted/10 min-h-[85vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Đang tải CV...</p>
            </div>
          ) : cvUrl ? (
            <div className="w-full h-full relative min-h-[85vh]">
              <iframe
                src={getViewerUrl(cvUrl)}
                className="w-full h-[85vh] border-0"
                title="CV Preview"
                sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-downloads"
                loading="lazy"
                onLoad={() => {
                  console.log('✅ [CVViewerDialog] Iframe loaded successfully');
                }}
                onError={() => {
                  console.error('❌ [CVViewerDialog] Iframe failed to load');
                  toast({
                    title: "Lỗi tải CV",
                    description: "Không thể hiển thị CV. Thử mở trong tab mới.",
                    variant: "destructive"
                  });
                }}
              />
              {/* Debug info - More prominent */}
              <div className="absolute bottom-2 left-2 bg-red-600 text-white text-sm px-3 py-2 rounded shadow">
                <div>Original: {cvUrl?.substring(0, 40)}...</div>
                <div>Viewer: {getViewerUrl(cvUrl).substring(0, 40)}...</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-6">
              <FileText className="h-20 w-20 opacity-20" />
              <div className="text-center space-y-4 max-w-md">
                <h3 className="font-semibold text-lg">Chưa có CV lưu trữ</h3>
                <div className="space-y-2 text-sm">
                  <p>Ứng viên <strong>{candidateName}</strong> chưa có CV trong hệ thống.</p>
                  <p className="text-muted-foreground/70">
                    Đây có thể là ứng viên cũ từ trước khi có tính năng lưu trữ CV.
                  </p>
                </div>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                  <h4 className="font-medium text-blue-900 mb-2">💡 Gợi ý giải quyết:</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Liên hệ ứng viên để gửi lại CV</li>
                    <li>• Upload CV thủ công qua form "Sửa ứng viên"</li>
                    <li>• Sử dụng tính năng "Import CV" nếu có file</li>
                  </ul>
                </div>

                <div className="flex gap-2 justify-center pt-2">
                  <Button
                    variant="outline" 
                    size="sm"
                    onClick={() => onOpenChange(false)}
                  >
                    Đóng
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      onOpenChange(false);
                      toast({
                        title: "Hướng dẫn",
                        description: "Vào 'Sửa ứng viên' để thêm link CV hoặc upload file mới"
                      });
                    }}
                  >
                    Hướng dẫn thêm CV
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
