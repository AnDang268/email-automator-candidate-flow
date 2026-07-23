/**
 * 📄 CV Helper Utilities
 *
 * Helper functions để handle CV status và operations
 */

export interface CVStatus {
  hasCV: boolean;
  status: "available" | "missing" | "expired";
  displayText: string;
  badgeVariant: "default" | "secondary" | "outline";
  badgeColor: string;
}

/**
 * Get CV status cho candidate
 */
export function getCVStatus(cvUrl?: string | null): CVStatus {
  if (!cvUrl || cvUrl.trim() === "") {
    return {
      hasCV: false,
      status: "missing",
      displayText: "Chưa có CV",
      badgeVariant: "outline",
      badgeColor: "bg-orange-50 text-orange-600 border-orange-200",
    };
  }

  // TODO: Add logic để check if URL is still valid (optional)
  // For now, assume all URLs are valid
  return {
    hasCV: true,
    status: "available",
    displayText: "Có CV",
    badgeVariant: "secondary",
    badgeColor: "bg-green-100 text-green-700",
  };
}

/**
 * Get CV button text based on status
 */
export function getCVButtonText(cvUrl?: string | null): string {
  const status = getCVStatus(cvUrl);
  return status.hasCV ? "Xem CV gốc" : "CV chưa có";
}

/**
 * Get helpful message cho missing CV
 */
export function getMissingCVMessage(candidateName?: string): string {
  return `Ứng viên ${candidateName || "này"} chưa có CV trong hệ thống. Đây có thể là ứng viên cũ từ trước khi có tính năng lưu trữ CV.`;
}

/**
 * Get suggestions để fix missing CV
 */
export function getMissingCVSuggestions(): string[] {
  return [
    "Liên hệ ứng viên để gửi lại CV",
    'Upload CV thủ công qua form "Sửa ứng viên"',
    'Sử dụng tính năng "Import CV" nếu có file',
    "Thêm external link CV vào profile ứng viên",
  ];
}
