/**
 * 🏢 COMPANY INFORMATION CONSTANTS
 *
 * Centralized company information for consistent usage across the application
 * NOTE: Now uses configService for dynamic data with fallback to constants.
 */
import { companyInfoService } from "@/services/companyInfoService";
import { configService } from "@/services/configService";

// Fallback constants - only used when configService fails
const FALLBACK_COMPANY_INFO = {
  name: "",
  fullName: "CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN",
  address: "30 Đường số 5, Phường Bình Phú, TP.HCM",
  branchAddress: "66 An Dương Vương, Phường An Lạc, TP.HCM",
  taxCode: "0311814107",
  phone: "(028) 3751 9135",
  email: "nhansu@kienthanhtin.com",
  website: "kienthanhtin.com",
  logoUrl: "/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png",
} as const;

/**
 * Get dynamic company info from configService (preferred method)
 */
export async function getCompanyInfo() {
  try {
    const companyInfo = await configService.getCompanyInfo();
    const baseUrls = await configService.getBaseUrls();

    return {
      name: companyInfo.name,
      fullName: companyInfo.name, // Use same as name for now
      address: companyInfo.address,
      branchAddress: companyInfo.branch_address,
      taxCode: companyInfo.tax_code,
      phone: companyInfo.phone,
      email: companyInfo.website.includes("@")
        ? companyInfo.website
        : (await configService.getEmailHRInfo()).company_email,
      website: companyInfo.website,
      logoUrl: baseUrls.logoUrl,
    };
  } catch (error) {
    console.warn("Failed to get dynamic company info, using fallback:", error);
    return FALLBACK_COMPANY_INFO;
  }
}

// Legacy export for backward compatibility (now dynamic)
export const COMPANY_INFO = FALLBACK_COMPANY_INFO;

/**
 * Get dynamic company info from database with fallback to constants
 */
export async function getDynamicCompanyInfo() {
  const result = await companyInfoService.getEmailVariables();

  if (result.success && result.data) {
    return {
      name: result.data.companyName || COMPANY_INFO.name,
      fullName: result.data.companyName || COMPANY_INFO.fullName,
      address: result.data.workLocation || COMPANY_INFO.address,
      branchAddress:
        result.data.interviewLocation || COMPANY_INFO.branchAddress,
      taxCode: COMPANY_INFO.taxCode, // Usually static
      phone: result.data.contactPhone || COMPANY_INFO.phone,
      email: result.data.companyEmail || COMPANY_INFO.email,
      website: result.data.companyWebsite || COMPANY_INFO.website,
      logoUrl: COMPANY_INFO.logoUrl, // Logo path usually static
    };
  }

  return COMPANY_INFO;
}

/**
 * Default HR Manager information
 */
export const DEFAULT_HR_MANAGER = {
  name: "Trần Thúy Ngọc",
  title: "Trưởng bộ phận Hành chính – Nhân sự",
  email: "nhansu@kienthanhtin.com",
  phone: "0919 534 349",
} as const;

/**
 * Generate HTML signature with company info
 */
export const generateCompanySignatureHtml = (options: {
  senderName: string;
  senderTitle: string;
  senderEmail: string;
  extension?: string;
}) => {
  const { senderName, senderTitle, senderEmail, extension } = options;

  return `
    <table style="font-family: Arial, sans-serif; font-size: 14px; color: #000;">
      <tr>
        <td style="padding-right: 20px; vertical-align: top;">
          <img src="${COMPANY_INFO.logoUrl}"
               alt="${COMPANY_INFO.name}"
               style="max-width: 150px; height: 120px; object-fit: contain;">
        </td>
        <td style="vertical-align: top;">
          <div style="margin-bottom: 5px;"><strong>${senderName}</strong></div>
          <div style="margin-bottom: 3px;">${senderTitle}</div>
          <div style="margin-bottom: 3px;"><strong>${COMPANY_INFO.name}</strong></div>
          <div style="margin-bottom: 3px;">Địa chỉ: ${COMPANY_INFO.address}</div>
          <div style="margin-bottom: 3px;">Chi nhánh: ${COMPANY_INFO.branchAddress}</div>
          <div style="margin-bottom: 3px;">MST: ${COMPANY_INFO.taxCode}</div>
          <div style="margin-bottom: 3px;">ĐT: ${COMPANY_INFO.phone}${extension ? ` - ${extension}` : ""}</div>
          <div style="margin-bottom: 3px;">Email: ${senderEmail}</div>
          <div>Website: ${COMPANY_INFO.website}</div>
        </td>
      </tr>
    </table>
  `.trim();
};

/**
 * Generate text signature with company info
 */
export const generateCompanySignatureText = (options: {
  senderName: string;
  senderTitle: string;
  senderEmail: string;
  extension?: string;
}) => {
  const { senderName, senderTitle, senderEmail, extension } = options;

  return `${senderName}
${senderTitle}
${COMPANY_INFO.name}
Địa chỉ: ${COMPANY_INFO.address}
Chi nhánh: ${COMPANY_INFO.branchAddress}
MST: ${COMPANY_INFO.taxCode}
ĐT: ${COMPANY_INFO.phone}${extension ? ` - ${extension}` : ""}
Email: ${senderEmail}
Website: ${COMPANY_INFO.website}`;
};

/**
 * Get default company signature (when no sender specified)
 */
export const getDefaultCompanySignature = () => ({
  html: `
    <table style="font-family: Arial, sans-serif; font-size: 14px; color: #000;">
      <tr>
        <td style="padding-right: 20px; vertical-align: top;">
          <img src="${COMPANY_INFO.logoUrl}"
               alt="${COMPANY_INFO.name}"
               style="max-width: 150px; height: 120px; object-fit: contain;">
        </td>
        <td style="vertical-align: top;">
          <div style="margin-bottom: 3px;"><strong>${COMPANY_INFO.name}</strong></div>
          <div style="margin-bottom: 3px;">Địa chỉ: ${COMPANY_INFO.address}</div>
          <div style="margin-bottom: 3px;">Chi nhánh: ${COMPANY_INFO.branchAddress}</div>
          <div style="margin-bottom: 3px;">MST: ${COMPANY_INFO.taxCode}</div>
          <div style="margin-bottom: 3px;">ĐT: ${COMPANY_INFO.phone}</div>
          <div style="margin-bottom: 3px;">Email: ${COMPANY_INFO.email}</div>
          <div>Website: ${COMPANY_INFO.website}</div>
        </td>
      </tr>
    </table>
  `.trim(),
  text: `${COMPANY_INFO.name}
Địa chỉ: ${COMPANY_INFO.address}
Chi nhánh: ${COMPANY_INFO.branchAddress}
MST: ${COMPANY_INFO.taxCode}
ĐT: ${COMPANY_INFO.phone}
Email: ${COMPANY_INFO.email}
Website: ${COMPANY_INFO.website}`,
});
