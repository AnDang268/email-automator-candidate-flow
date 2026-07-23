import React, { useRef, useState, useEffect } from "react";
import { useReactToPrint } from "react-to-print";
import { Button } from "@/components/ui/button";
import { Printer, CheckCircle2, FileText, Download } from "lucide-react";
import { supabase } from "../integrations/supabase/client";
import { toast } from "sonner";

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
  const [selectedTemplate, setSelectedTemplate] = useState<"KTT" | "TFLEX">(
    "KTT",
  );
  const [tflexLogoUrl, setTflexLogoUrl] = useState("");
  const [delivererSignatureUrl, setDelivererSignatureUrl] = useState("");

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

  const senderName = data?.senderName || "Trần Thúy Ngọc";
  const senderDept = data?.senderDept || "Nhân sự";
  const itName = data?.itName || "Đặng Hoàng Ân";
  const itDept = data?.itDept || "IT";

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

  const handleDownloadWord = () => {
    if (!data) return;

    try {
      const formattedLogoUrl = templateConfig.logoSrc.startsWith("http")
        ? templateConfig.logoSrc
        : window.location.origin + templateConfig.logoSrc;

      const delivererSig = delivererSignatureUrl
        ? `<img src="${delivererSignatureUrl}" width="120" height="60" style="width: 90pt; height: 45pt; object-fit: contain;" />`
        : `<div style="font-style: italic; font-size: 9pt; color: #888; text-align: center;">(Xác nhận bởi hệ thống)</div>`;

      const receiverSig =
        data.status === "SIGNED" && data.signature_url
          ? `<img src="${data.signature_url}" width="120" height="60" style="width: 90pt; height: 45pt; object-fit: contain;" />`
          : `<div style="color: #ccc; text-align: center;">................................</div>`;

      const digitalSignInfo =
        data.status === "SIGNED"
          ? `<div style="font-size: 8.5pt; color: #16a34a; font-weight: bold; margin-top: 4px; text-align: center;">✓ ĐÃ KÝ DIGITAL ${dateStr}</div>`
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
            <tr>
                <td style="border: none; width: 25px; font-weight: bold; vertical-align: top;">1/</td>
                <td style="border: none; vertical-align: top;"><span style="text-decoration: underline; font-weight: bold;">Bên A</span> - Người ${isRecall ? "nhận" : "bàn giao"}: <b>${senderName}</b></td>
                <td style="border: none; width: 250px; vertical-align: top;">Bộ phận: ${senderDept}</td>
            </tr>
            <tr>
                <td style="border: none; vertical-align: top;"></td>
                <td style="border: none; vertical-align: top;">- Người ${isRecall ? "nhận" : "bàn giao"}: <b>${itName}</b></td>
                <td style="border: none; vertical-align: top;">Bộ phận: ${itDept}</td>
            </tr>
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
                <div style="font-weight: bold; font-size: 11pt; margin-top: 10px; text-align: center;">${itName}</div>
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
              fontFamily: '"Times New Roman", Times, serif',
              fontSize: "12pt",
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
                <span style={{ fontSize: "10pt", fontWeight: "bold" }}>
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
                        if (
                          selectedTemplate === "TFLEX" &&
                          !target.src.startsWith("data:")
                        ) {
                          // Fallback to base64 if normal path fails
                          target.src =
                            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABACAYAAAB0vO3vAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAyJpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDUuMy1jMDExIDY2LjE0NTY2MSwgMjAxMi8wMi8wNi0xNDo1NjoyNyAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXBNTS8xLjAvIiB4bWxuczpzdFJlZj0iaHR0cDovL25zLmFkb2JlLmNvbS94YXBNTS8xLjAvc1R5cGUvUmVzb3VyY2VSZWYjIiB4bXA6Q3JlYXRvclRvb2w9IkFkb2JlIFBob3Rvc2hvcCBDUzYgKFdpbmRvd3MpIiB4bXBNTTpJbnN0YW5jZUlEPSJ4bXAuaWlkOkVCMTVERTIzRDQ5RjExRTRCQzlBODdBQjg2QzYzOTYyIiB4bXBNTTpEb2N1bWVudElEPSJ4bXAuZGlkOkVCMTVERTI0RDQ5RjExRTRCQzlBODdBQjg2QzYzOTYyIj4gPHhtcE1NOkRlcml2ZWRGcm9tIHN0UmVmOmluc3RhbmNlSUQ9InhtcC5paWQ6RUIxNURFMjFENDlGMTFFNEJDOUE4N0FCODZDNjM5NjIiIHN0UmVmOmRvY3VtZW50SUQ9InhtcC5kaWQ6RUIxNURFMjJENDlGMTFFNEJDOUE4N0FCODZDNjM5NjIiLz4gPC9yZGY6RGVzY3JpcHRpb24+IDwvcmRmOlJERj4gPC94OnhtcG1ldGE+IDw/eHBhY2tldCBlbmQ9InciPz50S77oAAALPUlEQVR42u2caWxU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";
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
                      fontSize: "12pt",
                    })}
                  >
                    {templateConfig.companyName}
                  </td>
                  <td
                    style={cell({
                      width: "19.76%",
                      fontSize: "9pt",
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
                      fontSize: "9pt",
                      padding: "2px 4px",
                    })}
                  >
                    {templateConfig.docCode}
                  </td>
                </tr>
                <tr style={{ height: "35px" }}>
                  <td
                    style={cell({
                      fontSize: "9pt",
                      color: "#1a1a1a",
                      padding: "2px 4px",
                    })}
                  >
                    Phiên bản:
                  </td>
                  <td
                    style={cell({
                      fontWeight: "bold",
                      fontSize: "9pt",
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
                      fontSize: "13pt",
                    })}
                  >
                    {isRecall
                      ? "BIÊN BẢN THU HỒI TÀI SẢN"
                      : "BIÊN BẢN BÀN GIAO TÀI SẢN"}
                  </td>
                  <td
                    style={cell({
                      fontSize: "9pt",
                      color: "#1a1a1a",
                      padding: "2px 4px",
                    })}
                  >
                    Ngày hiệu lực:
                  </td>
                  <td
                    style={cell({
                      fontWeight: "bold",
                      fontSize: "9pt",
                      padding: "2px 4px",
                    })}
                  >
                    {dateStr}
                  </td>
                </tr>
                <tr style={{ height: "35px" }}>
                  <td
                    style={cell({
                      fontSize: "9pt",
                      color: "#1a1a1a",
                      padding: "2px 4px",
                    })}
                  >
                    Số trang:
                  </td>
                  <td
                    style={cell({
                      fontWeight: "bold",
                      fontSize: "9pt",
                      padding: "2px 4px",
                    })}
                  >
                    01/01
                  </td>
                </tr>
              </tbody>
            </table>

            {/* ═══ SECTION I: THÀNH PHẦN THAM DỰ ═══ */}
            <div
              style={{
                fontWeight: "bold",
                margin: "12px 0 6px",
                fontSize: "12pt",
                borderBottom: "1px solid #eee",
                paddingBottom: 2,
              }}
            >
              I/ THÀNH PHẦN THAM DỰ:
            </div>
            <div style={{ marginLeft: 15, lineHeight: 1.8, fontSize: "12pt" }}>
              {/* Bên A - Grouped */}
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
                fontSize: "12pt",
              }}
            >
              II/ NỘI DUNG {isRecall ? "THU HỒI" : "BÀN GIAO"}:
            </div>
            <div style={{ marginBottom: 8, fontSize: "12pt" }}>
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
                fontSize: "11pt",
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
            <div style={{ margin: "8px 0", fontSize: "12pt" }}>
              {isRecall
                ? "Bên A xác nhận đã nhận lại tài sản với hiện trạng như trên. Mọi trách nhiệm quản lý tài sản của Bên B đối với các mục trên chính thức chấm dứt."
                : "Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."}
            </div>
            <div
              style={{
                fontStyle: "italic",
                fontWeight: "bold",
                fontSize: "12pt",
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
                      fontSize: "12pt",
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
                      fontSize: "12pt",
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
                    <div style={{ fontSize: "11pt", fontWeight: "bold" }}>
                      {itName}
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
                      {data.status === "SIGNED" && data.signature_url ? (
                        <>
                          <img
                            src={data.signature_url}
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
                            ✓ ĐÃ KÝ DIGITAL {dateStr}
                          </div>
                        </>
                      ) : (
                        <div
                          style={{ height: 70, color: "#ccc", paddingTop: 30 }}
                        >
                          ................................
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: "11pt", fontWeight: "bold" }}>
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
