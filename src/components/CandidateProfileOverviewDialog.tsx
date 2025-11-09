/**
 * 🎯 Candidate Profile Overview - Fullscreen View
 * 
 * Professional CV-style view with all information on one page
 * Print-ready layout with export to PDF functionality
 * Uses portal to avoid nested dialog issues
 */

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Printer,
  Download,
  Edit,
  AlertTriangle,
  FileText,
  Star
} from "lucide-react";
// import { CandidateProfileService } from "@/services/candidateProfileService";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Candidate } from "@/types/database";
import type { CandidateProfile } from "@/types/database";
import { CandidateEvaluationHistory } from "./CandidateEvaluationHistory";
import { CandidateEvaluationDialog } from "./CandidateEvaluationDialog";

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
  const printRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<string>("profile");
  const [showEvaluationDialog, setShowEvaluationDialog] = useState(false);
  const [evaluationStage, setEvaluationStage] = useState<'screening' | 'interview_r1' | 'interview_r2' | 'final_decision'>('screening');

  // ⚠️ Emergency fallback: Auto-close if stuck loading for too long
  useEffect(() => {
    if (!open) return;
    
    const emergencyTimeout = setTimeout(() => {
      if (isLoading) {
        console.warn('🚨 Emergency timeout: Force closing stuck dialog');
        setIsLoading(false);
        onOpenChange(false);
      }
    }, 8000); // 8 second emergency timeout
    
    return () => clearTimeout(emergencyTimeout);
  }, [open, isLoading, onOpenChange]);

  useEffect(() => {
    const fetchData = async () => {
      if (!candidateId || !open) return;

      setIsLoading(true);
      console.log('🔍 Fetching profile for candidate:', candidateId);
      
      try {
        // Fetch candidate data
        const { data: candidateData, error: candidateError } = await supabase
          .from('candidates')
          .select('*')
          .eq('id', candidateId)
          .single();

        if (candidateError) {
          console.error('❌ Candidate fetch error:', candidateError);
          throw candidateError;
        }
        if (!candidateData) {
          console.error('❌ No candidate data found');
          throw new Error('Không tìm thấy ứng viên');
        }

        console.log('✅ Candidate data loaded:', candidateData.full_name);

        // Fetch profile data (may not exist) - Direct query for reliability
        console.log('🔍 Fetching candidate profile...');
        const { data: profileData, error: profileError } = await supabase
          .from("candidate_profiles")
          .select("*")
          .eq("candidate_id", candidateId)
          .maybeSingle();

        if (profileError) {
          console.warn('⚠️ Profile fetch error (not critical):', profileError);
        }
        
        console.log('✅ Profile result:', profileData ? 'Found' : 'Not found');
        const profileResult = profileData;
        
        setData({ candidate: candidateData, profile: profileResult });
      } catch (error) {
        console.error("❌ Error fetching profile data:", error);
        toast.error("Không thể tải thông tin hồ sơ", {
          description: error instanceof Error ? error.message : 'Lỗi không xác định'
        });
        // Still close dialog on error
        setTimeout(() => onOpenChange(false), 1500);
      } finally {
        console.log('🏁 [CandidateProfileOverviewDialog] Setting loading = false');
        setIsLoading(false);
      }
    };

    // ⭐ Execute with timeout protection
    const timeoutId = setTimeout(() => {
      console.warn('⚠️ [CandidateProfileOverviewDialog] Fetch timeout (5s), force closing loading');
      setIsLoading(false);
    }, 5000); // Reduced to 5 second timeout

    fetchData()
      .catch((error) => {
        console.error('❌ [CandidateProfileOverviewDialog] Fetch failed:', error);
        setIsLoading(false);
      })
      .finally(() => {
        clearTimeout(timeoutId);
        console.log('🏁 [CandidateProfileOverviewDialog] Fetch completed, cleared timeout');
      });
  }, [candidateId, open, onOpenChange]);

  const handlePrint = () => {
    window.print();
  };

  const handleSavePDF = () => {
    toast.info("Đang xuất PDF...", {
      description: "Vui lòng chọn 'Save as PDF' trong dialog in"
    });
    setTimeout(() => window.print(), 100);
  };

  const handleEvaluate = (stage: 'screening' | 'interview_r1' | 'interview_r2' | 'final_decision') => {
    setEvaluationStage(stage);
    setShowEvaluationDialog(true);
  };

  if (isLoading) {
    console.log('🔄 [CandidateProfileOverviewDialog] Rendering loading state');
    return createPortal(
      <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 shadow-2xl max-w-sm">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <div className="space-y-2">
              <p className="font-medium">Đang tải hồ sơ chi tiết</p>
              <p className="text-xs text-muted-foreground">Vui lòng đợi trong giây lát...</p>
            </div>
            <button
              onClick={() => {
                console.log('🚫 User cancelled loading');
                setIsLoading(false);
                onOpenChange(false);
              }}
              className="text-xs text-muted-foreground hover:text-foreground underline"
            >
              Hủy
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  if (!data) {
    return createPortal(
      <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center" onClick={() => onOpenChange(false)}>
        <div className="bg-white rounded-lg p-8 shadow-2xl max-w-md" onClick={(e) => e.stopPropagation()}>
          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold">Không tải được hồ sơ</h3>
              <p className="text-sm text-muted-foreground">
                Không thể tải thông tin chi tiết của ứng viên. Có thể do lỗi kết nối hoặc dữ liệu không tồn tại.
              </p>
            </div>
            <div className="flex gap-2 justify-center">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Đóng
              </Button>
              <Button onClick={() => window.location.reload()}>
                Tải lại trang
              </Button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  const { candidate, profile } = data;

  // Safe JSON parse helper
  const safeJsonParse = (value: any, fallback: any = null) => {
    if (!value) return fallback;
    if (typeof value !== 'string') return value;
    
    // Check if it's valid JSON (starts with [ or {)
    const trimmed = value.trim();
    if (!trimmed.startsWith('[') && !trimmed.startsWith('{')) {
      return fallback;
    }
    
    try {
      return JSON.parse(value);
    } catch (e) {
      console.warn('JSON parse failed:', e);
      return fallback;
    }
  };

  // Parse JSONB fields safely
  const educationData = safeJsonParse(profile?.education, null);
  const educationList = Array.isArray(educationData) ? educationData : [];

  const certsData = safeJsonParse(profile?.certs, null);
  const certsList = Array.isArray(certsData) ? certsData : [];

  const languageData = safeJsonParse(profile?.language_skills, {});
  // languageSkills variable removed - not used

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" onClick={() => onOpenChange(false)}>
      <div 
        className="bg-white rounded-lg w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col print:max-w-full print:max-h-full print:rounded-none" 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Actions - Hidden when printing */}
        <div className="flex items-center justify-between p-6 border-b print:hidden">
          <h2 className="text-2xl font-bold">Hồ sơ ứng viên</h2>
          <div className="flex gap-2">
            {onEdit && (
              <Button onClick={onEdit} variant="outline" size="sm">
                <Edit className="h-4 w-4 mr-2" />
                Chỉnh sửa
              </Button>
            )}
            <Button onClick={handleSavePDF} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Lưu PDF
            </Button>
            <Button onClick={handlePrint} variant="default" size="sm">
              <Printer className="h-4 w-4 mr-2" />
              In
            </Button>
            <Button onClick={() => onOpenChange(false)} variant="ghost" size="sm">
              ✕
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="mx-6 mt-4 print:hidden">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Hồ sơ
            </TabsTrigger>
            <TabsTrigger value="evaluation" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              Đánh giá
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="flex-1 overflow-y-auto mt-0">
            {/* Printable Content */}
            <div ref={printRef} className="space-y-6 p-6 print:p-8">
          {/* Header Section - Professional CV Style */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-8 rounded-lg print:rounded-none">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold">{candidate.full_name}</h1>
                {profile?.career_level && (
                  <p className="text-xl opacity-90">{profile.career_level}</p>
                )}
                {profile?.job_type && (
                  <p className="text-sm opacity-80">{profile.job_type}</p>
                )}
              </div>
              <div className="text-right space-y-1 text-sm">
                <div className="flex items-center justify-end gap-2">
                  <Mail className="h-4 w-4" />
                  <span>{candidate.email}</span>
                </div>
                {candidate.phone && (
                  <div className="flex items-center justify-end gap-2">
                    <Phone className="h-4 w-4" />
                    <span>{candidate.phone}</span>
                  </div>
                )}
                {candidate.address && (
                  <div className="flex items-center justify-end gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{candidate.address}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Info */}
            <div className="flex gap-6 mt-4 pt-4 border-t border-white/20 text-sm">
              {profile?.birthday && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date(profile.birthday).toLocaleDateString('vi-VN')}</span>
                </div>
              )}
              {candidate.gender && (
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <span>{candidate.gender === 'male' ? 'Nam' : candidate.gender === 'female' ? 'Nữ' : candidate.gender}</span>
                </div>
              )}
              {profile?.experience_years && (
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  <span>{profile.experience_years} năm kinh nghiệm</span>
                </div>
              )}
            </div>
          </div>

          {/* Mục tiêu nghề nghiệp */}
          {profile?.career_objectives && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Mục tiêu nghề nghiệp
              </h2>
              <Separator />
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {profile.career_objectives}
              </p>
            </section>
          )}

          {/* Kinh nghiệm làm việc - No field in current schema */}
          {/* Work experience is usually in JSONB, will show in Education/Certs sections */}

          {/* Học vấn */}
          {educationList.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-600" />
                Học vấn
              </h2>
              <Separator />
              <div className="space-y-4">
                {educationList.map((edu: any, index: number) => (
                  <div key={index} className="border-l-4 border-blue-600 pl-4 py-2">
                    <div className="font-semibold text-gray-900">
                      {edu.degree || edu.level || 'Không rõ'}
                      {edu.major && ` - ${edu.major}`}
                    </div>
                    {edu.university && (
                      <div className="text-gray-600">{edu.university}</div>
                    )}
                    {edu.completion_date && (
                      <div className="text-sm text-gray-500">
                        {new Date(edu.completion_date).toLocaleDateString('vi-VN')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Kỹ năng - Temporarily disabled (fields not in current schema) */}
          {/* TODO: Add technical_skills and soft_skills fields to CandidateProfile table */}

          {/* Chứng chỉ */}
          {certsList.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Award className="h-5 w-5 text-blue-600" />
                Chứng chỉ
              </h2>
              <Separator />
              <div className="grid grid-cols-2 gap-3">
                {certsList.map((cert: any, index: number) => (
                  <div key={index} className="flex items-start gap-2">
                    <div className="h-2 w-2 rounded-full bg-blue-600 mt-2"></div>
                    <div className="text-gray-700">
                      {typeof cert === 'object' && cert?.name ? (
                        <div>
                          <div className="font-medium">{cert.name}</div>
                          {cert.issued_by && <div className="text-sm text-gray-500">{cert.issued_by}</div>}
                          {cert.year && <div className="text-sm text-gray-500">{cert.year}</div>}
                        </div>
                      ) : (
                        <span>{String(cert)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Ngoại ngữ */}
          {Object.keys(languageData).length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Languages className="h-5 w-5 text-blue-600" />
                Ngoại ngữ
              </h2>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(languageData).map(([lang, level]) => (
                  <div key={lang} className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{lang}</span>
                    <Badge variant="secondary">{level as string}</Badge>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Thông tin thêm */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              Thông tin thêm
            </h2>
            <Separator />
            <div className="grid grid-cols-2 gap-4 text-sm">
              {profile?.nationality && (
                <div>
                  <span className="font-medium text-gray-600">Quốc tịch:</span>
                  <span className="ml-2 text-gray-900">{profile.nationality}</span>
                </div>
              )}
              {profile?.salary_expectation_low && profile?.salary_expectation_high && (
                <div>
                  <span className="font-medium text-gray-600">Mức lương mong muốn:</span>
                  <span className="ml-2 text-gray-900">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(profile.salary_expectation_low)}
                    {' - '}
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(profile.salary_expectation_high)}
                  </span>
                </div>
              )}
              {candidate.source && (
                <div>
                  <span className="font-medium text-gray-600">Nguồn:</span>
                  <span className="ml-2 text-gray-900">{candidate.source}</span>
                </div>
              )}
              {candidate.created_at && (
                <div>
                  <span className="font-medium text-gray-600">Ngày tạo:</span>
                  <span className="ml-2 text-gray-900">
                    {new Date(candidate.created_at).toLocaleDateString('vi-VN')}
                  </span>
                </div>
              )}
            </div>
          </section>
            </div>
          </TabsContent>

          {/* Evaluation Tab */}
          <TabsContent value="evaluation" className="flex-1 overflow-y-auto mt-0">
            <CandidateEvaluationHistory
              candidateId={candidateId}
              candidateName={candidate.full_name}
              onEvaluate={handleEvaluate}
            />
          </TabsContent>
        </Tabs>

        {/* Print Styles */}
        <style dangerouslySetInnerHTML={{
          __html: `
          @media print {
            @page {
              margin: 1cm;
              size: A4;
            }
            body {
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
            .print\\:hidden {
              display: none !important;
            }
            .print\\:p-8 {
              padding: 2rem;
            }
            .print\\:max-w-full {
              max-width: 100%;
            }
            .print\\:max-h-full {
              max-height: 100%;
            }
            .print\\:rounded-none {
              border-radius: 0;
            }
          }
          `
        }} />
        </div>

        {/* Evaluation Dialog */}
        {showEvaluationDialog && (
          <CandidateEvaluationDialog
            open={showEvaluationDialog}
            onOpenChange={setShowEvaluationDialog}
            candidateId={candidateId}
            candidateName={candidate.full_name}
            defaultStage={evaluationStage}
          />
        )}
      </div>
    </div>,
    document.body
  );
}

// Helper component for Target icon (missing from imports)
function Target({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}
