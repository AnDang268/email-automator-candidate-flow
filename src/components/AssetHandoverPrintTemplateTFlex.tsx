import React, { useRef, useState, useEffect } from "react";
import { useReactToPrint } from "react-to-print";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Printer, CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";
import { getPrintTheme } from "@/utils/printTheme";

interface HandoverResource {
  resource_name: string;
  resource_code?: string;
  status?: string;
  quantity?: number;
  notes?: string;
  warranty_info?: string;
  model?: string;
  serial_number?: string;
}

interface HandoverData {
  id: string;
  type?: "ALLOCATION" | "RETURN";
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

interface AssetHandoverPrintTemplateTFlexProps {
  data: HandoverData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AssetHandoverPrintTemplateTFlex: React.FC<
  AssetHandoverPrintTemplateTFlexProps
> = ({ data, open, onOpenChange }) => {
  const componentRef = useRef<HTMLDivElement>(null);
  const theme = getPrintTheme();
  const [delivererSigUrl, setDelivererSigUrl] = useState<string | null>(
    data?.deliverer_signature_url || null,
  );

  useEffect(() => {
    if (!open || !data) return;
    if (data.deliverer_signature_url) {
      setDelivererSigUrl(data.deliverer_signature_url);
      return;
    }
    const delivererName =
      data.it_name || data.deliverer_name || "Đặng Hoàng Ân";
    supabase
      .from("employees")
      .select("signature_url")
      .ilike("full_name", `%${delivererName}%`)
      .not("signature_url", "is", null)
      .limit(1)
      .maybeSingle()
      .then(({ data: emp }) => {
        if (emp?.signature_url) {
          setDelivererSigUrl(emp.signature_url);
        } else {
          // Fallback to Dang Hoang An's signature
          supabase
            .from("employees")
            .select("signature_url")
            .ilike("full_name", "%Đặng Hoàng Ân%")
            .not("signature_url", "is", null)
            .limit(1)
            .maybeSingle()
            .then(({ data: anEmp }) => {
              if (anEmp?.signature_url) setDelivererSigUrl(anEmp.signature_url);
            });
        }
      });
  }, [open, data]);

  const handlePrint = useReactToPrint({
    // @ts-expect-error - react-to-print types might be mismatched slightly in this env
    content: () => componentRef.current,
    documentTitle: `Bien_Ban_Ban_Giao_TFlex_${data.receiver_name}_${new Date(data.created_at).toISOString().split("T")[0]}`,
    onAfterPrint: () => onOpenChange(false),
  });

  if (!open) return null;

  const formattedDate = new Date(data.created_at);
  const day = formattedDate.getDate();
  const month = formattedDate.getMonth() + 1;
  const year = formattedDate.getFullYear();

  const isReturn = data.type === "RETURN";
  const title = isReturn
    ? "BIÊN BẢN THU HỒI TÀI SẢN"
    : "BIÊN BẢN BÀN GIAO TÀI SẢN";

  const hrRepName = (data.sender_name || data.senderName || "").trim();
  const hrRepDept = (data.sender_department || data.senderDept || "HR Department").trim();
  const itRepName = (data.it_name || data.itName || "Đặng Hoàng Ân").trim();
  const itRepDept = (data.it_department || data.itDept || "IT Department").trim();

  const hasHr = Boolean(hrRepName);
  const hasIt = Boolean(itRepName);
  const hasBothPartyA = hasHr && hasIt && hrRepName.toLowerCase() !== itRepName.toLowerCase();

  const partyASignerName = isReturn
    ? data.receiver_name
    : data.deliverer_name || data.delivererName || itRepName || "Đặng Hoàng Ân";
  const partyASignerDept = isReturn
    ? data.receiver_department
    : (partyASignerName === hrRepName ? hrRepDept : itRepDept);

  const partyBName = isReturn ? (data.deliverer_name || itRepName) : data.receiver_name;
  const partyBDept = isReturn
    ? (data.deliverer_department || itRepDept)
    : data.receiver_department;

  const handleDownloadWord = () => {
    const theme = getPrintTheme();
    if (!data) return;

    try {
      const logoUrl = data.company_info?.company_logo_url || "/logo-tflex.png";
      const formattedLogoUrl = logoUrl.startsWith("http")
        ? logoUrl
        : window.location.origin + logoUrl;

      const activeDelivererSig = delivererSigUrl || data.deliverer_signature_url;
      const delivererSig = activeDelivererSig
        ? `<img src="${activeDelivererSig}" width="120" height="60" style="width: 90pt; height: 45pt; object-fit: contain;" />`
        : `<div style="font-style: italic; font-size: 9pt; color: #888; text-align: center;">(Xác nhận bởi hệ thống)</div>`;

      const receiverSig =
        data.status === "SIGNED" && data.signature_url
          ? `<img src="${data.signature_url}" width="120" height="60" style="width: 90pt; height: 45pt; object-fit: contain;" />`
          : `<div style="color: #ccc; text-align: center;">................................</div>`;

      const digitalSignInfo =
        data.status === "SIGNED"
          ? `<div style="font-size: 8pt; color: #16a34a; font-weight: bold; margin-top: 4px; text-align: center;">✓ ĐÃ KÝ DIGITAL ${day}/${month}/${year}</div>`
          : "";

      const rowsHtml =
        data.resources && data.resources.length > 0
          ? data.resources
              .map((res: any, index: number) => {
                const details = [];
                if (res.email) details.push(`- Email: ${res.email}`);
                if (res.username) details.push(`- User: ${res.username}`);
                if (res.password) details.push(`- Pass: ${res.password}`);
                if (res.device_serial)
                  details.push(`- S/N: ${res.device_serial}`);
                if (res.license_key) details.push(`- Key: ${res.license_key}`);
                if (res.version) details.push(`- Ver: ${res.version}`);

                return `
                    <tr>
                        <td style="border: 1px solid #000000; padding: 5px; text-align: center; vertical-align: middle;">${index + 1}</td>
                        <td style="border: 1px solid #000000; padding: 5px; vertical-align: middle;">
                            <div style="font-weight: bold; font-size: 10.5pt; margin-bottom: 2px;">${res.resource_name}</div>
                            ${details.length > 0 ? `<div style="font-size: 8.5pt; color: #444;">${details.join("<br/>")}</div>` : ""}
                        </td>
                        <td style="border: 1px solid #000000; padding: 5px; text-align: center; vertical-align: middle;">
                            ${res.status === "ACTIVE" || res.status === "USED" ? "Used" : "New"}
                        </td>
                        <td style="border: 1px solid #000000; padding: 5px; text-align: center; vertical-align: middle;">
                            ${String(res.quantity || 1).padStart(2, "0")}
                        </td>
                        <td style="border: 1px solid #000000; padding: 5px; vertical-align: middle;">
                            ${res.notes || ""}
                        </td>
                    </tr>
                    `;
              })
              .join("")
          : `<tr><td colspan="5" style="border: 1px solid #000000; padding: 10px; text-align: center;">Không có dữ liệu</td></tr>`;

      const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
    <meta charset='utf-8'>
    <title>${title}</title>
    ${theme.fontLink}
    <style>
        body {
            font-family: ${theme.fontFamily};
            font-size: ${theme.sizes.body};
            line-height: 1.3;
            color: #000000;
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
    </style>
</head>
<body>
    <!-- Header Box (Optimized for MS Word layout - Rowspan structure matching web print layout) -->
    <table style="width: 700px; border-collapse: collapse; border: 1px solid #000000; margin-bottom: 20px;" cellspacing="0" cellpadding="0" width="700">
        <tbody>
            <tr>
                <!-- Column 1: Logo & Company Name -->
                <td rowspan="4" width="150" style="width: 150px; border: 1px solid #000000; border-right: 1px solid #000000; text-align: center; padding: 8px; vertical-align: middle;">
                    <img src="${formattedLogoUrl}" width="120" height="55" style="width: 90pt; height: 40pt; object-fit: contain; display: block; margin: 0 auto;" />
                    <div style="font-size: ${theme.sizes.small}; font-weight: bold; color: #1e40af; margin-top: 4px; text-align: center;">
                        ${data.company_info?.company_full_name || "T-FLEX ENGINEERING CO. LTD"}
                    </div>
                </td>
                <!-- Column 2: Company Full Name -->
                <td rowspan="2" width="320" style="width: 320px; border: 1px solid #000000; border-bottom: 1px solid #000000; border-right: 1px solid #000000; font-weight: bold; text-align: center; text-transform: uppercase; font-size: ${theme.sizes.subtitle}; padding: 8px; vertical-align: middle;">
                    ${data.company_info?.company_full_name || "T-FLEX ENGINEERING CO. LTD"}
                </td>
                <!-- Column 3 & 4: Metadata Row 1 -->
                <td width="110" style="width: 110px; font-size: ${theme.sizes.small}; border: 1px solid #000000; border-bottom: 1px solid #000000; border-right: 1px solid #000000; padding: 4px; vertical-align: middle;">Mã số Tài liệu:</td>
                <td width="120" style="width: 120px; font-size: ${theme.sizes.small}; border: 1px solid #000000; border-bottom: 1px solid #000000; font-weight: bold; padding: 4px; vertical-align: middle;">${data.company_info?.doc_prefix || "TFX-P.NSHC-QT01-F06"}</td>
            </tr>
            <tr>
                <!-- Column 3 & 4: Metadata Row 2 -->
                <td style="font-size: ${theme.sizes.small}; border: 1px solid #000000; border-bottom: 1px solid #000000; border-right: 1px solid #000000; padding: 4px; vertical-align: middle;">Phiên bản:</td>
                <td style="font-size: ${theme.sizes.small}; border: 1px solid #000000; border-bottom: 1px solid #000000; padding: 4px; vertical-align: middle;">01</td>
            </tr>
            <tr>
                <!-- Column 2: Document Title -->
                <td rowspan="2" style="border: 1px solid #000000; border-right: 1px solid #000000; font-weight: bold; text-align: center; text-transform: uppercase; font-size: ${theme.sizes.title}; padding: 8px; vertical-align: middle;">
                    ${title}
                </td>
                <!-- Column 3 & 4: Metadata Row 3 -->
                <td style="font-size: ${theme.sizes.small}; border: 1px solid #000000; border-bottom: 1px solid #000000; border-right: 1px solid #000000; padding: 4px; vertical-align: middle;">Ngày hiệu lực:</td>
                <td style="font-size: ${theme.sizes.small}; border: 1px solid #000000; border-bottom: 1px solid #000000; font-weight: bold; padding: 4px; vertical-align: middle;">26/12/2025</td>
            </tr>
            <tr>
                <!-- Column 3 & 4: Metadata Row 4 -->
                <td style="font-size: ${theme.sizes.small}; border: 1px solid #000000; border-right: 1px solid #000000; padding: 4px; vertical-align: middle;">Số trang:</td>
                <td style="font-size: ${theme.sizes.small}; border: 1px solid #000000; font-weight: bold; padding: 4px; vertical-align: middle;">01/01</td>
            </tr>
        </tbody>
    </table>

    <!-- I/ PARTICIPANTS -->
    <div style="margin-top: 15px; margin-bottom: 5px;">
        <div style="font-weight: bold; text-transform: uppercase; font-size: ${theme.sizes.subtitle}; margin-bottom: 8px;">I/ THÀNH PHẦN THAM DỰ:</div>
        <table style="width: 100%; border: none;" border="0" cellspacing="0" cellpadding="3">
            ${hasBothPartyA ? `
            <tr>
                <td style="border: none; width: 25px; font-weight: bold; vertical-align: top;">1/</td>
                <td style="border: none; vertical-align: top;"><span style="text-decoration: underline; font-weight: bold;">Bên A</span> - Người ${isReturn ? "nhận" : "bàn giao"}: <b>${hrRepName}</b></td>
                <td style="border: none; width: 220px; vertical-align: top;">Bộ phận: ${hrRepDept}</td>
            </tr>
            <tr>
                <td style="border: none; vertical-align: top;"></td>
                <td style="border: none; vertical-align: top;">- Người ${isReturn ? "nhận" : "bàn giao"}: <b>${itRepName}</b></td>
                <td style="border: none; vertical-align: top;">Bộ phận: ${itRepDept}</td>
            </tr>
            ` : `
            <tr>
                <td style="border: none; width: 25px; font-weight: bold; vertical-align: top;">1/</td>
                <td style="border: none; vertical-align: top;"><span style="text-decoration: underline; font-weight: bold;">Bên A</span> - Người ${isReturn ? "nhận" : "bàn giao"}: <b>${partyASignerName}</b></td>
                <td style="border: none; width: 220px; vertical-align: top;">Bộ phận: ${partyASignerDept}</td>
            </tr>
            `}
            <tr>
                <td style="border: none; font-weight: bold; vertical-align: top;">2/</td>
                <td style="border: none; vertical-align: top;"><span style="text-decoration: underline; font-weight: bold;">Bên B</span> - Người nhận bàn giao: <b>${partyBName}</b></td>
                <td style="border: none; vertical-align: top;">Bộ phận: ${partyBDept || ""}</td>
            </tr>
            <tr>
                <td style="border: none; font-weight: bold; vertical-align: top;">3/</td>
                <td style="border: none; vertical-align: top;" colspan="2"><span style="text-decoration: underline; font-weight: bold;">Ngày bàn giao</span>: <b>${day}/${month}/${year}</b></td>
            </tr>
        </table>
    </div>

    <!-- II/ CONTENT -->
    <div style="margin-top: 20px; margin-bottom: 15px;">
        <div style="font-weight: bold; text-transform: uppercase; font-size: ${theme.sizes.subtitle}; margin-bottom: 5px;">II/ NỘI DUNG BÀN GIAO:</div>
        <div style="font-size: ${theme.sizes.tableCell}; font-style: italic; margin-bottom: 8px;">Bên A tiến hành bàn giao tài sản cho Bên B như sau:</div>
        
        <table style="width: 700px; border-collapse: collapse; border: 1px solid #000000; font-size: ${theme.sizes.tableCell};" width="700">
            <thead>
                <tr style="background-color: #f3f4f6; font-weight: bold;">
                    <th style="border: 1px solid #000000; padding: 6px; width: 40px; text-align: center;">STT</th>
                    <th style="border: 1px solid #000000; padding: 6px; text-align: left;">Tên tài sản / Thông tin chi tiết</th>
                    <th style="border: 1px solid #000000; padding: 6px; width: 80px; text-align: center;">Hiện trạng</th>
                    <th style="border: 1px solid #000000; padding: 6px; width: 70px; text-align: center;">Số lượng</th>
                    <th style="border: 1px solid #000000; padding: 6px; width: 150px; text-align: center;">Ghi chú</th>
                </tr>
            </thead>
            <tbody>
                ${rowsHtml}
            </tbody>
        </table>
    </div>

    <!-- Footer Notes -->
    <div style="margin-top: 15px; margin-bottom: 25px; font-size: ${theme.sizes.footer}; text-align: justify; line-height: 1.4;">
        <p style="margin: 0 0 4px 0;">
            ${
              isReturn
                ? "Bên B xác nhận đã nhận lại đầy đủ các tài sản. Bên A cam kết đã xóa dữ liệu cá nhân."
                : "Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."
            }
        </p>
        <p style="margin: 0; font-weight: bold;">
            Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.
        </p>
    </div>

    <!-- Signatures (Optimized for MS Word layout - flex-free table cells) -->
    <table style="width: 700px; border-collapse: collapse; border: none; margin-top: 25px;" border="0" cellspacing="0" cellpadding="0" width="700">
        <tr>
            <td width="350" style="width: 350px; text-align: center; border: none; vertical-align: top; padding: 10px;">
                <div style="font-weight: bold; text-transform: uppercase; text-decoration: underline; font-size: ${theme.sizes.subtitle}; margin-bottom: 10px; text-align: center;">BÊN GIAO (Bên A)</div>
                <div style="min-height: 70px; display: block; margin: 0 auto 5px auto; text-align: center;">
                    ${delivererSig}
                </div>
                <div style="font-weight: bold; font-size: ${theme.sizes.subtitle}; margin-top: 10px; text-align: center;">${partyASignerName}</div>
            </td>
            <td width="350" style="width: 350px; text-align: center; border: none; vertical-align: top; padding: 10px;">
                <div style="font-weight: bold; text-transform: uppercase; text-decoration: underline; font-size: ${theme.sizes.subtitle}; margin-bottom: 10px; text-align: center;">BÊN NHẬN (Bên B)</div>
                <div style="min-height: 70px; display: block; margin: 0 auto 5px auto; text-align: center;">
                    ${receiverSig}
                </div>
                <div style="font-weight: bold; font-size: ${theme.sizes.subtitle}; margin-top: 10px; text-align: center;">${partyBName}</div>
                ${digitalSignInfo}
            </td>
        </tr>
    </table>
</body>
</html>`;

      const blob = new Blob(["\ufeff" + header], {
        type: "application/msword",
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const rName = data.receiver_name || "Nguoi_Nhan";
      const dateStr = `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`;
      const prefix = isReturn ? "BBTH" : "BBBG";
      const fileName = `${prefix}_${rName.replace(/\s+/g, "_")}_${dateStr}.doc`;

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="bg-white p-4 rounded-lg w-full max-w-4xl h-[90vh] overflow-hidden flex flex-col gap-4">
        <div className="flex justify-end gap-2 sticky top-0 bg-white p-2 border-b">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button
            onClick={handleDownloadWord}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Download className="w-4 h-4 mr-2" />
            Tải Word
          </Button>
          <Button
            onClick={handlePrint}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Printer className="w-4 h-4 mr-2" />
            In Biên Bản
          </Button>
        </div>

        {/* Printable Content Area */}
        <div className="flex justify-center bg-gray-100 p-8 overflow-auto flex-1">
          <div
            ref={componentRef}
            className="bg-white p-6 box-border relative"
            style={{
              width: "210mm",
              minHeight: "297mm",
              fontFamily: theme.fontFamily,
              fontSize: theme.sizes.body,
              padding: "8mm",
            }}
          >
            {/* Status Banner */}
            {data.status === "SIGNED" && (
              <div className="mb-4 bg-green-50 border border-green-200 rounded p-2 flex items-center gap-2 text-green-800 print:hidden">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <span className="text-sm font-bold">
                  Biên bản đã có chữ ký digital
                </span>
              </div>
            )}

            {/* Header Box */}
            <table className="w-full border-collapse border border-black mb-4">
              <tbody>
                <tr>
                  {/* Logo Col */}
                  <td
                    className="border-r border-black p-2 w-[150px] text-center align-middle"
                    rowSpan={4}
                  >
                    <div className="flex flex-col items-center justify-center h-full">
                      <img
                        src={
                          data.company_info?.company_logo_url ||
                          "/logo-tflex.png"
                        }
                        alt="Logo Tflexvn"
                        className="h-16 mb-2 object-contain"
                        crossOrigin="anonymous"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          if (target.src.includes("http")) {
                            target.src = "/logo-tflex.png";
                          } else {
                            target.style.display = "none";
                          }
                        }}
                      />
                      <div className="text-xs font-bold text-[#1e40af]">
                        {data.company_info?.company_full_name || "TFLEXVN"}
                      </div>
                    </div>
                  </td>
                  {/* Company Name */}
                  <td
                    className="border-b border-r border-black p-2 text-center font-bold uppercase align-middle"
                    rowSpan={2}
                    style={{ fontSize: theme.sizes.subtitle }}
                  >
                    {data.company_info?.company_full_name ||
                      "T-FLEX ENGINEERING CO. LTD"}
                  </td>
                  {/* Right Side Info */}
                  <td className="border-b border-black p-1 pl-2 w-[120px] text-xs">
                    Mã số Tài liệu:
                  </td>
                  <td className="border-b border-black p-1 pl-2 font-semibold text-xs">
                    TFX-P.NSHC-QT01-F06
                  </td>
                </tr>
                <tr>
                  <td className="border-b border-black p-1 pl-2 text-xs">
                    Phiên bản:
                  </td>
                  <td className="border-b border-black p-1 pl-2 text-xs">01</td>
                </tr>
                <tr>
                  <td
                    className="border-b border-r border-black p-2 text-center font-bold uppercase align-middle"
                    rowSpan={2}
                    style={{ fontSize: theme.sizes.title }}
                  >
                    {title}
                  </td>
                  <td className="border-b border-black p-1 pl-2 text-xs">
                    Ngày hiệu lực:
                  </td>
                  <td className="border-b border-black p-1 pl-2 font-bold text-xs">
                    26/12/2025
                  </td>
                </tr>
                <tr>
                  <td className="p-1 pl-2 text-xs">Số trang:</td>
                  <td className="p-1 pl-2 font-bold text-xs">01</td>
                </tr>
              </tbody>
            </table>

            {/* I/ PARTICIPANTS */}
            <div className="mb-3">
              <h2 className="font-bold uppercase text-sm mb-2">
                I/ THÀNH PHẦN THAM DỰ:
              </h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "min-content 1fr 250px",
                  gap: "2px 12px",
                  fontSize: theme.sizes.subtitle,
                }}
              >
                {/* Party A */}
                {hasBothPartyA ? (
                  <>
                    <div className="font-bold">1/</div>
                    <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      <span className="underline font-bold">Bên A</span> - Người {isReturn ? "nhận" : "bàn giao"}: {hrRepName}
                    </div>
                    <div>Bộ phận: {hrRepDept}</div>

                    <div className="font-bold"></div>
                    <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      - Người {isReturn ? "nhận" : "bàn giao"}: {itRepName}
                    </div>
                    <div>Bộ phận: {itRepDept}</div>
                  </>
                ) : (
                  <>
                    <div className="font-bold">1/</div>
                    <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      <span className="underline font-bold">Bên A</span> - Người {isReturn ? "nhận" : "bàn giao"}: {partyASignerName}
                    </div>
                    <div>Bộ phận: {partyASignerDept}</div>
                  </>
                )}

                {/* Party B */}
                <div className="font-bold">2/</div>
                <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                  <span className="underline font-bold">Bên B</span> - Người
                  nhận bàn giao: {partyBName}
                </div>
                <div>Bộ phận: {partyBDept}</div>

                {/* Date */}
                <div className="font-bold">3/</div>
                <div style={{ gridColumn: "span 2" }}>
                  <span className="underline font-bold">Ngày bàn giao</span>:{" "}
                  <span className="font-bold">
                    {day}/{month}/{year}
                  </span>
                </div>
              </div>
            </div>

            {/* II/ CONTENT */}
            <div className="mb-4">
              <h2 className="font-bold uppercase text-sm mb-2">
                II/ NỘI DUNG BÀN GIAO:
              </h2>
              <p className="text-xs mb-1 italic">
                Bên A tiến hành bàn giao tài sản cho Bên B như sau:
              </p>

              <table className="w-full border-collapse border border-black text-xs">
                <thead>
                  <tr>
                    <th className="border border-black p-1 w-[40px] text-center font-bold bg-gray-100">
                      STT
                    </th>
                    <th className="border border-black p-1 text-left font-bold bg-gray-100">
                      Tên tài sản / Thông tin chi tiết
                    </th>
                    <th className="border border-black p-1 w-[70px] text-center font-bold bg-gray-100">
                      Hiện trạng
                    </th>
                    <th className="border border-black p-1 w-[70px] text-center font-bold bg-gray-100">
                      Số lượng
                    </th>
                    <th className="border border-black p-1 w-[130px] text-center font-bold bg-gray-100">
                      Ghi chú
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.resources && data.resources.length > 0 ? (
                    data.resources.map((res: any, index: number) => (
                      <tr key={index}>
                        <td className="border border-black p-1 text-center align-middle h-[35px]">
                          {index + 1}
                        </td>
                        <td className="border border-black p-1 align-middle">
                          <div className="font-bold text-sm mb-0.5">
                            {res.resource_name}
                          </div>
                          <div className="space-y-0.5 text-[10px]">
                            {res.email && <div>- Email: {res.email}</div>}
                            {res.username && <div>- User: {res.username}</div>}
                            {res.password && <div>- Pass: {res.password}</div>}
                            {res.device_serial && (
                              <div>- S/N: {res.device_serial}</div>
                            )}
                            {res.license_key && (
                              <div>- Key: {res.license_key}</div>
                            )}
                            {res.version && <div>- Ver: {res.version}</div>}
                          </div>
                        </td>
                        <td className="border border-black p-1 text-center align-middle">
                          {res.status === "ACTIVE" || res.status === "USED"
                            ? "Used"
                            : "New"}
                        </td>
                        <td className="border border-black p-1 text-center align-middle">
                          {String(res.quantity || 1).padStart(2, "0")}
                        </td>
                        <td className="border border-black p-1 text-center align-middle whitespace-pre-wrap">
                          {res.notes}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="border border-black p-2 text-center"
                      >
                        Không có dữ liệu
                      </td>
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
                  : "Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."}
              </p>
              <p className="font-bold">
                Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách
                công ty.
              </p>
            </div>

            {/* Signatures */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0 20px",
                fontSize: theme.sizes.subtitle,
              }}
            >
              <div className="text-center flex flex-col items-center">
                <div className="mb-2 font-bold uppercase underline">
                  CHỮ KÝ BÊN GIAO
                </div>
                <div className="h-20 flex items-center justify-center mb-1">
                  {(delivererSigUrl || data.deliverer_signature_url) ? (
                    <img
                      src={(delivererSigUrl || data.deliverer_signature_url)!}
                      alt="Deliverer Signature"
                      className="h-16 object-contain"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="italic text-[10px] text-gray-400">
                      (Xác nhận bởi hệ thống)
                    </div>
                  )}
                </div>
                <div className="font-bold">{partyASignerName}</div>
              </div>
              <div className="text-center flex flex-col items-center">
                <div className="mb-2 font-bold uppercase underline">
                  CHỮ KÝ BÊN NHẬN
                </div>
                <div className="h-20 flex items-center justify-center mb-1">
                  {data.status === "SIGNED" && data.signature_url ? (
                    <img
                      src={data.signature_url}
                      alt="Signature"
                      className="h-16 object-contain"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="italic text-xs text-gray-400">
                      ................................
                    </div>
                  )}
                </div>
                <div className="font-bold">{partyBName}</div>
                {data.status === "SIGNED" && (
                  <>
                    <div className="text-[9px] text-green-600 font-bold uppercase mt-1">
                      Đã ký Digital {day}/{month}/{year}
                    </div>
                    {data.metadata?.ip && (
                      <div className="text-[7px] text-gray-400 font-mono mt-0.5 max-w-[200px] leading-tight text-center">
                        IP: {data.metadata.ip} | {data.metadata.deviceType}
                        {data.metadata.model && ` (${data.metadata.model})`}
                        <br />
                        {data.metadata.platform?.replace("Win32", "Windows")}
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
                                        font-size: ${theme.sizes.footer};
                                        font-family: ${theme.fontFamily};
                                        padding-top: 5mm;
                                        border-top: 0.5px solid #eee;
                                    }
                                }
                            `}
            </style>
            <div className="hidden print:block print-footer">
              <div className="flex justify-between items-center px-4">
                <span className="text-[8pt] text-gray-400 italic">
                  Biên bản bàn giao số:{" "}
                  {data.company_info?.company_code || "TFX"}-
                  {data.id?.substring(0, 8).toUpperCase() || "BBBG"}
                </span>
                <div>
                  Trang <span className="page-number"></span>
                </div>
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
    </div>
  );
};
