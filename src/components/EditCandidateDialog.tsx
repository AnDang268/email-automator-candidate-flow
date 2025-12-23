import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, User, Plus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CandidateWithApplication } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { CandidateProfileService } from "@/services/candidateProfileService";
import { supabase } from "@/integrations/supabase/client";

// Combined Schema
const fullCandidateSchema = z.object({
  // Basic Info
  full_name: z.string().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  phone: z.string().optional(),
  address: z.string().optional(),
  linkedin_url: z.string().optional().or(z.literal("")),
  cv_url: z.string().optional().or(z.literal("")),
  source: z.string().optional(),
  gender: z.string().optional(),
  position: z.string().optional(),

  // Profile Info
  birthday: z.string().optional(),
  nationality: z.string().optional(),
  marital_status: z.string().optional(),
  experience_years: z.number().min(0).max(50).optional(),
  career_level: z.string().optional(),
  job_type: z.string().optional(),
  preferred_location: z.string().optional(),
  preferred_industries: z.string().optional(),
  career_objectives: z.string().optional(),
  salary_expectation_low: z.number().min(0).optional(),
  salary_expectation_high: z.number().min(0).optional(),
});

type FullCandidateFormData = z.infer<typeof fullCandidateSchema>;

interface EditCandidateDialogProps {
  candidate: CandidateWithApplication | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

interface Education {
  degree: string;
  major: string;
  university: string;
  completion_date: string;
}

interface Certificate {
  name: string;
  issuer: string;
  date: string;
}

export function EditCandidateDialog({
  candidate,
  open,
  onOpenChange,
  onUpdate,
}: EditCandidateDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("contact");

  // Basic Info Options
  const [genderOptions, setGenderOptions] = useState<{ code: string; label: string }[]>([]);
  const [sourceOptions, setSourceOptions] = useState<{ code: string; label: string }[]>([]);
  const [positionOptions, setPositionOptions] = useState<{ position_code: string; position_name: string }[]>([]);

  // Profile Complex Data State
  const [education, setEducation] = useState<Education[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [languageSkills, setLanguageSkills] = useState<Record<string, string>>({});
  const [newLanguage, setNewLanguage] = useState({ language: "", level: "" });

  const { toast } = useToast();

  const form = useForm<FullCandidateFormData>({
    resolver: zodResolver(fullCandidateSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      address: "",
      linkedin_url: "",
      cv_url: "",
      source: "",
      gender: "",
      position: "",
      birthday: "",
      nationality: "",
      marital_status: "",
      experience_years: 0,
      career_level: "",
      job_type: "",
      preferred_location: "",
      preferred_industries: "",
      career_objectives: "",
      salary_expectation_low: 0,
      salary_expectation_high: 0,
    },
  });

  // Fetch basic options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [genderResult, sourceResult, positionsResult] = await Promise.all([
          supabase.from("gender_options").select("code, label").eq("is_active", true).order("id"),
          supabase.from("candidate_sources").select("code, label").eq("is_active", true).order("sort_order"),
          supabase.from("positions").select("position_code, position_name").eq("status", "active").order("position_name"),
        ]);

        if (genderResult.error) throw genderResult.error;
        if (sourceResult.error) throw sourceResult.error;
        if (positionsResult.error) throw positionsResult.error;

