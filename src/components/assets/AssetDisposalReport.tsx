import React from "react";
import { Button } from "@/components/ui/button";
import { Printer, X, Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface AssetEntry {
  id: string;
  asset_code: string;
  asset_name: string;
  purchase_date?: string;
  purchase_price?: number;
  disposal_date?: string;
  disposal_price?: number;
  disposal_reason?: string;
  disposal_method?: string;
  serial_number?: string;
  category?: string;
  department?: string;
}

interface AssetDisposalReportProps {
  assets: AssetEntry[];
  onClose: () => void;
}

export const AssetDisposalReport: React.FC<AssetDisposalReportProps> = ({
  assets,
  onClose,
}) => {
  const printDate = new Date().toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const handlePrint = () => {
    window.print();
  };

  const totalOriginalValue = assets.reduce(
    (sum, a) => sum + (a.purchase_price || 0),
    0,
  );
  const totalDisposalValue = assets.reduce(
    (sum, a) => sum + (a.disposal_price || 0),
    0,
  );

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50/50 no-print pb-20">
      <div className="max-w-[21cm] mx-auto w-full mt-8 mb-8 no-print flex justify-between items-center px-4">
        <div className="flex gap-2">
          <Button
            onClick={handlePrint}
            className="bg-red-600 hover:bg-red-700 text-white font-bold gap-2 shadow-lg"
          >
            <Printer className="w-4 h-4" />
            In biên bản (A4)
          </Button>
          <Button
            variant="outline"
            className="bg-white font-bold gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" />
            Xuất PDF
          </Button>
        </div>
        <Button variant="ghost" onClick={onClose} className="font-bold">
          <X className="w-4 h-4 mr-2" /> Đóng
        </Button>
      </div>

      {/* A4 PAPER PREVIEW */}
      <div className="mx-auto bg-white shadow-2xl w-[21cm] min-h-[29.7cm] p-[1.5cm] print:m-0 print:shadow-none print:w-full print:p-[1cm] text-zinc-900 font-serif">
        {/* HEADER */}
        <div className="flex justify-between items-start mb-8">
          <div className="text-left">
            <div className="font-bold text-sm uppercase tracking-wider">
              CÔNG TY CỔ PHẦN CÔNG NGHỆ TFLEX
            </div>
            <div className="text-[11px] text-zinc-500 italic mt-0.5">
              Số: ......-2026/BBTL-TFLEX
            </div>
          </div>
          <div className="text-center">
            <div className="font-bold text-sm uppercase">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </div>
            <div className="text-sm font-bold border-b border-zinc-900 pb-1 mb-1">
              Độc lập - Tự do - Hạnh phúc
            </div>
            <div className="text-[11px] italic mt-2 text-zinc-600">
              Thành phố Hồ Chí Minh, ngày {printDate.split("/")[0]} tháng{" "}
              {printDate.split("/")[1]} năm {printDate.split("/")[2]}
            </div>
          </div>
        </div>

        {/* TITLE */}
        <div className="text-center mb-10">
          <h1 className="text-2xl font-bold uppercase tracking-tight mb-2">
            BIÊN BẢN THANH LÝ TÀI SẢN CỐ ĐỊNH
          </h1>
          <p className="text-sm italic text-zinc-600">
            (Căn cứ theo quyết định số ....../QĐ-TFLEX ngày ....../....../2026)
          </p>
        </div>

        {/* CONTENT */}
        <div className="space-y-6 text-[13px] leading-relaxed mb-8">
          <p>
            Hôm nay, ngày {printDate}, tại trụ sở Công ty Cổ phần Công nghệ
            TFlex, chúng tôi gồm Hội đồng thanh lý tài sản bao gồm:
          </p>

          <div className="grid grid-cols-1 gap-2 pl-4">
            <p>
              1. Ông/Bà: ....................................................
              Chức danh: <strong>Trưởng phòng IT</strong> - Chủ tịch hội đồng
            </p>
            <p>
              2. Ông/Bà: ....................................................
              Chức danh: <strong>Kế toán trưởng</strong> - Thành viên
            </p>
            <p>
              3. Ông/Bà: ....................................................
              Chức danh: <strong>Thành viên hội đồng</strong>
            </p>
          </div>

          <p>
            Cùng tiến hành kiểm tra, đánh giá và thống nhất thanh lý các tài sản
            sau đây:
          </p>
        </div>

        {/* ASSET TABLE */}
        <table className="w-full border-collapse border border-zinc-900 mb-8 text-[12px]">
          <thead>
            <tr className="bg-zinc-50 font-bold text-center uppercase">
              <th className="border border-zinc-900 p-2 w-[40px]">STT</th>
              <th className="border border-zinc-900 p-2 text-left">
                Tên tài sản / Model
              </th>
              <th className="border border-zinc-900 p-2 w-[100px]">
                Mã tài sản
              </th>
              <th className="border border-zinc-900 p-2 w-[90px]">
                Nguyên giá
              </th>
              <th className="border border-zinc-900 p-2 w-[90px]">
                Giá trị thu hồi
              </th>
              <th className="border border-zinc-900 p-2 text-left">
                Lý do thanh lý
              </th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset, index) => (
              <tr key={asset.id} className="text-center">
                <td className="border border-zinc-900 p-2">{index + 1}</td>
                <td className="border border-zinc-900 p-2 text-left">
                  <div className="font-bold">{asset.asset_name}</div>
                  <div className="text-[10px] text-zinc-500 uppercase">
                    S/N: {asset.serial_number || "N/A"}
                  </div>
                </td>
                <td className="border border-zinc-900 p-2 font-mono font-bold text-[11px]">
                  {asset.asset_code}
                </td>
                <td className="border border-zinc-900 p-2 text-right">
                  {asset.purchase_price
                    ? new Intl.NumberFormat("vi-VN").format(
                        asset.purchase_price,
                      )
                    : "0"}
                </td>
                <td className="border border-zinc-900 p-2 text-right">
                  {asset.disposal_price
                    ? new Intl.NumberFormat("vi-VN").format(
                        asset.disposal_price,
                      )
                    : "0"}
                </td>
                <td className="border border-zinc-900 p-2 text-left italic">
                  {asset.disposal_reason ||
                    "Bàn giao kế toán thanh lý theo quy định."}
                </td>
              </tr>
            ))}
            <tr className="font-bold bg-zinc-50">
              <td
                colSpan={3}
                className="border border-zinc-900 p-2 text-right uppercase"
              >
                Tổng cộng ({assets.length} mục)
              </td>
              <td className="border border-zinc-900 p-2 text-right">
                {new Intl.NumberFormat("vi-VN").format(totalOriginalValue)}
              </td>
              <td className="border border-zinc-900 p-2 text-right">
                {new Intl.NumberFormat("vi-VN").format(totalDisposalValue)}
              </td>
              <td className="border border-zinc-900 p-2"></td>
            </tr>
          </tbody>
        </table>

        {/* CONCLUSION */}
        <div className="space-y-4 text-[13px] leading-relaxed mb-12">
          <p>
            <strong>Kết luận của hội đồng thanh lý:</strong> Các tài sản trên đã
            được kiểm tra kỹ lưỡng, xác nhận không còn giá trị sử dụng hiệu quả
            cho hoạt động sản xuất kinh doanh của công ty.
          </p>
          <p>
            Hội đồng thống nhất phương án thanh lý:{" "}
            <strong>
              {assets[0]?.disposal_method === "SCRAP"
                ? "Bán phế liệu/Phân loại rác thải điện tử"
                : "Bán thu hồi vốn/Sang nhượng"}
            </strong>
            .
          </p>
          <p>
            Biên bản này được lập thành 03 bản có giá trị pháp lý như nhau. 01
            bản lưu tại Phòng IT, 01 bản chuyển Phòng Kế toán, 01 bản lưu văn
            phòng công ty.
          </p>
        </div>

        {/* SIGNATURES */}
        <div className="grid grid-cols-3 text-center text-[13px] font-bold uppercase gap-4">
          <div className="space-y-20">
            <p>ĐẠI DIỆN PHÒNG IT</p>
            <div className="text-[11px] normal-case italic font-normal text-zinc-400 font-sans">
              (Ký và ghi rõ họ tên)
            </div>
          </div>
          <div className="space-y-20">
            <p>KẾ TOÁN TRƯỞNG</p>
            <div className="text-[11px] normal-case italic font-normal text-zinc-400 font-sans">
              (Ký và ghi rõ họ tên)
            </div>
          </div>
          <div className="space-y-20">
            <p>BAN GIÁM ĐỐC</p>
            <div className="text-[11px] normal-case italic font-normal text-zinc-400 font-sans">
              (Ký, đóng dấu và ghi rõ họ tên)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
