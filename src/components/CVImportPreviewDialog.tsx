/**
 * 🔍 CV Import Preview Dialog
 *
 * Provides manual correction capabilities after CV extraction
 * Allows field-by-field editing and validation before final import
 */

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  AlertTriangle,
  Edit,
  Save,
  X,
  FileText,
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  GraduationCap,
  Star,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { VietnameseCVData } from "@/services/vietnameseCVExtractor";

export interface CVImportPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (correctedData: VietnameseCVData) => void;
  extractedData: VietnameseCVData;
  originalFileName: string;
  confidenceScore: number;
  extractionMethod: string;
  warnings: string[];
  suggestions: string[];
}

interface FieldStatus {
  isValid: boolean;
  confidence: "high" | "medium" | "low";
  hasWarning: boolean;
  suggestion?: string;
}

interface EditableField {
  key: keyof VietnameseCVData;
  label: string;
  icon: React.ComponentType<any>;
  type: "text" | "textarea" | "email" | "tel";
  required: boolean;
  validator?: (value: string) => FieldStatus;
}

export function CVImportPreviewDialog({
  isOpen,
  onClose,
  onConfirm,
  extractedData,
  originalFileName,
  confidenceScore,
  extractionMethod,
  warnings,
  suggestions,
}: CVImportPreviewProps) {
  const [editedData, setEditedData] = useState<VietnameseCVData>(extractedData);
  const [isEditing, setIsEditing] = useState<Record<string, boolean>>({});
  const [fieldStatus, setFieldStatus] = useState<Record<string, FieldStatus>>(
    {},
  );
  const [hasChanges, setHasChanges] = useState(false);

  // Field configuration for editing
  const editableFields: EditableField[] = [
    {
      key: "full_name",
      label: "Họ và tên",
      icon: User,
      type: "text",
      required: true,
      validator: validateName,
    },
    {
      key: "email",
      label: "Email",
      icon: Mail,
      type: "email",
      required: false,
      validator: validateEmail,
    },
    {
      key: "phone",
      label: "Số điện thoại",
      icon: Phone,
      type: "tel",
      required: false,
      validator: validatePhone,
    },
    {
      key: "address",
      label: "Địa chỉ",
      icon: MapPin,
      type: "text",
      required: false,
      validator: validateAddress,
    },
    {
      key: "linkedin_url",
      label: "LinkedIn URL",
      icon: Briefcase,
      type: "text",
      required: false,
      validator: validateLinkedIn,
    },
    {
      key: "skills",
      label: "Kỹ năng",
      icon: Star,
      type: "textarea",
      required: false,
      validator: validateSkills,
    },
    {
      key: "experience",
      label: "Kinh nghiệm làm việc",
      icon: Briefcase,
      type: "textarea",
      required: false,
      validator: validateExperience,
    },
    {
      key: "education",
      label: "Học vấn",
      icon: GraduationCap,
      type: "textarea",
      required: false,
      validator: validateEducation,
    },
  ];

  // Initialize field status on data change
  useEffect(() => {
    const newFieldStatus: Record<string, FieldStatus> = {};
    editableFields.forEach((field) => {
      const value = (editedData[field.key] as string) || "";
      newFieldStatus[field.key] = field.validator
        ? field.validator(value)
        : {
            isValid: true,
            confidence: "medium",
            hasWarning: false,
          };
    });
    setFieldStatus(newFieldStatus);
  }, [editedData]);

  // Reset state when dialog opens
  useEffect(() => {
    if (isOpen) {
      setEditedData(extractedData);
      setIsEditing({});
      setHasChanges(false);
    }
  }, [isOpen, extractedData]);

  const handleFieldChange = (key: keyof VietnameseCVData, value: string) => {
    setEditedData((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const toggleEdit = (fieldKey: string) => {
    setIsEditing((prev) => ({
      ...prev,
      [fieldKey]: !prev[fieldKey],
    }));
  };

  const getConfidenceBadge = (confidence: "high" | "medium" | "low") => {
    const variants = {
      high: "bg-green-100 text-green-800",
      medium: "bg-yellow-100 text-yellow-800",
      low: "bg-red-100 text-red-800",
    };
    return (
      <Badge className={variants[confidence]}>
        {confidence === "high"
          ? "Tin cậy"
          : confidence === "medium"
            ? "Trung bình"
            : "Cần kiểm tra"}
      </Badge>
    );
  };

  const getOverallQuality = () => {
    const totalFields = editableFields.length;
    const validFields = editableFields.filter(
      (field) => fieldStatus[field.key]?.isValid,
    ).length;
    const percentage = Math.round((validFields / totalFields) * 100);

    if (percentage >= 80)
      return { quality: "good", color: "text-green-600", label: "Tốt" };
    if (percentage >= 60)
      return { quality: "fair", color: "text-yellow-600", label: "Khá" };
    return { quality: "poor", color: "text-red-600", label: "Cần sửa" };
  };

  const canConfirm = () => {
    return (
      fieldStatus.full_name?.isValid &&
      editableFields
        .filter((f) => f.required)
        .every((field) => fieldStatus[field.key]?.isValid)
    );
  };

  const overallQuality = getOverallQuality();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Xem trước và chỉnh sửa thông tin CV
          </DialogTitle>
          <DialogDescription>
            Kiểm tra và sửa đổi thông tin được trích xuất từ CV trước khi lưu
            vào hệ thống
          </DialogDescription>
        </DialogHeader>

        {/* Extraction Summary */}
        <Card className="mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center justify-between">
              <span>Thông tin trích xuất</span>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{extractionMethod}</Badge>
                <Badge
                  className={`${
                    confidenceScore >= 80
                      ? "bg-green-100 text-green-800"
                      : confidenceScore >= 60
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800"
                  }`}
                >
                  {confidenceScore}% tin cậy
                </Badge>
                <span className={`text-sm font-medium ${overallQuality.color}`}>
                  Chất lượng: {overallQuality.label}
                </span>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-sm text-gray-600 mb-2">
              <strong>File:</strong> {originalFileName}
            </div>

            {warnings.length > 0 && (
              <Alert className="mb-3">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Cảnh báo:</strong>
                  <ul className="list-disc list-inside mt-1">
                    {warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {suggestions.length > 0 && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Đề xuất:</strong>
                  <ul className="list-disc list-inside mt-1">
                    {suggestions.map((suggestion, index) => (
                      <li key={index}>{suggestion}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Editable Fields */}
        <div className="space-y-4">
          {editableFields.map((field) => {
            const value = (editedData[field.key] as string) || "";
            const status = fieldStatus[field.key];
            const isFieldEditing = isEditing[field.key];
            const IconComponent = field.icon;

            return (
              <Card
                key={field.key}
                className={cn(
                  "transition-colors",
                  status?.hasWarning && "border-yellow-300",
                  !status?.isValid && "border-red-300",
                )}
              >
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2 mb-2">
                      <IconComponent className="h-4 w-4 text-gray-500" />
                      <Label
                        className={cn(
                          "font-medium",
                          field.required &&
                            "after:content-['*'] after:text-red-500",
                        )}
                      >
                        {field.label}
                      </Label>
                      {status && getConfidenceBadge(status.confidence)}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleEdit(field.key)}
                      className="h-8"
                    >
                      {isFieldEditing ? (
                        <>
                          <Save className="h-3 w-3 mr-1" />
                          Lưu
                        </>
                      ) : (
                        <>
                          <Edit className="h-3 w-3 mr-1" />
                          Sửa
                        </>
                      )}
                    </Button>
                  </div>

                  {isFieldEditing ? (
                    <div className="space-y-2">
                      {field.type === "textarea" ? (
                        <Textarea
                          value={value}
                          onChange={(e) =>
                            handleFieldChange(field.key, e.target.value)
                          }
                          placeholder={`Nhập ${field.label.toLowerCase()}`}
                          rows={3}
                        />
                      ) : (
                        <Input
                          type={field.type}
                          value={value}
                          onChange={(e) =>
                            handleFieldChange(field.key, e.target.value)
                          }
                          placeholder={`Nhập ${field.label.toLowerCase()}`}
                        />
                      )}
                    </div>
                  ) : (
                    <div
                      className={cn(
                        "p-2 bg-gray-50 rounded border min-h-[2.5rem] flex items-center",
                        !value && "text-gray-400",
                      )}
                    >
                      {value || `Chưa có ${field.label.toLowerCase()}`}
                    </div>
                  )}

                  {status?.suggestion && (
                    <div className="mt-2 text-xs text-blue-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {status.suggestion}
                    </div>
                  )}

                  {!status?.isValid && (
                    <div className="mt-2 text-xs text-red-600 flex items-center gap-1">
                      <X className="h-3 w-3" />
                      Thông tin không hợp lệ
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <DialogFooter className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            {hasChanges && (
              <Badge variant="outline" className="bg-blue-50 text-blue-700">
                Có thay đổi
              </Badge>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button
              onClick={() => onConfirm(editedData)}
              disabled={!canConfirm()}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Xác nhận và lưu
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Validation functions
function validateName(name: string): FieldStatus {
  if (!name || name.length < 2) {
    return {
      isValid: false,
      confidence: "low",
      hasWarning: true,
      suggestion: "Tên quá ngắn",
    };
  }
  if (name.length > 100) {
    return {
      isValid: false,
      confidence: "low",
      hasWarning: true,
      suggestion: "Tên quá dài",
    };
  }
  if (!/^[a-zA-ZÀ-ỹĐđ\s.,-]+$/.test(name)) {
    return {
      isValid: false,
      confidence: "low",
      hasWarning: true,
      suggestion: "Tên chứa ký tự không hợp lệ",
    };
  }

  const words = name.trim().split(/\s+/);
  if (words.length < 2) {
    return {
      isValid: true,
      confidence: "low",
      hasWarning: true,
      suggestion: "Nên có ít nhất 2 từ trong tên",
    };
  }

  return { isValid: true, confidence: "high", hasWarning: false };
}

function validateEmail(email: string): FieldStatus {
  if (!email) {
    return {
      isValid: true,
      confidence: "medium",
      hasWarning: true,
      suggestion: "Email không bắt buộc nhưng nên có",
    };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return {
      isValid: false,
      confidence: "low",
      hasWarning: true,
      suggestion: "Email không đúng định dạng",
    };
  }

  return { isValid: true, confidence: "high", hasWarning: false };
}

function validatePhone(phone: string): FieldStatus {
  if (!phone) {
    return {
      isValid: true,
      confidence: "medium",
      hasWarning: true,
      suggestion: "Số điện thoại không bắt buộc nhưng nên có",
    };
  }

  // Vietnamese phone patterns
  const phoneRegex = /^(\+84|84|0)[3|5|7|8|9][0-9]{8,9}$/;
  if (!phoneRegex.test(phone.replace(/[\s.-]/g, ""))) {
    return {
      isValid: false,
      confidence: "low",
      hasWarning: true,
      suggestion: "Số điện thoại Việt Nam không hợp lệ",
    };
  }

  return { isValid: true, confidence: "high", hasWarning: false };
}

function validateAddress(address: string): FieldStatus {
  if (!address) {
    return {
      isValid: true,
      confidence: "medium",
      hasWarning: true,
      suggestion: "Địa chỉ giúp liên hệ dễ dàng hơn",
    };
  }

  if (address.length < 10) {
    return {
      isValid: true,
      confidence: "low",
      hasWarning: true,
      suggestion: "Địa chỉ có thể cần chi tiết hơn",
    };
  }

  return { isValid: true, confidence: "high", hasWarning: false };
}

function validateLinkedIn(url: string): FieldStatus {
  if (!url) {
    return { isValid: true, confidence: "medium", hasWarning: false };
  }

  if (!url.includes("linkedin.com")) {
    return {
      isValid: false,
      confidence: "low",
      hasWarning: true,
      suggestion: "URL LinkedIn không hợp lệ",
    };
  }

  return { isValid: true, confidence: "high", hasWarning: false };
}

function validateSkills(skills: string): FieldStatus {
  if (!skills) {
    return {
      isValid: true,
      confidence: "medium",
      hasWarning: true,
      suggestion: "Kỹ năng giúp đánh giá ứng viên",
    };
  }

  return { isValid: true, confidence: "medium", hasWarning: false };
}

function validateExperience(experience: string): FieldStatus {
  if (!experience) {
    return {
      isValid: true,
      confidence: "medium",
      hasWarning: true,
      suggestion: "Kinh nghiệm là thông tin quan trọng",
    };
  }

  return { isValid: true, confidence: "medium", hasWarning: false };
}

function validateEducation(education: string): FieldStatus {
  if (!education) {
    return {
      isValid: true,
      confidence: "medium",
      hasWarning: true,
      suggestion: "Học vấn giúp đánh giá ứng viên",
    };
  }

  return { isValid: true, confidence: "medium", hasWarning: false };
}

export default CVImportPreviewDialog;
