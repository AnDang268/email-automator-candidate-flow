# 📄 Solution: CV Viewer Integration

## 🎯 Mục tiêu
Hiển thị CV gốc của ứng viên trong dialog "Hồ sơ ứng viên" - giữ nguyên format gốc 100%

## 🏗️ Kiến trúc

### 1. Database Schema (✅ Đã có)
```sql
-- candidates table
resume_url TEXT  -- Link to CV file (external or Supabase Storage)
```

### 2. Supabase Storage Setup (Cần tạo)
```bash
# Bucket structure
candidates-cvs/
  └── {candidate_id}/
      ├── original-cv.pdf        # CV gốc
      ├── extracted-text.txt     # Text đã extract (optional)
      └── thumbnail.png          # Preview thumbnail (optional)
```

**Storage Policies:**
```sql
-- Allow authenticated users to read CVs
CREATE POLICY "Authenticated users can view CVs"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'candidates-cvs');

-- Allow service role to upload CVs
CREATE POLICY "Service role can upload CVs"
ON storage.objects FOR INSERT
TO service_role
WITH CHECK (bucket_id = 'candidates-cvs');
```

### 3. File Upload Flow (Khi import CV)
```typescript
// src/services/cvStorageService.ts
export class CVStorageService {
  async uploadCV(candidateId: string, file: File): Promise<string> {
    const fileName = `${candidateId}/original-cv.pdf`;
    
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('candidates-cvs')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true  // Overwrite if exists
      });
    
    if (error) throw error;
    
    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('candidates-cvs')
      .getPublicUrl(fileName);
    
    // Update candidate.resume_url
    await supabase
      .from('candidates')
      .update({ resume_url: publicUrl })
      .eq('id', candidateId);
    
    return publicUrl;
  }
  
  async getCVUrl(candidateId: string): Promise<string | null> {
    const { data } = await supabase
      .from('candidates')
      .select('resume_url')
      .eq('id', candidateId)
      .single();
    
    return data?.resume_url || null;
  }
}
```

### 4. UI Component (PDF Viewer)
```tsx
// src/components/CVViewerDialog.tsx
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, ExternalLink, FileText } from 'lucide-react';

export function CVViewerDialog({ 
  candidateId, 
  open, 
  onOpenChange 
}: {
  candidateId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [cvUrl, setCvUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open && candidateId) {
      fetchCVUrl();
    }
  }, [open, candidateId]);

  const fetchCVUrl = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('candidates')
        .select('resume_url')
        .eq('id', candidateId)
        .single();
      
      setCvUrl(data?.resume_url || null);
    } catch (error) {
      console.error('Failed to fetch CV:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              CV Ứng viên
            </span>
            <div className="flex gap-2">
              {cvUrl && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(cvUrl, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Mở tab mới
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const a = document.createElement('a');
                      a.href = cvUrl;
                      a.download = `CV-${candidateId}.pdf`;
                      a.click();
                    }}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Tải xuống
                  </Button>
                </>
              )}
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden rounded-lg border">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          ) : cvUrl ? (
            <iframe
              src={`${cvUrl}#toolbar=0`}
              className="w-full h-full"
              title="CV Preview"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <FileText className="h-16 w-16 mb-4 opacity-50" />
              <p>Không tìm thấy CV</p>
              <p className="text-sm">Ứng viên chưa upload CV hoặc link đã hết hạn</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

### 5. Integration vào CandidateDetailDialog
```tsx
// src/components/CandidateDetailDialog.tsx
import { CVViewerDialog } from './CVViewerDialog';

export function CandidateDetailDialog({ candidate, ... }) {
  const [showCVViewer, setShowCVViewer] = useState(false);

  return (
    <>
      <Dialog ...>
        {/* Existing content */}
        
        {/* Add button to view CV */}
        <Button
          variant="outline"
          onClick={() => setShowCVViewer(true)}
          className="hover:bg-blue-50"
        >
          <FileText className="h-4 w-4 mr-2" />
          Xem CV gốc
        </Button>
      </Dialog>

      {/* CV Viewer Dialog */}
      <CVViewerDialog
        candidateId={candidate.id}
        open={showCVViewer}
        onOpenChange={setShowCVViewer}
      />
    </>
  );
}
```

## 📊 Chi phí & Giới hạn

### Supabase Free Tier
- **Storage**: 1GB (đủ cho ~1000 CV @ 1MB/file)
- **Bandwidth**: 2GB/tháng (đủ cho ~2000 views)
- **Pricing**: Free tier đủ cho startup/SME

### Nếu vượt giới hạn
- **Pro Plan**: $25/tháng
  - 100GB storage
  - 200GB bandwidth
  - 500K Edge Function invocations

## ✅ Checklist triển khai

- [ ] 1. Tạo Supabase Storage bucket `candidates-cvs`
- [ ] 2. Setup RLS policies cho bucket
- [ ] 3. Tạo `CVStorageService.ts`
- [ ] 4. Tạo `CVViewerDialog.tsx`
- [ ] 5. Tích hợp vào `ImportCandidatesDialog` (upload CV khi import)
- [ ] 6. Tích hợp vào `CandidateDetailDialog` (button "Xem CV gốc")
- [ ] 7. Test với PDF/DOCX files
- [ ] 8. Thêm fallback nếu không có CV

## 🚀 Ưu tiên triển khai

**Phase 1 (Nhanh - 30 phút):**
- Tạo `CVViewerDialog` component
- Hiển thị CV từ `resume_url` hiện có (external links)
- Không cần upload, chỉ view

**Phase 2 (Đầy đủ - 2 giờ):**
- Setup Supabase Storage
- Implement `CVStorageService`
- Auto-upload CV khi import
- Migration data cũ (nếu có)

---

**Bạn muốn bắt đầu từ Phase nào?**
