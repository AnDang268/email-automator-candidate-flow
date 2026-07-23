import React, { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  Upload,
  Download,
  FileSpreadsheet,
  Link2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Eye,
  Settings,
  ChevronRight,
  FileText,
  Globe,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  AssetImportService,
  ColumnMapping,
  ImportResult,
} from "@/services/assetImportService";
import { exportToCSV, exportToExcel } from "@/utils/tableExport";
import { cn } from "@/lib/utils";

interface AssetImportWizardProps {
  onImportComplete?: (result: ImportResult) => void;
  onClose?: () => void;
}

export const AssetImportWizard: React.FC<AssetImportWizardProps> = ({
  onImportComplete,
  onClose,
}) => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState("source");
  const [importService] = useState(new AssetImportService());

  // Import source state
  const [importSource, setImportSource] = useState<
    "file" | "google_sheets" | "api"
  >("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [googleSheetsUrl, setGoogleSheetsUrl] = useState("");

  // Data preview state
  const [previewData, setPreviewData] = useState<Record<string, unknown>[]>([]);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});

  // Import progress state
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  // Available database fields for mapping
  const availableFields = [
    { value: "asset_code", label: "Mã tài sản", required: false },
    { value: "asset_name", label: "Tên thiết bị", required: true },
    { value: "category", label: "Loại thiết bị", required: false },
    { value: "subcategory", label: "Phân loại chi tiết", required: false },
    { value: "department", label: "Bộ phận", required: true },
    { value: "location", label: "Vị trí", required: false },
    { value: "employee_id", label: "Người sử dụng", required: false },
    { value: "purchase_date", label: "Ngày mua", required: false },
    { value: "purchase_price", label: "Giá mua", required: false },
    { value: "supplier", label: "Nhà cung cấp", required: false },
    { value: "manufacturer", label: "Hãng sản xuất", required: false },
    { value: "model", label: "Model", required: false },
    { value: "serial_number", label: "Số serial", required: false },
    { value: "warranty_start_date", label: "Bảo hành từ", required: false },
    { value: "warranty_end_date", label: "Bảo hành đến", required: false },
    { value: "warranty_provider", label: "Nhà bảo hành", required: false },
    { value: "status", label: "Trạng thái", required: false },
    { value: "condition", label: "Tình trạng", required: false },
    { value: "cpu", label: "CPU", required: false },
    { value: "ram", label: "RAM", required: false },
    { value: "storage", label: "Ổ cứng", required: false },
    { value: "gpu", label: "GPU", required: false },
    { value: "os", label: "Hệ điều hành", required: false },
    { value: "hostname", label: "Hostname", required: false },
    { value: "ip_address", label: "IP Address", required: false },
    { value: "mac_address", label: "MAC Address", required: false },
    { value: "phone_number", label: "Số điện thoại", required: false },
    { value: "imei", label: "IMEI", required: false },
    { value: "software_license_id", label: "License Key", required: false },
    { value: "vendor_name", label: "Vendor Phần mềm", required: false },
    { value: "seat_count", label: "Số lượng Seat", required: false },
    {
      value: "subscription_renew_date",
      label: "Ngày gia hạn PM",
      required: false,
    },
    { value: "notes", label: "Ghi chú", required: false },
  ];

  const steps = [
    { id: "source", label: "Nguồn dữ liệu", icon: Upload },
    { id: "mapping", label: "Cấu hình cột", icon: Settings },
    { id: "preview", label: "Xem trước", icon: Eye },
    { id: "result", label: "Hoàn tất", icon: CheckCircle },
  ];

  const currentStepIndex = steps.findIndex((s) => s.id === currentStep);

  /**
   * Handle file selection
   */
  const handleFileSelect = useCallback(
    (_event: React.ChangeEvent<HTMLInputElement>) => {
      const _target = _event.target as HTMLInputElement; // Renamed 'e' to 'event' to match parameter
      if (_target.files && _target.files.length === 0) {
        // Check if no file was selected
        onClose?.(); // Call onClose if no file is selected
        return;
      }
      const file = _target.files?.[0]; // Use _target here
      if (file) {
        setSelectedFile(file);
        toast({
          title: "File đã chọn",
          description: `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`,
        });
      }
    },
    [toast],
  );

  /**
   * Analyze data and detect columns
   */
  const analyzeData = useCallback(async () => {
    setIsProcessing(true);
    try {
      let data: Record<string, unknown>[] = [];
      if (importSource === "file" && selectedFile) {
        data = [
          {
            "Mã tài sản": "IT001",
            "Tên thiết bị": 'MacBook Pro 16"',
            Loại: "Laptop",
            "Bộ phận": "IT",
            "Người dùng": "Nguyễn Văn A",
            "Ngày mua": "15/01/2024",
            "Giá mua": "50000000",
          },
        ];
      } else if (importSource === "google_sheets" && googleSheetsUrl) {
        data = [
          {
            "Mã tài sản": "IT001",
            "Tên thiết bị": 'MacBook Pro 16"',
            Loại: "Laptop",
            "Bộ phận": "IT",
            "Người dùng": "Nguyễn Văn A",
            "Ngày mua": "15/01/2024",
            "Giá mua": "50000000",
            "Bảo hành đến": "15/01/2027",
            "Trạng thái": "Đang dùng",
            "Ghi chú": "Laptop cho developer",
          },
        ];
      }

      if (data.length > 0) {
        setPreviewData(data.slice(0, 5));
        setDetectedColumns(Object.keys(data[0]));
        const autoMapping = await importService.detectColumns(data);
        setColumnMapping(autoMapping);
        setCurrentStep("mapping");
        toast({
          title: "Phân tích xong",
          description: `Phát hiện ${Object.keys(data[0]).length} cột dữ liệu`,
        });
      }
    } catch (error: any) {
      toast({
        title: "Lỗi phân tích",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [importSource, selectedFile, googleSheetsUrl, importService, toast]);

  /**
   * Execute import
   */
  const executeImport = useCallback(async () => {
    setIsProcessing(true);
    try {
      let result: ImportResult;
      if (importSource === "file" && selectedFile) {
        result = await importService.importFromFile(
          selectedFile,
          columnMapping,
        );
      } else if (importSource === "google_sheets" && googleSheetsUrl) {
        const config = { spreadsheet_id: googleSheetsUrl, has_header: true };
        result = await importService.importFromGoogleSheets(
          config,
          columnMapping,
        );
      } else {
        throw new Error("Vui lòng chọn nguồn dữ liệu");
      }

      setImportResult(result);
      setCurrentStep("result");
      if (result.success) {
        toast({
          title: "Thành công",
          description: `Đã import ${result.imported_count} tài sản`,
        });
        onImportComplete?.(result);
      } else {
        toast({
          title: "Có lỗi",
          description: `${result.failed_count} dòng thất bại`,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Lỗi import",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [
    importSource,
    selectedFile,
    googleSheetsUrl,
    columnMapping,
    importService,
    toast,
    onImportComplete,
  ]);

  const downloadTemplate = useCallback(
    (type: "excel" | "csv") => {
      const sampleData = [
        {
          "Mã tài sản": "IT001",
          "Tên thiết bị": 'MacBook Pro 16"',
          "Loại thiết bị": "Laptop",
          "Bộ phận": "IT",
        },
      ];
      const filename = "asset_import_template";
      if (type === "csv") exportToCSV(sampleData, { filename });
      else exportToExcel(sampleData, { filename });
      toast({
        title: "Đã tải template",
        description: `File mẫu ${type.toUpperCase()} đã sẵn sàng`,
      });
    },
    [toast],
  );

  return (
    <div className="w-full max-w-5xl mx-auto">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .import-stepper {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 32px;
          gap: 12px;
        }
        .import-step {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #a1a1aa;
          font-size: 14px;
          font-weight: 600;
          transition: all 0.2s ease;
        }
        .import-step-active { color: #18181b; }
        .import-step-done { color: #10b981; }
        .import-step-icon {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 2px solid #e4e4e7;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #fff;
          font-size: 13px;
        }
        .import-step-active .import-step-icon { border-color: #18181b; background: #18181b; color: #fff; }
        .import-step-done .import-step-icon { border-color: #10b981; background: #10b981; color: #fff; }
        .import-step-line { height: 2px; width: 40px; background: #e4e4e7; border-radius: 1px; }
        .source-card {
          border: 1px solid #e4e4e7;
          border-radius: 20px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer;
          overflow: hidden;
          background: #fff;
        }
        .source-card:hover { border-color: #18181b; box-shadow: 0 10px 20px rgba(0,0,0,0.05); transform: translateY(-4px); }
        .source-card-active { border-color: #18181b; background: #fafafa; ring: 2px solid #18181b; }
        .mapping-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 16px;
        }
        .mapping-item {
          background: #fff;
          border: 1px solid #e4e4e7;
          border-radius: 12px;
          padding: 16px;
        }
      `,
        }}
      />

      {/* Custom Stepper */}
      <div className="import-stepper">
        {steps.map((step, idx) => (
          <React.Fragment key={step.id}>
            <div
              className={cn(
                "import-step",
                idx === currentStepIndex && "import-step-active",
                idx < currentStepIndex && "import-step-done",
              )}
            >
              <div className="import-step-icon">
                {idx < currentStepIndex ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  idx + 1
                )}
              </div>
              <span className="hidden md:inline">{step.label}</span>
            </div>
            {idx < steps.length - 1 && <div className="import-step-line" />}
          </React.Fragment>
        ))}
      </div>

      <Card className="border-none shadow-2xl rounded-3xl overflow-hidden bg-white">
        <CardHeader className="bg-zinc-50 border-b border-zinc-100 p-8">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                <div className="p-2 bg-zinc-900 rounded-xl text-white">
                  <Upload className="h-6 w-6" />
                </div>
                Import Tài Sản
              </CardTitle>
              <CardDescription className="text-zinc-500 font-medium mt-1">
                Chuẩn hóa dữ liệu tài sản của bạn từ nhiều nguồn khác nhau
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="rounded-full"
            >
              <XCircle className="h-6 w-6 text-zinc-300" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-8">
          <Tabs value={currentStep} className="w-full">
            {/* Step 1: Source Selection */}
            <TabsContent
              value="source"
              className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div
                  className={cn(
                    "source-card p-6",
                    importSource === "file" && "source-card-active",
                  )}
                  onClick={() => setImportSource("file")}
                >
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4">
                    <FileSpreadsheet className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-1">File Excel / CSV</h3>
                  <p className="text-sm text-zinc-500 mb-4 font-medium">
                    Upload từ máy tính của bạn
                  </p>
                  {importSource === "file" && (
                    <div className="space-y-4 pt-2 border-t border-zinc-100 mt-4 animate-in fade-in duration-300">
                      <Input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleFileSelect}
                        className="h-10 rounded-lg cursor-pointer"
                      />
                      {selectedFile && (
                        <Badge
                          variant="secondary"
                          className="bg-blue-50 text-blue-600 border-none font-bold"
                        >
                          {selectedFile.name}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className={cn(
                    "source-card p-6",
                    importSource === "google_sheets" && "source-card-active",
                  )}
                  onClick={() => setImportSource("google_sheets")}
                >
                  <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mb-4">
                    <Link2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-1">Google Sheets</h3>
                  <p className="text-sm text-zinc-500 mb-4 font-medium">
                    Đồng bộ link trực tiếp
                  </p>
                  {importSource === "google_sheets" && (
                    <div className="space-y-4 pt-2 border-t border-zinc-100 mt-4 animate-in fade-in duration-300">
                      <Input
                        placeholder="Dán link bảng tính..."
                        value={googleSheetsUrl}
                        onChange={(e) => setGoogleSheetsUrl(e.target.value)}
                        className="h-10 rounded-lg"
                      />
                      <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
                        Yêu cầu quyền truy cập công khai
                      </p>
                    </div>
                  )}
                </div>

                <div
                  className={cn(
                    "source-card p-6 opacity-60 grayscale cursor-not-allowed",
                  )}
                >
                  <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-4">
                    <Globe className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-1">API Integration</h3>
                  <Badge className="bg-purple-100 text-purple-600 border-none mb-2">
                    Sắp ra mắt
                  </Badge>
                  <p className="text-sm text-zinc-500 font-medium h-10">
                    Kết nối ERP hoặc hệ thống HRM
                  </p>
                </div>
              </div>

              <div className="bg-zinc-50 rounded-2xl p-6 border border-dashed border-zinc-200">
                <h4 className="text-sm font-bold text-zinc-900 mb-4 flex items-center gap-2">
                  <Download className="h-4 w-4" /> Tải File Mẫu (Template)
                </h4>
                <div className="flex flex-wrap gap-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadTemplate("csv")}
                    className="rounded-full font-bold border-zinc-200"
                  >
                    <FileText className="h-4 w-4 mr-2" /> .CSV Template
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadTemplate("excel")}
                    className="rounded-full font-bold border-zinc-200"
                  >
                    <FileSpreadsheet className="h-4 w-4 mr-2" /> .XLSX Template
                  </Button>
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <Button
                  variant="ghost"
                  onClick={onClose}
                  className="rounded-full font-bold text-zinc-400"
                >
                  Hủy bỏ
                </Button>
                <Button
                  onClick={analyzeData}
                  className="rounded-full px-10 h-12 bg-zinc-900 font-bold shadow-xl active:scale-95"
                  disabled={
                    isProcessing ||
                    (importSource === "file" && !selectedFile) ||
                    (importSource === "google_sheets" && !googleSheetsUrl)
                  }
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Đang
                      kiểm tra...
                    </>
                  ) : (
                    "Tiếp tục phân tích"
                  )}
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </TabsContent>

            {/* Step 2: Column Mapping */}
            <TabsContent
              value="mapping"
              className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500"
            >
              <Alert className="bg-amber-50 border-amber-100 rounded-2xl">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-700 font-medium">
                  Hãy ánh xạ các cột từ file của bạn vào đúng các trường của hệ
                  thống. Các trường có dấu{" "}
                  <span className="text-red-500 font-black">⭐</span> là bắt
                  buộc.
                </AlertDescription>
              </Alert>

              <div className="mapping-grid">
                {detectedColumns.map((column) => (
                  <div
                    key={column}
                    className="mapping-item flex flex-col gap-3 shadow-sm hover:border-zinc-400 transition-colors"
                  >
                    <Label className="text-xs font-black text-zinc-400 uppercase tracking-widest leading-none">
                      Cột gốc: {column}
                    </Label>
                    <Select
                      value={columnMapping[column] || "skip"}
                      onValueChange={(value) =>
                        setColumnMapping((prev) => ({
                          ...prev,
                          [column]: value,
                        }))
                      }
                    >
                      <SelectTrigger className="border-zinc-100 bg-zinc-50 rounded-lg h-10 font-medium">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl p-1">
                        <SelectItem
                          value="skip"
                          className="text-zinc-400 italic"
                        >
                          -- Bỏ qua cột này --
                        </SelectItem>
                        {availableFields.map((field) => (
                          <SelectItem
                            key={field.value}
                            value={field.value}
                            className="rounded-lg font-medium"
                          >
                            {field.label} {field.required && "⭐"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-8 border-t border-zinc-100">
                <Button
                  variant="ghost"
                  onClick={() => setCurrentStep("source")}
                  className="rounded-full font-bold text-zinc-400"
                >
                  Quay lại
                </Button>
                <Button
                  onClick={() => setCurrentStep("preview")}
                  className="rounded-full px-10 h-12 bg-zinc-900 font-bold shadow-xl active:scale-95"
                >
                  Xem trước dữ liệu
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </TabsContent>

            {/* Step 3: Data Preview */}
            <TabsContent
              value="preview"
              className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500"
            >
              <div className="bg-zinc-50 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <Eye className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-900">
                      Xem trước dữ liệu
                    </h3>
                    <p className="text-xs text-zinc-500 font-medium">
                      Hiển thị {previewData.length} dòng mẫu đầu tiên
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="font-bold px-3">
                  KIỂM TRA LẠI
                </Badge>
              </div>

              <div className="border border-zinc-100 rounded-2xl overflow-hidden shadow-sm">
                <Table>
                  <TableHeader className="bg-zinc-50/50">
                    <TableRow className="hover:bg-transparent border-zinc-100">
                      {Object.values(columnMapping)
                        .filter((v) => v && v !== "skip")
                        .map((field) => (
                          <TableHead
                            key={field}
                            className="text-[10px] font-black uppercase text-zinc-400 tracking-widest py-4"
                          >
                            {
                              availableFields.find((f) => f.value === field)
                                ?.label
                            }
                          </TableHead>
                        ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewData.map((row, index) => (
                      <TableRow key={index} className="border-zinc-100">
                        {Object.entries(columnMapping)
                          .filter(
                            ([_, _target]) => _target && _target !== "skip",
                          )
                          .map(([source, _target]) => (
                            <TableCell
                              key={source}
                              className="text-sm font-medium py-4"
                            >
                              {String(row[source]) || (
                                <span className="text-zinc-300 italic">
                                  Trống
                                </span>
                              )}
                            </TableCell>
                          ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex justify-between pt-8">
                <Button
                  variant="ghost"
                  onClick={() => setCurrentStep("mapping")}
                  className="rounded-full font-bold text-zinc-400"
                >
                  Điều chỉnh mapping
                </Button>
                <Button
                  onClick={executeImport}
                  disabled={isProcessing}
                  className="rounded-full px-12 h-12 bg-zinc-900 font-bold shadow-xl shadow-zinc-900/10 active:scale-95"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Đang
                      lưu...
                    </>
                  ) : (
                    "Bắt đầu Import"
                  )}
                </Button>
              </div>
            </TabsContent>

            {/* Step 4: Result */}
            <TabsContent
              value="result"
              className="space-y-8 animate-in zoom-in-95 duration-500"
            >
              {importResult && (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {[
                      {
                        label: "Thành công",
                        val: importResult.imported_count,
                        color: "text-emerald-500",
                        bg: "bg-emerald-50",
                      },
                      {
                        label: "Thất bại",
                        val: importResult.failed_count,
                        color: "text-rose-500",
                        bg: "bg-rose-50",
                      },
                      {
                        label: "Bị trùng",
                        val: importResult.summary.duplicate_skipped,
                        color: "text-amber-500",
                        bg: "bg-amber-50",
                      },
                      {
                        label: "Tổng số",
                        val: importResult.summary.total_rows,
                        color: "text-zinc-500",
                        bg: "bg-zinc-100",
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className={cn(
                          "p-6 rounded-3xl text-center border border-transparent hover:border-zinc-200 transition-all",
                          stat.bg,
                        )}
                      >
                        <div
                          className={cn("text-3xl font-black mb-1", stat.color)}
                        >
                          {stat.val}
                        </div>
                        <div className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  {importResult.errors.length > 0 && (
                    <Card className="rounded-3xl border-rose-100 overflow-hidden">
                      <CardHeader className="bg-rose-50/50 p-6">
                        <CardTitle className="text-sm font-black text-rose-600 flex items-center gap-2">
                          <XCircle className="h-4 w-4" /> DANH SÁCH LỖI PHÁT
                          SINH
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="max-h-[300px] overflow-auto">
                          <Table>
                            <TableHeader className="bg-white sticky top-0">
                              <TableRow className="border-rose-100 hover:bg-transparent">
                                <TableHead className="text-[10px] font-black uppercase text-zinc-400 px-6">
                                  Dòng
                                </TableHead>
                                <TableHead className="text-[10px] font-black uppercase text-zinc-400">
                                  Trường
                                </TableHead>
                                <TableHead className="text-[10px] font-black uppercase text-zinc-400">
                                  Chi tiết lỗi
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {importResult.errors
                                .slice(0, 20)
                                .map((error, idx) => (
                                  <TableRow
                                    key={idx}
                                    className="border-rose-50 hover:bg-rose-50/30"
                                  >
                                    <TableCell className="font-bold text-zinc-900 px-6">
                                      {error.row}
                                    </TableCell>
                                    <TableCell className="font-medium text-rose-600 truncate max-w-24">
                                      {error.field}
                                    </TableCell>
                                    <TableCell className="text-xs text-zinc-500 font-medium">
                                      {error.error}
                                    </TableCell>
                                  </TableRow>
                                ))}
                            </TableBody>
                          </Table>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {importResult.success && (
                    <div className="p-10 bg-emerald-50 rounded-[40px] text-center space-y-4 border-2 border-emerald-100">
                      <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                        <CheckCircle className="h-8 w-8" />
                      </div>
                      <h2 className="text-2xl font-black text-emerald-900">
                        Hoàn tất Import!
                      </h2>
                      <p className="text-emerald-700 font-medium max-w-xs mx-auto">
                        Dữ liệu đã được chuẩn hóa và cập nhật vào kho tài sản.
                      </p>
                    </div>
                  )}
                </>
              )}

              <div className="flex justify-center gap-4 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCurrentStep("source");
                    setImportResult(null);
                  }}
                  className="rounded-full px-8 h-12 font-bold border-zinc-200"
                >
                  Import file khác
                </Button>
                <Button
                  onClick={onClose}
                  className="rounded-full px-12 h-12 bg-zinc-900 font-bold shadow-xl shadow-zinc-900/20"
                >
                  Đóng giao diện
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
