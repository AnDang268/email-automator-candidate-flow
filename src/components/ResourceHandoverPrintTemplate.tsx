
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

// ... (imports remain the same, I will include the whole component body for safety)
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

    // Helper for consistent resource detail rows
    const DetailRow = ({ label, value }: { label: string, value?: string }) => {
        if (!value) return null;
        return (
            <div style={{ marginBottom: '2px' }}>
                <span style={{ fontWeight: 'bold' }}>{label}: </span>
                <span>{value}</span>
            </div>
        );
    };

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
                            fontFamily: '"Times New Roman", Times, serif',
                            fontSize: '13pt', // Increased base size slightly for readability
                            lineHeight: '1.4',
                            color: '#000000'
                        }}
                    >
                        {/* ISO HEADER TABLE */}
                        <table className="w-full border-collapse border border-black mb-6">
                            <tbody>
                                <tr>
                                    {/* LOGO & COMPANY */}
                                    <td className="border border-black p-2 w-[30%] align-middle text-center">
                                        <div className="flex flex-col items-center justify-center h-full">
                                            <img
                                                src={`data:image/png;base64,${LOGO_BASE64}`}
                                                alt="Logo"
                                                className="w-full max-w-[150px] object-contain"
                                            />
                                        </div>
                                    </td>

                                    {/* TITLE */}
                                    <td className="border border-black p-2 w-[40%] align-middle text-center">
                                        <h1 className="font-bold text-xl uppercase" style={{ color: '#8B0000', margin: 0 }}>BIÊN BẢN BÀN GIAO TÀI SẢN</h1>
                                    </td>

                                    {/* METADATA */}
                                    <td className="border border-black p-0 w-[30%] align-top">
                                        <table className="w-full h-full border-collapse" style={{ fontSize: '11pt' }}>
                                            <tbody>
                                                <tr>
                                                    <td className="border-b border-black p-1 px-2 font-bold w-[45%]">Mã số Tài liệu:</td>
                                                    <td className="border-b border-black p-1 px-2">{DOC_CODE}</td>
                                                </tr>
                                                <tr>
                                                    <td className="border-b border-black p-1 px-2 font-bold">Phiên bản:</td>
                                                    <td className="border-b border-black p-1 px-2">{DOC_VERSION}</td>
                                                </tr>
                                                <tr>
                                                    <td className="border-b border-black p-1 px-2 font-bold">Ngày hiệu lực:</td>
                                                    <td className="border-b border-black p-1 px-2">{DOC_EFFECTIVE_DATE}</td>
                                                </tr>
                                                <tr>
                                                    <td className="p-1 px-2 font-bold">Số trang:</td>
                                                    <td className="p-1 px-2">{DOC_PAGES}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </td>
                                </tr>
                            </tbody>
                        </table>

                        {/* SECTION I: PARTICIPANTS */}
                        <div className="mb-6">
                            <h3 className="font-bold uppercase mb-4" style={{ textDecoration: 'underline' }}>I. THÀNH PHẦN THAM DỰ:</h3>

                            {/* Party A */}
                            <div className="mb-4 pl-0">
                                <div className="font-bold mb-1">1/ Bên A - Người bàn giao:</div>
                                <div className="pl-6 mb-1">
                                    <span className="font-bold">Họ tên: </span>
                                    <span>{data.manager || '............................................................'}</span>
                                </div>
                                <div className="pl-6 mb-2">
                                    <span className="font-bold">Bộ phận: </span>
                                    <span>{data.department === 'IT' ? 'IT' : 'HCNS/IT'}</span>
                                </div>

                                {/* Secondary Party A (Placeholder) */}
                                <div className="pl-6 mb-1 mt-2">
                                    <span className="font-bold">Họ tên: </span>
                                    <span>............................................................ (Người bàn giao 2)</span>
                                </div>
                                <div className="pl-6">
                                    <span className="font-bold">Bộ phận: </span>
                                    <span>............................................................</span>
                                </div>
                            </div>

                            {/* Party B */}
                            <div className="mb-4 pl-0">
                                <div className="font-bold mb-1">2/ Bên B - Người nhận bàn giao:</div>
                                <div className="pl-6 mb-1">
                                    <span className="font-bold">Họ tên: </span>
                                    <span>{data.employee_name} ({data.employee_code})</span>
                                </div>
                                <div className="pl-6">
                                    <span className="font-bold">Bộ phận: </span>
                                    <span>{data.department}</span>
                                </div>
                            </div>

                            {/* Date */}
                            <div className="pl-0">
                                <div className="font-bold inline-block mr-2">3/ Ngày bàn giao:</div>
                                <span>{dateStr}</span>
                            </div>
                        </div>

                        {/* SECTION II: CONTENT */}
                        <div className="mb-6">
                            <h3 className="font-bold uppercase mb-3" style={{ textDecoration: 'underline' }}>II. NỘI DUNG BÀN GIAO:</h3>
                            <p className="mb-2 italic">Bên A tiến hành bàn giao tài sản cho Bên B như sau:</p>

                            <table className="w-full border-collapse border border-black text-center" style={{ fontSize: '13pt' }}>
                                <thead>
                                    <tr className="bg-gray-100">
                                        <th className="border border-black p-2 w-[5%]">STT</th>
                                        <th className="border border-black p-2 w-[45%]">Tên tài sản / Thông tin chi tiết</th>
                                        <th className="border border-black p-2 w-[15%]">Hiện trạng</th>
                                        <th className="border border-black p-2 w-[10%]">SL</th>
                                        <th className="border border-black p-2 w-[25%]">Ghi chú</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.resources.length > 0 ? (
                                        data.resources.map((res, index) => (
                                            <tr key={index}>
                                                <td className="border border-black p-2 text-center align-top">{index + 1}</td>
                                                <td className="border border-black p-2 text-left align-top">
                                                    <div className="font-bold mb-1" style={{ fontSize: '14pt' }}>{res.resource_name}</div>

                                                    {/* Unified Resource Details Block */}
                                                    <div style={{ fontSize: '12pt', marginLeft: '5px' }}>
                                                        <DetailRow label="Mail" value={res.email} />
                                                        <DetailRow label="User" value={res.username} />
                                                        <DetailRow label="Key" value={res.license_key} />
                                                        <DetailRow label="Ver" value={res.version} />
                                                        <DetailRow label="S/N" value={res.device_serial} />
                                                    </div>
                                                </td>
                                                <td className="border border-black p-2 align-middle">New/Used</td>
                                                <td className="border border-black p-2 align-middle">01</td>
                                                <td className="border border-black p-2 text-left align-top">
                                                    {res.expiry_date && res.expiry_date !== 'Không có' && (
                                                        <div style={{ fontSize: '11pt' }}>Exp: {res.expiry_date}</div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="border border-black p-4 text-center">Không có dữ liệu</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* FOOTER NOTES */}
                        <div className="mb-12" style={{ fontSize: '13pt' }}>
                            <p className="mb-2 text-justify">
                                Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc.
                            </p>
                            <p className="font-bold text-justify">
                                Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.
                            </p>
                        </div>

                        {/* SIGNATURES */}
                        <div className="flex justify-between mt-4 px-4 text-center">
                            <div className="w-[45%]">
                                <div className="font-bold uppercase mb-20 text-lg">CHỮ KÝ BÊN GIAO</div>
                                <div className="border-t border-black border-dashed w-3/4 mx-auto mb-2"></div>
                                <div className="font-bold">{data.manager || 'Đại diện HCNS/IT'}</div>
                            </div>
                            <div className="w-[45%]">
                                <div className="font-bold uppercase mb-20 text-lg">CHỮ KÝ BÊN NHẬN</div>
                                <div className="border-t border-black border-dashed w-3/4 mx-auto mb-2"></div>
                                <div className="font-bold uppercase">{data.employee_name}</div>
                                <div className="italic">({data.employee_code})</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const LOGO_BASE64 = "iVBORw0KGgoAAAANSUhEUgAABAAAAAEKCAYAAACMvidCAAAAAXNSR0IArs4c6QAAIABJREFUeF7snXlcFOX/wGdmD1hgue9LkBtUREA88EBFwfukLO+ztCzNzLvN1Mys1H5WZoeaqWFm5gVp4q0ZioqIggJy3yyw7Dk783s9KH3JOHZ2B1jgs//US5555nnezzPH857n+Tw4Bj8gAASAABAAAkAACAABIAAEgAAQAAJAAAgAASAABIAAEAACQAAIAAEgAAQAAJAoMMTwDt8DaGCQAAIAAEgAASAABIAAEAACQAAIAAEQANAHgAAQAAJAAAgAASAABIAAEAACQAAIdAICIAA6QSNDFYEAEAACQAAIAAEgAASAABAAAkAACIAAgD4ABIAAEAACQAAIAAEgAASAABAAAkCgExAAAdAJGhmqCASAABAAAkAACAABIAAEgAAQAAJAAAQA9AEgAASAABAAAkAACAABIAAEgAAQAAKdgAAIgE7QyFBFIAAEgAAQAAJAAAgAASAABIAAEAACIACgDwABIAAEgAAQAAJAAAgAASAABIAAEOgEBEAAdIJGhioCASAABIAAEAACQAAIAAEgAASAABEAAQB8AAkAACAABIAAEgAAQAAJAAAgAASDQCQiAAOgEjQxVBAJAAAgAASAABIAAEAACQAAIAAEgAAIA+gAQAAJAAAgAASAABIAAEAACQAAIAIFOQAAEQCdoZKgiEAACQAAIAAEgAASAABAAAkAACAABEADQB4AAEAACQAAIAAEgAASAABAAAkAACHQCAiAAOkEjQxWBABAAAkAACAABIAAEgAAQAAJAAAgAAGAgA6ARAAAkAACAABIAAEgAAQAAJAAAgAASAABDoBARAAHSCRoYqAgEgAASAABAAAkAACAABIAAEgAAQAAEAfQAIAAEgAASAABAAAkAACAABIAAEgAAQAAIdAICIAA6QSNDFYEAEAACQAAIAAEgAASAABAAAkAACAABIAACAPoAEAACQAAIAAEgAASAABAAAkAACQKATEAAB0AkaGaoIBIAAEAACQAAIAAEgAASAABAAAp2AAAiATtDIUEUgAASAABAAAkAACAABIAAEgAAQAAIgAKAPtAmBxN27ecELFpA4jtNtUgA4KRAAAkAACAABIAAEgAAQAAJAoJMRAAHQyRpcH6pLJyRwT23bMYdvb58y/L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";
