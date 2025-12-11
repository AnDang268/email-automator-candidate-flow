import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import { Plus, X } from "lucide-react";
import { CandidateProfileService } from "@/services/candidateProfileService";
import { toast } from "sonner";

const profileSchema = z.object({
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

interface EditCandidateProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateId: string;
  candidateName: string;
  onUpdate?: () => void;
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

export function EditCandidateProfileDialog({
  open,
  onOpenChange,
  candidateId,
  candidateName,
  onUpdate,
}: EditCandidateProfileDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [education, setEducation] = useState<Education[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [languageSkills, setLanguageSkills] = useState<Record<string, string>>(
    {},
  );
  const [newLanguage, setNewLanguage] = useState({ language: "", level: "" });

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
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

  useEffect(() => {
    const fetchProfile = async () => {
      if (!candidateId || !open) return;

      try {
        const profile =
          await CandidateProfileService.getCandidateProfile(candidateId);
        if (profile) {
          form.reset({
            birthday: profile.birthday || "",
            nationality: profile.nationality || "",
            marital_status: profile.marital_status || "",
            experience_years: profile.experience_years || 0,
            career_level: profile.career_level || "",
            job_type: profile.job_type || "",
            preferred_location: profile.preferred_location || "",
            preferred_industries: profile.preferred_industries || "",
            career_objectives: profile.career_objectives || "",
            salary_expectation_low: profile.salary_expectation_low || 0,
            salary_expectation_high: profile.salary_expectation_high || 0,
          });

          // Parse education data - handle both array and string formats
          let educationData: Education[] = [];
          if (profile.education) {
            if (Array.isArray(profile.education)) {
              educationData = profile.education as unknown as Education[];
            } else if (typeof profile.education === "string") {
              try {
                const trimmed = (profile.education as string).trim();
                // Only parse if it looks like JSON
                if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
                  const parsed = JSON.parse(profile.education as string);
                  educationData = Array.isArray(parsed) ? parsed : [];
                } else {
                  // Plain text like "Đại học"
                  console.log("Education is plain text (not JSON), creating default entry:", profile.education);
                  educationData = [{
                    university: "Chưa cập nhật",
                    degree: profile.education,
                    major: "",
                    completion_date: ""
                  }];
                }
              } catch (e) {
                // ⭐ FIX: If parse fails, treat as plain education level text (e.g., "Đại học")
                // Create a single education entry with the text as degree
                console.log("Education is plain text (not JSON), creating default entry:", profile.education);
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

          // Parse certificates data - handle both array and string formats
          let certsData: string[] = [];
          if (profile.certs) {
            if (Array.isArray(profile.certs)) {
              certsData = profile.certs as string[];
            } else if (typeof profile.certs === "string") {
              try {
                const trimmed = (profile.certs as string).trim();
                // Only parse if it looks like JSON
                if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
                  const parsed = JSON.parse(profile.certs as string);
                  certsData = Array.isArray(parsed) ? parsed : [];
                } else {
                  console.log("Certs is plain text, skipping parse");
                }
              } catch (e) {
                console.log("Could not parse certs string");
              }
            }
          }
          // Convert string array to Certificate objects for editing
          const certificateObjects = certsData.map((cert) => {
            if (typeof cert === "string") {
              return { name: cert, issuer: "", date: "" };
            }
            return cert;
          });
          setCertificates(certificateObjects);

          // Parse language skills - handle both object and string formats
          let languageData: Record<string, string> = {};
          if (profile.language_skills) {
            if (
              typeof profile.language_skills === "object" &&
              !Array.isArray(profile.language_skills)
            ) {
              languageData = profile.language_skills as Record<string, string>;
            } else if (typeof profile.language_skills === "string") {
              try {
                const trimmed = (profile.language_skills as string).trim();
                // Only parse if it looks like JSON
                if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
                  const parsed = JSON.parse(profile.language_skills as string);
                  if (typeof parsed === "object" && !Array.isArray(parsed)) {
                    languageData = parsed;
                  }
                } else {
                  console.log("Language skills is plain text, skipping parse");
                }
              } catch (e) {
                console.log("Could not parse language_skills string");
              }
            }
          }
          setLanguageSkills(languageData);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        toast.error("Không thể tải thông tin hồ sơ");
      }
    };

    fetchProfile();
  }, [candidateId, open, form]);

  const onSubmit = async (values: z.infer<typeof profileSchema>) => {
    setIsLoading(true);
    try {
      const profileData = {
        candidate_id: candidateId,
        ...values,
        education: education.length > 0 ? education as unknown as Record<string, unknown> : undefined,
        certs: certificates.length > 0 ? certificates as unknown as Record<string, unknown> : undefined,
        language_skills:
          Object.keys(languageSkills).length > 0
            ? languageSkills as Record<string, unknown>
            : undefined,
      };

      await CandidateProfileService.upsertCandidateProfile(profileData);
      toast.success("Cập nhật hồ sơ thành công!");
      onUpdate?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Có lỗi xảy ra khi cập nhật hồ sơ");
    } finally {
      setIsLoading(false);
    }
  };

  const addEducation = () => {
    setEducation([
      ...education,
      { degree: "", major: "", university: "", completion_date: "" },
    ]);
  };

  const removeEducation = (index: number) => {
    setEducation(education.filter((_, i) => i !== index));
  };

  const updateEducation = (
    index: number,
    field: keyof Education,
    value: string,
  ) => {
    const updated = [...education];
    updated[index] = { ...updated[index], [field]: value };
    setEducation(updated);
  };

  const addCertificate = () => {
    setCertificates([...certificates, { name: "", issuer: "", date: "" }]);
  };

  const removeCertificate = (index: number) => {
    setCertificates(certificates.filter((_, i) => i !== index));
  };

  const updateCertificate = (
    index: number,
    field: keyof Certificate,
    value: string,
  ) => {
    const updated = [...certificates];
    updated[index] = { ...updated[index], [field]: value };
    setCertificates(updated);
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

  const removeLanguageSkill = (language: string) => {
    const updated = { ...languageSkills };
    delete updated[language];
    setLanguageSkills(updated);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa hồ sơ ứng viên</DialogTitle>
          <DialogDescription>
            Cập nhật thông tin chi tiết cho {candidateName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs defaultValue="personal" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="personal">Cá nhân</TabsTrigger>
              <TabsTrigger value="career">Nghề nghiệp</TabsTrigger>
              <TabsTrigger value="education">Học vấn</TabsTrigger>
              <TabsTrigger value="skills">Kỹ năng</TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin cá nhân</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="birthday">Ngày sinh</Label>
                      <Input
                        id="birthday"
                        type="date"
                        {...form.register("birthday")}
                      />
                    </div>

                    <div>
                      <Label htmlFor="nationality">Quốc tịch</Label>
                      <Input
                        id="nationality"
                        placeholder="Vietnamese"
                        {...form.register("nationality")}
                      />
                    </div>

                    <div>
                      <Label htmlFor="marital_status">
                        Tình trạng hôn nhân
                      </Label>
                      <Select
                        value={form.watch("marital_status") || ""}
                        onValueChange={(value) =>
                          form.setValue("marital_status", value)
                        }
                      >
                        <SelectTrigger id="birthday">
                          <SelectValue placeholder="Chọn tình trạng" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Single">Độc thân</SelectItem>
                          <SelectItem value="Married">Đã kết hôn</SelectItem>
                          <SelectItem value="Divorced">Đã ly hôn</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="experience_years">
                        Số năm kinh nghiệm
                      </Label>
                      <Input
                        id="experience_years"
                        type="number"
                        min="0"
                        max="50"
                        {...form.register("experience_years", {
                          valueAsNumber: true,
                        })}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="career_objectives">
                      Mục tiêu nghề nghiệp
                    </Label>
                    <Textarea
                      id="career_objectives"
                      placeholder="Mô tả mục tiêu nghề nghiệp của bạn..."
                      {...form.register("career_objectives")}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="career" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin nghề nghiệp</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="career_level">Cấp độ</Label>
                      <Select
                        value={form.watch("career_level") || ""}
                        onValueChange={(value) =>
                          form.setValue("career_level", value)
                        }
                      >
                        <SelectTrigger id="experience_years">
                          <SelectValue placeholder="Chọn cấp độ" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="intern">Thực tập sinh</SelectItem>
                          <SelectItem value="junior">Nhân viên</SelectItem>
                          <SelectItem value="senior">
                            Nhân viên cao cấp
                          </SelectItem>
                          <SelectItem value="lead">Trưởng nhóm</SelectItem>
                          <SelectItem value="manager">Quản lý</SelectItem>
                          <SelectItem value="director">Giám đốc</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="job_type">Loại công việc</Label>
                      <Select
                        value={form.watch("job_type") || ""}
                        onValueChange={(value) =>
                          form.setValue("job_type", value)
                        }
                      >
                        <SelectTrigger id="job_type">
                          <SelectValue placeholder="Chọn loại công việc" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="full_time">
                            Toàn thời gian
                          </SelectItem>
                          <SelectItem value="part_time">
                            Bán thời gian
                          </SelectItem>
                          <SelectItem value="contract">Hợp đồng</SelectItem>
                          <SelectItem value="freelance">Tự do</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="preferred_location">
                        Địa điểm ưa thích
                      </Label>
                      <Input
                        id="preferred_location"
                        placeholder="Hồ Chí Minh, Hà Nội..."
                        {...form.register("preferred_location")}
                      />
                    </div>

                    <div>
                      <Label htmlFor="preferred_industries">
                        Ngành ưa thích
                      </Label>
                      <Input
                        id="preferred_industries"
                        placeholder="IT, Tài chính, Marketing..."
                        {...form.register("preferred_industries")}
                      />
                    </div>

                    <div>
                      <Label htmlFor="salary_expectation_low">
                        Mức lương tối thiểu (triệu VND)
                      </Label>
                      <Input
                        id="salary_expectation_low"
                        type="number"
                        min="0"
                        {...form.register("salary_expectation_low", {
                          valueAsNumber: true,
                        })}
                      />
                    </div>

                    <div>
                      <Label htmlFor="salary_expectation_high">
                        Mức lương tối đa (triệu VND)
                      </Label>
                      <Input
                        id="salary_expectation_high"
                        type="number"
                        min="0"
                        {...form.register("salary_expectation_high", {
                          valueAsNumber: true,
                        })}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="education" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Học vấn
                    <Button type="button" onClick={addEducation} size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Thêm
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {education.map((edu, index) => (
                    <div key={index} className="p-4 border rounded-lg relative">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => removeEducation(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Bằng cấp</Label>
                          <Select
                            value={
                              ["Thạc sĩ", "Đại Học", "Cao Đẳng", "TCCN", "12/12"].includes(edu.degree)
                                ? edu.degree
                                : "Khác"
                            }
                            onValueChange={(value) => {
                              if (value === "Khác") {
                                updateEducation(index, "degree", "");
                              } else {
                                updateEducation(index, "degree", value);
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Chọn bằng cấp" />
                            </SelectTrigger>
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
                            <Input
                              value={edu.degree}
                              onChange={(e) =>
                                updateEducation(index, "degree", e.target.value)
                              }
                              placeholder="Nhập bằng cấp khác..."
                              className="mt-2"
                            />
                          )}
                        </div>
                        <div>
                          <Label>Chuyên ngành</Label>
                          <Input
                            value={edu.major}
                            onChange={(e) =>
                              updateEducation(index, "major", e.target.value)
                            }
                            placeholder="Công nghệ thông tin..."
                          />
                        </div>
                        <div>
                          <Label>Trường</Label>
                          <Input
                            value={edu.university}
                            onChange={(e) =>
                              updateEducation(
                                index,
                                "university",
                                e.target.value,
                              )
                            }
                            placeholder="Đại học..."
                          />
                        </div>
                        <div>
                          <Label>Năm tốt nghiệp</Label>
                          <Input
                            value={edu.completion_date}
                            onChange={(e) =>
                              updateEducation(
                                index,
                                "completion_date",
                                e.target.value,
                              )
                            }
                            placeholder="2020"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  {education.length === 0 && (
                    <p className="text-center text-muted-foreground py-4">
                      Chưa có thông tin học vấn
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Chứng chỉ
                    <Button type="button" onClick={addCertificate} size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Thêm
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {certificates.map((cert, index) => (
                    <div key={index} className="p-4 border rounded-lg relative">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => removeCertificate(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label>Tên chứng chỉ</Label>
                          <Input
                            value={cert.name}
                            onChange={(e) =>
                              updateCertificate(index, "name", e.target.value)
                            }
                            placeholder="AWS, Google Cloud..."
                          />
                        </div>
                        <div>
                          <Label>Tổ chức cấp</Label>
                          <Input
                            value={cert.issuer}
                            onChange={(e) =>
                              updateCertificate(index, "issuer", e.target.value)
                            }
                            placeholder="Amazon, Google..."
                          />
                        </div>
                        <div>
                          <Label>Ngày cấp</Label>
                          <Input
                            value={cert.date}
                            onChange={(e) =>
                              updateCertificate(index, "date", e.target.value)
                            }
                            placeholder="01/2023"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  {certificates.length === 0 && (
                    <p className="text-center text-muted-foreground py-4">
                      Chưa có chứng chỉ
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="skills" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Kỹ năng ngôn ngữ</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(languageSkills).map(([language, level]) => (
                      <Badge
                        key={language}
                        variant="secondary"
                        className="text-sm"
                      >
                        {language}: {level}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="ml-2 h-4 w-4 p-0"
                          onClick={() => removeLanguageSkill(language)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="Ngôn ngữ (English, Korean...)"
                      value={newLanguage.language}
                      onChange={(e) =>
                        setNewLanguage({
                          ...newLanguage,
                          language: e.target.value,
                        })
                      }
                    />
                    <Select
                      value={newLanguage.level}
                      onValueChange={(value) =>
                        setNewLanguage({ ...newLanguage, level: value })
                      }
                    >
                      <SelectTrigger className="w-40" id="preferred_location">
                        <SelectValue placeholder="Trình độ" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Basic">Cơ bản</SelectItem>
                        <SelectItem value="Intermediate">Trung bình</SelectItem>
                        <SelectItem value="Advanced">Khá</SelectItem>
                        <SelectItem value="Fluent">Thành thạo</SelectItem>
                        <SelectItem value="Native">Bản ngữ</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="button" onClick={addLanguageSkill} size="sm">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
              className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
            >
              Hủy
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading}
              className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
            >
              {isLoading ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
