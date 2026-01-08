
import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

export interface ResourceHandoverData {
    id: string;
    created_at: string; // For "Ngày lập"

    // Section I: Employee Info
    employee_code: string;
    employee_name: string;
    department: string;
    position?: string;
    manager?: string;

    // Section II: Resource Info
    // Screenshot shows distinct fields. 
    // If multiple resources, we might loop, but the screenshot looks like a Single Resource form 
    // (singular labels "Tên tài nguyên", "Loại tài nguyên").
    // However, usually we can have a list. The screenshot shows 1 entry.
    // We will support a list but style it as per screenshot (maybe valid for one).
    // Or if the list has 1 item, it looks like the screenshot.
    resources: {
        resource_name: string;   // "Misa: ... / Mail: ..."
        resource_type: string;   // "SOFTWARE_LICENSE"
        username: string;        // "pp04"
        email: string;           // ""
        device_serial?: string;  // ""
        license_key?: string;    // ""
        version?: string;
        edition?: string;
        allocated_date: string;  // "6/1/2026"
        expiry_date: string;     // "Không có"
    }[];
}

interface Props {
    data: ResourceHandoverData | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const ResourceHandoverPrintTemplate: React.FC<Props> = ({
    data,
    open,
    onOpenChange
}) => {
    const componentRef = useRef<HTMLDivElement>(null);

    const handlePrint = useReactToPrint({
        // @ts-ignore
        content: () => componentRef.current,
        documentTitle: `Bien_Ban_Ban_Giao_Tai_Nguyen_${data?.employee_code || 'N/A'}`,
        onAfterPrint: () => onOpenChange(false)
    });

    if (!open || !data) return null;

    // Default Metadata constants (Can be moved to props later)
    const DOC_CODE = "KTT-P.NSHC-QT01-F06";
    const DOC_VERSION = "01";
    const DOC_EFFECTIVE_DATE = "26/12/2025";
    const DOC_PAGES = "01";

    const dateObj = new Date(data.created_at);
    const dateStr = `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()}`;
    const nextYear = dateObj.getFullYear() + 1;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
            <div className="bg-white p-4 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto flex flex-col gap-4">
                <div className="flex justify-end gap-2 sticky top-0 bg-white p-2 border-b">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button>
                    <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
                        <Printer className="w-4 h-4 mr-2" />
                        In Biên Bản
                    </Button>
                </div>

                <div className="flex justify-center bg-gray-100 p-8 overflow-auto">
                    <div
                        ref={componentRef}
                        className="bg-white p-8 box-border"
                        style={{
                            width: '210mm',
                            minHeight: '297mm',
                            fontFamily: 'Times New Roman, serif',
                            fontSize: '12pt',
                            lineHeight: '1.3'
                        }}
                    >
                        {/* ISO HEADER TABLE */}
                        <table className="w-full border-collapse border border-black mb-6">
                            <tbody>
                                <tr>
                                    {/* LOGO & COMPANY */}
                                    <td className="border border-black p-2 w-[30%] align-middle text-center">
                                        <div className="flex flex-col items-center justify-center h-full">
                                            {/* Placeholder Logo - User to replace src */}
                                            {/* If we have a local asset we could use it, but for now text/svg */}
                                            <div className="mb-2">
                                                <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-600">
                                                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                                                </svg>
                                            </div>
                                            <div className="font-bold text-red-600 text-sm uppercase">Kiến Thành Tín</div>
                                        </div>
                                    </td>

                                    {/* TITLE */}
                                    <td className="border border-black p-2 w-[40%] align-middle text-center">
                                        <h1 className="font-bold text-lg uppercase">BIÊN BẢN BÀN GIAO TÀI SẢN</h1>
                                    </td>

                                    {/* METADATA */}
                                    <td className="border border-black p-0 w-[30%] align-top">
                                        <table className="w-full h-full border-collapse">
                                            <tbody>
                                                <tr>
                                                    <td className="border-b border-black p-1 text-xs px-2 font-bold w-[40%]">Mã số Tài liệu:</td>
                                                    <td className="border-b border-black p-1 text-xs px-2">{DOC_CODE}</td>
                                                </tr>
                                                <tr>
                                                    <td className="border-b border-black p-1 text-xs px-2 font-bold">Phiên bản:</td>
                                                    <td className="border-b border-black p-1 text-xs px-2">{DOC_VERSION}</td>
                                                </tr>
                                                <tr>
                                                    <td className="border-b border-black p-1 text-xs px-2 font-bold">Ngày hiệu lực:</td>
                                                    <td className="border-b border-black p-1 text-xs px-2">{DOC_EFFECTIVE_DATE}</td>
                                                </tr>
                                                <tr>
                                                    <td className="p-1 text-xs px-2 font-bold">Số trang:</td>
                                                    <td className="p-1 text-xs px-2">{DOC_PAGES}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </td>
                                </tr>
                            </tbody>
                        </table>

                        {/* SECTION I: PARTICIPANTS */}
                        <div className="mb-6">
                            <h3 className="font-bold uppercase mb-3">I. THÀNH PHẦN THAM DỰ:</h3>

                            {/* Party A (Deliverer) - Assuming IT/HR/Manager */}
                            <div className="mb-3 pl-4">
                                <div className="flex gap-2 mb-2">
                                    <span className="font-bold underline decoration-dotted">1/ Bên A - Người bàn giao:</span>
                                    <span>{data.manager || '...........................................'}</span>
                                    <span className="ml-auto">Bộ phận: {data.department === 'IT' ? 'IT' : 'HCNS/IT'}</span>
                                </div>
                                <div className="flex gap-2">
                                    <span className="invisible font-bold underline decoration-dotted">1/ </span>
                                    <span>- Người bàn giao: ...........................................</span>
                                    <span className="ml-auto">Bộ phận: ....................</span>
                                </div>
                            </div>

                            {/* Party B (Receiver) - The Employee */}
                            <div className="mb-3 pl-4">
                                <div className="flex gap-2">
                                    <span className="font-bold underline decoration-dotted">2/ Bên B - Người nhận bàn giao:</span>
                                    <span>{data.employee_name} ({data.employee_code})</span>
                                    <span className="ml-auto">Bộ phận: {data.department}</span>
                                </div>
                            </div>

                            {/* Date */}
                            <div className="pl-4">
                                <div className="flex gap-2">
                                    <span className="font-bold underline decoration-dotted">3/ Ngày bàn giao:</span>
                                    <span>{dateStr}</span>
                                </div>
                            </div>
                        </div>

                        {/* SECTION II: CONTENT */}
                        <div className="mb-6">
                            <h3 className="font-bold uppercase mb-3">II. NỘI DUNG BÀN GIAO:</h3>
                            <p className="mb-2 italic">Bên A tiến hành bàn giao tài sản cho Bên B như sau:</p>

                            <table className="w-full border-collapse border border-black text-center">
                                <thead>
                                    <tr className="bg-gray-50">
                                        <th className="border border-black p-2 w-[10%]">STT</th>
                                        <th className="border border-black p-2 w-[40%]">Tên tài sản</th>
                                        <th className="border border-black p-2 w-[15%]">Hiện trạng</th>
                                        <th className="border border-black p-2 w-[15%]">Số lượng</th>
                                        <th className="border border-black p-2 w-[20%]">Ghi chú</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.resources.length > 0 ? (
                                        data.resources.map((res, index) => (
                                            <tr key={index}>
                                                <td className="border border-black p-2">{index + 1}</td>
                                                <td className="border border-black p-2 text-left">
                                                    <div className="font-bold">{res.resource_name}</div>
                                                    {res.resource_type === 'SOFTWARE_LICENSE' && (
                                                        <div className="text-xs mt-1">
                                                            {res.license_key && <div>License: {res.license_key}</div>}
                                                            {res.username && <div>User: {res.username}</div>}
                                                            {res.version && <div>Ver: {res.version}</div>}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="border border-black p-2">New/Used</td>
                                                <td className="border border-black p-2">01</td>
                                                <td className="border border-black p-2 text-xs text-left">
                                                    {res.expiry_date && res.expiry_date !== 'Không có' ? `Hết hạn: ${res.expiry_date}` : ''}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="border border-black p-4 text-center">Không có dữ liệu</td>
                                        </tr>
                                    )}
                                    {/* Empty rows filler if needed, but dynamic is better */}
                                </tbody>
                            </table>
                        </div>

                        {/* FOOTER NOTES */}
                        <div className="mb-8">
                            <p className="mb-2 text-justify">
                                Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc.
                            </p>
                            <p className="font-bold text-justify">
                                Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.
                            </p>
                        </div>

                        {/* SIGNATURES */}
                        <div className="flex justify-between mt-12 px-8">
                            <div className="text-center">
                                <div className="font-bold uppercase mb-20">CHỮ KÝ BÊN GIAO</div>
                                <div>..........................................</div>
                            </div>
                            <div className="text-center">
                                <div className="font-bold uppercase mb-20">CHỮ KÝ BÊN NHẬN</div>
                                <div className="font-bold">{data.employee_name}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Helper component for dotted rows
const InfoRow: React.FC<{ label: string; value?: string; isMultiLine?: boolean }> = ({ label, value, isMultiLine }) => {
    return (
        <div className="flex items-start">
            <div className="font-bold w-[180px] pt-1">{label}:</div>
            <div className={`flex-1 border-b border-dotted border-black min-h-[1.5em] pl-2 pt-1 ${isMultiLine ? 'break-words' : ''}`}>
                {value || ''}
            </div>
        </div>
    );
};

const year = new Date().getFullYear();
