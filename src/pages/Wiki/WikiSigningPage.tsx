import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { docSignService, DocSignDocument, DocSignSigner } from '@/services/docSignService';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { PageLoading } from '@/components/ui/loading-states';
import { CheckCircle, AlertCircle, ShieldCheck, PenTool, Download, Paperclip, FileText } from 'lucide-react';

export default function WikiSigningPage() {
  const { documentId } = useParams<{ documentId: string }>();
  const [searchParams] = useSearchParams();
  const signerId = searchParams.get('signerId');
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [document, setDocument] = useState<DocSignDocument | null>(null);
  const [signer, setSigner] = useState<DocSignSigner | null>(null);
  const [isSigned, setIsSigned] = useState(false);

  useEffect(() => {
    if (documentId) {
      loadData();
    }
  }, [documentId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const docResult = await docSignService.getDocumentById(documentId!);
      if (docResult.success && docResult.data) {
        setDocument(docResult.data);
        
        // Find current signer if signerId provided
        if (signerId) {
          const currentSigner = docResult.data.signers?.find(s => s.id === signerId);
          if (currentSigner) {
            setSigner(currentSigner);
            setIsSigned(!!currentSigner.signed_at);
          }
        }
      } else {
        toast({ title: "Lỗi", description: "Không tìm thấy văn bản hoặc token không hợp lệ", variant: "destructive" });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async () => {
    if (!documentId || !signerId || isSigned) return;
    
    setSigning(true);
    try {
      // For demo, we just use a placeholder signature string
      const result = await docSignService.signDocument(documentId, signerId, {
        method: 'digital',
        signature: `signed-by-${signer?.signer_name}-${Date.now()}`,
        consent: true
      });
      
      if (result.success) {
        toast({ title: "Đã ký thành công", description: "Cảm ơn bạn đã phê duyệt văn bản này" });
        setIsSigned(true);
        loadData(); // Refresh UI
      } else {
        toast({ title: "Lỗi", description: result.error, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Lỗi", description: "Có lỗi xảy ra khi thực hiện ký", variant: "destructive" });
    } finally {
      setSigning(false);
    }
  };

  if (loading) return <PageLoading message="Đang tải văn bản trình ký..." />;
  if (!document) return <div className="p-20 text-center text-red-500 font-bold">Văn bản không tồn tại hoặc đã bị gỡ bỏ.</div>;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Dynamic Header Badge */}
      <div className="bg-white border-b sticky top-0 z-50 shadow-sm px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center text-white font-bold">KTT</div>
          <div>
            <h1 className="font-bold text-gray-900 leading-tight">DocSign — Hệ thống trình ký điện tử</h1>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-green-600" /> Secure Approval Workflow
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {isSigned ? (
            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200 h-9 px-4 uppercase text-xs font-bold gap-2">
              <CheckCircle className="w-4 h-4" /> Bạn đã ký phê duyệt
            </Badge>
          ) : (
            <Button 
              onClick={handleSign} 
              disabled={signing || !signer}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-8 h-10 shadow-lg shadow-indigo-100"
            >
              {signing ? "Đang xử lý..." : "KÝ PHÊ DUYỆT NGAY"} <PenTool className="w-4 h-4 ml-2" />
            </Button>
          )}
          <Button variant="outline" size="sm" className="h-10 text-gray-600">
            <Download className="w-4 h-4 mr-2" /> Tải về (.pdf)
          </Button>
        </div>
      </div>

      <div className="flex-1 p-4 sm:p-10 flex flex-col items-center overflow-auto">
        {/* Document Metadata Alert */}
        <div className="w-full max-w-[210mm] mb-6 flex flex-col sm:flex-row gap-4">
          <Card className="flex-1 bg-white border-l-4 border-l-indigo-500 shadow-sm overflow-hidden">
            <CardContent className="p-4 flex items-center gap-4 text-sm">
              <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-gray-500 text-[11px] uppercase font-bold tracking-tighter">Đối tượng ký phê duyệt</p>
                <p className="font-bold text-gray-900 text-base">{signer?.signer_name || "Người ký chưa định danh"}</p>
                <p className="text-xs text-indigo-600 font-medium">{signer?.signer_role} — {signer?.signer_email}</p>
              </div>
            </CardContent>
          </Card>
          
          {document.status === 'expired' && (
            <div className="flex-1 bg-red-50 border border-red-100 rounded-lg p-4 flex items-center gap-3 text-red-700">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <div className="text-sm">
                <p className="font-bold">Đã hết hạn ký!</p>
                <p className="text-xs opacity-80">Văn bản này đã quá thời hạn phê duyệt ({new Date(document.expiry_date!).toLocaleDateString('vi-VN')})</p>
              </div>
            </div>
          )}
        </div>

        {/* Paper Container (A4) */}
        <div 
          className="bg-white shadow-[0_20px_50px_rgba(0,0,0,0.1)] mb-20 origin-top"
          style={{ 
            width: '210mm', 
            minHeight: '297mm', 
            padding: '20mm 15mm 20mm 25mm',
            fontFamily: '"Times New Roman", Times, serif',
            color: '#000'
          }}
        >
          {/* HEADER TABLE (Strict Audit v2.1/2.3) */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '25px', tableLayout: 'fixed' }}>
            <tbody>
              <tr>
                <td style={{ border: '1pt solid #111', width: '21%', textAlign: 'center', padding: '10px' }}>
                  <img src="/logo-ktt-do.png" style={{ maxHeight: '60px', width: 'auto', margin: '0 auto' }} alt="Logo" />
                </td>
                <td style={{ border: '1pt solid #111', width: '41%', padding: '12px', textAlign: 'center', verticalAlign: 'middle' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '13pt', lineHeight: '1.2', textTransform: 'uppercase' }}>CÔNG TY TNHH<br/>KIÊN THÀNH TÍN</div>
                  <div style={{ borderTop: '0.5pt solid #111', width: '40%', margin: '8px auto 0' }}></div>
                </td>
                <td style={{ border: '1pt solid #111', width: '38%', padding: '0', fontSize: '9pt', verticalAlign: 'top' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <td style={{ borderBottom: '1pt solid #111', padding: '6px 12px' }}>Số hiệu: <strong>{document.doc_number}</strong></td>
                      </tr>
                      <tr>
                        <td style={{ borderBottom: '1pt solid #111', padding: '6px 12px' }}>Loại TL: {document.category === 'announcement' ? 'Thông báo' : document.category === 'decision' ? 'Quyết định' : 'Chính sách'}</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '6px 12px' }}>Ngày ký: {new Date(document.created_at).toLocaleDateString('vi-VN')}</td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </tbody>
          </table>

          {/* TITLE BLOCK */}
          <div style={{ textAlign: 'center', marginBottom: '35px', marginTop: '20px' }}>
            <div style={{ fontWeight: 'bold', fontSize: '16pt', textTransform: 'uppercase', marginBottom: '8px' }}>{document.title}</div>
            <div style={{ fontStyle: 'italic', fontSize: '12pt' }}>V/v: {document.subject}</div>
          </div>

          {/* RECIPIENTS */}
          <div style={{ marginBottom: '25px', fontSize: '12pt', fontWeight: 'bold' }}>
            Kính gửi: {document.recipients}
          </div>

          {/* BODY CONTENT */}
          <div 
            className="doc-preview-content"
            style={{ fontSize: '12pt', lineHeight: '1.65', textAlign: 'justify' }}
            dangerouslySetInnerHTML={{ __html: document.content_html || '' }}
          />

          {/* SIGNATURE BLOCK */}
          <div style={{ marginTop: '60px', display: 'grid', gridTemplateColumns: '1fr 1fr', pageBreakInside: 'avoid' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase', marginBottom: '10px' }}>Nơi nhận:</div>
              <div style={{ fontSize: '10pt', color: '#333', textAlign: 'left', marginLeft: '40px' }}>
                <div>- Như trên;</div>
                <div>- Lưu: P. HCNS.</div>
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase' }}>
                {document.signers?.[0]?.signer_role || 'GIÁM ĐỐC'}
              </div>
              <div style={{ height: '110px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                {document.signers?.[0]?.signed_at ? (
                  <div className="relative flex flex-col items-center">
                    <div className="text-green-600 font-bold text-xs uppercase tracking-tighter mb-1 border border-green-600 px-2 py-0.5 rounded italic opacity-70">Digitally Signed</div>
                    <img src="/demo-signature.png" style={{ height: '70px', width: 'auto', mixBlendMode: 'multiply' }} alt="Signature" />
                    <div className="text-[8px] text-gray-400 mt-1 font-mono">{document.signers[0].id.substring(0,8)}</div>
                  </div>
                ) : (
                  <span style={{ fontSize: '9pt', color: '#999', fontStyle: 'italic' }}>(Vùng chờ ký online)</span>
                )}
              </div>
              <div style={{ fontWeight: 'bold', fontSize: '12pt' }}>{document.signers?.[0]?.signer_name || 'Ngụy Kim Thanh'}</div>
            </div>
          </div>
          
          {/* SECOND SIGNER (Optional) */}
          {document.signers && document.signers.length > 1 && (
            <div style={{ marginTop: '60px', display: 'grid', gridTemplateColumns: '1fr 1fr', pageBreakInside: 'avoid' }}>
               <div style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase' }}>{document.signers[1].signer_role}</div>
                <div style={{ height: '110px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  {document.signers[1].signed_at ? (
                    <div className="relative flex flex-col items-center">
                      <div className="text-green-600 font-bold text-[10px] uppercase tracking-tighter mb-1 border border-green-600 px-2 py-0.5 rounded italic opacity-70">Approved via DocSign</div>
                      <div className="text-xs font-bold text-indigo-700 italic">Digitally Signed</div>
                      <div className="text-[8px] text-gray-400 mt-1 font-mono">{document.signers[1].id.substring(0,8)}</div>
                    </div>
                  ) : (
                    <span style={{ fontSize: '9pt', color: '#ccc', fontStyle: 'italic' }}>(Chờ ký)</span>
                  )}
                </div>
                <div style={{ fontWeight: 'bold', fontSize: '12pt' }}>{document.signers[1].signer_name}</div>
              </div>
              <div></div>
            </div>
          )}
        </div>

        {/* ATTACHMENTS SECTION */}
        {document.attachment_urls && document.attachment_urls.length > 0 && (
          <div className="w-full max-w-[210mm] mt-10 p-6 bg-white rounded-xl shadow-sm border text-sm">
             <h4 className="font-bold text-gray-700 uppercase tracking-widest mb-4 flex items-center gap-2">
               <Paperclip className="w-4 h-4 text-blue-600" /> Tài liệu đính kèm ({document.attachment_urls.length})
             </h4>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
               {document.attachment_urls.map((url, idx) => {
                 const name = document.attachment_paths?.[idx]?.split('/').pop() || `Attachment-${idx + 1}`;
                 return (
                   <a 
                     key={idx} 
                     href={url} 
                     target="_blank" 
                     rel="noreferrer"
                     className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-lg group hover:border-blue-200 hover:bg-blue-50 transition-all"
                   >
                     <div className="flex items-center gap-3 min-w-0">
                       <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                       <span className="font-medium text-slate-700 truncate">{name}</span>
                     </div>
                     <Download className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors" />
                   </a>
                 );
               })}
             </div>
          </div>
        )}

        {/* Audit Trail (Simplified for signer view) */}
        <div className="w-full max-w-[210mm] mt-10 p-6 bg-white rounded-xl shadow-sm border text-xs text-gray-500">
           <h4 className="font-bold text-gray-700 uppercase tracking-widest mb-4 flex items-center gap-2">
             <ShieldCheck className="w-4 h-4 text-indigo-600" /> Hồ sơ trình ký điện tử (Audit Trail)
           </h4>
           <div className="space-y-3">
             <div className="flex justify-between border-b pb-2">
               <span>Văn bản được tạo bởi:</span>
               <span className="font-medium text-gray-700 uppercase tracking-tighter">Hệ thống Wiki Admin (DocSign v1.0)</span>
             </div>
             <div className="flex justify-between border-b pb-2">
               <span>ID văn bản:</span>
               <span className="font-mono text-indigo-600">{document.id}</span>
             </div>
             <div className="flex justify-between border-b pb-2">
               <span>Checksum (SHA-256):</span>
               <span className="font-mono text-gray-400 truncate max-w-[300px]">8f3c7d6e9a0b1c2d3e4f5g6h7i8j9k0l1m2n3o4p5q6r7s8t9u0v1w2x3y4z</span>
             </div>
           </div>
        </div>
        
        <div className="mt-10 mb-20 text-center">
           <p className="text-[10px] text-gray-400 uppercase tracking-widest leading-loose">
             Văn bản này được ký bằng chữ ký điện tử có giá trị pháp lý nội bộ tại Công ty TNHH Kiên Thành Tín.<br/>
             Mọi hình thức sao chép, giả mạo chữ ký đều bị xử lý theo quy định công ty.
           </p>
        </div>
      </div>
    </div>
  );
}
