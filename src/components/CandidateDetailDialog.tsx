import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getCVStatus, getCVButtonText } from "@/utils/cvHelpers";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  Globe,
  User,
  Heart,
  DollarSign,
  Target,
  Clock,
  Edit,
  GraduationCap,
  Award,
  Languages,
  Star,
  Eye,
  FileText,
} from "lucide-react";
import { CandidateWithApplication } from "@/types/database";
import { supabase } from "@/integrations/supabase/client";
import { EditCandidateProfileDialog } from "./EditCandidateProfileDialog";
import { StatusUpdateDialog } from "./StatusUpdateDialog";
import { CandidateProfileOverviewDialog } from "./CandidateProfileOverviewDialog";
import { CVViewerDialog } from "./CVViewerDialog";
import { usePermissions } from "@/hooks/usePermissions";

interface CandidateDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: CandidateWithApplication | null;
  onUpdate?: () => void;
}

interface Education {
  degree?: string;
  major?: string;
  university?: string;
  completion_date?: string;
}

interface Certificate {
  name?: string;
  issuer?: string;
  date?: string;
  description?: string;
}

interface LanguageSkill {
  language?: string;
  level?: string;
}

interface CandidateProfile {
  birthday?: string;
  career_objectives?: string;
  preferred_industries?: string;
  preferred_location?: string;
  job_type?: string;
  career_level?: string;
  nationality?: string;
  marital_status?: string;
  experience_years?: number;
  salary_expectation_low?: number;
  salary_expectation_high?: number;
  education?: Education[];
  certs?: Certificate[];
  language_skills?: Record<string, string> | LanguageSkill[];
  skills?: any; // Added for TypeScript compatibility
  technical_skills?: any;
  soft_skills?: any;
  work_history?: any;
  work_experience?: any;
  achievements?: any;
  projects?: any;
  awards?: any;
  professional_references?: any;
  hobbies?: any;
  cv_summary?: any;
}

const statusConfig = {
  PENDING: { color: "bg-gray-100 text-gray-800", label: "Chờ xử lý" },
  INTERVIEW: { color: "bg-yellow-100 text-yellow-800", label: "Phỏng vấn" },
  ACCEPT: { color: "bg-green-100 text-green-800", label: "Chấp nhận" },
  REJECT: { color: "bg-red-100 text-red-800", label: "Từ chối" },
};

