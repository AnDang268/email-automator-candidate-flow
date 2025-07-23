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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CandidateFormData } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { supabase } from "@/integrations/supabase/client";

const candidateSchema = z.object({
  full_name: z.string().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  phone: z.string().optional(),
  linkedin_url: z.string().url("URL LinkedIn không hợp lệ").optional().or(z.literal("")),
  cv_url: z.string().url("URL CV không hợp lệ").optional().or(z.literal("")),
  source: z.string().optional(),
  gender: z.string().optional(),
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
  const [genderOptions, setGenderOptions] = useState<{code: string, label: string}[]>([]);
  const [sourceOptions, setSourceOptions] = useState<{code: string, label: string}[]>([]);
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
      source: "website",
    },
  });

  const watchedGender = watch("gender");
  const watchedSource = watch("source");

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [genderResult, sourceResult] = await Promise.all([
          supabase
            .from('gender_options')
            .select('code, label')
            .eq('is_active', true)
            .order('id'),
          supabase
            .from('candidate_sources')
            .select('code, label')
            .eq('is_active', true)
            .order('sort_order')
        ]);
        
        if (genderResult.error) throw genderResult.error;
        if (sourceResult.error) throw sourceResult.error;
        
        setGenderOptions(genderResult.data || []);
        setSourceOptions(sourceResult.data || []);
      } catch (error) {
        console.error('Error fetching options:', error);
      }
    };

    if (open) {
      fetchOptions();
      reset({
        full_name: "",
        email: "",
        phone: "",
        linkedin_url: "",
        cv_url: "",
        source: "WEBSITE",
        gender: "",
      });
    }
  }, [open, reset]);

  const onSubmit = async (data: CandidateFormData) => {
    setIsLoading(true);
    try {
      // Clean up empty string values
      const cleanData = {
        ...data,
        linkedin_url: data.linkedin_url || null,
        cv_url: data.cv_url || null,
        phone: data.phone || null,
        gender: data.gender || null,
      };

      await CandidateService.createCandidate(cleanData);

      toast({
        title: "Tạo ứng viên thành công",
        description: `Ứng viên ${data.full_name} đã được thêm vào hệ thống.`,
      });

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error("Error creating candidate:", error);
      toast({
        title: "Lỗi tạo ứng viên",
        description: "Không thể tạo ứng viên mới. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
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
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="full_name">Họ và tên *</Label>
              <Input
                id="full_name"
                {...register("full_name")}
                placeholder="Nguyễn Văn A"
              />
              {errors.full_name && (
                <p className="text-sm text-destructive">{errors.full_name.message}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                {...register("email")}
                placeholder="nguyen.van.a@email.com"
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="phone">Số điện thoại</Label>
              <Input
                id="phone"
                {...register("phone")}
                placeholder="0901234567"
              />
              {errors.phone && (
                <p className="text-sm text-destructive">{errors.phone.message}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="linkedin_url">LinkedIn URL</Label>
              <Input
                id="linkedin_url"
                {...register("linkedin_url")}
                placeholder="https://linkedin.com/in/nguyen-van-a"
              />
              {errors.linkedin_url && (
                <p className="text-sm text-destructive">{errors.linkedin_url.message}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="cv_url">CV URL</Label>
              <Input
                id="cv_url"
                {...register("cv_url")}
                placeholder="https://drive.google.com/file/d/..."
              />
              {errors.cv_url && (
                <p className="text-sm text-destructive">{errors.cv_url.message}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="source">Nguồn ứng tuyển</Label>
              <Select 
                value={watchedSource || ""} 
                onValueChange={(value) => setValue("source", value)}
              >
                <SelectTrigger>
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
                <SelectTrigger>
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
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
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