        setGenderOptions(genderResult.data || []);
        setSourceOptions(sourceResult.data || []);
        setPositionOptions(positionsResult.data || []);
      } catch (error) {
        console.error("Error fetching options:", error);
      }
    };

    if (open) {
      fetchOptions();
      setActiveTab("contact");
    }
  }, [open]);

  // Fetch candidate and profile data
  useEffect(() => {
    const loadData = async () => {
      if (!candidate || !open) return;

      // 1. Set Basic Info
      form.setValue("full_name", candidate.full_name || "");
      form.setValue("email", candidate.email || "");
      form.setValue("phone", candidate.phone || "");
      form.setValue("address", candidate.address || "");
      form.setValue("linkedin_url", candidate.linkedin_url || "");
      form.setValue("cv_url", candidate.cv_url || "");
      form.setValue("source", candidate.source || "");
      form.setValue("gender", candidate.gender || "");
      form.setValue("position", candidate.position || "");

      // 2. Fetch and Set Profile Info
      try {
        const profile = await CandidateProfileService.getCandidateProfile(candidate.id);
        if (profile) {
          form.setValue("birthday", profile.birthday || "");
          form.setValue("nationality", profile.nationality || "");
          form.setValue("marital_status", profile.marital_status || "");
          form.setValue("experience_years", profile.experience_years || 0);
          form.setValue("career_level", profile.career_level || "");
          form.setValue("job_type", profile.job_type || "");
          form.setValue("preferred_location", profile.preferred_location || "");
          form.setValue("preferred_industries", profile.preferred_industries || "");
          form.setValue("career_objectives", profile.career_objectives || "");
          form.setValue("salary_expectation_low", profile.salary_expectation_low || 0);
          form.setValue("salary_expectation_high", profile.salary_expectation_high || 0);

          // Handle Complex Profile Data
          // Parse education data
          let educationData: Education[] = [];
          if (profile.education) {
            if (Array.isArray(profile.education)) {
              educationData = profile.education as unknown as Education[];
            } else if (typeof profile.education === "string") {
              try {
                const trimmed = (profile.education as string).trim();
                if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
                  const parsed = JSON.parse(profile.education as string);
                  educationData = Array.isArray(parsed) ? parsed : [];
                } else {
                  educationData = [{
                    university: "Chưa cập nhật",
                    degree: profile.education,
                    major: "",
                    completion_date: ""
                  }];
                }
              } catch (e) {
                educationData = [{
                  university: "Chưa cập nhật",
                  degree: profile.education,
                  major: "",
                  completion_date: ""
                }];
              }
            } else if (typeof profile.education === "object") {
              educationData = Array.isArray(profile.education) ? profile.education : [];
            }
          }
          setEducation(educationData);

          // Parse certificates data
          let certsData: string[] = [];
          if (profile.certs) {
            if (Array.isArray(profile.certs)) {
              certsData = profile.certs as string[];
            } else if (typeof profile.certs === "string") {
              try {
                const trimmed = (profile.certs as string).trim();
                if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
                  const parsed = JSON.parse(profile.certs as string);
                  certsData = Array.isArray(parsed) ? parsed : [];
                }
              } catch (e) { }
            }
          }
          const certificateObjects = certsData.map((cert) => {
            if (typeof cert === "string") {
              return { name: cert, issuer: "", date: "" };
            }
            return cert as Certificate;
          });
          setCertificates(certificateObjects);

          // Parse language skills
          let languageData: Record<string, string> = {};
          if (profile.language_skills) {
            if (typeof profile.language_skills === "object" && !Array.isArray(profile.language_skills)) {
              languageData = profile.language_skills as Record<string, string>;
            } else if (typeof profile.language_skills === "string") {
              try {
                const trimmed = (profile.language_skills as string).trim();
                if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
                  const parsed = JSON.parse(profile.language_skills as string);
                  if (typeof parsed === "object" && !Array.isArray(parsed)) {
                    languageData = parsed;
                  }
                }
              } catch (e) { }
            }
          }
          setLanguageSkills(languageData);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      }
    };

    loadData();
  }, [candidate, open, form]);

  const onSubmit = async (data: FullCandidateFormData) => {
    if (!candidate) return;
    setIsLoading(true);

    try {
      // 1. Update Basic Candidate Info
      const basicData = {
        full_name: data.full_name,
        email: data.email,
        phone: data.phone || undefined,
        address: data.address || undefined,
        linkedin_url: data.linkedin_url || undefined,
        cv_url: data.cv_url || undefined,
        source: data.source || undefined,
        gender: data.gender || undefined,
        position: data.position || undefined,
      };

      await CandidateService.updateCandidate(candidate.id, basicData);

      // 2. Upsert Profile Info
      const profileData = {
        candidate_id: candidate.id,
        birthday: data.birthday,
        nationality: data.nationality,
        marital_status: data.marital_status,
        experience_years: data.experience_years,
        career_level: data.career_level,
        job_type: data.job_type,
        preferred_location: data.preferred_location,
        preferred_industries: data.preferred_industries,
        career_objectives: data.career_objectives,
        salary_expectation_low: data.salary_expectation_low,
        salary_expectation_high: data.salary_expectation_high,
        education: education.length > 0 ? education as unknown as Record<string, unknown> : undefined,
        certs: certificates.length > 0 ? certificates as unknown as Record<string, unknown> : undefined,
        language_skills: Object.keys(languageSkills).length > 0 ? languageSkills as Record<string, unknown> : undefined,
      };

      await CandidateProfileService.upsertCandidateProfile(profileData);

      toast({
        title: "Cập nhật thành công",
        description: `Thông tin của ${data.full_name} đã được cập nhật.`,
      });

      onUpdate();
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating candidate:", error);
      toast({
        title: "Lỗi cập nhật",
        description: "Không thể cập nhật thông tin ứng viên. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Helper functions for dynamic lists (Education, Certs, Languages)
  const addEducation = () => setEducation([...education, { degree: "", major: "", university: "", completion_date: "" }]);
  const removeEducation = (index: number) => setEducation(education.filter((_, i) => i !== index));
  const updateEducation = (index: number, field: keyof Education, value: string) => {
    const updated = [...education];
    updated[index] = { ...updated[index], [field]: value };
    setEducation(updated);
  };

  const addCertificate = () => setCertificates([...certificates, { name: "", issuer: "", date: "" }]);
  const removeCertificate = (index: number) => setCertificates(certificates.filter((_, i) => i !== index));
  const updateCertificate = (index: number, field: keyof Certificate, value: string) => {
    const updated = [...certificates];
    updated[index] = { ...updated[index], [field]: value };
    setCertificates(updated);
  };

  const addLanguageSkill = () => {
    if (newLanguage.language && newLanguage.level) {
      setLanguageSkills({ ...languageSkills, [newLanguage.language]: newLanguage.level });
      setNewLanguage({ language: "", level: "" });
    }
  };
  const removeLanguageSkill = (language: string) => {
    const updated = { ...languageSkills };
    delete updated[language];
    setLanguageSkills(updated);
  };

  if (!candidate) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <User className="h-5 w-5" />
            <span>Chỉnh sửa thông tin ứng viên</span>
          </DialogTitle>
          <DialogDescription>
            Cập nhật toàn bộ thông tin và hồ sơ của ứng viên.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 flex-1">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto">
              <TabsTrigger value="contact">Liên hệ</TabsTrigger>
              <TabsTrigger value="personal">Cá nhân</TabsTrigger>
              <TabsTrigger value="career">Nghề nghiệp</TabsTrigger>
              <TabsTrigger value="education">Học vấn</TabsTrigger>
              <TabsTrigger value="skills">Kỹ năng</TabsTrigger>
            </TabsList>

            {/* TAB 1: BASIC CONTACT INFO */}
            <TabsContent value="contact" className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="full_name">Họ và tên *</Label>
                  <Input id="full_name" {...form.register("full_name")} placeholder="Nguyễn Văn A" />
                  {form.formState.errors.full_name && <p className="text-sm text-destructive">{form.formState.errors.full_name.message}</p>}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" {...form.register("email")} placeholder="nguyen@example.com" />
                  {form.formState.errors.email && <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="phone">Số điện thoại</Label>
                  <Input id="phone" {...form.register("phone")} placeholder="0901234567" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="address">Địa chỉ</Label>
                  <Input id="address" {...form.register("address")} placeholder="Địa chỉ hiện tại" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="gender">Giới tính</Label>
                  <Select value={form.watch("gender") || ""} onValueChange={(val) => form.setValue("gender", val)}>
                    <SelectTrigger><SelectValue placeholder="Chọn giới tính" /></SelectTrigger>
                    <SelectContent>
                      {genderOptions.map(opt => <SelectItem key={opt.code} value={opt.code}>{opt.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="source">Nguồn ứng tuyển</Label>
                  <Select value={form.watch("source") || ""} onValueChange={(val) => form.setValue("source", val)}>
                    <SelectTrigger><SelectValue placeholder="Chọn nguồn" /></SelectTrigger>
                    <SelectContent>
                      {sourceOptions.map(opt => <SelectItem key={opt.code} value={opt.code}>{opt.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="position">Vị trí ứng tuyển</Label>
                  <Select value={form.watch("position") || ""} onValueChange={(val) => form.setValue("position", val)}>
                    <SelectTrigger><SelectValue placeholder="Chọn vị trí" /></SelectTrigger>
                    <SelectContent>
                      {positionOptions.map(opt => <SelectItem key={opt.position_code} value={opt.position_name}>{opt.position_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="linkedin_url">LinkedIn URL</Label>
                  <Input id="linkedin_url" {...form.register("linkedin_url")} placeholder="https://linkedin.com/in/..." />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cv_url">CV URL</Label>
                  <Input id="cv_url" {...form.register("cv_url")} placeholder="https://drive.google.com/..." />
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: PERSONAL INFO */}
            <TabsContent value="personal" className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="birthday">Ngày sinh</Label>
                  <Input id="birthday" type="date" {...form.register("birthday")} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="nationality">Quốc tịch</Label>
                  <Input id="nationality" {...form.register("nationality")} placeholder="Vietnamese" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="marital_status">Tình trạng hôn nhân</Label>
                  <Select value={form.watch("marital_status") || ""} onValueChange={(val) => form.setValue("marital_status", val)}>
                    <SelectTrigger><SelectValue placeholder="Chọn tình trạng" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Single">Độc thân</SelectItem>
                      <SelectItem value="Married">Đã kết hôn</SelectItem>
                      <SelectItem value="Divorced">Đã ly hôn</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="experience_years">Số năm kinh nghiệm</Label>
                  <Input id="experience_years" type="number" min="0" {...form.register("experience_years", { valueAsNumber: true })} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="career_objectives">Mục tiêu nghề nghiệp</Label>
                <Textarea id="career_objectives" {...form.register("career_objectives")} placeholder="Mô tả mục tiêu..." />
              </div>
            </TabsContent>

            {/* TAB 3: CAREER INFO */}
            <TabsContent value="career" className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="career_level">Cấp độ hiện tại</Label>
                  <Select value={form.watch("career_level") || ""} onValueChange={(val) => form.setValue("career_level", val)}>
                    <SelectTrigger><SelectValue placeholder="Chọn cấp độ" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="intern">Thực tập sinh</SelectItem>
                      <SelectItem value="junior">Nhân viên</SelectItem>
                      <SelectItem value="senior">Senior</SelectItem>
                      <SelectItem value="lead">Trưởng nhóm</SelectItem>
                      <SelectItem value="manager">Quản lý</SelectItem>
                      <SelectItem value="director">Giám đốc</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="job_type">Loại công việc mong muốn</Label>
                  <Select value={form.watch("job_type") || ""} onValueChange={(val) => form.setValue("job_type", val)}>
                    <SelectTrigger><SelectValue placeholder="Chọn loại công việc" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full_time">Toàn thời gian</SelectItem>
                      <SelectItem value="part_time">Bán thời gian</SelectItem>
                      <SelectItem value="contract">Hợp đồng</SelectItem>
                      <SelectItem value="freelance">Tự do</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="preferred_location">Địa điểm làm việc</Label>
                  <Input id="preferred_location" {...form.register("preferred_location")} placeholder="Hồ Chí Minh..." />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="preferred_industries">Ngành nghề</Label>
                  <Input id="preferred_industries" {...form.register("preferred_industries")} placeholder="IT, Banking..." />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="salary_expectation_low">Lương mong muốn (Thấp nhất)</Label>
                  <Input id="salary_expectation_low" type="number" min="0" {...form.register("salary_expectation_low", { valueAsNumber: true })} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="salary_expectation_high">Lương mong muốn (Cao nhất)</Label>
                  <Input id="salary_expectation_high" type="number" min="0" {...form.register("salary_expectation_high", { valueAsNumber: true })} />
                </div>
              </div>
            </TabsContent>

            {/* TAB 4: EDUCATION & CERTS */}
            <TabsContent value="education" className="space-y-4 pt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex justify-between items-center">
                    Học vấn
                    <Button type="button" onClick={addEducation} size="sm" variant="outline"><Plus className="h-4 w-4 mr-1" /> Thêm</Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {education.map((edu, index) => (
                    <div key={index} className="p-3 border rounded-lg relative bg-slate-50">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-1 right-1 h-6 w-6 p-0" onClick={() => removeEducation(index)}>
                        <X className="h-3 w-3" />
                      </Button>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pr-6">
                        <div className="grid gap-1">
                          <Label className="text-xs">Bằng cấp</Label>
                          <Select
                            value={["Thạc sĩ", "Đại Học", "Cao Đẳng", "TCCN", "12/12"].includes(edu.degree) ? edu.degree : "Khác"}
                            onValueChange={(val) => updateEducation(index, "degree", val === "Khác" ? "" : val)}
                          >
                            <SelectTrigger className="h-8"><SelectValue placeholder="Chọn" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Thạc sĩ">Thạc sĩ</SelectItem>
                              <SelectItem value="Đại Học">Đại Học</SelectItem>
                              <SelectItem value="Cao Đẳng">Cao Đẳng</SelectItem>
                              <SelectItem value="TCCN">TCCN</SelectItem>
                              <SelectItem value="12/12">12/12</SelectItem>
                              <SelectItem value="Khác">Khác</SelectItem>
                            </SelectContent>
                          </Select>
                          {!["Thạc sĩ", "Đại Học", "Cao Đẳng", "TCCN", "12/12"].includes(edu.degree) && (
                            <Input value={edu.degree} onChange={(e) => updateEducation(index, "degree", e.target.value)} placeholder="Nhập tên bằng..." className="h-8 mt-1" />
                          )}
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs">Chuyên ngành</Label>
                          <Input value={edu.major} onChange={(e) => updateEducation(index, "major", e.target.value)} className="h-8" />
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs">Trường</Label>
                          <Input value={edu.university} onChange={(e) => updateEducation(index, "university", e.target.value)} className="h-8" />
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs">Năm tốt nghiệp</Label>
                          <Input value={edu.completion_date} onChange={(e) => updateEducation(index, "completion_date", e.target.value)} className="h-8" />
                        </div>
                      </div>
                    </div>
                  ))}
                  {education.length === 0 && <p className="text-sm text-muted-foreground text-center">Chưa có thông tin.</p>}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex justify-between items-center">
                    Chứng chỉ
                    <Button type="button" onClick={addCertificate} size="sm" variant="outline"><Plus className="h-4 w-4 mr-1" /> Thêm</Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {certificates.map((cert, index) => (
                    <div key={index} className="p-3 border rounded-lg relative bg-slate-50">
                      <Button type="button" variant="ghost" size="sm" className="absolute top-1 right-1 h-6 w-6 p-0" onClick={() => removeCertificate(index)}>
                        <X className="h-3 w-3" />
                      </Button>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pr-6">
                        <div className="grid gap-1">
                          <Label className="text-xs">Tên chứng chỉ</Label>
                          <Input value={cert.name} onChange={(e) => updateCertificate(index, "name", e.target.value)} className="h-8" />
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs">Nơi cấp</Label>
                          <Input value={cert.issuer} onChange={(e) => updateCertificate(index, "issuer", e.target.value)} className="h-8" />
                        </div>
                        <div className="grid gap-1">
                          <Label className="text-xs">Ngày cấp</Label>
                          <Input value={cert.date} onChange={(e) => updateCertificate(index, "date", e.target.value)} className="h-8" />
                        </div>
                      </div>
                    </div>
                  ))}
                  {certificates.length === 0 && <p className="text-sm text-muted-foreground text-center">Chưa có chứng chỉ.</p>}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 5: SKILLS */}
            <TabsContent value="skills" className="space-y-4 pt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Kỹ năng ngôn ngữ</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(languageSkills).map(([lang, lvl]) => (
                      <Badge key={lang} variant="secondary" className="pl-2 pr-1 py-1">
                        {lang}: {lvl}
                        <Button type="button" variant="ghost" size="sm" className="ml-1 h-4 w-4 p-0 hover:bg-transparent" onClick={() => removeLanguageSkill(lang)}>
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2 items-end">
                    <div className="grid gap-1 flex-1">
                      <Label className="text-xs">Ngôn ngữ</Label>
                      <Input value={newLanguage.language} onChange={(e) => setNewLanguage({ ...newLanguage, language: e.target.value })} placeholder="Anh, Nhật..." />
                    </div>
                    <div className="grid gap-1 w-32">
                      <Label className="text-xs">Trình độ</Label>
                      <Select value={newLanguage.level} onValueChange={(val) => setNewLanguage({ ...newLanguage, level: val })}>
                        <SelectTrigger><SelectValue placeholder="Chọn" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Basic">Cơ bản</SelectItem>
                          <SelectItem value="Intermediate">Trung bình</SelectItem>
                          <SelectItem value="Advanced">Khá</SelectItem>
                          <SelectItem value="Fluent">Thành thạo</SelectItem>
                          <SelectItem value="Native">Bản ngữ</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="button" onClick={addLanguageSkill} size="icon"><Plus className="h-4 w-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <DialogFooter className="sticky bottom-0 bg-background pt-2 border-t mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Đang lưu...</> : <><Save className="mr-2 h-4 w-4" /> Lưu thay đổi</>}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
