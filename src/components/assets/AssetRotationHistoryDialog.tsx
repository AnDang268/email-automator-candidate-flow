import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { History, User, Calendar, Clock, AlertCircle } from "lucide-react";

interface AssetRotationHistoryDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  assetId: string;
  assetName: string;
  assetCode: string;
}

export const AssetRotationHistoryDialog = ({
  isOpen,
  onOpenChange,
  assetId,
  assetName,
  assetCode,
}: AssetRotationHistoryDialogProps) => {
  const [history, setHistory] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (isOpen && assetId) {
      loadHistory();
    }
  }, [isOpen, assetId]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("user_resources")
        .select(
          `
          *,
          profiles:user_id (id, full_name, department, employee_code),
          employees:employee_id (id, full_name, department, employee_code)
        `,
        )
        .eq("related_asset_id", assetId)
        .order("allocated_date", { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (err) {
      console.error("Error loading asset history:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return (
          <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none">
            Đang sử dụng
          </Badge>
        );
      case "REVOKED":
        return (
          <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100 border-none">
            Đã thu hồi
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="p-6 pb-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
              <History className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                Lịch sử luân chuyển thiết bị
              </DialogTitle>
              <DialogDescription>
                {assetName}{" "}
                <span className="font-mono text-xs font-bold text-slate-500">
                  ({assetCode})
                </span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="text-sm text-slate-400">Đang tải lịch sử...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-center border-2 border-dashed rounded-xl border-slate-100">
              <AlertCircle className="w-8 h-8 text-slate-300" />
              <p className="text-slate-500 font-medium font-inter">
                Chưa có lịch sử cấp phát
              </p>
              <p className="text-xs text-slate-400">
                Thiết bị này chưa từng được cấp phát qua User Resources.
              </p>
            </div>
          ) : (
            <div className="border rounded-xl overflow-hidden mt-2">
              <Table>
                <TableHeader className="bg-slate-50/50">
                  <TableRow>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                      Người sử dụng
                    </TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-center">
                      Trạng thái
                    </TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider text-center">
                      Thời gian
                    </TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                      Ghi chú / Lý do thu hồi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((record) => (
                    <TableRow key={record.id} className="hover:bg-slate-50/50">
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-sm text-slate-700">
                            {record.employees?.full_name ||
                              record.profiles?.full_name ||
                              "N/A"}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium italic">
                            {record.employees?.department ||
                              record.profiles?.department ||
                              "N/A"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {getStatusBadge(record.status)}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-600">
                            <Calendar className="w-3 h-3 text-blue-500" />
                            {record.allocated_date
                              ? format(
                                  new Date(record.allocated_date),
                                  "dd/MM/yyyy",
                                )
                              : "---"}
                          </div>
                          {record.recall_date && (
                            <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                              <Clock className="w-3 h-3 text-slate-300" />
                              đến{" "}
                              {format(
                                new Date(record.recall_date),
                                "dd/MM/yyyy",
                              )}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px]">
                        <div className="text-[11px] text-slate-500 line-clamp-3">
                          {record.recall_reason ? (
                            <span className="font-bold text-red-600 block mb-0.5">
                              Lý do: {record.recall_reason}
                            </span>
                          ) : null}
                          {record.notes || "---"}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
