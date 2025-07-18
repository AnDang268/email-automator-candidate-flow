import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Mail, Phone, MapPin, Calendar, Briefcase, Edit, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

interface Candidate {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  position: string;
  status: 'PENDING' | 'INTERVIEW' | 'ACCEPT' | 'REJECT';
  appliedDate: string;
  location: string;
  avatar?: string;
  experience: string;
  lastActionDate?: string;
  emailSent: boolean;
}

interface CandidateCardProps {
  candidate: Candidate;
  onEdit: (candidate: Candidate) => void;
  onView: (candidate: Candidate) => void;
}

const statusConfig = {
  PENDING: {
    color: 'status-pending',
    variant: 'secondary' as const,
    label: 'Chờ xử lý'
  },
  INTERVIEW: {
    color: 'status-interview',
    variant: 'warning' as const,
    label: 'Phỏng vấn'
  },
  ACCEPT: {
    color: 'status-accept',
    variant: 'success' as const,
    label: 'Chấp nhận'
  },
  REJECT: {
    color: 'status-reject',
    variant: 'destructive' as const,
    label: 'Từ chối'
  }
};

export function CandidateCard({ candidate, onEdit, onView }: CandidateCardProps) {
  const statusInfo = statusConfig[candidate.status];
  
  return (
    <Card className="hover:shadow-lg transition-all duration-300 group border-l-4 border-l-primary/20 hover:border-l-primary">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-12 w-12 ring-2 ring-primary/10">
              <AvatarImage src={candidate.avatar} alt={candidate.fullName} />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {candidate.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg group-hover:text-primary transition-colors">
                {candidate.fullName}
              </CardTitle>
              <div className="flex items-center space-x-2 mt-1">
                <Badge 
                  variant={statusInfo.variant}
                  className={cn(
                    "text-xs font-medium",
                    statusInfo.variant === 'warning' && "bg-warning text-warning-foreground",
                    statusInfo.variant === 'success' && "bg-success text-success-foreground"
                  )}
                >
                  {statusInfo.label}
                </Badge>
                {candidate.emailSent && (
                  <Badge variant="outline" className="text-xs">
                    <Mail className="w-3 h-3 mr-1" />
                    Email đã gửi
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onView(candidate)}
              className="h-8 w-8 p-0"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(candidate)}
              className="h-8 w-8 p-0"
            >
              <Edit className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Briefcase className="h-4 w-4 text-primary" />
            <span className="font-medium">{candidate.position}</span>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Mail className="h-4 w-4 text-primary" />
            <span className="truncate">{candidate.email}</span>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Phone className="h-4 w-4 text-primary" />
            <span>{candidate.phone}</span>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary" />
            <span>{candidate.location}</span>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Calendar className="h-4 w-4 text-primary" />
            <span>Ứng tuyển: {new Date(candidate.appliedDate).toLocaleDateString('vi-VN')}</span>
          </div>
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Briefcase className="h-4 w-4 text-primary" />
            <span>Kinh nghiệm: {candidate.experience}</span>
          </div>
        </div>
        
        {candidate.lastActionDate && (
          <div className="pt-2 border-t border-border/50">
            <p className="text-xs text-muted-foreground">
              Cập nhật lần cuối: {new Date(candidate.lastActionDate).toLocaleDateString('vi-VN')}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}