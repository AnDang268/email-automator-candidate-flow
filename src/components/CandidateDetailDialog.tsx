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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Clock,
  GraduationCap,
  Award,
  FileText,
  Target,
} from "lucide-react";
import { CandidateWithApplication } from "@/types/database";
import { supabase } from "@/integrations/supabase/client";

import { CVViewerDialog } from "./CVViewerDialog";
import { ScrollArea } from "@/components/ui/scroll-area";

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
  issued_by?: string;
  date?: string;
  year?: string;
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
  skills?: any;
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
  INTERVIEW: { color: "bg-blue-100 text-blue-800", label: "Phỏng vấn" },
  ACCEPT: { color: "bg-green-100 text-green-800", label: "Chấp nhận" },
  REJECT: { color: "bg-red-100 text-red-800", label: "Từ chối" },
};

export function CandidateDetailDialog({
  open,
  onOpenChange,
  candidate,

}: CandidateDetailDialogProps) {

  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCVViewer, setShowCVViewer] = useState(false);

  const fetchProfile = async (candidateId: string, signal?: AbortSignal) => {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("candidate_profiles")
        .select("*")
        .eq("candidate_id", candidateId)
        .maybeSingle();

      if (signal?.aborted) {
        setLoading(false);
        return;
      }

      if (error && error.code !== "PGRST116") {
        console.error("❌ [CandidateDetailDialog] Database error:", error);
        setLoading(false);
        return;
      }

      setProfile(data);

    } catch (error) {
      console.error("❌ [CandidateDetailDialog] Unexpected error:", error);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!candidate?.id || !open) {
      return;
    }

    const abortController = new AbortController();
    fetchProfile(candidate.id, abortController.signal);

    return () => {
      abortController.abort();
    };
  }, [candidate?.id, open]);

  if (!candidate) return null;

  const status = candidate.application?.status || "PENDING";
  const statusInfo = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;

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

  // Helper function to render a detail row nicely
  const DetailRow = ({ icon: Icon, label, value, className }: { icon: any, label: string, value: string | React.ReactNode, className?: string }) => (
    <div className={`flex items-start gap-3 ${className}`}>
      <div className="mt-0.5 p-1.5 bg-blue-50 text-blue-600 rounded-md shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground font-medium mb-0.5">{label}</p>
        <div className="text-sm font-medium text-slate-800">{value}</div>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[95vw] h-[95vh] flex flex-col p-0 gap-0 bg-slate-50/50">
        <DialogHeader className="p-4 px-6 border-b shrink-0 bg-white shadow-sm">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 ring-2 ring-slate-100 shadow-sm">
                <AvatarImage
                  src={`https://api.dicebear.com/7.x/initials/svg?seed=${candidate.full_name}`}
                  alt={candidate.full_name}
                />
                <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
                  {candidate.full_name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div>
                <DialogTitle className="text-2xl font-bold text-slate-900">{candidate.full_name}</DialogTitle>
                <div className="flex items-center gap-2 mt-1.5">
                  <Badge className={`${statusInfo.color} font-medium border-0 px-2.5`}>{statusInfo.label}</Badge>
                  {candidate.application?.position && (
                    <Badge variant="outline" className="font-normal bg-slate-50">
                      {String(candidate.application.position)}
                    </Badge>
                  )}
                  <div className="h-1 w-1 rounded-full bg-slate-300 mx-1"></div>
                  <span className="text-sm text-muted-foreground">ID: {candidate.id.slice(0, 8)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => setShowCVViewer(true)}
                variant="outline"
                className={`flex items-center gap-2 shadow-sm transition-all ${getCVStatus(candidate.cv_url).hasCV
                  ? "bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100 hover:text-purple-800"
                  : "bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100 hover:text-orange-800"
                  }`}
              >
                <FileText className="h-4 w-4" />
                {getCVButtonText(candidate.cv_url)}
                {!getCVStatus(candidate.cv_url).hasCV && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-100 text-[10px] font-bold text-orange-600">
                    !
                  </span>
                )}
              </Button>
            </div>
          </div>
          <DialogDescription className="mt-2 text-slate-500">
            Xem chi tiết hồ sơ toàn diện của ứng viên
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-8 max-w-5xl mx-auto">

            {/* 1. Contact Info & Application Info */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <section className="space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    1. Thông Tin Liên Hệ
                  </h3>
                  <Separator className="flex-1" />
                </div>
                <div className="bg-white p-5 rounded-xl border shadow-sm grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-4">
                  <DetailRow icon={Mail} label="Email" value={candidate.email} />
                  <DetailRow icon={Phone} label="Điện thoại" value={candidate.phone || "Chưa cập nhật"} />
                  <DetailRow icon={MapPin} label="Địa chỉ" value={candidate.address || "Chưa cập nhật"} className="md:col-span-2" />
                  <DetailRow icon={User} label="Giới tính" value={candidate.gender === 'Male' ? 'Nam' : candidate.gender === 'Female' ? 'Nữ' : candidate.gender || "Chưa cập nhật"} />
                  <DetailRow icon={Globe} label="Nguồn ứng tuyển" value={candidate.source || "Website"} />
                </div>

                {/* Social Links inside Contact */}
                {(candidate.linkedin_url || candidate.cv_url) && (
                  <div className="flex gap-3">
                    {candidate.linkedin_url && (
                      <a href={candidate.linkedin_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors">
                        <Globe className="h-4 w-4" /> LinkedIn Profile
                      </a>
                    )}
                    {candidate.cv_url && (
                      <a href={candidate.cv_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors">
                        <FileText className="h-4 w-4" /> Link CV Gốc
                      </a>
                    )}
                  </div>
                )}
              </section>

              <section className="space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    2. Thông Tin Ứng Tuyển
                  </h3>
                  <Separator className="flex-1" />
                </div>
                <div className="bg-white p-5 rounded-xl border shadow-sm grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-4">
                  <DetailRow icon={Briefcase} label="Vị trí ứng tuyển" value={candidate.application?.position || "Chưa xác định"} />
                  <DetailRow icon={Clock} label="Ngày ứng tuyển" value={formatDate(candidate.application?.applied_date)} />
                  <DetailRow icon={Target} label="Phòng ban" value={candidate.application?.department || "Chưa xác định"} />
                  <DetailRow icon={Calendar} label="Cập nhật lần cuối" value={formatDate(candidate.application?.last_action_date)} />
                </div>
              </section>
            </div>

            {/* 2. Personal & Career Profile */}
            {profile && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <section className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        3. Thông Tin Cá Nhân
                      </h3>
                      <Separator className="flex-1" />
                    </div>
                    <div className="bg-white p-5 rounded-xl border shadow-sm grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-4">
                      <DetailRow icon={Calendar} label="Ngày sinh" value={formatDate(profile.birthday)} />
                      <DetailRow icon={Globe} label="Quốc tịch" value={profile.nationality || "Chưa cập nhật"} />
                      <DetailRow icon={Heart} label="Hôn nhân" value={profile.marital_status === 'Single' ? 'Độc thân' : profile.marital_status === 'Married' ? 'Đã kết hôn' : profile.marital_status || "Chưa cập nhật"} />
                      <DetailRow icon={Clock} label="Kinh nghiệm làm việc" value={`${profile.experience_years || 0} năm`} />

                      {profile.career_objectives && (
                        <div className="md:col-span-2 mt-2">
                          <p className="text-xs text-muted-foreground font-medium mb-1 flex items-center gap-1"><Target className="h-3 w-3" /> Mục tiêu nghề nghiệp</p>
                          <div className="bg-slate-50 p-3 rounded-lg text-sm text-slate-700 italic border">
                            "{profile.career_objectives}"
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        4. Nhu Cầu Nghề Nghiệp
                      </h3>
                      <Separator className="flex-1" />
                    </div>
                    <div className="bg-white p-5 rounded-xl border shadow-sm grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-4">
                      <DetailRow icon={Award} label="Cấp độ hiện tại" value={profile.career_level || "Chưa cập nhật"} />
                      <DetailRow icon={Briefcase} label="Loại công việc" value={profile.job_type === 'full_time' ? 'Toàn thời gian' : profile.job_type || "Chưa cập nhật"} />
                      <DetailRow icon={MapPin} label="Địa điểm mong muốn" value={profile.preferred_location || "Chưa cập nhật"} />
                      <DetailRow icon={Target} label="Ngành nghề" value={profile.preferred_industries || "Chưa cập nhật"} />
                      <DetailRow
                        icon={DollarSign}
                        label="Mức lương mong muốn"
                        value={`${formatCurrency(profile.salary_expectation_low)} - ${formatCurrency(profile.salary_expectation_high)}`}
                        className="md:col-span-2"
                      />
                    </div>
                  </section>
                </div>

                {/* 3. Education & Certs */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <section className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        5. Học Vấn
                      </h3>
                      <Separator className="flex-1" />
                    </div>
                    <div className="bg-white p-5 rounded-xl border shadow-sm space-y-4">
                      {profile.education && Array.isArray(profile.education) && profile.education.length > 0 ? (
                        profile.education.map((edu, idx) => (
                          <div key={idx} className="flex gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                            <div className="mt-1 h-10 w-10 flex items-center justify-center rounded-full bg-blue-100 text-blue-600 shrink-0">
                              <GraduationCap className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-slate-900">{edu.degree || "Bằng cấp"} - {edu.major}</h4>
                              <p className="text-sm text-slate-600 font-medium">{edu.university}</p>
                              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Clock className="h-3 w-3" /> Năm tốt nghiệp: {edu.completion_date || "N/A"}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground italic text-center py-4">Chưa có thông tin học vấn</p>
                      )}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        6. Chứng Chỉ
                      </h3>
                      <Separator className="flex-1" />
                    </div>
                    <div className="bg-white p-5 rounded-xl border shadow-sm space-y-4">
                      {profile.certs && Array.isArray(profile.certs) && profile.certs.length > 0 ? (
                        profile.certs.map((cert, idx) => (
                          <div key={idx} className="flex gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                            <div className="mt-1 h-10 w-10 flex items-center justify-center rounded-full bg-orange-100 text-orange-600 shrink-0">
                              <Award className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-slate-900">{typeof cert === 'string' ? cert : cert.name}</h4>
                              {typeof cert === 'object' && (
                                <>
                                  <p className="text-sm text-slate-600 font-medium">{cert.issuer || cert.issued_by}</p>
                                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Clock className="h-3 w-3" /> Ngày cấp: {cert.date || cert.year}</p>
                                </>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground italic text-center py-4">Chưa có chứng chỉ</p>
                      )}
                    </div>
                  </section>
                </div>

                {/* 4. Skills */}
                <section className="space-y-4">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      7. Kỹ Năng Ngôn Ngữ
                    </h3>
                    <Separator className="flex-1" />
                  </div>
                  <div className="bg-white p-6 rounded-xl border shadow-sm">
                    {profile.language_skills ? (
                      <div className="flex flex-wrap gap-3">
                        {Array.isArray(profile.language_skills) ? (
                          profile.language_skills.map((skill, idx) => (
                            <Badge key={idx} variant="secondary" className="px-3 py-1.5 text-sm bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-100">
                              <span className="font-semibold">{skill.language}</span>
                              {skill.level && <span className="ml-1 opacity-75">- {skill.level}</span>}
                            </Badge>
                          ))
                        ) : (
                          Object.entries(profile.language_skills).map(([lang, lvl], idx) => (
                            <Badge key={idx} variant="secondary" className="px-3 py-1.5 text-sm bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-100">
                              <span className="font-semibold">{lang}</span>
                              {lvl && <span className="ml-1 opacity-75">- {lvl}</span>}
                            </Badge>
                          ))
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic text-center">Chưa có thông tin kỹ năng</p>
                    )}
                  </div>
                </section>

              </>
            )}

            {!profile && !loading && (
              <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-dashed text-center">
                <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
                  <User className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">Chưa có hồ sơ chi tiết</h3>
                <p className="text-slate-500 max-w-sm mt-1">
                  Chưa có thông tin chi tiết (học vấn, kinh nghiệm...) cho ứng viên này. Vui lòng cập nhật thêm.
                </p>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-4 border-t bg-white flex justify-end shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button>
        </div>
      </DialogContent>
      {showCVViewer && (
        <CVViewerDialog
          candidateId={candidate.id}
          open={showCVViewer}
          onOpenChange={setShowCVViewer}
          candidateName={candidate.full_name}
        />
      )}
    </Dialog>
  );
}
