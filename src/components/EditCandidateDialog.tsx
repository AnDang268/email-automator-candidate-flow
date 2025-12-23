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
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, User, Plus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CandidateWithApplication } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { CandidateProfileService } from "@/services/candidateProfileService";
import { supabase } from "@/integrations/supabase/client";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

// Combined Schema (same as before)
const fullCandidateSchema = z.object({
  full_name: z.string().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  phone: z.string().optional(),
  address: z.string().optional(),
  linkedin_url: z.string().optional().or(z.literal("")),
  cv_url: z.string().optional().or(z.literal("")),
  source: z.string().optional(),
  gender: z.string().optional(),
  position: z.string().optional(),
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
  const [genderOptions, setGenderOptions] = useState<{ code: string; label: string }[]>([]);
  const [sourceOptions, setSourceOptions] = useState<{ code: string; label: string }[]>([]);
  const [positionOptions, setPositionOptions] = useState<{ position_code: string; position_name: string }[]>([]);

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

  // Fetch Options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [genderResult, sourceResult, positionsResult] = await Promise.all([
          supabase.from("gender_options").select("code, label").eq("is_active", true).order("id"),
          supabase.from("candidate_sources").select("code, label").eq("is_active", true).order("sort_order"),
          supabase.from("positions").select("position_code, position_name").eq("status", "active").order("position_name"),
        ]);
        if (genderResult.data) setGenderOptions(genderResult.data);
        if (sourceResult.data) setSourceOptions(sourceResult.data);
        if (positionsResult.data) setPositionOptions(positionsResult.data);
      } catch (error) { console.error("Error fetching options:", error); }
    };
    if (open) fetchOptions();
  }, [open]);

  // Load Data
  useEffect(() => {
    const loadData = async () => {
      if (!candidate || !open) return;

      // Basic Fields
      const basicFields: (keyof FullCandidateFormData)[] = ["full_name", "email", "phone", "address", "linkedin_url", "cv_url", "source", "gender", "position"];
      basicFields.forEach(field => {
        form.setValue(field, (candidate as any)[field] || "");
      });

      // Profile Fields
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

          // Handle Education
          let eduData: Education[] = [];
          if (profile.education) {
            try {
              if (Array.isArray(profile.education)) eduData = profile.education as unknown as Education[];
              else if (typeof profile.education === 'string') {
                const parsed = JSON.parse(profile.education);
                eduData = Array.isArray(parsed) ? parsed : [];
              }
            } catch (e) {
              if (typeof profile.education === 'string') eduData = [{ university: "N/A", degree: profile.education, major: "", completion_date: "" }];
            }
          }
          setEducation(eduData);

          // Handle Certs
          let certData: Certificate[] = [];
          if (profile.certs) {
            try {
              let raw = profile.certs;
              if (typeof raw === 'string') raw = JSON.parse(raw);
              if (Array.isArray(raw)) {
                certData = raw.map(c => typeof c === 'string' ? { name: c, issuer: "", date: "" } : c);
              }
            } catch (e) { }
          }
          setCertificates(certData);

          // Handle Languages
          let langData: Record<string, string> = {};
          if (profile.language_skills) {
            try {
              let raw = profile.language_skills;
              if (typeof raw === 'string') raw = JSON.parse(raw);
              if (typeof raw === 'object' && !Array.isArray(raw)) langData = raw as Record<string, string>;
            } catch (e) { }
          }
          setLanguageSkills(langData);
        }
      } catch (error) { console.error("Error fetching profile:", error); }
    };
    loadData();
  }, [candidate, open, form]);

  const onSubmit = async (data: FullCandidateFormData) => {
    if (!candidate) return;
    setIsLoading(true);
    try {
      await CandidateService.updateCandidate(candidate.id, {
        full_name: data.full_name,
        email: data.email,
        phone: data.phone || undefined,
        address: data.address || undefined,
        linkedin_url: data.linkedin_url || undefined,
        cv_url: data.cv_url || undefined,
        source: data.source || undefined,
        gender: data.gender || undefined,
        position: data.position || undefined,
      });

      await CandidateProfileService.upsertCandidateProfile({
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
      });

      toast({ title: "Cập nhật thành công", description: "Hồ sơ đã được lưu." });
      onUpdate();
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Lỗi", description: "Không thể lưu hồ sơ.", variant: "destructive" });
    } finally { setIsLoading(false); }
  };

  // Helpers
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

  if (!candidate) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[95vw] h-[95vh] flex flex-col p-0 overflow-hidden bg-slate-50/50">
        <DialogHeader className="p-4 px-6 border-b shrink-0 bg-white shadow-sm flex flex-row items-center justify-between space-y-0">
          <div>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold text-slate-800">
              <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                <User className="h-5 w-5" />
              </div>
              Chỉnh Sửa Hồ Sơ Ứng Viên
            </DialogTitle>
            <DialogDescription className="mt-1">
              {candidate.full_name} - {candidate.id.slice(0, 8)}
            </DialogDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}><X className="h-5 w-5 text-slate-400" /></Button>
          </div>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
          <ScrollArea className="flex-1">
            <div className="p-6 md:p-8 space-y-10 max-w-5xl mx-auto">

              {/* SECTION: BASIC INFO */}
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                    1. Thông Tin Liên Hệ
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                <div className="bg-white p-6 rounded-xl border shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="grid gap-2">
                    <Label>Họ và tên <span className="text-red-500">*</span></Label>
                    <Input {...form.register("full_name")} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" />
                  </div>
                  <div className="grid gap-2">
                    <Label>Email <span className="text-red-500">*</span></Label>
                    <Input {...form.register("email")} className="bg-slate-50 border-slate-200 focus:bg-white transition-colors" />
                  </div>
                  <div className="grid gap-2">
                    <Label>Số điện thoại</Label>
                    <Input {...form.register("phone")} />
                  </div>
                  <div className="grid gap-2 lg:col-span-2">
                    <Label>Địa chỉ</Label>
                    <Input {...form.register("address")} />
                  </div>
                  <div className="grid gap-2">
                    <Label>Giới tính</Label>
                    <Select value={form.watch("gender") || ""} onValueChange={(v) => form.setValue("gender", v)}>
                      <SelectTrigger><SelectValue placeholder="Chọn" /></SelectTrigger>
                      <SelectContent>{genderOptions.map(o => <SelectItem key={o.code} value={o.code}>{o.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Nguồn</Label>
                    <Select value={form.watch("source") || ""} onValueChange={(v) => form.setValue("source", v)}>
                      <SelectTrigger><SelectValue placeholder="Chọn" /></SelectTrigger>
                      <SelectContent>{sourceOptions.map(o => <SelectItem key={o.code} value={o.code}>{o.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Vị trí</Label>
                    <Select value={form.watch("position") || ""} onValueChange={(v) => form.setValue("position", v)}>
                      <SelectTrigger><SelectValue placeholder="Chọn" /></SelectTrigger>
                      <SelectContent>{positionOptions.map(o => <SelectItem key={o.position_code} value={o.position_name}>{o.position_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </section>

              {/* SECTION: PERSONAL & CAREER */}
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                    2. Thông Tin Cá Nhân & Nghề Nghiệp
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                <div className="bg-white p-6 rounded-xl border shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="grid gap-2">
                    <Label>Ngày sinh</Label>
                    <Input type="date" {...form.register("birthday")} />
                  </div>
                  <div className="grid gap-2">
                    <Label>Quốc tịch</Label>
                    <Input {...form.register("nationality")} placeholder="Việt Nam" />
                  </div>
                  <div className="grid gap-2">
                    <Label>Hôn nhân</Label>
                    <Select value={form.watch("marital_status") || ""} onValueChange={(v) => form.setValue("marital_status", v)}>
                      <SelectTrigger><SelectValue placeholder="Chọn" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Single">Độc thân</SelectItem>
                        <SelectItem value="Married">Đã kết hôn</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Kinh nghiệm (năm)</Label>
                    <Input type="number" {...form.register("experience_years", { valueAsNumber: true })} />
                  </div>
                  <div className="grid gap-2 md:col-span-2 lg:col-span-4">
                    <Label>Mục tiêu nghề nghiệp</Label>
                    <Textarea {...form.register("career_objectives")} className="h-24 resize-none" placeholder="Mô tả mục tiêu..." />
                  </div>

                  <div className="grid gap-2"><Label>Cấp độ</Label><Input {...form.register("career_level")} /></div>
                  <div className="grid gap-2"><Label>Loại công việc</Label><Input {...form.register("job_type")} /></div>
                  <div className="grid gap-2"><Label>Địa điểm</Label><Input {...form.register("preferred_location")} /></div>
                  <div className="grid gap-2"><Label>Ngành nghề</Label><Input {...form.register("preferred_industries")} /></div>
                  <div className="grid gap-2"><Label>Lương min</Label><Input type="number" {...form.register("salary_expectation_low", { valueAsNumber: true })} /></div>
                  <div className="grid gap-2"><Label>Lương max</Label><Input type="number" {...form.register("salary_expectation_high", { valueAsNumber: true })} /></div>
                </div>
              </section>

              {/* SECTION: EDUCATION & CERTS */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                      3. Học Vấn
                    </h3>
                    <Button type="button" size="sm" variant="outline" onClick={addEducation} className="gap-1 border-dashed"><Plus className="h-3 w-3" /> Thêm</Button>
                  </div>
                  <div className="space-y-3">
                    {education.map((edu, idx) => (
                      <Card key={idx} className="relative group overflow-hidden border-slate-200">
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500"></div>
                        <CardContent className="p-4 pl-5 grid gap-3">
                          <div className="flex justify-between items-start gap-4">
                            <div className="grid gap-1 flex-1">
                              <Label className="text-xs text-muted-foreground">Trường</Label>
                              <Input value={edu.university} onChange={(e) => updateEducation(idx, 'university', e.target.value)} className="h-8" placeholder="Tên trường..." />
                            </div>
                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-500 -mt-1 -mr-2" onClick={() => removeEducation(idx)}><X className="h-4 w-4" /></Button>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs text-muted-foreground">Bằng cấp</Label><Input value={edu.degree} onChange={(e) => updateEducation(idx, 'degree', e.target.value)} className="h-8" /></div>
                            <div><Label className="text-xs text-muted-foreground">Niên khóa</Label><Input value={edu.completion_date} onChange={(e) => updateEducation(idx, 'completion_date', e.target.value)} className="h-8" placeholder="YYYY" /></div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {education.length === 0 && <div className="text-center p-6 border-2 border-dashed rounded-xl text-slate-400 text-sm">Chưa có thông tin học vấn</div>}
                  </div>
                </section>

                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                      4. Chứng Chỉ
                    </h3>
                    <Button type="button" size="sm" variant="outline" onClick={addCertificate} className="gap-1 border-dashed"><Plus className="h-3 w-3" /> Thêm</Button>
                  </div>
                  <div className="space-y-3">
                    {certificates.map((cert, idx) => (
                      <Card key={idx} className="relative group overflow-hidden border-slate-200">
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-orange-500"></div>
                        <CardContent className="p-4 pl-5 grid gap-3">
                          <div className="flex justify-between items-start gap-4">
                            <div className="grid gap-1 flex-1">
                              <Label className="text-xs text-muted-foreground">Tên chứng chỉ</Label>
                              <Input value={cert.name} onChange={(e) => updateCertificate(idx, 'name', e.target.value)} className="h-8 font-medium" />
                            </div>
                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-500 -mt-1 -mr-2" onClick={() => removeCertificate(idx)}><X className="h-4 w-4" /></Button>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs text-muted-foreground">Nơi cấp</Label><Input value={cert.issuer} onChange={(e) => updateCertificate(idx, 'issuer', e.target.value)} className="h-8" /></div>
                            <div><Label className="text-xs text-muted-foreground">Ngày cấp</Label><Input value={cert.date} onChange={(e) => updateCertificate(idx, 'date', e.target.value)} className="h-8" /></div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {certificates.length === 0 && <div className="text-center p-6 border-2 border-dashed rounded-xl text-slate-400 text-sm">Chưa có chứng chỉ</div>}
                  </div>
                </section>
              </div>

              {/* SECTION: SKILLS */}
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                    5. Kỹ Năng Ngôn Ngữ
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                <div className="bg-white p-6 rounded-xl border shadow-sm">
                  <div className="flex flex-wrap gap-2 mb-6">
                    {Object.entries(languageSkills).map(([lang, lvl]) => (
                      <Badge key={lang} variant="secondary" className="px-3 py-1 bg-indigo-50 text-indigo-700 border-indigo-100 flex items-center gap-2">
                        <span className="font-semibold">{lang}</span> <span className="opacity-70 text-xs">| {lvl}</span>
                        <button type="button" onClick={() => {
                          const next = { ...languageSkills }; delete next[lang]; setLanguageSkills(next);
                        }} className="hover:text-red-500"><X className="h-3 w-3" /></button>
                      </Badge>
                    ))}
                    {Object.keys(languageSkills).length === 0 && <span className="text-slate-400 text-sm italic">Chưa có kỹ năng</span>}
                  </div>
                  <div className="flex items-end gap-3 p-4 bg-slate-50 rounded-lg border border-dashed">
                    <div className="grid gap-1 flex-1">
                      <Label className="text-xs">Ngôn ngữ</Label>
                      <Input value={newLanguage.language} onChange={e => setNewLanguage({ ...newLanguage, language: e.target.value })} placeholder="VD: Tiếng Anh" className="h-9 bg-white" />
                    </div>
                    <div className="grid gap-1 w-48">
                      <Label className="text-xs">Trình độ</Label>
                      <Select value={newLanguage.level} onValueChange={v => setNewLanguage({ ...newLanguage, level: v })}>
                        <SelectTrigger className="h-9 bg-white"><SelectValue placeholder="Chọn" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Basic">Cơ bản</SelectItem>
                          <SelectItem value="Intermediate">Trung cấp</SelectItem>
                          <SelectItem value="Advanced">Nâng cao</SelectItem>
                          <SelectItem value="Native">Bản ngữ</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="button" onClick={addLanguageSkill} disabled={!newLanguage.language} className="h-9">Thêm</Button>
                  </div>
                </div>
              </section>

            </div>
          </ScrollArea>

          <DialogFooter className="p-4 border-t bg-white shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="mr-2">Hủy bỏ</Button>
            <Button type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />} Lưu Hồ Sơ Chi Tiết</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
