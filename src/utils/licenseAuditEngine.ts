import { LicenseRecord } from "@/constants/licenseMockData";

export interface LicensePricingConfig {
  winPrice?: number;
  officePrice?: number;
  officeFamilyPrice?: number;
  useSharedOffice?: boolean;
  officeSharedUsersCount?: number;
}

export interface AnalyzedLicenseRecord extends LicenseRecord {
  isChecked: boolean;
  isCompliant: boolean; // Đạt (hợp lệ 100%)
  isNonCompliant: boolean; // Không đạt (có vi phạm / nghi vấn)
  
  // Chi tiết Windows
  isWinGenuine: boolean;
  isWinCrack: boolean;
  isWinWrongEdition: boolean; // Sai phiên bản (ví dụ có OEM Home nhưng cài Pro KMS/crack)
  isWinUnlicensed: boolean;
  isWinManual: boolean;
  winClassification: "Đúng bản quyền" | "Crack / KMS" | "Sai phiên bản" | "Chưa kích hoạt" | "Cần kiểm tra" | "Chưa kiểm tra";

  // Chi tiết Office
  isOfficeGenuine: boolean;
  isOfficeCrack: boolean;
  isOfficeUnlicensed: boolean;
  isOfficeNotInstalled: boolean;
  isOfficeManual: boolean;
  officeClassification: "Chính hãng / M365" | "Crack / KMS / Ohook" | "Chưa kích hoạt" | "Không cài Office" | "Cần kiểm tra" | "Chưa kiểm tra";

  // Bằng chứng kỹ thuật
  technicalEvidences: string[];
  riskLevel: "Nghiêm trọng" | "Cao" | "Trung bình" | "An toàn" | "Chưa kiểm tra";
  violationSummary: string;

  // Phương án xử lý cụ thể của IT
  actionPlan: string;
  actionPriority: "Khẩn cấp" | "Cao" | "Trung bình" | "Bình thường" | "Không cần xử lý";
  calculatedCost: number;
  canReuseOemBios: boolean; // Tận dụng lại key OEM BIOS miễn phí (0đ)
}

export interface AuditSummaryStats {
  total: number;
  checked: number;
  unchecked: number;
  auditRate: number; // %

  compliantCount: number; // Đạt
  nonCompliantCount: number; // Không đạt
  complianceRate: number; // % trên số máy đã kiểm tra

  // Phân tích Windows
  winGenuineCount: number; // Windows đúng bản quyền
  winCrackCount: number; // Windows Crack / KMS lậu
  winWrongEditionCount: number; // Windows Sai phiên bản (kèm key OEM trong BIOS)
  winUnlicensedCount: number; // Windows chưa kích hoạt
  winManualCount: number; // Windows cần kiểm tra/đối chiếu thêm

  // Phân tích Office
  officeGenuineCount: number; // Office chính hãng / Microsoft 365
  officeCrackCount: number; // Office Crack / KMS / Ohook
  officeUnlicensedCount: number; // Office chưa kích hoạt
  officeNotInstalledCount: number; // Không cài Office
  officeManualCount: number; // Office cần kiểm tra thêm

  // Rủi ro an ninh mạng
  crackToolsCount: number; // Số máy phát hiện công cụ crack cài trên máy
  suspiciousTasksCount: number; // Số máy phát hiện Scheduled Task KMS tự gia hạn
  externalKmsCount: number; // Số máy kết nối KMS Server lạ

  // Tài chính & Ngân sách
  totalEstimatedCost: number; // Tổng chi phí đề xuất
  winCost: number;
  officeCost: number;
  savedCostFromOem: number; // Số tiền tiết kiệm được nhờ tận dụng key OEM BIOS (0đ)
  oemReusableCount: number; // Số máy có thể cài lại bằng key OEM BIOS miễn phí

  // Danh sách phân loại
  nonCompliantRecords: AnalyzedLicenseRecord[];
  allAnalyzedRecords: AnalyzedLicenseRecord[];
}

/**
 * Chuẩn hóa chuỗi text: loại bỏ dấu tiếng Việt, chuyển chữ thường, trim khoảng trắng
 */
export const normalizeStatusText = (str: string | undefined | null): string => {
  if (!str) return "";
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
};

/**
 * Phân tích chi tiết 1 bản ghi kiểm tra bản quyền
 */
