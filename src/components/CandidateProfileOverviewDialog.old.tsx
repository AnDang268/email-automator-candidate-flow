/**
 * 🎯 Candidate Profile Overview Dialog
 *
 * Read-only dialog to view complete candidate profile after import
 * Shows all extracted information organized in tabs
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  User,
  Briefcase,
  GraduationCap,
  Award,
  Languages,
  Mail,
  Phone,
  MapPin,
  Calendar,
  DollarSign,
  Globe,
} from "lucide-react";
import { CandidateProfileService } from "@/services/candidateProfileService";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Candidate } from "@/types/database";
import type { CandidateProfile } from "@/types/database";

interface CandidateProfileOverviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateId: string;
  onEdit?: () => void;
}

interface ProfileData {
  candidate: Candidate;
  profile: CandidateProfile | null;
}

export function CandidateProfileOverviewDialog({
  open,
  onOpenChange,
  candidateId,
  onEdit,
}: CandidateProfileOverviewDialogProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<ProfileData | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!candidateId || !open) return;

      setIsLoading(true);
      try {
        console.log("📊 Fetching candidate profile overview for:", candidateId);

        // ⭐ Fetch candidate basic info directly from Supabase
        const { data: candidateData, error: candidateError } = await supabase
          .from("candidates")
          .select("*")
          .eq("id", candidateId)
          .single();

        if (candidateError) {
          console.error("❌ Error fetching candidate:", candidateError);
          throw candidateError;
        }

        if (!candidateData) {
          throw new Error("Không tìm thấy ứng viên");
        }

        // Fetch candidate profile
        const profile =
          await CandidateProfileService.getCandidateProfile(candidateId);

        console.log("✅ Profile data loaded:", {
          candidate: candidateData,
          profile,
        });

        setData({ candidate: candidateData, profile });
      } catch (error) {
        console.error("Error fetching profile data:", error);
        toast.error("Không thể tải thông tin hồ sơ");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [candidateId, open]);

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Đang tải hồ sơ...</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!data) {
    return null;
  }

  const { candidate, profile } = data;

  // Parse education data (JSONB education or TEXT education_level + major)
  let educationList: any[] = [];
  if (profile?.education) {
    if (Array.isArray(profile.education)) {
      educationList = profile.education as any[];
    } else if (typeof profile.education === "string") {
      try {
        const parsed = JSON.parse(profile.education);
        educationList = Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        console.log("Could not parse education");
      }
    }
  }

  // Fallback to TEXT fields if JSONB empty
  if (
    educationList.length === 0 &&
    (profile?.education_level || profile?.major)
  ) {
    educationList = [
      {
        degree: profile.education_level,
        major: profile.major,
        level: profile.education_level,
      },
    ];
  }

  // Parse certificates (JSONB certs or TEXT certifications)
  let certsList: string[] = [];
  if (profile?.certs) {
    if (Array.isArray(profile.certs)) {
      certsList = profile.certs as string[];
    } else if (typeof profile.certs === "string") {
      try {
        const parsed = JSON.parse(profile.certs);
        certsList = Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        console.log("Could not parse certs");
      }
    }
  }

  // Fallback to TEXT certifications field
  if (certsList.length === 0 && profile?.certifications) {
    // Parse TEXT: "Content Marketing(Hubspot Academy), Digital Marketing(Hubspot)"
    certsList = profile.certifications
      .split(",")
      .map((c: string) => c.trim())
      .filter(Boolean);
  }

  // Parse language skills (JSONB language_skills or TEXT languages)
  let languageSkills: Record<string, string> = {};
  if (profile?.language_skills) {
    if (
      typeof profile.language_skills === "object" &&
      !Array.isArray(profile.language_skills)
    ) {
      languageSkills = profile.language_skills as Record<string, string>;
    } else if (typeof profile.language_skills === "string") {
      try {
        const parsed = JSON.parse(profile.language_skills);
        if (typeof parsed === "object" && !Array.isArray(parsed)) {
          languageSkills = parsed;
        }
      } catch (e) {
        console.log("Could not parse language_skills");
      }
    }
  }

  // Fallback to TEXT languages field
  if (Object.keys(languageSkills).length === 0 && profile?.languages) {
    // Parse TEXT: "Tiếng Anh: Giao tiếp, Tiếng Việt: Bản ngữ"
    const langs = profile.languages.split(",").map((l: string) => l.trim());
    langs.forEach((lang: string) => {
      const [language, level] = lang.split(":").map((s: string) => s.trim());
      if (language && level) {
        languageSkills[language] = level;
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Hồ sơ ứng viên</DialogTitle>
          <DialogDescription>
            Thông tin chi tiết đã được trích xuất từ CV
          </DialogDescription>
        </DialogHeader>

        {/* Quick Info Header */}
        <Card className="border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-3xl font-bold text-primary">
                  {candidate.full_name}
                </h2>
                {profile?.current_position && (
                  <p className="text-lg text-muted-foreground mt-1">
                    {profile.current_position}
                  </p>
                )}
                {profile?.current_company && (
                  <p className="text-sm text-muted-foreground">
                    {profile.current_company}
                  </p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                {profile?.experience_years !== null &&
                  profile?.experience_years !== undefined && (
                    <Badge variant="secondary" className="text-sm">
                      {profile.experience_years} năm kinh nghiệm
                    </Badge>
                  )}
                {profile?.career_level && (
                  <Badge variant="outline">{profile.career_level}</Badge>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              {candidate.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{candidate.email}</span>
                </div>
              )}
              {candidate.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{candidate.phone}</span>
                </div>
              )}
              {candidate.address && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{candidate.address}</span>
                </div>
              )}
              {profile?.birthday && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    {new Date(profile.birthday).toLocaleDateString("vi-VN")}
                  </span>
                </div>
              )}
              {candidate.linkedin_url && (
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={candidate.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                  >
                    LinkedIn Profile
                  </a>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tabs with detailed information */}
        <Tabs defaultValue="personal" className="w-full mt-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="personal">
              <User className="h-4 w-4 mr-2" />
              Cá nhân
            </TabsTrigger>
            <TabsTrigger value="career">
              <Briefcase className="h-4 w-4 mr-2" />
              Nghề nghiệp
            </TabsTrigger>
            <TabsTrigger value="education">
              <GraduationCap className="h-4 w-4 mr-2" />
              Học vấn
            </TabsTrigger>
            <TabsTrigger value="skills">
              <Award className="h-4 w-4 mr-2" />
              Kỹ năng
            </TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Thông tin cá nhân</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <InfoRow label="Họ và tên" value={candidate.full_name} />
                <InfoRow
                  label="Ngày sinh"
                  value={
                    profile?.birthday
                      ? new Date(profile.birthday).toLocaleDateString("vi-VN")
                      : null
                  }
                />
                <InfoRow label="Giới tính" value={candidate.gender} />
                <InfoRow label="Quốc tịch" value={profile?.nationality} />
                <InfoRow
                  label="Tình trạng hôn nhân"
                  value={profile?.marital_status}
                />
                <InfoRow label="Địa chỉ" value={candidate.address} />

                {profile?.career_objectives && (
                  <div className="pt-4 border-t">
                    <p className="font-semibold text-sm mb-2">
                      Mục tiêu nghề nghiệp:
                    </p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {profile.career_objectives}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="career" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Thông tin nghề nghiệp</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <InfoRow
                  label="Vị trí hiện tại"
                  value={profile?.current_position}
                />
                <InfoRow
                  label="Công ty hiện tại"
                  value={profile?.current_company}
                />
                <InfoRow
                  label="Số năm kinh nghiệm"
                  value={profile?.experience_years?.toString()}
                />
                <InfoRow label="Cấp độ" value={profile?.career_level} />
                <InfoRow label="Loại công việc" value={profile?.job_type} />
                <InfoRow
                  label="Địa điểm ưa thích"
                  value={profile?.preferred_location}
                />
                <InfoRow
                  label="Ngành nghề ưa thích"
                  value={profile?.preferred_industries}
                />

                {(profile?.salary_expectation_low ||
                  profile?.salary_expectation_high) && (
                  <div className="flex items-center gap-2 pt-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">
                      Mức lương mong muốn:
                    </span>
                    <span className="text-sm">
                      {profile.salary_expectation_low &&
                      profile.salary_expectation_high
                        ? `${profile.salary_expectation_low} - ${profile.salary_expectation_high} triệu VND`
                        : profile.salary_expectation_low
                          ? `Từ ${profile.salary_expectation_low} triệu VND`
                          : `Đến ${profile.salary_expectation_high} triệu VND`}
                    </span>
                  </div>
                )}

                {profile?.work_experience && (
                  <div className="pt-4 border-t mt-4">
                    <p className="font-semibold text-sm mb-2">
                      Kinh nghiệm làm việc:
                    </p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {profile.work_experience}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="education" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Học vấn</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {educationList.length > 0 ? (
                  educationList.map((edu: any, index: number) => (
                    <div key={index} className="p-4 border rounded-lg">
                      <h4 className="font-semibold">
                        {edu.degree || edu.title}
                      </h4>
                      {edu.major && (
                        <p className="text-sm text-muted-foreground">
                          {edu.major}
                        </p>
                      )}
                      {edu.university && (
                        <p className="text-sm text-muted-foreground">
                          {edu.university}
                        </p>
                      )}
                      {edu.completion_date && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Tốt nghiệp: {edu.completion_date}
                        </p>
                      )}
                      {edu.level && (
                        <Badge variant="outline" className="mt-2">
                          {edu.level}
                        </Badge>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-center text-muted-foreground py-4">
                    Chưa có thông tin học vấn
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Chứng chỉ</CardTitle>
              </CardHeader>
              <CardContent>
                {certsList.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {certsList.map((cert: string, index: number) => (
                      <Badge key={index} variant="secondary">
                        {typeof cert === "string" ? cert : (cert as any).name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-4">
                    Chưa có chứng chỉ
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="skills" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Languages className="h-5 w-5" />
                  Kỹ năng ngôn ngữ
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(languageSkills).length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(languageSkills).map(([language, level]) => (
                      <Badge
                        key={language}
                        variant="outline"
                        className="text-sm"
                      >
                        {language}:{" "}
                        <span className="font-semibold ml-1">{level}</span>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-4">
                    Chưa có thông tin kỹ năng ngôn ngữ
                  </p>
                )}
              </CardContent>
            </Card>

            {(profile?.technical_skills || profile?.skills) && (
              <Card>
                <CardHeader>
                  <CardTitle>Kỹ năng chuyên môn</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">
                    {profile.technical_skills || profile.skills}
                  </p>
                </CardContent>
              </Card>
            )}

            {profile?.soft_skills && (
              <Card>
                <CardHeader>
                  <CardTitle>Kỹ năng mềm</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">
                    {profile.soft_skills}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <div className="flex justify-end space-x-2 pt-4 border-t">
          {onEdit && (
            <Button variant="outline" onClick={onEdit}>
              Chỉnh sửa
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)}>Đóng</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Helper component for info rows
function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;

  return (
    <div className="flex items-start gap-2">
      <span className="text-sm font-medium min-w-[140px]">{label}:</span>
      <span className="text-sm text-muted-foreground">{value}</span>
    </div>
  );
}
