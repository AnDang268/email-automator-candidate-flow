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
                        style={{ width: '210mm', minHeight: '297mm', fontFamily: 'Times New Roman, serif' }} // A4 size
                    >
                        {/* Header Box */}
                        <div className="border border-black mb-6">
                            <div className="flex">
                                {/* Logo Section */}
                                <div className="w-[20%] border-r border-black p-2 flex flex-col items-center justify-center text-center">
                                    <img
                                        src="/lovable-uploads/ktt-logo.png" // Placeholder or try to find actual logo URL if available
                                        alt="Logo"
                                        className="h-12 mb-2 object-contain"
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).style.display = 'none';
                                            (e.target as HTMLImageElement).parentElement!.innerHTML += '<span style="color:red; font-weight:bold;">KTT LOGO</span>';
                                        }}
                                    />
                                    <div className="text-red-600 font-bold text-xs uppercase text-center leading-tight">KIẾN THÀNH TÍN</div>
                                </div>

                                {/* Title Section */}
                                <div className="w-[50%] border-r border-black">
                                    <div className="border-b border-black p-2 text-center font-bold uppercase text-sm">
                                        CTY TNHH KIẾN THÀNH TÍN
                                    </div>
                                    <div className="flex items-center justify-center h-[calc(100%-37px)] p-2">
                                        <h1 className="text-xl font-bold uppercase text-center">{title}</h1>
                                    </div>
                                </div>


                                {/* Info Section */}
                                <div className="w-[30%] text-xs">
                                    <div className="flex border-b border-black">
                                        <span className="w-[40%] border-r border-black p-1 pl-2">Mã số Tài liệu:</span>
                                        <span className="w-[60%] p-1 pl-2 font-semibold">KTT-P.NSHC-QT01-F06</span>
                                    </div>
                                    <div className="flex border-b border-black">
                                        <span className="w-[40%] border-r border-black p-1 pl-2">Phiên bản:</span>
                                        <span className="w-[60%] p-1 pl-2">01</span>
                                    </div>
                                    <div className="flex border-b border-black">
                                        <span className="w-[40%] border-r border-black p-1 pl-2">Ngày hiệu lực:</span>
                                        <span className="w-[60%] p-1 pl-2">26/12/2025</span>
                                    </div>
                                    <div className="flex">
                                        <span className="w-[40%] border-r border-black p-1 pl-2">Số trang:</span>
                                        <span className="w-[60%] p-1 pl-2">01</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* I/ PARTICIPANTS */}
                        <div className="mb-4">
                            <h2 className="font-bold uppercase text-sm mb-3">I/ THÀNH PHẦN THAM DỰ:</h2>
                            <div className="text-sm pl-2 space-y-2">
                                <div className="flex justify-between">
                                    <div className="flex-1">
                                        <span className="font-normal">1/ Bên A - Người bàn giao: </span>
                                        <span className="font-semibold">{data.deliverer_name}</span>
                                    </div>
                                    <div className="w-[30%]">
                                        <span className="font-normal">Bộ phận: </span>
                                        <span className="font-semibold">{data.deliverer_department || 'IT/Admin'}</span>
                                    </div>
                                </div>
                                <div className="flex justify-between pl-8">
                                    <div className="flex-1"> - Người bàn giao: .......................................</div>
                                    <div className="w-[30%]">Bộ phận: ....................</div>
                                </div>

                                <div className="flex justify-between mt-3">
                                    <div className="flex-1">
                                        <span className="font-normal">2/ Bên B - Người nhận bàn giao: </span>
                                        <span className="font-semibold">{data.receiver_name}</span>
                                    </div>
                                    <div className="w-[30%]">
                                        <span className="font-normal">Bộ phận: </span>
                                        <span className="font-semibold">{data.receiver_department || '....................'}</span>
                                    </div>
                                </div>

                                <div className="mt-3">
                                    <span className="font-normal">3/ Ngày bàn giao: </span>
                                    <span className="font-bold">{day}/{month}/{year}</span>
                                </div>
                            </div>
                        </div>

                        {/* II/ CONTENT */}
                        <div className="mb-6">
                            <h2 className="font-bold uppercase text-sm mb-3">II/ NỘI DUNG BÀN GIAO:</h2>
                            <p className="text-sm italic mb-2">Bên A tiến hành bàn giao tài sản cho Bên B như sau:</p>

                            <table className="w-full border-collapse border border-black text-sm">
                                <thead>
                                    <tr>
                                        <th className="border border-black p-2 w-[50px] text-center bg-gray-50">STT</th>
                                        <th className="border border-black p-2 text-center bg-gray-50">Tên tài sản</th>
                                        <th className="border border-black p-2 w-[80px] text-center bg-gray-50">Hiện<br />trạng</th>
                                        <th className="border border-black p-2 w-[80px] text-center bg-gray-50">Số<br />lượng</th>
                                        <th className="border border-black p-2 w-[150px] text-center bg-gray-50">Ghi chú</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.resources && data.resources.length > 0 ? (
                                        data.resources.map((res, index) => (
                                            <tr key={index}>
                                                <td className="border border-black p-2 text-center">{index + 1}</td>
                                                <td className="border border-black p-2">
                                                    <div className="font-semibold">{res.resource_name}</div>
                                                    {res.resource_code && <div className="text-xs italic">{res.resource_code}</div>}
                                                </td>
                                                <td className="border border-black p-2 text-center text-xs">
                                                    {res.status || 'Good'}
                                                </td>
                                                <td className="border border-black p-2 text-center">
                                                    {res.quantity || String('01').padStart(2, '0')}
                                                </td>
                                                <td className="border border-black p-2 text-xs">
                                                    {res.notes}
                                                    {res.warranty_info && <div>BH: {res.warranty_info}</div>}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="border border-black p-4 text-center italic text-gray-500">
                                                Không có tài sản nào
                                            </td>
                                        </tr>
                                    )}
                                    {/* Empty rows to fill space if needed */}
                                    {(!data.resources || data.resources.length < 3) && Array.from({ length: 3 - (data.resources?.length || 0) }).map((_, i) => (
                                        <tr key={`empty-${i}`}>
                                            <td className="border border-black p-4">&nbsp;</td>
                                            <td className="border border-black p-4">&nbsp;</td>
                                            <td className="border border-black p-4">&nbsp;</td>
                                            <td className="border border-black p-4">&nbsp;</td>
                                            <td className="border border-black p-4">&nbsp;</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer Notes */}
                        <div className="mb-12 text-sm text-justify">
                            <p className="mb-2">
                                {isReturn
                                    ? "Bên B xác nhận đã nhận lại đầy đủ các tài sản / thiết bị nêu trên. Bên A cam kết đã xóa toàn bộ dữ liệu cá nhân (nếu có) trên thiết bị."
                                    : "Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."
                                }
                            </p>
                            {!isReturn && (
                                <p className="font-bold">
                                    Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.
                                </p>
                            )}
                        </div>

                        {/* Signatures */}
                        <div className="flex justify-between text-sm uppercase font-bold px-12">
                            <div className="text-center">
                                <div className="mb-24">CHỮ KÝ BÊN A <br /> (Người giao)</div>
                                <div>{partyAName}</div>
                            </div>
                            <div className="text-center">
                                <div className="mb-24">CHỮ KÝ BÊN B <br /> (Người nhận)</div>
                                <div>{partyBName}</div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};
