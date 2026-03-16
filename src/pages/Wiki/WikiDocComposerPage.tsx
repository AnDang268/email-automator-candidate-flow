import { useNavigate, useParams } from 'react-router-dom';
import { WikiDocComposer } from './components/WikiDocComposer';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { docSignService } from '@/services/docSignService';
import { PageLoading } from '@/components/ui/loading-states';

export default function WikiDocComposerPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { toast } = useToast();
  const [loading, setLoading] = useState(!!id);
  const [initialData, setInitialData] = useState<any>(null);

  useEffect(() => {
    if (id) {
      loadDocument(id);
    }
  }, [id]);

  const loadDocument = async (docId: string) => {
    try {
      const result = await docSignService.getDocumentById(docId);
      if (result.success && result.data) {
        setInitialData(result.data);
      } else {
        toast({
          title: "Lỗi",
          description: result.error || "Không thể tải tài liệu",
          variant: "destructive"
        });
        navigate('/wiki/admin');
      }
    } catch (error) {
      console.error('Error loading doc:', error);
      navigate('/wiki/admin');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = (open: boolean) => {
    if (!open) {
      navigate('/wiki/admin');
    }
  };

  if (loading) {
    return <PageLoading message="Đang tải trình soạn thảo..." />;
  }

  return (
    <div className="fixed inset-0 z-[200] bg-white">
      <WikiDocComposer 
        open={true} 
        onOpenChange={handleClose} 
        initialData={initialData}
      />
    </div>
  );
}
