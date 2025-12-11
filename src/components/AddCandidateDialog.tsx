import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import CandidateSourceService, { CandidateSource } from "@/services/candidateSourceService";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Plus, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CandidateFormData } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { supabase } from "@/integrations/supabase/client";

const candidateSchema = z.object({
  full_name: z.string().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  phone: z.string().optional(),
  address: z.string().optional(),
  linkedin_url: z
    .string()
    .url("URL LinkedIn không hợp lệ")
    .optional()
    .or(z.literal("")),
  cv_url: z.string().url("URL CV không hợp lệ").optional().or(z.literal("")),
  source: z.string().optional(),
  gender: z.string().optional(),
  position: z.string().optional(),
});

interface AddCandidateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AddCandidateDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddCandidateDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [genderOptions, setGenderOptions] = useState<
    { code: string; label: string }[]
  >([]);
  const [sourceOptions, setSourceOptions] = useState<CandidateSource[]>([]);
  const [positionOptions, setPositionOptions] = useState<
    { position_code: string; position_name: string }[]
  >([]);
  const [emailWarning, setEmailWarning] = useState<string>("");
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CandidateFormData>({
    resolver: zodResolver(candidateSchema),
    defaultValues: {
      source: "", // Will be set dynamically when sources load
    },
  });

  const watchedGender = watch("gender");
  const watchedSource = watch("source");
  const watchedEmail = watch("email");
  const watchedPosition = watch("position");

  // Check for duplicate emails when email changes
  useEffect(() => {
    const checkEmailDuplicate = async () => {
      if (!watchedEmail || !watchedEmail.includes("@")) {
        setEmailWarning("");
        return;
      }

      try {
        // Check if email exists in profiles (users)
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("email, full_name, role")
          .eq("email", watchedEmail)
          .maybeSingle();

        // Check if email exists in candidates
        const { data: existingCandidate } = await supabase
          .from("candidates")
          .select("email, full_name")
          .eq("email", watchedEmail)
          .maybeSingle();

        if (existingProfile) {
          setEmailWarning(
            `⚠️ Email này đã được đăng ký bởi ${existingProfile.full_name || "một người dùng"} (${existingProfile.role === "admin" ? "Admin" : "User"})`,
          );
        } else if (existingCandidate) {
          setEmailWarning(
            `⚠️ Email này đã tồn tại cho ứng viên: ${existingCandidate.full_name}. Hệ thống sẽ cập nhật thông tin hiện có.`,
          );
        } else {
          setEmailWarning("");
        }
      } catch (error) {
        console.error("Error checking email:", error);
      }
    };

    const debounceTimer = setTimeout(checkEmailDuplicate, 500);
    return () => clearTimeout(debounceTimer);
  }, [watchedEmail]);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [genderResult, sources, positionsResult] = await Promise.all([
          supabase
            .from("gender_options")
            .select("code, label")
            .eq("is_active", true)
            .order("id"),
          CandidateSourceService.getActiveSources(),
          supabase
            .from("positions")
            .select("position_code, position_name")
            .eq("status", "active")
            .order("position_name"),
        ]);

        if (genderResult.error) throw genderResult.error;
        if (positionsResult.error) throw positionsResult.error;

        setGenderOptions(genderResult.data || []);
        setSourceOptions(sources);
        setPositionOptions(positionsResult.data || []);

        // Set default source to WEBSITE or first available source
        const defaultSource = sources.find(s => s.code === "WEBSITE") || sources[0];
        if (defaultSource && !watchedSource) {
          setValue("source", defaultSource.code);
        }
      } catch (error) {
        console.error("Error fetching options:", error);
      }
    };

    if (open) {
      fetchOptions();
      reset({
        full_name: "",
        email: "",
        phone: "",
        address: "",
        linkedin_url: "",
        cv_url: "",
        source: "WEBSITE",
        gender: "",
        position: "",
      });
    }
  }, [open, reset, setValue, watchedSource]);

  const onSubmit = async (data: CandidateFormData) => {
    setIsLoading(true);
    try {
      // Check for existing candidate with same email
      const { data: existingCandidate } = await supabase
        .from("candidates")
        .select("id, email, full_name")
        .eq("email", data.email)
        .maybeSingle();

      if (existingCandidate) {
        // Update existing candidate
        const cleanData = {
          full_name: data.full_name,
          phone: data.phone || undefined,
          address: data.address || undefined,
          linkedin_url: data.linkedin_url || undefined,
          cv_url: data.cv_url || undefined,
          source: data.source || undefined,
          gender: data.gender || undefined,
          position: data.position || undefined,
        };

        await CandidateService.updateCandidate(existingCandidate.id, cleanData);

        toast({
          title: "Cập nhật ứng viên thành công",
          description: `Thông tin ứng viên ${data.full_name} đã được cập nhật.`,
        });
      } else {
        // Create new candidate
        const cleanData = {
          ...data,
          linkedin_url: data.linkedin_url || undefined,
          cv_url: data.cv_url || undefined,
          phone: data.phone || undefined,
          address: data.address || undefined,
          gender: data.gender || undefined,
          position: data.position || undefined,
        };

        await CandidateService.createCandidate(cleanData);

        toast({
          title: "Tạo ứng viên thành công",
          description: `Ứng viên ${data.full_name} đã được thêm vào hệ thống.`,
        });
      }

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error("Error creating/updating candidate:", error);
      toast({
        title: "Lỗi xử lý ứng viên",
        description: "Không thể xử lý thông tin ứng viên. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <User className="h-5 w-5" />
            <span>Thêm ứng viên mới</span>
          </DialogTitle>
          <DialogDescription>
            Nhập thông tin cơ bản của ứng viên mới.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="full_name">Họ và tên *</Label>
              <Input
                id="full_name"
                {...register("full_name")}
                placeholder="Nguyễn Văn A"
                className="min-h-[44px] md:min-h-[40px]"
              />
              {errors.full_name && (
                <p className="text-sm text-destructive">
                  {errors.full_name.message}
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                {...register("email")}
                placeholder="nguyen.van.a@email.com"
                className="min-h-[44px] md:min-h-[40px]"
              />
              {errors.email && (
                <p className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
              {emailWarning && (
                <p className="text-sm text-amber-600 bg-amber-50 p-2 rounded border border-amber-200">
                  {emailWarning}
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="phone">Số điện thoại</Label>
              <Input
                id="phone"
                {...register("phone")}
                placeholder="0901234567"
                className="min-h-[44px] md:min-h-[40px]"
              />
              {errors.phone && (
                <p className="text-sm text-destructive">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="address">Địa chỉ</Label>
              <Input
                id="address"
                {...register("address")}
                placeholder="123 Đường ABC, Quận XYZ, TP.HCM"
                className="min-h-[44px] md:min-h-[40px]"
              />
              {errors.address && (
                <p className="text-sm text-destructive">
                  {errors.address.message}
                </p>
              )}
            </div>

            <div className="md:col-span-2 grid gap-2">
              <Label htmlFor="linkedin_url">LinkedIn URL</Label>
              <Input
                id="linkedin_url"
                {...register("linkedin_url")}
                placeholder="https://linkedin.com/in/nguyen-van-a"
                className="min-h-[44px] md:min-h-[40px]"
              />
              {errors.linkedin_url && (
                <p className="text-sm text-destructive">
                  {errors.linkedin_url.message}
                </p>
              )}
            </div>

            <div className="md:col-span-2 grid gap-2">
              <Label htmlFor="cv_url">CV URL</Label>
              <Input
                id="cv_url"
                {...register("cv_url")}
                placeholder="https://drive.google.com/file/d/..."
                className="min-h-[44px] md:min-h-[40px]"
              />
              {errors.cv_url && (
                <p className="text-sm text-destructive">
                  {errors.cv_url.message}
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="source">Nguồn ứng tuyển</Label>
              <Select
                value={watchedSource || ""}
                onValueChange={(value) => setValue("source", value)}
              >
                <SelectTrigger id="source">
                  <SelectValue placeholder="Chọn nguồn ứng tuyển" />
                </SelectTrigger>
                <SelectContent>
                  {sourceOptions.map((option) => (
                    <SelectItem key={option.code} value={option.code}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="gender">Giới tính</Label>
              <Select
                value={watchedGender || ""}
                onValueChange={(value) => setValue("gender", value)}
              >
                <SelectTrigger id="gender">
                  <SelectValue placeholder="Chọn giới tính" />
                </SelectTrigger>
                <SelectContent>
                  {genderOptions.map((option) => (
                    <SelectItem key={option.code} value={option.code}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="position">Vị trí ứng tuyển</Label>
              <Select
                value={watchedPosition || ""}
                onValueChange={(value) => setValue("position", value)}
              >
                <SelectTrigger id="position">
                  <SelectValue placeholder="Chọn vị trí ứng tuyển" />
                </SelectTrigger>
                <SelectContent>
                  {positionOptions.map((option) => (
                    <SelectItem key={option.position_code} value={option.position_name}>
                      {option.position_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button
              type="button"
              variant="ghost"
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
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang tạo...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Tạo ứng viên
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
