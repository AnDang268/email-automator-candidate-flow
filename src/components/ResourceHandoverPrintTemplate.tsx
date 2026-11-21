import React, { useRef, useState, useEffect } from "react";
import { useReactToPrint } from "react-to-print";
import { Button } from "@/components/ui/button";
import { Printer, CheckCircle2, FileText, Download } from "lucide-react";
import { supabase } from "../integrations/supabase/client";
import { toast } from "sonner";
import { getPrintTheme } from "@/utils/printTheme";

export interface ResourceHandoverData {
  id: string;
  created_at: string;
  status?: string;
  signature_url?: string;
  company_info?: any;

  // Bên B — Người nhận
  employee_code: string;
  employee_name: string;
  department: string;
  position?: string;

  // Bên A — Người bàn giao
  senderName?: string; // HR/HCNS — default Trần Thị Thúy Ngọc
  senderDept?: string; // default Nhân sự
  itName?: string; // IT — default Đặng Hoàng Ân
  itDept?: string; // default IT

  // Tài sản / tài nguyên
  resources: {
    resource_name: string;
    resource_type: string;
    username?: string;
    password?: string;
    email?: string;
    device_serial?: string;
    license_key?: string;
    version?: string;
    edition?: string;
    allocated_date: string;
    expiry_date: string;
    condition?: string;
    quantity?: number;
    notes?: string;
    access_url?: string;
    sub_modules?: string;
    related_asset_id?: string;
    installed_on_asset?: string;
  }[];

  isRecall?: boolean;
  recallReason?: string;
  recallDate?: string;
}

interface Props {
  data: ResourceHandoverData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isRecall?: boolean;
  recallReason?: string;
  recallDate?: string;
}

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────
const DetailLine = ({ label, value }: { label: string; value?: string }) => {
  if (!value || value === "null" || value === "undefined") return null;
  return (
    <div style={{ fontSize: "11px", color: "#666", marginTop: 2 }}>
      <span style={{ fontWeight: 600 }}>{label}: </span>
      <span>{value}</span>
    </div>
  );
};

const formatCondition = (condition?: string): string => {
  if (!condition) return "Tốt";
  const condUpper = condition.toUpperCase();
  switch (condUpper) {
    case "NEW":
      return "Mới";
    case "GOOD":
    case "EXCELLENT":
      return "Tốt";
    case "FAIR":
      return "Khá/Trung bình";
    case "POOR":
      return "Kém";
    case "BROKEN":
    case "DAMAGED":
      return "Hỏng";
    default:
      return condition;
  }
};

