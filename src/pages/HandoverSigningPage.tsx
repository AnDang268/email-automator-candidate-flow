import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../integrations/supabase/client';
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { ExternalLink } from "lucide-react"; // Import icon
import SignatureCanvas from 'react-signature-canvas';
import { toast } from 'sonner';

export default function HandoverSigningPage() {
    const { token } = useParams<{ token: string }>();
    const [handoverData, setHandoverData] = useState<any>(null);
    const [receiverName, setReceiverName] = useState('');
    const [department, setDepartment] = useState('');
    const [loading, setLoading] = useState(true);
    const [signing, setSigning] = useState(false);
    const [driveUrl, setDriveUrl] = useState('');
    const sigCanvas = useRef<SignatureCanvas>(null);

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

    const saveSignature = async () => {
        if (sigCanvas.current?.isEmpty()) {
            toast.error("Vui lòng ký tên trước khi xác nhận.");
            return;
        }

        setSigning(true);
        try {
            const dataURL = sigCanvas.current?.getTrimmedCanvas().toDataURL('image/png');

            const blob = await (await fetch(dataURL!)).blob();
            const fileName = `${token}_${Date.now()}.png`;
            const { data: uploadData, error: uploadError } = await supabase.storage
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
            setHandoverData({ ...handoverData, status: 'SIGNED', signed_at: new Date().toISOString(), signature_url: publicUrl });

        } catch (error) {
            console.error('Error saving signature:', error);
            toast.error('Có lỗi khi lưu chữ ký.');
        } finally {
            setSigning(false);
        }
    };

    const handleDownloadPDF = () => {
        window.print();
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
        <div className="min-h-screen bg-gray-100 p-4 md:p-8 flex flex-col items-center">
            <Card className="max-w-4xl w-full shadow-lg print:shadow-none print:w-full print:max-w-none">
                <CardContent className="p-8 md:p-12 bg-white font-serif text-black relative">

                    {/* Header */}
                    <div className="flex justify-between items-start mb-8 border-b-2 border-black pb-4">
                        <div className="text-center">
                            <h1 className="text-xl font-bold uppercase text-red-600">Kiến Thành Tín</h1>
                            <p className="text-sm">CTY TNHH KIẾN THÀNH TÍN</p>
                        </div>
                        <div className="text-right text-sm">
                            <p>Mã số: KTT-P.NSHC-QT01-F06</p>
                            <p>Ngày hiệu lực: 26/12/2025</p>
                        </div>
                    </div>

                    <h2 className="text-2xl font-bold text-center mb-8 uppercase">Biên bản Bàn giao Tài sản</h2>

                    {/* Participants */}
                    <div className="mb-6">
                        <h3 className="font-bold uppercase border-b border-gray-400 pb-1 mb-4">I. Thành phần tham dự</h3>

                        <div className="grid grid-cols-[30px_1fr] gap-y-2 mb-2">
                            <span className="font-bold">1/</span>
                            <div className="flex justify-between items-baseline">
                                <span>
                                    <b>Bên A - Người bàn giao:</b> <span className="inline-block w-48 border-b border-dotted border-gray-400 text-center">{handoverData.resources?.senderName || 'IT Support'}</span>
                                </span>
                                <span>Bộ phận: <b>{handoverData.resources?.senderDept || 'HCNS/IT'}</b></span>
                            </div>

                            <span className="font-bold">2/</span>
                            <div className="flex justify-between items-baseline">
                                <span>
                                    <b>Bên B - Người nhận bàn giao:</b> <b>{displayReceiverName} ({displayEmployeeCode})</b>
                                </span>
                                <span>Bộ phận: <b>{displayDepartment}</b></span>
                            </div>

                            <span className="font-bold">3/</span>
                            <div>
                                <b>Ngày bàn giao:</b> {new Date(displayDate).toLocaleDateString('vi-VN')}
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="mb-6">
                        <h3 className="font-bold uppercase border-b border-gray-400 pb-1 mb-4">II. Nội dung bàn giao</h3>
                        <p className="mb-4 italic">Bên A tiến hành bàn giao tài sản cho Bên B như sau:</p>

                        <table className="w-full border-collapse border border-black text-sm">
                            <thead>
                                <tr>
                                    <th className="border border-black p-2 bg-gray-100 w-12 text-center">STT</th>
                                    <th className="border border-black p-2 bg-gray-100 text-left">Tên tài sản / Thông tin chi tiết</th>
                                    <th className="border border-black p-2 bg-gray-100 w-24 text-center">Hiện trạng</th>
                                    <th className="border border-black p-2 bg-gray-100 w-20 text-center">Số lượng</th>
                                    <th className="border border-black p-2 bg-gray-100 text-center">Ghi chú</th>
                                </tr>
                            </thead>
                            <tbody>
                                {resources.map((item: any, index: number) => (
                                    <tr key={index}>
                                        <td className="border border-black p-2 text-center align-top">{index + 1}</td>
                                        <td className="border border-black p-2 align-top">
                                            <div className="font-bold text-base mb-1">{item.resource_name}</div>
                                            <div className="space-y-1 text-gray-700">
                                                {item.email && <div>- Email: {item.email}</div>}
                                                {item.username && <div>- User: {item.username}</div>}
                                                {item.password && <div>- Pass: {item.password}</div>}
                                                {item.device_serial && <div>- S/N: {item.device_serial}</div>}
                                                {item.license_key && <div>- Key: {item.license_key}</div>}
                                                {item.version && <div>- Ver: {item.version}</div>}
                                            </div>
                                        </td>
                                        <td className="border border-black p-2 text-center align-middle">
                                            {item.condition || (item.status === 'ACTIVE' || item.status === 'USED' ? 'Used' : 'New')}
                                        </td>
                                        <td className="border border-black p-2 text-center align-middle">
                                            {item.quantity ? String(item.quantity).padStart(2, '0') : '01'}
                                        </td>
                                        <td className="border border-black p-2 align-middle text-center">
                                            {item.notes}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer / Notes */}
                    <div className="mb-8">
                        <p className="italic text-sm mb-4">
                            * Bên B có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc.<br />
                            * Bằng việc ký nhận dưới đây, Bên B xác nhận đã nhận đầy đủ các tài sản / tài khoản nêu trên.
                        </p>
                    </div>

                    {/* Signatures */}
                    <div className="flex flex-col md:flex-row justify-between mt-12 gap-8">
                        <div className="text-center md:w-1/2">
                            <p className="font-bold mb-4">BÊN GIAO</p>
                            <div className="h-32 flex items-center justify-center text-gray-400 italic">
                                (Đã xác nhận bởi hệ thống)
                            </div>
                        </div>

                        <div className="text-center md:w-1/2">
                            <p className="font-bold mb-4">BÊN NHẬN</p>

                            {handoverData.status === 'SIGNED' ? (
                                <div className="flex flex-col items-center">
                                    {handoverData.signature_url && (
                                        <img src={handoverData.signature_url} alt="Signature" className="h-24 object-contain mb-2" />
                                    )}
                                    <div className="border border-green-500 bg-green-50 p-2 rounded w-full">
                                        <p className="text-green-700 font-bold">ĐÃ KÝ NHẬN DIGITAL</p>
                                        <p className="text-xs text-gray-600">vào {new Date(handoverData.signed_at).toLocaleString('vi-VN')}</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="border border-gray-300 rounded p-2 bg-gray-50 print:hidden">
                                    <SignatureCanvas
                                        ref={sigCanvas}
                                        penColor="blue"
                                        canvasProps={{ width: 300, height: 150, className: 'sigCanvas mx-auto border bg-white' }}
                                    />
                                    <div className="mt-2 flex justify-center gap-2">
                                        <Button variant="outline" size="sm" onClick={clearSignature}>Ký lại</Button>
                                        <Button size="sm" onClick={saveSignature} disabled={signing}>
                                            {signing ? 'Đang lưu...' : 'Xác nhận & Ký'}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                </CardContent>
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
                        <Button onClick={handleDownloadPDF} className="flex gap-2">
                            🖨️ 1. Tải về / In (PDF)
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
