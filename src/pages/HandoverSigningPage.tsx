import React, { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

import SignatureCanvas from "react-signature-canvas";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { CheckCircle2 } from "lucide-react";
import { getPrintTheme } from "@/utils/printTheme";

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

export default function HandoverSigningPage() {
  const { token } = useParams<{ token: string }>();
  const [handoverData, setHandoverData] = useState<any>(null);
  const [receiverName, setReceiverName] = useState("");
  const [department, setDepartment] = useState("");
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [driveUrl, setDriveUrl] = useState("");
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const sigCanvas = useRef<SignatureCanvas>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const printTheme = getPrintTheme();

  useEffect(() => {
    fetchSystemSettings();
    if (token) {
      fetchHandoverData();
      captureClientMetadata();
    }
  }, [token]);

  const captureClientMetadata = async () => {
    try {
      const deviceInfo = {
        userAgent: navigator.userAgent,
        deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent)
          ? "Mobile"
          : "Desktop",
        platform: navigator.platform,
        language: navigator.language,
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        timestamp: new Date().toISOString(),
      };

      // Attempt to get IP
      try {
        const response = await fetch("https://api.ipify.org?format=json");
        const data = await response.json();
        setMetadata({ ...deviceInfo, ip: data.ip });
      } catch (ipError) {
        console.warn("Could not fetch IP address:", ipError);
        setMetadata(deviceInfo);
      }
    } catch (err) {
      console.error("Error capturing metadata:", err);
    }
  };

  // Function to fetch system settings (e.g., drive URL)
  const fetchSystemSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("system_settings")
        .select("value")
        .eq("key", "handover_drive_url")
        .maybeSingle();

      if (data) {
        setDriveUrl(data.value);
      } else if (error) {
        console.error("Error fetching system settings:", error);
      }
    } catch (error) {
      console.error("Critical error in fetchSystemSettings:", error);
    }
  };

  // Function to fetch handover data
  const fetchHandoverData = async () => {
    setLoading(true);
    try {
      // Fetch the main handover record
      // We fetch without join first to avoid 406 errors if relationship is restricted
      const { data: handover, error: hError } = await supabase
        .from("asset_handovers")
        .select("*")
        .eq("token", token)
        .maybeSingle();

      if (hError) {
        console.error("Error fetching handover:", hError);
        toast.error("Lỗi khi tải dữ liệu bàn giao: " + hError.message);
        setLoading(false);
        return;
      }

      console.log("Handover fetch result:", handover);

      if (!handover) {
        console.warn("No handover record found for token:", token);
        setLoading(false);
        return;
      }

      let compDataObj: any = null;
      // Fetch Branding Info based on template_type
      if (handover.template_type) {
        const templateCode = String(handover.template_type).trim();
        const isTflexTemplate =
          templateCode.toUpperCase() === "TFLEX" ||
          templateCode.toUpperCase() === "TFL";

        const { data: compData } = await supabase
          .from("company_info")
          .select("*")
          .or(
            isTflexTemplate
              ? `code.eq.TFL,code.eq.TFLEX,id.eq.${templateCode},company_name.ilike.%FLEX%`
              : `code.eq.${templateCode},id.eq.${templateCode}`,
          )
          .limit(1)
          .maybeSingle();

        if (compData) {
          compDataObj = compData;
          setCompanyInfo(compData);
        } else {
          console.warn(
            `Branding for ${handover.template_type} not found, using default fallback.`,
          );
        }
      } else {
        // Fallback to default company
        const { data: defaultComp } = await supabase
          .from("company_info")
          .select("*")
          .eq("is_default", true)
          .maybeSingle();
        if (defaultComp) {
          compDataObj = defaultComp;
          setCompanyInfo(defaultComp);
        }
      }

      // Fetch employee details separately to be robust
      if (handover.employee_id) {
        const { data: emp, error: eError } = await supabase
          .from("employees")
          .select("full_name, department, employee_code")
          .eq("id", handover.employee_id)
          .maybeSingle();

        if (eError) {
          console.warn("Could not fetch employee details", eError);
        } else if (emp) {
          setReceiverName(emp.full_name);
          setDepartment(emp.department);
          // Add to handover object for consistent usage
          handover.employees = emp;
        }
      }

      // Override static Handover details with live dynamic values from db if available
      try {
        let filterId = handover.batch_id;
        let queryCol = "batch_id";
        if (!filterId) {
          if (handover.resources?.resources?.length > 0) {
            filterId = handover.resources.resources[0].id;
            queryCol = "id";
          } else if (handover.resources?.id) {
            filterId = handover.resources.id;
            queryCol = "id";
          }
        }

        if (filterId) {
          const { data: ud } = await supabase
            .from("user_resources")
            .select("sender_name, sender_dept, it_name, it_dept, handover_date")
            .eq(queryCol, filterId)
            .limit(1)
            .maybeSingle();

          if (ud) {
            if (ud.sender_name) handover.resources.senderName = ud.sender_name;
            if (ud.sender_dept) handover.resources.senderDept = ud.sender_dept;
            if (ud.it_name) handover.resources.itName = ud.it_name;
            if (ud.it_dept) handover.resources.itDept = ud.it_dept;
            if (ud.handover_date)
              handover.resources.created_at = ud.handover_date;
          }
        }
      } catch (err) {
        console.warn("Could not fetch dynamic sender details", err);
      }

      if (!handover.resources) handover.resources = {};
      if (!handover.resources.itName) handover.resources.itName = "Đặng Hoàng Ân";
      if (!handover.resources.itDept) handover.resources.itDept = "IT Department";

      // Fetch the deliverer's sample signature from employees table
      const delivererSigner =
        handover.deliverer_name ||
        handover.resources?.deliverer_name ||
        handover.resources?.itName ||
        "Đặng Hoàng Ân";

      try {
        if (handover.resources?.deliverer_signature_url) {
          handover.deliverer_signature_url = handover.resources.deliverer_signature_url;
        } else {
          const { data: delivererEmp } = await supabase
            .from("employees")
            .select("signature_url")
            .ilike("full_name", `%${delivererSigner}%`)
            .not("signature_url", "is", null)
            .limit(1)
            .maybeSingle();

          if (delivererEmp?.signature_url) {
            handover.deliverer_signature_url = delivererEmp.signature_url;
          } else {
            // Fallback to Dang Hoang An's signature
            const { data: defaultDeliverer } = await supabase
              .from("employees")
              .select("signature_url")
              .ilike("full_name", "%Đặng Hoàng Ân%")
              .not("signature_url", "is", null)
              .limit(1)
              .maybeSingle();

            if (defaultDeliverer?.signature_url) {
              handover.deliverer_signature_url = defaultDeliverer.signature_url;
            }
          }
        }
      } catch (err) {
        console.warn("Could not fetch deliverer signature", err);
      }

      setHandoverData(handover);
    } catch (err) {
      console.error("Critical error fetching handover data:", err);
      toast.error("Đã có lỗi xảy ra khi tải dữ liệu.");
    } finally {
      setLoading(false);
    }
  };

  const clearSignature = () => {
    if (sigCanvas.current) {
      sigCanvas.current.clear();
    }
  };

  const handleConfirmSignature = () => {
    if (sigCanvas.current?.isEmpty()) {
      toast.error("Vui lòng ký tên trước khi tiếp tục.");
      return;
    }
    setIsConfirming(true);
  };

  const handleCancelConfirmation = () => {
    setIsConfirming(false);
    if (sigCanvas.current) {
      sigCanvas.current.clear();
    }
  };

  const saveSignature = async () => {
    setSigning(true);
    try {
      const canvas = sigCanvas.current?.getTrimmedCanvas();
      if (!canvas) {
        toast.error("Không thể chuẩn bị chữ ký.");
        return;
      }

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) {
        toast.error("Không thể xử lý chữ ký.");
        return;
      }

      const fileName = `${token}_${Date.now()}.png`;
      const { error: uploadError } = await supabase.storage
        .from("handovers")
        .upload(fileName, blob);

      let publicUrl = "";
      if (!uploadError) {
        const { data: publicData } = supabase.storage
          .from("handovers")
          .getPublicUrl(fileName);
        publicUrl = publicData.publicUrl;
      } else {
        console.error("Upload failed", uploadError);
        toast.error("Không thể lưu ảnh chữ ký, vui lòng thử lại.");
        return;
      }

      const { error } = await supabase
        .from("asset_handovers")
        .update({
          status: "SIGNED",
          signed_at: new Date().toISOString(),
          signature_url: publicUrl,
          metadata: metadata,
        })
        .eq("id", handoverData.id);

      if (error) throw error;

      toast.success("Đã ký nhận thành công!");
      const now = new Date().toISOString();
      setHandoverData({
        ...handoverData,
        status: "SIGNED",
        signed_at: now,
        signature_url: publicUrl,
      });
      setIsConfirming(false);

      // Force reload or redirect after success to ensure state is completely clean
      // but keeping it simple for now as we updated local state.
    } catch (error) {
      console.error("Error saving signature:", error);
      toast.error("Có lỗi khi lưu chữ ký.");
    } finally {
      setSigning(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!printRef.current || !handoverData) return;

    try {
      const toastId = toast.loading("Đang chuẩn bị bản PDF...");
      const element = printRef.current;

      // Temporary styles to ensure clean capture
      const originalStyle = element.style.cssText;
      element.style.width = "800px"; // Fixed width for consistent aspect ratio
      element.style.padding = "20px"; // Internal margin for the capture

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 800,
      });

      // Restore original styles
      element.style.cssText = originalStyle;

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();

      // Standard A4 margin (mm)
      const margin = 10;
      const contentWidth = pdfWidth - 2 * margin;
      const contentHeight = (canvas.height * contentWidth) / canvas.width;

      // Add the image with margins
      pdf.addImage(imgData, "PNG", margin, margin, contentWidth, contentHeight);

      const snapshot = handoverData.resources || {};
      const rName = snapshot.employee_name || receiverName || "Nguoi Nhan";
      const rDate = snapshot.created_at || handoverData.created_at;
      const dateObj = new Date(rDate);
      const dateStr = `${String(dateObj.getDate()).padStart(2, "0")}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${dateObj.getFullYear()}`;
      const prefix = handoverData.is_recall ? "BBTH" : "BBBG";
      const fileName = `${prefix} ${rName}, ${dateStr}.pdf`;

      pdf.save(fileName);
      toast.dismiss(toastId);
      toast.success("Đã tải xuống PDF!");
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Lỗi khi tạo PDF.");
    }
  };

  if (loading) return <div className="p-8 text-center">Đang tải...</div>;
  if (!handoverData)
    return (
      <div className="p-8 text-center text-red-500">
        Yêu cầu không hợp lệ hoặc đã hết hạn.
      </div>
    );

  const resourcesSnapshot =
    handoverData.resources?.resources || handoverData.resources || [];
  const resources = Array.isArray(resourcesSnapshot) ? resourcesSnapshot : [];

  // Use snapshot info if available, fallback to joined data or state
  const displayReceiverName =
    handoverData.resources?.employee_name ||
    receiverName ||
    "....................";
  const displayEmployeeCode =
    handoverData.resources?.employee_code ||
    handoverData.employees?.employee_code ||
    "";
  const displayDepartment =
    handoverData.resources?.department || department || "....................";
  const displayDate =
    handoverData.resources?.created_at || handoverData.created_at;

  return (
    <div className="min-h-screen bg-gray-200 p-4 md:p-12 flex flex-col items-center overflow-auto">
      {/* Status Banner */}
      {handoverData.status === "SIGNED" && (
        <div className="w-full md:w-[210mm] mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-4 animate-in fade-in slide-in-from-top-4 duration-500 shadow-sm print:hidden">
          <div className="bg-green-100 p-2 rounded-full">
            <CheckCircle2 className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <h4 className="font-bold text-green-900">
              Biên bản đã được ký {handoverData.is_recall ? "trả" : "nhận"}{" "}
              thành công
            </h4>
            <p className="text-sm text-green-700">
              Xác nhận hoàn tất vào lúc:{" "}
              {new Date(handoverData.signed_at).toLocaleString("vi-VN")}
            </p>
          </div>
        </div>
      )}

      {/* Simulation of A4 Portrait Paper */}
      <Card className="shadow-2xl print:shadow-none w-full md:w-[210mm] min-h-[297mm] bg-white mx-auto overflow-hidden">
        <div ref={printRef}>
          <CardContent
            className="p-6 md:p-10 bg-white relative"
            style={{ fontFamily: printTheme.fontFamily, fontSize: printTheme.sizes.body }}
          >
            {/* ═══ HEADER TABLE (Matching Print Template) ═══ */}
            {(() => {
              const dateObj = new Date(displayDate);
              const dateStr = `${String(dateObj.getDate()).padStart(2, "0")}/${String(dateObj.getMonth() + 1).padStart(2, "0")}/${dateObj.getFullYear()}`;
              const isTFlex = Boolean(
                displayEmployeeCode?.toLowerCase().includes("tflex") ||
                  department?.toLowerCase().includes("tflex") ||
                  displayDepartment?.toLowerCase().includes("tflex") ||
                  handoverData?.template_type === "TFLEX" ||
                  handoverData?.template_type === "TFL" ||
                  companyInfo?.code === "TFLEX" ||
                  companyInfo?.code === "TFL" ||
                  companyInfo?.doc_prefix?.toUpperCase().includes("TFL") ||
                  companyInfo?.doc_prefix?.toUpperCase().includes("TFX") ||
                  companyInfo?.company_full_name?.toUpperCase().includes("FLEX") ||
                  (handoverData?.employees?.employee_code &&
                    handoverData.employees.employee_code.toLowerCase().includes("tflex")) ||
                  (handoverData?.resources?.employee_code &&
                    handoverData.resources.employee_code.toLowerCase().includes("tflex")),
              );
              const cell = (
                extra: React.CSSProperties = {},
              ): React.CSSProperties => ({
                border: "1px solid #000",
                padding: "3px 7px",
                verticalAlign: "middle",
                ...extra,
              });

              return (
                <>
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
                            width: "22%",
                            textAlign: "center",
                            padding: "5px",
                          })}
                        >
                          <img
                            src={
                              companyInfo?.company_logo_url ||
                              (handoverData.template_type === "TFLEX" ||
                              handoverData.template_type === "TFL"
                                ? "/logo-tflex.png"
                                : "/logo-ktt-do.png")
                            }
                            alt="Logo"
                            style={{
                              maxWidth: "90%",
                              height: "auto",
                              display: "block",
                              margin: "0 auto",
                            }}
                            onError={(e) => {
                              const img = e.target as HTMLImageElement;
                              img.style.display = "none";
                            }}
                          />
                        </td>
                        <td
                          rowSpan={2}
                          style={cell({
                            width: "40%",
                            textAlign: "center",
                            fontWeight: "bold",
                            fontSize: printTheme.sizes.subtitle,
                            verticalAlign: "middle",
                            color: companyInfo?.color_theme || "inherit",
                          })}
                        >
                          {companyInfo?.company_full_name ||
                            (handoverData.template_type === "TFLEX" ||
                            handoverData.template_type === "TFL"
                              ? "T-FLEX ENGINEERING CO. LTD"
                              : "CTY TNHH KIÊN THÀNH TÍN")}
                        </td>
                        <td
                          style={cell({
                            width: "19.76%",
                            fontSize: printTheme.sizes.small,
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
                            fontSize: printTheme.sizes.small,
                            padding: "2px 4px",
                          })}
                        >
                          {companyInfo?.doc_prefix ||
                            (handoverData.template_type === "TFLEX" ||
                            handoverData.template_type === "TFL"
                              ? "TFX-P.NSHC-QT01-F06"
                              : "KTT-P.NSHC-QT01-F06")}
                        </td>
                      </tr>
                      <tr style={{ height: "35px" }}>
                        <td
                          style={cell({
                            fontSize: printTheme.sizes.small,
                            color: "#1a1a1a",
                            padding: "2px 4px",
                          })}
                        >
                          Phiên bản:
                        </td>
                        <td
                          style={cell({
                            fontWeight: "bold",
                            fontSize: printTheme.sizes.small,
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
                            fontSize: printTheme.sizes.title,
                            verticalAlign: "middle",
                          })}
                        >
                          {handoverData.is_recall
                            ? "BIÊN BẢN THU HỒI TÀI SẢN"
                            : "BIÊN BẢN BÀN GIAO TÀI SẢN"}
                        </td>
                        <td
                          style={cell({
                            fontSize: printTheme.sizes.small,
                            color: "#1a1a1a",
                            padding: "2px 4px",
                          })}
                        >
                          Ngày hiệu lực:
                        </td>
                        <td
                          style={cell({
                            fontWeight: "bold",
                            fontSize: printTheme.sizes.small,
                            padding: "2px 4px",
                          })}
                        >
                          {dateStr}
                        </td>
                      </tr>
                      <tr style={{ height: "35px" }}>
                        <td
                          style={cell({
                            fontSize: printTheme.sizes.small,
                            color: "#1a1a1a",
                            padding: "2px 4px",
                          })}
                        >
                          Số trang:
                        </td>
                        <td
                          style={cell({
                            fontWeight: "bold",
                            fontSize: printTheme.sizes.small,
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
                      fontSize: printTheme.sizes.subtitle,
                      borderBottom: "1px solid #eee",
                      paddingBottom: 2,
                    }}
                  >
                    I/ THÀNH PHẦN THAM DỰ:
                  </div>
                  <div
                    style={{
                      marginLeft: 15,
                      lineHeight: 1.8,
                      fontSize: printTheme.sizes.body,
                    }}
                  >
                    {/* Bên A - Dynamically show HR and IT if both exist */}
                    {(() => {
                      const hrName = (handoverData.resources?.senderName || "").trim();
                      const hrDept = (handoverData.resources?.senderDept || "").trim();
                      const itName = (handoverData.resources?.itName || "").trim();
                      const itDept = (handoverData.resources?.itDept || "").trim();

                      const hasHr = Boolean(hrName);
                      const hasIt = Boolean(itName);
                      const hasBoth =
                        hasHr &&
                        hasIt &&
                        hrName.toLowerCase() !== itName.toLowerCase();

                      if (hasBoth) {
                        return (
                          <>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 280px",
                                marginBottom: 4,
                              }}
                            >
                              <div>
                                1/ Bên A - Người{" "}
                                {handoverData.is_recall ? "nhận" : "bàn giao"}:{" "}
                                <strong>{hrName}</strong>
                              </div>
                              <div style={{ paddingLeft: 10 }}>
                                Bộ phận: {hrDept || "HR Department"}
                              </div>
                            </div>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 280px",
                                marginBottom: 8,
                              }}
                            >
                              <div style={{ paddingLeft: 18 }}>
                                - Người{" "}
                                {handoverData.is_recall ? "nhận" : "bàn giao"}:{" "}
                                <strong>{itName}</strong>
                              </div>
                              <div style={{ paddingLeft: 10 }}>
                                Bộ phận: {itDept || "IT Department"}
                              </div>
                            </div>
                          </>
                        );
                      }

                      // Only 1 person
                      const singleName =
                        itName ||
                        hrName ||
                        handoverData.deliverer_name ||
                        "Đặng Hoàng Ân";
                      const singleDept =
                        (itName ? itDept : hrDept) || "IT Department";

                      return (
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 280px",
                            marginBottom: 8,
                          }}
                        >
                          <div>
                            1/ Bên A - Người{" "}
                            {handoverData.is_recall ? "nhận" : "bàn giao"}:{" "}
                            <strong>{singleName}</strong>
                          </div>
                          <div style={{ paddingLeft: 10 }}>
                            Bộ phận: {singleDept}
                          </div>
                        </div>
                      );
                    })()}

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
                        2/ Bên B - Người{" "}
                        {handoverData.is_recall ? "trả" : "nhận"}:{" "}
                        <strong>
                          {displayReceiverName}
                          {displayEmployeeCode
                            ? ` (${displayEmployeeCode})`
                            : ""}
                        </strong>
                      </div>
                      <div style={{ paddingLeft: 10 }}>
                        Bộ phận: {displayDepartment}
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
                        3/ Ngày{" "}
                        {handoverData.is_recall ? "thu hồi" : "bàn giao"}:{" "}
                        <strong>{dateStr}</strong>
                      </div>
                      {handoverData.is_recall && handoverData.recall_reason ? (
                        <div style={{ paddingLeft: 10 }}>
                          Lý do: <strong>{handoverData.recall_reason}</strong>
                        </div>
                      ) : (
                        (companyInfo?.doc_prefix ||
                          handoverData.batch_id ||
                          handoverData.id) && (
                          <div style={{ paddingLeft: 10 }}>
                            Mã BB:{" "}
                            <strong>
                              {handoverData.batch_id || handoverData.id}
                            </strong>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  {/* ═══ SECTION II: NỘI DUNG BÀN GIAO ═══ */}
                  <div
                    style={{
                      fontWeight: "bold",
                      margin: "16px 0 8px",
                      fontSize: printTheme.sizes.subtitle,
                    }}
                  >
                    II/ NỘI DUNG{" "}
                    {handoverData.is_recall ? "THU HỒI" : "BÀN GIAO"}:
                  </div>
                  <div style={{ marginBottom: 10, fontSize: printTheme.sizes.body }}>
                    Bên A tiến hành{" "}
                    {handoverData.is_recall ? "thu hồi" : "bàn giao"} tài sản{" "}
                    {handoverData.is_recall ? "từ" : "cho"} Bên B như sau:
                  </div>

                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: printTheme.sizes.tableHeader,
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
                        const items = resources || [];
                        const groupedResources: Array<{
                          res: any;
                          idx: number;
                          sharedCreds?: boolean;
                          isFirstInGroup?: boolean;
                          groupSize?: number;
                        }> = [];

                        items.forEach((res, idx) => {
                          const credKey =
                            (res.username || "") +
                            (res.password || "") +
                            (res.access_url || "");
                          const isMultiModule =
                            credKey !== "" &&
                            items.filter(
                              (r) =>
                                (r.username || "") +
                                  (r.password || "") +
                                  (r.access_url || "") ===
                                credKey,
                            ).length > 1;

                          if (isMultiModule) {
                            const firstIdx = items.findIndex(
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
                              groupSize: items.filter(
                                (r) =>
                                  (r.username || "") +
                                    (r.password || "") +
                                    (r.access_url || "") ===
                                  credKey,
                              ).length,
                            });
                          } else {
                            groupedResources.push({ res, idx });
                          }
                        });

                        if (groupedResources.length === 0) {
                          return (
                            <tr>
                              <td
                                colSpan={5}
                                style={{
                                  border: "1px solid #000",
                                  padding: 20,
                                  textAlign: "center",
                                  fontStyle: "italic",
                                }}
                              >
                                Không có dữ liệu tài sản
                              </td>
                            </tr>
                          );
                        }

                        return groupedResources.map(
                          ({
                            res,
                            idx,
                            sharedCreds,
                            isFirstInGroup,
                            groupSize,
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
                                    color: "#000",
                                    marginBottom: 2,
                                  }}
                                >
                                  {res.resource_name}
                                </div>
                                <div style={{ fontSize: "9pt", color: "#444" }}>
                                  {res.device_serial && (
                                    <div>• S/N: {res.device_serial}</div>
                                  )}
                                  {res.license_key && (
                                    <div>• Key: {res.license_key}</div>
                                  )}
                                  {res.version && (
                                    <div>• Phiên bản: {res.version}</div>
                                  )}
                                  {res.access_url && (
                                    <div
                                      className="text-blue-600"
                                      style={{
                                        wordBreak: "break-all",
                                        whiteSpace: "pre-wrap",
                                        lineHeight: "1.3",
                                      }}
                                    >
                                      • URL: {res.access_url}
                                    </div>
                                  )}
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
                                {(res.username ||
                                  res.password ||
                                  res.email) && (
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
                                      {res.username || res.email || "---"}
                                    </div>
                                    {res.password && (
                                      <div>
                                        <strong>Mật khẩu:</strong>{" "}
                                        {res.password}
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
                                {res.notes
                                  ? res.notes
                                      .split(/\\n|\n/)
                                      .map((line: string, i: number) => (
                                        <React.Fragment key={i}>
                                          {line}
                                          {i <
                                            res.notes.split(/\\n|\n/).length -
                                              1 && <br />}
                                        </React.Fragment>
                                      ))
                                  : ""}
                              </td>
                            </tr>
                          ),
                        );
                      })()}
                    </tbody>
                  </table>

                  {/* Terms & Footer */}
                  <div style={{ margin: "14px 0", fontSize: printTheme.sizes.body }}>
                    {handoverData.is_recall
                      ? "Bên A đã nhận lại đầy đủ tài sản từ Bên B. Bên B cam kết đã hoàn tất việc bàn giao lại tài sản cho công ty."
                      : "Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."}
                  </div>
                  <div
                    style={{
                      fontStyle: "italic",
                      fontWeight: "bold",
                      fontSize: printTheme.sizes.body,
                      margin: "8px 0 20px",
                    }}
                  >
                    {handoverData.is_recall
                      ? "Biên bản thu hồi có hiệu lực ngay sau khi hai bên ký xác nhận."
                      : "Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty."}
                  </div>

                  {/* ═══ SIGNATURES ═══ */}
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      marginTop: 10,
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
                            fontSize: printTheme.sizes.subtitle,
                            width: "50%",
                            background: "#f9f9f9",
                          }}
                        >
                          {handoverData.is_recall
                            ? "BÊN NHẬN (Bên A)"
                            : "BÊN GIAO (Bên A)"}
                        </td>
                        <td
                          style={{
                            border: "1px solid #000",
                            padding: 8,
                            textAlign: "center",
                            fontWeight: "bold",
                            fontSize: printTheme.sizes.subtitle,
                            background: "#f9f9f9",
                          }}
                        >
                          {handoverData.is_recall
                            ? "BÊN TRẢ (Bên B)"
                            : "BÊN NHẬN (Bên B)"}
                        </td>
                      </tr>
                      <tr>
                        <td
                          style={{
                            border: "1px solid #000",
                            borderTop: "none",
                            height: 140,
                            padding: 10,
                            verticalAlign: "bottom",
                            textAlign: "center",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              height: "100%",
                            }}
                          >
                            {handoverData.deliverer_signature_url ? (
                              <img
                                src={handoverData.deliverer_signature_url}
                                alt="Deliverer Signature"
                                style={{
                                  height: 80,
                                  maxWidth: "90%",
                                  objectFit: "contain",
                                  marginBottom: 5,
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  fontSize: printTheme.sizes.small,
                                  color: "#666",
                                  fontStyle: "italic",
                                  marginBottom: "auto",
                                  paddingTop: 10,
                                }}
                              >
                                (Xác nhận bởi hệ thống)
                              </div>
                            )}
                            <div
                              style={{
                                fontSize: printTheme.sizes.subtitle,
                                fontWeight: "bold",
                                marginTop: 10,
                              }}
                            >
                              {handoverData.resources?.itName ||
                                handoverData.deliverer_name ||
                                "Đặng Hoàng Ân"}
                            </div>
                          </div>
                        </td>
                        <td
                          style={{
                            border: "1px solid #000",
                            borderTop: "none",
                            height: 140,
                            padding: 10,
                            verticalAlign: "bottom",
                            textAlign: "center",
                          }}
                        >
                          {handoverData.status === "SIGNED" ? (
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                height: "100%",
                              }}
                            >
                              {handoverData.signature_url ? (
                                <>
                                  <img
                                    src={handoverData.signature_url}
                                    alt="Signature"
                                    style={{
                                      height: 80,
                                      maxWidth: "90%",
                                      objectFit: "contain",
                                      marginBottom: 5,
                                    }}
                                  />
                                  <div
                                    style={{
                                      fontSize: "8pt",
                                      color: "#16a34a",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    ✓ ĐÃ KÝ DIGITAL{" "}
                                    {handoverData.signed_at
                                      ? new Date(
                                          handoverData.signed_at,
                                        ).toLocaleDateString("vi-VN")
                                      : ""}
                                  </div>
                                  <div className="text-[10px] text-emerald-600/70 mt-1 font-medium">
                                    {handoverData.metadata?.ip &&
                                      `IP: ${handoverData.metadata.ip}`}
                                    {handoverData.metadata?.deviceType &&
                                      ` | ${handoverData.metadata.deviceType}`}
                                    {handoverData.metadata?.platform &&
                                      ` | ${handoverData.metadata.platform}`}
                                  </div>
                                </>
                              ) : (
                                <div
                                  style={{ height: 80 }}
                                  className="flex items-center justify-center text-gray-400 italic text-xs"
                                >
                                  Không tìm thấy chữ ký
                                </div>
                              )}
                              <div
                                style={{
                                  fontSize: printTheme.sizes.subtitle,
                                  fontWeight: "bold",
                                  marginTop: "auto",
                                }}
                              >
                                {displayReceiverName}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center">
                              <div className="print:hidden w-full">
                                <div className="border border-dashed border-gray-300 rounded mb-2 bg-gray-50 flex flex-col items-center p-2">
                                  <div
                                    className={
                                      isConfirming ? "hidden" : "block"
                                    }
                                  >
                                    <SignatureCanvas
                                      ref={sigCanvas}
                                      penColor="blue"
                                      velocityFilterWeight={0.7}
                                      minWidth={0.5}
                                      maxWidth={1.4}
                                      canvasProps={{
                                        width: 320,
                                        height: 140,
                                        className:
                                          "sigCanvas border bg-white rounded",
                                      }}
                                    />
                                  </div>

                                  {isConfirming && (
                                    <div className="flex flex-col items-center justify-center h-[140px] bg-blue-50 w-full rounded border border-blue-200 px-4 text-center">
                                      <p className="text-blue-800 font-bold text-sm mb-2">
                                        Xác nhận gửi biên bản này?
                                      </p>
                                      <p className="text-[10px] text-blue-600 mb-3">
                                        Sau khi xác nhận bạn sẽ không thể chỉnh
                                        sửa.
                                      </p>
                                      <div className="flex gap-2">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={handleCancelConfirmation}
                                          className="h-7 text-xs border-blue-300 text-blue-700 bg-white"
                                        >
                                          Xóa ký lại
                                        </Button>
                                        <Button
                                          size="sm"
                                          onClick={saveSignature}
                                          disabled={signing}
                                          className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                                        >
                                          {signing
                                            ? "Đang lưu..."
                                            : "Xác nhận gửi"}
                                        </Button>
                                      </div>
                                    </div>
                                  )}

                                  {!isConfirming && (
                                    <div className="flex gap-2 mt-2">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={clearSignature}
                                        className="h-7 text-xs"
                                      >
                                        Ký lại
                                      </Button>
                                      <Button
                                        size="sm"
                                        onClick={handleConfirmSignature}
                                        className="h-7 text-xs bg-blue-600 hover:bg-blue-700"
                                      >
                                        Ký xong
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div
                                style={{
                                  fontSize: printTheme.sizes.subtitle,
                                  fontWeight: "bold",
                                  marginTop: "auto",
                                }}
                              >
                                {displayReceiverName}
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </>
              );
            })()}
          </CardContent>
        </div>
      </Card>

      {/* Action Bar (Hidden in Print) */}
      {handoverData.status === "SIGNED" && (
        <div className="mt-8 print:hidden flex flex-col items-center gap-4 bg-white p-6 rounded-lg shadow w-full max-w-4xl border border-blue-200">
          <h3 className="font-bold text-lg text-blue-800">
            📁 Các bước tiếp theo
          </h3>
          <div className="text-center space-y-2">
            <p className="text-gray-700">1. Tải biên bản này về máy (PDF).</p>
            <p className="text-gray-700">
              2. Nhấn nút mở thư mục Google Drive bên dưới.
            </p>
            <p className="text-gray-700">3. Upload file vừa tải vào đó.</p>
          </div>

          <div className="flex flex-wrap gap-4 justify-center mt-2">
            <Button
              onClick={handleDownloadPDF}
              className="flex gap-2 bg-green-600 hover:bg-green-700"
            >
              📥 1. Tải về File PDF
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                window.open(driveUrl || "https://drive.google.com", "_blank")
              }
              className="flex gap-2 bg-blue-100 text-blue-700 hover:bg-blue-200"
              title={driveUrl}
            >
              📂 2. Mở Thư mục Bàn giao (Google Drive)
            </Button>
          </div>

          <div className="border-t pt-4 w-full text-center">
            <Button
              variant="ghost"
              onClick={() => window.close()}
              className="text-gray-500"
            >
              Đóng cửa sổ
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