// ────────────────────────────────────────────────────────────
// Component
// ────────────────────────────────────────────────────────────
export const ResourceHandoverPrintTemplate: React.FC<Props> = ({
  data,
  open,
  onOpenChange,
  isRecall,
  recallReason,
  recallDate,
}) => {
  const componentRef = useRef<HTMLDivElement>(null);
  const theme = getPrintTheme();
  const [selectedTemplate, setSelectedTemplate] = useState<"KTT" | "TFLEX">(
    "KTT",
  );
  const [tflexLogoUrl, setTflexLogoUrl] = useState("");
  const [delivererSignatureUrl, setDelivererSignatureUrl] = useState("");
  const [receiverSignatureUrl, setReceiverSignatureUrl] = useState("");

  useEffect(() => {
    if (open) {
      supabase
        .from("system_settings")
        .select("value")
        .eq("key", "tflex_logo_url")
        .single()
        .then(({ data }) => {
          if (data?.value) setTflexLogoUrl(data.value);
        });

      // Reset signature when re-opened
      setDelivererSignatureUrl("");
      setReceiverSignatureUrl("");
    }
  }, [open]);

  // Fetch the IT deliverer's signature whenever their name is known
  useEffect(() => {
    if (!open || !data) return;
    const delivererName = data.itName || "Đặng Hoàng Ân";
    supabase
      .from("employees")
      .select("signature_url")
      .ilike("full_name", delivererName)
      .maybeSingle()
      .then(({ data: emp }) => {
        if (emp?.signature_url) setDelivererSignatureUrl(emp.signature_url);
      });
  }, [open, data]);

  // Fetch or sync the recipient's signature if not directly present in data
  useEffect(() => {
    if (!open || !data) return;
    if (data.signature_url) {
      setReceiverSignatureUrl(data.signature_url);
      return;
    }
    if (!data.employee_name && !data.employee_code) return;

    let query = supabase.from("employees").select("signature_url");
    if (data.employee_code) {
      query = query.or(
        `employee_code.eq.${data.employee_code},full_name.ilike.${data.employee_name}`,
      );
    } else {
      query = query.ilike("full_name", data.employee_name);
    }

    query
      .not("signature_url", "is", null)
      .limit(1)
      .maybeSingle()
      .then(({ data: emp }) => {
        if (emp?.signature_url) setReceiverSignatureUrl(emp.signature_url);
      });
  }, [open, data]);

  const isTflexTemplate =
    selectedTemplate === "TFLEX" ||
    Boolean(data?.employee_code && data.employee_code.toUpperCase().includes("TFLEX")) ||
    Boolean(data?.department && data.department.toUpperCase().includes("TFLEX"));

  const senderName = data?.senderName || "Trần Thúy Ngọc";
  const senderDept = data?.senderDept || (isTflexTemplate ? "HR Department" : "Nhân sự");
  const itName = data?.itName || "Đặng Hoàng Ân";
  const itDept = data?.itDept || (isTflexTemplate ? "IT Department" : "IT");
  const delivererSigner = data?.deliverer_name || data?.delivererName || itName || "Đặng Hoàng Ân";
  const hasBothPartyA = Boolean(
    senderName && itName && senderName.toLowerCase() !== itName.toLowerCase()
  );

  const templateConfig =
    selectedTemplate === "TFLEX"
      ? {
          logoSrc:
            data?.company_info?.company_logo_url &&
            data.company_info.company_logo_url !== "null"
              ? data.company_info.company_logo_url
              : tflexLogoUrl && tflexLogoUrl !== "null"
                ? tflexLogoUrl
                : "/logo-tflex.png",
          companyName:
            data?.company_info?.company_full_name ||
            "T-FLEX ENGINEERING CO. LTD",
          docCode: data?.company_info?.doc_prefix || "TFX-P.NSHC-QT01-F06",
        }
      : {
          logoSrc:
            data?.company_info?.company_logo_url &&
            data.company_info.company_logo_url !== "null"
              ? data.company_info.company_logo_url
              : "/logo-ktt-do.png",
          companyName:
            data?.company_info?.company_full_name || "CTY TNHH KIÊN THÀNH TÍN",
          docCode: data?.company_info?.doc_prefix || "KTT-P.NSHC-QT01-F06",
        };

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `BB_BanGiao_${data?.employee_name?.replace(/\s+/g, "_") || "NV"}`,
    onAfterPrint: () => onOpenChange(false),
  });

  const activeDateStr = isRecall && recallDate ? recallDate : data?.created_at;
  const dateObj = new Date(activeDateStr || new Date());
  const dateStr = `${String(dateObj.getDate()).padStart(2, "0")}/${String(dateObj.getMonth() + 1).padStart(2, "0")}/${dateObj.getFullYear()}`;

  const signDateObj = (data as any)?.signed_at
    ? new Date((data as any).signed_at)
    : dateObj;
  const signDateStr = `${String(signDateObj.getDate()).padStart(2, "0")}/${String(signDateObj.getMonth() + 1).padStart(2, "0")}/${signDateObj.getFullYear()}`;

  const handleDownloadWord = () => {
    const theme = getPrintTheme();
    if (!data) return;

    try {
      const formattedLogoUrl = templateConfig.logoSrc.startsWith("http")
        ? templateConfig.logoSrc
        : window.location.origin + templateConfig.logoSrc;

      const delivererSig = delivererSignatureUrl
        ? `<img src="${delivererSignatureUrl}" width="120" height="60" style="width: 90pt; height: 45pt; object-fit: contain;" />`
        : `<div style="font-style: italic; font-size: 9pt; color: #888; text-align: center;">(Xác nhận bởi hệ thống)</div>`;

      const effectiveReceiverSig = data.signature_url || receiverSignatureUrl;
      const isReceiverSigned = data.status === "SIGNED" || !!effectiveReceiverSig;

      const receiverSig =
        isReceiverSigned && effectiveReceiverSig
          ? `<img src="${effectiveReceiverSig}" width="120" height="60" style="width: 90pt; height: 45pt; object-fit: contain;" />`
          : `<div style="color: #ccc; text-align: center;">................................</div>`;

      const digitalSignInfo =
        isReceiverSigned
          ? `<div style="font-size: 8.5pt; color: #16a34a; font-weight: bold; margin-top: 4px; text-align: center;">✓ ĐÃ KÝ DIGITAL ${signDateStr}</div>`
          : "";

      const resources = data.resources || [];
      const groupedResources: Array<{
        res: any;
        idx: number;
        sharedCreds?: boolean;
        isFirstInGroup?: boolean;
        groupSize?: number;
        isChild?: boolean;
      }> = [];

      resources.forEach((res, idx) => {
        const credKey =
          (res.username || "") + (res.password || "") + (res.access_url || "");
        const isMultiModule =
          credKey !== "" &&
          resources.filter(
            (r) =>
              (r.username || "") + (r.password || "") + (r.access_url || "") ===
              credKey,
          ).length > 1;

        const isChild =
          res.installed_on_asset &&
          resources.some((r) => r.related_asset_id === res.installed_on_asset);

        if (isMultiModule) {
          const firstIdx = resources.findIndex(
            (r) =>
              (r.username || "") + (r.password || "") + (r.access_url || "") ===
              credKey,
          );
          groupedResources.push({
            res,
            idx,
            sharedCreds: true,
            isFirstInGroup: firstIdx === idx,
            isChild: !!isChild,
            groupSize: resources.filter(
              (r) =>
                (r.username || "") +
                  (r.password || "") +
                  (r.access_url || "") ===
                credKey,
            ).length,
          });
        } else {
          groupedResources.push({ res, idx, isChild: !!isChild });
        }
      });

      const rowsHtml = groupedResources
        .map(
          ({ res, idx, sharedCreds, isFirstInGroup, groupSize, isChild }) => {
            const details = [];
            if (res.device_serial) details.push(`S/N: ${res.device_serial}`);
            if (res.license_key) details.push(`Key: ${res.license_key}`);

            let notesHtml = "";
            if (res.username || res.password || res.email) {
              notesHtml +=
                '<div style="margin-bottom: 4px; padding-bottom: 4px; border-bottom: 1px dashed #eee;">';
              notesHtml += `<div><strong>Tài khoản:</strong> ${res.username || res.email || "---"}</div>`;
              if (res.password) {
                notesHtml += `<div><strong>Mật khẩu:</strong> ${res.password}`;
                if (sharedCreds && isFirstInGroup) {
                  notesHtml += ` <span style="font-size: 8pt; color: #2563eb; font-style: italic;">(Chung cho nhóm ${groupSize})</span>`;
                }
                notesHtml += "</div>";
              }
              if (res.sub_modules) {
                notesHtml += `<div style="font-size: 8.5pt; color: #555;"><strong>Modules:</strong> ${res.sub_modules}</div>`;
              }
              if (res.access_url) {
                notesHtml += `<div style="font-size: 8.5pt; color: #555;"><strong>URL:</strong> ${res.access_url}</div>`;
              }
              if (res.accessories) {
                notesHtml += `<div style="font-size: 8.5pt; color: #047857; font-weight: bold;">+ Phụ kiện: ${res.accessories}</div>`;
              }
              notesHtml += "</div>";
            }

            if (res.notes) {
              notesHtml += `<div>${res.notes.split(/\n/).join("<br/>")}</div>`;
            } else if (res.expiry_date && res.expiry_date !== "Không có") {
              notesHtml += `<div style="font-size: 9pt;">📅 Hạn: ${res.expiry_date}</div>`;
            }

            return `
                <tr>
                    <td style="border: 1px solid #000000; padding: 5px; text-align: center; vertical-align: top;">${idx + 1}</td>
                    <td style="border: 1px solid #000000; padding: 5px; vertical-align: top;">
                        <div style="font-weight: bold; font-size: 10.5pt; margin-bottom: 2px; ${isChild ? "padding-left: 15px;" : ""}">
                            ${isChild ? '<span style="color: #999;">└─ </span>' : ""}${res.resource_name}
                        </div>
                        ${details.length > 0 ? `<div style="font-size: 8.5pt; color: #444; ${isChild ? "padding-left: 15px;" : ""}">${details.join("<br/>")}</div>` : ""}
                    </td>
                    <td style="border: 1px solid #000000; padding: 5px; text-align: center; vertical-align: top;">
                        ${formatCondition(res.condition)}
                    </td>
                    <td style="border: 1px solid #000000; padding: 5px; text-align: center; vertical-align: top;">
                        ${res.quantity ? String(res.quantity).padStart(2, "0") : "01"}
                    </td>
                    <td style="border: 1px solid #000000; padding: 5px; vertical-align: top; ${sharedCreds && !isFirstInGroup ? "background-color: #fafafa;" : ""}">
                        ${notesHtml}
                    </td>
                </tr>
                `;
          },
        )
        .join("");

      const title = isRecall
        ? "BIÊN BẢN THU HỒI TÀI SẢN"
        : "BIÊN BẢN BÀN GIAO TÀI SẢN";
      const prefix = isRecall ? "BBTH" : "BBBG";

      const headerHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
    <meta charset='utf-8'>
    <title>${title}</title>
    <style>
        body {
            font-family: 'Times New Roman', Times, serif;
            font-size: 11.5pt;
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
                    <div style="font-size: 8.5pt; font-weight: bold; color: ${selectedTemplate === "TFLEX" ? "#1e40af" : "#e11d48"}; margin-top: 4px; text-align: center;">
                        ${templateConfig.companyName}
                    </div>
                </td>
                <!-- Column 2: Company Full Name -->
                <td rowspan="2" width="320" style="width: 320px; border: 1px solid #000000; border-bottom: 1px solid #000000; border-right: 1px solid #000000; font-weight: bold; text-align: center; text-transform: uppercase; font-size: 11pt; padding: 8px; vertical-align: middle;">
                    ${templateConfig.companyName}
                </td>
                <!-- Column 3 & 4: Metadata Row 1 -->
                <td width="110" style="width: 110px; font-size: 8.5pt; border: 1px solid #000000; border-bottom: 1px solid #000000; border-right: 1px solid #000000; padding: 4px; vertical-align: middle;">Mã số Tài liệu:</td>
                <td width="120" style="width: 120px; font-size: 8.5pt; border: 1px solid #000000; border-bottom: 1px solid #000000; font-weight: bold; padding: 4px; vertical-align: middle;">${templateConfig.docCode}</td>
            </tr>
            <tr>
                <!-- Column 3 & 4: Metadata Row 2 -->
                <td style="font-size: 8.5pt; border: 1px solid #000000; border-bottom: 1px solid #000000; border-right: 1px solid #000000; padding: 4px; vertical-align: middle;">Phiên bản:</td>
                <td style="font-size: 8.5pt; border: 1px solid #000000; border-bottom: 1px solid #000000; padding: 4px; vertical-align: middle;">01</td>
            </tr>
            <tr>
                <!-- Column 2: Document Title -->
                <td rowspan="2" style="border: 1px solid #000000; border-right: 1px solid #000000; font-weight: bold; text-align: center; text-transform: uppercase; font-size: 12pt; padding: 8px; vertical-align: middle;">
                    ${title}
                </td>
                <!-- Column 3 & 4: Metadata Row 3 -->
                <td style="font-size: 8.5pt; border: 1px solid #000000; border-bottom: 1px solid #000000; border-right: 1px solid #000000; padding: 4px; vertical-align: middle;">Ngày hiệu lực:</td>
                <td style="font-size: 8.5pt; border: 1px solid #000000; border-bottom: 1px solid #000000; font-weight: bold; padding: 4px; vertical-align: middle;">${dateStr}</td>
            </tr>
            <tr>
                <!-- Column 3 & 4: Metadata Row 4 -->
                <td style="font-size: 8.5pt; border: 1px solid #000000; border-right: 1px solid #000000; padding: 4px; vertical-align: middle;">Số trang:</td>
                <td style="font-size: 8.5pt; border: 1px solid #000000; font-weight: bold; padding: 4px; vertical-align: middle;">01/01</td>
            </tr>
        </tbody>
    </table>

    <!-- I/ PARTICIPANTS -->
    <div style="margin-top: 15px; margin-bottom: 5px;">
        <div style="font-weight: bold; text-transform: uppercase; font-size: 11pt; margin-bottom: 8px;">I/ THÀNH PHẦN THAM DỰ:</div>
        <table style="width: 100%; border: none;" border="0" cellspacing="0" cellpadding="3">
            ${
              hasBothPartyA
                ? `<tr>
                <td style="border: none; width: 25px; font-weight: bold; vertical-align: top;">1/</td>
                <td style="border: none; vertical-align: top;"><span style="text-decoration: underline; font-weight: bold;">Bên A</span> - Người ${isRecall ? "nhận" : "bàn giao"}: <b>${senderName}</b></td>
                <td style="border: none; width: 250px; vertical-align: top;">Bộ phận: ${senderDept}</td>
            </tr>
            <tr>
                <td style="border: none; vertical-align: top;"></td>
                <td style="border: none; vertical-align: top;">- Người ${isRecall ? "nhận" : "bàn giao"}: <b>${itName}</b></td>
                <td style="border: none; vertical-align: top;">Bộ phận: ${itDept}</td>
            </tr>`
                : `<tr>
                <td style="border: none; width: 25px; font-weight: bold; vertical-align: top;">1/</td>
                <td style="border: none; vertical-align: top;"><span style="text-decoration: underline; font-weight: bold;">Bên A</span> - Người ${isRecall ? "nhận" : "bàn giao"}: <b>${delivererSigner}</b></td>
                <td style="border: none; width: 250px; vertical-align: top;">Bộ phận: ${itDept || senderDept}</td>
            </tr>`
            }
            <tr>
                <td style="border: none; font-weight: bold; vertical-align: top;">2/</td>
                <td style="border: none; vertical-align: top;"><span style="text-decoration: underline; font-weight: bold;">Bên B</span> - Người ${isRecall ? "trả" : "nhận"}: <b>${data.employee_name} (${data.employee_code || "N/A"})</b></td>
                <td style="border: none; vertical-align: top;">Bộ phận: ${data.department || ""}</td>
            </tr>
            <tr>
                <td style="border: none; font-weight: bold; vertical-align: top;">3/</td>
                <td style="border: none; vertical-align: top;" colspan="2"><span style="text-decoration: underline; font-weight: bold;">Ngày ${isRecall ? "thu hồi" : "bàn giao"}</span>: <b>${dateStr}</b> ${data.id && (data.id.startsWith("BBBG") || data.id.length > 5) ? ` &nbsp;&nbsp;&nbsp;&nbsp; ${isRecall ? "BBTH" : "BBBG"} số: <b>${data.id}</b>` : ""}</td>
            </tr>
        </table>
    </div>

    <!-- II/ CONTENT -->
    <div style="margin-top: 20px; margin-bottom: 15px;">
        <div style="font-weight: bold; text-transform: uppercase; font-size: 11pt; margin-bottom: 5px;">II/ NỘI DUNG ${isRecall ? "THU HỒI" : "BÀN GIAO"}:</div>
        <div style="font-size: 9.5pt; font-style: italic; margin-bottom: 8px;">
            ${
              isRecall
                ? recallReason
                  ? `Lý do thu hồi: ${recallReason}`
                  : "Bên B tiến hành bàn giao/hoàn trả tài sản cho Bên A như sau:"
                : "Bên A tiến hành bàn giao tài sản cho Bên B như sau:"
            }
        </div>
        
        <table style="width: 700px; border-collapse: collapse; border: 1px solid #000000; font-size: 9.5pt;" width="700">
            <thead>
                <tr style="background-color: #f3f4f6; font-weight: bold;">
                    <th style="border: 1px solid #000000; padding: 6px; width: 40px; text-align: center;">STT</th>
                    <th style="border: 1px solid #000000; padding: 6px; text-align: left;">Tên tài sản / Chi tiết</th>
                    <th style="border: 1px solid #000000; padding: 6px; width: 80px; text-align: center;">Hiện trạng</th>
                    <th style="border: 1px solid #000000; padding: 6px; width: 50px; text-align: center;">SL</th>
                    <th style="border: 1px solid #000000; padding: 6px; width: 220px; text-align: center;">Ghi chú</th>
                </tr>
            </thead>
            <tbody>
                ${rowsHtml}
            </tbody>
        </table>
    </div>

    <!-- Terms & Notes -->
    <div style="margin-top: 15px; margin-bottom: 25px; font-size: 10pt; text-align: justify; line-height: 1.4;">
        <p style="margin: 0 0 4px 0;">
            ${
              isRecall
                ? "Bên A xác nhận đã nhận lại tài sản với hiện trạng như trên. Mọi trách nhiệm quản lý tài sản của Bên B đối với các mục trên chính thức chấm dứt."
                : "Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."
            }
        </p>
        <p style="margin: 0; font-weight: bold; font-style: italic;">
            Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.
        </p>
    </div>

    <!-- Signatures -->
    <table style="width: 700px; border-collapse: collapse; border: none; margin-top: 25px;" border="0" cellspacing="0" cellpadding="0" width="700">
        <tr>
            <td width="350" style="width: 350px; text-align: center; border: none; vertical-align: top; padding: 10px;">
                <div style="font-weight: bold; text-transform: uppercase; text-decoration: underline; font-size: 11pt; margin-bottom: 10px; text-align: center;">${isRecall ? "BÊN NHẬN (Bên A)" : "BÊN GIAO (Bên A)"}</div>
                <div style="min-height: 70px; display: block; margin: 0 auto 5px auto; text-align: center;">
                    ${delivererSig}
                </div>
                <div style="font-weight: bold; font-size: 11pt; margin-top: 10px; text-align: center;">${delivererSigner}</div>
            </td>
            <td width="350" style="width: 350px; text-align: center; border: none; vertical-align: top; padding: 10px;">
                <div style="font-weight: bold; text-transform: uppercase; text-decoration: underline; font-size: 11pt; margin-bottom: 10px; text-align: center;">${isRecall ? "BÊN TRẢ (Bên B)" : "BÊN NHẬN (Bên B)"}</div>
                <div style="min-height: 70px; display: block; margin: 0 auto 5px auto; text-align: center;">
                    ${receiverSig}
                </div>
                <div style="font-weight: bold; font-size: 11pt; margin-top: 10px; text-align: center;">${data.employee_name}</div>
                ${digitalSignInfo}
            </td>
        </tr>
    </table>
</body>
</html>`;

      const blob = new Blob(["\ufeff" + headerHtml], {
        type: "application/msword",
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const rName = data.employee_name || "Nguoi_Nhan";
      const fileName = `${prefix}_${rName.replace(/\s+/g, "_")}_${dateStr.replace(/\//g, "-")}.doc`;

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

  if (!open || !data) return null;

  // Shared cell style
  const cell = (extra: React.CSSProperties = {}): React.CSSProperties => ({
    border: "1px solid #000",
    padding: "3px 7px",
    verticalAlign: "middle",
    ...extra,
  });

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.8)",
      }}
    >
      <div
        style={{
          background: "#fff",
          padding: 16,
          borderRadius: 8,
          width: "100%",
          maxWidth: 960,
          height: "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {/* ─── Toolbar ─── */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            position: "sticky",
            top: 0,
            background: "#fff",
            padding: 8,
            borderBottom: "1px solid #e5e7eb",
            zIndex: 10,
          }}
        >
          {/* Template Selector */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span
              style={{ fontSize: "12px", color: "#6b7280", fontWeight: 600 }}
            >
              Mẫu in:
            </span>
            <button
              onClick={() => setSelectedTemplate("KTT")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "4px 10px",
                border:
                  selectedTemplate === "KTT"
                    ? "2px solid #2563eb"
                    : "2px solid #e5e7eb",
                borderRadius: 6,
                background: selectedTemplate === "KTT" ? "#eff6ff" : "#fff",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              <FileText style={{ width: 13, height: 13, color: "#dc2626" }} />
              KTT
            </button>
            <button
              onClick={() => setSelectedTemplate("TFLEX")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "4px 10px",
                border:
                  selectedTemplate === "TFLEX"
                    ? "2px solid #2563eb"
                    : "2px solid #e5e7eb",
                borderRadius: 6,
                background: selectedTemplate === "TFLEX" ? "#eff6ff" : "#fff",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              <FileText style={{ width: 13, height: 13, color: "#1d4ed8" }} />
              TFlex
            </button>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Đóng
            </Button>
            <Button
              onClick={handleDownloadWord}
              style={{
                background: "#10b981",
                color: "#fff",
                border: "none",
                display: "flex",
                alignItems: "center",
              }}
            >
              <Download style={{ width: 16, height: 16, marginRight: 6 }} />
              Tải Word
            </Button>
            <Button
              onClick={handlePrint}
              style={{
                background: "#2563eb",
                color: "#fff",
                border: "none",
                display: "flex",
                alignItems: "center",
              }}
            >
              <Printer style={{ width: 16, height: 16, marginRight: 6 }} />
              In Biên Bản
            </Button>
          </div>
        </div>

        {/* ─── Print Preview ─── */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            background: "#f3f4f6",
            padding: 32,
            overflow: "auto",
            flex: 1,
          }}
        >
          <div
            ref={componentRef}
            style={{
              background: "#fff",
              padding: "10mm",
              boxSizing: "border-box",
              width: "210mm",
              minHeight: "297mm",
              fontFamily: theme.fontFamily,
              fontSize: theme.sizes.body,
              lineHeight: 1.3,
              color: "#1a1a1a",
            }}
          >
            {/* Status Banner (Small, for internal view) */}
            {data.status === "SIGNED" && (
              <div
                style={{
                  marginBottom: 16,
                  backgroundColor: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 6,
                  padding: 8,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: "#166534",
                }}
                className="print:hidden"
              >
                <CheckCircle2
                  style={{ width: 20, height: 20, color: "#16a34a" }}
                />
                <span style={{ fontSize: theme.sizes.subtitle, fontWeight: "bold" }}>
                  Biên bản đã có chữ ký digital
                </span>
              </div>
            )}

            {/* ═══ HEADER TABLE (Matching Audit Guidelines v2.1) ═══ */}
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginBottom: 10,
                tableLayout: "fixed",
              }}
            >
              <tbody>
                <tr style={{ height: "35px" }}>
                  <td
                    rowSpan={4}
                    style={cell({
                      width: "25%",
                      textAlign: "center",
                      padding: "10px",
                    })}
                  >
                    <img
                      src={templateConfig.logoSrc}
                      alt="Logo"
                      style={{
                        maxWidth: "100%",
                        maxHeight: "50px",
                        objectFit: "contain",
                        display: "block",
                        margin: "0 auto",
                      }}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (target.src && target.src.includes("http") && !target.src.startsWith(window.location.origin)) {
                          target.src =
                            selectedTemplate === "TFLEX"
                              ? "/logo-tflex.png"
                              : "/logo-ktt-do.png";
                        } else if (
                          selectedTemplate === "TFLEX" &&
                          !target.src.startsWith("data:")
                        ) {
                          // Fallback to base64 if normal path fails
                          target.src =
                            "data:image/png;base64,iVBORw0KGgoAAAASUVORK5CYII=";
                        } else {
                          target.style.display = "none";
                        }
                      }}
                    />
                  </td>
                  <td
                    rowSpan={2}
                    style={cell({
                      width: "37%",
                      textAlign: "center",
                      fontWeight: "bold",
                      verticalAlign: "middle",
                      fontSize: theme.sizes.subtitle,
                    })}
                  >
                    {templateConfig.companyName}
                  </td>
                  <td
                    style={cell({
                      width: "19.76%",
                      fontSize: theme.sizes.small,
                      color: "#1a1a1a",
                      padding: "2px 4px",
                    })}
                  >
                    Mã tài liệu:
                  </td>
                  <td
                    style={cell({
                      width: "18.24%",
                      fontWeight: "bold",
                      fontSize: theme.sizes.small,
                      padding: "2px 4px",
                    })}
                  >
                    {templateConfig.docCode}
                  </td>
                </tr>
                <tr style={{ height: "35px" }}>
                  <td
                    style={cell({
                      fontSize: theme.sizes.small,
                      color: "#1a1a1a",
                      padding: "2px 4px",
                    })}
                  >
                    Phiên bản:
                  </td>
                  <td
                    style={cell({
                      fontWeight: "bold",
                      fontSize: theme.sizes.small,
                      padding: "2px 4px",
                    })}
                  >
                    01
                  </td>
                </tr>
                <tr style={{ height: "35px" }}>
                  <td
                    rowSpan={2}
                    style={cell({
                      textAlign: "center",
                      fontWeight: "bold",
                      verticalAlign: "middle",
                      fontSize: theme.sizes.title,
                    })}
                  >
                    {isRecall
                      ? "BIÊN BẢN THU HỒI TÀI SẢN"
                      : "BIÊN BẢN BÀN GIAO TÀI SẢN"}
                  </td>
                  <td
                    style={cell({
                      fontSize: theme.sizes.small,
                      color: "#1a1a1a",
                      padding: "2px 4px",
                    })}
                  >
                    Ngày hiệu lực:
                  </td>
                  <td
                    style={cell({
                      fontWeight: "bold",
                      fontSize: theme.sizes.small,
                      padding: "2px 4px",
                    })}
                  >
                    {dateStr}
                  </td>
                </tr>
                <tr style={{ height: "35px" }}>
                  <td
                    style={cell({
                      fontSize: theme.sizes.small,
                      color: "#1a1a1a",
                      padding: "2px 4px",
                    })}
                  >
                    Số trang:
                  </td>
                  <td
                    style={cell({
                      fontWeight: "bold",
                      fontSize: theme.sizes.small,
                      padding: "2px 4px",
                    })}
                  >
                    01/01
                  </td>
                </tr>
              </tbody>
            </table>

            <div
              style={{
                fontWeight: "bold",
                margin: "12px 0 6px",
                fontSize: theme.sizes.subtitle,
                borderBottom: "1px solid #eee",
                paddingBottom: 2,
              }}
            >
              I/ THÀNH PHẦN THAM DỰ:
            </div>
            <div style={{ marginLeft: 15, lineHeight: 1.8, fontSize: theme.sizes.body }}>
              {/* Bên A - Grouped */}
              {hasBothPartyA ? (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 280px",
                      marginBottom: 4,
                    }}
                  >
                    <div>
                      1/ Bên A - Người {isRecall ? "nhận" : "bàn giao"}:{" "}
                      <strong>{senderName}</strong>
                    </div>
                    <div style={{ paddingLeft: 10 }}>Bộ phận: {senderDept}</div>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 280px",
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ paddingLeft: 18 }}>
                      - Người {isRecall ? "nhận" : "bàn giao"}:{" "}
                      <strong>{itName}</strong>
                    </div>
                    <div style={{ paddingLeft: 10 }}>Bộ phận: {itDept}</div>
                  </div>
                </>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 280px",
                    marginBottom: 8,
                  }}
                >
                  <div>
                    1/ Bên A - Người {isRecall ? "nhận" : "bàn giao"}:{" "}
                    <strong>{delivererSigner}</strong>
                  </div>
                  <div style={{ paddingLeft: 10 }}>Bộ phận: {itDept || senderDept}</div>
                </div>
              )}

              {/* Bên B */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 280px",
                  marginBottom: 8,
                  paddingTop: 4,
                  borderTop: "1px dashed #f0f0f0",
                }}
              >
                <div>
                  2/ Bên B - Người {isRecall ? "trả" : "nhận"}:{" "}
                  <strong>
                    {data.employee_name} ({data.employee_code || "N/A"})
                  </strong>
                </div>
                <div style={{ paddingLeft: 10 }}>
                  Bộ phận: {data.department}
                </div>
              </div>

              {/* Meta Info */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 280px",
                  marginTop: 4,
                }}
              >
                <div>
                  3/ Ngày {isRecall ? "thu hồi" : "bàn giao"}:{" "}
                  <strong>{dateStr}</strong>
                </div>
                {data.id &&
                  (data.id.startsWith("BBBG") || data.id.length > 5) && (
                    <div style={{ paddingLeft: 10 }}>
                      {isRecall ? "BBTH" : "BBBG"} số:{" "}
                      <strong>{data.id}</strong>
                    </div>
                  )}
              </div>
            </div>

            {/* ═══ SECTION II: NỘI DUNG BÀN GIAO ═══ */}
            <div
              style={{
                fontWeight: "bold",
                margin: "12px 0 6px",
                fontSize: theme.sizes.subtitle,
              }}
            >
              II/ NỘI DUNG {isRecall ? "THU HỒI" : "BÀN GIAO"}:
            </div>
            <div style={{ marginBottom: 8, fontSize: theme.sizes.body }}>
              {isRecall
                ? recallReason
                  ? `Lý do thu hồi: ${recallReason}`
                  : "Bên B tiến hành bàn giao/hoàn trả tài sản cho Bên A như sau:"
                : "Bên A tiến hành bàn giao tài sản cho Bên B như sau:"}
            </div>

            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: theme.sizes.tableHeader,
                tableLayout: "fixed",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "#f5f5f5",
                    fontWeight: "bold",
                    textAlign: "center",
                  }}
                >
                  <th
                    style={{
                      border: "1px solid #000",
                      padding: "6px 4px",
                      width: "6%",
                      verticalAlign: "middle",
                    }}
                  >
                    STT
                  </th>
                  <th
                    style={{
                      border: "1px solid #000",
                      padding: "6px 8px",
                      width: "36%",
                      verticalAlign: "middle",
                    }}
                  >
                    Tên tài sản / Chi tiết
                  </th>
                  <th
                    style={{
                      border: "1px solid #000",
                      padding: "6px 4px",
                      width: "12%",
                      verticalAlign: "middle",
                    }}
                  >
                    Hiện trạng
                  </th>
                  <th
                    style={{
                      border: "1px solid #000",
                      padding: "6px 4px",
                      width: "8%",
                      verticalAlign: "middle",
                    }}
                  >
                    SL
                  </th>
                  <th
                    style={{
                      border: "1px solid #000",
                      padding: "6px 8px",
                      width: "38%",
                      verticalAlign: "middle",
                    }}
                  >
                    Ghi chú
                  </th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const resources = data.resources || [];
                  const groupedResources: Array<{
                    res: any;
                    idx: number;
                    sharedCreds?: boolean;
                    isFirstInGroup?: boolean;
                    groupSize?: number;
                    isChild?: boolean;
                  }> = [];

                  resources.forEach((res, idx) => {
                    const credKey =
                      (res.username || "") +
                      (res.password || "") +
                      (res.access_url || "");
                    const isMultiModule =
                      credKey !== "" &&
                      resources.filter(
                        (r) =>
                          (r.username || "") +
                            (r.password || "") +
                            (r.access_url || "") ===
                          credKey,
                      ).length > 1;

                    // Hierarchy Detection: Is this item installed on another asset in the same list?
                    const isChild =
                      res.installed_on_asset &&
                      resources.some(
                        (r) => r.related_asset_id === res.installed_on_asset,
                      );

                    if (isMultiModule) {
                      const firstIdx = resources.findIndex(
                        (r) =>
                          (r.username || "") +
                            (r.password || "") +
                            (r.access_url || "") ===
                          credKey,
                      );
                      groupedResources.push({
                        res,
                        idx,
                        sharedCreds: true,
                        isFirstInGroup: firstIdx === idx,
                        isChild: !!isChild,
                        groupSize: resources.filter(
                          (r) =>
                            (r.username || "") +
                              (r.password || "") +
                              (r.access_url || "") ===
                            credKey,
                        ).length,
                      });
                    } else {
                      groupedResources.push({ res, idx, isChild: !!isChild });
                    }
                  });

                  return groupedResources.map(
                    ({
                      res,
                      idx,
                      sharedCreds,
                      isFirstInGroup,
                      groupSize,
                      isChild,
                    }) => (
                      <tr key={idx} style={{ minHeight: "30px" }}>
                        <td
                          style={{
                            border: "1px solid #000",
                            padding: "6px 4px",
                            textAlign: "center",
                            verticalAlign: "top",
                          }}
                        >
                          {idx + 1}
                        </td>
                        <td
                          style={{
                            border: "1px solid #000",
                            padding: "6px 8px",
                            textAlign: "left",
                            verticalAlign: "top",
                          }}
                        >
                          <div
                            style={{
                              fontWeight: "bold",
                              color: isChild ? "#444" : "#000",
                              marginBottom: 2,
                              paddingLeft: isChild ? "20px" : "0",
                              position: "relative",
                            }}
                          >
                            {isChild && (
                              <span
                                style={{
                                  position: "absolute",
                                  left: 4,
                                  top: 0,
                                  color: "#999",
                                }}
                              >
                                └─
                              </span>
                            )}
                            {res.resource_name}
                          </div>
                          <div
                            style={{
                              fontSize: "9pt",
                              color: "#444",
                              paddingLeft: isChild ? "20px" : "0",
                            }}
                          >
                            <DetailLine label="S/N" value={res.device_serial} />
                            <DetailLine label="Key" value={res.license_key} />
                          </div>
                        </td>
                        <td
                          style={{
                            border: "1px solid #000",
                            padding: "6px 4px",
                            textAlign: "center",
                            verticalAlign: "top",
                            fontSize: "10pt",
                          }}
                        >
                          {formatCondition(res.condition)}
                        </td>
                        <td
                          style={{
                            border: "1px solid #000",
                            padding: "6px 4px",
                            textAlign: "center",
                            verticalAlign: "top",
                          }}
                        >
                          {res.quantity
                            ? String(res.quantity).padStart(2, "0")
                            : "01"}
                        </td>
                        <td
                          style={{
                            border: "1px solid #000",
                            padding: "6px 8px",
                            textAlign: "left",
                            verticalAlign: "top",
                            fontSize: "10pt",
                            color: "#555",
                            ...(sharedCreds && !isFirstInGroup
                              ? {
                                  backgroundColor: "#fafafa",
                                  borderTop: "none",
                                }
                              : {}),
                          }}
                        >
                          {/* Account/Login Block */}
                          {(res.username || res.password) && (
                            <div
                              style={{
                                marginBottom: 4,
                                paddingBottom: 4,
                                borderBottom: "1px dashed #eee",
                                ...(sharedCreds && !isFirstInGroup
                                  ? { opacity: 0.4 }
                                  : {}),
                              }}
                            >
                              <div style={{ marginBottom: 2 }}>
                                <strong>Tài khoản:</strong>{" "}
                                {res.username || "---"}
                              </div>
                              {res.password && (
                                <div>
                                  <strong>Mật khẩu:</strong> {res.password}
                                  {sharedCreds && isFirstInGroup && (
                                    <span
                                      style={{
                                        marginLeft: 8,
                                        fontSize: "8pt",
                                        color: "#2563eb",
                                        fontStyle: "italic",
                                      }}
                                    >
                                      (Chung cho nhóm {groupSize})
                                    </span>
                                  )}
                                </div>
                              )}
                              {res.sub_modules && (
                                <div
                                  style={{
                                    fontSize: "10px",
                                    color: "#4b5563",
                                    fontStyle: "italic",
                                  }}
                                >
                                  <strong>Modules:</strong> {res.sub_modules}
                                </div>
                              )}
                              {res.access_url && (
                                <div
                                  style={{
                                    fontSize: "10px",
                                    color: "#4b5563",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  <strong>URL:</strong> {res.access_url}
                                </div>
                              )}
                              {res.accessories && (
                                <div
                                  style={{
                                    fontSize: "10px",
                                    color: "#047857",
                                    marginTop: 2,
                                    fontWeight: "bold",
                                  }}
                                >
                                  + Phụ kiện: {res.accessories}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Version/Email Block */}
                          {(res.version || res.email) && (
                            <div
                              style={{
                                marginBottom: 4,
                                fontSize: "9pt",
                                color: "#666",
                              }}
                            >
                              {res.email && <div>✉ {res.email}</div>}
                              {res.version && <div>📦 Ver: {res.version}</div>}
                            </div>
                          )}

                          {/* Standard Notes */}
                          {res.notes ? (
                            res.notes
                              .split(/\\n|\n/)
                              .map((line: string, i: number, arr: string[]) => (
                                <React.Fragment key={i}>
                                  {line}
                                  {i < arr.length - 1 && <br />}
                                </React.Fragment>
                              ))
                          ) : res.expiry_date &&
                            res.expiry_date !== "Không có" ? (
                            <div style={{ fontSize: "9pt" }}>
                              📅 Hạn: {res.expiry_date}
                            </div>
                          ) : (
                            ""
                          )}
                        </td>
                      </tr>
                    ),
                  );
                })()}
              </tbody>
            </table>

            {/* ═══ TERMS ═══ */}
            <div style={{ margin: "8px 0", fontSize: theme.sizes.body }}>
              {isRecall
                ? "Bên A xác nhận đã nhận lại tài sản với hiện trạng như trên. Mọi trách nhiệm quản lý tài sản của Bên B đối với các mục trên chính thức chấm dứt."
                : "Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."}
            </div>
            <div
              style={{
                fontStyle: "italic",
                fontWeight: "bold",
                fontSize: theme.sizes.body,
                margin: "5px 0 14px",
              }}
            >
              Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách
              công ty.
            </div>

            {/* ═══ SIGNATURES (Audit Clean Style) ═══ */}
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginTop: 10,
                pageBreakInside: "avoid",
                breakInside: "avoid",
              }}
            >
              <tbody>
                <tr>
                  <td
                    style={{
                      border: "1px solid #000",
                      padding: 8,
                      textAlign: "center",
                      fontWeight: "bold",
                      fontSize: theme.sizes.subtitle,
                      width: "50%",
                      background: "#f9f9f9",
                    }}
                  >
                    {isRecall ? "BÊN NHẬN (Bên A)" : "BÊN GIAO (Bên A)"}
                  </td>
                  <td
                    style={{
                      border: "1px solid #000",
                      padding: 8,
                      textAlign: "center",
                      fontWeight: "bold",
                      fontSize: theme.sizes.subtitle,
                      background: "#f9f9f9",
                    }}
                  >
                    {isRecall ? "BÊN TRẢ (Bên B)" : "BÊN NHẬN (Bên B)"}
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      border: "1px solid #000",
                      borderTop: "none",
                      height: 120,
                      padding: 10,
                      verticalAlign: "middle",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        minHeight: 70,
                        display: "block",
                        margin: "0 auto 5px auto",
                        textAlign: "center",
                      }}
                    >
                      {delivererSignatureUrl ? (
                        <img
                          src={delivererSignatureUrl}
                          alt={
                            isRecall
                              ? "Chữ ký người nhận"
                              : "Chữ ký người bàn giao"
                          }
                          height="70"
                          style={{
                            height: "70px",
                            maxWidth: "180px",
                            objectFit: "contain",
                            display: "block",
                            margin: "0 auto",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            fontSize: "9pt",
                            color: "#666",
                            fontStyle: "italic",
                            paddingTop: 20,
                          }}
                        >
                          (Xác nhận bởi hệ thống)
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: theme.sizes.subtitle, fontWeight: "bold" }}>
                      {delivererSigner}
                    </div>
                  </td>
                  <td
                    style={{
                      border: "1px solid #000",
                      borderTop: "none",
                      height: 120,
                      padding: 10,
                      verticalAlign: "middle",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        minHeight: 70,
                        display: "block",
                        margin: "0 auto 5px auto",
                        textAlign: "center",
                      }}
                    >
                      {(() => {
                        const effectiveSig =
                          data.signature_url || receiverSignatureUrl;
                        const isSigned =
                          data.status === "SIGNED" || !!effectiveSig;
                        if (isSigned && effectiveSig) {
                          return (
                            <>
                              <img
                                src={effectiveSig}
                                alt="Signature"
                                height="70"
                                style={{
                                  height: "70px",
                                  maxWidth: "180px",
                                  objectFit: "contain",
                                  display: "block",
                                  margin: "0 auto",
                                }}
                              />
                              <div
                                style={{
                                  fontSize: "8pt",
                                  color: "#16a34a",
                                  fontWeight: "bold",
                                  marginTop: 4,
                                }}
                              >
                                ✓ ĐÃ KÝ DIGITAL {signDateStr}
                              </div>
                            </>
                          );
                        }
                        return (
                          <div
                            style={{ height: 70, color: "#ccc", paddingTop: 30 }}
                          >
                            ................................
                          </div>
                        );
                      })()}
                    </div>
                    <div style={{ fontSize: theme.sizes.subtitle, fontWeight: "bold" }}>
                      {data.employee_name}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