export function CandidateDetailDialog({
  open,
  onOpenChange,
  candidate,
  onUpdate,
}: CandidateDetailDialogProps) {
  const { can } = usePermissions();
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [statusUpdateDialogOpen, setStatusUpdateDialogOpen] = useState(false);
  const [showFullProfile, setShowFullProfile] = useState(false);
  const [showCVViewer, setShowCVViewer] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('profile'); // ⭐ Force control tab state

  // 🐛 DEBUG: Log render cycle
  // console.log('🎨 [CandidateDetailDialog] RENDER:', { 
  //   open, 
  //   candidateId: candidate?.id, 
  //   loading, 
  //   hasProfile: !!profile 
  // });

  // Create a reusable profile fetching function with proper error handling
  const fetchProfile = async (candidateId: string, signal?: AbortSignal) => {
    console.log('🔍 [CandidateDetailDialog] Starting fetchProfile for:', candidateId);
    setLoading(true);
    
    try {
      // Simple query without abort signal for debugging
      console.log('📡 [CandidateDetailDialog] Querying database...');
      const { data, error } = await supabase
        .from("candidate_profiles")
        .select("*")
        .eq("candidate_id", candidateId)
        .maybeSingle();

      console.log('📦 [CandidateDetailDialog] Query complete:', { 
        hasData: !!data, 
        errorCode: error?.code,
        errorMsg: error?.message 
      });

      // Check if request was aborted
      if (signal?.aborted) {
        console.log('⏹️ [CandidateDetailDialog] Aborted');
        setLoading(false);
        return;
      }

      // Handle errors (except PGRST116 = no rows)
      if (error && error.code !== "PGRST116") {
        console.error("❌ [CandidateDetailDialog] Database error:", error);
        setLoading(false);
        return;
      }

      // Set profile data directly - NO JSON PARSING
      console.log('💾 [CandidateDetailDialog] Setting profile data...');
      setProfile(data);
      console.log('✅ [CandidateDetailDialog] Profile set successfully');
      
      // ⭐ DEBUG: Log profile fields to check if data is complete
      if (data) {
        console.log('📊 [CandidateDetailDialog] Profile fields:', {
          birthday: !!data.birthday,
          nationality: !!data.nationality,
          phone_number: !!data.phone_number,
          experience_years: !!data.experience_years,
          career_objectives: !!data.career_objectives,
          education: !!data.education,
          certifications: !!data.certifications,
          language_skills: !!data.language_skills
        });
      }
      
    } catch (error) {
      console.error("❌ [CandidateDetailDialog] Unexpected error:", error);
    } finally {
      console.log('🏁 [CandidateDetailDialog] Setting loading = false');
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  // Set default tab when dialog opens
  useEffect(() => {
    if (open) {
      setActiveTab('profile');
    }
  }, [open]);

  // Fetch profile when dialog opens or candidate changes
  useEffect(() => {
    if (!candidate?.id || !open) {
      return;
    }

    // Create abort controller for cleanup
    const abortController = new AbortController();

    fetchProfile(candidate.id, abortController.signal);

    // Cleanup function
    return () => {
      console.log('🧹 [CandidateDetailDialog] Cleanup - aborting fetch');
      abortController.abort();
    };
  }, [candidate?.id, open]);

  const handleProfileUpdate = () => {
    setEditDialogOpen(false);

    // Refetch profile data if candidate exists and dialog is open
    if (candidate?.id && open) {
      fetchProfile(candidate.id);
    }

    onUpdate?.();
  };

  if (!candidate) return null;

  const status = candidate.application?.status || "PENDING";
  const statusInfo = statusConfig[status as keyof typeof statusConfig];

  const formatCurrency = (amount?: number) => {
    if (!amount) return "Chưa cập nhật";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Chưa cập nhật";
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-3">
            <Avatar className="h-12 w-12 ring-2 ring-primary/20">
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
              <h2 className="text-xl font-semibold">{candidate.full_name}</h2>
              <div className="flex items-center space-x-2 mt-1">
                <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
                {candidate.application?.position && (
                  <Badge variant="outline">
                    {String(candidate.application.position || "Chưa xác định")}
                  </Badge>
                )}
              </div>
            </div>
            {can.changeStatus() && (
              <Button
                onClick={() => setStatusUpdateDialogOpen(true)}
                size="sm"
                className="ml-auto bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Star className="h-4 w-4 mr-1" />
                Cập nhật trạng thái
              </Button>
            )}
          </DialogTitle>
          <DialogDescription>
            Thông tin chi tiết và hồ sơ ứng viên
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-between items-center mb-4">
          <div className="text-sm text-muted-foreground">
            Chi tiết thông tin ứng viên
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setShowFullProfile(true)}
              size="sm"
              variant="outline"
              className="flex items-center gap-2 hover:bg-red-50 hover:border-red-300 hover:text-red-700"
            >
              <Eye className="h-4 w-4" />
              Xem hồ sơ
            </Button>
            <Button
              onClick={() => setShowCVViewer(true)}
              size="sm"
              variant="outline"
              className={`flex items-center gap-2 ${
                getCVStatus(candidate.cv_url).hasCV
                  ? "hover:bg-purple-50 hover:border-purple-300 hover:text-purple-700" 
                  : "hover:bg-orange-50 hover:border-orange-300 hover:text-orange-700 border-orange-200"
              }`}
            >
              <FileText className="h-4 w-4" />
              {getCVButtonText(candidate.cv_url)}
              {!getCVStatus(candidate.cv_url).hasCV && (
                <span className="ml-1 px-1.5 py-0.5 text-xs bg-orange-100 text-orange-600 rounded">
                  !
                </span>
              )}
            </Button>
            {can.changeStatus() && (
              <Button
                onClick={() => setStatusUpdateDialogOpen(true)}
                size="sm"
                variant="outline"
                className="flex items-center gap-2 text-blue-600 hover:text-blue-800 border-blue-200 hover:border-blue-300"
              >
                <Star className="h-4 w-4" />
                Cập nhật trạng thái
              </Button>
            )}
            <Button
              onClick={() => setEditDialogOpen(true)}
              size="sm"
              variant="outline"
              className="flex items-center gap-2 bg-primary/5 hover:bg-primary/10 border-primary/20"
            >
              <Edit className="h-4 w-4" />
              Chỉnh sửa hồ sơ
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic">Thông tin cơ bản</TabsTrigger>
            <TabsTrigger value="profile">Hồ sơ chi tiết</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="h-5 w-5" />
                  <span>Thông tin liên hệ</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-3">
                    <Mail className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium">{candidate.email}</p>
                    </div>
                  </div>

                  {candidate.phone && (
                    <div className="flex items-center space-x-3">
                      <Phone className="h-4 w-4 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Điện thoại
                        </p>
                        <p className="font-medium">
                          {String(candidate.phone || "Chưa cập nhật")}
                        </p>
                      </div>
                    </div>
                  )}

                  {candidate.address && (
                    <div className="flex items-center space-x-3">
                      <MapPin className="h-4 w-4 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">Địa chỉ</p>
                        <p className="font-medium">
                          {String(candidate.address || "Chưa cập nhật")}
                        </p>
                      </div>
                    </div>
                  )}

                  {candidate.gender && (
                    <div className="flex items-center space-x-3">
                      <User className="h-4 w-4 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Giới tính
                        </p>
                        <p className="font-medium">
                          {String(candidate.gender || "Chưa cập nhật")}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center space-x-3">
                    <Calendar className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Ngày tạo</p>
                      <p className="font-medium">
                        {String(formatDate(candidate.created_at))}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <Globe className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Nguồn</p>
                      <p className="font-medium">
                        {String(candidate.source || "Website")}
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />
                
                {/* CV Status Section */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    Trạng thái CV
                  </p>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const cvStatus = getCVStatus(candidate.cv_url);
                      return cvStatus.hasCV ? (
                        <>
                          <Badge variant={cvStatus.badgeVariant} className={cvStatus.badgeColor}>
                            <FileText className="h-3 w-3 mr-1" />
                            {cvStatus.displayText}
                          </Badge>
                          <Button
                            variant="link"
                            size="sm"
                            className="p-0 h-auto text-xs text-primary hover:underline"
                            onClick={() => setShowCVViewer(true)}
                          >
                            Xem ngay
                          </Button>
                        </>
                      ) : (
                        <>
                          <Badge variant={cvStatus.badgeVariant} className={cvStatus.badgeColor}>
                            <FileText className="h-3 w-3 mr-1" />
                            {cvStatus.displayText}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            Ứng viên cũ chưa upload CV
                          </span>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Links Section */}
                {(candidate.linkedin_url || candidate.cv_url) && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">
                      Liên kết
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {candidate.linkedin_url && (
                        <a
                          href={candidate.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline"
                        >
                          LinkedIn Profile
                        </a>
                      )}
                      {candidate.cv_url && (
                        <a
                          href={candidate.cv_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline"
                        >
                          CV/Resume
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {candidate.application && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Briefcase className="h-5 w-5" />
                    <span>Thông tin ứng tuyển</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Vị trí</p>
                      <p className="font-medium">
                        {String(
                          candidate.application?.position || "Chưa xác định",
                        )}
                      </p>
                    </div>
                    {candidate.application?.department && (
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Phòng ban
                        </p>
                        <p className="font-medium">
                          {String(
                            candidate.application?.department || "Chưa xác định",
                          )}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Ngày ứng tuyển
                      </p>
                      <p className="font-medium">
                        {String(formatDate(candidate.application?.applied_date))}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Cập nhật cuối
                      </p>
                      <p className="font-medium">
                        {String(
                          formatDate(candidate.application?.last_action_date),
                        )}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            {/* Profile Content - Show when profile exists */}
            {profile && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Target className="h-5 w-5" />
                      <span>Thông tin cá nhân</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {profile.birthday && (
                        <div className="flex items-center space-x-3">
                          <Calendar className="h-4 w-4 text-primary" />
                          <div>
                            <p className="text-sm text-muted-foreground">
                              Ngày sinh
                            </p>
                            <p className="font-medium">
                              {String(formatDate(profile.birthday))}
                            </p>
                          </div>
                        </div>
                      )}

                      {profile.nationality && (
                        <div className="flex items-center space-x-3">
                          <Globe className="h-4 w-4 text-primary" />
                          <div>
                            <p className="text-sm text-muted-foreground">
                              Quốc tịch
                            </p>
                            <p className="font-medium">
                              {String(profile.nationality || "Chưa cập nhật")}
                            </p>
                          </div>
                        </div>
                      )}

                      {profile.marital_status && (
                        <div className="flex items-center space-x-3">
                          <Heart className="h-4 w-4 text-primary" />
                          <div>
                            <p className="text-sm text-muted-foreground">
                              Tình trạng hôn nhân
                            </p>
                            <p className="font-medium">
                              {String(
                                profile.marital_status || "Chưa cập nhật",
                              )}
                            </p>
                          </div>
                        </div>
                      )}

                      {profile.experience_years !== undefined && (
                        <div className="flex items-center space-x-3">
                          <Clock className="h-4 w-4 text-primary" />
                          <div>
                            <p className="text-sm text-muted-foreground">
                              Kinh nghiệm
                            </p>
                            <p className="font-medium">
                              {String(profile.experience_years || 0)} năm
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {profile.career_objectives && (
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">
                          Mục tiêu nghề nghiệp
                        </p>
                        <p className="text-sm bg-muted/50 p-3 rounded">
                          {String(profile.career_objectives || "Chưa cập nhật")}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Briefcase className="h-5 w-5" />
                      <span>Thông tin nghề nghiệp</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {profile.preferred_industries && (
                        <div>
                          <p className="text-sm text-muted-foreground">
                            Ngành ưa thích
                          </p>
                          <p className="font-medium">
                            {String(
                              profile.preferred_industries || "Chưa cập nhật",
                            )}
                          </p>
                        </div>
                      )}

                      {profile.preferred_location && (
                        <div>
                          <p className="text-sm text-muted-foreground">
                            Địa điểm làm việc
                          </p>
                          <p className="font-medium">
                            {String(
                              profile.preferred_location || "Chưa cập nhật",
                            )}
                          </p>
                        </div>
                      )}

                      {profile.job_type && (
                        <div>
                          <p className="text-sm text-muted-foreground">
                            Loại công việc
                          </p>
                          <p className="font-medium">
                            {String(profile.job_type || "Chưa cập nhật")}
                          </p>
                        </div>
                      )}

                      {profile.career_level && (
                        <div>
                          <p className="text-sm text-muted-foreground">
                            Cấp độ
                          </p>
                          <p className="font-medium">
                            {String(profile.career_level || "Chưa cập nhật")}
                          </p>
                        </div>
                      )}
                    </div>

                    {(profile.salary_expectation_low ||
                      profile.salary_expectation_high) && (
                      <div className="pt-2 border-t">
                        <div className="flex items-center space-x-3">
                          <DollarSign className="h-4 w-4 text-primary" />
                          <div>
                            <p className="text-sm text-muted-foreground">
                              Mức lương mong muốn
                            </p>
                            <p className="font-medium">
                              {String(
                                formatCurrency(
                                  profile.salary_expectation_low,
                                ) || "0",
                              )}{" "}
                              -{" "}
                              {String(
                                formatCurrency(
                                  profile.salary_expectation_high,
                                ) || "0",
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Education Section */}
                {profile.education &&
                  Array.isArray(profile.education) &&
                  profile.education.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <GraduationCap className="h-5 w-5" />
                          <span>Học vấn</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {Array.isArray(profile.education) ? (
                          profile.education.map((edu: Education, index: number) => (
                            <div
                              key={index}
                              className="p-3 bg-muted/50 rounded-lg"
                            >
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                <div>
                                  <p className="font-medium">
                                    <span className="font-medium">
                                      {String(edu?.degree || "Bằng cấp")}
                                    </span>{" "}
                                    - {String(edu?.major || "Chuyên ngành")}
                                  </p>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {String(edu?.university || "Trường học")} (
                                    {String(
                                      edu?.completion_date || "Thời gian",
                                    )}
                                    )
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            Chưa có thông tin học vấn
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )}

                {/* Certificates Section */}
                {profile.certs &&
                  Array.isArray(profile.certs) &&
                  profile.certs.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <Award className="h-5 w-5" />
                          <span>Chứng chỉ</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {Array.isArray(profile.certs) ? (
                          profile.certs.map((cert: Certificate, index: number) => (
                            <div
                              key={index}
                              className="p-3 bg-muted/50 rounded-lg"
                            >
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="font-medium">
                                    {typeof cert === "object" && cert?.name
                                      ? String(cert.name)
                                      : typeof cert === "string"
                                        ? cert
                                        : "Chứng chỉ"}
                                  </p>
                                  {typeof cert === "object" && cert?.issuer && (
                                    <p className="text-sm text-muted-foreground">
                                      {String(cert.issuer)}
                                    </p>
                                  )}
                                  {typeof cert === "object" &&
                                    cert?.description && (
                                      <p className="text-sm">
                                        {String(cert.description)}
                                      </p>
                                    )}
                                  {typeof cert === "object" && cert?.date && (
                                    <p className="text-sm text-muted-foreground">
                                      {String(cert.date)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            Chưa có chứng chỉ
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )}

                {/* Language Skills Section */}
                {profile.language_skills && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Languages className="h-5 w-5" />
                        <span>Kỹ năng ngôn ngữ</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {Array.isArray(profile.language_skills) ? (
                        profile.language_skills.map(
                          (skill: LanguageSkill, index: number) => (
                            <Badge key={index} variant="secondary" className="mr-2 mb-2">
                              {typeof skill === "object" &&
                              skill?.language &&
                              skill?.level
                                ? `${String(skill.language)}: ${String(skill.level)}`
                                : typeof skill === "string"
                                  ? skill
                                  : "Kỹ năng"}
                            </Badge>
                          ),
                        )
                      ) : typeof profile.language_skills === "object" &&
                        profile.language_skills ? (
                        Object.entries(profile.language_skills).map(
                          ([language, level]) => (
                            <Badge key={language} variant="secondary" className="mr-2 mb-2">
                              {String(language)}: {String(level)}
                            </Badge>
                          ),
                        )
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Chưa cập nhật
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Skills Section */}
                {profile.skills && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Briefcase className="h-5 w-5" />
                        <span>Kỹ năng</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-sm bg-muted/50 p-3 rounded whitespace-pre-wrap">
                        {String(profile.skills || "Chưa có thông tin kỹ năng")}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
            
            {/* Loading State - Show when loading and no profile */}
            {loading && (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mr-2"></div>
                    <p className="text-muted-foreground">Đang tải hồ sơ...</p>
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* ⭐ NO PROFILE STATE */}
            {!loading && !profile && (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-muted-foreground mb-4">
                      Chưa có thông tin hồ sơ chi tiết cho ứng viên này.
                    </p>
                    <Button
                      onClick={() => setEditDialogOpen(true)}
                      size="sm"
                      className="flex items-center gap-2 mx-auto"
                    >
                      <Edit className="h-4 w-4" />
                      Tạo hồ sơ chi tiết
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Edit Profile Dialog */}
        {candidate && (
          <EditCandidateProfileDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            candidateId={candidate.id}
            candidateName={candidate.full_name}
            onUpdate={handleProfileUpdate}
          />
        )}

        {/* Status Update Dialog */}
        <StatusUpdateDialog
          candidate={candidate}
          open={statusUpdateDialogOpen}
          onOpenChange={setStatusUpdateDialogOpen}
          onUpdate={() => {
            onUpdate?.();
            // Refresh profile data if needed
            if (candidate) {
              fetchProfile(candidate.id);
            }
          }}
        />
      </DialogContent>

      {/* ⭐ Full Profile Overview Dialog - RE-ENABLED with improved timeout */}
      {candidate && (
        <CandidateProfileOverviewDialog
          open={showFullProfile}
          onOpenChange={setShowFullProfile}
          candidateId={candidate.id}
          onEdit={() => {
            setShowFullProfile(false);
            setEditDialogOpen(true);
          }}
        />
      )}

      {/* ⭐ CV Viewer Dialog */}
      {candidate && (
        <CVViewerDialog
          candidateId={candidate.id}
          candidateName={candidate.full_name}
          open={showCVViewer}
          onOpenChange={setShowCVViewer}
        />
      )}
    </Dialog>
  );
}