export const analyzeLicenseRecord = (
  record: LicenseRecord,
  config: LicensePricingConfig = {}
): AnalyzedLicenseRecord => {
  const winPrice = config.winPrice ?? 3000000;
  const officePrice = config.officePrice ?? 3000000;
  const officeFamilyPrice = config.officeFamilyPrice ?? 1200000;
  const useSharedOffice = config.useSharedOffice ?? true;
  const officeSharedUsersCount = config.officeSharedUsersCount ?? 6;

  const winNorm = normalizeStatusText(record.winStatus);
  const officeNorm = normalizeStatusText(record.officeStatus);
  const winChannelNorm = normalizeStatusText(record.windowsChannel);
  const officeChannelNorm = normalizeStatusText(record.officeChannel);
  const notesNorm = normalizeStatusText(record.notes);
  const reinstallNorm = normalizeStatusText(record.reinstallVerification);
  const officeInstNorm = normalizeStatusText(record.officeInstalled);
  const oemFirmware = (record.oemKeyInFirmware || "").trim();
  const oemFirmwareNorm = normalizeStatusText(oemFirmware);

  const hasWinChecked = Boolean(record.winStatus && winNorm !== "chua kiem tra" && winNorm !== "");
  const hasOfficeChecked = Boolean(record.officeStatus && officeNorm !== "chua kiem tra" && officeNorm !== "");
  const hasCheckDate = Boolean(record.checkDate && record.checkDate.trim() !== "");
  const hasChecker = Boolean(record.checker && record.checker.trim() !== "");
  const hasCrackArtifacts = Boolean(
    (record.crackTools && record.crackTools.trim()) ||
    (record.suspiciousTasks && record.suspiciousTasks.trim())
  );

  // Kiểm tra đã được kiểm định hay chưa (được coi là đã kiểm tra khi có kết quả Win hoặc Office hoặc có ngày/người kiểm tra hoặc có vết crack)
  const isChecked = Boolean(
    !record.user.startsWith("(Ví dụ)") &&
    (hasWinChecked || hasOfficeChecked || hasCheckDate || hasChecker || hasCrackArtifacts)
  );

  if (!isChecked) {
    const notInstalled = officeInstNorm === "khong" || officeNorm.includes("khong cai");
    return {
      ...record,
      isChecked: false,
      isCompliant: false,
      isNonCompliant: false,
      isWinGenuine: false,
      isWinCrack: false,
      isWinWrongEdition: false,
      isWinUnlicensed: false,
      isWinManual: false,
      winClassification: "Chưa kiểm tra",
      isOfficeGenuine: false,
      isOfficeCrack: false,
      isOfficeUnlicensed: false,
      isOfficeNotInstalled: notInstalled,
      isOfficeManual: false,
      officeClassification: "Chưa kiểm tra",
      technicalEvidences: [],
      riskLevel: "Chưa kiểm tra",
      violationSummary: "Chưa thực hiện kiểm tra bản quyền trên máy",
      actionPlan: "Chạy script Check-All-Legacy.ps1 để thu thập thông tin bản quyền và phần cứng.",
      actionPriority: "Không cần xử lý",
      calculatedCost: 0,
      canReuseOemBios: false,
    };
  }

  // Gom bằng chứng kỹ thuật
  const technicalEvidences: string[] = [];
  if (record.crackTools && record.crackTools.trim()) {
    technicalEvidences.push(`Phát hiện tool crack trên ổ đĩa: ${record.crackTools}`);
  }
  if (record.suspiciousTasks && record.suspiciousTasks.trim()) {
    technicalEvidences.push(`Scheduled task KMS tự gia hạn: ${record.suspiciousTasks}`);
  }
  if (winChannelNorm.includes("kms") || winChannelNorm.includes("volume")) {
    technicalEvidences.push(`Kênh Windows là ${record.windowsChannel} (Dấu hiệu KMS lậu/Doanh nghiệp không cấp phép)`);
  }
  if (officeChannelNorm.includes("kms") || officeChannelNorm.includes("volume")) {
    technicalEvidences.push(`Kênh Office là ${record.officeChannel} (Dấu hiệu KMS lậu)`);
  }
  if (
    notesNorm.includes("kms.03k.org") ||
    notesNorm.includes("kms.digiboy.ir") ||
    notesNorm.includes("kms.luns.host") ||
    notesNorm.includes("kms server")
  ) {
    technicalEvidences.push("Kết nối KMS Server công khai qua Internet để duy trì active lậu");
  }
  if (officeNorm.includes("chua kich hoat") && (record.officeKey === "TF8CP" || record.officeKey?.includes("TF8CP"))) {
    technicalEvidences.push("Nghi vấn dùng crack DLL ẩn (Ohook Office 2024)");
  }

  // 1. Phân loại Windows
  // Có OEM key trong BIOS
  const hasValidOemInBios = Boolean(
    oemFirmware &&
    !oemFirmwareNorm.includes("khong") &&
    !oemFirmwareNorm.includes("none") &&
    oemFirmware.length > 5
  );

  // Phát hiện Sai phiên bản (Wrong Edition):
  // Ví dụ máy có key OEM Home trong BIOS nhưng đang cài Pro crack qua KMS/HWID
  const isWinWrongEdition = hasWinChecked && Boolean(
    (hasValidOemInBios && (
      winNorm.includes("crack") ||
      winNorm.includes("vi pham") ||
      winChannelNorm.includes("kms") ||
      reinstallNorm.includes("khac phien ban") ||
      reinstallNorm.includes("khong khop") ||
      reinstallNorm.includes("bat thuong")
    )) ||
    reinstallNorm.includes("khac phien ban") ||
    reinstallNorm.includes("khong khop kenh") ||
    (record.windows?.toLowerCase().includes("enterprise") && winChannelNorm.includes("kms"))
  );

  const isWinCrack = hasWinChecked && !isWinWrongEdition && Boolean(
    winNorm.includes("crack") ||
    winNorm.includes("vi pham") ||
    winChannelNorm.includes("kms") ||
    notesNorm.includes("crack") ||
    notesNorm.includes("kms")
  );

  const isWinGenuine = hasWinChecked && !isWinWrongEdition && !isWinCrack && Boolean(
    winNorm.includes("genuine") ||
    winNorm.includes("chinh hang") ||
    winNorm.includes("licensed")
  );

  const isWinManual = hasWinChecked && !isWinWrongEdition && !isWinCrack && !isWinGenuine && Boolean(
    winNorm.includes("can kiem tra") ||
    winNorm.includes("nghi van") ||
    (winNorm.includes("retail") && officeNorm.includes("crack") && (record.model || "").toLowerCase().includes("h410"))
  );

  const isWinUnlicensed = hasWinChecked && !isWinWrongEdition && !isWinCrack && !isWinGenuine && !isWinManual && Boolean(
    winNorm.includes("chua kich hoat") ||
    winNorm.includes("unlicensed") ||
    winNorm.includes("expired") ||
    winNorm.includes("grace")
  );

  let winClassification: AnalyzedLicenseRecord["winClassification"] = "Chưa kiểm tra";
  if (!hasWinChecked) winClassification = "Chưa kiểm tra";
  else if (isWinWrongEdition) winClassification = "Sai phiên bản";
  else if (isWinCrack) winClassification = "Crack / KMS";
  else if (isWinUnlicensed) winClassification = "Chưa kích hoạt";
  else if (isWinManual) winClassification = "Cần kiểm tra";
  else if (isWinGenuine) winClassification = "Đúng bản quyền";

  // 2. Phân loại Office
  const isOfficeNotInstalled = Boolean(
    officeInstNorm === "khong" ||
    officeNorm === "khong cai office" ||
    officeNorm === "khong cai" ||
    officeNorm.includes("khong cai") ||
    officeNorm.includes("khong co") ||
    (!officeNorm && !record.officeVersion && officeInstNorm !== "co")
  );

  const isOfficeCrack = !isOfficeNotInstalled && (hasOfficeChecked || hasCrackArtifacts) && Boolean(
    officeNorm.includes("crack") ||
    officeNorm.includes("vi pham") ||
    officeChannelNorm.includes("kms") ||
    officeChannelNorm.includes("volume") ||
    (officeNorm.includes("chua kich hoat") && (record.officeKey === "TF8CP" || record.officeKey?.includes("TF8CP"))) ||
    (notesNorm.includes("office") && (notesNorm.includes("kms") || notesNorm.includes("crack")))
  );

  const isOfficeGenuine = !isOfficeNotInstalled && hasOfficeChecked && !isOfficeCrack && Boolean(
    officeNorm.includes("genuine") ||
    officeNorm.includes("chinh hang") ||
    officeNorm.includes("licensed") ||
    officeChannelNorm === "subscription" ||
    officeNorm.includes("m365") ||
    officeNorm.includes("microsoft 365")
  );

  const isOfficeManual = !isOfficeNotInstalled && hasOfficeChecked && !isOfficeCrack && !isOfficeGenuine && Boolean(
    officeNorm.includes("can kiem tra") ||
    officeNorm.includes("nghi van")
  );

  // Nếu máy cài Office mà không Genuine/Crack/Manual -> Phân loại vào Chưa kích hoạt
  const isOfficeUnlicensed = !isOfficeNotInstalled && hasOfficeChecked && !isOfficeCrack && !isOfficeGenuine && !isOfficeManual && Boolean(
    officeNorm.includes("chua kich hoat") ||
    officeNorm.includes("unlicensed") ||
    officeNorm.includes("expired") ||
    officeNorm.includes("grace") ||
    officeNorm.includes("trial") ||
    officeNorm.includes("het han") ||
    officeNorm.includes("chua active")
  );

  let officeClassification: AnalyzedLicenseRecord["officeClassification"] = "Chưa kiểm tra";
  if (isOfficeNotInstalled) officeClassification = "Không cài Office";
  else if (!hasOfficeChecked) officeClassification = "Chưa kiểm tra";
  else if (isOfficeCrack) officeClassification = "Crack / KMS / Ohook";
  else if (isOfficeUnlicensed) officeClassification = "Chưa kích hoạt";
  else if (isOfficeManual) officeClassification = "Cần kiểm tra";
  else if (isOfficeGenuine) officeClassification = "Chính hãng / M365";

  // 3. Đánh giá tổng thể Đạt / Không đạt
  const isCompliant = Boolean(
    isChecked &&
    (isWinGenuine || (!hasWinChecked && !isWinCrack && !isWinWrongEdition)) &&
    (isOfficeGenuine || isOfficeNotInstalled || (!hasOfficeChecked && !isOfficeCrack)) &&
    !hasCrackArtifacts &&
    !isWinWrongEdition &&
    !isWinCrack &&
    !isWinManual &&
    !isWinUnlicensed &&
    !isOfficeCrack &&
    !isOfficeManual &&
    !isOfficeUnlicensed &&
    (hasWinChecked || hasOfficeChecked)
  );

  const isNonCompliant = Boolean(
    isChecked &&
    (isWinWrongEdition || isWinCrack || isWinManual || isWinUnlicensed || isOfficeCrack || isOfficeManual || isOfficeUnlicensed || hasCrackArtifacts)
  );

  // 4. Phân tích chi phí & Phương án xử lý cụ thể
  let canReuseOemBios = false;
  let calculatedCost = 0;
  let actionPlan = "";
  let actionPriority: AnalyzedLicenseRecord["actionPriority"] = "Bình thường";
  let riskLevel: AnalyzedLicenseRecord["riskLevel"] = "An toàn";

  const violationList: string[] = [];

  if (isWinWrongEdition) {
    violationList.push("Windows sai phiên bản so với bản quyền gốc");
  } else if (isWinCrack) {
    violationList.push("Windows dùng KMS / Crack lậu");
  } else if (isWinUnlicensed) {
    violationList.push("Windows chưa kích hoạt");
  } else if (isWinManual) {
    violationList.push("Windows nghi vấn dùng HWID ảo / Cần hóa đơn");
  }

  if (isOfficeCrack) {
    violationList.push("Office kích hoạt qua KMS / Crack lậu");
  } else if (isOfficeUnlicensed) {
    violationList.push("Office chưa kích hoạt");
  } else if (isOfficeManual) {
    violationList.push("Office cần kiểm tra thêm");
  }

  if (hasCrackArtifacts) {
    violationList.push("Tồn đọng tệp công cụ crack hoặc scheduled task lạ");
  }

  // Mức độ rủi ro
  if (isWinCrack || isOfficeCrack || (record.crackTools && record.crackTools.trim())) {
    riskLevel = "Nghiêm trọng";
    actionPriority = "Khẩn cấp";
  } else if (isWinWrongEdition || isOfficeUnlicensed || isWinUnlicensed) {
    riskLevel = "Cao";
    actionPriority = "Cao";
  } else if (isWinManual || isOfficeManual || (record.suspiciousTasks && record.suspiciousTasks.trim())) {
    riskLevel = "Trung bình";
    actionPriority = "Trung bình";
  } else {
    riskLevel = "An toàn";
    actionPriority = "Không cần xử lý";
  }

  // Tính chi phí & Gợi ý phương án xử lý chi tiết
  const allocatedOfficeCost = useSharedOffice
    ? Math.round(officeFamilyPrice / officeSharedUsersCount)
    : officePrice;

  if (isCompliant) {
    actionPlan = "Máy tuân thủ bản quyền 100%. Không phát hiện mã độc hoặc công cụ crack. Duy trì cập nhật định kỳ các bản vá bảo mật Windows Update.";
    calculatedCost = 0;
  } else {
    const plans: string[] = [];

    // Xử lý Windows
    if (isWinWrongEdition) {
      if (hasValidOemInBios) {
        canReuseOemBios = true;
        plans.push(
          `Cài đặt lại đúng phiên bản Windows tương ứng với OEM Key gốc trong BIOS (${oemFirmware}). Máy sẽ tự nhận bản quyền số vĩnh viễn từ nhà sản xuất mà KHÔNG tốn chi phí mua mới (Tiết kiệm ${winPrice.toLocaleString("vi-VN")} đ).`
        );
      } else {
        plans.push(
          `Cài lại đúng phiên bản Windows chuẩn và kích hoạt bằng key bản quyền doanh nghiệp.`
        );
        calculatedCost += winPrice;
      }
    } else if (isWinCrack || isWinUnlicensed) {
      if (hasValidOemInBios) {
        canReuseOemBios = true;
        plans.push(
          `Tái kích hoạt Windows bằng OEM Key gốc trong BIOS (${oemFirmware}) hoặc cài lại bản quyền OEM đi kèm máy (Chi phí: 0 đ).`
        );
      } else {
        plans.push(
          `Mua bổ sung bản quyền Windows 11 Pro OEM/FPP chính hãng cho doanh nghiệp để đảm bảo tính pháp lý và bảo mật BitLocker.`
        );
        calculatedCost += winPrice;
      }
    } else if (isWinManual) {
      plans.push(
        `IT đối chiếu Hóa đơn VAT / Phiếu mua hàng key lẻ Windows với phòng Kế toán. Nếu có hóa đơn hợp lệ -> Xác nhận Đạt; nếu không có chứng từ -> Mua bổ sung bản quyền Windows 11 Pro.`
      );
    }

    // Xử lý Office
    if (isOfficeCrack || isOfficeUnlicensed) {
      plans.push(
        `Gỡ bỏ hoàn toàn bộ cài Office lậu và các task KMS. Cấp phát bản quyền Microsoft 365 (gói M365 Family chia sẻ ~${allocatedOfficeCost.toLocaleString("vi-VN")} đ/người/năm hoặc M365 Business Standard) hoặc trang bị Office Home & Business vĩnh viễn.`
      );
      calculatedCost += allocatedOfficeCost;
    } else if (isOfficeManual) {
      plans.push(
        `Kiểm tra lại tài khoản Microsoft 365 hoặc key Office đang gán cho nhân viên.`
      );
    }

    // Dọn dẹp công cụ crack & scheduled tasks
    if (hasCrackArtifacts) {
      plans.push(
        `Chạy script IT Cleanup (Cleanup-KMS-Crack.ps1) để xóa triệt để công cụ crack trong thư mục hệ thống và gỡ bỏ Scheduled Tasks KMS lậu, quét lại bằng Windows Defender.`
      );
    }

    actionPlan = plans.map((p, idx) => `${idx + 1}. ${p}`).join(" ");
  }

  return {
    ...record,
    isChecked: true,
    isCompliant,
    isNonCompliant,
    isWinGenuine,
    isWinCrack,
    isWinWrongEdition,
    isWinUnlicensed,
    isWinManual,
    winClassification,
    isOfficeGenuine,
    isOfficeCrack,
    isOfficeUnlicensed,
    isOfficeNotInstalled,
    isOfficeManual,
    officeClassification,
    technicalEvidences,
    riskLevel,
    violationSummary: violationList.join(" | ") || "Không phát hiện vi phạm",
    actionPlan,
    actionPriority,
    calculatedCost,
    canReuseOemBios,
  };
};

