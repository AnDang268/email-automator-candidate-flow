import { useState, useEffect, useMemo } from "react";
import Papa from "papaparse";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader } from "@/components/ui/responsive-layout";
import { useToast } from "@/hooks/use-toast";
import {
  Laptop,
  Key,
  Download,
  Filter,
  Search,
  RefreshCw,
  MoreVertical,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Copy,
  Check,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Upload,
  HardDrive,
  Cpu,
  Info,
  DollarSign,
  Printer,
  Trash2,
  Edit,
  Plus,
  ChevronsUpDown,
  ShieldAlert,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import * as XLSX from "xlsx";
import { initialLicenseData, LicenseRecord } from "@/constants/licenseMockData";
import { getPrintTheme } from "@/utils/printTheme";
import { supabase } from "@/integrations/supabase/client";
import {
  calculateAuditStats,
  analyzeLicenseRecord,
  normalizeStatusText,
} from "@/utils/licenseAuditEngine";
import { exportLicenseAuditExcel } from "@/utils/licenseReportExcel";
import { LicenseAuditReportModal } from "@/components/license/LicenseAuditReportModal";

const cleanName = (str: string) => {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]/g, "")
    .trim();
};

const nonBlank = (value: unknown): string => {
  if (typeof value !== "string") return "";
  return value.trim();
};

const repairConfirmedMojibake = (value: unknown): string => {
  const text = nonBlank(value);
  if (!text) return "";

  // Only repair strings that contain strong mojibake signatures. Ordinary ASCII
  // and correctly encoded Vietnamese text are left untouched.
  if (/Ã.|Ä.|áº|Tá»|Â.|â€/.test(text)) {
    try {
      const bytes = Uint8Array.from(Array.from(text, (char) => char.charCodeAt(0)));
      const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      return decoded.normalize("NFC").trim();
    } catch {
      return text.normalize("NFC").trim();
    }
  }

  return text.normalize("NFC").trim();
};

const firstNonBlank = (...values: unknown[]): string => {
  for (const value of values) {
    const text = repairConfirmedMojibake(value);
    if (text) return text;
  }
  return "";
};

const parseAuditNote = (notes: string | null | undefined) => {
  let winStatus = "Chưa kiểm tra";
  let winKey = "";
  let officeStatus = "Chưa kiểm tra";
  let officeKey = "";
  let officeInstalled = "";
  let checkDate = "";
  let cleanNotes = notes || "";

  if (notes && notes.includes("[Bản quyền IT")) {
    const lines = notes.split("\n");
    const auditLine = lines.find((l) => l.includes("[Bản quyền IT"));
    if (auditLine) {
      const dateMatch = auditLine.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
      if (dateMatch) {
        const [d, m, y] = dateMatch[1].split("/");
        checkDate = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
      }

      const content = auditLine.replace(/\[Bản quyền IT[^\]]*\]\s*/, "");
      const parts = content.split(" | ");

      const winPart = parts.find((p) => p.trim().startsWith("Windows:"));
      if (winPart) {
        let winStr = winPart.replace(/Windows:\s*/, "").trim();
        const keyMatch = winStr.match(/\(Key:\s*([^)]+)\)/);
        if (keyMatch) {
          winKey = keyMatch[1].trim();
          winStr = winStr.replace(keyMatch[0], "").trim();
        }
        winStatus = winStr;
      }

      const offPart = parts.find((p) => p.trim().startsWith("Office:"));
      if (offPart) {
        let offStr = offPart.replace(/Office:\s*/, "").trim();
        const keyMatch = offStr.match(/\(Key:\s*([^)]+)\)/);
        if (keyMatch) {
          officeKey = keyMatch[1].trim();
          offStr = offStr.replace(keyMatch[0], "").trim();
        }
        officeStatus = offStr;
        if (offStr.toLowerCase().includes("khong cai")) {
          officeInstalled = "Không";
        } else {
          officeInstalled = "Có";
        }
      }

      cleanNotes = lines
        .filter((l) => !l.includes("[Bản quyền IT") && l.trim() !== "---")
        .join("\n")
        .trim();
    }
  }

  return { winStatus, winKey, officeStatus, officeKey, officeInstalled, checkDate, cleanNotes };
};

export default function LicenseManagement() {
  const { t } = useTranslation();
  const { toast } = useToast();
  
  // State quản lý dữ liệu bản quyền - Đọc trực tiếp từ CSDL Supabase
  const [data, setData] = useState<LicenseRecord[]>(() => {
    try {
      const stored = localStorage.getItem("license-management-data");
      if (stored) {
        const parsed: LicenseRecord[] = JSON.parse(stored);
        return parsed.filter(
          (r) => Boolean(r.hostname && r.hostname.trim() !== "") || r.winStatus !== "Chưa kiểm tra"
        );
      }
      return [];
    } catch {
      return [];
    }
  });

  const applyDefensiveRules = (records: LicenseRecord[]): LicenseRecord[] => {
    return records.map((record) => {
      // 1. Kiểm tra case máy tự lắp ráp
      const m = (record.model || "").toLowerCase();
      const sn = (record.serialNumber || "").toLowerCase();
      const invalidSn = ["default string", "to be filled by o.e.m.", "system serial number", "none", "00000000", "123456789"];
      
      const isBoardMfg = m.includes("gigabyte") || m.includes("msi") || m.includes("micro-star") || m.includes("asrock") || m.includes("biostar") || m.includes("ecs") || m.includes("asus");
      const isSelfAssembled = invalidSn.includes(sn) || (isBoardMfg && record.deviceType === "PC");

      const winNorm = normalizeStatusText(record.winStatus);
      const officeNorm = normalizeStatusText(record.officeStatus);
      const officeChanNorm = normalizeStatusText(record.officeChannel);
      
      const isWinGenuine = winNorm.includes("chinh hang") || winNorm.includes("genuine");
      const isWinRetail = record.winKey?.toUpperCase().includes("3V66T") || record.winKey?.toUpperCase().includes("RETAIL") || record.windowsChannel?.toUpperCase() === "RETAIL";
      const isOfficeCrack = officeNorm.includes("crack") || officeNorm.includes("vi pham") || officeChanNorm.includes("kms");

      let updatedWinStatus = record.winStatus;
      let updatedNotes = record.notes || "";

      if (isWinGenuine && isWinRetail && isSelfAssembled) {
        if (isOfficeCrack) {
          updatedWinStatus = "Cần kiểm tra thêm (Windows báo Retail nhưng Office trên cùng máy đã xác nhận crack - nghi vấn crack chéo/KMS lậu)";
          const warningNote = "Windows báo Retail/Genuine nhưng Office cùng máy đã xác nhận crack, nghi vấn dùng tool crack chung (MAS) kích hoạt HWID ảo, cần kiểm tra hóa đơn mua key lẻ Windows.";
          if (!updatedNotes.includes("Windows báo Retail nhưng Office cùng máy")) {
            updatedNotes = updatedNotes ? `${updatedNotes} | ${warningNote}` : warningNote;
          }
        } else {
          updatedWinStatus = "Cần kiểm tra thêm (Máy tự lắp ráp - Windows báo Retail/Genuine, cần đối chiếu hóa đơn mua key lẻ vì firmware không có key OEM gốc)";
          const assembledWarning = "Máy tự lắp ráp (không có OEM key gốc trong firmware BIOS). Windows báo kích hoạt Retail/Genuine, bắt buộc phải đối chiếu hóa đơn VAT mua key lẻ rời.";
          if (!updatedNotes.includes("Máy tự lắp ráp (không có OEM key")) {
            updatedNotes = updatedNotes ? `${updatedNotes} | ${assembledWarning}` : assembledWarning;
          }
        }
      } else if (isWinGenuine && isWinRetail && isOfficeCrack) {
        updatedWinStatus = "Cần kiểm tra thêm (Windows báo Retail nhưng Office trên cùng máy đã xác nhận crack - nghi vấn crack chéo/KMS lậu)";
        const warningNote = "Windows báo Retail/Genuine nhưng Office cùng máy đã xác nhận crack, nghi vấn dùng tool crack chung (MAS) kích hoạt HWID ảo, cần kiểm tra hóa đơn mua key lẻ Windows.";
        if (!updatedNotes.includes("Windows báo Retail nhưng Office cùng máy")) {
          updatedNotes = updatedNotes ? `${updatedNotes} | ${warningNote}` : warningNote;
        }
      }

      return {
        ...record,
        winStatus: updatedWinStatus,
        notes: updatedNotes
      };
    });
  };

  useEffect(() => {
    const processed = applyDefensiveRules(data);
    const isDifferent = JSON.stringify(processed) !== JSON.stringify(data);
    if (isDifferent) {
      setData(processed);
    }
  }, [data]);

  // State đồng bộ theme
  const [themeConfig, setThemeConfig] = useState<any>(() => {
    try {
      const stored = localStorage.getItem("bod-report-theme-config");
      return stored
        ? JSON.parse(stored)
        : { borderRadius: "Mặc định", primaryColor: "Đỏ Kiên Thành Tín" };
    } catch {
      return { borderRadius: "Mặc định", primaryColor: "Đỏ Kiên Thành Tín" };
    }
  });

  // State lọc và tìm kiếm
  const [searchTerm, setSearchTerm] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  
  // State sắp xếp bảng
  const [mainSort, setMainSort] = useState<{ key: keyof LicenseRecord | null; order: "asc" | "desc" }>({
    key: null,
    order: "asc",
  });
  const [auditSort, setAuditSort] = useState<{ key: keyof LicenseRecord | null; order: "asc" | "desc" }>({
    key: null,
    order: "asc",
  });
  
  // Phân trang
  const [currentPage, setCurrentPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [pageSizeSelect, setPageSizeSelect] = useState("10");
  const [auditPageSizeSelect, setAuditPageSizeSelect] = useState("10");

  // Quản lý chọn hàng loạt các dòng máy tính
  const [selectedRowKeys, setSelectedRowKeys] = useState<Set<string>>(new Set());


  // Drawer xem chi tiết
  const [selectedRecord, setSelectedRecord] = useState<LicenseRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Dialog cập nhật thủ công / paste text
  const [isImportTextOpen, setIsImportTextOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importTargetUser, setImportTargetUser] = useState<string | null>(null);

  // Dialog map thủ công khi Hostname không khớp tự động
  const [isManualMappingOpen, setIsManualMappingOpen] = useState(false);
  const [pendingCsvData, setPendingCsvData] = useState<any>(null);
  const [pendingCsvType, setPendingCsvType] = useState<"result" | "tech" | null>(null);
  const [mappingUserTarget, setMappingUserTarget] = useState<string>("");
  const [isMappingPopoverOpen, setIsMappingPopoverOpen] = useState(false);
  const [isManualUserInput, setIsManualUserInput] = useState(false);
  const [customUsername, setCustomUsername] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");

  // Hàng đợi map thủ công khi import hàng loạt
  const [manualImportQueue, setManualImportQueue] = useState<Array<{ type: "result" | "tech"; data: Record<string, string>; fileName: string }>>([]);

  // Dialog chỉnh sửa trực tiếp từng dòng
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Modal Báo cáo kiểm định bản quyền & Phương án xử lý (In A4 & Xuất PDF)
  const [isAuditReportModalOpen, setIsAuditReportModalOpen] = useState(false);

  // State danh sách nhân viên từ Database để hỗ trợ tìm kiếm theo Email/SĐT
  const [employees, setEmployees] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncFromDatabase = async () => {
    setIsSyncing(true);
    try {
      // 1. Lấy danh sách toàn bộ nhân viên từ CSDL employees
      const { data: dbEmployees, error: empError } = await supabase
        .from("employees")
        .select("id, full_name, email, phone, department")
        .order("full_name");

      if (empError || !dbEmployees) {
        throw new Error(empError?.message || "Không thể tải danh sách nhân viên");
      }

      setEmployees(dbEmployees);

      // 2. Lấy toàn bộ tài sản từ Supabase (giới hạn 1000 để lấy đủ)
      const { data: allAssets, error: assetError } = await supabase
        .from("assets")
        .select("*")
        .limit(1000);

      if (assetError || !allAssets) {
        throw new Error(assetError?.message || "Không thể tải danh sách tài sản");
      }

      // Cấp phát tài nguyên là nguồn quan hệ người-máy mạnh nhất. Chỉ đọc các
      // dòng ACTIVE và ưu tiên liên kết trực tiếp theo asset ID / serial.
      const { data: activeResources, error: resourceError } = await supabase
        .from("user_resources")
        .select("*")
        .eq("status", "ACTIVE")
        .limit(1000);

      if (resourceError) {
        throw new Error(resourceError.message || "Không thể tải danh sách cấp phát tài nguyên");
      }

      // Lọc các tài sản là máy tính thực tế (loại trừ dịch vụ hosting, license office lẻ và dummy trống)
      const compAssets = (allAssets || []).filter((a) => {
        const nameLower = (a.asset_name || "").toLowerCase();
        const codeLower = (a.asset_code || "").toLowerCase();

        // Loại trừ tuyệt đối các dịch vụ không phải máy tính
        if (
          nameLower.includes("hosting") ||
          nameLower.includes("microsoft 365") ||
          nameLower.includes("office 365") ||
          codeLower === "ht01" ||
          codeLower.startsWith("tf_") ||
          nameLower.includes("bàn phím") ||
          nameLower.includes("chuột") ||
          nameLower.includes("màn hình")
        ) {
          return false;
        }

        // Bỏ qua các placeholder dummy rỗng không có hostname và không có specs
        const hasHostname = Boolean(a.hostname && a.hostname.trim() !== "");
        const hasHardwareSpecs = Boolean(a.os || a.cpu || a.ram || a.storage);
        if (!hasHostname && !hasHardwareSpecs && codeLower.startsWith("hw-comp-")) {
          return false;
        }

        return (
          a.category === "COMPUTER" ||
          hasHostname ||
          hasHardwareSpecs ||
          (a.asset_code && a.asset_code.startsWith("HW-"))
        );
      });

      // Tạo map dữ liệu kiểm định hiện tại để bảo toàn các kết quả audit đã có trong phiên
      // TUYỆT ĐỐI KHÔNG DÙNG initialLicenseData làm fallback để tránh phục hồi dữ liệu cũ đã xóa
      const existingMap = new Map<string, LicenseRecord>();
      data.forEach((rec) => {
        if (rec.hostname) {
          existingMap.set(repairConfirmedMojibake(rec.hostname).toLowerCase(), rec);
        }
        if (rec.assetId) {
          existingMap.set(`asset:${rec.assetId}`, rec);
        }
        if (rec.serialNumber) {
          existingMap.set(`serial:${cleanName(rec.serialNumber)}`, rec);
        }
      });

      const mergedList: LicenseRecord[] = [];
      const processedAssetIds = new Set<string>();
      let sttCounter = 1;

      // 3. Chỉ đồng bộ các thiết bị máy tính thực tế từ CSDL assets (không tạo dòng rác cho nhân viên không có máy)
      const empMap = new Map<string, any>();
      dbEmployees.forEach((e) => empMap.set(e.id, e));

      for (const asset of compAssets) {
        processedAssetIds.add(asset.id);
        const parsed = parseAuditNote(asset.notes);
        const hostnameKey = repairConfirmedMojibake(asset.hostname).toLowerCase();
        const serialKey = cleanName(asset.serial_number);
        const fallback =
          (asset.id ? existingMap.get(`asset:${asset.id}`) : undefined) ||
          (hostnameKey ? existingMap.get(hostnameKey) : undefined) ||
          (serialKey ? existingMap.get(`serial:${serialKey}`) : undefined);

        const allocation = (activeResources || []).find((resource) =>
          resource.related_asset_id === asset.id ||
          resource.asset_id === asset.id ||
          (nonBlank(asset.asset_code) && nonBlank(resource.device_serial) &&
            cleanName(resource.device_serial) === cleanName(asset.asset_code)) ||
          (serialKey && nonBlank(resource.device_serial) &&
            cleanName(resource.device_serial) === serialKey)
        );

        const assignedEmp =
          (allocation?.employee_id && empMap.get(allocation.employee_id)) ||
          (asset.employee_id && empMap.get(asset.employee_id)) ||
          undefined;

        const assignedUser = firstNonBlank(
          assignedEmp?.full_name,
          allocation?.employee_name,
          fallback?.user,
        );

        const assignedDepartment = firstNonBlank(
          allocation?.department,
          assignedEmp?.department,
          asset.department,
          fallback?.department,
        );

        const winStatus = (parsed.winStatus !== "Chưa kiểm tra" ? parsed.winStatus : fallback?.winStatus) || "Chưa kiểm tra";
        const winKey = parsed.winKey || fallback?.winKey || "";
        const officeStatus = (parsed.officeStatus !== "Chưa kiểm tra" ? parsed.officeStatus : fallback?.officeStatus) || "Chưa kiểm tra";
        const officeKey = parsed.officeKey || fallback?.officeKey || "";
        const officeInstalled = parsed.officeInstalled || fallback?.officeInstalled || "";
        const checkDate = parsed.checkDate || fallback?.checkDate || "";

        const isPc = (asset.model || asset.asset_name || "").toLowerCase().includes("pc") ||
                     (asset.model || "").toLowerCase().includes("desktop") ||
                     (asset.device_type && asset.device_type.toLowerCase().includes("pc"));

        mergedList.push({
          stt: sttCounter++,
          hostname: firstNonBlank(asset.hostname, fallback?.hostname, asset.asset_code),
          deviceType: repairConfirmedMojibake(isPc ? "PC" : (fallback?.deviceType || "Laptop")),
          user: assignedUser || `(Chưa gán) - ${repairConfirmedMojibake(asset.asset_name || asset.asset_code)}`,
          department: assignedDepartment || "Kho IT",
          windows: firstNonBlank(asset.os, fallback?.windows),
          winVersion: firstNonBlank(asset.os_version, fallback?.winVersion),
          winStatus,
          winKey,
          officeInstalled,
          officeVersion: fallback?.officeVersion || "",
          officeStatus,
          officeKey,
          checkDate,
          checker: fallback?.checker || "CSDL Supabase",
          needsPurchase: fallback?.needsPurchase || "",
          estimatedCost: fallback?.estimatedCost || 0,
          notes: repairConfirmedMojibake(parsed.cleanNotes || fallback?.notes || asset.notes || ""),
          cpu: firstNonBlank(asset.cpu, fallback?.cpu),
          ram: firstNonBlank(asset.ram, fallback?.ram),
          disk: firstNonBlank(asset.storage, fallback?.disk),
          model: repairConfirmedMojibake(firstNonBlank(asset.model, asset.asset_name, fallback?.model)),
          serialNumber: firstNonBlank(asset.serial_number, fallback?.serialNumber),
          windowsChannel: fallback?.windowsChannel || "",
          officeChannel: fallback?.officeChannel || "",
          crackTools: fallback?.crackTools || "",
          suspiciousTasks: fallback?.suspiciousTasks || "",
          oemKeyInFirmware: fallback?.oemKeyInFirmware || "",
          reinstallVerification: fallback?.reinstallVerification || "",
          assetId: asset.id,
          employeeId: assignedEmp?.id,
        });
      }

      setData(mergedList);
      localStorage.setItem("license-management-data", JSON.stringify(mergedList));

      toast({
        title: "Đồng bộ CSDL thành công!",
        description: `Đã đọc trực tiếp ${mergedList.length} máy tính từ CSDL Supabase.`,
      });
    } catch (err: any) {
      console.error("Lỗi đọc CSDL:", err);
      toast({
        title: "Không thể tải từ CSDL",
        description: err.message || "Đã xảy ra lỗi trong quá trình lấy dữ liệu từ Supabase.",
        variant: "destructive",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Tự động đọc dữ liệu máy tính trực tiếp từ CSDL Supabase khi vào trang
  useEffect(() => {
    handleSyncFromDatabase();
  }, []);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const { data: emps, error } = await supabase
          .from("employees")
          .select("id, full_name, email, phone, department");
        if (!error && emps) {
          setEmployees(emps);
        }
      } catch (err) {
        console.error("Lỗi lấy danh sách nhân viên để tìm kiếm:", err);
      }
    };
    fetchEmployees();
    
    // Không tự động đồng bộ để tránh nạp nhân viên không có máy tính
  }, []);
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [editingRecord, setEditingRecord] = useState<LicenseRecord | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<LicenseRecord | null>(null);
  const [showWinKey, setShowWinKey] = useState(false);
  const [showOfficeKey, setShowOfficeKey] = useState(false);
  const [showOemKey, setShowOemKey] = useState(false);
  const [isEditUserPopoverOpen, setIsEditUserPopoverOpen] = useState(false);

  useEffect(() => {
    if (editingRecord) {
      setEditForm({ ...editingRecord });
    } else {
      setEditForm(null);
    }
  }, [editingRecord]);

  // Hàm che (mask) key để bảo mật, chỉ hiển thị 5 ký tự cuối
  const maskProductKey = (key: string | null | undefined) => {
    if (!key) return "-";
    const cleaned = key.trim();
    
    // Nếu key dạng XXXXX-XXXXX-XXXXX-XXXXX-XXXXX (29 ký tự bao gồm dấu gạch ngang)
    if (cleaned.length === 29 && cleaned.includes("-")) {
      const parts = cleaned.split("-");
      return `*****-*****-*****-*****-${parts[parts.length - 1]}`;
    }
    // Nếu key dạng 25 ký tự không dấu gạch ngang
    if (cleaned.length === 25) {
      return `*****-*****-*****-*****-${cleaned.substring(20)}`;
    }
    return cleaned; // Đã che sẵn hoặc định dạng khác
  };

  // Copy command helpers
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem("license-management-data", JSON.stringify(data));
  }, [data]);

  // Đồng bộ selectedRecord với dữ liệu mới nhất trong danh sách khi data thay đổi
  useEffect(() => {
    if (selectedRecord) {
      const latest = data.find(r => r.user === selectedRecord.user && r.hostname === selectedRecord.hostname);
      if (latest) {
        setSelectedRecord(latest);
      }
    }
  }, [data]);

  // Gộp danh sách nhân viên từ DB và từ dữ liệu bản quyền hiện có
  const searchableEmployees = useMemo(() => {
    const map = new Map<string, { user: string; department: string; hostname?: string }>();
    
    // 1. Nạp từ danh sách nhân viên Supabase (để luôn tìm thấy)
    employees.forEach(emp => {
      if (emp.full_name) {
        map.set(emp.full_name.toLowerCase(), {
          user: emp.full_name,
          department: emp.department || "",
          hostname: ""
        });
      }
    });
    
    // 2. Nạp từ danh sách data hiện tại (có thể chứa thông tin máy đang gán)
    data.forEach(item => {
      if (item.user && !item.user.startsWith("(Ví dụ)")) {
        const key = item.user.toLowerCase();
        const existing = map.get(key);
        map.set(key, {
          user: item.user,
          department: item.department || existing?.department || "",
          hostname: item.hostname || existing?.hostname || ""
        });
      }
    });
    
    return Array.from(map.values());
  }, [data, employees]);

  const matchingEmployeesForSearch = useMemo(() => {
    if (!searchTerm) return searchableEmployees.slice(0, 8);
    const lowerSearch = searchTerm.toLowerCase();
    return searchableEmployees
      .filter((emp) => 
        emp.user.toLowerCase().includes(lowerSearch) || 
        (emp.department || "").toLowerCase().includes(lowerSearch)
      )
      .slice(0, 8);
  }, [searchableEmployees, searchTerm]);

  // Cấu hình đơn giá bản quyền
  const [winPrice, setWinPrice] = useState<number>(() => {
    const stored = localStorage.getItem("license-win-price");
    return stored ? parseInt(stored) : 3000000;
  });
  const [officePrice, setOfficePrice] = useState<number>(() => {
    const stored = localStorage.getItem("license-office-price");
    return stored ? parseInt(stored) : 3000000;
  });
  const [officeFamilyPrice, setOfficeFamilyPrice] = useState<number>(() => {
    const stored = localStorage.getItem("license-office-family-price");
    return stored ? parseInt(stored) : 1800000;
  });
  const [officeSharedUsersCount, setOfficeSharedUsersCount] = useState<number>(() => {
    const stored = localStorage.getItem("license-office-shared-users-count");
    return stored ? parseInt(stored) : 6;
  });
  const [useSharedOffice, setUseSharedOffice] = useState<boolean>(() => {
    const stored = localStorage.getItem("license-use-shared-office");
    return stored ? stored === "true" : true;
  });

  useEffect(() => {
    localStorage.setItem("license-win-price", winPrice.toString());
  }, [winPrice]);

  useEffect(() => {
    localStorage.setItem("license-office-price", officePrice.toString());
  }, [officePrice]);

  useEffect(() => {
    localStorage.setItem("license-office-family-price", officeFamilyPrice.toString());
  }, [officeFamilyPrice]);

  useEffect(() => {
    localStorage.setItem("license-office-shared-users-count", officeSharedUsersCount.toString());
  }, [officeSharedUsersCount]);

  useEffect(() => {
    localStorage.setItem("license-use-shared-office", useSharedOffice.toString());
  }, [useSharedOffice]);

  // State độ rộng cột cho bảng báo cáo vi phạm (Audit)
  const [auditColWidths, setAuditColWidths] = useState({
    stt: 50,
    employee: 160,
    device: 130,
    windows: 150,
    office: 140,
    evidence: 200,
    classification: 130,
    actionPlan: 260,
    cost: 110,
    recommendation: 250,
  });

  // State độ rộng cột cho bảng chính (Main checklist)
  const [mainColWidths, setMainColWidths] = useState({
    stt: 50,
    employee: 170,
    device: 140,
    windows: 160,
    office: 160,
    cost: 110,
    date: 95,
    notes: 220,
    actions: 90
  });

  // Xử lý kéo thả thay đổi kích thước cột bảng Audit
  const handleAuditColResize = (e: React.MouseEvent, columnKey: keyof typeof auditColWidths) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = auditColWidths[columnKey];

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      setAuditColWidths((prev) => ({
        ...prev,
        [columnKey]: Math.max(50, startWidth + deltaX),
      }));
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  // Xử lý kéo thả thay đổi kích thước cột bảng chính
  const handleMainColResize = (e: React.MouseEvent, columnKey: keyof typeof mainColWidths) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = mainColWidths[columnKey];

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      setMainColWidths((prev) => ({
        ...prev,
        [columnKey]: Math.max(50, startWidth + deltaX),
      }));
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setThemeConfig(customEvent.detail);
      }
    };
    window.addEventListener("bod-theme-changed", handleThemeChange);
    return () =>
      window.removeEventListener("bod-theme-changed", handleThemeChange);
  }, []);

  const radii: Record<string, string> = {
    "Sắc cạnh": "0px",
    "Hơi bo": "6px",
    "Mặc định": "12px",
    "Bo nhiều": "24px",
  };

  const colors: Record<string, { primary: string }> = {
    "Đỏ Kiên Thành Tín": { primary: "0 100% 31%" },
    "Xám tối giản": { primary: "215 25% 27%" },
    "Xanh lam": { primary: "220 79% 15%" },
    "Xanh lục bảo": { primary: "161 94% 20%" },
    "Xanh chàm": { primary: "243 75% 30%" },
  };

  const themeRadius = radii[themeConfig.borderRadius] || radii["Mặc định"];
  const colorScheme = colors[themeConfig.primaryColor] || colors["Đỏ Kiên Thành Tín"];
  const printTheme = getPrintTheme(themeConfig.fontFamily);

  // Lấy danh sách phòng ban
  const departments = useMemo(() => {
    const depts = new Set<string>();
    data.forEach((r) => {
      if (r.department) depts.add(r.department);
    });
    return Array.from(depts);
  }, [data]);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      // Tách tên sạch để đối chiếu bảng employees
      const cleanName = item.user.split("(")[0].trim().toLowerCase();
      const matchedEmployee = employees.find(
        (emp) => {
          const empName = emp.full_name.toLowerCase();
          return empName === cleanName || cleanName.includes(empName) || empName.includes(cleanName);
        }
      );

      const empEmail = matchedEmployee?.email || "";
      const empPhone = matchedEmployee?.phone || "";

      const searchLower = searchTerm.toLowerCase();
      const matchSearch =
        searchTerm === "" ||
        item.user.toLowerCase().includes(searchLower) ||
        (item.hostname || "").toLowerCase().includes(searchLower) ||
        item.department.toLowerCase().includes(searchLower) ||
        (item.notes || "").toLowerCase().includes(searchLower) ||
        empEmail.toLowerCase().includes(searchLower) ||
        empPhone.toLowerCase().includes(searchLower);
      
      const matchDept = deptFilter === "all" || item.department === deptFilter;
      
      let matchStatus = true;
      if (statusFilter !== "all") {
        const winNorm = normalizeStatusText(item.winStatus);
        const officeNorm = normalizeStatusText(item.officeStatus);
        const officeInstNorm = normalizeStatusText(item.officeInstalled);

        const isOfficeInstalled = officeInstNorm === "co" || Boolean(item.officeVersion && item.officeVersion.trim() !== "");
        const isOfficeGenuine = officeNorm.includes("genuine") || officeNorm.includes("chinh hang") || officeNorm.includes("licensed") || officeNorm.includes("m365");
        const isOfficeNonCompliant = isOfficeInstalled && !isOfficeGenuine;

        if (statusFilter === "genuine") {
          matchStatus =
            (winNorm.includes("genuine") || winNorm.includes("chinh hang") || winNorm.includes("licensed")) &&
            (isOfficeGenuine || officeNorm.includes("khong cai") || officeInstNorm === "khong");
        } else if (statusFilter === "crack") {
          matchStatus =
            winNorm.includes("crack") || winNorm.includes("vi pham") ||
            officeNorm.includes("crack") || officeNorm.includes("vi pham");
        } else if (statusFilter === "unlicensed") {
          matchStatus =
            winNorm.includes("chua kich hoat") ||
            officeNorm.includes("chua kich hoat") ||
            winNorm.includes("unlicensed") ||
            officeNorm.includes("unlicensed") ||
            (isOfficeInstalled && !officeNorm.includes("crack") && !officeNorm.includes("vi pham") && !isOfficeGenuine);
        } else if (statusFilter === "need-purchase") {
          matchStatus =
            winNorm.includes("crack") || winNorm.includes("vi pham") || winNorm.includes("chua kich hoat") || winNorm.includes("can kiem tra") ||
            officeNorm.includes("crack") || officeNorm.includes("vi pham") || officeNorm.includes("chua kich hoat") || officeNorm.includes("can kiem tra") ||
            isOfficeNonCompliant;
        } else if (statusFilter === "win-crack") {
          matchStatus =
            winNorm.includes("crack") || winNorm.includes("vi pham") || winNorm.includes("chua kich hoat") || winNorm.includes("can kiem tra");
        } else if (statusFilter === "office-crack") {
          matchStatus =
            officeNorm.includes("crack") || officeNorm.includes("vi pham") || officeNorm.includes("chua kich hoat") || officeNorm.includes("can kiem tra") ||
            isOfficeNonCompliant;
        } else if (statusFilter === "checked") {
          matchStatus =
            (winNorm !== "" && winNorm !== "chua kiem tra") ||
            (officeNorm !== "" && officeNorm !== "chua kiem tra") ||
            Boolean(item.checkDate && item.checkDate.trim() !== "") ||
            Boolean(item.checker && item.checker.trim() !== "") ||
            Boolean(item.crackTools && item.crackTools.trim() !== "");
        } else if (statusFilter === "unchecked") {
          matchStatus =
            (winNorm === "" || winNorm === "chua kiem tra") &&
            (officeNorm === "" || officeNorm === "chua kiem tra") &&
            (!item.checkDate || item.checkDate.trim() === "") &&
            (!item.checker || item.checker.trim() === "");
        }
      }

      return matchSearch && matchDept && matchStatus;
    });
  }, [data, searchTerm, deptFilter, statusFilter, employees]);

  const pageSize = useMemo(() => {
    if (pageSizeSelect === "all") return Math.max(filteredData ? filteredData.length : 1, 1);
    const parsed = parseInt(pageSizeSelect, 10);
    return isNaN(parsed) ? 10 : parsed;
  }, [pageSizeSelect, filteredData]);

  const handleMainSort = (key: keyof LicenseRecord) => {
    setMainSort((prev) => {
      if (prev.key === key) {
        return { key, order: prev.order === "asc" ? "desc" : "asc" };
      }
      return { key, order: "asc" };
    });
  };

  const handleAuditSort = (key: keyof LicenseRecord) => {
    setAuditSort((prev) => {
      if (prev.key === key) {
        return { key, order: prev.order === "asc" ? "desc" : "asc" };
      }
      return { key, order: "asc" };
    });
  };

  const renderSortIcon = (key: keyof LicenseRecord, currentSort: { key: keyof LicenseRecord | null; order: "asc" | "desc" }) => {
    if (currentSort.key !== key) {
      return <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-40 group-hover:opacity-100 transition-opacity ml-1.5 shrink-0" />;
    }
    return currentSort.order === "asc" ? (
      <ArrowUp className="w-3 h-3 text-slate-900 ml-1.5 shrink-0 font-semibold" />
    ) : (
      <ArrowDown className="w-3 h-3 text-slate-900 ml-1.5 shrink-0 font-semibold" />
    );
  };

  const sortedFilteredData = useMemo(() => {
    if (!mainSort.key) return filteredData;
    return [...filteredData].sort((a, b) => {
      let aVal = a[mainSort.key!];
      let bVal = b[mainSort.key!];
      if (aVal === undefined || aVal === null) aVal = "";
      if (bVal === undefined || bVal === null) bVal = "";

      if (typeof aVal === "number" && typeof bVal === "number") {
        return mainSort.order === "asc" ? aVal - bVal : bVal - aVal;
      }

      return mainSort.order === "asc"
        ? String(aVal).localeCompare(String(bVal), "vi", { numeric: true, sensitivity: "base" })
        : String(bVal).localeCompare(String(aVal), "vi", { numeric: true, sensitivity: "base" });
    });
  }, [filteredData, mainSort]);

  const auditStats = useMemo(() => {
    return calculateAuditStats(data, {
      winPrice,
      officePrice,
      officeFamilyPrice,
      useSharedOffice,
      officeSharedUsersCount,
    });
  }, [data, winPrice, officePrice, officeFamilyPrice, useSharedOffice, officeSharedUsersCount]);

  const sortedAuditData = useMemo(() => {
    const analyzedRecords = data
      .filter((r) => !r.user.startsWith("(Ví dụ)") && r.winStatus !== "Chưa kiểm tra")
      .map((r) => analyzeLicenseRecord(r, { winPrice, officePrice, officeFamilyPrice, useSharedOffice, officeSharedUsersCount }));

    if (!auditSort.key) return analyzedRecords;
    return [...analyzedRecords].sort((a, b) => {
      let aVal = (a as any)[auditSort.key!];
      let bVal = (b as any)[auditSort.key!];
      if (aVal === undefined || aVal === null) aVal = "";
      if (bVal === undefined || bVal === null) bVal = "";

      if (typeof aVal === "number" && typeof bVal === "number") {
        return auditSort.order === "asc" ? aVal - bVal : bVal - aVal;
      }

      return auditSort.order === "asc"
        ? String(aVal).localeCompare(String(bVal), "vi", { numeric: true, sensitivity: "base" })
        : String(bVal).localeCompare(String(aVal), "vi", { numeric: true, sensitivity: "base" });
    });
  }, [data, auditSort, winPrice, officePrice, officeFamilyPrice, useSharedOffice, officeSharedUsersCount]);

  // Phân trang
  const paginatedData = useMemo(() => {
    if (pageSizeSelect === "all") {
      return sortedFilteredData;
    }
    const startIndex = (currentPage - 1) * pageSize;
    return sortedFilteredData.slice(startIndex, startIndex + pageSize);
  }, [sortedFilteredData, currentPage, pageSize, pageSizeSelect]);

  const totalPages = pageSizeSelect === "all" ? 1 : Math.ceil(filteredData.length / pageSize);

  // Quản lý chọn hàng loạt & Xóa dữ liệu bảng
