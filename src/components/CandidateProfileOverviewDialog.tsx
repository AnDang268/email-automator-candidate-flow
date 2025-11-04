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
  Printer,
  Download,
  Edit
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
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!candidateId || !open) return;

      setIsLoading(true);
      try {
        const { data: candidateData, error: candidateError } = await supabase
          .from('candidates')
          .select('*')
          .eq('id', candidateId)
          .single();

        if (candidateError) throw candidateError;
        if (!candidateData) throw new Error('Không tìm thấy ứng viên');

        const profile = await CandidateProfileService.getCandidateProfile(candidateId);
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

  const handlePrint = () => {
    window.print();
  };

  const handleSavePDF = () => {
    toast.info("Đang xuất PDF...", {
      description: "Vui lòng chọn 'Save as PDF' trong dialog in"
    });
    setTimeout(() => window.print(), 100);
  };

  if (isLoading) {
    return createPortal(
      <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center">
        <div className="bg-white rounded-lg p-12 shadow-2xl">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-sm text-muted-foreground">Đang tải hồ sơ...</p>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  if (!data) {
    return createPortal(
      <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center" onClick={() => onOpenChange(false)}>
        <div className="bg-white rounded-lg p-12 shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="text-center">
            <p className="text-muted-foreground">Không tìm thấy thông tin hồ sơ</p>
            <Button onClick={() => onOpenChange(false)} className="mt-4">Đóng</Button>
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
  const languageSkills = typeof languageData === 'object' && !Array.isArray(languageData) ? languageData : {};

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

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
        {/* Printable Content */}
        <div ref={printRef} className="space-y-6 p-6 print:p-8">
          {/* Header Section - Professional CV Style */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-8 rounded-lg print:rounded-none">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold">{candidate.full_name}</h1>
                {profile?.current_position && (
                  <p className="text-xl opacity-90">{(profile as any).current_position}</p>
                )}
                {profile?.current_company && (
                  <p className="text-sm opacity-80">{(profile as any).current_company}</p>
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
              {candidate.date_of_birth && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date(candidate.date_of_birth).toLocaleDateString('vi-VN')}</span>
                </div>
              )}
              {candidate.gender && (
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <span>{candidate.gender === 'male' ? 'Nam' : candidate.gender === 'female' ? 'Nữ' : candidate.gender}</span>
                </div>
              )}
              {profile?.years_of_experience && (
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  <span>{profile.years_of_experience} năm kinh nghiệm</span>
                </div>
              )}
            </div>
          </div>

          {/* Mục tiêu nghề nghiệp */}
          {profile?.career_objective && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Mục tiêu nghề nghiệp
              </h2>
              <Separator />
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {profile.career_objective}
              </p>
            </section>
          )}

          {/* Kinh nghiệm làm việc */}
          {profile?.work_experience && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-blue-600" />
                Kinh nghiệm làm việc
              </h2>
              <Separator />
              <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {(profile as any).work_experience}
              </div>
            </section>
          )}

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

          {/* Kỹ năng chuyên môn */}
          {(profile?.technical_skills || profile?.skills) && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Award className="h-5 w-5 text-blue-600" />
                Kỹ năng chuyên môn
              </h2>
              <Separator />
              <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {(profile as any).technical_skills || (profile as any).skills}
              </div>
            </section>
          )}

          {/* Kỹ năng mềm */}
          {profile?.soft_skills && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <User className="h-5 w-5 text-blue-600" />
                Kỹ năng mềm
              </h2>
              <Separator />
              <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {(profile as any).soft_skills}
              </div>
            </section>
          )}

          {/* Chứng chỉ */}
          {certsList.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Award className="h-5 w-5 text-blue-600" />
                Chứng chỉ
              </h2>
              <Separator />
              <div className="grid grid-cols-2 gap-3">
                {certsList.map((cert: string, index: number) => (
                  <div key={index} className="flex items-start gap-2">
                    <div className="h-2 w-2 rounded-full bg-blue-600 mt-2"></div>
                    <span className="text-gray-700">{cert}</span>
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
              {candidate.nationality && (
                <div>
                  <span className="font-medium text-gray-600">Quốc tịch:</span>
                  <span className="ml-2 text-gray-900">{candidate.nationality}</span>
                </div>
              )}
              {profile?.expected_salary && (
                <div>
                  <span className="font-medium text-gray-600">Mức lương mong muốn:</span>
                  <span className="ml-2 text-gray-900">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(profile.expected_salary)}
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

        {/* Print Styles */}
        <style>{`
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
        `}</style>
        </div>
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
