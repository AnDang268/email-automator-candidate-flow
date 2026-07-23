import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  Edit,
  Eye,
  User,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CandidateWithApplication } from "@/types/database";
import { useAuth } from "@/hooks/useAuth";

interface CandidateCardProps {
  candidate: CandidateWithApplication;
  onEdit: (candidate: CandidateWithApplication) => void;
  onView: (candidate: CandidateWithApplication) => void;
  onEditCandidate: (candidate: CandidateWithApplication) => void;
  onDelete?: (candidate: CandidateWithApplication) => void;
}

const statusConfig = {
  PENDING: {
    color: "status-pending",
    variant: "secondary" as const,
    label: "Chờ xử lý",
  },
  INTERVIEW: {
    color: "status-interview",
    variant: "warning" as const,
    label: "Phỏng vấn",
  },
  ACCEPT: {
    color: "status-accept",
    variant: "success" as const,
    label: "Chấp nhận",
  },
  REJECT: {
    color: "status-reject",
    variant: "destructive" as const,
    label: "Từ chối",
  },
};

export function CandidateCard({
  candidate,
  onEdit,
  onView,
  onEditCandidate,
  onDelete,
}: CandidateCardProps) {
  const { profile } = useAuth();
  const status = candidate.application?.status || "PENDING";
  const statusInfo = statusConfig[status as keyof typeof statusConfig];
  const position = candidate.application?.position || "Chưa xác định";
  const appliedDate =
    candidate.application?.applied_date || candidate.created_at;

  // Check if user has permission to delete candidates
  const canDelete = profile?.role === "admin" || profile?.role === "hr_admin";

  return (
    <Card className="hover:shadow-lg transition-all duration-300 group border-l-4 border-l-primary/20 hover:border-l-primary">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-12 w-12 ring-2 ring-primary/10">
              <AvatarImage
                src={`https://api.dicebear.com/7.x/initials/svg?seed=${candidate.full_name}`}
                alt={candidate.full_name}
              />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {candidate.full_name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg group-hover:text-primary transition-colors">
                {candidate.full_name}
              </CardTitle>
              <div className="flex items-center space-x-2 mt-1">
                <Badge
                  variant={statusInfo.variant}
                  className={cn(
                    "text-xs font-medium",
                    statusInfo.variant === "warning" &&
                      "bg-warning text-warning-foreground",
                    statusInfo.variant === "success" &&
                      "bg-success text-success-foreground",
                  )}
                >
                  {statusInfo.label}
                </Badge>
                {candidate.application?.email_sent && (
                  <Badge variant="outline" className="text-xs">
                    <Mail className="w-3 h-3 mr-1" />
                    Email đã gửi
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex space-x-2">
            {/* Status Update Button - Always visible with distinct styling */}
            <Button
              variant="default"
              size="sm"
              onClick={() => onEdit(candidate)}
              className="h-8 px-4 bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg border border-green-500"
              title="Cập nhật trạng thái ứng viên"
              style={{ backgroundColor: "#16a34a", minWidth: "100px" }}
            >
              <Edit className="h-4 w-4 mr-1" />
              <span className="text-sm font-bold">TRẠNG THÁI</span>
            </Button>

            {/* Other buttons - Hidden by default, show on hover */}
            <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEditCandidate(candidate)}
                className="h-8 w-8 p-0"
                title="Chỉnh sửa thông tin ứng viên"
              >
                <User className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onView(candidate)}
                className="h-8 w-8 p-0"
                title="Xem chi tiết ứng viên"
              >
                <Eye className="h-4 w-4" />
              </Button>
              {onDelete && canDelete && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onDelete(candidate)}
                  className="h-8 w-8 p-0 hover:bg-destructive hover:text-destructive-foreground"
                  title="Xóa ứng viên"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Briefcase className="h-4 w-4 text-primary" />
            <span className="font-medium">{position}</span>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Mail className="h-4 w-4 text-primary" />
            <span className="truncate">{candidate.email}</span>
          </div>
          {candidate.phone && (
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Phone className="h-4 w-4 text-primary" />
              <span>{candidate.phone}</span>
            </div>
          )}
          {candidate.address && (
            <div className="flex items-center space-x-2 text-muted-foreground">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="truncate">{candidate.address}</span>
            </div>
          )}
          {candidate.application?.department && (
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Briefcase className="h-4 w-4 text-primary" />
              <span>{candidate.application.department}</span>
            </div>
          )}
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Calendar className="h-4 w-4 text-primary" />
            <span>
              Ứng tuyển: {new Date(appliedDate).toLocaleDateString("vi-VN")}
            </span>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Briefcase className="h-4 w-4 text-primary" />
            <span>Nguồn: {candidate.source || "Website"}</span>
          </div>
        </div>

        {candidate.application?.last_action_date && (
          <div className="pt-2 border-t border-border/50">
            <p className="text-xs text-muted-foreground">
              Cập nhật lần cuối:{" "}
              {new Date(
                candidate.application.last_action_date,
              ).toLocaleDateString("vi-VN")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
