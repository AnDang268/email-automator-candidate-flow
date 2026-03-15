import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../integrations/supabase/client';
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

import SignatureCanvas from 'react-signature-canvas';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { CheckCircle2 } from 'lucide-react';

export default function HandoverSigningPage() {
    const { token } = useParams<{ token: string }>();
    const [handoverData, setHandoverData] = useState<any>(null);
    const [receiverName, setReceiverName] = useState('');
    const [department, setDepartment] = useState('');
    const [loading, setLoading] = useState(true);
    const [signing, setSigning] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const [driveUrl, setDriveUrl] = useState('');
    const sigCanvas = useRef<SignatureCanvas>(null);
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchSystemSettings();
        if (token) {
            fetchHandoverData();
        }
    }, [token]);

    // Function to fetch system settings (e.g., drive URL)
    const fetchSystemSettings = async () => {
        const { data, error } = await supabase
            .from('system_settings')
            .select('value')
            .eq('key', 'handover_drive_url')
            .single();

        if (data) {
            setDriveUrl(data.value);
        } else if (error) {
            console.error("Error fetching system settings:", error);
            // Optionally toast an error or set a default URL
        }
    };

    // Function to fetch handover data
    const fetchHandoverData = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('asset_handovers')
            .select('*, employees(full_name, department)')
            .eq('token', token)
            .single();

        if (error) {
            toast.error("Không tìm thấy yêu cầu bàn giao.");
        } else {
            // Override static Handover details with live dynamic values from db if available
            try {
                let filterId = data.batch_id;
                let queryCol = 'batch_id';
                if (!filterId) {
                    if (data.resources?.resources?.length > 0) {
                        filterId = data.resources.resources[0].id;
                        queryCol = 'id';
                    } else if (data.resources?.id) {
                        filterId = data.resources.id;
                        queryCol = 'id';
                    }
                }
                
                if (filterId) {
                    const { data: ud } = await supabase.from('user_resources').select('sender_name, sender_dept, it_name, it_dept, handover_date').eq(queryCol, filterId).limit(1).maybeSingle();
                    if (ud) {
                        if (ud.sender_name) data.resources.senderName = ud.sender_name;
                        if (ud.sender_dept) data.resources.senderDept = ud.sender_dept;
                        if (ud.it_name) data.resources.itName = ud.it_name;
                        if (ud.it_dept) data.resources.itDept = ud.it_dept;
                        if (ud.handover_date) data.resources.created_at = ud.handover_date;
                    }
                }
            } catch (err) {
                console.warn("Could not fetch dynamic sender details", err);
            }

            setHandoverData(data);
            if (data.employees) {
                // Handle array or object based on join
                const emp = Array.isArray(data.employees) ? data.employees[0] : data.employees;
                setReceiverName(emp?.full_name);
                setDepartment(emp?.department);
            }
        }
        setLoading(false);
    };

    const clearSignature = () => {
        if (sigCanvas.current) {
            sigCanvas.current.clear();
        }
    };

    const handleConfirmSignature = () => {
        if (sigCanvas.current?.isEmpty()) {
            toast.error("Vui lòng ký tên trước khi tiếp tục.");
            return;
        }
        setIsConfirming(true);
    };

    const handleCancelConfirmation = () => {
        setIsConfirming(false);
        if (sigCanvas.current) {
            sigCanvas.current.clear();
        }
    };

    const saveSignature = async () => {
        setSigning(true);
        try {
            const canvas = sigCanvas.current?.getTrimmedCanvas();
            if (!canvas) {
                toast.error("Không thể chuẩn bị chữ ký.");
                return;
            }

            const blob = await new Promise<Blob | null>((resolve) => {
                canvas.toBlob(resolve, 'image/png');
            });

            if (!blob) {
                toast.error("Không thể xử lý chữ ký.");
                return;
            }

            const fileName = `${token}_${Date.now()}.png`;
            const { error: uploadError } = await supabase.storage
                .from('handovers')
                .upload(fileName, blob);

            let publicUrl = '';
            if (!uploadError) {
                const { data: publicData } = supabase.storage.from('handovers').getPublicUrl(fileName);
                publicUrl = publicData.publicUrl;
            } else {
                console.error("Upload failed", uploadError);
                toast.error("Không thể lưu ảnh chữ ký, vui lòng thử lại.");
                return;
            }

            const { error } = await supabase
                .from('asset_handovers')
                .update({
                    status: 'SIGNED',
                    signed_at: new Date().toISOString(),
                    signature_url: publicUrl,
                })
                .eq('id', handoverData.id);

            if (error) throw error;

      toast.success("Đã ký nhận thành công!");
      const now = new Date().toISOString();
      setHandoverData({ ...handoverData, status: 'SIGNED', signed_at: now, signature_url: publicUrl });
      setIsConfirming(false);
      
      // Force reload or redirect after success to ensure state is completely clean
      // but keeping it simple for now as we updated local state.

        } catch (error) {
            console.error('Error saving signature:', error);
            toast.error('Có lỗi khi lưu chữ ký.');
        } finally {
            setSigning(false);
        }
    };

    const handleResign = async () => {
        if (!confirm("Bạn có chắc chắn muốn ký lại? Chữ ký cũ sẽ bị xóa bỏ.")) return;
        setSigning(true);
        try {
            const { error } = await supabase
                .from('asset_handovers')
                .update({
                    status: 'PENDING',
                    signed_at: null,
                    signature_url: null,
                })
                .eq('id', handoverData.id);

            if (error) throw error;
            
            setHandoverData({ ...handoverData, status: 'PENDING', signed_at: null, signature_url: null });
            toast.success("Đã xóa chữ ký cũ, vui lòng ký lại.");
        } catch (error) {
            console.error('Error resetting signature:', error);
            toast.error('Có lỗi khi yêu cầu ký lại.');
        } finally {
            setSigning(false);
        }
    };

    const handleDownloadPDF = async () => {
        if (!printRef.current || !handoverData) return;

        try {
            const toastId = toast.loading("Đang chuẩn bị bản PDF...");
            const element = printRef.current;
            
            // Temporary styles to ensure clean capture
            const originalStyle = element.style.cssText;
            element.style.width = "800px"; // Fixed width for consistent aspect ratio
            element.style.padding = "20px"; // Internal margin for the capture
            
            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                allowTaint: true,
                logging: false,
                backgroundColor: "#ffffff",
                windowWidth: 800
            });
            
            // Restore original styles
            element.style.cssText = originalStyle;

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            
            // Standard A4 margin (mm)
            const margin = 10;
            const contentWidth = pdfWidth - (2 * margin);
            const contentHeight = (canvas.height * contentWidth) / canvas.width;

            // Add the image with margins
            pdf.addImage(imgData, 'PNG', margin, margin, contentWidth, contentHeight);

            const snapshot = handoverData.resources || {};
            const rName = snapshot.employee_name || receiverName || 'Nguoi Nhan';
            const rDate = snapshot.created_at || handoverData.created_at;
            const dateObj = new Date(rDate);
            const dateStr = `${String(dateObj.getDate()).padStart(2, '0')}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${dateObj.getFullYear()}`;
            const fileName = `BBBG ${rName}, ${dateStr}.pdf`;

            pdf.save(fileName);
            toast.dismiss(toastId);
            toast.success("Đã tải xuống PDF!");
        } catch (error) {
            console.error("PDF generation failed:", error);
            toast.error("Lỗi khi tạo PDF.");
        }
    };

    if (loading) return <div className="p-8 text-center">Đang tải...</div>;
    if (!handoverData) return <div className="p-8 text-center text-red-500">Yêu cầu không hợp lệ hoặc đã hết hạn.</div>;

    const resourcesSnapshot = handoverData.resources?.resources || handoverData.resources || [];
    const resources = Array.isArray(resourcesSnapshot) ? resourcesSnapshot : [];

    // Use snapshot info if available, fallback to joined data or state
    const displayReceiverName = handoverData.resources?.employee_name || receiverName || '....................';
    const displayEmployeeCode = handoverData.resources?.employee_code || handoverData.employees?.employee_code || '';
    const displayDepartment = handoverData.resources?.department || department || '....................';
    const displayDate = handoverData.resources?.created_at || handoverData.created_at;

    return (
        <div className="min-h-screen bg-gray-200 p-4 md:p-12 flex flex-col items-center overflow-auto">
            {/* Status Banner */}
            {handoverData.status === 'SIGNED' && (
                <div className="w-full md:w-[210mm] mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-4 animate-in fade-in slide-in-from-top-4 duration-500 shadow-sm print:hidden">
                    <div className="bg-green-100 p-2 rounded-full">
                        <CheckCircle2 className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                        <h4 className="font-bold text-green-900">Biên bản đã được ký nhận thành công</h4>
                        <p className="text-sm text-green-700">
                            Xác nhận hoàn tất vào lúc: {new Date(handoverData.signed_at).toLocaleString('vi-VN')}
                        </p>
                    </div>
                </div>
            )}

            {/* Simulation of A4 Portrait Paper */}
            <Card className="shadow-2xl print:shadow-none w-full md:w-[210mm] min-h-[297mm] bg-white mx-auto overflow-hidden">
                <div ref={printRef}>
                    <CardContent className="p-6 md:p-10 bg-white relative" style={{ fontFamily: '"Times New Roman", Times, serif' }}>

                    {/* ═══ HEADER TABLE (Matching Print Template) ═══ */}
                    {(() => {
                        const dateObj = new Date(displayDate);
                        const dateStr = `${String(dateObj.getDate()).padStart(2, '0')}/${String(dateObj.getMonth() + 1).padStart(2, '0')}/${dateObj.getFullYear()}`;
                        const cell = (extra: React.CSSProperties = {}): React.CSSProperties => ({
                            border: '1px solid #000',
                            padding: '3px 7px',
                            verticalAlign: 'middle',
                            ...extra,
                        });

                        return (
                            <>
                                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 12 }}>
                                    <tbody>
                                        <tr>
                                            <td rowSpan={4} style={cell({ width: 130, textAlign: 'center' })}>
                                                <img
                                                    src="/logo-ktt-do.png"
                                                    alt="KTT Logo"
                                                    style={{ maxWidth: 100, height: 'auto', display: 'block', margin: '0 auto' }}
                                                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                                />
                                            </td>
                                            <td rowSpan={2} style={cell({ textAlign: 'center', fontWeight: 'bold', fontSize: '12pt', verticalAlign: 'middle' })}>
                                                CTY TNHH KIÊN THÀNH TÍN
                                            </td>
                                            <td style={cell({ fontSize: '9pt', color: '#333', width: 120 })}>Mã số Tài liệu:</td>
                                            <td style={cell({ fontWeight: 'bold', fontSize: '10pt', width: 150 })}>KTT-P.NSHC-QT01-F06</td>
                                        </tr>
                                        <tr>
                                            <td style={cell({ fontSize: '9pt', color: '#333' })}>Phiên bản:</td>
                                            <td style={cell({ fontWeight: 'bold', fontSize: '10pt' })}>01</td>
                                        </tr>
                                        <tr>
                                            <td rowSpan={2} style={cell({ textAlign: 'center', fontWeight: 'bold', fontSize: '13pt', verticalAlign: 'middle' })}>
                                                BIÊN BẢN BÀN GIAO TÀI SẢN
                                            </td>
                                            <td style={cell({ fontSize: '9pt', color: '#333' })}>Ngày hiệu lực:</td>
                                            <td style={cell({ fontWeight: 'bold', fontSize: '10pt' })}>{dateStr}</td>
                                        </tr>
                                        <tr>
                                            <td style={cell({ fontSize: '9pt', color: '#333' })}>Số trang:</td>
                                            <td style={cell({ fontWeight: 'bold', fontSize: '10pt' })}>01</td>
                                        </tr>
                                    </tbody>
                                </table>

                                {/* ═══ SECTION I: THÀNH PHẦN THAM DỰ ═══ */}
                                <div style={{ fontWeight: 'bold', margin: '14px 0 8px', fontSize: '12pt' }}>
                                    I/ THÀNH PHẦN THAM DỰ:
                                </div>
                                <div style={{ marginLeft: 32, lineHeight: 1.9, fontSize: '12pt' }}>
                                    {[
                                        { label: '1/ Bên A - Người bàn giao:', name: handoverData.resources?.senderName || 'Trần Thúy Ngọc', dept: handoverData.resources?.senderDept || 'Nhân sự' },
                                        { label: '   - Người bàn giao:', name: handoverData.resources?.itName || 'Đặng Hoàng Ân', dept: handoverData.resources?.itDept || 'IT' },
                                        { label: '2/ Bên B - Người nhận bàn giao:', name: `${displayReceiverName}${displayEmployeeCode ? ` (${displayEmployeeCode})` : ''}`, dept: displayDepartment }
                                    ].map((row, idx) => (
                                        <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 250px', alignItems: 'baseline', marginBottom: 2 }}>
                                            <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                <span style={{ whiteSpace: 'pre' }}>{row.label}</span>&nbsp;
                                                <strong>{row.name}</strong>
                                            </div>
                                            <div>Bộ phận: {row.dept}</div>
                                        </div>
                                    ))}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 250px', alignItems: 'baseline' }}>
                                        <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            3/ Ngày bàn giao:&nbsp;<strong>{dateStr}</strong>
                                        </div>
                                        {(handoverData.batch_id || handoverData.id) && String(handoverData.batch_id || handoverData.id).startsWith('BBBG') && (
                                        <div>
                                            BBBG số:&nbsp;<strong>{handoverData.batch_id || handoverData.id}</strong>
                                        </div>
                                        )}
                                    </div>
                                </div>

                                {/* ═══ SECTION II: NỘI DUNG BÀN GIAO ═══ */}
                                <div style={{ fontWeight: 'bold', margin: '16px 0 8px', fontSize: '12pt' }}>
                                    II/ NỘI DUNG BÀN GIAO:
                                </div>
                                <div style={{ marginBottom: 10, fontSize: '12pt' }}>
                                    Bên A tiến hành bàn giao tài sản cho Bên B như sau:
                                </div>

                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11pt' }}>
                                    <thead>
                                        <tr style={{ background: '#d9d9d9', fontWeight: 'bold', textAlign: 'center' }}>
                                            {['STT', 'Tên tài sản / Thông tin chi tiết', 'Hiện trạng', 'Số lượng', 'Ghi chú'].map(h => (
                                                <th key={h} style={{ border: '1px solid #000', padding: '6px 8px', fontWeight: 'bold', textAlign: 'center', verticalAlign: 'middle' }}>{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {resources.length > 0 ? (
                                            resources.map((item: any, index: number) => (
                                                <tr key={index}>
                                                    <td style={{ border: '1px solid #000', padding: '6px', textAlign: 'center', verticalAlign: 'middle' }}>{index + 1}</td>
                                                    <td style={{ border: '1px solid #000', padding: '6px 10px', textAlign: 'center', verticalAlign: 'middle' }}>
                                                        <div style={{ fontWeight: 'bold' }}>{item.resource_name}</div>
                                                        <div style={{ fontSize: '10pt', marginTop: 4, color: '#444' }}>
                                                            {item.email && <div>• Email: {item.email}</div>}
                                                            {item.username && <div>• User: {item.username}</div>}
                                                            {item.device_serial && <div>• S/N: {item.device_serial}</div>}
                                                            {item.license_key && <div>• Key: {item.license_key}</div>}
                                                            {item.version && <div>• Phiên bản: {item.version}</div>}
                                                        </div>
                                                    </td>
                                                    <td style={{ border: '1px solid #000', padding: '6px 2px', textAlign: 'center', verticalAlign: 'middle' }}>
                                                        {item.condition}
                                                    </td>
                                                    <td style={{ border: '1px solid #000', padding: '6px 2px', textAlign: 'center', verticalAlign: 'middle' }}>
                                                        {item.quantity ? String(item.quantity).padStart(2, '0') : '01'}
                                                    </td>
                                                    <td style={{ border: '1px solid #000', padding: '6px 2px', textAlign: 'center', verticalAlign: 'middle' }}>
                                                        {item.notes ? item.notes.split(/\\n|\n/).map((line: string, i: number) => (
                                                            <React.Fragment key={i}>
                                                                {line}
                                                                {i < item.notes.split(/\\n|\n/).length - 1 && <br />}
                                                            </React.Fragment>
                                                        )) : ''}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} style={{ border: '1px solid #000', padding: 20, textAlign: 'center', fontStyle: 'italic' }}>Không có dữ liệu tài sản</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>

                                {/* Terms & Footer */}
                                <div style={{ margin: '14px 0', fontSize: '12pt' }}>
                                    Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc.
                                </div>
                                <div style={{ fontStyle: 'italic', fontWeight: 'bold', fontSize: '12pt', margin: '8px 0 20px' }}>
                                    Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.
                                </div>

                                {/* Signatures Table (Matching Print Template) */}
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <tbody>
                                        <tr>
                                            <td style={{ border: '1px solid #000', padding: 8, textAlign: 'center', fontWeight: 'bold', fontSize: '11pt', width: '50%' }}>
                                                CHỮ KÝ BÊN GIAO
                                            </td>
                                            <td style={{ border: '1px solid #000', padding: 8, textAlign: 'center', fontWeight: 'bold', fontSize: '11pt' }}>
                                                CHỮ KÝ BÊN NHẬN
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style={{ border: '1px solid #000', borderTop: 'none', height: 120, padding: 12, verticalAlign: 'bottom', textAlign: 'center' }}>
                                                <div className="flex flex-col items-center justify-center mb-1">
                                                    <p className="text-gray-400 italic text-xs mb-1">(Đã xác nhận bởi hệ thống)</p>
                                                    <p style={{ fontSize: '10pt', fontWeight: 'bold' }}>{handoverData.resources?.itName || 'Đặng Hoàng Ân'}</p>
                                                </div>
                                            </td>
                                            <td style={{ border: '1px solid #000', borderTop: 'none', height: 120, padding: 12, verticalAlign: 'bottom', textAlign: 'center' }}>
                                                {handoverData.status === 'SIGNED' ? (
                                                    <div className="flex flex-col items-center justify-center mb-1">
                                                        {handoverData.signature_url ? (
                                                            <img 
                                                                src={handoverData.signature_url} 
                                                                alt="Signature" 
                                                                style={{ height: 80, objectFit: 'contain', marginBottom: 4 }} 
                                                            />
                                                        ) : (
                                                            <div className="h-[80px] flex items-center justify-center text-gray-400 italic text-xs">Không tìm thấy chữ ký</div>
                                                        )}
                                                        <p style={{ fontSize: '10pt', fontWeight: 'bold' }}>{displayReceiverName}</p>
                                                        <p className="text-[10px] text-green-600 font-bold uppercase mt-1 mb-2">Đã ký Digital {dateStr}</p>
                                                        <Button variant="outline" size="sm" onClick={handleResign} className="print:hidden h-6 text-[10px] border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700">Yêu cầu ký lại</Button>
                                                    </div>
                                                ) : (
                                                    <div className="print:hidden">
                                                        <div className="border border-dashed border-gray-300 rounded mb-2 bg-gray-50 flex flex-col items-center p-1">
                                                            <div className={isConfirming ? 'hidden' : 'block'}>
                                                                <SignatureCanvas
                                                                    ref={sigCanvas}
                                                                    penColor="blue"
                                                                    canvasProps={{ width: 300, height: 120, className: 'sigCanvas border bg-white rounded' }}
                                                                />
                                                            </div>
                                                            
                                                            {isConfirming && (
                                                                <div className="flex flex-col items-center justify-center h-[120px] bg-blue-50 w-full rounded border border-blue-200 px-4 text-center">
                                                                    <p className="text-blue-800 font-bold text-sm mb-2">Xác nhận gửi biên bản này?</p>
                                                                    <p className="text-[10px] text-blue-600 mb-3">Sau khi xác nhận bạn sẽ không thể chỉnh sửa.</p>
                                                                    <div className="flex gap-2">
                                                                        <Button variant="outline" size="sm" onClick={handleCancelConfirmation} className="h-7 text-xs border-blue-300 text-blue-700 bg-white">Xóa ký lại</Button>
                                                                        <Button size="sm" onClick={saveSignature} disabled={signing} className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white">
                                                                            {signing ? 'Đang lưu...' : 'Xác nhận gửi'}
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {!isConfirming && (
                                                                <div className="flex gap-2 mt-2">
                                                                    <Button variant="ghost" size="sm" onClick={clearSignature} className="h-7 text-xs">Ký lại</Button>
                                                                    <Button size="sm" onClick={handleConfirmSignature} className="h-7 text-xs bg-blue-600 hover:bg-blue-700">
                                                                        Ký xong
                                                                    </Button>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <p style={{ fontSize: '10pt', fontWeight: 'bold' }}>{displayReceiverName}</p>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </>
                        );
                    })()}
                </CardContent>
            </div>
            </Card>

            {/* Action Bar (Hidden in Print) */}
            {handoverData.status === 'SIGNED' && (
                <div className="mt-8 print:hidden flex flex-col items-center gap-4 bg-white p-6 rounded-lg shadow w-full max-w-4xl border border-blue-200">
                    <h3 className="font-bold text-lg text-blue-800">📁 Các bước tiếp theo</h3>
                    <div className="text-center space-y-2">
                        <p className="text-gray-700">1. Tải biên bản này về máy (PDF).</p>
                        <p className="text-gray-700">2. Nhấn nút mở thư mục Google Drive bên dưới.</p>
                        <p className="text-gray-700">3. Upload file vừa tải vào đó.</p>
                    </div>

                    <div className="flex flex-wrap gap-4 justify-center mt-2">
                        <Button onClick={handleDownloadPDF} className="flex gap-2 bg-green-600 hover:bg-green-700">
                            📥 1. Tải về File PDF
                        </Button>
                        <Button
                            variant="secondary"
                            onClick={() => window.open(driveUrl || 'https://drive.google.com', '_blank')}
                            className="flex gap-2 bg-blue-100 text-blue-700 hover:bg-blue-200"
                            title={driveUrl}
                        >
                            📂 2. Mở Thư mục Bàn giao (Google Drive)
                        </Button>
                    </div>

                    <div className="border-t pt-4 w-full text-center">
                        <Button variant="ghost" onClick={() => window.close()} className="text-gray-500">
                            Đóng cửa sổ
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
