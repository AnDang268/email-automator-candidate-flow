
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

    const dateObj = new Date(data.created_at);
    const dateStr = `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()}`;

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
                        className="bg-white p-12 box-border"
                        style={{ width: '210mm', minHeight: '297mm', fontFamily: 'Times New Roman, serif', fontSize: '12pt', lineHeight: '1.5' }}
                    >
                        {/* HEADER */}
                        <div className="text-center mb-8">
                            <h1 className="font-bold text-xl uppercase mb-1">BIÊN BẢN BÀN GIAO TÀI NGUYÊN</h1>
                            <div className="text-sm uppercase mb-2">HANDOVER DOCUMENT FOR IT RESOURCES</div>
                            <div className="text-sm italic mb-4">Số: RSC-{year}-{data.id.substring(0, 4)}</div>
                            <div className="w-full border-b-2 border-black mb-4"></div>

                            <div className="text-right italic">
                                Ngày lập: {dateStr}
                            </div>
                        </div>

                        {/* SECTION I */}
                        <div className="mb-8">
                            <h2 className="font-bold uppercase text-base mb-4 border-b border-gray-400 pb-1">I. THÔNG TIN NHÂN VIÊN HIỆN TẠI</h2>
                            <div className="space-y-3">
                                <InfoRow label="Mã nhân viên" value={data.employee_code} />
                                <InfoRow label="Họ và tên" value={data.employee_name} />
                                <InfoRow label="Phòng ban" value={data.department} />
                                <InfoRow label="Chức vụ" value={data.position || '............................................................'} />
                                <InfoRow label="Quản lý trực tiếp" value={data.manager || '............................................................'} />
                            </div>
                        </div>

                        {/* SECTION II */}
                        <div className="mb-8">
                            <h2 className="font-bold uppercase text-base mb-4 border-b border-gray-400 pb-1">II. THÔNG TIN TÀI NGUYÊN BÀN GIAO</h2>

                            {data.resources.map((res, idx) => (
                                <div key={idx} className="mb-8 border-b border-dotted border-gray-300 pb-4 last:border-0">
                                    <div className="space-y-3">
                                        <InfoRow label="Tên tài nguyên" value={res.resource_name} isMultiLine={true} />
                                        <InfoRow label="Loại tài nguyên" value={res.resource_type} />
                                        <InfoRow label="Tên đăng nhập" value={res.username} />
                                        <InfoRow label="Email được cấp" value={res.email} />
                                        <InfoRow label="Serial thiết bị" value={res.device_serial} />
                                        <InfoRow label="License Key" value={res.license_key} />
                                        <InfoRow label="Phiên bản" value={res.version} />
                                        <InfoRow label="Edition" value={res.edition} />
                                        <InfoRow label="Ngày cấp phát" value={res.allocated_date} />
                                        <InfoRow label="Ngày hết hạn" value={res.expiry_date} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* SIGNATURES */}
                        <div className="grid grid-cols-2 gap-8 mt-16 text-center">
                            <div>
                                <div className="font-bold uppercase mb-16">ĐẠI DIỆN BỘ PHẬN IT</div>
                                {/* <div>(Ký, ghi rõ họ tên)</div> */}
                            </div>
                            <div>
                                <div className="font-bold uppercase mb-16">NHÂN VIÊN NHẬN BÀN GIAO</div>
                                <div>{data.employee_name}</div>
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
