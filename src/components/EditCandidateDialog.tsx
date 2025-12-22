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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Save, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CandidateWithApplication, CandidateFormData } from "@/types/database";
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

interface EditCandidateDialogProps {
  candidate: CandidateWithApplication | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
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
  });

  const watchedGender = watch("gender");
  const watchedSource = watch("source");
  const watchedPosition = watch("position");

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [genderResult, sourceResult, positionsResult] = await Promise.all([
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
    }
  }, [open]);

  useEffect(() => {
    if (candidate && open) {
      console.log("Setting form data for candidate:", candidate);
      // Reset form with candidate data immediately
      const formData = {
        full_name: candidate.full_name || "",
        email: candidate.email || "",
        phone: candidate.phone || "",
        address: candidate.address || "",
        linkedin_url: candidate.linkedin_url || "",
        cv_url: candidate.cv_url || "",
        source: candidate.source || "",
        gender: candidate.gender || "",
        position: candidate.position || "",
      };

      console.log("Form data being set:", formData);
      reset(formData);

      // Also set select values explicitly
      setTimeout(() => {
        if (candidate.source) setValue("source", candidate.source);
        if (candidate.gender) setValue("gender", candidate.gender);
        if (candidate.position) setValue("position", candidate.position);
      }, 100);
    }
  }, [candidate, open, reset, setValue]);

  const onSubmit = async (data: CandidateFormData) => {
    if (!candidate) return;

    setIsLoading(true);
    try {
      // Clean up empty string values
      const cleanData = {
        ...data,
        linkedin_url: data.linkedin_url || undefined,
        cv_url: data.cv_url || undefined,
        phone: data.phone || undefined,
        address: data.address || undefined,
        gender: data.gender || undefined,
        position: data.position || undefined,
      };

      await CandidateService.updateCandidate(candidate.id, cleanData);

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

  if (!candidate) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[95vh] h-[650px] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <User className="h-5 w-5" />
            <span>Chỉnh sửa thông tin ứng viên</span>
          </DialogTitle>
          <DialogDescription>
            Cập nhật thông tin cơ bản của ứng viên.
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

            <div className="md:col-span-2 grid gap-2">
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
                <SelectTrigger id="full_name">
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

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2 mt-auto pt-4 border-t">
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
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Lưu thay đổi
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