const getRowKey = (row: LicenseRecord, idx: number) => {
    if (row.hostname && row.hostname.trim() !== "") {
      return `${row.hostname}__${row.user || ""}`;
    }
    return `idx_${idx}__${row.user || ""}`;
  };

  const isAllSelected = useMemo(() => {
    if (!paginatedData || paginatedData.length === 0) return false;
    return paginatedData.every((row) => selectedRowKeys.has(getRowKey(row, data.indexOf(row))));
  }, [paginatedData, selectedRowKeys, data]);

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedRowKeys((prev) => {
        const next = new Set(prev);
        paginatedData.forEach((row) => next.delete(getRowKey(row, data.indexOf(row))));
        return next;
      });
    } else {
      setSelectedRowKeys((prev) => {
        const next = new Set(prev);
        paginatedData.forEach((row) => next.add(getRowKey(row, data.indexOf(row))));
        return next;
      });
    }
  };

  const handleToggleSelectRow = (row: LicenseRecord, idx: number) => {
    const key = getRowKey(row, idx);
    setSelectedRowKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  // Hàm xóa triệt để thiết bị và cấp phát tài nguyên khỏi CSDL Supabase
  const deleteAssetsFromDatabase = async (records: LicenseRecord[]) => {
    try {
      if (!records || records.length === 0) return;

      const directAssetIds = records
        .map((r) => r.assetId)
        .filter((id): id is string => Boolean(id && id.trim() !== ""));

      const hostnames = records
        .map((r) => (r.hostname || "").trim())
        .filter((h) => h !== "");

      const serials = records
        .map((r) => (r.serialNumber || "").trim())
        .filter((s) => s !== "");

      const targetAssetIds = new Set<string>(directAssetIds);

      // Tra cứu thêm asset id trong Supabase theo hostname và serial nếu chưa có assetId
      if (hostnames.length > 0) {
        const { data: matchedHostAssets } = await supabase
          .from("assets")
          .select("id, hostname")
          .in("hostname", hostnames);
        if (matchedHostAssets) {
          matchedHostAssets.forEach((a) => targetAssetIds.add(a.id));
        }
      }

      if (serials.length > 0) {
        const { data: matchedSerialAssets } = await supabase
          .from("assets")
          .select("id, serial_number")
          .in("serial_number", serials);
        if (matchedSerialAssets) {
          matchedSerialAssets.forEach((a) => targetAssetIds.add(a.id));
        }
      }

      const idList = Array.from(targetAssetIds);

      if (idList.length > 0) {
        // 1. Xóa trong bảng user_resources trước để tránh ràng buộc khóa ngoại
        await supabase
          .from("user_resources")
          .delete()
          .in("related_asset_id", idList);
        await supabase
          .from("user_resources")
          .delete()
          .in("asset_id", idList);

        // 2. Xóa trong bảng assets
        const { error: delError } = await supabase
          .from("assets")
          .delete()
          .in("id", idList);

        if (delError) {
          console.error("Lỗi xóa assets theo id:", delError.message);
        } else {
          console.log(`[LicenseSync] Đã xóa thành công ${idList.length} thiết bị khỏi CSDL Supabase.`);
        }
      }

      // 3. Xóa bổ sung theo hostname trực tiếp phòng trường hợp có bản ghi trùng hostname
      if (hostnames.length > 0) {
        await supabase.from("assets").delete().in("hostname", hostnames);
      }
    } catch (err: any) {
      console.error("Lỗi xóa assets khỏi CSDL Supabase:", err);
    }
  };

  // Xóa 1 dòng thiết bị đơn lẻ khỏi CSDL và giao diện
  const handleDeleteRow = async (row: LicenseRecord) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa hoàn toàn thiết bị ${row.hostname || "(chưa rõ)"} của nhân viên ${row.user} khỏi danh sách và CSDL Supabase?`)) return;

    await deleteAssetsFromDatabase([row]);

    setData((prev) => {
      const remaining = prev.filter((r) => r !== row && (r.hostname !== row.hostname || r.user !== row.user));
      localStorage.setItem("license-management-data", JSON.stringify(remaining));
      return remaining;
    });

    toast({
      title: "Đã xóa thành công!",
      description: `Đã xóa thiết bị ${row.hostname || row.user} khỏi danh sách và CSDL Supabase.`,
    });
  };

  // Xóa các dòng đã chọn (Xóa hàng loạt khỏi CSDL và giao diện)
  const handleDeleteSelected = async () => {
    if (selectedRowKeys.size === 0) return;
    if (!confirm(`Bạn có chắc chắn muốn xóa ${selectedRowKeys.size} máy tính đã chọn khỏi danh sách và CSDL Supabase?`)) return;

    const selectedRows = data.filter((row, idx) => selectedRowKeys.has(getRowKey(row, idx)));
    const count = selectedRows.length;

    await deleteAssetsFromDatabase(selectedRows);

    setData((prev) => {
      const remaining = prev.filter((row, idx) => !selectedRowKeys.has(getRowKey(row, idx)));
      localStorage.setItem("license-management-data", JSON.stringify(remaining));
      return remaining;
    });

    setSelectedRowKeys(new Set());
    toast({
      title: "Đã xóa hàng loạt thành công!",
      description: `Đã loại bỏ ${count} máy tính khỏi danh sách và CSDL Supabase.`,
    });
  };

  // Dọn dẹp các dòng trống (nhân viên chưa có máy tính) trong cả bảng và CSDL Supabase
  const handleCleanEmptyRows = async () => {
    // 1. Lọc các dòng trong state không có hostname hoặc chưa kiểm tra
    const emptyRecords = data.filter(
      (r) => (!r.hostname || r.hostname.trim() === "") && (r.winStatus === "Chưa kiểm tra" || !r.winStatus)
    );

    // 2. Tra cứu trong Supabase các asset rỗng (mã HW-COMP- hoặc không có hostname và category COMPUTER)
    const { data: dbEmptyAssets } = await supabase
      .from("assets")
      .select("id, asset_code, hostname, notes")
      .or("asset_code.like.HW-COMP-%,and(hostname.is.null,category.eq.COMPUTER),and(hostname.eq.'',category.eq.COMPUTER)");

    const totalEmptyCount = Math.max(emptyRecords.length, dbEmptyAssets?.length || 0);

    if (totalEmptyCount === 0) {
      toast({
        title: "Không có dòng trống",
        description: "Danh sách hiện tại không có nhân viên nào bị trống máy tính.",
      });
      return;
    }

    if (!confirm(`Phát hiện ${totalEmptyCount} dòng/bản ghi chưa có máy tính thực tế (không có Hostname). Bạn có muốn dọn sạch hoàn toàn khỏi bảng và CSDL Supabase?`)) return;

    // Xóa từ CSDL Supabase
    if (dbEmptyAssets && dbEmptyAssets.length > 0) {
      const emptyIds = dbEmptyAssets.map((a) => a.id);
      await supabase.from("user_resources").delete().in("related_asset_id", emptyIds);
      await supabase.from("user_resources").delete().in("asset_id", emptyIds);
      await supabase.from("assets").delete().in("id", emptyIds);
    }
    await deleteAssetsFromDatabase(emptyRecords);

    setData((prev) => {
      const cleaned = prev.filter(
        (r) => Boolean(r.hostname && r.hostname.trim() !== "") && r.winStatus !== "Chưa kiểm tra"
      );
      localStorage.setItem("license-management-data", JSON.stringify(cleaned));
      return cleaned;
    });

    setSelectedRowKeys(new Set());
    toast({
      title: "Đã dọn dẹp thành công!",
      description: "Đã dọn sạch các dòng trống khỏi danh sách và CSDL Supabase. Khi bấm 'Đồng bộ từ CSDL' sẽ không bị lấy lại các dòng này.",
    });
  };

  // Xóa toàn bộ dữ liệu bảng và làm sạch CSDL Supabase để import mới từ file CSV
  const handleClearAllData = async () => {
    if (!confirm("CẢNH BÁO: Bạn có chắc chắn muốn xóa TOÀN BỘ dữ liệu máy tính trong bảng và CSDL Supabase để chuẩn bị Import mới hoàn toàn từ file CSV?")) return;

    try {
      // 1. Xóa toàn bộ asset theo danh sách data hiện tại
      await deleteAssetsFromDatabase(data);

      // 2. Quét dọn toàn bộ assets là máy tính trong Supabase
      const { data: compAssets } = await supabase
        .from("assets")
        .select("id")
        .or("category.eq.COMPUTER,asset_code.like.HW-%");

      if (compAssets && compAssets.length > 0) {
        const ids = compAssets.map((c) => c.id);
        await supabase.from("user_resources").delete().in("related_asset_id", ids);
        await supabase.from("user_resources").delete().in("asset_id", ids);
        await supabase.from("assets").delete().in("id", ids);
      }

      setData([]);
      localStorage.setItem("license-management-data", "[]");
      setSelectedRowKeys(new Set());

      toast({
        title: "Đã làm trống toàn bộ dữ liệu!",
        description: "Toàn bộ máy tính đã được xóa sạch khỏi CSDL Supabase. Bạn có thể Import file CSV mới.",
      });
    } catch (err: any) {
      console.error("Lỗi làm sạch toàn bộ CSDL:", err);
      toast({
        title: "Lỗi làm sạch",
        description: err.message || "Không thể làm sạch toàn bộ CSDL.",
        variant: "destructive",
      });
    }
  };


  const auditPageSize = useMemo(() => {
    if (auditPageSizeSelect === "all") return Math.max(sortedAuditData.length, 1);
    const parsed = parseInt(auditPageSizeSelect, 10);
    return isNaN(parsed) ? 10 : parsed;
  }, [auditPageSizeSelect, sortedAuditData.length]);

  useEffect(() => {
    setCurrentPage(1);
    setAuditPage(1);
  }, [searchTerm, deptFilter, statusFilter]);

  // Thống kê số liệu (Tính động theo bộ lọc & tìm kiếm hiện tại)
  const stats = useMemo(() => {
    const recordsToCount = filteredData.filter((r) => !r.user.startsWith("(Ví dụ)"));
    const total = recordsToCount.length;
    let checked = 0;
    
    let winGenuine = 0;
    let winCrack = 0;
    let winUnlicensed = 0;
    let winManual = 0;
    let winUnchecked = 0;

    let officeGenuine = 0;
    let officeCrack = 0;
    let officeUnlicensed = 0;
    let officeManual = 0;
    let officeNotInstalled = 0;

    let purchaseDevicesCount = 0;
    
    // Bộ đếm chi tiết cho thiết bị cần mua bản quyền
    let purchaseCrackCount = 0;
    let purchaseUnlicensedCount = 0;
    let purchaseManualCount = 0;

    let totalNeedWin = 0;
    let totalNeedOffice = 0;

    let totalNeedWinCrack = 0;
    let totalNeedWinUnlicensed = 0;
    let totalNeedWinManual = 0;

    let totalNeedOfficeCrack = 0;
    let totalNeedOfficeUnlicensed = 0;
    let totalNeedOfficeManual = 0;

    let oemReusableCount = 0;

    recordsToCount.forEach((r) => {
      const analyzed = analyzeLicenseRecord(r, {
        winPrice,
        officePrice,
        officeFamilyPrice,
        useSharedOffice,
        officeSharedUsersCount,
      });

      if (!analyzed.isChecked) {
        winUnchecked++;
        return;
      }

      checked++;

      // Windows
      if (analyzed.isWinGenuine) {
        winGenuine++;
      } else if (analyzed.isWinCrack || analyzed.isWinWrongEdition) {
        winCrack++;
      } else if (analyzed.isWinUnlicensed) {
        winUnlicensed++;
      } else if (analyzed.isWinManual) {
        winManual++;
      } else {
        winUnchecked++;
      }

      // Office
      if (analyzed.isOfficeNotInstalled) {
        officeNotInstalled++;
      } else if (analyzed.isOfficeGenuine) {
        officeGenuine++;
      } else if (analyzed.isOfficeCrack) {
        officeCrack++;
      } else if (analyzed.isOfficeUnlicensed) {
        officeUnlicensed++;
      } else if (analyzed.isOfficeManual) {
        officeManual++;
      }

      if (analyzed.canReuseOemBios) {
        oemReusableCount++;
      }

      // Phân tích nhu cầu trang bị Windows
      const needWin = analyzed.isWinCrack || analyzed.isWinWrongEdition || analyzed.isWinUnlicensed || analyzed.isWinManual;
      // Phân tích nhu cầu trang bị Office
      const needOffice = analyzed.isOfficeCrack || analyzed.isOfficeUnlicensed || analyzed.isOfficeManual;

      if (needWin) {
        totalNeedWin++;
        if (analyzed.isWinCrack || analyzed.isWinWrongEdition) totalNeedWinCrack++;
        else if (analyzed.isWinUnlicensed) totalNeedWinUnlicensed++;
        else if (analyzed.isWinManual) totalNeedWinManual++;
      }

      if (needOffice) {
        totalNeedOffice++;
        if (analyzed.isOfficeCrack) totalNeedOfficeCrack++;
        else if (analyzed.isOfficeUnlicensed) totalNeedOfficeUnlicensed++;
        else if (analyzed.isOfficeManual) totalNeedOfficeManual++;
      }

      if (needWin || needOffice) {
        purchaseDevicesCount++;
        if (analyzed.isWinCrack || analyzed.isWinWrongEdition || analyzed.isOfficeCrack) {
          purchaseCrackCount++;
        } else if (analyzed.isWinUnlicensed || analyzed.isOfficeUnlicensed) {
          purchaseUnlicensedCount++;
        } else if (analyzed.isWinManual || analyzed.isOfficeManual) {
          purchaseManualCount++;
        }
      }
    });

    const needBuyWinCount = Math.max(0, (totalNeedWinCrack + totalNeedWinUnlicensed) - oemReusableCount);
    const winCost = needBuyWinCount * winPrice;
    const perMachineOfficeCost = useSharedOffice
      ? Math.round(officeFamilyPrice / officeSharedUsersCount)
      : officePrice;
    const officeCost = (totalNeedOfficeCrack + totalNeedOfficeUnlicensed) * perMachineOfficeCost;
    const cost = winCost + officeCost;

    return {
      total,
      checked,
      winGenuine,
      winCrack,
      winUnlicensed,
      winManual,
      winUnchecked,
      officeGenuine,
      officeCrack,
      officeUnlicensed,
      officeManual,
      officeNotInstalled,
      cost,
      winCost,
      officeCost,
      perMachineOfficeCost,
      needBuyWinCount,
      purchaseDevicesCount,
      totalNeedWin,
      totalNeedOffice,
      purchaseCrackCount,
      purchaseUnlicensedCount,
      purchaseManualCount,
      totalNeedWinCrack,
      totalNeedWinUnlicensed,
      totalNeedWinManual,
      totalNeedOfficeCrack,
      totalNeedOfficeUnlicensed,
      totalNeedOfficeManual,
      useSharedOffice,
      officeSharedUsersCount,
      officeFamilyPrice,
    };
  }, [filteredData, winPrice, officePrice, officeFamilyPrice, useSharedOffice, officeSharedUsersCount]);

  // Render Badge Trạng thái
  const renderLicenseBadge = (status: string) => {
    const s = normalizeStatusText(status);
    if (s.includes("genuine") || s.includes("chinh hang") || s.includes("licensed")) {
      return (
        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200/60 hover:bg-emerald-100 gap-1 text-[10px]" variant="outline">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          Chính hãng
        </Badge>
      );
    }
    if (s.includes("crack") || s.includes("vi pham")) {
      return (
        <Badge className="bg-red-50 text-red-700 border-red-200/60 hover:bg-red-100 gap-1 text-[10px]" variant="outline">
          <XCircle className="w-3 h-3 text-red-600" />
          Vi phạm (Crack)
        </Badge>
      );
    }
    if (s.includes("chua kich hoat") || s.includes("unlicensed") || s.includes("expired") || s.includes("grace")) {
      return (
        <Badge className="bg-amber-50 text-amber-700 border-amber-200/60 hover:bg-amber-100 gap-1 text-[10px]" variant="outline">
          <AlertTriangle className="w-3 h-3 text-amber-600" />
          Chưa kích hoạt
        </Badge>
      );
    }
    if (s.includes("can kiem tra") || s.includes("nghi van")) {
      return (
        <Badge className="bg-orange-50 text-orange-700 border-orange-200/60 hover:bg-orange-100 gap-1 text-[10px]" variant="outline">
          <Info className="w-3 h-3 text-orange-600" />
          Cần kiểm tra
        </Badge>
      );
    }
    if (s.includes("khong cai") || s.includes("khong co")) {
      return (
        <Badge className="bg-slate-100 text-slate-400 border-none text-[10px] font-normal" variant="outline">
          Không cài Office
        </Badge>
      );
    }
    return (
      <Badge className="bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 gap-1 text-[10px]" variant="outline">
        <HelpCircle className="w-3 h-3 text-slate-400" />
        Chưa kiểm tra
      </Badge>
    );
  };

  // Render thông tin thiết bị kèm theo link tra cứu specs của hãng
  const renderDeviceCell = (row: LicenseRecord) => {
    if (!row.hostname) {
      return <span className="text-slate-400 italic">Chưa kiểm tra</span>;
    }

    const modelLower = (row.model || "").toLowerCase();
    const serial = (row.serialNumber || "").trim();
    let specUrl = "";

    if (serial) {
      if (modelLower.includes("dell")) {
        specUrl = `https://www.dell.com/support/home/product-support/servicetag/${serial}/overview`;
      } else if (modelLower.includes("hp")) {
        specUrl = `https://partsurfer.hp.com/Search.aspx?SearchText=${serial}`;
      } else if (modelLower.includes("lenovo")) {
        specUrl = `https://pcsupport.lenovo.com/us/en/products/search?query=${serial}`;
      } else if (modelLower.includes("acer")) {
        specUrl = `https://www.acer.com/vn-vi/support/warranty`;
      }
    }

    return (
      <div className="space-y-0.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-slate-800 text-xs font-mono">{row.hostname}</span>
          <Badge className="bg-slate-100 text-slate-600 border-none hover:bg-slate-100 text-[9px] h-3.5 py-0 px-1 font-normal font-sans">
            {row.deviceType || "Laptop"}
          </Badge>
        </div>
        {row.model && (
          <p className="text-[10px] text-slate-500 line-clamp-1" title={row.model}>
            {row.model}
          </p>
        )}
        {serial && (
          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-[10px] text-slate-400 font-mono">S/N:</span>
            {specUrl ? (
              <a 
                href={specUrl} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-[10px] font-mono text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-0.5 font-medium"
                title="Bấm để truy cập trang tra cứu bảo hành/cấu hình của hãng"
              >
                {serial}
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ) : (
              <span className="text-[10px] font-mono text-slate-600">{serial}</span>
            )}
            <button
              onClick={() => {
                navigator.clipboard.writeText(serial);
                toast({
                  title: "Đã sao chép S/N!",
                  description: `Đã copy số Serial: ${serial}`,
                });
              }}
              className="p-0.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-50 transition-colors"
              title="Sao chép số Serial"
            >
              <Copy className="w-2.5 h-2.5" />
            </button>
          </div>
        )}
      </div>
    );
  };

  // Copy command helpers
  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    toast({
      title: "Đã sao chép!",
      description: "Đã copy câu lệnh vào Clipboard.",
    });
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Sao chép lệnh
  const standardizeCsvKeys = (csvMap: Record<string, string>): Record<string, string> => {
    const result: Record<string, string> = {};
    const normalize = (str: string) => {
      return str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9]/g, "");
    };

    const entries = Object.entries(csvMap);

    // 🛡️ PHƯƠNG PHÁP PHÒNG THỦ CỘT (POSITION-BASED MAPPING):
    // Nếu tệp tin có đúng 19 cột (định dạng tệp Kết quả bản quyền) hoặc 18 cột (định dạng tệp Chi tiết kỹ thuật),
    // ta gán trực tiếp theo vị trí index để miễn dịch 100% với lỗi font chữ/BOM/mã hóa ký tự của Excel/Windows.
    if (entries.length === 19) {
      result["Tên máy (Hostname)"] = entries[1][1];
      result["Hostname"] = entries[1][1];
      result["Loại thiết bị"] = entries[2][1];
      result["Người sử dụng"] = entries[3][1];
      result["Phòng ban"] = entries[4][1];
      result["Hệ điều hành (Windows)"] = entries[5][1];
      result["Phiên bản Windows"] = entries[6][1];
      result["Trạng thái bản quyền Windows"] = entries[7][1];
      result["Product Key Windows (nếu có)"] = entries[8][1];
      result["Office đã cài"] = entries[9][1];
      result["Phiên bản Office"] = entries[10][1];
      result["Trạng thái bản quyền Office"] = entries[11][1];
      result["Product Key Office (nếu có)"] = entries[12][1];
      result["Ngày kiểm tra"] = entries[13][1];
      result["Người kiểm tra"] = entries[14][1];
      result["Cần mua bản quyền?"] = entries[15][1];
      result["Ước tính chi phí (VNĐ)"] = entries[16][1];
      result["Cần kiểm tra lại?"] = entries[17][1];
      result["Ghi chú"] = entries[18][1];
      result["Ghi chu"] = entries[18][1];
      return result;
    } else if (entries.length === 18) {
      result["Hostname"] = entries[0][1];
      result["Tên máy (Hostname)"] = entries[0][1];
      result["Model"] = entries[1][1];
      result["PC tự lắp ráp?"] = entries[2][1];
      result["Serial Number"] = entries[3][1];
      result["CPU"] = entries[4][1];
      result["RAM GB"] = entries[5][1];
      result["Ổ đĩa"] = entries[6][1];
      result["GPU"] = entries[7][1];
      result["Windows Build"] = entries[8][1];
      result["Windows Channel"] = entries[9][1];
      result["Windows KMS machine name"] = entries[10][1];
      result["Office Channel"] = entries[11][1];
      result["Office - chi tiết từng sản phẩm"] = entries[12][1];
      result["Office KMS machine name"] = entries[13][1];
      result["OEM Key có trong firmware"] = entries[14][1];
      result["Đối chiếu OEM key vs Windows đang chạy"] = entries[15][1];
      result["Công cụ crack phát hiện (chi tiết)"] = entries[16][1];
      result["Scheduled Task nghi ngờ (chi tiết)"] = entries[17][1];
      return result;
    }

    // Fallback về so khớp theo tên (dành cho các file tùy biến khác)
    Object.entries(csvMap).forEach(([key, val]) => {
      const normKey = normalize(key);
      const lowerKey = key.toLowerCase();
      
      const isHostname = normKey.includes("tenmay") || normKey.includes("hostname") || lowerKey.includes("hostname") || lowerKey.includes("tãªn mã¡y") || lowerKey.includes("ten may");
      const isDeviceType = normKey.includes("loaithietbi") || lowerKey.includes("loáº¡i thiáº¿t") || lowerKey.includes("loai thiet bi");
      const isUser = normKey.includes("nguoisudung") || normKey === "username" || lowerKey.includes("username") || lowerKey.includes("ngæ°á»­ sá»­") || lowerKey.includes("nguoi su dung") || lowerKey.includes("nguoisudung");
      const isDept = normKey.includes("phongban") || lowerKey.includes("phã²ng ban") || lowerKey.includes("phong ban");
      const isOS = normKey.includes("hedieuhanh") || normKey === "windows" || normKey === "window" || lowerKey.includes("há» ä‘iá»u") || lowerKey.includes("he dieu hanh");
      const isWinVersion = normKey.includes("phienbanwindows") || normKey === "windowsbuild" || lowerKey.includes("phiãªn báº£n windows") || lowerKey.includes("phien ban windows");
      
      const isWinStatus = normKey.includes("trangthaibanquyenwindows") || 
                          (lowerKey.includes("windows") && (lowerKey.includes("tráº¡ng") || lowerKey.includes("báº£n") || lowerKey.includes("trang") || lowerKey.includes("ban") || lowerKey.includes("quyen")));
      
      const isWinKey = normKey.includes("productkeywindows") || (lowerKey.includes("windows") && lowerKey.includes("key"));
      const isOfficeInstalled = normKey.includes("officedacai") || lowerKey.includes("office ä‘ã£ cã i") || lowerKey.includes("office da cai");
      const isOfficeVersion = normKey.includes("phienbanoffice") || normKey === "officeversionname" || lowerKey.includes("phiãªn báº£n office") || lowerKey.includes("phien ban office");
      
      const isOfficeStatus = normKey.includes("trangthaibanquyenoffice") || 
                             (lowerKey.includes("office") && (lowerKey.includes("tráº¡ng") || lowerKey.includes("báº£n") || lowerKey.includes("trang") || lowerKey.includes("ban") || lowerKey.includes("quyen")));
      
      const isOfficeKey = normKey.includes("productkeyoffice") || (lowerKey.includes("office") && lowerKey.includes("key"));
      const isCheckDate = normKey.includes("ngaykiemtra") || lowerKey.includes("ngã y kiá»m") || lowerKey.includes("ngay kiem tra");
      const isChecker = normKey.includes("nguoikiemtra") || lowerKey.includes("ngæ°á»›i kiá»m") || lowerKey.includes("nguoi kiem tra");
      const isNeedsPurchase = normKey.includes("canmuabanquyen") || lowerKey.includes("cáº§n mua") || lowerKey.includes("can mua");
      const isCost = normKey.includes("uoctinhchiphi") || lowerKey.includes("chi phã­") || lowerKey.includes("chi phi") || lowerKey.includes("chiphi");
      const isNeedsCheckAgain = normKey.includes("cankiemtralai") || lowerKey.includes("cáº§n kiá»m") || lowerKey.includes("can kiem tra");
      const isNotes = normKey.includes("ghichu") || lowerKey.includes("ghi chãº") || lowerKey.includes("ghi chu");

      if (isHostname) {
        result["Tên máy (Hostname)"] = val;
        result["Hostname"] = val;
      } else if (isDeviceType) {
        result["Loại thiết bị"] = val;
      } else if (isUser) {
        result["Người sử dụng"] = val;
      } else if (isDept) {
        result["Phòng ban"] = val;
      } else if (isOS) {
        result["Hệ điều hành (Windows)"] = val;
      } else if (isWinVersion) {
        result["Phiên bản Windows"] = val;
      } else if (isWinStatus) {
        result["Trạng thái bản quyền Windows"] = val;
      } else if (isWinKey) {
        result["Product Key Windows (nếu có)"] = val;
      } else if (isOfficeInstalled) {
        result["Office đã cài"] = val;
      } else if (isOfficeVersion) {
        result["Phiên bản Office"] = val;
      } else if (isOfficeStatus) {
        result["Trạng thái bản quyền Office"] = val;
      } else if (isOfficeKey) {
        result["Product Key Office (nếu có)"] = val;
      } else if (isCheckDate) {
        result["Ngày kiểm tra"] = val;
      } else if (isChecker) {
        result["Người kiểm tra"] = val;
      } else if (isNeedsPurchase) {
        result["Cần mua bản quyền?"] = val;
      } else if (isCost) {
        result["Ước tính chi phí (VNĐ)"] = val;
      } else if (isNeedsCheckAgain) {
        result["Cần kiểm tra lại?"] = val;
      } else if (isNotes) {
        result["Ghi chú"] = val;
        result["Ghi chu"] = val;
      } else {
        result[key] = val;
      }
    });
    return result;
  };

    // Nhập file CSV và Auto-Detect loại file (Hỗ trợ nhập hàng loạt file)
  const handleAutoImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const parsedFiles: Array<{ type: "result" | "tech"; data: Record<string, string>; fileName: string }> = [];

    // Đọc bất đồng bộ tất cả các file
    const readPromises = fileArray.map((file) => {
      return new Promise<void>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const text = event.target?.result as string;
            if (!text) {
              resolve();
              return;
            }

            // Tự động nhận diện delimiter thông minh (Tab, chấm phẩy, hoặc phẩy)
            let delimiter = "";
            const firstLine = text.split("\n")[0] || "";
            if (firstLine.includes("\t")) {
              delimiter = "\t";
            } else if (firstLine.includes(";")) {
              delimiter = ";";
            } else if (firstLine.includes(",")) {
              delimiter = ",";
            }

            // Sử dụng thư viện PapaParse chuyên dụng để parse CSV chuẩn, tránh lỗi lệch cột
            const parseResult = Papa.parse(text, {
              skipEmptyLines: true,
              delimiter: delimiter || undefined,
            });
            const lines = parseResult.data as string[][];

            if (lines.length >= 2) {
              const headers = lines[0].map(h => h.trim());
              for (let r = 1; r < lines.length; r++) {
                const values = lines[r].map(v => (v !== undefined && v !== null ? String(v).trim() : ""));
                if (values.every(v => v === "")) continue;

                const csvMap: Record<string, string> = {};
                headers.forEach((h, index) => {
                  csvMap[h] = values[index] || "";
                });

                // Chuẩn hóa toàn bộ key để chống lỗi encoding font chữ tiếng Việt
                const standardizedMap = standardizeCsvKeys(csvMap);
                const stdHeaders = Object.keys(standardizedMap);

                let isResultFile = stdHeaders.includes("Trạng thái bản quyền Windows") || 
                                   stdHeaders.includes("Trang thai ban quyen Windows") || 
                                   stdHeaders.includes("Người sử dụng") ||
                                   stdHeaders.includes("Nguoi su dung");
                let isTechFile = stdHeaders.includes("OEM Key co trong firmware") || 
                                 stdHeaders.includes("OEM Key có trong firmware") ||
                                 stdHeaders.includes("Windows Channel") ||
                                 stdHeaders.includes("Windows Build") ||
                                 stdHeaders.includes("RAM GB");

                if (isResultFile) {
                  parsedFiles.push({ type: "result", data: standardizedMap, fileName: file.name });
                } else if (isTechFile) {
                  parsedFiles.push({ type: "tech", data: standardizedMap, fileName: file.name });
                } else if (standardizedMap["Hostname"] || standardizedMap["Tên máy (Hostname)"]) {
                  parsedFiles.push({ type: "result", data: standardizedMap, fileName: file.name });
                }
              }
            }
          } catch (err) {
            console.error("Lỗi đọc file:", file.name, err);
          }
          resolve();
        };
        reader.readAsText(file, "UTF-8");
      });
    });

    await Promise.all(readPromises);

    if (parsedFiles.length === 0) {
      toast({
        title: "Không có file hợp lệ",
        description: "Các file tải lên không đúng cấu trúc kết quả bản quyền hoặc kỹ thuật.",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }

    // Xử lý import hàng loạt: Sắp xếp kết quả (result) chạy trước, kỹ thuật (tech) chạy sau
    parsedFiles.sort((a, b) => {
      if (a.type === "result" && b.type === "tech") return -1;
      if (a.type === "tech" && b.type === "result") return 1;
      return 0;
    });

    let currentData = [...data];
    const unmapped: Array<{ type: "result" | "tech"; data: Record<string, string>; fileName: string }> = [];
    let successCount = 0;

    for (const item of parsedFiles) {
      if (item.type === "result") {
        const hostname = (item.data["Tên máy (Hostname)"] || item.data["Hostname"] || "").trim();
        const csvUser = (item.data["Người sử dụng"] || "").trim();
        const csvDept = (item.data["Phòng ban"] || "").trim();

        // 1. Tìm máy trong currentData theo Hostname
        let matchedIdx = currentData.findIndex(r => 
          hostname !== "" && (r.hostname || "").toLowerCase() === hostname.toLowerCase()
        );

        // 2. Tìm nhân viên đối chiếu từ CSDL nhân viên
        let matchedEmp = employees.find(e => 
          csvUser && cleanName(e.full_name) === cleanName(csvUser)
        );
        if (!matchedEmp && csvUser) {
          const cleanCsvU = cleanName(csvUser.split("\\").pop() || "");
          const genericUsers = ["admin", "administrator", "user", "pc", "client", "staff", "guest", "owner", "root", "desktop", "laptop", "workstation"];
          if (!genericUsers.includes(cleanCsvU)) {
            matchedEmp = employees.find(e => cleanName(e.full_name).includes(cleanCsvU) || cleanCsvU.includes(cleanName(e.full_name)));
          }
        }

        if (matchedIdx !== -1) {
          const record = currentData[matchedIdx];
          currentData[matchedIdx] = {
            ...record,
            hostname: hostname || record.hostname,
            deviceType: item.data["Loại thiết bị"] || record.deviceType || "Laptop",
            user: (record.user && !record.user.startsWith("(Chưa gán)") && record.user !== "")
              ? record.user
              : (matchedEmp ? matchedEmp.full_name : record.user || "(Chưa gán)"),
            department: (record.department && record.department !== "Kho IT") ? record.department : (matchedEmp ? (matchedEmp.department || csvDept) : (csvDept || record.department || "")),
            windows: item.data["Hệ điều hành (Windows)"] || record.windows,
            winVersion: item.data["Phiên bản Windows"] || record.winVersion,
            winStatus: item.data["Trạng thái bản quyền Windows"] || record.winStatus,
            winKey: item.data["Product Key Windows (nếu có)"] || record.winKey,
            officeInstalled: item.data["Office đã cài"] || record.officeInstalled,
            officeVersion: item.data["Phiên bản Office"] || record.officeVersion,
            officeStatus: item.data["Trạng thái bản quyền Office"] || record.officeStatus,
            officeKey: item.data["Product Key Office (nếu có)"] || record.officeKey,
            checkDate: item.data["Ngày kiểm tra"] || new Date().toISOString().split("T")[0],
            checker: item.data["Người kiểm tra"] || "Hệ thống (Import CSV)",
            needsPurchase: item.data["Cần mua bản quyền?"] || record.needsPurchase,
            estimatedCost: parseFloat(item.data["Ước tính chi phí (VNĐ)"]) || 0,
            notes: item.data["Ghi chú"] || record.notes,
            employeeId: matchedEmp?.id || record.employeeId,
          };
          await syncAssetSpecsWithDatabase(currentData[matchedIdx]);
          successCount++;
        } else {
          // Thêm máy tính mới trực tiếp vào bảng!
          const newRecord: LicenseRecord = {
            stt: currentData.length + 1,
            hostname: hostname,
            deviceType: item.data["Loại thiết bị"] || "Laptop",
            user: matchedEmp ? matchedEmp.full_name : "(Chưa gán)",
            department: matchedEmp ? (matchedEmp.department || csvDept) : (csvDept || ""),
            windows: item.data["Hệ điều hành (Windows)"] || "",
            winVersion: item.data["Phiên bản Windows"] || "",
            winStatus: item.data["Trạng thái bản quyền Windows"] || "Chưa kiểm tra",
            winKey: item.data["Product Key Windows (nếu có)"] || "",
            officeInstalled: item.data["Office đã cài"] || "",
            officeVersion: item.data["Phiên bản Office"] || "",
            officeStatus: item.data["Trạng thái bản quyền Office"] || "Chưa kiểm tra",
            officeKey: item.data["Product Key Office (nếu có)"] || "",
            checkDate: item.data["Ngày kiểm tra"] || new Date().toISOString().split("T")[0],
            checker: item.data["Người kiểm tra"] || "Hệ thống (Import CSV)",
            needsPurchase: item.data["Cần mua bản quyền?"] || "",
            estimatedCost: parseFloat(item.data["Ước tính chi phí (VNĐ)"]) || 0,
            notes: item.data["Ghi chú"] || "",
            employeeId: matchedEmp?.id,
          };
          currentData.push(newRecord);
          await syncAssetSpecsWithDatabase(newRecord);
          successCount++;
        }
      } else if (item.type === "tech") {
        const hostname = (item.data["Hostname"] || item.data["Tên máy (Hostname)"] || "").trim();
        const serialNumber = (item.data["Serial Number"] || "").trim();

        let matchedIdx = currentData.findIndex(r => 
          (hostname !== "" && (r.hostname || "").toLowerCase() === hostname.toLowerCase()) ||
          (serialNumber !== "" && (r.serialNumber || "") === serialNumber)
        );

        if (matchedIdx !== -1) {
          const record = currentData[matchedIdx];
          currentData[matchedIdx] = {
            ...record,
            hostname: hostname || record.hostname,
            model: item.data["Model"] || record.model,
            serialNumber: serialNumber || record.serialNumber,
            cpu: item.data["CPU"] || record.cpu,
            ram: item.data["RAM GB"] ? `${item.data["RAM GB"]} GB` : record.ram,
            disk: item.data["Ổ đĩa"] || item.data["O dia"] || record.disk,
            gpu: item.data["GPU"] || record.gpu,
            winVersion: item.data["Windows Build"] || record.winVersion,
            windowsChannel: item.data["Windows Channel"] || record.windowsChannel,
            officeChannel: item.data["Office Channel"] || record.officeChannel,
            oemKeyInFirmware: item.data["OEM Key có trong firmware"] || item.data["OEM Key co trong firmware"] || record.oemKeyInFirmware,
            reinstallVerification: item.data["Đối chiếu OEM key vs Windows đang chạy"] || item.data["Doi chieu OEM key vs Windows dang chay"] || record.reinstallVerification,
            crackTools: item.data["Công cụ crack phát hiện (chi tiết)"] || item.data["Cong cu crack phat hien (chi tiet)"] || record.crackTools,
            suspiciousTasks: item.data["Scheduled Task nghi ngờ (chi tiết)"] || item.data["Scheduled Task nghi ngo (chi tiet)"] || record.suspiciousTasks,
          };
          await syncAssetSpecsWithDatabase(currentData[matchedIdx]);
          successCount++;
        } else {
          // Thêm máy mới từ thông tin kỹ thuật
          const newRecord: LicenseRecord = {
            stt: currentData.length + 1,
            hostname: hostname,
            deviceType: (item.data["Model"] || "").toLowerCase().includes("pc") ? "PC" : "Laptop",
            user: "(Chưa gán)",
            department: "",
            windows: "",
            winVersion: item.data["Windows Build"] || "",
            winStatus: "Chưa kiểm tra",
            winKey: "",
            officeInstalled: "",
            officeVersion: "",
            officeStatus: "Chưa kiểm tra",
            officeKey: "",
            checkDate: new Date().toISOString().split("T")[0],
            checker: "Hệ thống (Import Tech CSV)",
            needsPurchase: "",
            estimatedCost: 0,
            notes: "",
            model: item.data["Model"] || "",
            serialNumber: serialNumber || "",
            cpu: item.data["CPU"] || "",
            ram: item.data["RAM GB"] ? `${item.data["RAM GB"]} GB` : "",
            disk: item.data["Ổ đĩa"] || item.data["O dia"] || "",
            gpu: item.data["GPU"] || "",
            windowsChannel: item.data["Windows Channel"] || "",
            officeChannel: item.data["Office Channel"] || "",
            oemKeyInFirmware: item.data["OEM Key có trong firmware"] || item.data["OEM Key co trong firmware"] || "",
            reinstallVerification: item.data["Đối chiếu OEM key vs Windows đang chạy"] || item.data["Doi chieu OEM key vs Windows dang chay"] || "",
            crackTools: item.data["Công cụ crack phát hiện (chi tiết)"] || item.data["Cong cu crack phat hien (chi tiet)"] || "",
            suspiciousTasks: item.data["Scheduled Task nghi ngờ (chi tiết)"] || item.data["Scheduled Task nghi ngo (chi tiet)"] || "",
          };
          currentData.push(newRecord);
          await syncAssetSpecsWithDatabase(newRecord);
          successCount++;
        }
      }
    }

    setData(currentData);
    localStorage.setItem("license-management-data", JSON.stringify(currentData));

    console.log("=== handleAutoImportCsv ===");
    console.log("parsedFiles:", parsedFiles.map(f => ({ name: f.fileName, type: f.type, hostname: f.data["Tên máy (Hostname)"] || f.data["Hostname"] })));
    console.log("unmapped:", unmapped.map(f => ({ name: f.fileName, type: f.type })));
    console.log("successCount:", successCount);

    if (successCount > 0) {
      toast({
        title: `Đã tự động nhập ${successCount} tệp!`,
        description: `Cập nhật thành công thông tin khớp Hostname của ${successCount} tệp CSV.`,
      });
    }

    if (unmapped.length > 0) {
      // Bắt đầu quy trình gán thủ công từ hàng đợi
      const first = unmapped[0];
      setPendingCsvData(first.data);
      setPendingCsvType(first.type);
      setManualImportQueue(unmapped.slice(1));
      setIsManualMappingOpen(true);
    } else if (successCount > 0) {
      toast({
        title: "Hoàn tất nhập dữ liệu",
        description: `Tất cả ${parsedFiles.length} file CSV đã được nhập thành công.`,
      });
    }

    e.target.value = ""; // Reset input
  };

  // Cập nhật thực tế kết quả bản quyền vào mảng (dành cho các tác vụ đơn lẻ)
  const updateEmployeeResultData = (index: number, csvData: Record<string, any>) => {
    const record = data[index];
    const updatedRecord = {
      ...record,
      hostname: csvData["Tên máy (Hostname)"] || record.hostname,
      deviceType: csvData["Loại thiết bị"] || record.deviceType || "Laptop",
      windows: csvData["Hệ điều hành (Windows)"] || record.windows,
      winVersion: csvData["Phiên bản Windows"] || record.winVersion,
      winStatus: csvData["Trạng thái bản quyền Windows"] || record.winStatus,
      winKey: csvData["Product Key Windows (nếu có)"] || record.winKey,
      officeInstalled: csvData["Office đã cài"] || record.officeInstalled,
      officeVersion: csvData["Phiên bản Office"] || record.officeVersion,
      officeStatus: csvData["Trạng thái bản quyền Office"] || record.officeStatus,
      officeKey: csvData["Product Key Office (nếu có)"] || record.officeKey,
      checkDate: csvData["Ngày kiểm tra"] || new Date().toISOString().split("T")[0],
      checker: csvData["Người kiểm tra"] || "Hệ thống (Import CSV)",
      needsPurchase: csvData["Cần mua bản quyền?"] || record.needsPurchase,
      estimatedCost: parseFloat(csvData["Ước tính chi phí (VNĐ)"]) || 0,
      notes: csvData["Ghi chú"] || record.notes,
    };

    setData((prev) => {
      const updated = [...prev];
      updated[index] = updatedRecord;
      return updated;
    });

    toast({
      title: "Cập nhật Bản quyền thành công!",
      description: `Đã cập nhật tình trạng bản quyền của nhân viên ${record.user}.`,
    });

    // Đồng bộ ngược specs phần cứng vào Supabase assets
    syncAssetSpecsWithDatabase(updatedRecord);
  };

  // Cập nhật thực tế chi tiết kỹ thuật vào mảng (dành cho các tác vụ đơn lẻ)
  const updateEmployeeTechData = (index: number, csvData: Record<string, any>) => {
    const record = data[index];
    const reinstallVer = csvData["Doi chieu OEM key vs Windows dang chay"] || record.reinstallVerification || "";
    
    const updatedRecord = {
      ...record,
      hostname: csvData["Hostname"] || record.hostname,
      model: csvData["Model"] || record.model,
      serialNumber: csvData["Serial Number"] || record.serialNumber,
      cpu: csvData["CPU"] || record.cpu,
      ram: csvData["RAM GB"] ? `${csvData["RAM GB"]} GB` : record.ram,
      disk: csvData["O dia"] || record.disk,
      gpu: csvData["GPU"] || record.gpu,
      winVersion: csvData["Windows Build"] || record.winVersion,
      windowsChannel: csvData["Windows Channel"] || record.windowsChannel,
      officeChannel: csvData["Office Channel"] || record.officeChannel,
      oemKeyInFirmware: csvData["OEM Key co trong firmware"] || record.oemKeyInFirmware,
      reinstallVerification: reinstallVer,
      crackTools: csvData["Cong cu crack phat hien (chi tiet)"] || record.crackTools,
      suspiciousTasks: csvData["Scheduled Task nghi ngo (chi tiet)"] || record.suspiciousTasks,
      notes: csvData["Ghi chu"] || csvData["Ghi chú"] || record.notes || ""
    };

    setData((prev) => {
      const updated = [...prev];
      updated[index] = updatedRecord;
      return updated;
    });

    toast({
      title: "Cập nhật Phần cứng thành công!",
      description: `Đã cập nhật cấu hình kỹ thuật của nhân viên ${record.user}.`,
    });

    // Đồng bộ ngược specs phần cứng vào Supabase assets
    syncAssetSpecsWithDatabase(updatedRecord);
  };

  // Xác nhận Map thủ công & Xử lý hàng đợi
  const handleConfirmManualMapping = () => {
    if (!pendingCsvData) return;
    if (!isManualUserInput && !mappingUserTarget) return;
    if (isManualUserInput && !customUsername.trim()) return;

    const userToMap = isManualUserInput 
      ? customUsername.trim() 
      : mappingUserTarget;
    const departmentToMap = isManualUserInput 
      ? (customDepartment.trim() || "Kho IT / Dự phòng") 
      : "";

    const csvHostname = (pendingCsvData["Tên máy (Hostname)"] || pendingCsvData["Hostname"] || "").trim().toLowerCase();

    // Tìm các file khác trong hàng đợi cùng thuộc về Hostname này để gộp xử lý luôn 1 lần
    const sameHostnameItems = manualImportQueue.filter(item => {
      const itemHostname = (item.data["Tên máy (Hostname)"] || item.data["Hostname"] || "").trim().toLowerCase();
      return itemHostname === csvHostname && csvHostname !== "";
    });

    const remainingQueue = manualImportQueue.filter(item => {
      const itemHostname = (item.data["Tên máy (Hostname)"] || item.data["Hostname"] || "").trim().toLowerCase();
      return itemHostname !== csvHostname || csvHostname === "";
    });

    console.log("=== handleConfirmManualMapping ===");
    console.log("userToMap:", userToMap);
    console.log("pendingCsvType:", pendingCsvType);
    console.log("csvHostname:", csvHostname);
    console.log("sameHostnameItems count:", sameHostnameItems.length);
    console.log("sameHostnameItems names:", sameHostnameItems.map(f => f.fileName));

    // Thực hiện tìm kiếm và cập nhật dữ liệu máy tính bên trong callback của setState để tránh race condition ghi đè mất thông tin của nhau
    setData((prev) => {
      const updated = [...prev];
      const cleanUserToMap = cleanName(userToMap);
      
      // 1. Tìm targetIdx dựa trên dữ liệu mới nhất (prev) - So khớp không dấu tiếng Việt chống lệch dấu Tuấn/Tuẫn
      let targetIdx = updated.findIndex(r => 
        cleanName(r.user) === cleanUserToMap && 
        (r.hostname || "").trim().toLowerCase() === csvHostname
      );
      
      if (targetIdx === -1) {
        targetIdx = updated.findIndex(r => 
          cleanName(r.user) === cleanUserToMap && 
          (!r.hostname || r.hostname.trim() === "")
        );
      }
      
      if (targetIdx === -1) {
        targetIdx = updated.findIndex(r => cleanName(r.user) === cleanUserToMap);
      }

      // 2. Tìm xem có dòng nào KHÁC đang giữ tên máy (hostname) này không.
      // Nếu có, ta sẽ chuyển giao (transfer) specs phần cứng từ dòng đó sang dòng mới, và reset dòng cũ về trống.
      let sourceSpecsRecord: LicenseRecord | null = null;
      let sourceSpecsIdx = -1;

      if (csvHostname !== "") {
        sourceSpecsIdx = updated.findIndex((r, idx) => 
          idx !== targetIdx && 
          (r.hostname || "").trim().toLowerCase() === csvHostname
        );
        if (sourceSpecsIdx !== -1) {
          sourceSpecsRecord = updated[sourceSpecsIdx];
          console.log(`[Transfer Specs] Tìm thấy dòng cũ đang giữ máy ${csvHostname}:`, sourceSpecsRecord.user);
        }
      }
      
      let record: LicenseRecord;
      if (targetIdx === -1) {
        const empInfo = isManualUserInput ? null : searchableEmployees.find(e => cleanName(e.user) === cleanUserToMap);
        record = {
          stt: null,
          user: userToMap,
          department: isManualUserInput ? departmentToMap : (empInfo?.department || "Chưa phân phòng"),
          hostname: "",
          deviceType: "Laptop",
          windows: "",
          winVersion: "",
          winStatus: "Chưa kiểm tra",
          winKey: "",
          officeInstalled: "",
          officeVersion: "",
          officeStatus: "Chưa kiểm tra",
          officeKey: "",
          checkDate: "",
          checker: "",
          needsPurchase: "",
          estimatedCost: 0,
          notes: "",
          ram: "", cpu: "", gpu: "", disk: "", serialNumber: "", model: "", windowsChannel: "", officeChannel: "", crackTools: "", suspiciousTasks: "", oemKeyInFirmware: "", reinstallVerification: ""
        };
      } else {
        record = updated[targetIdx];
      }

      // Gộp specs từ dòng nguồn chuyển giao (nếu có)
      let updatedRecord = {
        ...record,
        hostname: sourceSpecsRecord?.hostname || record.hostname,
        model: sourceSpecsRecord?.model || record.model || "",
        serialNumber: sourceSpecsRecord?.serialNumber || record.serialNumber || "",
        cpu: sourceSpecsRecord?.cpu || record.cpu || "",
        ram: sourceSpecsRecord?.ram || record.ram || "",
        disk: sourceSpecsRecord?.disk || record.disk || "",
        gpu: sourceSpecsRecord?.gpu || record.gpu || "",
        windowsChannel: sourceSpecsRecord?.windowsChannel || record.windowsChannel || "",
        officeChannel: sourceSpecsRecord?.officeChannel || record.officeChannel || "",
        oemKeyInFirmware: sourceSpecsRecord?.oemKeyInFirmware || record.oemKeyInFirmware || "",
        reinstallVerification: sourceSpecsRecord?.reinstallVerification || record.reinstallVerification || "",
        crackTools: sourceSpecsRecord?.crackTools || record.crackTools || "",
        suspiciousTasks: sourceSpecsRecord?.suspiciousTasks || record.suspiciousTasks || "",
      };

      // Gộp dữ liệu của file hiện tại và tất cả các file cùng hostname đang đợi trong hàng đợi
      const allItemsToMerge = [
        { type: pendingCsvType, data: pendingCsvData },
        ...sameHostnameItems.map(item => ({ type: item.type, data: item.data }))
      ];

      allItemsToMerge.forEach(item => {
        if (item.type === "result") {
          const rawWinStatus = item.data["Trạng thái bản quyền Windows"] || updatedRecord.winStatus || "Chưa kiểm tra";
          const rawOfficeStatus = item.data["Trạng thái bản quyền Office"] || updatedRecord.officeStatus || "Chưa kiểm tra";
          const rawWinKey = item.data["Product Key Windows (nếu có)"] || updatedRecord.winKey || "";
          let finalWinStatus = rawWinStatus;
          let finalNotes = item.data["Ghi chú"] ? (updatedRecord.notes ? `${updatedRecord.notes}; ${item.data["Ghi chú"]}` : item.data["Ghi chú"]) : updatedRecord.notes || "";

          const winUpper = rawWinStatus.toUpperCase();
          const officeUpper = rawOfficeStatus.toUpperCase();
          const isWinGenuine = winUpper.includes("CHINH HANG") || winUpper.includes("GENUINE");
          const isWinRetail = rawWinKey.toUpperCase().includes("3V66T") || rawWinKey.toUpperCase().includes("RETAIL") || updatedRecord.winKey?.toUpperCase().includes("3V66T");
          const isOfficeCrack = officeUpper.includes("CRACK") || officeUpper.includes("VI PHAM");

          if (isWinGenuine && isWinRetail && isOfficeCrack) {
            finalWinStatus = "Cần kiểm tra thêm (Windows báo Retail nhưng Office trên cùng máy đã xác nhận crack - nghi vấn crack chéo/KMS lậu)";
            const warningNote = "Windows báo Retail/Genuine nhưng Office cùng máy đã xác nhận crack, nghi vấn dùng tool crack chung (MAS) kích hoạt HWID ảo, cần kiểm tra hóa đơn mua key lẻ Windows.";
            if (!finalNotes.includes("Windows báo Retail nhưng Office cùng máy")) {
              finalNotes = finalNotes ? `${finalNotes} | ${warningNote}` : warningNote;
            }
          }

          updatedRecord = {
            ...updatedRecord,
            hostname: item.data["Tên máy (Hostname)"] || updatedRecord.hostname,
            deviceType: item.data["Loại thiết bị"] || updatedRecord.deviceType || "Laptop",
            windows: item.data["Hệ điều hành (Windows)"] || updatedRecord.windows || "",
            winVersion: item.data["Phiên bản Windows"] || updatedRecord.winVersion || "",
            winStatus: finalWinStatus,
            winKey: item.data["Product Key Windows (nếu có)"] || updatedRecord.winKey || "",
            officeInstalled: item.data["Office đã cài"] || updatedRecord.officeInstalled || "",
            officeVersion: item.data["Phiên bản Office"] || updatedRecord.officeVersion || "",
            officeStatus: item.data["Trạng thái bản quyền Office"] || updatedRecord.officeStatus || "Chưa kiểm tra",
            officeKey: item.data["Product Key Office (nếu có)"] || updatedRecord.officeKey || "",
            checkDate: item.data["Ngày kiểm tra"] || updatedRecord.checkDate || new Date().toISOString().split("T")[0],
            checker: item.data["Người kiểm tra"] || updatedRecord.checker || "Hệ thống (Gán thủ công)",
            needsPurchase: item.data["Cần mua bản quyền?"] || updatedRecord.needsPurchase || "",
            estimatedCost: parseFloat(item.data["Ước tính chi phí (VNĐ)"]) || updatedRecord.estimatedCost || 0,
            notes: finalNotes
          };
        } else {
          const reinstallVer = item.data["Doi chieu OEM key vs Windows dang chay"] || "";

          updatedRecord = {
            ...updatedRecord,
            hostname: item.data["Hostname"] || updatedRecord.hostname,
            model: item.data["Model"] || updatedRecord.model || "",
            serialNumber: item.data["Serial Number"] || updatedRecord.serialNumber || "",
            cpu: item.data["CPU"] || updatedRecord.cpu || "",
            ram: item.data["RAM GB"] ? `${item.data["RAM GB"]} GB` : (updatedRecord.ram || ""),
            disk: item.data["O dia"] || updatedRecord.disk || "",
            gpu: item.data["GPU"] || updatedRecord.gpu || "",
            winVersion: item.data["Windows Build"] || updatedRecord.winVersion || "",
            windowsChannel: item.data["Windows Channel"] || updatedRecord.windowsChannel || "",
            officeChannel: item.data["Office Channel"] || updatedRecord.officeChannel || "",
            oemKeyInFirmware: item.data["OEM Key co trong firmware"] || updatedRecord.oemKeyInFirmware || "",
            reinstallVerification: reinstallVer || updatedRecord.reinstallVerification || "",
            crackTools: item.data["Cong cu crack phat hien (chi tiet)"] || updatedRecord.crackTools || "",
            suspiciousTasks: item.data["Scheduled Task nghi ngo (chi tiet)"] || updatedRecord.suspiciousTasks || "",
            notes: item.data["Ghi chu"] || item.data["Ghi chú"] || updatedRecord.notes || ""
          };
        }
      });

      if (targetIdx !== -1) {
        updated[targetIdx] = updatedRecord;
      } else {
        updated.push(updatedRecord);
      }

      // 3. Xóa hoặc reset thông tin máy ở dòng nguồn cũ đã chuyển giao
      if (sourceSpecsIdx !== -1) {
        const oldRecord = updated[sourceSpecsIdx];
        if (oldRecord.stt === null) {
          // Nếu dòng cũ là dòng phụ (cloned), xóa hẳn dòng đó
          updated.splice(sourceSpecsIdx, 1);
          // Điều chỉnh targetIdx nếu bị lệch sau khi xóa phần tử trước nó
          if (targetIdx > sourceSpecsIdx) targetIdx--;
        } else {
          // Nếu là dòng chính gốc, reset về trạng thái chưa kiểm tra
          updated[sourceSpecsIdx] = {
            ...oldRecord,
            hostname: "",
            deviceType: "",
            windows: "",
            winVersion: "",
            winStatus: "Chưa kiểm tra",
            winKey: "",
            officeInstalled: "",
            officeVersion: "",
            officeStatus: "Chưa kiểm tra",
            officeKey: "",
            checkDate: "",
            checker: "",
            needsPurchase: "",
            estimatedCost: 0,
            notes: "",
            ram: "", cpu: "", gpu: "", disk: "", serialNumber: "", model: "", windowsChannel: "", officeChannel: "", oemKeyInFirmware: "", reinstallVerification: "", crackTools: "", suspiciousTasks: ""
          };
        }
      }

      // Đồng bộ specs phần cứng vào Supabase database
      syncAssetSpecsWithDatabase(updatedRecord);

      return updated;
    });

    toast({
      title: "Gán thủ công thành công!",
      description: `Đã cập nhật dữ liệu từ file cho nhân sự.`,
    });

    // Rút file tiếp theo từ hàng đợi (chạy tuần tự từng file một)
    if (remainingQueue.length > 0) {
      const next = remainingQueue[0];
      setPendingCsvData(next.data);
      setPendingCsvType(next.type);
      setManualImportQueue(remainingQueue.slice(1));
    } else {
      setMappingUserTarget("");
      setIsManualUserInput(false);
      setCustomUsername("");
      setCustomDepartment("");
      setIsManualMappingOpen(false);
      setPendingCsvData(null);
      setPendingCsvType(null);
      setManualImportQueue([]);
      toast({
        title: "Hoàn tất nhập dữ liệu!",
        description: "Tất cả các tệp tin đã được cập nhật thành công.",
      });
    }
  };

  // Xử lý dán dữ liệu thủ công
  const handleImportTextSubmit = () => {
    if (!importText || !importTargetUser) return;
    
    try {
      const parts = importText.split("\t");
      if (parts.length < 17) {
        toast({
          title: "Sai định dạng",
          description: "Dữ liệu dán nhanh phải có đủ 18 cột (Tab-separated).",
          variant: "destructive",
        });
        return;
      }

      const idx = data.findIndex((r) => r.user === importTargetUser);
      if (idx === -1) return;

      const record = data[idx];
      const updatedRecord = {
        ...record,
        hostname: parts[1] || record.hostname,
        deviceType: parts[2] || record.deviceType,
        windows: parts[5] || record.windows,
        winVersion: parts[6] || record.winVersion,
        winStatus: parts[7] || record.winStatus,
        winKey: parts[8] || record.winKey,
        officeInstalled: parts[9] || record.officeInstalled,
        officeVersion: parts[10] || record.officeVersion,
        officeStatus: parts[11] || record.officeStatus,
        officeKey: parts[12] || record.officeKey,
        checkDate: parts[13] || new Date().toISOString().split("T")[0],
        checker: parts[14] || "Admin (Dán dữ liệu)",
        needsPurchase: parts[15] || record.needsPurchase,
        estimatedCost: parseFloat(parts[16]) || 0,
        notes: parts[17] || record.notes,
      };

      setData((prevData) => {
        const updated = [...prevData];
        const updateIdx = updated.findIndex((r) => r.user === importTargetUser && r.hostname === record.hostname);
        if (updateIdx !== -1) {
          updated[updateIdx] = updatedRecord;
        } else {
          const userIdx = updated.findIndex((r) => r.user === importTargetUser);
          if (userIdx !== -1) {
            updated[userIdx] = updatedRecord;
          }
        }
        return updated;
      });

      toast({
        title: "Đã cập nhật thủ công!",
        description: `Đã dán dữ liệu kiểm tra thành công cho nhân viên ${importTargetUser}.`,
      });

      // Đồng bộ ngược specs phần cứng vào Supabase assets
      syncAssetSpecsWithDatabase(updatedRecord);

      setIsImportTextOpen(false);
      setImportText("");
      setImportTargetUser(null);

    } catch (err) {
      toast({
        title: "Lỗi dán dữ liệu",
        description: "Có lỗi xảy ra khi xử lý dữ liệu dán.",
        variant: "destructive",
      });
    }
  };

  // Xuất Excel chuẩn mẫu 3 Sheet: Tổng quan & Khuyến nghị, Chi tiết vi phạm, Toàn bộ máy
  const handleExportExcel = () => {
    try {
      const fileName = exportLicenseAuditExcel(data, {
        winPrice,
        officePrice,
        officeFamilyPrice,
        useSharedOffice,
        officeSharedUsersCount,
      });
      toast({
        title: "Đã xuất báo cáo Excel!",
        description: `Tệp ${fileName} (3 Sheet chuyên nghiệp) đã được tải xuống thành công.`,
      });
    } catch (err) {
      toast({
        title: "Lỗi xuất file Excel",
        description: "Có lỗi xảy ra khi tạo báo cáo Excel.",
        variant: "destructive",
      });
    }
  };

  const handleSendReminder = (user: string) => {
    toast({
      title: "Gửi nhắc nhở thành công!",
      description: `Đã gửi email nhắc nhở kiểm tra bản quyền tới ${user}.`,
    });
  };

  const handleSaveEdit = async (updatedRecord: LicenseRecord) => {
    let nextData: LicenseRecord[] = [];
    setData((prev) => {
      if (isCreateMode) {
        // Chế độ thêm mới dòng bản ghi
        const newIdx = prev.findIndex(r => r.user === updatedRecord.user);
        if (newIdx !== -1 && prev[newIdx].winStatus === "Chưa kiểm tra" && prev[newIdx].checkDate === "") {
          const updated = [...prev];
          updated[newIdx] = {
            ...prev[newIdx],
            ...updatedRecord,
            stt: prev[newIdx].stt
          };
          nextData = updated;
          return updated;
        } else {
          nextData = [...prev, updatedRecord];
          return nextData;
        }
      }

      // Chế độ chỉnh sửa dòng bản ghi hiện có
      const isUserChanged = updatedRecord.user !== editingRecord?.user;

      if (isUserChanged && editingRecord) {
        let updated = [...prev];
        const oldIdx = updated.findIndex(r => r.user === editingRecord.user && r.hostname === editingRecord.hostname);
        const newIdx = updated.findIndex(r => r.user === updatedRecord.user);

        if (newIdx !== -1) {
          const newEmpRecord = updated[newIdx];
          updated[newIdx] = {
            ...newEmpRecord,
            hostname: updatedRecord.hostname,
            deviceType: updatedRecord.deviceType,
            windows: updatedRecord.windows,
            winVersion: updatedRecord.winVersion,
            winStatus: updatedRecord.winStatus,
            winKey: updatedRecord.winKey,
            officeInstalled: updatedRecord.officeInstalled,
            officeVersion: updatedRecord.officeVersion,
            officeStatus: updatedRecord.officeStatus,
            officeKey: updatedRecord.officeKey,
            checkDate: updatedRecord.checkDate,
            checker: updatedRecord.checker,
            needsPurchase: updatedRecord.needsPurchase,
            estimatedCost: updatedRecord.estimatedCost,
            notes: updatedRecord.notes,
            ram: updatedRecord.ram,
            cpu: updatedRecord.cpu,
            disk: updatedRecord.disk,
            gpu: updatedRecord.gpu,
            model: updatedRecord.model,
            serialNumber: updatedRecord.serialNumber,
            windowsChannel: updatedRecord.windowsChannel,
            officeChannel: updatedRecord.officeChannel,
            oemKeyInFirmware: updatedRecord.oemKeyInFirmware,
            reinstallVerification: updatedRecord.reinstallVerification,
            crackTools: updatedRecord.crackTools,
            suspiciousTasks: updatedRecord.suspiciousTasks,
          };
        } else {
          updated.push(updatedRecord);
        }

        if (oldIdx !== -1) {
          const oldRecord = updated[oldIdx];
          if (oldRecord.stt === null) {
            updated = updated.filter((_, i) => i !== oldIdx);
          } else {
            updated[oldIdx] = {
              ...oldRecord,
              hostname: "",
              deviceType: "",
              windows: "",
              winVersion: "",
              winStatus: "Chưa kiểm tra",
              winKey: "",
              officeInstalled: "",
              officeVersion: "",
              officeStatus: "Chưa kiểm tra",
              officeKey: "",
              checkDate: "",
              checker: "",
              needsPurchase: "",
              estimatedCost: 0,
              notes: "",
              ram: "", cpu: "", gpu: "", disk: "", serialNumber: "", model: "", windowsChannel: "", officeChannel: "", crackTools: "", suspiciousTasks: "", oemKeyInFirmware: "", reinstallVerification: ""
            };
          }
        }

        nextData = updated;
        return updated;
      } else {
        const idx = editingIndex !== null ? editingIndex : prev.findIndex(r => r.user === editingRecord?.user && r.hostname === editingRecord?.hostname);
        if (idx === -1) {
          nextData = prev;
          return prev;
        }
        const updated = [...prev];
        updated[idx] = updatedRecord;
        nextData = updated;
        return updated;
      }
    });

    localStorage.setItem("license-management-data", JSON.stringify(nextData));

    setIsEditOpen(false);
    setEditingRecord(null);
    setEditingIndex(null);
    setIsCreateMode(false);
    
    // Đồng bộ ngược specs phần cứng vào Supabase assets và user_resources
    await syncAssetSpecsWithDatabase(updatedRecord);

    toast({
      title: isCreateMode ? "Thêm mới thành công!" : "Cập nhật thành công!",
      description: isCreateMode 
        ? `Đã thêm mới máy tính và lưu vào CSDL cho nhân viên ${updatedRecord.user}.`
        : `Đã cập nhật thông tin máy tính vào CSDL cho nhân viên ${updatedRecord.user}.`,
    });
  };

  const syncAssetSpecsWithDatabase = async (record: LicenseRecord) => {
    try {
      if (!record.hostname && !record.assetId && !record.user) return;

      const getDeviceNameFromSpecs = (rec: LicenseRecord) => {
        let name = rec.model?.trim() || "";
        if (!name) {
          const type = rec.deviceType || "Laptop";
          name = type;
        }
        // Thêm cấu hình RAM/Disk vào sau tên máy
        const specsParts = [];
        if (rec.ram && rec.ram.trim() !== "") specsParts.push(rec.ram.trim());
        if (rec.disk && rec.disk.trim() !== "") specsParts.push(rec.disk.trim());
        if (specsParts.length > 0) {
          name += ` (${specsParts.join(" + ")})`;
        }
        return name;
      };

      const { data: dbEmployees, error: employeeError } = await supabase
        .from("employees")
        .select("id, full_name, department");

      let employeeId: string | null = null;
      if (record.employeeId) {
        employeeId = dbEmployees?.some((employee) => employee.id === record.employeeId)
          ? record.employeeId
          : null;
      } else if (dbEmployees && !record.user.startsWith("(Chưa gán)")) {
        const cleanRecordUser = cleanName(record.user.split("(")[0].trim());
        const matchedEmployee = dbEmployees.find(e => {
          if (!e.full_name) return false;
          const cleanFullName = cleanName(e.full_name.split("(")[0].trim());
          return cleanFullName === cleanRecordUser;
        });
        employeeId = matchedEmployee?.id || null;
      }

      const auditTag = `[Bản quyền IT - Cập nhật ${new Date().toLocaleDateString("vi-VN")}] Windows: ${record.winStatus} (Key: ${record.winKey || "Không rõ"}) | Office: ${record.officeStatus} (Key: ${record.officeKey || "Không rõ"})`;

      // Hàm đồng bộ bảng user_resources để đảm bảo thông tin cấp phát tài nguyên luôn khớp 100%
      const syncUserResources = async (assetId: string) => {
        if (!employeeId) return;
        try {
          const { data: existingAllocations, error: queryError } = await supabase
            .from("user_resources")
            .select("id, employee_id, status")
            .eq("related_asset_id", assetId)
            .neq("status", "REVOKED");

          if (queryError) {
            console.error("Lỗi truy vấn user_resources:", queryError.message);
            return;
          }

          if (existingAllocations && existingAllocations.length > 0) {
            const resourceId = existingAllocations[0].id;
            const matchedEmployee = dbEmployees?.find((employee) => employee.id === employeeId);
            const { error: updateResError } = await supabase
              .from("user_resources")
              .update({
                employee_id: employeeId,
                employee_name: matchedEmployee?.full_name || record.user,
                department: matchedEmployee?.department || nonBlank(record.department) || undefined,
                status: "ACTIVE",
                updated_at: new Date().toISOString()
              })
              .eq("id", resourceId);

            if (updateResError) {
              console.error(`Lỗi cập nhật user_resources ${resourceId}:`, updateResError.message);
            } else {
              console.log(`Đã cập nhật cấp phát tài nguyên user_resources ${resourceId} cho ${record.user}.`);
            }
          } else {
            // Không đoán quan hệ bằng tên/mẫu máy. Chỉ tạo allocation mới khi
            // employee_id đã được xác nhận trực tiếp.
            const { data: empResources } = await supabase
              .from("user_resources")
              .select("id, batch_id, resource_name, resource_type, status")
              .eq("employee_id", employeeId)
              .neq("status", "REVOKED");

            const existingBatch = (empResources || []).find((r) => Boolean(r.batch_id))?.batch_id;
            const targetBatch = existingBatch || `BBBG-${String(Date.now()).slice(-5)}`;
            const matchedEmployee = dbEmployees?.find((employee) => employee.id === employeeId);
            const insertPayload: any = {
              employee_id: employeeId,
              employee_name: matchedEmployee?.full_name || record.user,
              department: matchedEmployee?.department || nonBlank(record.department) || "IT",
              related_asset_id: assetId,
              asset_id: assetId,
              resource_type: "HARDWARE_DEVICE",
              resource_name: getDeviceNameFromSpecs(record),
              batch_id: targetBatch,
              status: "ACTIVE",
              handover_status: "COMPLETED",
              handover_date: new Date().toISOString().split("T")[0],
              assigned_at: new Date().toISOString(),
              details: {
                hostname: record.hostname,
                serial_number: record.serialNumber || "",
                cpu: record.cpu || "",
                ram: record.ram || "",
                disk: record.disk || "",
                os: record.windows || ""
              },
              updated_at: new Date().toISOString(),
              created_at: new Date().toISOString()
            };

            const { error: insertResError } = await supabase
              .from("user_resources")
              .insert([insertPayload]);

            if (insertResError) {
              console.error(`Lỗi tự động thêm user_resources cho asset ${assetId}:`, insertResError.message);
            } else {
              console.log(`Đã cấp phát máy ${assetId} vào đợt [${targetBatch}] cho nhân sự ${record.user}.`);
            }
          }
        } catch (resErr) {
          console.error("Lỗi đồng bộ bảng user_resources:", resErr);
        }
      };

      // 1. Tìm xem thiết bị này đã tồn tại trong CSDL chưa (theo Asset ID, Serial Number hoặc Hostname)
      let assetToUpdate: any = null;

      if (record.assetId) {
        const { data: matchedById } = await supabase
          .from("assets")
          .select("*")
          .eq("id", record.assetId);
        if (matchedById && matchedById.length > 0) {
          assetToUpdate = matchedById[0];
        }
      }

      if (!assetToUpdate && record.serialNumber && record.serialNumber.trim() !== "") {
        const { data: matchedSerialAssets } = await supabase
          .from("assets")
          .select("*")
          .eq("serial_number", record.serialNumber);
        if (matchedSerialAssets && matchedSerialAssets.length > 0) {
          assetToUpdate = matchedSerialAssets[0];
        }
      }

      if (!assetToUpdate && record.hostname && record.hostname.trim() !== "") {
        const { data: matchedHostnameAssets } = await supabase
          .from("assets")
          .select("*")
          .eq("hostname", record.hostname);
        if (matchedHostnameAssets && matchedHostnameAssets.length > 0) {
          assetToUpdate = matchedHostnameAssets[0];
        }
      }

      // 2. Nếu không tìm thấy thiết bị nào khớp trong kho, tiến hành tạo mới tài sản
      if (!assetToUpdate) {
        console.log(`[LicenseSync] Không tìm thấy tài sản khớp cho ${record.hostname || record.user}. Tiến hành tạo mới tài sản...`);
        
        const deviceName = getDeviceNameFromSpecs(record);
        
        // Tạo asset mới
        const insertAssetPayload: any = {
          asset_code: `HW-${record.hostname || "COMP-" + Math.floor(1000 + Math.random() * 9000)}`,
          asset_name: deviceName,
          asset_class: "PHYSICAL",
          asset_type: "hardware",
          category: "COMPUTER",
          department: nonBlank(record.department) || "IT",
          status: employeeId ? "ALLOCATED" : "ACTIVE",
          quantity: 1,
          quantity_allocated: employeeId ? 1 : 0,
          employee_id: employeeId,
          serial_number: record.serialNumber || "",
          cpu: record.cpu || "",
          ram: record.ram || "",
          storage: record.disk || "",
          os: record.windows || "",
          os_version: record.winVersion || "",
          hostname: record.hostname || "",
          notes: `${auditTag}${record.notes ? `\n---\n${record.notes}` : ""}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        const { data: newAsset, error: insertAssetErr } = await supabase
          .from("assets")
          .insert([insertAssetPayload])
          .select("id")
          .single();

        if (insertAssetErr || !newAsset) {
          console.error(`[LicenseSync] Lỗi tạo tài sản mới cho máy ${record.hostname}:`, insertAssetErr?.message);
          return;
        }

        console.log(`[LicenseSync] Đã tạo thành công tài sản mới: ${deviceName} (${record.hostname})`);
        
        // Cập nhật assetId vào state data
        setData(prev => prev.map(r => (r.user === record.user && r.hostname === record.hostname ? { ...r, assetId: newAsset.id } : r)));

        // Tạo dòng tài nguyên tương ứng nếu có nhân sự
        await syncUserResources(newAsset.id);
        
        toast({
          title: "Đã lưu vào CSDL Supabase!",
          description: `Đã thêm mới thiết bị ${deviceName} và lưu kết quả kiểm định vào CSDL.`,
        });
        
        return;
      }

      // 3. Tiến hành cập nhật cấu hình cho thiết bị cũ
      const oldNotes = assetToUpdate.notes || "";
      const remainingNotes = oldNotes
        .split("\n")
        .filter((l: string) => !l.includes("[Bản quyền IT") && l.trim() !== "---")
        .join("\n")
        .trim();
      const finalNotes = remainingNotes ? `${auditTag}\n---\n${remainingNotes}` : auditTag;

      const updatePayload: any = {
        hostname: record.hostname,
        notes: finalNotes,
        employee_id: employeeId,
        department: nonBlank(record.department) || nonBlank(assetToUpdate.department) || "IT",
        status: employeeId ? "ALLOCATED" : (assetToUpdate.status || "ACTIVE"),
        quantity_allocated: employeeId ? 1 : (assetToUpdate.quantity_allocated || 0),
        updated_at: new Date().toISOString()
      };

      if (record.serialNumber && record.serialNumber.trim() !== "") {
        updatePayload.serial_number = record.serialNumber;
      }
      if (record.cpu && record.cpu.trim() !== "") {
        updatePayload.cpu = record.cpu;
      }
      if (record.ram && record.ram.trim() !== "") {
        updatePayload.ram = record.ram;
      }
      if (record.disk && record.disk.trim() !== "") {
        updatePayload.storage = record.disk;
      }
      if (record.windows && record.windows.trim() !== "") {
        updatePayload.os = record.windows;
      }
      if (record.winVersion && record.winVersion.trim() !== "") {
        updatePayload.os_version = record.winVersion;
      }
      if (record.model && record.model.trim() !== "") {
        updatePayload.model = record.model;
        
        // Cập nhật tên tài sản nếu tên cũ chung chung
        const currentName = assetToUpdate.asset_name || "";
        if (currentName === "" || currentName.startsWith("Thiết bị của") || currentName === "Laptop HP" || currentName.toLowerCase().includes("máy tính") || currentName.toLowerCase().includes("laptop")) {
          updatePayload.asset_name = record.model;
        }

        // Trích xuất hãng sản xuất tự động từ model
        const modelLower = record.model.toLowerCase();
        if (modelLower.includes("dell")) updatePayload.manufacturer = "Dell";
        else if (modelLower.includes("hp")) updatePayload.manufacturer = "HP";
        else if (modelLower.includes("lenovo") || modelLower.includes("thinkpad")) updatePayload.manufacturer = "Lenovo";
        else if (modelLower.includes("apple") || modelLower.includes("macbook")) updatePayload.manufacturer = "Apple";
        else if (modelLower.includes("acer")) updatePayload.manufacturer = "Acer";
        else if (modelLower.includes("asus")) updatePayload.manufacturer = "Asus";
      }

      const { error: updateError } = await supabase
        .from("assets")
        .update(updatePayload)
        .eq("id", assetToUpdate.id);

      if (updateError) {
        console.error(`Lỗi cập nhật cấu hình tài sản cho máy ${record.hostname}:`, updateError.message);
      } else {
        console.log(`Đã cập nhật cấu hình thiết bị ${record.hostname} trong CSDL.`);
        
        // Đồng bộ bảng user_resources tương ứng nếu có nhân sự
        await syncUserResources(assetToUpdate.id);

        toast({
          title: "Đã lưu vào CSDL Supabase!",
          description: `Đã cập nhật bản quyền & cấu hình thiết bị ${record.hostname || record.user} vào CSDL.`,
        });
      }
    } catch (err) {
      console.error("Lỗi đồng bộ specs tài sản:", err);
    }
  };

  const handleResetData = () => {
    if (confirm("Bạn có chắc chắn muốn khôi phục dữ liệu bản quyền về trạng thái mặc định ban đầu?")) {
      setData(initialLicenseData);
      localStorage.removeItem("license-management-data");
      toast({
        title: "Đã đặt lại dữ liệu!",
        description: "Dữ liệu bản quyền đã quay về trạng thái mặc định.",
      });
    }
  };

  return (
    <div
      className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50/30"
      style={
        {
          "--theme-border-radius": themeRadius,
          "--radius": themeRadius,
          "--primary": colorScheme.primary,
          "--ring": colorScheme.primary,
          fontFamily: "var(--theme-font-family, inherit)"
        } as React.CSSProperties
      }
    >
      <div className="flex flex-col h-full overflow-hidden print:hidden">
      {/* Header */}
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title="Quản lý Bản quyền IT"
          description="Kiểm tra, đối chiếu và theo dõi tình trạng bản quyền Windows & Office của từng người dùng trong hệ thống."
          breadcrumbs={[
            { label: "Dashboard", href: "/" },
            { label: "Quản lý Bản quyền", href: "/license-management" },
          ]}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <Tabs defaultValue="list" className="w-full">
          <div className="flex items-center justify-between mb-4 border-b pb-2">
            <TabsList className="bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200/50">
              <TabsTrigger value="list" className="text-xs">
                Danh sách kiểm tra
              </TabsTrigger>
              <TabsTrigger value="stats" className="text-xs">
                Báo cáo Quản trị (BOD)
              </TabsTrigger>
              <TabsTrigger value="audit-report" className="text-xs">
                Báo cáo Chi tiết & Xử lý (ITO)
              </TabsTrigger>
              <TabsTrigger value="instructions" className="text-xs">
                Hướng dẫn & Script kiểm tra
              </TabsTrigger>
            </TabsList>

            <span className="text-xs text-slate-500 font-medium">
              Đã kiểm tra: <span className="text-slate-900 font-bold">{stats.checked}</span>/{stats.total} máy tính
            </span>
          </div>

          {/* TAB 1: DANH SÁCH KIỂM TRA */}
          <TabsContent value="list" className="space-y-4 focus-visible:outline-none">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card 
                onClick={() => setStatusFilter("need-purchase")}
                className="shadow-sm border-slate-200/60 cursor-pointer hover:shadow-md hover:border-slate-300 transition-all"
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Cần mua bản quyền</p>
                    <h3 className="text-2xl font-bold text-slate-900">{stats.purchaseDevicesCount} máy</h3>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Gồm: <span className="text-red-600 font-semibold">{stats.purchaseCrackCount} có crack</span> • <span className="text-amber-600 font-semibold">{stats.purchaseUnlicensedCount} chưa active</span> • <span className="text-orange-600 font-semibold">{stats.purchaseManualCount} cần check</span>
                    </p>
                  </div>
                  <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-100 shrink-0">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                  </div>
                </CardContent>
              </Card>

              <Card 
                onClick={() => setStatusFilter("need-purchase")}
                className="shadow-sm border-slate-200/60 cursor-pointer hover:shadow-md hover:border-slate-300 transition-all"
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Ước tính chi phí</p>
                    <h3 className="text-2xl font-bold text-red-600">
                      {stats.cost.toLocaleString("vi-VN")} đ
                    </h3>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Win: {stats.winCost.toLocaleString("vi-VN")} đ • Office: {stats.officeCost.toLocaleString("vi-VN")} đ {stats.useSharedOffice && `(~${stats.perMachineOfficeCost.toLocaleString("vi-VN")} đ/máy)`}
                    </p>
                  </div>
                  <div className="bg-red-50 p-2.5 rounded-lg border border-red-100 shrink-0">
                    <DollarSign className="w-5 h-5 text-red-600" />
                  </div>
                </CardContent>
              </Card>

              <Card 
                onClick={() => setStatusFilter("win-crack")}
                className="shadow-sm border-slate-200/60 cursor-pointer hover:shadow-md hover:border-slate-300 transition-all"
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Windows Chưa Đạt</p>
                    <h3 className="text-2xl font-bold text-red-600">{stats.totalNeedWin} máy</h3>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Gồm: <span className="text-red-600 font-semibold">{stats.totalNeedWinCrack} crack</span> • <span className="text-amber-600 font-semibold">{stats.totalNeedWinUnlicensed} chưa active</span> • <span className="text-orange-600 font-semibold">{stats.totalNeedWinManual} cần check</span>
                    </p>
                  </div>
                  <div className="bg-red-50 p-2.5 rounded-lg border border-red-100 shrink-0">
                    <Key className="w-5 h-5 text-red-500" />
                  </div>
                </CardContent>
              </Card>

              <Card 
                onClick={() => setStatusFilter("office-crack")}
                className="shadow-sm border-slate-200/60 cursor-pointer hover:shadow-md hover:border-slate-300 transition-all"
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Office Chưa Đạt</p>
                    <h3 className="text-2xl font-bold text-red-600">{stats.totalNeedOffice} máy</h3>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Gồm: <span className="text-red-600 font-semibold">{stats.totalNeedOfficeCrack} crack</span> • <span className="text-amber-600 font-semibold">{stats.totalNeedOfficeUnlicensed} chưa active</span> • <span className="text-orange-600 font-semibold">{stats.totalNeedOfficeManual} cần check</span>
                    </p>
                  </div>
                  <div className="bg-red-50 p-2.5 rounded-lg border border-red-100 shrink-0">
                    <Laptop className="w-5 h-5 text-red-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Compact Toolbar */}
            <div className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Left group - Search & Filters on a single row without wrapping */}
              <div className="flex items-center gap-2 w-full lg:w-auto overflow-x-auto no-scrollbar">
                <Popover open={isSearchDropdownOpen} onOpenChange={setIsSearchDropdownOpen}>
                  <PopoverTrigger asChild>
                    <div className="relative w-[320px] lg:w-[380px] shrink-0">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <Input
                        placeholder="Tìm nhân viên, máy..."
                        value={searchTerm}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          if (!isSearchDropdownOpen) setIsSearchDropdownOpen(true);
                        }}
                        onFocus={() => setIsSearchDropdownOpen(true)}
                        className="!pl-8 text-xs h-8 bg-white w-full border-slate-200"
                      />
                    </div>
                  </PopoverTrigger>
                  <PopoverContent 
                    className="w-[var(--radix-popover-trigger-width)] p-0" 
                    align="start"
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    style={{ fontFamily: "var(--theme-font-family, inherit)" }}
                  >
                    <div className="max-h-60 overflow-y-auto py-1">
                      {matchingEmployeesForSearch.length === 0 ? (
                        <div className="text-[11px] p-2 text-slate-500 text-center">Không tìm thấy nhân viên.</div>
                      ) : (
                        matchingEmployeesForSearch.map((emp) => (
                          <div
                            key={emp.user}
                            className="px-3 py-1.5 text-xs hover:bg-slate-50 cursor-pointer flex justify-between items-center transition-colors border-b border-slate-100/50 last:border-0"
                            onClick={() => {
                              setSearchTerm(emp.user);
                              setIsSearchDropdownOpen(false);
                            }}
                          >
                            <div>
                              <span className="font-semibold text-slate-800">{emp.user}</span>
                              <span className="text-[10px] text-slate-400 ml-1.5">({emp.department || "Chưa phân phòng"})</span>
                            </div>
                            {emp.hostname && (
                              <span className="text-[10px] text-blue-600 font-medium font-mono">Máy: {emp.hostname}</span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </PopoverContent>
                </Popover>

                <Select value={deptFilter} onValueChange={setDeptFilter}>
                  <SelectTrigger className="w-[130px] text-xs h-8 bg-white shrink-0">
                    <SelectValue placeholder="Phòng ban" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">Tất cả Phòng ban</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept} className="text-xs">
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[140px] text-xs h-8 bg-white shrink-0">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">Tất cả trạng thái</SelectItem>
                    <SelectItem value="checked" className="text-xs">Đã kiểm tra</SelectItem>
                    <SelectItem value="unchecked" className="text-xs">Chưa kiểm tra</SelectItem>
                    <SelectItem value="genuine" className="text-xs">Chuẩn bản quyền</SelectItem>
                    <SelectItem value="crack" className="text-xs">Vi phạm (Crack)</SelectItem>
                    <SelectItem value="unlicensed" className="text-xs">Chưa kích hoạt</SelectItem>
                    <SelectItem value="need-purchase" className="text-xs">Cần mua bản quyền</SelectItem>
                    <SelectItem value="win-crack" className="text-xs">Windows chưa đạt</SelectItem>
                    <SelectItem value="office-crack" className="text-xs">Office chưa đạt</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  onClick={() => {
                    setSearchTerm("");
                    setDeptFilter("all");
                    setStatusFilter("all");
                  }}
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-slate-400 hover:text-slate-600 shrink-0"
                  title="Xóa bộ lọc"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </Button>
              </div>

              {/* Right group - Action buttons aligned neatly on the right */}
              <div className="flex items-center gap-2 flex-wrap lg:justify-end">
                <Button
                  onClick={() => window.open("/Check-All-Legacy.ps1", "_blank")}
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <Download className="w-3.5 h-3.5 mr-1" />
                  Tải Script
                </Button>

                {/* File Upload hidden */}
                <div className="relative">
                  <input
                    type="file"
                    accept=".csv"
                    multiple
                    onChange={handleAutoImportCsv}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    title="Nhập file CSV kiểm tra từ máy con"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  >
                    <Upload className="w-3.5 h-3.5 mr-1" />
                    Nhập CSV
                  </Button>
                </div>

                <Button
                  onClick={handleSyncFromDatabase}
                  disabled={isSyncing}
                  variant="outline"
                  size="sm"
                  title="Đọc dữ liệu mới nhất trực tiếp từ CSDL Supabase"
                  className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <RefreshCw className={`w-3.5 h-3.5 mr-1 ${isSyncing ? "animate-spin text-blue-600" : "text-slate-500"}`} />
                  {isSyncing ? "Đang tải từ CSDL..." : "Đọc từ CSDL"}
                </Button>

                {/* Nút Dọn dẹp & Xóa hàng loạt */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1 text-red-500" />
                      Dọn dẹp & Xóa
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="text-xs w-64">
                    <DropdownMenuItem
                      disabled={selectedRowKeys.size === 0}
                      onClick={handleDeleteSelected}
                      className="text-red-600 font-medium cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-2 text-red-500" />
                      Xóa {selectedRowKeys.size > 0 ? `${selectedRowKeys.size} dòng đã chọn` : "các dòng đã chọn"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleCleanEmptyRows} className="cursor-pointer">
                      <RefreshCw className="w-3.5 h-3.5 mr-2 text-amber-500" />
                      Dọn dẹp dòng trống (Chưa có máy)
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleClearAllData}
                      className="text-red-600 hover:bg-red-50 font-bold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5 mr-2 text-red-600" />
                      Xóa toàn bộ (Làm trống bảng để Import mới)
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button
                  onClick={handleExportExcel}
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  Xuất Excel (3 Sheet)
                </Button>

                <Button
                  data-print-trigger="true"
                  onClick={() => setIsAuditReportModalOpen(true)}
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <Printer className="w-3.5 h-3.5 mr-1 text-blue-600" />
                  In / Xuất Báo cáo A4
                </Button>

                <Button
                  onClick={() => {
                    const emptyRecord: LicenseRecord = {
                      stt: null,
                      hostname: "",
                      deviceType: "Laptop",
                      user: "",
                      department: "",
                      windows: "",
                      winVersion: "",
                      winStatus: "Chưa kiểm tra",
                      winKey: "",
                      officeInstalled: "",
                      officeVersion: "",
                      officeStatus: "Chưa kiểm tra",
                      officeKey: "",
                      checkDate: new Date().toISOString().split("T")[0],
                      checker: "IT Admin (Thêm thủ công)",
                      needsPurchase: "",
                      estimatedCost: 0,
                      notes: "",
                      ram: "", cpu: "", gpu: "", disk: "", serialNumber: "", model: "", windowsChannel: "", officeChannel: "", oemKeyInFirmware: "", reinstallVerification: "", crackTools: "", suspiciousTasks: ""
                    };
                    setEditingRecord(emptyRecord);
                    setIsCreateMode(true);
                    setIsEditOpen(true);
                  }}
                  variant="default"
                  size="sm"
                  className="h-8 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Thêm dòng mới
                </Button>
              </div>
            </div>

            {/* Table */}
            {/* Thanh thông báo & Thao tác khi chọn hàng loạt */}
            {selectedRowKeys.size > 0 && (
              <div className="bg-red-50/90 border border-red-200/80 rounded-xl p-3 flex items-center justify-between gap-4 animate-in fade-in-50 duration-200">
                <div className="flex items-center gap-2">
                  <Badge variant="destructive" className="bg-red-600 text-white text-xs px-2.5 py-0.5 font-bold">
                    {selectedRowKeys.size} máy tính đã chọn
                  </Badge>
                  <span className="text-xs text-red-900 font-medium">
                    Bạn có thể xóa hàng loạt các máy này khỏi danh sách hoặc nhấn Bỏ chọn.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedRowKeys(new Set())}
                    className="h-8 text-xs text-slate-600 hover:text-slate-900 hover:bg-red-100/50"
                  >
                    Bỏ chọn tất cả
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteSelected}
                    className="h-8 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5 shadow-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa {selectedRowKeys.size} dòng đã chọn
                  </Button>
                </div>
              </div>
            )}

            <div className="border border-slate-200/70 rounded-xl bg-white overflow-hidden shadow-sm">
              <Table>
                <TableHeader className="bg-slate-50/70">
                  <TableRow>
                    <TableHead className="w-10 text-center p-0 select-none">
                      <div className="flex items-center justify-center py-3">
                        <Checkbox
                          checked={isAllSelected}
                          onCheckedChange={handleToggleSelectAll}
                          aria-label="Chọn tất cả máy tính trên trang"
                        />
                      </div>
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.stt }} className="text-center font-bold text-slate-700 text-xs relative select-none">
                      STT
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'stt')} />
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.employee }} className="p-0 font-bold text-slate-700 text-xs relative select-none">
                      <div 
                        className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                        onClick={() => handleMainSort('user')}
                      >
                        <span>Người sử dụng / Phòng</span>
                        {renderSortIcon('user', mainSort)}
                      </div>
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'employee')} />
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.device }} className="p-0 font-bold text-slate-700 text-xs relative select-none">
                      <div 
                        className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                        onClick={() => handleMainSort('hostname')}
                      >
                        <span>Máy & Thiết bị</span>
                        {renderSortIcon('hostname', mainSort)}
                      </div>
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'device')} />
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.windows }} className="p-0 font-bold text-slate-700 text-xs relative select-none">
                      <div 
                        className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                        onClick={() => handleMainSort('windows')}
                      >
                        <span>Windows OS & Trạng thái</span>
                        {renderSortIcon('windows', mainSort)}
                      </div>
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'windows')} />
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.office }} className="p-0 font-bold text-slate-700 text-xs relative select-none">
                      <div 
                        className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                        onClick={() => handleMainSort('officeStatus')}
                      >
                        <span>Office & Trạng thái</span>
                        {renderSortIcon('officeStatus', mainSort)}
                      </div>
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'office')} />
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.cost }} className="p-0 font-bold text-slate-700 text-xs relative select-none">
                      <div 
                        className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                        onClick={() => handleMainSort('estimatedCost')}
                      >
                        <span>Chi phí mua</span>
                        {renderSortIcon('estimatedCost', mainSort)}
                      </div>
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'cost')} />
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.date }} className="p-0 font-bold text-slate-700 text-xs relative select-none">
                      <div 
                        className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                        onClick={() => handleMainSort('checkDate')}
                      >
                        <span>Ngày kiểm</span>
                        {renderSortIcon('checkDate', mainSort)}
                      </div>
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'date')} />
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.notes }} className="p-0 font-bold text-slate-700 text-xs relative select-none">
                      <div 
                        className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                        onClick={() => handleMainSort('notes')}
                      >
                        <span>Ghi chú & Thư mục</span>
                        {renderSortIcon('notes', mainSort)}
                      </div>
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'notes')} />
                    </TableHead>
                    <TableHead style={{ width: mainColWidths.actions }} className="text-center font-bold text-slate-700 text-xs relative select-none">
                      Thao tác
                      <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleMainColResize(e, 'actions')} />
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.length > 0 ? (
                    paginatedData.map((row, idx) => {
                      const sttIndex = (currentPage - 1) * pageSize + idx + 1;
                      const globalIdx = data.indexOf(row);
                      const rowKey = getRowKey(row, globalIdx);
                      const isSelected = selectedRowKeys.has(rowKey);
                      
                      return (
                        <TableRow key={idx} className={`hover:bg-slate-50/50 transition-colors ${isSelected ? "bg-blue-50/40" : ""}`}>
                          <TableCell className="w-10 text-center p-0">
                            <div className="flex items-center justify-center py-2">
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => handleToggleSelectRow(row, globalIdx)}
                                aria-label={`Chọn máy ${row.hostname || row.user}`}
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-center font-medium text-slate-500 text-xs">
                            {sttIndex}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-semibold text-xs text-slate-900">{row.user}</p>
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="text-[10px] text-slate-500">{row.department || "Chưa phân phòng"}</span>
                                {(() => {
                                  const folderMatch = (row.notes || "").match(/\[Thư mục:\s*([^\]]+)\]/);
                                  return folderMatch ? (
                                    <Badge 
                                      variant="outline" 
                                      className="bg-amber-50/90 text-amber-800 border-amber-200/80 hover:bg-amber-100 text-[9px] h-4 py-0 px-1 font-mono font-medium flex items-center gap-0.5"
                                      title={`Thư mục scan gốc: ${folderMatch[1]}`}
                                    >
                                      📁 {folderMatch[1]}
                                    </Badge>
                                  ) : null;
                                })()}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-slate-700">
                            {renderDeviceCell(row)}
                          </TableCell>
                          <TableCell>
                            {row.windows ? (
                              <div className="space-y-1">
                                <p className="text-[11px] font-medium text-slate-800 line-clamp-1">{row.windows}</p>
                                <div className="flex flex-wrap gap-1">
                                  {renderLicenseBadge(row.winStatus)}
                                  {row.oemKeyInFirmware === "Co" && (
                                    <Badge className="bg-blue-50/80 text-blue-700 border-blue-200/60 hover:bg-blue-50 text-[9px] h-4 py-0 px-1 font-normal flex items-center gap-0.5" variant="outline">
                                      🔑 BIOS OEM Key
                                    </Badge>
                                  )}
                                  {row.reinstallVerification && (row.reinstallVerification.includes("NGHI VAN") || row.reinstallVerification.includes("BAT THUONG")) && (
                                    <Badge className="bg-amber-50/80 text-amber-700 border-amber-200/60 hover:bg-amber-50 text-[9px] h-4 py-0 px-1 font-medium flex items-center gap-0.5" variant="outline">
                                      ⚠️ Khác Key gốc BIOS
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            ) : (
                              renderLicenseBadge("Chưa kiểm tra")
                            )}
                          </TableCell>
                          <TableCell>
                            {row.officeInstalled === "Không" || row.officeStatus === "KHONG CAI OFFICE" ? (
                              renderLicenseBadge("KHONG CAI OFFICE")
                            ) : row.officeVersion ? (
                              <div className="space-y-1">
                                <p className="text-[11px] font-medium text-slate-800 line-clamp-1">{row.officeVersion}</p>
                                {renderLicenseBadge(row.officeStatus)}
                              </div>
                            ) : (
                              renderLicenseBadge("Chưa kiểm tra")
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {(() => {
                              const analyzed = analyzeLicenseRecord(row, {
                                winPrice,
                                officePrice,
                                officeFamilyPrice,
                                useSharedOffice,
                                officeSharedUsersCount,
                              });
                              
                              const needWin = analyzed.isWinCrack || analyzed.isWinWrongEdition || analyzed.isWinUnlicensed || analyzed.isWinManual;
                              const needOffice = analyzed.isOfficeCrack || analyzed.isOfficeUnlicensed || analyzed.isOfficeManual;
                              
                              if (needWin || needOffice) {
                                return (
                                  <div>
                                    <span className="font-semibold text-red-600">Có mua</span>
                                    <p className="text-[10px] text-slate-500 mt-0.5">
                                      {Math.round(analyzed.calculatedCost).toLocaleString("vi-VN")} đ
                                    </p>
                                  </div>
                                );
                              }
                              return <span className="text-slate-500 font-medium">Không</span>;
                            })()}
                          </TableCell>
                          <TableCell className="text-[11px] text-slate-600 font-medium">
                            {row.checkDate || "-"}
                          </TableCell>
                          <TableCell className="text-xs text-slate-600">
                            {(() => {
                              const folderMatch = (row.notes || "").match(/\[Thư mục:\s*([^\]]+)\]/);
                              const folderName = folderMatch ? folderMatch[1] : "";
                              const cleanNote = (row.notes || "")
                                .replace(/\[Thư mục:\s*[^\]]+\]\s*\|?\s*/, "")
                                .trim();

                              return (
                                <div className="space-y-1">
                                  {folderName && (
                                    <div className="flex items-center gap-1">
                                      <Badge 
                                        variant="outline"
                                        className="bg-amber-50/90 text-amber-800 border-amber-200/80 hover:bg-amber-100 text-[10px] font-mono font-semibold py-0.5 px-1.5 flex items-center gap-1"
                                      >
                                        📁 {folderName}
                                      </Badge>
                                    </div>
                                  )}
                                  {cleanNote ? (
                                    <p className="text-[10px] text-slate-600 line-clamp-2 leading-relaxed" title={cleanNote}>
                                      {cleanNote}
                                    </p>
                                  ) : !folderName ? (
                                    <span className="text-[10px] text-slate-400 italic">-</span>
                                  ) : null}
                                </div>
                              );
                            })()}
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                onClick={() => {
                                  setSelectedRecord(row);
                                  setIsDetailOpen(true);
                                }}
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                title="Xem chi tiết"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </Button>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-slate-400 hover:text-slate-600"
                                  >
                                    <MoreVertical className="w-3.5 h-3.5" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="text-xs">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setImportTargetUser(row.user);
                                      setIsImportTextOpen(true);
                                    }}
                                  >
                                    <Upload className="w-3.5 h-3.5 mr-2 text-slate-400" />
                                    Dán dữ liệu kiểm tra
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleSendReminder(row.user)}>
                                    <Info className="w-3.5 h-3.5 mr-2 text-slate-400" />
                                    Gửi email nhắc nhở IT
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setEditingRecord(row);
                                      setEditingIndex(data.indexOf(row));
                                      setIsEditOpen(true);
                                    }}
                                  >
                                    <Edit className="w-3.5 h-3.5 mr-2 text-slate-400" />
                                    Chỉnh sửa thông tin
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                                    onClick={() => {
                                      if (confirm(`Bạn có chắc chắn muốn xóa dữ liệu kiểm tra của máy ${row.hostname || "(chưa rõ)"} thuộc nhân viên ${row.user}?`)) {
                                        setData(prev => {
                                          const targetIdx = prev.indexOf(row);
                                          if (targetIdx === -1) return prev;
                                          const updated = [...prev];
                                          updated[targetIdx] = {
                                            ...updated[targetIdx],
                                            hostname: "",
                                            deviceType: "",
                                            windows: "",
                                            winVersion: "",
                                            winStatus: "Chưa kiểm tra",
                                            winKey: "",
                                            officeInstalled: "",
                                            officeVersion: "",
                                            officeStatus: "Chưa kiểm tra",
                                            officeKey: "",
                                            checkDate: "",
                                            checker: "",
                                            needsPurchase: "",
                                            estimatedCost: 0,
                                            notes: "",
                                            ram: "", cpu: "", gpu: "", disk: "", serialNumber: "", model: "", windowsChannel: "", officeChannel: "", crackTools: "", suspiciousTasks: "", oemKeyInFirmware: "", reinstallVerification: ""
                                          };
                                          return updated;
                                        });
                                        toast({ title: "Đã xóa dữ liệu kiểm tra!" });
                                      }
                                    }}
                                  >
                                    <RefreshCw className="w-3.5 h-3.5 mr-2 text-amber-500" />
                                    Xóa kết quả kiểm tra
                                  </DropdownMenuItem>

                                  <DropdownMenuItem
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 font-medium cursor-pointer"
                                    onClick={() => handleDeleteRow(row)}
                                  >
                                    <Trash2 className="w-3.5 h-3.5 mr-2 text-red-500" />
                                    Xóa máy tính này (và xóa trong CSDL)
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={10} className="h-24 text-center text-xs text-slate-400">
                        Không tìm thấy dữ liệu phù hợp.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {filteredData.length > 0 && (
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-4">
                  <p className="text-xs text-slate-500">
                    Hiển thị <span className="font-semibold text-slate-700">{filteredData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}</span> đến{" "}
                    <span className="font-semibold text-slate-700">
                      {Math.min(currentPage * pageSize, filteredData.length)}
                    </span>{" "}
                    trong <span className="font-semibold text-slate-700">{filteredData.length}</span> nhân viên.
                  </p>
                  
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Số dòng:</span>
                    <Select
                      value={pageSizeSelect}
                      onValueChange={(val) => {
                        setPageSizeSelect(val);
                        setCurrentPage(1);
                      }}
                    >
                      <SelectTrigger className="w-[88px] h-7 text-[11px] bg-white border-slate-200/80 px-2 py-1 select-none">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10" className="text-xs">10</SelectItem>
                        <SelectItem value="20" className="text-xs">20</SelectItem>
                        <SelectItem value="50" className="text-xs">50</SelectItem>
                        <SelectItem value="100" className="text-xs">100</SelectItem>
                        <SelectItem value="all" className="text-xs">Tất cả</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <Button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs font-medium"
                    >
                      Trước
                    </Button>
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <Button
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        variant={currentPage === i + 1 ? "default" : "outline"}
                        size="sm"
                        className={`h-8 w-8 text-xs ${currentPage === i + 1 ? "bg-slate-900 text-white" : ""}`}
                      >
                        {i + 1}
                      </Button>
                    ))}
                    <Button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs font-medium"
                    >
                      Sau
                    </Button>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* TAB 2: THỐNG KÊ TỔNG HỢP */}
          <TabsContent value="stats" className="space-y-6 focus-visible:outline-none">
            {/* Toolbar hành động cho Thống kê */}
            <div className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Bảng tổng hợp số liệu kiểm định bản quyền hệ thống
                </h4>
                <p className="text-[11px] text-slate-500">
                  Dữ liệu phân tích hiện trạng Windows, Office và dự toán chi phí trình duyệt Khối Vận hành CNTT (ITO) & Ban Giám đốc (BOD)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleExportExcel}
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  Xuất Excel (3 Sheet)
                </Button>
                <Button
                  onClick={() => setIsAuditReportModalOpen(true)}
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <Printer className="w-3.5 h-3.5 mr-1 text-blue-600" />
                  In / Xuất Báo cáo A4
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Thống kê Tổng quan */}
              <Card className="shadow-sm border-slate-200/60">
                <CardHeader className="pb-3 border-b">
                  <CardTitle className="text-sm font-bold text-slate-800">Thông tin chung</CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-slate-500 font-medium">Tổng số nhân viên (danh sách)</span>
                    <span className="font-bold text-slate-900 text-sm">{stats.total} người</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-slate-500 font-medium">Đã kiểm tra bản quyền</span>
                    <span className="font-bold text-emerald-600 text-sm">
                      {stats.checked} ({((stats.checked / stats.total) * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-slate-500 font-medium">Chưa kiểm tra bản quyền</span>
                    <span className="font-bold text-slate-500 text-sm">
                      {stats.total - stats.checked} ({(((stats.total - stats.checked) / stats.total) * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-slate-500 font-medium">Số máy cần mua bản quyền</span>
                    <span className="font-bold text-red-600 text-sm">{stats.purchaseDevicesCount} máy</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-slate-500 font-medium">Tổng chi phí dự kiến</span>
                    <span className="font-extrabold text-red-600 text-sm">
                      {stats.cost.toLocaleString("vi-VN")} VNĐ
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Windows Activation Stats */}
              <Card className="shadow-sm border-slate-200/60">
                <CardHeader className="pb-3 border-b">
                  <CardTitle className="text-sm font-bold text-slate-800">Thống kê Windows</CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-medium">Windows Bản quyền (Genuine)</span>
                      <span className="font-bold text-slate-900">{stats.winGenuine} máy</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${stats.checked > 0 ? (stats.winGenuine / stats.checked) * 100 : 0}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-medium">Windows Vi phạm (Crack)</span>
                      <span className="font-bold text-red-600">{stats.winCrack} máy</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-red-500 h-2 rounded-full" style={{ width: `${stats.checked > 0 ? (stats.winCrack / stats.checked) * 100 : 0}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-medium">Windows Chưa kích hoạt</span>
                      <span className="font-bold text-amber-600">{stats.winUnlicensed} máy</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-2 rounded-full" style={{ width: `${stats.checked > 0 ? (stats.winUnlicensed / stats.checked) * 100 : 0}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-medium">Cần kiểm tra thủ công</span>
                      <span className="font-bold text-orange-600">{stats.winManual} máy</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${stats.checked > 0 ? (stats.winManual / stats.checked) * 100 : 0}%` }} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Office Activation Stats */}
              <Card className="shadow-sm border-slate-200/60">
                <CardHeader className="pb-3 border-b">
                  <CardTitle className="text-sm font-bold text-slate-800">Thống kê Microsoft Office</CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-medium">Office Bản quyền (Genuine)</span>
                      <span className="font-bold text-slate-900">{stats.officeGenuine} máy</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${stats.checked > 0 ? (stats.officeGenuine / stats.checked) * 100 : 0}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-medium">Office Vi phạm (Crack)</span>
                      <span className="font-bold text-red-600">{stats.officeCrack} máy</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-red-500 h-2 rounded-full" style={{ width: `${stats.checked > 0 ? (stats.officeCrack / stats.checked) * 100 : 0}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-medium">Office Chưa kích hoạt</span>
                      <span className="font-bold text-amber-600">{stats.officeUnlicensed} máy</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-2 rounded-full" style={{ width: `${stats.checked > 0 ? (stats.officeUnlicensed / stats.checked) * 100 : 0}%` }} />
                    </div>
                  </div>

                  <div className="pt-2 border-t text-[11px] text-slate-400 italic">
                    * Đã loại trừ {stats.officeNotInstalled} nhân viên không cài đặt Office.
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-xs text-slate-600 space-y-4">
              <p className="font-bold text-slate-800 text-sm">Cấu hình Đơn giá Bản quyền (Ước tính):</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-medium text-slate-700">Đơn giá Windows Pro nâng cấp (VNĐ):</label>
                  <Input
                    type="number"
                    value={winPrice}
                    onChange={(e) => setWinPrice(parseInt(e.target.value) || 0)}
                    className="h-8 text-xs font-semibold bg-white border-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-slate-700">Đơn giá Office mua lẻ (Personal/Business) (VNĐ):</label>
                  <Input
                    type="number"
                    disabled={useSharedOffice}
                    value={officePrice}
                    onChange={(e) => setOfficePrice(parseInt(e.target.value) || 0)}
                    className="h-8 text-xs font-semibold bg-white border-slate-200 disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="border-t pt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="flex items-center justify-between p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-blue-900 text-xs">Tối ưu chi phí bằng gói chia sẻ Office 365 Family</p>
                    <p className="text-[10px] text-slate-500">Gộp tối đa {officeSharedUsersCount} email chung một gói Family để tiết kiệm ngân sách.</p>
                  </div>
                  <Switch
                    checked={useSharedOffice}
                    onCheckedChange={setUseSharedOffice}
                  />
                </div>

                {useSharedOffice && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                    <div className="space-y-1">
                      <label className="font-medium text-slate-700">Đơn giá gói Office chia sẻ (VNĐ):</label>
                      <Input
                        type="number"
                        value={officeFamilyPrice}
                        onChange={(e) => setOfficeFamilyPrice(parseInt(e.target.value) || 0)}
                        className="h-8 text-xs font-semibold bg-white border-slate-200"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-medium text-slate-700">Số tài khoản tối đa/gói:</label>
                      <Input
                        type="number"
                        min="1"
                        value={officeSharedUsersCount}
                        onChange={(e) => setOfficeSharedUsersCount(parseInt(e.target.value) || 1)}
                        className="h-8 text-xs font-semibold bg-white border-slate-200"
                      />
                    </div>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-slate-500 italic mt-2">
                * Chi phí trên Dashboard, danh sách kiểm tra, báo cáo chi tiết vi phạm và Tờ trình in ấn đề xuất A4 sẽ tự động tính toán lại theo đơn giá cấu hình này.
              </p>
            </div>
          </TabsContent>

          {/* TAB: BÁO CÁO CHI TIẾT VI PHẠM */}
          <TabsContent value="audit-report" className="space-y-4 focus-visible:outline-none">
            <div className="bg-white border rounded-xl p-4 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                    Báo cáo Đánh giá chi tiết vi phạm bản quyền & Phương án xử lý
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Bảng tổng hợp chi tiết bằng chứng vi phạm kỹ thuật (KMS, Crack tools, Scheduled Tasks, Key BIOS) kèm phương án xử lý của IT và dự toán ngân sách.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleExportExcel}
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                    Xuất Excel Báo cáo (3 Sheet)
                  </Button>
                  <Button
                    onClick={() => setIsAuditReportModalOpen(true)}
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs border-slate-200 hover:bg-slate-50 text-slate-800 font-medium"
                  >
                    <Printer className="w-3.5 h-3.5 mr-1 text-blue-600" />
                    Xem trước & In Báo cáo A4
                  </Button>
                </div>
              </div>

              {/* KHỐI TỔNG THỂ KẾT QUẢ KIỂM ĐỊNH BẢN QUYỀN */}
              <div className="space-y-3 bg-slate-50/70 border border-slate-200/80 rounded-xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Báo cáo Tổng thể Hệ thống & Chỉ số Tuân thủ Bản quyền
                    </span>
                  </div>
                  <Badge variant="outline" className="bg-white text-slate-600 border-slate-200 text-[10px] w-fit">
                    Ngày cập nhật: {new Date().toLocaleDateString("vi-VN")}
                  </Badge>
                </div>

                {/* 4 Thẻ KPI chính */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-white p-3 rounded-lg border border-slate-200/70 shadow-xs">
                    <span className="text-[11px] font-medium text-slate-500 block">Số máy đã kiểm tra</span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="text-xl font-bold text-slate-800">{auditStats.checked}</span>
                      <span className="text-xs text-slate-400 font-medium">/ {auditStats.total} máy</span>
                    </div>
                    <span className="text-[10px] font-semibold text-blue-600 mt-1 block">
                      Đã quét {auditStats.auditRate}% toàn bộ thiết bị
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-emerald-200/70 shadow-xs">
                    <span className="text-[11px] font-medium text-emerald-700 block flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Số máy ĐẠT (Tuân thủ 100%)
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="text-xl font-bold text-emerald-700">{auditStats.compliantCount}</span>
                      <span className="text-xs text-emerald-600/70 font-medium">máy</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 mt-1 block">
                      Tỷ lệ hợp lệ: {auditStats.complianceRate}%
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-red-200/70 shadow-xs">
                    <span className="text-[11px] font-medium text-red-700 block flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5 text-red-600" />
                      Số máy KHÔNG ĐẠT (Vi phạm)
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="text-xl font-bold text-red-700">{auditStats.nonCompliantCount}</span>
                      <span className="text-xs text-red-600/70 font-medium">máy</span>
                    </div>
                    <span className="text-[10px] font-bold text-red-700 mt-1 block">
                      Tỷ lệ vi phạm: {100 - auditStats.complianceRate}%
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200/70 shadow-xs">
                    <span className="text-[11px] font-medium text-slate-500 block flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5 text-slate-600" />
                      Dự toán khắc phục sau tối ưu
                    </span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-lg font-bold text-red-600">
                        {auditStats.totalEstimatedCost.toLocaleString("vi-VN")}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">đ</span>
                    </div>
                    <span className="text-[10px] text-emerald-700 font-semibold mt-1 block">
                      Tiết kiệm {auditStats.savedCostFromOem.toLocaleString("vi-VN")} đ từ {auditStats.oemReusableCount} key OEM BIOS
                    </span>
                  </div>
                </div>

                {/* 2 Bảng phân tích chi tiết Windows & Office */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {/* Phân loại Windows */}
                  <div className="bg-white p-3 rounded-lg border border-slate-200/70 space-y-2">
                    <span className="text-[11px] font-bold text-slate-800 block">
                      Thống kê Hệ điều hành Windows:
                    </span>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          Đúng bản quyền (Genuine / OEM / Retail)
                        </span>
                        <span className="font-bold text-emerald-700">{auditStats.winGenuineCount} máy</span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-red-500"></span>
                          Crack / KMS lậu
                        </span>
                        <span className="font-bold text-red-700">{auditStats.winCrackCount} máy</span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          Sai phiên bản (Có key OEM BIOS)
                        </span>
                        <span className="font-bold text-amber-700">
                          {auditStats.winWrongEditionCount} máy{" "}
                          <span className="text-[10px] text-emerald-700 font-normal">(Cài lại 0đ)</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                          Chưa kích hoạt / Cần đối chiếu hóa đơn
                        </span>
                        <span className="font-bold text-slate-700">
                          {auditStats.winUnlicensedCount + auditStats.winManualCount} máy
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Phân loại Office */}
                  <div className="bg-white p-3 rounded-lg border border-slate-200/70 space-y-2">
                    <span className="text-[11px] font-bold text-slate-800 block">
                      Thống kê Microsoft Office:
                    </span>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          Chính hãng / Microsoft 365
                        </span>
                        <span className="font-bold text-emerald-700">{auditStats.officeGenuineCount} máy</span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-red-500"></span>
                          Crack / KMS / Ohook lậu
                        </span>
                        <span className="font-bold text-red-700">{auditStats.officeCrackCount} máy</span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          Chưa kích hoạt / Cần cấp bản quyền
                        </span>
                        <span className="font-bold text-amber-700">{auditStats.officeUnlicensedCount} máy</span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                          Không cài Office (Không có nhu cầu)
                        </span>
                        <span className="font-medium text-slate-500">{auditStats.officeNotInstalledCount} máy</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cảnh báo rủi ro an ninh */}
                {(auditStats.crackToolsCount > 0 || auditStats.suspiciousTasksCount > 0 || auditStats.externalKmsCount > 0) && (
                  <div className="bg-red-50/80 border border-red-200 p-2.5 rounded-lg text-xs text-red-900 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Cảnh báo An toàn thông tin:</span>{" "}
                      Phát hiện <strong>{auditStats.crackToolsCount} máy</strong> có công cụ crack trên ổ đĩa,{" "}
                      <strong>{auditStats.suspiciousTasksCount} máy</strong> dính Scheduled Tasks KMS tự gia hạn, và{" "}
                      <strong>{auditStats.externalKmsCount} máy</strong> trỏ ra KMS Server ngoại vi lạ. IT cần chạy script dọn dẹp (Cleanup-KMS-Crack.ps1) khẩn cấp để ngăn chặn mã độc.
                    </div>
                  </div>
                )}
              </div>

              {/* Bảng báo cáo chi tiết */}
              <div className="overflow-x-auto border border-slate-200/60 rounded-lg">
                <Table>
                  <TableHeader className="bg-slate-50/75">
                    <TableRow>
                      <TableHead style={{ width: auditColWidths.stt }} className="text-center font-bold text-slate-700 relative select-none">
                        STT
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'stt')} />
                      </TableHead>
                      <TableHead style={{ width: auditColWidths.employee }} className="p-0 font-bold text-slate-700 relative select-none">
                        <div 
                          className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                          onClick={() => handleAuditSort('user')}
                        >
                          <span>Nhân viên & Phòng ban</span>
                          {renderSortIcon('user', auditSort)}
                        </div>
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'employee')} />
                      </TableHead>
                      <TableHead style={{ width: auditColWidths.device }} className="p-0 font-bold text-slate-700 relative select-none">
                        <div 
                          className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                          onClick={() => handleAuditSort('hostname')}
                        >
                          <span>Tên máy & Cấu hình</span>
                          {renderSortIcon('hostname', auditSort)}
                        </div>
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'device')} />
                      </TableHead>
                      <TableHead style={{ width: auditColWidths.windows }} className="p-0 font-bold text-slate-700 relative select-none">
                        <div 
                          className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                          onClick={() => handleAuditSort('windows')}
                        >
                          <span>Windows & Kênh</span>
                          {renderSortIcon('windows', auditSort)}
                        </div>
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'windows')} />
                      </TableHead>
                      <TableHead style={{ width: auditColWidths.office }} className="p-0 font-bold text-slate-700 relative select-none">
                        <div 
                          className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                          onClick={() => handleAuditSort('officeStatus')}
                        >
                          <span>Office & Kênh</span>
                          {renderSortIcon('officeStatus', auditSort)}
                        </div>
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'office')} />
                      </TableHead>
                      <TableHead style={{ width: auditColWidths.evidence }} className="p-0 font-bold text-slate-700 relative select-none">
                        <div 
                          className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                          onClick={() => handleAuditSort('crackTools')}
                        >
                          <span>Bằng chứng kỹ thuật</span>
                          {renderSortIcon('crackTools', auditSort)}
                        </div>
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'evidence')} />
                      </TableHead>
                      <TableHead style={{ width: auditColWidths.classification }} className="text-center font-bold text-slate-700 relative select-none">
                        Phân loại vi phạm
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'classification')} />
                      </TableHead>
                      <TableHead style={{ width: auditColWidths.actionPlan }} className="p-0 font-bold text-slate-700 relative select-none">
                        <div className="flex items-center justify-between px-4 py-3 h-full w-full">
                          <span>Phương án xử lý cụ thể của IT</span>
                        </div>
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'actionPlan')} />
                      </TableHead>
                      <TableHead style={{ width: auditColWidths.cost }} className="p-0 font-bold text-slate-700 relative select-none">
                        <div 
                          className="group flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/80 px-4 py-3 h-full w-full"
                          onClick={() => handleAuditSort('estimatedCost')}
                        >
                          <span>Chi phí đề xuất</span>
                          {renderSortIcon('estimatedCost', auditSort)}
                        </div>
                        <div className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400 select-none z-10" onMouseDown={(e) => handleAuditColResize(e, 'cost')} />
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(() => {
                      const totalAuditPages = auditPageSizeSelect === "all" ? 1 : Math.ceil(sortedAuditData.length / auditPageSize);
                      const paginatedAuditData = auditPageSizeSelect === "all"
                        ? sortedAuditData
                        : sortedAuditData.slice(
                            (auditPage - 1) * auditPageSize,
                            auditPage * auditPageSize
                          );

                      if (sortedAuditData.length === 0) {
                        return (
                          <TableRow>
                            <TableCell colSpan={9} className="text-center py-8 text-xs text-slate-400">
                              Chưa có máy tính nào được import kết quả kiểm tra để đánh giá bản quyền.
                            </TableCell>
                          </TableRow>
                        );
                      }

                      return paginatedAuditData.map((row, idx) => {
                        const sttIndex = (auditPage - 1) * auditPageSize + idx + 1;
                        const rowCost = row.calculatedCost ?? 0;

                        return (
                          <TableRow key={row.hostname || idx} className="hover:bg-slate-50/50">
                            <TableCell className="text-center font-mono text-[11px] text-slate-500">{sttIndex}</TableCell>
                            <TableCell className="py-2">
                              <span className="font-semibold text-slate-800 text-xs block">{row.user}</span>
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="text-[10px] text-slate-400 block">{row.department || "Chưa phân phòng"}</span>
                                {(() => {
                                  const folderMatch = (row.notes || "").match(/\[Thư mục:\s*([^\]]+)\]/);
                                  return folderMatch ? (
                                    <Badge 
                                      variant="outline" 
                                      className="bg-amber-50/90 text-amber-800 border-amber-200/80 hover:bg-amber-100 text-[9px] h-4 py-0 px-1 font-mono font-medium flex items-center gap-0.5"
                                      title={`Thư mục scan gốc: ${folderMatch[1]}`}
                                    >
                                      📁 {folderMatch[1]}
                                    </Badge>
                                  ) : null;
                                })()}
                              </div>
                            </TableCell>
                            <TableCell>
                              {renderDeviceCell(row)}
                            </TableCell>
                            <TableCell>
                              {row.windows ? (
                                <div className="space-y-0.5">
                                  <span className="text-[11px] font-medium text-slate-800 block line-clamp-1">{row.windows}</span>
                                  <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100 text-[9px] h-3.5 py-0 px-1 font-normal font-mono" variant="outline">
                                    {row.windowsChannel || "OEM/Retail"}
                                  </Badge>
                                </div>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">Chưa rõ</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {row.officeVersion ? (
                                <div className="space-y-0.5">
                                  <span className="text-[11px] font-medium text-slate-800 block line-clamp-1">{row.officeVersion}</span>
                                  <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100 text-[9px] h-3.5 py-0 px-1 font-normal font-mono" variant="outline">
                                    {row.officeChannel || "Retail"}
                                  </Badge>
                                </div>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">Không cài</span>
                              )}
                            </TableCell>
                            <TableCell className="max-w-[220px]">
                              {row.technicalEvidences && row.technicalEvidences.length > 0 ? (
                                <ul className="list-disc pl-4 space-y-1 text-[10px] text-red-600 font-medium">
                                  {row.technicalEvidences.map((ev, i) => (
                                    <li key={i} className="leading-tight">{ev}</li>
                                  ))}
                                </ul>
                              ) : (
                                <span className="text-emerald-600 font-medium text-[10px] flex items-center gap-1">
                                  <Check className="w-3 h-3" />
                                  Không phát hiện dấu vết crack/KMS lậu
                                </span>
                              )}
                              {row.canReuseOemBios && (
                                <p className="mt-1 text-[9px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-1 py-0.5 rounded font-medium">
                                  Đã có OEM Key BIOS ({row.oemKeyInFirmware})
                                </p>
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="space-y-1">
                                <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded font-bold ${
                                  row.isCompliant
                                    ? "bg-emerald-100 text-emerald-800"
                                    : row.winClassification === "Crack / KMS" || row.officeClassification.includes("Crack")
                                    ? "bg-red-100 text-red-800"
                                    : row.winClassification === "Sai phiên bản"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-700"
                                }`}>
                                  {row.isCompliant ? "ĐẠT CHUẨN" : row.winClassification === "Sai phiên bản" ? "Sai phiên bản" : "Vi phạm"}
                                </span>
                                <span className="text-[9px] text-slate-400 block font-mono">
                                  {row.riskLevel}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="max-w-[260px]">
                              <p className="text-[10px] text-slate-700 leading-relaxed font-medium">
                                {row.actionPlan}
                              </p>
                            </TableCell>
                            <TableCell className="text-right font-semibold text-slate-800 text-xs">
                              {rowCost > 0 ? (
                                <span className="text-red-600">
                                  {rowCost.toLocaleString("vi-VN")} đ
                                </span>
                              ) : (
                                <span className="text-emerald-700 font-medium">0 đ</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      });
                    })()}
                  </TableBody>
                </Table>
              </div>

              {/* Phân trang cho Báo cáo chi tiết vi phạm */}
              {(() => {
                const checkedRecords = data.filter(
                  (r) => !r.user.startsWith("(Ví dụ)") && r.winStatus !== "Chưa kiểm tra"
                );
                const totalAuditPages = Math.ceil(checkedRecords.length / auditPageSize);
                if (checkedRecords.length === 0) return null;
                
                return (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t mt-4">
                    <div className="flex items-center gap-4">
                      <p className="text-xs text-slate-500 font-medium">
                        Hiển thị <span className="font-semibold text-slate-700">{(auditPage - 1) * auditPageSize + 1}</span> đến{" "}
                        <span className="font-semibold text-slate-700">
                          {Math.min(auditPage * auditPageSize, checkedRecords.length)}
                        </span>{" "}
                        trong tổng số <span className="font-semibold text-slate-700">{checkedRecords.length}</span> máy tính đã kiểm tra
                      </p>
                      
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-400">Số dòng:</span>
                        <Select
                          value={auditPageSizeSelect}
                          onValueChange={(val) => {
                            setAuditPageSizeSelect(val);
                            setAuditPage(1);
                          }}
                        >
                          <SelectTrigger className="w-[88px] h-7 text-[11px] bg-white border-slate-200/80 px-2 py-1 select-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="10" className="text-xs">10</SelectItem>
                            <SelectItem value="20" className="text-xs">20</SelectItem>
                            <SelectItem value="50" className="text-xs">50</SelectItem>
                            <SelectItem value="100" className="text-xs">100</SelectItem>
                            <SelectItem value="all" className="text-xs">Tất cả</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {totalAuditPages > 1 && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-[11px] font-medium border-slate-200"
                          onClick={() => setAuditPage((prev) => Math.max(prev - 1, 1))}
                          disabled={auditPage === 1}
                        >
                          Trước
                        </Button>
                        {Array.from({ length: totalAuditPages }).map((_, i) => (
                          <Button
                            key={i}
                            onClick={() => setAuditPage(i + 1)}
                            variant={auditPage === i + 1 ? "default" : "outline"}
                            size="sm"
                            className={`h-8 w-8 text-xs ${auditPage === i + 1 ? "bg-slate-900 text-white" : ""}`}
                          >
                            {i + 1}
                          </Button>
                        ))}
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-[11px] font-medium border-slate-200"
                          onClick={() => setAuditPage((prev) => Math.min(prev + 1, totalAuditPages))}
                          disabled={auditPage === totalAuditPages}
                        >
                          Sau
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </TabsContent>

          {/* TAB 3: HƯỚNG DẪN & SCRIPT KIỂM TRA */}
          <TabsContent value="instructions" className="space-y-6 focus-visible:outline-none bg-white p-6 rounded-xl border">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-slate-700" />
                Cách 1: Sử dụng Script tự động (Khuyến nghị cho IT / User)
              </h3>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Script PowerShell `Check-All-Legacy.ps1` sẽ tự động đọc cấu hình phần cứng, đối chiếu giấy phép Windows/Office, quét các scheduled tasks và công cụ crack trên máy rồi xuất ra **2 tệp CSV** trong cùng thư mục:
                <br />
                - <strong>File 1:</strong> <code>KetQua_BanQuyen_&lt;Tên máy&gt;_&lt;Ngày&gt;.csv</code> (Dùng để import đè vào bảng trên web)
                <br />
                - <strong>File 2:</strong> <code>ChiTietKyThuat_&lt;Tên máy&gt;_&lt;Ngày&gt;.csv</code> (Dùng để import cấu hình phần cứng & bằng chứng kỹ thuật)
              </p>
              
              <div className="bg-slate-50 rounded-xl p-4 border space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Quy trình chạy script:</span>
                  <Button
                    onClick={() => window.open("/Check-All-Legacy.ps1", "_blank")}
                    size="sm"
                    className="h-7 text-[11px] bg-slate-900 text-white font-medium hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5 mr-1" />
                    Tải script Check-All-Legacy.ps1
                  </Button>
                </div>
                <p>1. Tải script về máy khách (ví dụ lưu tại thư mục <code>Downloads</code>).</p>
                <p>2. Mở <strong>PowerShell</strong> bằng quyền <strong>Administrator</strong> (Run as Administrator).</p>
                <p>3. Thực thi câu lệnh chạy script bypass từ thư mục Downloads:</p>
                
                <div className="space-y-1">
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Lệnh chạy chính:</p>
                  <div className="bg-slate-950 text-slate-50 p-2.5 rounded-lg font-mono text-[11px] flex justify-between items-center select-all">
                    <code>powershell -ExecutionPolicy Bypass -File "C:\Users\ancld\Downloads\Check-All-Legacy.ps1"</code>
                    <Button
                      onClick={() => copyToClipboard('powershell -ExecutionPolicy Bypass -File "C:\\Users\\ancld\\Downloads\\Check-All-Legacy.ps1"', 98)}
                      variant="ghost"
                      className="h-6 w-6 p-0 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    >
                      {copiedIndex === 98 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                </div>

                <div className="space-y-1 pt-1">
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Lệnh chạy dự phòng (Tại thư mục hiện hành):</p>
                  <div className="bg-slate-950 text-slate-50 p-2.5 rounded-lg font-mono text-[11px] flex justify-between items-center select-all">
                    <code>powershell -ExecutionPolicy Bypass -File .\Check-All-Legacy.ps1</code>
                    <Button
                      onClick={() => copyToClipboard("powershell -ExecutionPolicy Bypass -File .\\Check-All-Legacy.ps1", 99)}
                      variant="ghost"
                      className="h-6 w-6 p-0 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    >
                      {copiedIndex === 99 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <hr className="my-6" />

            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-1.5">
                <Key className="w-4 h-4 text-slate-700" />
                Cách 2: Các câu lệnh kiểm tra thủ công bằng Command Prompt (Admin)
              </h3>
              
              <div className="space-y-4 text-xs">
                <div className="border rounded-lg p-3 space-y-2">
                  <div className="flex justify-between items-center font-bold text-slate-800">
                    <span>1. Kiểm tra trạng thái kích hoạt Windows (Tổng quát)</span>
                    <span className="text-[10px] text-slate-500 font-normal">Command Prompt (Admin)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Xem Windows đã được kích hoạt vĩnh viễn hay có ngày hết hạn (KMS crack).</p>
                  <div className="bg-slate-900 text-slate-50 p-2 rounded-md font-mono text-[11px] flex justify-between items-center select-all">
                    <code>slmgr /xpr</code>
                    <Button
                      onClick={() => copyToClipboard("slmgr /xpr", 1)}
                      variant="ghost"
                      className="h-6 w-6 p-0 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    >
                      {copiedIndex === 1 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                </div>

                <div className="border rounded-lg p-3 space-y-2">
                  <div className="flex justify-between items-center font-bold text-slate-800">
                    <span>2. Xem thông tin giấy phép chi tiết (Kênh kích hoạt Windows)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Giúp xác định kênh kích hoạt là OEM (gốc máy), RETAIL (mua lẻ) hay VOLUME_KMSCLIENT (dấu hiệu KMS lậu).</p>
                  <div className="bg-slate-900 text-slate-50 p-2 rounded-md font-mono text-[11px] flex justify-between items-center select-all">
                    <code>slmgr /dli</code>
                    <Button
                      onClick={() => copyToClipboard("slmgr /dli", 2)}
                      variant="ghost"
                      className="h-6 w-6 p-0 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    >
                      {copiedIndex === 2 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                </div>

                <div className="border rounded-lg p-3 space-y-2">
                  <div className="flex justify-between items-center font-bold text-slate-800">
                    <span>3. Xem Key Windows gốc OEM (BIOS/UEFI)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Nếu lệnh này trả về dãy Key 25 ký tự, máy có bản quyền gốc đi kèm máy từ nhà sản xuất.</p>
                  <div className="bg-slate-900 text-slate-50 p-2 rounded-md font-mono text-[11px] flex justify-between items-center select-all">
                    <code>wmic path SoftwareLicensingService get OA3xOriginalProductKey</code>
                    <Button
                      onClick={() => copyToClipboard("wmic path SoftwareLicensingService get OA3xOriginalProductKey", 3)}
                      variant="ghost"
                      className="h-6 w-6 p-0 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    >
                      {copiedIndex === 3 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                </div>

                <div className="border rounded-lg p-3 space-y-2">
                  <div className="flex justify-between items-center font-bold text-slate-800">
                    <span>4. Kiểm tra bản quyền Microsoft Office</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Mở cmd dưới quyền Admin, chuyển vào thư mục Office và chạy lệnh status.</p>
                  <div className="bg-slate-900 text-slate-50 p-2 rounded-md font-mono text-[11px] space-y-2 select-all">
                    <div className="flex justify-between items-center">
                      <code>cd "C:\Program Files\Microsoft Office\Office16"</code>
                      <Button
                        onClick={() => copyToClipboard('cd "C:\\Program Files\\Microsoft Office\\Office16"', 4)}
                        variant="ghost"
                        className="h-6 w-6 p-0 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                      >
                        {copiedIndex === 4 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                    <div className="flex justify-between items-center border-t border-slate-800 pt-1.5">
                      <code>cscript ospp.vbs /dstatus</code>
                      <Button
                        onClick={() => copyToClipboard("cscript ospp.vbs /dstatus", 5)}
                        variant="ghost"
                        className="h-6 w-6 p-0 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                      >
                        {copiedIndex === 5 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* DRAWER CHI TIẾT PHẦN CỨNG & BẰNG CHỨNG CRACK */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent className="sm:max-w-xl overflow-y-auto" style={{ fontFamily: "var(--theme-font-family, inherit)" }}>
          <SheetHeader className="border-b pb-3">
            <SheetTitle className="text-base font-bold flex items-center gap-1.5">
              <Laptop className="w-4 h-4 text-slate-700" />
              Chi tiết kiểm tra bản quyền máy
            </SheetTitle>
            <SheetDescription className="text-xs">
              Nhân viên: <strong className="text-slate-900">{selectedRecord?.user}</strong> ({selectedRecord?.department})
            </SheetDescription>
          </SheetHeader>

          {selectedRecord && (
            <div className="py-4 space-y-6 text-xs">
              {/* Trạng thái Tổng kết */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Bản quyền Windows</p>
                  <div className="mt-1.5">{renderLicenseBadge(selectedRecord.winStatus)}</div>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Bản quyền Office</p>
                  <div className="mt-1.5">{renderLicenseBadge(selectedRecord.officeStatus)}</div>
                </div>
              </div>

              {/* Chi tiết phần cứng */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 border-b pb-1.5 flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                  Cấu hình phần cứng
                </h4>
                <div className="grid grid-cols-2 gap-y-3">
                  <div>
                    <p className="text-slate-400">Tên máy Hostname:</p>
                    <p className="font-semibold text-slate-900">{selectedRecord.hostname || "-"}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Thiết bị / Model:</p>
                    <p className="font-semibold text-slate-900">{selectedRecord.model || selectedRecord.deviceType || "-"}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">CPU:</p>
                    <p className="font-semibold text-slate-900 line-clamp-1" title={selectedRecord.cpu}>{selectedRecord.cpu || "-"}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Dung lượng RAM:</p>
                    <p className="font-semibold text-slate-900">{selectedRecord.ram || "-"}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Ổ đĩa cứng:</p>
                    <p className="font-semibold text-slate-900 line-clamp-1" title={selectedRecord.disk}>{selectedRecord.disk || "-"}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Card đồ hoạ GPU:</p>
                    <p className="font-semibold text-slate-900 line-clamp-1" title={selectedRecord.gpu}>{selectedRecord.gpu || "-"}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-slate-400">Serial Number (máy):</p>
                    <p className="font-semibold text-slate-950 font-mono">{selectedRecord.serialNumber || "-"}</p>
                  </div>
                </div>
              </div>

              {/* Chi tiết bản quyền hệ thống */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 border-b pb-1.5 flex items-center gap-1">
                  <Key className="w-3.5 h-3.5 text-slate-500" />
                  Chi tiết bản quyền & Activation
                </h4>
                <div className="space-y-3 bg-slate-50/50 p-3 rounded-lg border">
                  <div>
                    <p className="text-slate-400">HĐH Windows đang chạy:</p>
                    <p className="font-semibold text-slate-900">{selectedRecord.windows || "-"}</p>
                  </div>
                  {selectedRecord.windowsChannel && (
                    <div>
                      <p className="text-slate-400">Kênh kích hoạt Windows:</p>
                      <Badge className="mt-0.5 bg-slate-100 text-slate-700 hover:bg-slate-100 border-slate-300 font-mono text-[10px] font-normal" variant="outline">
                        {selectedRecord.windowsChannel}
                      </Badge>
                    </div>
                  )}
                  {selectedRecord.winKey && (
                    <div>
                      <p className="text-slate-400">Product Key Windows:</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="font-mono text-slate-900 bg-slate-100/80 px-1.5 py-0.5 rounded border border-slate-200/60 text-[11px] min-h-6 flex items-center select-all">
                          {showWinKey ? selectedRecord.winKey : maskProductKey(selectedRecord.winKey)}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-slate-400 hover:text-slate-600"
                          onClick={() => setShowWinKey(!showWinKey)}
                        >
                          {showWinKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </Button>
                      </div>
                    </div>
                  )}
                  {selectedRecord.oemKeyInFirmware && 
                   selectedRecord.oemKeyInFirmware !== "Khong" && 
                   selectedRecord.oemKeyInFirmware !== "Khong/Khong ap dung" && (
                    <div className="pt-2 border-t border-dashed">
                      <p className="text-blue-600 font-medium text-[11px]">Key bản quyền gốc BIOS (Firmware OEM):</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="font-mono text-blue-700 bg-blue-50/50 px-1.5 py-0.5 rounded border border-blue-200/40 text-[11px] min-h-6 flex items-center select-all font-semibold">
                          {showOemKey ? selectedRecord.oemKeyInFirmware : maskProductKey(selectedRecord.oemKeyInFirmware)}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-slate-400 hover:text-slate-600"
                          onClick={() => setShowOemKey(!showOemKey)}
                        >
                          {showOemKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </Button>
                      </div>
                    </div>
                  )}
                  {selectedRecord.officeVersion && (
                    <div className="pt-2 border-t">
                      <p className="text-slate-400">Phiên bản Office đang cài:</p>
                      <p className="font-semibold text-slate-900">{selectedRecord.officeVersion}</p>
                    </div>
                  )}
                  {selectedRecord.officeChannel && (
                    <div>
                      <p className="text-slate-400">Kênh kích hoạt Office:</p>
                      <Badge className="mt-0.5 bg-slate-100 text-slate-700 hover:bg-slate-100 border-slate-300 font-mono text-[10px] font-normal" variant="outline">
                        {selectedRecord.officeChannel}
                      </Badge>
                    </div>
                  )}
                  {selectedRecord.officeKey ? (
                    <div>
                      <p className="text-slate-400">Product Key Office (5 ký tự cuối):</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="font-mono text-slate-900 bg-slate-100/80 px-1.5 py-0.5 rounded border border-slate-200/60 text-[11px] min-h-6 flex items-center select-all">
                          {showOfficeKey ? selectedRecord.officeKey : maskProductKey(selectedRecord.officeKey)}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-slate-400 hover:text-slate-600"
                          onClick={() => setShowOfficeKey(!showOfficeKey)}
                        >
                          {showOfficeKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    selectedRecord.officeVersion && (
                      <div className="pt-2 border-t">
                        <p className="text-slate-400">Product Key Office:</p>
                        <p className="text-[11px] text-slate-500 font-medium italic mt-0.5">
                          {selectedRecord.officeInstalled === "Không" || selectedRecord.officeStatus === "KHONG CAI OFFICE" 
                            ? "Không cài đặt Office" 
                            : "Kích hoạt qua Tài khoản (O365 Subscription - Không dùng Key)"}
                        </p>
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Bằng chứng crack / Đối chiếu OEM */}
              {(selectedRecord.reinstallVerification || selectedRecord.crackTools || selectedRecord.suspiciousTasks || selectedRecord.notes) && (
                <div className="space-y-3">
                  <h4 className="font-bold text-red-700 border-b pb-1.5 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                    Dấu hiệu bất thường & Đối chiếu (IT Audit)
                  </h4>
                  <div className="space-y-3">
                    {selectedRecord.reinstallVerification && (
                      <div className="p-3 bg-slate-50 border rounded-lg">
                        <p className="font-bold text-slate-700 mb-1">Kiểm tra cài đè Windows:</p>
                        <p className={`leading-relaxed ${selectedRecord.reinstallVerification.includes("NGHI VAN") || selectedRecord.reinstallVerification.includes("BAT THUONG") ? "text-red-700 font-medium" : "text-emerald-700"}`}>
                          {selectedRecord.reinstallVerification}
                        </p>
                      </div>
                    )}

                    {selectedRecord.crackTools && (
                      <div className="p-3 bg-red-50/50 border border-red-200 text-red-800 rounded-lg space-y-1">
                        <p className="font-bold">Công cụ Crack phát hiện trong máy:</p>
                        <p className="font-mono text-[11px]">{selectedRecord.crackTools}</p>
                      </div>
                    )}

                    {selectedRecord.suspiciousTasks && (
                      <div className="p-3 bg-red-50/50 border border-red-200 text-red-800 rounded-lg space-y-1">
                        <p className="font-bold">Scheduled Task KMS lạ đang kích hoạt:</p>
                        <p className="font-mono text-[11px] leading-relaxed break-all">{selectedRecord.suspiciousTasks}</p>
                      </div>
                    )}

                    {selectedRecord.notes && (
                      <div>
                        <p className="text-slate-400">Ghi chú kiểm tra:</p>
                        <p className="text-slate-800 mt-1 font-medium bg-slate-50 p-2.5 rounded-lg border">{selectedRecord.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Thông tin kiểm tra */}
              <div className="pt-4 border-t text-[11px] text-slate-400 flex justify-between">
                <span>Ngày kiểm tra: {selectedRecord.checkDate || "-"}</span>
                <span>Người kiểm tra: {selectedRecord.checker || "-"}</span>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* DIALOG DÁN DỮ LIỆU KIỂM TRA (PASTE EXCELROW) */}
      <Dialog open={isImportTextOpen} onOpenChange={setIsImportTextOpen}>
        <DialogContent className="sm:max-w-lg" style={{ fontFamily: "var(--theme-font-family, inherit)" }}>
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Dán dữ liệu copy nhanh từ Script</DialogTitle>
            <DialogDescription className="text-xs">
              Nhân viên: <strong className="text-slate-900">{importTargetUser}</strong>.
              Hãy chạy script trên máy nhân viên đó, mở file <code>ExcelRow_&lt;hostname&gt;_&lt;date&gt;.txt</code> và sao chép toàn bộ dòng dữ liệu rồi dán vào đây.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="paste-data" className="font-semibold text-slate-700">Dòng dữ liệu (Copy nhanh từ file txt):</Label>
              <textarea
                id="paste-data"
                className="w-full h-24 p-2.5 font-mono text-[10px] border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-slate-50/50"
                placeholder="Dán dòng dữ liệu phân cách bằng TAB tại đây..."
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
              />
            </div>
            
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/50">
              <p className="font-bold text-slate-700 mb-1">Mẹo:</p>
              <p className="text-slate-500 leading-relaxed">
                Script PowerShell sau khi chạy sẽ tự động copy dòng dữ liệu này vào Clipboard. Bạn chỉ cần click chọn "Dán dữ liệu" của nhân viên đó, ấn <strong>Ctrl + V</strong> vào khung trên rồi ấn cập nhật.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsImportTextOpen(false);
                setImportText("");
                setImportTargetUser(null);
              }}
              className="text-xs h-8"
            >
              Hủy
            </Button>
            <Button
              onClick={handleImportTextSubmit}
              disabled={!importText}
              size="sm"
              className="text-xs h-8 bg-slate-900 text-white hover:bg-slate-800"
            >
              Cập nhật dữ liệu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG MAP NHÂN VIÊN THỦ CÔNG KHI KHÔNG KHỚP HOSTNAME */}
      <Dialog open={isManualMappingOpen} onOpenChange={setIsManualMappingOpen}>
        <DialogContent className="sm:max-w-md" style={{ fontFamily: "var(--theme-font-family, inherit)" }}>
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-1 text-orange-600">
              <AlertTriangle className="w-4 h-4" />
              Không tìm thấy máy tính khớp tự động
            </DialogTitle>
            <DialogDescription className="text-xs space-y-1">
              <div>
                Tệp CSV kiểm tra có tên máy là <strong className="text-slate-950">'{pendingCsvData?.["Tên máy (Hostname)"] || pendingCsvData?.["Hostname"]}'</strong> nhưng chưa khớp với nhân viên nào trên web.
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-slate-500">Loại tệp đang nhập:</span>
                <Badge variant="secondary" className="text-[10px] py-0 px-1.5 font-semibold text-slate-700 bg-slate-100 border border-slate-200">
                  {pendingCsvType === "result" ? "Kết quả Bản quyền" : "Thông số Kỹ thuật"}
                </Badge>
              </div>
              <div className="pt-1">
                Vui lòng chọn nhân viên thủ công để gắn kết quả này.
              </div>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label className="font-semibold text-slate-700">Chọn nhân viên để cập nhật dữ liệu:</Label>
              <Popover open={isMappingPopoverOpen} onOpenChange={setIsMappingPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={isMappingPopoverOpen}
                    className="w-full justify-between text-xs h-9 bg-white font-normal border-slate-200"
                  >
                    {isManualUserInput
                      ? "+ Nhập thông tin người dùng mới..."
                      : mappingUserTarget
                        ? searchableEmployees.find((emp) => emp.user.toLowerCase() === mappingUserTarget.toLowerCase())?.user || mappingUserTarget
                        : "Tìm kiếm và chọn nhân viên..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start" style={{ fontFamily: "var(--theme-font-family, inherit)" }}>
                  <Command className="border border-slate-200">
                    <CommandInput placeholder="Gõ tên nhân viên để tìm kiếm..." className="h-8 text-xs border-none focus:ring-0" />
                    <CommandList className="max-h-60 overflow-y-auto">
                      <CommandEmpty className="text-xs p-2 text-slate-500 text-center">Không tìm thấy nhân viên.</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value="manual-input-csv-user"
                          onSelect={() => {
                            setIsManualUserInput(true);
                            setMappingUserTarget("");
                            setIsMappingPopoverOpen(false);
                          }}
                          className="text-xs text-blue-600 font-semibold cursor-pointer"
                        >
                          + Nhập người sử dụng mới (Lưu kho, Dự phòng, Máy dùng chung...)
                        </CommandItem>
                        {searchableEmployees.map((emp) => (
                          <CommandItem
                            key={emp.user}
                            value={emp.user}
                            onSelect={(currentValue) => {
                              const target = searchableEmployees.find(e => e.user.toLowerCase() === currentValue.toLowerCase());
                              setMappingUserTarget(target ? target.user : currentValue);
                              setIsManualUserInput(false);
                              setIsMappingPopoverOpen(false);
                            }}
                            className="text-xs cursor-pointer flex justify-between items-center"
                          >
                            <span>
                              {emp.user} <span className="text-slate-400">({emp.department || "Chưa phân phòng"})</span>
                              {emp.hostname && <span className="text-blue-600 font-medium ml-1">- Máy: {emp.hostname}</span>}
                            </span>
                            {!isManualUserInput && mappingUserTarget.toLowerCase() === emp.user.toLowerCase() && (
                              <Check className="h-3.5 w-3.5 text-slate-900" />
                            )}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {isManualUserInput && (
              <div className="space-y-3 p-3 bg-blue-50/30 border border-blue-100 rounded-lg mt-2 animate-in fade-in-50 duration-200">
                <div className="space-y-1.5">
                  <Label className="text-blue-700 font-medium">Tên người sử dụng / Trạng thái thiết bị:</Label>
                  <Input
                    value={customUsername}
                    onChange={(e) => setCustomUsername(e.target.value)}
                    placeholder="Ví dụ: Máy lưu kho, Thiết bị dự phòng, ADMIN-PC..."
                    className="h-8 text-xs bg-white border-blue-200 focus-visible:ring-blue-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-slate-600 font-medium">Phòng ban / Vị trí đặt máy:</Label>
                  <Input
                    value={customDepartment}
                    onChange={(e) => setCustomDepartment(e.target.value)}
                    placeholder="Ví dụ: Kho IT, Phòng máy chủ, Chưa cấp phát..."
                    className="h-8 text-xs bg-white border-slate-200"
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsManualMappingOpen(false);
                setPendingCsvData(null);
                setPendingCsvType(null);
                setMappingUserTarget("");
                setIsManualUserInput(false);
                setCustomUsername("");
                setCustomDepartment("");
              }}
              className="text-xs h-8"
            >
              Hủy bỏ
            </Button>
            <Button
              onClick={handleConfirmManualMapping}
              disabled={isManualUserInput ? !customUsername.trim() : !mappingUserTarget}
              size="sm"
              className="text-xs h-8 bg-slate-900 text-white hover:bg-slate-800"
            >
              Xác nhận gán dữ liệu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG CHỈNH SỬA BẢN GHI TRỰC TIẾP */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto" style={{ fontFamily: "var(--theme-font-family, inherit)" }}>
          <DialogHeader className="border-b pb-3">
            <DialogTitle className="text-sm font-bold flex items-center gap-1.5 text-slate-800">
              <Edit className="w-4 h-4" />
              Chỉnh sửa thông tin bản quyền & máy tính
            </DialogTitle>
            <DialogDescription className="text-xs">
              Mã nhân viên / Người dùng: <strong className="text-slate-900">{editForm?.user}</strong>. Các thay đổi sẽ cập nhật trực tiếp lên hệ thống.
            </DialogDescription>
          </DialogHeader>

          {editForm && (
            <div className="space-y-4 py-4 text-xs">
              {/* Form 2 cột */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* CỘT 1: THÔNG TIN CHUNG */}
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-800 border-b pb-1">Thông tin nhân sự & Máy tính</h4>
                  
                  <div className="space-y-1">
                    <Label className="text-slate-600">Người sử dụng:</Label>
                    <Popover open={isEditUserPopoverOpen} onOpenChange={setIsEditUserPopoverOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={isEditUserPopoverOpen}
                          className="w-full justify-between text-xs h-8 bg-white font-normal border-slate-200"
                        >
                          {editForm.user
                            ? searchableEmployees.find((emp) => emp.user.toLowerCase() === editForm.user.toLowerCase())?.user || editForm.user
                            : "Tìm kiếm và chọn nhân sự..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start" style={{ fontFamily: "var(--theme-font-family, inherit)" }}>
                        <Command className="border border-slate-200">
                          <CommandInput placeholder="Gõ tên nhân viên để tìm kiếm..." className="h-8 text-xs border-none focus:ring-0" />
                          <CommandList className="max-h-60 overflow-y-auto">
                            <CommandEmpty className="text-xs p-2 text-slate-500 text-center">Không tìm thấy nhân viên.</CommandEmpty>
                            <CommandGroup>
                              <CommandItem
                                value="manual-input-new-user"
                                onSelect={() => {
                                  setEditForm({ ...editForm, user: "", department: "" });
                                  setIsEditUserPopoverOpen(false);
                                }}
                                className="text-xs text-blue-600 font-semibold cursor-pointer"
                              >
                                + Nhập nhân sự mới (chưa có trong danh sách)
                              </CommandItem>
                              {searchableEmployees.map((emp) => (
                                <CommandItem
                                  key={emp.user}
                                  value={emp.user}
                                  onSelect={(currentValue) => {
                                    const target = searchableEmployees.find(e => e.user.toLowerCase() === currentValue.toLowerCase());
                                    const selectedVal = target ? target.user : currentValue;
                                    const matched = data.find(r => r.user.toLowerCase() === selectedVal.toLowerCase());
                                    
                                    setEditForm({
                                      ...editForm,
                                      user: selectedVal,
                                      department: target?.department || matched?.department || editForm.department || ""
                                    });
                                    setIsEditUserPopoverOpen(false);
                                  }}
                                  className="text-xs cursor-pointer flex justify-between items-center"
                                >
                                  <span>
                                    {emp.user} <span className="text-slate-400">({emp.department || "Chưa phân phòng"})</span>
                                  </span>
                                  {editForm.user.toLowerCase() === emp.user.toLowerCase() && (
                                    <Check className="h-3.5 w-3.5 text-slate-900" />
                                  )}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  {(!searchableEmployees.some(emp => emp.user.toLowerCase() === editForm.user.toLowerCase()) || editForm.user === "") && (
                    <div className="space-y-1 mt-2">
                      <Label className="text-slate-600 font-medium text-blue-600">Nhập tên nhân sự mới:</Label>
                      <Input
                        value={editForm.user}
                        onChange={(e) => setEditForm({ ...editForm, user: e.target.value })}
                        placeholder="Nhập họ và tên nhân viên..."
                        className="h-8 text-xs bg-white border-blue-200 focus-visible:ring-blue-400"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label className="text-slate-600">Phòng ban:</Label>
                    <Input
                      value={editForm.department}
                      onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                      className="h-8 text-xs bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-slate-600">Tên máy (Hostname):</Label>
                    <Input
                      value={editForm.hostname}
                      onChange={(e) => setEditForm({ ...editForm, hostname: e.target.value })}
                      className="h-8 text-xs bg-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-slate-600">Loại thiết bị:</Label>
                    <Select
                      value={editForm.deviceType}
                      onValueChange={(val) => setEditForm({ ...editForm, deviceType: val })}
                    >
                      <SelectTrigger className="h-8 text-xs bg-white">
                        <SelectValue placeholder="Chọn thiết bị..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PC" className="text-xs">PC</SelectItem>
                        <SelectItem value="Laptop" className="text-xs">Laptop</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* CỘT 2: TRẠNG THÁI BẢN QUYỀN */}
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-800 border-b pb-1">Trạng thái Bản quyền</h4>
                  
                  <div className="space-y-1">
                    <Label className="text-slate-600">Windows Version:</Label>
                    <Input
                      value={editForm.windows}
                      onChange={(e) => setEditForm({ ...editForm, windows: e.target.value })}
                      placeholder="Ví dụ: Windows 10 Pro"
                      className="h-8 text-xs bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-slate-600">Trạng thái Windows:</Label>
                    <Select
                      value={editForm.winStatus}
                      onValueChange={(val) => setEditForm({ ...editForm, winStatus: val })}
                    >
                      <SelectTrigger className="h-8 text-xs bg-white">
                        <SelectValue placeholder="Chọn trạng thái..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CHINH HANG (Genuine)" className="text-xs">Chính hãng (Genuine)</SelectItem>
                        <SelectItem value="VI PHAM - DUNG CRACK" className="text-xs">Vi phạm (Crack)</SelectItem>
                        <SelectItem value="CHUA KICH HOAT" className="text-xs">Chưa kích hoạt</SelectItem>
                        <SelectItem value="CAN KIEM TRA THU CONG" className="text-xs">Cần kiểm tra thủ công</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-slate-600">Product Key Windows:</Label>
                    <Input
                      value={editForm.winKey}
                      onChange={(e) => setEditForm({ ...editForm, winKey: e.target.value })}
                      placeholder="Không bắt buộc"
                      className="h-8 text-xs bg-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-slate-600">Office đã cài:</Label>
                    <Select
                      value={editForm.officeInstalled}
                      onValueChange={(val) => setEditForm({ ...editForm, officeInstalled: val })}
                    >
                      <SelectTrigger className="h-8 text-xs bg-white">
                        <SelectValue placeholder="Đã cài Office?" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Co" className="text-xs">Có cài đặt</SelectItem>
                        <SelectItem value="Không" className="text-xs">Không cài đặt</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-slate-600">Trạng thái Office:</Label>
                    <Select
                      value={editForm.officeStatus}
                      onValueChange={(val) => setEditForm({ ...editForm, officeStatus: val })}
                    >
                      <SelectTrigger className="h-8 text-xs bg-white">
                        <SelectValue placeholder="Chọn trạng thái..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CHINH HANG (Genuine)" className="text-xs">Chính hãng (Genuine)</SelectItem>
                        <SelectItem value="VI PHAM - DUNG CRACK" className="text-xs">Vi phạm (Crack)</SelectItem>
                        <SelectItem value="CHUA KICH HOAT" className="text-xs">Chưa kích hoạt</SelectItem>
                        <SelectItem value="KHONG CAI OFFICE" className="text-xs">Không cài Office</SelectItem>
                        <SelectItem value="CAN KIEM TRA THU CONG" className="text-xs">Cần kiểm tra thủ công</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-slate-600">Product Key Office (5 ký tự cuối):</Label>
                    <Input
                      value={editForm.officeKey}
                      onChange={(e) => setEditForm({ ...editForm, officeKey: e.target.value })}
                      placeholder="Không bắt buộc"
                      className="h-8 text-xs bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* THÔNG TIN PHẦN CỨNG CHI TIẾT */}
              <div className="space-y-3 pt-3 border-t">
                <h4 className="font-bold text-slate-800 border-b pb-1">Cấu hình kỹ thuật phần cứng</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1 col-span-2 sm:col-span-1">
                    <Label className="text-slate-600">Model:</Label>
                    <Input
                      value={editForm.model || ""}
                      onChange={(e) => setEditForm({ ...editForm, model: e.target.value })}
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="space-y-1 col-span-2 sm:col-span-1">
                    <Label className="text-slate-600">Serial Number:</Label>
                    <Input
                      value={editForm.serialNumber || ""}
                      onChange={(e) => setEditForm({ ...editForm, serialNumber: e.target.value })}
                      className="h-8 text-xs bg-white font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-slate-600">CPU:</Label>
                    <Input
                      value={editForm.cpu || ""}
                      onChange={(e) => setEditForm({ ...editForm, cpu: e.target.value })}
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-slate-600">RAM:</Label>
                    <Input
                      value={editForm.ram || ""}
                      onChange={(e) => setEditForm({ ...editForm, ram: e.target.value })}
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* GHI CHÚ */}
              <div className="space-y-1 pt-3 border-t">
                <Label className="text-slate-600 font-semibold">Ghi chú kiểm tra (IT audit):</Label>
                <textarea
                  value={editForm.notes || ""}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="w-full h-16 p-2 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white text-xs animate-none"
                  placeholder="Nhập ghi chú thêm hoặc bằng chứng KMS..."
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 border-t pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsEditOpen(false);
                setEditingRecord(null);
              }}
              className="text-xs h-8"
            >
              Hủy bỏ
            </Button>
            <Button
              onClick={() => editForm && handleSaveEdit(editForm)}
              size="sm"
              className="text-xs h-8 bg-slate-900 text-white hover:bg-slate-800"
            >
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>

      {/* Modal Xem trước, In ấn & Xuất PDF Báo cáo kiểm định bản quyền */}
      <LicenseAuditReportModal
        open={isAuditReportModalOpen}
        onOpenChange={setIsAuditReportModalOpen}
        data={data}
        config={{
          winPrice,
          officePrice,
          officeFamilyPrice,
          useSharedOffice,
          officeSharedUsersCount,
        }}
      />

      {/* TEMPLATE IN ẤN BÁO CÁO TOÀN DIỆN (Chỉ hiển thị khi in qua trình duyệt Ctrl+P) */}
      <div className="hidden print:block p-8 w-full bg-white text-black print-container" style={{ fontFamily: printTheme.fontFamily }}>
        <style>{`
          @media print {
            @page {
              size: A4;
              margin: 15mm 15mm 15mm 15mm;
            }
            body {
              background-color: #fff !important;
              color: #000 !important;
            }
            .print-container {
              padding: 0 !important;
              margin: 0 !important;
              background-color: #fff !important;
              color: #000 !important;
            }
            table {
              page-break-inside: auto;
              width: 100% !important;
            }
            tr {
              page-break-inside: avoid;
              page-break-after: auto;
            }
            thead {
              display: table-header-group;
            }
          }
        `}</style>

        {/* Thông tin doanh nghiệp & Phân loại tài liệu */}
        <div className="flex justify-between items-start pb-4 border-b-2 border-black">
          <div className="text-left" style={{ fontSize: printTheme.sizes.small }}>
            <strong className="uppercase block font-bold text-black tracking-wider">
              CÔNG TY TNHH KIÊN THÀNH TÍN
            </strong>
            <span className="font-semibold text-slate-700 block mt-0.5">
              Khối Vận hành Công nghệ Thông tin (ITO)
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              Phòng Quản trị Hạ tầng & An toàn Thông tin
            </span>
          </div>

          <div className="text-right" style={{ fontSize: printTheme.sizes.small }}>
            <span className="font-bold text-slate-900 block tracking-wide">
              MÃ TÀI LIỆU: KTT-ITO-LIC-2026
            </span>
            <span className="text-[10px] uppercase font-semibold text-red-600 border border-red-400 px-1.5 py-0.5 rounded inline-block mt-0.5">
              Lưu hành nội bộ - Bảo mật
            </span>
            <span className="italic text-slate-500 block mt-1">
              Thời gian lập: {new Date().toLocaleDateString("vi-VN")}
            </span>
          </div>
        </div>

        {/* Tiêu đề Báo cáo */}
        <div className="text-center my-6">
          <h1 className="font-bold uppercase text-black" style={{ fontSize: printTheme.sizes.title }}>
            BÁO CÁO KẾT QUẢ KIỂM ĐỊNH BẢN QUYỀN HỆ THỐNG VÀ PHƯƠNG ÁN XỬ LÝ
          </h1>
          <p className="italic text-slate-600 mt-1" style={{ fontSize: printTheme.sizes.small }}>
            (V/v: Rà soát tính hợp pháp bản quyền Windows, Office và đề xuất phương án khắc phục)
          </p>
        </div>

        <div className="space-y-1.5 mb-5" style={{ fontSize: printTheme.sizes.body }}>
          <p>
            <strong>Kính gửi:</strong>{" "}
            <span>- Ban Giám đốc (BOD) Công ty TNHH Kiên Thành Tín</span>
            <br />
            <span className="ml-[65px]">- Khối Vận hành Công nghệ Thông tin (IT Operations - ITO)</span>
          </p>
          <p className="text-justify leading-relaxed mt-2">
            Căn cứ kết quả kiểm tra tự động hệ thống bản quyền trên từng máy tính nhân viên ngày <strong>{new Date().toLocaleDateString("vi-VN")}</strong>, bộ phận IT xin kính trình Ban Giám đốc và Khối Vận hành CNTT báo cáo chi tiết và phương án xử lý như sau:
          </p>
        </div>

        {/* I. TỔNG QUAN TÌNH TRẠNG BẢN QUYỀN */}
        <div className="mb-6">
          <h2 className="font-bold uppercase border-l-4 border-black pl-2 mb-3" style={{ fontSize: printTheme.sizes.subtitle }}>
            I. TỔNG QUAN TÌNH TRẠNG BẢN QUYỀN TOÀN HỆ THỐNG
          </h2>

          <p className="font-semibold text-xs mb-1.5">1. Tỷ lệ kiểm tra & Tuân thủ bản quyền:</p>
          <table className="w-full border-collapse border border-black text-left mb-4" style={{ fontSize: printTheme.sizes.tableCell }}>
            <thead>
              <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                <th className="border border-black p-1.5 text-center font-bold w-12">STT</th>
                <th className="border border-black p-1.5 font-bold">Chỉ số kiểm định</th>
                <th className="border border-black p-1.5 font-bold text-center">Số lượng</th>
                <th className="border border-black p-1.5 font-bold text-center">Tỷ lệ</th>
                <th className="border border-black p-1.5 font-bold">Đánh giá kỹ thuật IT</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-black p-1.5 text-center">1</td>
                <td className="border border-black p-1.5">Tổng số máy tính trong công ty</td>
                <td className="border border-black p-1.5 text-center font-bold">{auditStats.total} máy</td>
                <td className="border border-black p-1.5 text-center font-semibold">100%</td>
                <td className="border border-black p-1.5">Bao gồm toàn bộ PC và Laptop</td>
              </tr>
              <tr>
                <td className="border border-black p-1.5 text-center">2</td>
                <td className="border border-black p-1.5">Số máy đã kiểm tra tự động</td>
                <td className="border border-black p-1.5 text-center font-bold">{auditStats.checked} máy</td>
                <td className="border border-black p-1.5 text-center font-semibold">{auditStats.auditRate}%</td>
                <td className="border border-black p-1.5">Đã chạy script thu thập bản quyền</td>
              </tr>
              <tr>
                <td className="border border-black p-1.5 text-center">3</td>
                <td className="border border-black p-1.5">Số máy chưa kiểm tra</td>
                <td className="border border-black p-1.5 text-center font-bold">{auditStats.unchecked} máy</td>
                <td className="border border-black p-1.5 text-center font-semibold">{100 - auditStats.auditRate}%</td>
                <td className="border border-black p-1.5">Nhân sự vắng mặt hoặc máy lưu kho</td>
              </tr>
              <tr className="bg-slate-50">
                <td className="border border-black p-1.5 text-center font-bold">4</td>
                <td className="border border-black p-1.5 font-bold">Số máy ĐẠT TIÊU CHUẨN (Hợp lệ 100%)</td>
                <td className="border border-black p-1.5 text-center font-bold">{auditStats.compliantCount} máy</td>
                <td className="border border-black p-1.5 text-center font-bold">{auditStats.complianceRate}%</td>
                <td className="border border-black p-1.5">Bản quyền chính hãng, sạch mã độc</td>
              </tr>
              <tr className="bg-slate-50">
                <td className="border border-black p-1.5 text-center font-bold">5</td>
                <td className="border border-black p-1.5 font-bold text-red-700">Số máy KHÔNG ĐẠT (Vi phạm / Cần xử lý)</td>
                <td className="border border-black p-1.5 text-center font-bold text-red-700">{auditStats.nonCompliantCount} máy</td>
                <td className="border border-black p-1.5 text-center font-bold text-red-700">{100 - auditStats.complianceRate}%</td>
                <td className="border border-black p-1.5 text-red-700">Dùng crack, sai phiên bản hoặc dính task ngầm</td>
              </tr>
            </tbody>
          </table>

          {/* Bảng phân loại Windows & Office */}
          <div className="grid grid-cols-2 gap-4 my-3">
            <div>
              <p className="font-semibold text-xs mb-1">2. Phân loại Bản quyền Windows:</p>
              <table className="w-full border-collapse border border-black text-left" style={{ fontSize: printTheme.sizes.tableCell }}>
                <thead>
                  <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                    <th className="border border-black p-1.5 font-bold">Phân loại</th>
                    <th className="border border-black p-1.5 font-bold text-center">Số máy</th>
                    <th className="border border-black p-1.5 font-bold">Phương án</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-1.5">Windows đúng bản quyền</td>
                    <td className="border border-black p-1.5 text-center font-bold">{auditStats.winGenuineCount}</td>
                    <td className="border border-black p-1.5 text-[10px]">Hợp lệ 100%</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5 text-red-700">Windows Crack / KMS</td>
                    <td className="border border-black p-1.5 text-center font-bold text-red-700">{auditStats.winCrackCount}</td>
                    <td className="border border-black p-1.5 text-[10px]">Mua bổ sung Win 11 Pro</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5">Windows Sai phiên bản (Có key BIOS)</td>
                    <td className="border border-black p-1.5 text-center font-bold">{auditStats.winWrongEditionCount}</td>
                    <td className="border border-black p-1.5 text-[10px] font-bold">Cài lại key BIOS (0đ)</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5">Chưa kích hoạt / Cần kiểm tra</td>
                    <td className="border border-black p-1.5 text-center font-bold">{auditStats.winUnlicensedCount + auditStats.winManualCount}</td>
                    <td className="border border-black p-1.5 text-[10px]">Đối chiếu hóa đơn/mua mới</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <p className="font-semibold text-xs mb-1">3. Phân loại Bản quyền Office:</p>
              <table className="w-full border-collapse border border-black text-left" style={{ fontSize: printTheme.sizes.tableCell }}>
                <thead>
                  <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                    <th className="border border-black p-1.5 font-bold">Phân loại</th>
                    <th className="border border-black p-1.5 font-bold text-center">Số máy</th>
                    <th className="border border-black p-1.5 font-bold">Phương án</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-1.5">Office Chính hãng / M365</td>
                    <td className="border border-black p-1.5 text-center font-bold">{auditStats.officeGenuineCount}</td>
                    <td className="border border-black p-1.5 text-[10px]">Hợp lệ 100%</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5 text-red-700">Office Crack / KMS / Ohook</td>
                    <td className="border border-black p-1.5 text-center font-bold text-red-700">{auditStats.officeCrackCount}</td>
                    <td className="border border-black p-1.5 text-[10px]">Gỡ crack, cấp M365</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5">Office chưa kích hoạt</td>
                    <td className="border border-black p-1.5 text-center font-bold">{auditStats.officeUnlicensedCount}</td>
                    <td className="border border-black p-1.5 text-[10px]">Cấp tài khoản bản quyền</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5 text-slate-500 italic">Không cài Office</td>
                    <td className="border border-black p-1.5 text-center font-bold">{auditStats.officeNotInstalledCount}</td>
                    <td className="border border-black p-1.5 text-[10px]">Không phát sinh chi phí</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* II. DANH SÁCH CÁC MÁY KHÔNG ĐẠT TIÊU CHUẨN */}
        <div className="mb-6">
          <h2 className="font-bold uppercase border-l-4 border-black pl-2 mb-3" style={{ fontSize: printTheme.sizes.subtitle }}>
            II. DANH SÁCH CÁC MÁY TÍNH KHÔNG ĐẠT TIÊU CHUẨN ({auditStats.nonCompliantCount} máy)
          </h2>
          <table className="w-full border-collapse border border-black text-left mb-2" style={{ fontSize: printTheme.sizes.tableCell }}>
            <thead>
              <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                <th className="border border-black p-1.5 text-center font-bold w-9">STT</th>
                <th className="border border-black p-1.5 font-bold">Người sử dụng</th>
                <th className="border border-black p-1.5 font-bold">Phòng ban</th>
                <th className="border border-black p-1.5 font-bold">Tên máy (Host)</th>
                <th className="border border-black p-1.5 font-bold">Lỗi vi phạm chính</th>
                <th className="border border-black p-1.5 font-bold text-center">Rủi ro</th>
                <th className="border border-black p-1.5 font-bold text-right">Chi phí dự kiến</th>
              </tr>
            </thead>
            <tbody>
              {auditStats.nonCompliantRecords.map((row, idx) => (
                <tr key={idx}>
                  <td className="border border-black p-1.5 text-center font-mono">{idx + 1}</td>
                  <td className="border border-black p-1.5 font-bold">{row.user}</td>
                  <td className="border border-black p-1.5">{row.department}</td>
                  <td className="border border-black p-1.5 font-mono">{row.hostname}</td>
                  <td className="border border-black p-1.5 text-red-700 text-[10px]">{row.violationSummary}</td>
                  <td className="border border-black p-1.5 text-center font-bold text-[9px]">{row.riskLevel}</td>
                  <td className="border border-black p-1.5 text-right font-medium">
                    {row.calculatedCost > 0 ? `${row.calculatedCost.toLocaleString("vi-VN")} đ` : "0 đ (OEM BIOS)"}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td colSpan={6} className="border border-black p-2 text-right uppercase">
                  Tổng kinh phí đề xuất khắc phục ({auditStats.nonCompliantCount} máy):
                </td>
                <td className="border border-black p-2 text-right text-red-700 font-bold">
                  {auditStats.totalEstimatedCost.toLocaleString("vi-VN")} đ
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* III. BÁO CÁO CHI TIẾT TỪNG MÁY VI PHẠM & PHƯƠNG ÁN XỬ LÝ */}
        <div className="mb-6">
          <h2 className="font-bold uppercase border-l-4 border-black pl-2 mb-3" style={{ fontSize: printTheme.sizes.subtitle }}>
            III. BÁO CÁO CHI TIẾT TỪNG MÁY VI PHẠM & PHƯƠNG ÁN XỬ LÝ CỤ THỂ
          </h2>
          <table className="w-full border-collapse border border-black text-left" style={{ fontSize: printTheme.sizes.tableCell }}>
            <thead>
              <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                <th className="border border-black p-1.5 text-center font-bold w-8">STT</th>
                <th className="border border-black p-1.5 font-bold w-36">Máy & Người dùng</th>
                <th className="border border-black p-1.5 font-bold w-36">Hiện trạng Win / Office</th>
                <th className="border border-black p-1.5 font-bold w-44">Bằng chứng kỹ thuật</th>
                <th className="border border-black p-1.5 font-bold">Phương án xử lý cụ thể của IT</th>
                <th className="border border-black p-1.5 font-bold text-right w-24">Chi phí</th>
              </tr>
            </thead>
            <tbody>
              {auditStats.nonCompliantRecords.map((row, idx) => (
                <tr key={idx}>
                  <td className="border border-black p-1.5 text-center font-mono align-top">{idx + 1}</td>
                  <td className="border border-black p-1.5 align-top">
                    <span className="font-bold block text-xs">{row.user}</span>
                    <span className="text-[10px] text-slate-600 block">{row.department}</span>
                    <span className="text-[10px] font-mono block">{row.hostname} ({row.deviceType})</span>
                  </td>
                  <td className="border border-black p-1.5 align-top space-y-0.5 text-[10px]">
                    <div><strong>Win:</strong> {row.windows || "Chưa rõ"} ({row.winClassification})</div>
                    <div><strong>Office:</strong> {row.officeVersion || "Không cài"} ({row.officeClassification})</div>
                  </td>
                  <td className="border border-black p-1.5 align-top">
                    {row.technicalEvidences.length > 0 ? (
                      <ul className="list-disc pl-3 text-[9.5px] text-red-700">
                        {row.technicalEvidences.map((ev, i) => (
                          <li key={i} className="leading-tight">{ev}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-slate-400 italic text-[10px]">Chưa phát hiện tool crack</span>
                    )}
                    {row.canReuseOemBios && (
                      <p className="mt-0.5 text-[9px] font-bold text-emerald-800">
                        OEM Key BIOS: {row.oemKeyInFirmware}
                      </p>
                    )}
                  </td>
                  <td className="border border-black p-1.5 align-top text-[10px] leading-relaxed">
                    {row.actionPlan}
                  </td>
                  <td className="border border-black p-1.5 text-right font-semibold text-xs align-top">
                    {row.calculatedCost > 0 ? `${row.calculatedCost.toLocaleString("vi-VN")} đ` : "0 đ"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* IV. DỰ TOÁN KINH PHÍ & LỘ TRÌNH */}
        <div className="mb-8" style={{ fontSize: printTheme.sizes.body }}>
          <h2 className="font-bold uppercase border-l-4 border-black pl-2 mb-3" style={{ fontSize: printTheme.sizes.subtitle }}>
            IV. DỰ TOÁN KINH PHÍ VÀ LỘ TRÌNH THỰC HIỆN
          </h2>
          <div className="bg-slate-50 p-3 border border-black rounded space-y-1.5 text-xs mb-3">
            <div className="flex justify-between">
              <span>Mua bổ sung bản quyền Windows 11 Pro:</span>
              <strong>{auditStats.winCost.toLocaleString("vi-VN")} VNĐ</strong>
            </div>
            <div className="flex justify-between">
              <span>Mua bổ sung bản quyền Office (Microsoft 365):</span>
              <strong>{auditStats.officeCost.toLocaleString("vi-VN")} VNĐ</strong>
            </div>
            <div className="flex justify-between text-emerald-800 font-semibold">
              <span>Tiết kiệm nhờ tái sử dụng OEM BIOS Key ({auditStats.oemReusableCount} máy):</span>
              <strong>-{auditStats.savedCostFromOem.toLocaleString("vi-VN")} VNĐ</strong>
            </div>
            <div className="flex justify-between pt-1 border-t border-black font-bold text-red-700 text-sm">
              <span>TỔNG KINH PHÍ ĐỀ XUẤT:</span>
              <span>{auditStats.totalEstimatedCost.toLocaleString("vi-VN")} VNĐ</span>
            </div>
          </div>
        </div>

        {/* V. CHỮ KÝ DUYỆT 3 BÊN */}
        <div className="grid grid-cols-3 gap-4 text-center mt-10" style={{ fontSize: printTheme.sizes.body }}>
          <div>
            <p className="font-bold uppercase">Người lập báo cáo</p>
            <p className="italic text-[10px] text-slate-500" style={{ fontSize: printTheme.sizes.small }}>(Ký và ghi rõ họ tên)</p>
            <div className="h-20"></div>
            <p className="font-semibold">Bộ phận IT Admin</p>
          </div>
          <div>
            <p className="font-bold uppercase">Khối Vận hành CNTT (ITO)</p>
            <p className="italic text-[10px] text-slate-500" style={{ fontSize: printTheme.sizes.small }}>(Xác nhận & Thẩm định kỹ thuật)</p>
            <div className="h-20"></div>
            <p className="font-semibold">Trưởng bộ phận ITO</p>
          </div>
          <div>
            <p className="font-bold uppercase">Ban Giám đốc (BOD)</p>
            <p className="italic text-[10px] text-slate-500" style={{ fontSize: printTheme.sizes.small }}>(Phê duyệt kinh phí & Phương án)</p>
            <div className="h-20"></div>
            <p className="font-semibold">Tổng Giám đốc</p>
          </div>
        </div>
      </div>
    </div>
  );
}
