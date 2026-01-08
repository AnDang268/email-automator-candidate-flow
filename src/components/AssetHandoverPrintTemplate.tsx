import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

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
    type?: 'ALLOCATION' | 'RETURN'; // Added type
    created_at: string;
    department?: string;

    receiver_name: string;
    receiver_department?: string;
    deliverer_name: string;
    deliverer_department?: string;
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
                    <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
                        <Printer className="w-4 h-4 mr-2" />
                        In Biên Bản
                    </Button>
                </div>

                {/* Printable Content Area */}
                <div className="flex justify-center bg-gray-100 p-8 overflow-auto">
                    <div
                        ref={componentRef}
                        className="bg-white p-8 box-border"
                        style={{ width: '210mm', minHeight: '297mm', fontFamily: 'Times New Roman, serif', fontSize: '12pt' }} // A4 size
                    >
                        {/* Header Box - Table Structure Match */}
                        <table className="w-full border-collapse border border-black mb-6">
                            <tbody>
                                <tr>
                                    {/* Logo Col */}
                                    <td className="border-r border-black p-2 w-[150px] text-center align-middle" rowSpan={3}>
                                        <div className="flex flex-col items-center justify-center h-full">
                                            <img
                                                src="/lovable-uploads/ktt-logo.png"
                                                alt="Logo"
                                                className="h-16 mb-2 object-contain" // Larger logo
                                                onError={(e) => {
                                                    (e.target as HTMLImageElement).style.display = 'none';
                                                    (e.target as HTMLImageElement).parentElement!.innerHTML += '<span style="color:red; font-weight:bold; font-size: 14pt;">KTT LOGO</span>';
                                                }}
                                            />
                                            <div className="text-red-600 font-bold text-xs uppercase text-center leading-tight">KIẾN THÀNH TÍN</div>
                                        </div>
                                    </td>
                                    {/* Company Name */}
                                    <td className="border-b border-r border-black p-2 text-center font-bold uppercase text-sm h-[40px] align-middle">
                                        CTY TNHH KIẾN THÀNH TÍN
                                    </td>
                                    {/* Right Side Info */}
                                    <td className="border-b border-black p-0 w-[250px]" rowSpan={3}>
                                        <table className="w-full h-full text-xs">
                                            <tbody>
                                                <tr className="border-b border-black">
                                                    <td className="border-r border-black p-1 pl-2 w-[40%]">Mã số Tài liệu:</td>
                                                    <td className="p-1 pl-2 font-semibold">KTT-P.NSHC-QT01-F06</td>
                                                </tr>
                                                <tr className="border-b border-black">
                                                    <td className="border-r border-black p-1 pl-2">Phiên bản:</td>
                                                    <td className="p-1 pl-2">01</td>
                                                </tr>
                                                <tr className="border-b border-black">
                                                    <td className="border-r border-black p-1 pl-2">Ngày hiệu lực:</td>
                                                    <td className="p-1 pl-2 font-bold">26/12/2025</td>
                                                </tr>
                                                <tr>
                                                    <td className="border-r border-black p-1 pl-2">Số trang:</td>
                                                    <td className="p-1 pl-2 font-bold">01</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </td>
                                </tr>
                                <tr>
                                    {/* Title - Occupies the middle cell, ensuring height */}
                                    <td className="border-r border-black p-4 text-center font-bold uppercase text-2xl h-[100px] align-middle" rowSpan={2}>
                                        {title}
                                    </td>
                                </tr>
                            </tbody>
                        </table>

                        {/* I/ PARTICIPANTS */}
                        <div className="mb-4">
                            <h2 className="font-bold uppercase text-sm mb-4">I/ THÀNH PHẦN THAM DỰ:</h2>
                            <div className="text-sm pl-0 space-y-4">
                                {/* Party A */}
                                <div className="flex items-start">
                                    <div className="w-[300px]">1/ <span className="underline font-bold">Bên A</span> - Người bàn giao: {data.deliverer_name}</div>
                                    <div className="flex-1">Bộ phận: {data.deliverer_department}</div>
                                </div>
                                {/* Optional 2nd deliverer line to match screenshot */}
                                <div className="flex items-start pl-4">
                                    <div className="w-[300px] pl-[13px]">- Người bàn giao: <span className="inline-block border-b border-dotted border-black min-w-[150px]">&nbsp;</span></div>
                                    <div className="flex-1">Bộ phận: IT</div>
                                </div>

                                {/* Party B */}
                                <div className="flex items-start mt-4">
                                    <div className="w-[300px]">2/ <span className="underline font-bold">Bên B</span> - Người nhận bàn giao: {partyBName}</div>
                                    <div className="flex-1">Bộ phận: {partyBDept}</div>
                                </div>

                                {/* Date */}
                                <div className="mt-4">
                                    3/ <span className="underline font-bold">Ngày bàn giao</span>: <span className="font-bold">{day}/{month}/{year}</span>
                                </div>
                            </div>
                        </div>

                        {/* II/ CONTENT */}
                        <div className="mb-6">
                            <h2 className="font-bold uppercase text-sm mb-2">II/ NỘI DUNG BÀN GIAO:</h2>
                            <p className="text-sm mb-2">Bên A tiến hành bàn giao tài sản cho Bên B như sau:</p>

                            <table className="w-full border-collapse border border-black text-sm">
                                <thead>
                                    <tr>
                                        <th className="border border-black p-2 w-[50px] text-center font-bold">STT</th>
                                        <th className="border border-black p-2 text-center font-bold">Tên tài sản</th>
                                        <th className="border border-black p-2 w-[80px] text-center font-bold">Hiện<br />trạng</th>
                                        <th className="border border-black p-2 w-[80px] text-center font-bold">Số<br />lượng</th>
                                        <th className="border border-black p-2 w-[150px] text-center font-bold">Ghi chú</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.resources && data.resources.length > 0 ? (
                                        data.resources.map((res, index) => (
                                            <tr key={index}>
                                                <td className="border border-black p-2 text-center h-[40px] align-middle">{index + 1}</td>
                                                <td className="border border-black p-2 align-middle">
                                                    <div className="font-semibold">{res.resource_name}</div>
                                                    <div className="text-xs space-y-0.5 mt-1">
                                                        {res.resource_code && <div>Mã: {res.resource_code}</div>}
                                                        {res.model && <div>Model: {res.model}</div>}
                                                        {res.serial_number && <div>SN: {res.serial_number}</div>}
                                                    </div>
                                                </td>
                                                <td className="border border-black p-2 text-center align-middle">
                                                    {res.status || 'New'}
                                                </td>
                                                <td className="border border-black p-2 text-center align-middle">
                                                    {String(res.quantity || '01').padStart(2, '0')}
                                                </td>
                                                <td className="border border-black p-2 text-xs align-middle">
                                                    {res.notes}
                                                    {res.warranty_info && <div>{res.warranty_info}</div>}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td className="border border-black p-2 text-center">1</td>
                                            <td className="border border-black p-2"></td>
                                            <td className="border border-black p-2 text-center">New</td>
                                            <td className="border border-black p-2 text-center">01</td>
                                            <td className="border border-black p-2"></td>
                                        </tr>
                                    )}
                                    {/* Fixed empty row for visual balance if needed, as per screenshot showing 2 rows total (1 filled, 1 empty sort of) */}
                                    {(!data.resources || data.resources.length < 2) && (
                                        <tr>
                                            <td className="border border-black p-2 text-center">2</td>
                                            <td className="border border-black p-2"></td>
                                            <td className="border border-black p-2 text-center"></td>
                                            <td className="border border-black p-2 text-center"></td>
                                            <td className="border border-black p-2"></td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer Notes */}
                        <div className="mb-12 text-sm text-justify leading-relaxed">
                            <p className="mb-2">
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
                        <div className="flex justify-between text-base uppercase font-bold px-12 mt-16">
                            <div className="text-center w-[40%]">
                                <div className="mb-32">CHỮ KÝ BÊN GIAO</div>
                                {/* <div>{partyAName}</div> */}
                            </div>
                            <div className="text-center w-[40%]">
                                <div className="mb-32">CHỮ KÝ BÊN NHẬN</div>
                                {/* <div>{partyBName}</div> */}
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};