/**
 * Tính toán toàn bộ thống kê tổng quan của hệ thống
 */
export const calculateAuditStats = (
  records: LicenseRecord[],
  config: LicensePricingConfig = {}
): AuditSummaryStats => {
  const winPrice = config.winPrice ?? 3000000;
  const officePrice = config.officePrice ?? 3000000;
  const officeFamilyPrice = config.officeFamilyPrice ?? 1200000;
  const useSharedOffice = config.useSharedOffice ?? true;
  const officeSharedUsersCount = config.officeSharedUsersCount ?? 6;

  const validRecords = records.filter((r) => !r.user.startsWith("(Ví dụ)"));
  const allAnalyzed = validRecords.map((r) => analyzeLicenseRecord(r, config));

  const total = allAnalyzed.length;
  const checkedRecords = allAnalyzed.filter((r) => r.isChecked);
  const checked = checkedRecords.length;
  const unchecked = total - checked;
  const auditRate = total > 0 ? Math.round((checked / total) * 100) : 0;

  const compliantRecords = checkedRecords.filter((r) => r.isCompliant);
  const nonCompliantRecords = checkedRecords.filter((r) => r.isNonCompliant);
  const compliantCount = compliantRecords.length;
  const nonCompliantCount = nonCompliantRecords.length;
  const complianceRate = checked > 0 ? Math.round((compliantCount / checked) * 100) : 0;

  // Đếm Windows
  let winGenuineCount = 0;
  let winCrackCount = 0;
  let winWrongEditionCount = 0;
  let winUnlicensedCount = 0;
  let winManualCount = 0;

  // Đếm Office
  let officeGenuineCount = 0;
  let officeCrackCount = 0;
  let officeUnlicensedCount = 0;
  let officeNotInstalledCount = 0;
  let officeManualCount = 0;

  // Rủi ro kỹ thuật
  let crackToolsCount = 0;
  let suspiciousTasksCount = 0;
  let externalKmsCount = 0;

  // Tối ưu hóa OEM
  let oemReusableCount = 0;
  let savedCostFromOem = 0;

  checkedRecords.forEach((r) => {
    // Windows
    if (r.isWinWrongEdition) winWrongEditionCount++;
    else if (r.isWinCrack) winCrackCount++;
    else if (r.isWinUnlicensed) winUnlicensedCount++;
    else if (r.isWinManual) winManualCount++;
    else if (r.isWinGenuine) winGenuineCount++;

    // Office
    if (r.isOfficeNotInstalled) officeNotInstalledCount++;
    else if (r.isOfficeCrack) officeCrackCount++;
    else if (r.isOfficeUnlicensed) officeUnlicensedCount++;
    else if (r.isOfficeManual) officeManualCount++;
    else if (r.isOfficeGenuine) officeGenuineCount++;

    // Rủi ro
    if (r.crackTools && r.crackTools.trim()) crackToolsCount++;
    if (r.suspiciousTasks && r.suspiciousTasks.trim()) suspiciousTasksCount++;
    if (r.technicalEvidences.some((ev) => ev.includes("KMS Server"))) externalKmsCount++;

    // Tái sử dụng OEM BIOS
    if (r.canReuseOemBios) {
      oemReusableCount++;
      savedCostFromOem += winPrice;
    }
  });

  // Tính toán chi phí thực tế đề xuất
  let winCost = 0;
  let officeCost = 0;

  const totalNeedOffice = officeCrackCount + officeUnlicensedCount;
  if (useSharedOffice) {
    const familyPackages = Math.ceil(totalNeedOffice / officeSharedUsersCount);
    officeCost = familyPackages * officeFamilyPrice;
  } else {
    officeCost = totalNeedOffice * officePrice;
  }

  // Windows chỉ tính tiền những máy KHÔNG tái sử dụng được OEM Key BIOS
  const needBuyWinCount = (winCrackCount + winUnlicensedCount + winWrongEditionCount) - oemReusableCount;
  winCost = Math.max(0, needBuyWinCount) * winPrice;

  const totalEstimatedCost = winCost + officeCost;

  return {
    total,
    checked,
    unchecked,
    auditRate,
    compliantCount,
    nonCompliantCount,
    complianceRate,

    winGenuineCount,
    winCrackCount,
    winWrongEditionCount,
    winUnlicensedCount,
    winManualCount,

    officeGenuineCount,
    officeCrackCount,
    officeUnlicensedCount,
    officeNotInstalledCount,
    officeManualCount,

    crackToolsCount,
    suspiciousTasksCount,
    externalKmsCount,

    totalEstimatedCost,
    winCost,
    officeCost,
    savedCostFromOem,
    oemReusableCount,

    nonCompliantRecords,
    allAnalyzedRecords: allAnalyzed,
  };
};
