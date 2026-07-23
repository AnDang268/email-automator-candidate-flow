import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, Sheet, Database, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ImportExportService } from "@/services/importExportService";
import { CandidateWithApplication } from "@/types/database";

interface ExportCandidatesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidates: CandidateWithApplication[];
  selectedCandidates?: string[];
}

export function ExportCandidatesDialog({
  open,
  onOpenChange,
  candidates,
  selectedCandidates = [],
}: ExportCandidatesDialogProps) {
  const [exportFormat, setExportFormat] = useState<"csv" | "excel" | "json">(
    "csv",
  );
  const [exportAll, setExportAll] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const candidatesToExport = exportAll
    ? candidates
    : candidates.filter((c) => selectedCandidates.includes(c.id));

  const handleExport = async () => {
    if (candidatesToExport.length === 0) {
      toast({
        title: "Không có dữ liệu",
        description: "Vui lòng chọn ít nhất một ứng viên để export.",
        variant: "destructive",
      });
      return;
    }

    setIsExporting(true);

    try {
      await ImportExportService.exportCandidates(
        candidatesToExport,
        exportFormat,
      );

      toast({
        title: "Export thành công",
        description: `Đã export ${candidatesToExport.length} ứng viên dưới định dạng ${exportFormat.toUpperCase()}.`,
      });

      onOpenChange(false);
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Lỗi export",
        description: "Không thể export dữ liệu. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const formatOptions = [
    {
      value: "csv" as const,
      label: "CSV",
      description: "Comma-separated values, tương thích với Excel",
      icon: FileText,
    },
    {
      value: "excel" as const,
      label: "Excel",
      description: "Microsoft Excel (.xlsx)",
      icon: Sheet,
    },
    {
      value: "json" as const,
      label: "JSON",
      description: "JavaScript Object Notation, tương thích với APIs",
      icon: Database,
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Download className="h-5 w-5" />
            <span>Export Ứng viên</span>
          </DialogTitle>
          <DialogDescription>
            Chọn định dạng và phạm vi export dữ liệu ứng viên.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Export Scope */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Phạm vi export</Label>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="export-all"
                  checked={exportAll}
                  onCheckedChange={(checked) =>
                    setExportAll(checked as boolean)
                  }
                />
                <Label
                  htmlFor="export-all"
                  className="flex items-center space-x-2"
                >
                  <Users className="h-4 w-4" />
                  <span>Tất cả ứng viên</span>
                  <Badge variant="secondary">{candidates.length}</Badge>
                </Label>
              </div>

              {selectedCandidates.length > 0 && (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="export-selected"
                    checked={!exportAll}
                    onCheckedChange={(checked) => setExportAll(!checked)}
                  />
                  <Label
                    htmlFor="export-selected"
                    className="flex items-center space-x-2"
                  >
                    <Users className="h-4 w-4" />
                    <span>Ứng viên đã chọn</span>
                    <Badge variant="secondary">
                      {selectedCandidates.length}
                    </Badge>
                  </Label>
                </div>
              )}
            </div>
          </div>

          {/* Export Format */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Định dạng file</Label>
            <RadioGroup
              value={exportFormat}
              onValueChange={(value) =>
                setExportFormat(value as "csv" | "excel" | "json")
              }
              className="space-y-3"
            >
              {formatOptions.map((option) => (
                <div key={option.value} className="flex items-center space-x-3">
                  <RadioGroupItem value={option.value} id={option.value} />
                  <Label
                    htmlFor={option.value}
                    className="flex items-center space-x-3 cursor-pointer flex-1"
                  >
                    <option.icon className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <div className="font-medium">{option.label}</div>
                      <div className="text-sm text-muted-foreground">
                        {option.description}
                      </div>
                    </div>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Export Preview */}
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Sẽ export:</span>
              <Badge variant="outline">
                {candidatesToExport.length} ứng viên
              </Badge>
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Định dạng:{" "}
              {formatOptions.find((o) => o.value === exportFormat)?.label}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={handleExport} disabled={isExporting}>
            {isExporting ? (
              <>
                <Download className="mr-2 h-4 w-4 animate-pulse" />
                Đang export...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Export ({candidatesToExport.length})
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
