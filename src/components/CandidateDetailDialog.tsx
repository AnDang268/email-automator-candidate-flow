import { useState, useEffect } from "react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { getCVStatus } from "@/utils/cvHelpers";
import { Badge } from "@/components/ui/badge";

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
  Award,
  FileText,
  Target,
  X,
} from "lucide-react";
import { CVViewerDialog } from "./CVViewerDialog";

import { CandidateWithApplication, WorkExperience } from "@/types/database";
import { supabase } from "@/integrations/supabase/client";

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
  work_history?: WorkExperience[];
  work_experience?: any;
  achievements?: any;
  projects?: any;
  awards?: any;
  professional_references?: any;
  hobbies?: any;
  cv_summary?: any;
}

export function CandidateDetailDialog({
  open,
  onOpenChange,
  candidate,
}: CandidateDetailDialogProps) {
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [showCVViewer, setShowCVViewer] = useState(false);

  const fetchProfile = async (candidateId: string, signal?: AbortSignal) => {
    try {
      const { data, error } = await supabase
        .from("candidate_profiles")
        .select("*")
        .eq("candidate_id", candidateId)
        .maybeSingle();

      if (signal?.aborted) {
        return;
      }

      if (error && error.code !== "PGRST116") {
        console.error("❌ [CandidateDetailDialog] Database error:", error);

        return;
      }

      setProfile(data);
    } catch (error) {
      console.error("❌ [CandidateDetailDialog] Unexpected error:", error);
    } finally {
      if (!signal?.aborted) {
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

  const { hasCV } = getCVStatus(candidate.cv_url);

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
  const DetailRow = ({
    icon: Icon,
    label,
    value,
    className,
  }: {
    icon: any;
    label: string;
    value: string | React.ReactNode;
    className?: string;
  }) => (
    <div className={`flex items-start gap-2 ${className}`}>
      <div className="mt-0.5 p-1.5 bg-blue-50 text-blue-600 rounded-md shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1">
        <p className="text-xs text-slate-500 font-medium mb-1">{label}</p>
        <div
          className={`text-sm font-medium ${!value || value === "---" || value === "Chưa cập nhật - Chưa cập nhật" ? "text-slate-400 italic" : "text-slate-900"}`}
        >
          {!value ||
          value === "---" ||
          value === "Chưa cập nhật - Chưa cập nhật"
            ? "Chưa cập nhật"
            : value}
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[1100px] w-full max-h-[90vh] flex flex-col p-0 gap-0 bg-white shadow-xl rounded-xl">
        <DialogHeader className="p-5 border-b shrink-0 bg-white shadow-sm flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-blue-600/10 rounded-lg text-blue-700">
              <User className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-slate-900 tracking-tight">
                Chi Tiết Ứng Viên
              </DialogTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge
                  variant="outline"
                  className="text-slate-500 font-medium border-slate-300 bg-slate-100/50"
                >
                  ID: {candidate.id.slice(0, 8)}
                </Badge>
                {hasCV && (
                  <Badge
                    variant="secondary"
                    className="bg-green-50 text-green-700 border-green-200 gap-1 flex items-center cursor-pointer hover:bg-green-100 transition-colors"
                    onClick={() => setShowCVViewer(true)}
                  >
                    <FileText className="h-3 w-3" /> CV Available
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          <ScrollArea className="flex-1 h-full">
            <div className="p-6 space-y-10 max-w-4xl mx-auto">
              {/* SECTION: BASIC INFO */}
              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2 min-w-fit">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold mr-2">
                      1
                    </span>
                    Thông Tin Cơ Bản
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <DetailRow
                    icon={Mail}
                    label="Email"
                    value={candidate.email}
                  />
                  <DetailRow
                    icon={Phone}
                    label="Số điện thoại"
                    value={candidate.phone || "---"}
                  />
                  <DetailRow
                    icon={MapPin}
                    label="Địa chỉ"
                    value={candidate.address || "---"}
                  />
                  <DetailRow
                    icon={Briefcase}
                    label="Vị trí ứng tuyển"
                    value={
                      <Badge
                        variant="secondary"
                        className="font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100"
                      >
                        {candidate.application?.position || "Chưa xác định"}
                      </Badge>
                    }
                  />
                  <DetailRow
                    icon={Clock}
                    label="Nguồn"
                    value={candidate.source || "Website"}
                  />
                  <DetailRow
                    icon={Calendar}
                    label="Ngày nộp đơn"
                    value={
                      candidate.application?.applied_date
                        ? format(
                            new Date(candidate.application.applied_date),
                            "dd/MM/yyyy HH:mm",
                          )
                        : "Chưa cập nhật"
                    }
                  />
                </div>
              </section>

              {/* SECTION: PERSONAL & CAREER */}
              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2 min-w-fit">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold mr-2">
                      2
                    </span>
                    Thông Tin Hồ Sơ & Nghề Nghiệp
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                {profile ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <DetailRow
                      icon={Calendar}
                      label="Ngày sinh"
                      value={formatDate(profile.birthday)}
                    />
                    <DetailRow
                      icon={Globe}
                      label="Quốc tịch"
                      value={profile.nationality || "---"}
                    />
                    <DetailRow
                      icon={Heart}
                      label="Hôn nhân"
                      value={
                        profile.marital_status === "Single"
                          ? "Độc thân"
                          : profile.marital_status === "Married"
                            ? "Đã kết hôn"
                            : profile.marital_status || "---"
                      }
                    />
                    <DetailRow
                      icon={Clock}
                      label="Kinh nghiệm"
                      value={`${profile.experience_years || 0} năm`}
                    />

                    <DetailRow
                      icon={Award}
                      label="Cấp độ hiện tại"
                      value={profile.career_level || "---"}
                    />
                    <DetailRow
                      icon={Briefcase}
                      label="Loại công việc"
                      value={
                        profile.job_type === "full_time"
                          ? "Toàn thời gian"
                          : profile.job_type || "---"
                      }
                    />
                    <DetailRow
                      icon={MapPin}
                      label="Địa điểm mong muốn"
                      value={profile.preferred_location || "---"}
                    />
                    <DetailRow
                      icon={Target}
                      label="Ngành nghề"
                      value={profile.preferred_industries || "---"}
                    />

                    <DetailRow
                      icon={DollarSign}
                      label="Lương mong muốn"
                      value={`${formatCurrency(profile.salary_expectation_low)} - ${formatCurrency(profile.salary_expectation_high)}`}
                      className="lg:col-span-2"
                    />

                    {profile.career_objectives && (
                      <div className="md:col-span-2 lg:col-span-4 mt-2 pt-4 border-t border-dashed">
                        <p className="text-xs text-slate-500 font-bold uppercase mb-2">
                          Mục tiêu nghề nghiệp
                        </p>
                        <div className="text-sm text-slate-700 leading-relaxed italic bg-slate-50 p-4 rounded-lg border">
                          "{profile.career_objectives}"
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed">
                    Chưa có thông tin hồ sơ chi tiết
                  </div>
                )}
              </section>

              {/* SECTION: WORK HISTORY */}
              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2 min-w-fit">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold mr-2">
                      3
                    </span>
                    Kinh Nghiệm Làm Việc
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                <div className="space-y-4">
                  {profile &&
                  profile.work_history &&
                  Array.isArray(profile.work_history) &&
                  profile.work_history.length > 0 ? (
                    profile.work_history.map((work, idx) => (
                      <Card
                        key={idx}
                        className="relative overflow-hidden border-slate-200 shadow-sm hover:border-indigo-300 transition-colors"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-indigo-500"></div>
                        <CardContent className="p-4 grid gap-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-base font-bold text-slate-800">
                                {work.company || "Tên công ty"}
                              </h4>
                              <p className="text-sm text-slate-600 font-medium">
                                {work.position || "Vị trí"}
                              </p>
                            </div>
                            <Badge
                              variant="outline"
                              className={`${work.is_current ? "bg-green-50 text-green-700 border-green-200" : "bg-slate-100 text-slate-600"}`}
                            >
                              {work.start_date || "?"} -{" "}
                              {work.is_current
                                ? "Hiện tại"
                                : work.end_date || "?"}
                            </Badge>
                          </div>
                          {work.description && (
                            <div className="mt-2 text-sm text-slate-600 bg-slate-50 p-3 rounded-lg border border-dashed border-slate-200 italic">
                              {work.description}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed">
                      Chưa có thông tin kinh nghiệm
                    </div>
                  )}
                </div>
              </section>

              {/* SECTION: EDUCATION & CERTS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Education */}
                <section className="space-y-4">
                  <div className="flex items-center gap-4">
                    <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2 min-w-fit">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold mr-2">
                        4
                      </span>
                      Học Vấn
                    </h3>
                    <Separator className="flex-1 bg-slate-200" />
                  </div>
                  <div className="space-y-4">
                    {profile &&
                    profile.education &&
                    Array.isArray(profile.education) &&
                    profile.education.length > 0 ? (
                      profile.education.map((edu, idx) => (
                        <Card
                          key={idx}
                          className="relative overflow-hidden border-slate-200 shadow-sm hover:border-blue-300 transition-colors"
                        >
                          <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-blue-500"></div>
                          <CardContent className="p-4">
                            <h4 className="text-base font-bold text-slate-800">
                              {edu.university || "Trường chưa cập nhật"}
                            </h4>
                            <p className="text-sm text-slate-600 font-medium mt-1">
                              {edu.degree || "Bằng cấp"} • {edu.major}
                            </p>
                            <Badge
                              variant="secondary"
                              className="mt-3 bg-slate-100 text-slate-600 font-normal"
                            >
                              {edu.completion_date || "N/A"}
                            </Badge>
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed">
                        Chưa có thông tin học vấn
                      </div>
                    )}
                  </div>
                </section>

                {/* Certs */}
                <section className="space-y-4">
                  <div className="flex items-center gap-4">
                    <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2 min-w-fit">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold mr-2">
                        5
                      </span>
                      Chứng Chỉ
                    </h3>
                    <Separator className="flex-1 bg-slate-200" />
                  </div>
                  <div className="space-y-4">
                    {profile &&
                    profile.certs &&
                    Array.isArray(profile.certs) &&
                    profile.certs.length > 0 ? (
                      profile.certs.map((cert, idx) => (
                        <Card
                          key={idx}
                          className="relative overflow-hidden border-slate-200 shadow-sm hover:border-orange-300 transition-colors"
                        >
                          <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-orange-500"></div>
                          <CardContent className="p-4">
                            <h4 className="text-base font-bold text-slate-800">
                              {typeof cert === "string" ? cert : cert.name}
                            </h4>
                            {typeof cert === "object" && (
                              <>
                                <p className="text-sm text-slate-600 font-medium mt-1">
                                  {cert.issuer || cert.issued_by}
                                </p>
                                <Badge
                                  variant="secondary"
                                  className="mt-3 bg-slate-100 text-slate-600 font-normal"
                                >
                                  {cert.date || cert.year || "N/A"}
                                </Badge>
                              </>
                            )}
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed">
                        Chưa có chứng chỉ
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* SECTION: SKILLS */}
              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2 min-w-fit">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold mr-2">
                      6
                    </span>
                    Kỹ Năng Ngôn Ngữ
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                <div>
                  <div className="flex flex-wrap gap-3">
                    {profile &&
                    profile.language_skills &&
                    typeof profile.language_skills === "object" ? (
                      Object.entries(profile.language_skills).map(
                        ([lang, lvl]) => (
                          <Badge
                            key={lang}
                            variant="secondary"
                            className="px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center gap-2 text-sm"
                          >
                            <span className="font-bold">{lang}</span>{" "}
                            <span className="text-indigo-400">|</span>{" "}
                            <span className="opacity-80">{lvl as string}</span>
                          </Badge>
                        ),
                      )
                    ) : (
                      <span className="text-slate-500 italic">
                        Chưa có thông tin kỹ năng
                      </span>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </ScrollArea>

          {/* CV Viewer Panel - Only shows if has CV */}
          {hasCV && showCVViewer && (
            <div className="w-1/2 border-l bg-slate-100 flex flex-col">
              <div className="p-3 border-b bg-white flex justify-between items-center shadow-sm">
                <span className="font-semibold text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" /> Xem CV
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCVViewer(false)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex-1 bg-slate-200 p-4 flex items-center justify-center overflow-hidden">
                <iframe
                  src={candidate.cv_url}
                  className="w-full h-full rounded shadow-sm bg-white"
                  title="CV Viewer"
                />
              </div>
            </div>
          )}
        </div>
      </DialogContent>

      <CVViewerDialog
        open={showCVViewer}
        onOpenChange={setShowCVViewer}
        candidateId={candidate.id}
        candidateName={candidate.full_name}
      />
    </Dialog>
  );
}
