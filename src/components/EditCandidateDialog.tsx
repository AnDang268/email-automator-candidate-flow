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
import { CandidateWithApplication, WorkExperience } from "@/types/database";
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
  const [genderOptions, setGenderOptions] = useState<
    { code: string; label: string }[]
  >([]);
  const [sourceOptions, setSourceOptions] = useState<
    { code: string; label: string }[]
  >([]);
  const [positionOptions, setPositionOptions] = useState<
    { position_code: string; position_name: string }[]
  >([]);

  const [education, setEducation] = useState<Education[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [workHistory, setWorkHistory] = useState<WorkExperience[]>([]);
  const [languageSkills, setLanguageSkills] = useState<Record<string, string>>(
    {},
  );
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
        const [genderResult, sourceResult, positionsResult] = await Promise.all(
          [
            supabase
              .from("gender_options")
              .select("code, label")
              .eq("is_active", true)
              .order("id"),
            supabase
              .from("candidate_sources")
              .select("code, label")
              .eq("is_active", true)
              .order("sort_order"),
            supabase
              .from("positions")
              .select("position_code, position_name")
              .eq("status", "active")
              .order("position_name"),
          ],
        );
        if (genderResult.data) setGenderOptions(genderResult.data);
        if (sourceResult.data) setSourceOptions(sourceResult.data);
        if (positionsResult.data) setPositionOptions(positionsResult.data);
      } catch (error) {
        console.error("Error fetching options:", error);
      }
    };
    if (open) fetchOptions();
  }, [open]);

  // Load Data
  useEffect(() => {
    const loadData = async () => {
      if (!candidate || !open) return;

      // Basic Fields
      const basicFields: (keyof FullCandidateFormData)[] = [
        "full_name",
        "email",
        "phone",
        "address",
        "linkedin_url",
        "cv_url",
        "source",
        "gender",
        "position",
      ];
      basicFields.forEach((field) => {
        form.setValue(field, (candidate as any)[field] || "");
      });

      // Profile Fields
      try {
        const profile = await CandidateProfileService.getCandidateProfile(
          candidate.id,
        );
        if (profile) {
          form.setValue("birthday", profile.birthday || "");
          form.setValue("nationality", profile.nationality || "");
          form.setValue("marital_status", profile.marital_status || "");
          form.setValue("experience_years", profile.experience_years || 0);
          form.setValue("career_level", profile.career_level || "");
          form.setValue("job_type", profile.job_type || "");
          form.setValue("preferred_location", profile.preferred_location || "");
          form.setValue(
            "preferred_industries",
            profile.preferred_industries || "",
          );
          form.setValue("career_objectives", profile.career_objectives || "");
          form.setValue(
            "salary_expectation_low",
            profile.salary_expectation_low || 0,
          );
          form.setValue(
            "salary_expectation_high",
            profile.salary_expectation_high || 0,
          );

          // Handle Work History
          let workData: WorkExperience[] = [];
          if (profile.work_history) {
            try {
              if (Array.isArray(profile.work_history))
                workData = profile.work_history;
              else if (typeof profile.work_history === "string") {
                const parsed = JSON.parse(profile.work_history);
                workData = Array.isArray(parsed) ? parsed : [];
              }
            } catch (e) {
              console.error("Error parsing work_history", e);
            }
          }
          setWorkHistory(workData);

          // Handle Education
          let eduData: Education[] = [];
          if (profile.education) {
            try {
              if (Array.isArray(profile.education))
                eduData = profile.education as unknown as Education[];
              else if (typeof profile.education === "string") {
                const parsed = JSON.parse(profile.education);
                eduData = Array.isArray(parsed) ? parsed : [];
              }
            } catch (e) {
              if (typeof profile.education === "string")
                eduData = [
                  {
                    university: "N/A",
                    degree: profile.education,
                    major: "",
                    completion_date: "",
                  },
                ];
            }
          }
          setEducation(eduData);

          // Handle Certs
          let certData: Certificate[] = [];
          if (profile.certs) {
            try {
              let raw = profile.certs;
              if (typeof raw === "string") raw = JSON.parse(raw);
              if (Array.isArray(raw)) {
                certData = raw.map((c) =>
                  typeof c === "string" ? { name: c, issuer: "", date: "" } : c,
                );
              }
            } catch {
              // ignore json parse error
            }
          }
          setCertificates(certData);

          // Handle Languages
          let langData: Record<string, string> = {};
          if (profile.language_skills) {
            try {
              let raw = profile.language_skills;
              if (typeof raw === "string") raw = JSON.parse(raw);
              if (typeof raw === "object" && !Array.isArray(raw))
                langData = raw as Record<string, string>;
            } catch {
              // ignore json parse error
            }
          }
          setLanguageSkills(langData);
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
        education:
          education.length > 0
            ? (education as unknown as Record<string, unknown>)
            : undefined,
        certs:
          certificates.length > 0
            ? (certificates as unknown as Record<string, unknown>)
            : undefined,
        work_history: workHistory.length > 0 ? workHistory : undefined,
        language_skills:
          Object.keys(languageSkills).length > 0
            ? (languageSkills as Record<string, unknown>)
            : undefined,
      });

      toast({
        title: "Cập nhật thành công",
        description: "Hồ sơ đã được lưu.",
      });
      onUpdate();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể lưu hồ sơ.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Helpers
  const addEducation = () =>
    setEducation([
      ...education,
      { degree: "", major: "", university: "", completion_date: "" },
    ]);
  const removeEducation = (index: number) =>
    setEducation(education.filter((_, i) => i !== index));
  const updateEducation = (
    index: number,
    field: keyof Education,
    value: string,
  ) => {
    const updated = [...education];
    updated[index] = { ...updated[index], [field]: value };
    setEducation(updated);
  };

  const addCertificate = () =>
    setCertificates([...certificates, { name: "", issuer: "", date: "" }]);
  const removeCertificate = (index: number) =>
    setCertificates(certificates.filter((_, i) => i !== index));
  const updateCertificate = (
    index: number,
    field: keyof Certificate,
    value: string,
  ) => {
    const updated = [...certificates];
    updated[index] = { ...updated[index], [field]: value };
    setCertificates(updated);
  };

  const addWorkHistory = () =>
    setWorkHistory([
      ...workHistory,
      {
        company: "",
        position: "",
        start_date: "",
        end_date: "",
        is_current: false,
        description: "",
      },
    ]);
  const removeWorkHistory = (index: number) =>
    setWorkHistory(workHistory.filter((_, i) => i !== index));
  const updateWorkHistory = (
    index: number,
    field: keyof WorkExperience,
    value: any,
  ) => {
    const updated = [...workHistory];
    updated[index] = { ...updated[index], [field]: value };
    setWorkHistory(updated);
  };

  const addLanguageSkill = () => {
    if (newLanguage.language && newLanguage.level) {
      setLanguageSkills({
        ...languageSkills,
        [newLanguage.language]: newLanguage.level,
      });
      setNewLanguage({ language: "", level: "" });
    }
  };

  if (!candidate) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[1100px] w-full max-h-[90vh] flex flex-col p-0 overflow-hidden bg-white shadow-xl rounded-xl">
        <DialogHeader className="p-5 border-b shrink-0 bg-white shadow-sm flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600/10 p-2.5 rounded-lg text-blue-700">
              <User className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-slate-900 tracking-tight">
                Chỉnh Sửa Hồ Sơ Ứng Viên
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm font-medium text-slate-500">
                {candidate.full_name} • ID: {candidate.id.slice(0, 8)}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <ScrollArea className="flex-1">
            <div className="p-6 space-y-10 max-w-4xl mx-auto">
              {/* SECTION: BASIC INFO */}
              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2 min-w-fit">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold mr-2">
                      1
                    </span>
                    Thông Tin Liên Hệ
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Họ và tên <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      {...form.register("full_name")}
                      className="h-10 bg-slate-50 focus:bg-white transition-all text-base"
                      placeholder="Nhập họ tên..."
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Email <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      {...form.register("email")}
                      className="h-10 bg-slate-50 focus:bg-white transition-all text-base"
                      placeholder="example@email.com"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Số điện thoại
                    </Label>
                    <Input
                      {...form.register("phone")}
                      className="h-10 text-base"
                      placeholder="0909..."
                    />
                  </div>
                  <div className="grid gap-2 md:col-span-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Địa chỉ
                    </Label>
                    <Input
                      {...form.register("address")}
                      className="h-10 text-base"
                      placeholder="Số nhà, đường, quận/huyện..."
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Giới tính
                    </Label>
                    <Select
                      value={form.watch("gender") || ""}
                      onValueChange={(v) => form.setValue("gender", v)}
                    >
                      <SelectTrigger className="h-10 text-base">
                        <SelectValue placeholder="Chọn giới tính" />
                      </SelectTrigger>
                      <SelectContent>
                        {genderOptions.map((o) => (
                          <SelectItem
                            key={o.code}
                            value={o.code}
                            className="h-10"
                          >
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Nguồn ứng tuyển
                    </Label>
                    <Select
                      value={form.watch("source") || ""}
                      onValueChange={(v) => form.setValue("source", v)}
                    >
                      <SelectTrigger className="h-10 text-base">
                        <SelectValue placeholder="Chọn nguồn" />
                      </SelectTrigger>
                      <SelectContent>
                        {sourceOptions.map((o) => (
                          <SelectItem
                            key={o.code}
                            value={o.code}
                            className="h-10"
                          >
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Vị trí ứng tuyển
                    </Label>
                    <Select
                      value={form.watch("position") || ""}
                      onValueChange={(v) => form.setValue("position", v)}
                    >
                      <SelectTrigger className="h-10 text-base">
                        <SelectValue placeholder="Chọn vị trí" />
                      </SelectTrigger>
                      <SelectContent>
                        {positionOptions.map((o) => (
                          <SelectItem
                            key={o.position_code}
                            value={o.position_name}
                            className="h-10"
                          >
                            {o.position_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </section>

              {/* SECTION: PERSONAL & CAREER */}
              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2 min-w-fit">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold mr-2">
                      2
                    </span>
                    Thông Tin Cá Nhân & Nghề Nghiệp
                  </h3>
                  <Separator className="flex-1 bg-slate-200" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Ngày sinh
                    </Label>
                    <Input
                      type="date"
                      {...form.register("birthday")}
                      className="h-10 text-base"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Quốc tịch
                    </Label>
                    <Input
                      {...form.register("nationality")}
                      placeholder="Việt Nam"
                      className="h-10 text-base"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Hôn nhân
                    </Label>
                    <Select
                      value={form.watch("marital_status") || ""}
                      onValueChange={(v) => form.setValue("marital_status", v)}
                    >
                      <SelectTrigger className="h-10 text-base">
                        <SelectValue placeholder="Chọn tình trạng" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Single" className="h-10">
                          Độc thân
                        </SelectItem>
                        <SelectItem value="Married" className="h-10">
                          Đã kết hôn
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Kinh nghiệm (năm)
                    </Label>
                    <Input
                      type="number"
                      {...form.register("experience_years", {
                        valueAsNumber: true,
                      })}
                      className="h-10 text-base"
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Cấp độ hiện tại
                    </Label>
                    <Input
                      {...form.register("career_level")}
                      className="h-10 text-base"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Loại công việc
                    </Label>
                    <Input
                      {...form.register("job_type")}
                      className="h-10 text-base"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Địa điểm mong muốn
                    </Label>
                    <Input
                      {...form.register("preferred_location")}
                      className="h-10 text-base"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Ngành nghề
                    </Label>
                    <Input
                      {...form.register("preferred_industries")}
                      className="h-10 text-base"
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Lương mong muốn (min)
                    </Label>
                    <Input
                      type="number"
                      {...form.register("salary_expectation_low", {
                        valueAsNumber: true,
                      })}
                      className="h-10 text-base"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Lương mong muốn (max)
                    </Label>
                    <Input
                      type="number"
                      {...form.register("salary_expectation_high", {
                        valueAsNumber: true,
                      })}
                      className="h-10 text-base"
                    />
                  </div>

                  <div className="grid gap-2 md:col-span-2 mt-2">
                    <Label className="text-sm font-semibold text-slate-700">
                      Mục tiêu nghề nghiệp
                    </Label>
                    <Textarea
                      {...form.register("career_objectives")}
                      className="min-h-[100px] resize-y text-base"
                      placeholder="Mô tả ngắn gọn về mục tiêu nghề nghiệp của ứng viên..."
                    />
                  </div>
                </div>
              </section>

              {/* SECTION: WORK HISTORY */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold mr-2">
                      3
                    </span>
                    Kinh Nghiệm Làm Việc
                  </h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addWorkHistory}
                    className="h-10 px-3 gap-2 border-dashed hover:border-blue-500 hover:text-blue-600"
                  >
                    <Plus className="h-4 w-4" /> Thêm công ty
                  </Button>
                </div>
                <div className="space-y-4">
                  {workHistory.map((work, idx) => (
                    <Card
                      key={idx}
                      className="relative group overflow-hidden border-slate-200 hover:border-blue-300 transition-colors shadow-sm"
                    >
                      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-indigo-500"></div>
                      <CardContent className="p-4 grid gap-4">
                        <div className="flex justify-between items-start gap-4">
                          <div className="grid gap-1.5 flex-1">
                            <Label className="text-xs font-bold text-slate-500 uppercase">
                              Tên công ty
                            </Label>
                            <Input
                              value={work.company}
                              onChange={(e) =>
                                updateWorkHistory(
                                  idx,
                                  "company",
                                  e.target.value,
                                )
                              }
                              className="h-10 font-bold text-base"
                              placeholder="Tên công ty..."
                            />
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50"
                            onClick={() => removeWorkHistory(idx)}
                          >
                            <X className="h-5 w-5" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="grid gap-1.5">
                            <Label className="text-xs font-bold text-slate-500 uppercase">
                              Vị trí
                            </Label>
                            <Input
                              value={work.position}
                              onChange={(e) =>
                                updateWorkHistory(
                                  idx,
                                  "position",
                                  e.target.value,
                                )
                              }
                              className="h-10"
                              placeholder="Chức danh..."
                            />
                          </div>
                          <div className="grid gap-1.5">
                            <Label className="text-xs font-bold text-slate-500 uppercase">
                              Thời gian
                            </Label>
                            <div className="flex gap-2 items-center">
                              <Input
                                value={work.start_date}
                                onChange={(e) =>
                                  updateWorkHistory(
                                    idx,
                                    "start_date",
                                    e.target.value,
                                  )
                                }
                                className="h-10"
                                placeholder="Từ (YYYY-MM)"
                              />
                              <span className="text-slate-400">-</span>
                              <Input
                                value={work.end_date}
                                onChange={(e) =>
                                  updateWorkHistory(
                                    idx,
                                    "end_date",
                                    e.target.value,
                                  )
                                }
                                className="h-10"
                                placeholder="Đến (YYYY-MM)"
                                disabled={work.is_current}
                              />
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <input
                                type="checkbox"
                                checked={work.is_current}
                                onChange={(e) =>
                                  updateWorkHistory(
                                    idx,
                                    "is_current",
                                    e.target.checked,
                                  )
                                }
                                id={`current-${idx}`}
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <label
                                htmlFor={`current-${idx}`}
                                className="text-sm text-slate-600 select-none cursor-pointer"
                              >
                                Hiện tại đang làm việc
                              </label>
                            </div>
                          </div>
                        </div>
                        <div className="grid gap-1.5">
                          <Label className="text-xs font-bold text-slate-500 uppercase">
                            Mô tả công việc
                          </Label>
                          <Textarea
                            value={work.description}
                            onChange={(e) =>
                              updateWorkHistory(
                                idx,
                                "description",
                                e.target.value,
                              )
                            }
                            className="min-h-[80px]"
                            placeholder="Mô tả trách nhiệm, thành tích..."
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {workHistory.length === 0 && (
                    <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-slate-400 text-sm">
                      Chưa có kinh nghiệm làm việc
                    </div>
                  )}
                </div>
              </section>

              {/* SECTION: EDUCATION & CERTS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Education */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold mr-2">
                        4
                      </span>
                      Học Vấn
                    </h3>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addEducation}
                      className="h-10 px-3 gap-2 border-dashed hover:border-blue-500 hover:text-blue-600"
                    >
                      <Plus className="h-4 w-4" /> Thêm trường
                    </Button>
                  </div>
                  <div className="space-y-4">
                    {education.map((edu, idx) => (
                      <Card
                        key={idx}
                        className="relative group overflow-hidden border-slate-200 hover:border-blue-300 transition-colors shadow-sm"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-blue-500"></div>
                        <CardContent className="p-4 grid gap-4">
                          <div className="flex justify-between items-start gap-4">
                            <div className="grid gap-1.5 flex-1">
                              <Label className="text-xs font-bold text-slate-500 uppercase">
                                Trường đại học / Tổ chức
                              </Label>
                              <Input
                                value={edu.university}
                                onChange={(e) =>
                                  updateEducation(
                                    idx,
                                    "university",
                                    e.target.value,
                                  )
                                }
                                className="h-10 font-medium text-base"
                                placeholder="Tên trường..."
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50"
                              onClick={() => removeEducation(idx)}
                            >
                              <X className="h-5 w-5" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-1.5">
                              <Label className="text-xs font-bold text-slate-500 uppercase">
                                Bằng cấp / Trình độ
                              </Label>
                              <Input
                                value={edu.degree}
                                onChange={(e) =>
                                  updateEducation(idx, "degree", e.target.value)
                                }
                                className="h-10"
                              />
                            </div>
                            <div className="grid gap-1.5">
                              <Label className="text-xs font-bold text-slate-500 uppercase">
                                Năm tốt nghiệp
                              </Label>
                              <Input
                                value={edu.completion_date}
                                onChange={(e) =>
                                  updateEducation(
                                    idx,
                                    "completion_date",
                                    e.target.value,
                                  )
                                }
                                className="h-10"
                                placeholder="YYYY"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {education.length === 0 && (
                      <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-slate-400 text-sm">
                        Chưa có thông tin học vấn
                      </div>
                    )}
                  </div>
                </section>

                {/* Certs */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold mr-2">
                        5
                      </span>
                      Chứng Chỉ
                    </h3>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addCertificate}
                      className="h-10 px-3 gap-2 border-dashed hover:border-orange-500 hover:text-orange-600"
                    >
                      <Plus className="h-4 w-4" /> Thêm chứng chỉ
                    </Button>
                  </div>
                  <div className="space-y-4">
                    {certificates.map((cert, idx) => (
                      <Card
                        key={idx}
                        className="relative group overflow-hidden border-slate-200 hover:border-orange-300 transition-colors shadow-sm"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-orange-500"></div>
                        <CardContent className="p-4 grid gap-4">
                          <div className="flex justify-between items-start gap-4">
                            <div className="grid gap-1.5 flex-1">
                              <Label className="text-xs font-bold text-slate-500 uppercase">
                                Tên chứng chỉ
                              </Label>
                              <Input
                                value={cert.name}
                                onChange={(e) =>
                                  updateCertificate(idx, "name", e.target.value)
                                }
                                className="h-10 font-medium text-base"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50"
                              onClick={() => removeCertificate(idx)}
                            >
                              <X className="h-5 w-5" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-1.5">
                              <Label className="text-xs font-bold text-slate-500 uppercase">
                                Nơi cấp
                              </Label>
                              <Input
                                value={cert.issuer}
                                onChange={(e) =>
                                  updateCertificate(
                                    idx,
                                    "issuer",
                                    e.target.value,
                                  )
                                }
                                className="h-10"
                              />
                            </div>
                            <div className="grid gap-1.5">
                              <Label className="text-xs font-bold text-slate-500 uppercase">
                                Ngày cấp
                              </Label>
                              <Input
                                value={cert.date}
                                onChange={(e) =>
                                  updateCertificate(idx, "date", e.target.value)
                                }
                                className="h-10"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {certificates.length === 0 && (
                      <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-slate-400 text-sm">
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
                  <div className="flex flex-wrap gap-3 mb-6">
                    {Object.entries(languageSkills).map(([lang, lvl]) => (
                      <Badge
                        key={lang}
                        variant="secondary"
                        className="px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center gap-2 text-sm"
                      >
                        <span className="font-bold">{lang}</span>{" "}
                        <span className="text-sm text-indigo-500">| {lvl}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...languageSkills };
                            delete next[lang];
                            setLanguageSkills(next);
                          }}
                          className="hover:text-red-500 hover:bg-red-50 rounded-full p-0.5"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </Badge>
                    ))}
                    {Object.keys(languageSkills).length === 0 && (
                      <span className="text-slate-400 text-sm italic">
                        Chưa có kỹ năng
                      </span>
                    )}
                  </div>
                  <div className="flex items-end gap-4 p-5 bg-slate-50 rounded-lg border border-dashed border-slate-300">
                    <div className="grid gap-1.5 flex-1">
                      <Label className="text-xs font-bold text-slate-500 uppercase">
                        Ngôn ngữ
                      </Label>
                      <Input
                        value={newLanguage.language}
                        onChange={(e) =>
                          setNewLanguage({
                            ...newLanguage,
                            language: e.target.value,
                          })
                        }
                        placeholder="VD: Tiếng Anh"
                        className="h-10 bg-white shadow-sm"
                      />
                    </div>
                    <div className="grid gap-1.5 w-56">
                      <Label className="text-xs font-bold text-slate-500 uppercase">
                        Trình độ
                      </Label>
                      <Select
                        value={newLanguage.level}
                        onValueChange={(v) =>
                          setNewLanguage({ ...newLanguage, level: v })
                        }
                      >
                        <SelectTrigger className="h-10 bg-white shadow-sm">
                          <SelectValue placeholder="Chọn trình độ" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Basic" className="h-10">
                            Cơ bản
                          </SelectItem>
                          <SelectItem value="Intermediate" className="h-10">
                            Trung cấp
                          </SelectItem>
                          <SelectItem value="Advanced" className="h-10">
                            Nâng cao
                          </SelectItem>
                          <SelectItem value="Native" className="h-10">
                            Bản ngữ
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      type="button"
                      onClick={addLanguageSkill}
                      disabled={!newLanguage.language}
                      className="h-10 px-6 font-semibold shadow-sm"
                    >
                      Thêm
                    </Button>
                  </div>
                </div>
              </section>
            </div>
          </ScrollArea>

          <DialogFooter className="p-5 border-t bg-white shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10 flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-10 px-6"
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="h-10 px-6 bg-blue-600 hover:bg-blue-700"
            >
              {isLoading ? (
                <Loader2 className="animate-spin mr-2 h-4 w-4" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}{" "}
              Lưu Hồ Sơ
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
