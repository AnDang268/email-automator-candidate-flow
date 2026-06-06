import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Button } from "@/components/ui/button";
import { Printer, CheckCircle2, Download } from "lucide-react";
import { toast } from 'sonner';

interface HandoverResource {
    resource_name: string;
    resource_code?: string;
    status?: string; // e.g. "NEW", "GOOD"
    quantity?: number;
    notes?: string;
    warranty_info?: string;
    model?: string;
    serial_number?: string;
}

interface HandoverData {
    id: string;
    type?: 'ALLOCATION' | 'RETURN';
    created_at: string;
    status?: string;
    signature_url?: string;
    signature_data?: string;
    metadata?: any;
    department?: string;
    company_info?: any;
    signed_at?: string;

    receiver_name: string;
    receiver_department?: string;
    deliverer_name: string;
    deliverer_department?: string;
    deliverer_signature_url?: string;
    resources: HandoverResource[];
}

interface AssetHandoverPrintTemplateProps {
    data: HandoverData;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const AssetHandoverPrintTemplate: React.FC<AssetHandoverPrintTemplateProps> = ({
    data,
    open,
    onOpenChange
}) => {
    const componentRef = useRef<HTMLDivElement>(null);

    const handlePrint = useReactToPrint({
        // @ts-ignore - react-to-print types might be mismatched slightly in this env
        content: () => componentRef.current,
        documentTitle: `Bien_Ban_Ban_Giao_${data.receiver_name}_${new Date(data.created_at).toISOString().split('T')[0]}`,
        onAfterPrint: () => onOpenChange(false) // Optional: close after print
    });

    if (!open) return null;

    const formattedDate = new Date(data.created_at);
    const day = formattedDate.getDate();
    const month = formattedDate.getMonth() + 1;
    const year = formattedDate.getFullYear();

    const isReturn = data.type === 'RETURN';
    const title = isReturn ? "BIÊN BẢN THU HỒI TÀI SẢN" : "BIÊN BẢN BÀN GIAO TÀI SẢN";

    const handleDownloadWord = () => {
        if (!componentRef.current || !data) return;

        try {
            const content = componentRef.current.innerHTML;
            
            // Clean up print-only styles or hide elements like banners/buttons from the export
            const cleanedContent = content
                .replace(/class="[^"]*print:hidden[^"]*"/g, 'style="display:none;"')
                .replace(/<style>[\s\S]*?<\/style>/g, ''); // Remove media queries style

            const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
    <meta charset='utf-8'>
    <title>${title}</title>
    <style>
        body {
            font-family: 'Times New Roman', Times, serif;
            font-size: 11pt;
            line-height: 1.3;
        }
        table {
            border-collapse: collapse;
            width: 100%;
        }
        th, td {
            border: 1px solid #000000;
            padding: 5px;
            vertical-align: middle;
        }
        .text-center { text-align: center; }
        .font-bold { font-weight: bold; }
        .underline { text-decoration: underline; }
        .uppercase { text-transform: uppercase; }
        .italic { font-style: italic; }
    </style>
</head>
<body>
    ${cleanedContent}
</body>
</html>`;

            const blob = new Blob(['\ufeff' + header], {
                type: 'application/msword'
            });

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            
            const rName = data.receiver_name || 'Nguoi_Nhan';
            const dateObj = new Date(data.created_at);
            const dateStr = `${String(dateObj.getDate()).padStart(2, '0')}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${dateObj.getFullYear()}`;
            const prefix = isReturn ? 'BBTH' : 'BBBG';
            const fileName = `${prefix}_${rName.replace(/\s+/g, '_')}_${dateStr}.doc`;

            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success("Đã tải xuống file Word!");
        } catch (error) {
            console.error("Word generation failed:", error);
            toast.error("Lỗi khi tạo file Word.");
        }
    };

    // In Return mode:
    // Party A (Giao) is the Employee (User) -> returning back to company
    // Party B (Nhan) is the Company Rep (IT/Admin) -> receiving back

    // In Allocation mode (Default):
    // Party A (Giao) is Company Rep -> giving to employee
    // Party B (Nhan) is Employee -> receiving

    // HOWEVER, the data passed in `data` usually has `deliverer` as the Creator and `receiver` as the Target Employee
    // For Allocation: Creator (IT) -> Employee. Correct.
    // For Return: Creator (IT) creates the record.
    // If IT creates a "Return" record: "IT recovers form Employee".
    // So "Deliverer" in the minute text is the Employee, "Receiver" is IT.

    // Let's adjust labels based on `isReturn`

    const partyAName = isReturn ? data.receiver_name : data.deliverer_name; // Party A returns
    const partyADept = isReturn ? data.receiver_department : data.deliverer_department;

    const partyBName = isReturn ? data.deliverer_name : data.receiver_name; // Party B receives
    const partyBDept = isReturn ? data.deliverer_department : data.receiver_department;



    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
            <div className="bg-white p-4 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto flex flex-col gap-4">
                <div className="flex justify-end gap-2 sticky top-0 bg-white p-2 border-b">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button>
                    <Button onClick={handleDownloadWord} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                        <Download className="w-4 h-4 mr-2" />
                        Tải Word
                    </Button>
                    <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
                        <Printer className="w-4 h-4 mr-2" />
                        In Biên Bản
                    </Button>
                </div>

                {/* Printable Content Area */}
                <div className="flex justify-center bg-gray-100 p-8 overflow-auto">
                        <div
                            ref={componentRef}
                            className="bg-white p-6 box-border relative"
                            style={{ width: '210mm', minHeight: '297mm', fontFamily: 'Times New Roman, serif', fontSize: '12pt', padding: '8mm' }} // A4 size
                        >
                            {/* Status Banner (Small, for internal view) */}
                            {data.status === 'SIGNED' && (
                                <div className="mb-4 bg-green-50 border border-green-200 rounded p-2 flex items-center gap-2 text-green-800 print:hidden">
                                     <CheckCircle2 className="w-5 h-5 text-green-600" />
                                     <span className="text-sm font-bold">Biên bản đã có chữ ký digital</span>
                                </div>
                            )}

                            {/* Header Box - Table Structure Match */}
                        <table className="w-full border-collapse border border-black mb-4">
                            <tbody>
                                <tr>
                                    {/* Logo Col */}
                                    <td className="border-r border-black p-2 w-[150px] text-center align-middle" rowSpan={4}>
                                        <div className="flex flex-col items-center justify-center h-full">
                                            <img
                                                src={data.company_info?.company_logo_url || "/logo-ktt-do.png"}
                                                alt="Logo"
                                                className="h-16 mb-2 object-contain"
                                                crossOrigin="anonymous"
                                                onError={(e) => {
                                                    const target = e.target as HTMLImageElement;
                                                    if (target.src.includes('http')) {
                                                        target.src = "/logo-ktt-do.png";
                                                    } else {
                                                        target.style.display = 'none';
                                                    }
                                                }}
                                            />
                                            <div className="text-xs font-bold text-[#e11d48]">
                                                {data.company_info?.company_full_name || "CTY TNHH KIÊN THÀNH TÍN"}
                                            </div>
                                        </div>
                                    </td>
                                    {/* Company Name */}
                                    <td className="border-b border-r border-black p-2 text-center font-bold uppercase align-middle" rowSpan={2} style={{ fontSize: '12pt' }}>
                                        {data.company_info?.company_full_name || "CTY TNHH KIÊN THÀNH TÍN"}
                                    </td>
                                    {/* Right Side Info */}
                                    <td className="border-b border-black p-1 pl-2 w-[120px] text-xs">Mã số Tài liệu:</td>
                                    <td className="border-b border-black p-1 pl-2 font-semibold text-xs">KTT-P.NSHC-QT01-F06</td>
                                </tr>
                                <tr>
                                    <td className="border-b border-black p-1 pl-2 text-xs">Phiên bản:</td>
                                    <td className="border-b border-black p-1 pl-2 text-xs">01</td>
                                </tr>
                                <tr>
                                    <td className="border-b border-r border-black p-2 text-center font-bold uppercase align-middle" rowSpan={2} style={{ fontSize: '13pt' }}>
                                        {title}
                                    </td>
                                    <td className="border-b border-black p-1 pl-2 text-xs">Ngày hiệu lực:</td>
                                    <td className="border-b border-black p-1 pl-2 font-bold text-xs">26/12/2025</td>
                                </tr>
                                <tr>
                                    <td className="p-1 pl-2 text-xs">Số trang:</td>
                                    <td className="p-1 pl-2 font-bold text-xs">01</td>
                                </tr>
                            </tbody>
                        </table>

                        {/* I/ PARTICIPANTS */}
                        <div className="mb-3">
                            <h2 className="font-bold uppercase text-sm mb-2">I/ THÀNH PHẦN THAM DỰ:</h2>

                            <div style={{ display: 'grid', gridTemplateColumns: 'min-content 1fr 250px', gap: '2px 12px', fontSize: '11pt' }}>
                                {/* Party A */}
                                <div className="font-bold">1/</div>
                                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    <span className="underline font-bold">Bên A</span> - Người bàn giao: {partyAName}
                                </div>
                                <div>Bộ phận: {partyADept || ''}</div>

                                <div className="font-bold"></div>
                                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    - Người bàn giao: <span className="inline-block border-b border-dotted border-black min-w-[150px]">&nbsp;</span>
                                </div>
                                <div>Bộ phận: ....................</div>

                                {/* Party B */}
                                <div className="font-bold">2/</div>
                                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    <span className="underline font-bold">Bên B</span> - Người nhận bàn giao: {partyBName}
                                </div>
                                <div>Bộ phận: {partyBDept}</div>

                                {/* Date */}
                                <div className="font-bold">3/</div>
                                <div style={{ gridColumn: 'span 2' }}>
                                    <span className="underline font-bold">Ngày bàn giao</span>: <span className="font-bold">{day}/{month}/{year}</span>
                                </div>
                            </div>
                        </div>

                        {/* II/ CONTENT */}
                        <div className="mb-4">
                            <h2 className="font-bold uppercase text-sm mb-2">II/ NỘI DUNG BÀN GIAO:</h2>
                            <p className="text-xs mb-1 italic">Bên A tiến hành bàn giao tài sản cho Bên B như sau:</p>

                            <table className="w-full border-collapse border border-black text-xs">
                                <thead>
                                    <tr>
                                        <th className="border border-black p-1 w-[40px] text-center font-bold bg-gray-100">STT</th>
                                        <th className="border border-black p-1 text-left font-bold bg-gray-100">Tên tài sản / Thông tin chi tiết</th>
                                        <th className="border border-black p-1 w-[70px] text-center font-bold bg-gray-100">Hiện trạng</th>
                                        <th className="border border-black p-1 w-[70px] text-center font-bold bg-gray-100">Số lượng</th>
                                        <th className="border border-black p-1 w-[130px] text-center font-bold bg-gray-100">Ghi chú</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.resources && data.resources.length > 0 ? (
                                        data.resources.map((res: any, index: number) => (
                                            <tr key={index}>
                                                <td className="border border-black p-1 text-center align-middle h-[35px]">{index + 1}</td>
                                                <td className="border border-black p-1 align-middle">
                                                    <div className="font-bold text-sm mb-0.5">{res.resource_name}</div>
                                                    <div className="space-y-0.5 text-[10px]">
                                                        {res.email && <div>- Email: {res.email}</div>}
                                                        {res.username && <div>- User: {res.username}</div>}
                                                        {res.password && <div>- Pass: {res.password}</div>}
                                                        {res.device_serial && <div>- S/N: {res.device_serial}</div>}
                                                        {res.license_key && <div>- Key: {res.license_key}</div>}
                                                        {res.version && <div>- Ver: {res.version}</div>}
                                                    </div>
                                                </td>
                                                <td className="border border-black p-1 text-center align-middle">
                                                    {res.status === 'ACTIVE' || res.status === 'USED' ? 'Used' : 'New'}
                                                </td>
                                                <td className="border border-black p-1 text-center align-middle">
                                                    {String(res.quantity || 1).padStart(2, '0')}
                                                </td>
                                                <td className="border border-black p-1 text-center align-middle">
                                                    {res.notes}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="border border-black p-2 text-center">Không có dữ liệu</td>
                                        </tr>
                                    )}
                                </tbody>

                            </table>
                        </div>

                        {/* Footer Notes */}
                        <div className="mb-6 text-xs text-justify leading-relaxed">
                            <p className="mb-1">
                                {isReturn
                                    ? "Bên B xác nhận đã nhận lại đầy đủ các tài sản. Bên A cam kết đã xóa dữ liệu cá nhân."
                                    : "Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."
                                }
                            </p>
                            <p className="font-bold">
                                Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.
                            </p>
                        </div>

                        {/* Signatures */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 20px', fontSize: '11pt' }}>
                            <div className="text-center flex flex-col items-center">
                                <div className="mb-2 font-bold uppercase underline">CHỮ KÝ BÊN GIAO</div>
                                <div className="h-20 flex items-center justify-center mb-1">
                                    {data.deliverer_signature_url ? (
                                        <img 
                                            src={data.deliverer_signature_url} 
                                            alt="Deliverer Signature" 
                                            className="h-16 object-contain" 
                                            crossOrigin="anonymous"
                                        />
                                    ) : (
                                        <div className="italic text-[10px] text-gray-400">(Xác nhận bởi hệ thống)</div>
                                    )}
                                </div>
                                <div className="font-bold">{partyAName}</div>
                            </div>
                            <div className="text-center flex flex-col items-center">
                                <div className="mb-2 font-bold uppercase underline">CHỮ KÝ BÊN NHẬN</div>
                                <div className="h-20 flex items-center justify-center mb-1">
                                    {data.status === 'SIGNED' && data.signature_url ? (
                                        <img 
                                            src={data.signature_url} 
                                            alt="Signature" 
                                            className="h-16 object-contain" 
                                            crossOrigin="anonymous"
                                        />
                                    ) : (
                                        <div className="italic text-xs text-gray-400">................................</div>
                                    )}
                                </div>
                                <div className="font-bold">{partyBName}</div>
                                {data.status === 'SIGNED' && (
                                    <>
                                        <div className="text-[9px] text-green-600 font-bold uppercase mt-1">
                                            Đã ký Digital {day}/{month}/{year}
                                        </div>
                                        {data.metadata?.ip && (
                                            <div className="text-[7px] text-gray-400 font-mono mt-0.5 max-w-[200px] leading-tight">
                                                IP: {data.metadata.ip} | {data.metadata.deviceType}
                                                {data.metadata.model && ` (${data.metadata.model})`}
                                                <br />
                                                {data.metadata.platform?.replace('Win32', 'Windows')}
                                                {data.metadata.browser && ` | ${data.metadata.browser}`}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Page Numbering Footer for Print */}
                        <style>
                            {`
                                @media print {
                                    @page { 
                                        size: A4; 
                                        margin: 10mm 15mm 15mm 15mm; 
                                    }
                                    .print-footer {
                                        position: fixed;
                                        bottom: 0;
                                        left: 0;
                                        right: 0;
                                        text-align: center;
                                        font-size: 10pt;
                                        font-family: "Times New Roman", serif;
                                        padding-top: 5mm;
                                        border-top: 0.5px solid #eee;
                                    }
                                }
                            `}
                        </style>
                        <div className="hidden print:block print-footer">
                            <div className="flex justify-between items-center px-4">
                                <span className="text-[8pt] text-gray-400 italic">Biên bản bàn giao số: {data.company_info?.company_code || 'KTT'}-{data.id?.substring(0, 8).toUpperCase() || 'BBBG'}</span>
                                <div>Trang <span className="page-number"></span></div>
                            </div>
                        </div>
                        <style>
                            {`
                                @media print {
                                    .page-number:after {
                                        content: counter(page);
                                    }
                                }
                            `}
                        </style>

                    </div>
                </div>
            </div>
        </div >
    );
};
