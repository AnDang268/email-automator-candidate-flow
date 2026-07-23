/**
 * 📋 CV Template Guidance System
 *
 * Provides users with guidance on CV formatting and quality improvement
 * Shows examples and best practices for better extraction results
 */

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
  FileText,
  Download,
  Eye,
  BookOpen,
  Lightbulb,
  Star,
  Target,
  Zap,
  Shield,
  Briefcase,
  GraduationCap,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface CVTemplateGuidanceProps {
  trigger?: React.ReactNode;
  showInline?: boolean;
  onDownloadTemplate?: (templateType: string) => void;
}

interface CVSection {
  id: string;
  title: string;
  description: string;
  required: boolean;
  icon: React.ComponentType<any>;
  tips: string[];
  examples: {
    good: string[];
    bad: string[];
  };
}

interface CVTemplate {
  id: string;
  name: string;
  description: string;
  pros: string[];
  cons: string[];
  bestFor: string[];
  downloadUrl?: string;
}

export function CVTemplateGuidance({
  trigger,
  showInline = false,
  onDownloadTemplate,
}: CVTemplateGuidanceProps) {
  const [activeTab, setActiveTab] = useState("sections");

  const cvSections: CVSection[] = [
    {
      id: "personal-info",
      title: "Thông tin cá nhân",
      description: "Thông tin cơ bản để liên hệ",
      required: true,
      icon: Target,
      tips: [
        "Đặt tên đầy đủ ở đầu CV với font size lớn",
        "Email và số điện thoại phải rõ ràng, dễ đọc",
        "Địa chỉ nên bao gồm quận/huyện, thành phố",
        "Tránh dùng email nickname, nên dùng tên thật",
      ],
      examples: {
        good: [
          "NGUYỄN VĂN AN",
          "Email: nguyenvanan@gmail.com",
          "Số điện thoại: 0901234567",
          "Địa chỉ: 123 Đường ABC, Quận 1, TP.HCM",
        ],
        bad: [
          "An (thiếu họ đệm)",
          "Email: cuteboi123@yahoo.com",
          "Phone: 090.123.45.67 (format lạ)",
          "Địa chỉ: HCM (quá ngắn gọn)",
        ],
      },
    },
    {
      id: "objective",
      title: "Mục tiêu nghề nghiệp",
      description: "Tóm tắt ngắn gọn về mục tiêu và định hướng",
      required: false,
      icon: Star,
      tips: [
        "Viết 2-3 câu ngắn gọn về mục tiêu",
        "Đề cập đến vị trí mong muốn",
        "Tránh viết quá chung chung",
        "Nên cá nhân hóa theo từng công ty",
      ],
      examples: {
        good: [
          "Mong muốn ứng tuyển vị trí Developer để phát triển kỹ năng lập trình",
          "Tìm kiếm cơ hội làm việc trong môi trường năng động",
        ],
        bad: [
          "Muốn có việc làm ổn định với mức lương cao",
          "Tìm công ty tốt để phát triển bản thân",
        ],
      },
    },
    {
      id: "experience",
      title: "Kinh nghiệm làm việc",
      description: "Chi tiết về các vị trí đã làm",
      required: true,
      icon: Briefcase,
      tips: [
        "Liệt kê theo thứ tự thời gian (mới nhất trước)",
        "Bao gồm: tên công ty, vị trí, thời gian làm việc",
        "Mô tả công việc cụ thể, đo lường được",
        "Nêu rõ thành tích và kết quả đạt được",
      ],
      examples: {
        good: [
          "2022-2024: Frontend Developer tại Công ty ABC",
          "- Phát triển 5 dự án web với React.js",
          "- Cải thiện tốc độ loading 30%",
          "- Hỗ trợ 3 junior developers",
        ],
        bad: [
          "Đã làm ở nhiều công ty",
          "Có kinh nghiệm làm web",
          "Biết code Javascript",
        ],
      },
    },
    {
      id: "education",
      title: "Học vấn",
      description: "Trình độ học vấn và chứng chỉ",
      required: true,
      icon: GraduationCap,
      tips: [
        "Ghi rõ tên trường, chuyên ngành, năm tốt nghiệp",
        "Đề cập GPA nếu >= 7.0",
        "Liệt kê các chứng chỉ liên quan",
        "Ưu tiên học vấn cao nhất",
      ],
      examples: {
        good: [
          "2018-2022: Cử nhân Công nghệ Thông tin - Đại học Bách khoa",
          "GPA: 8.2/10",
          "Chứng chỉ: Google Analytics, AWS Cloud Practitioner",
        ],
        bad: ["Tốt nghiệp đại học", "Học IT", "Có bằng cấp"],
      },
    },
    {
      id: "skills",
      title: "Kỹ năng",
      description: "Các kỹ năng chuyên môn và mềm",
      required: true,
      icon: Zap,
      tips: [
        "Phân loại: kỹ năng kỹ thuật và kỹ năng mềm",
        "Đánh giá mức độ thành thạo (cơ bản/khá/giỏi)",
        "Ưu tiên kỹ năng liên quan đến vị trí ứng tuyển",
        "Cung cấp bằng chứng hoặc dự án minh họa",
      ],
      examples: {
        good: [
          "Kỹ năng kỹ thuật:",
          "- JavaScript (Giỏi): 3 năm kinh nghiệm",
          "- React.js (Khá): 5+ dự án thực tế",
          "Kỹ năng mềm: Teamwork, Communication",
        ],
        bad: [
          "Biết nhiều ngôn ngữ lập trình",
          "Có kỹ năng làm việc nhóm",
          "Học hỏi nhanh",
        ],
      },
    },
  ];

  const cvTemplates: CVTemplate[] = [
    {
      id: "standard-vietnamese",
      name: "CV Tiêu chuẩn Việt Nam",
      description:
        "Template chuẩn cho thị trường Việt Nam với định dạng phổ biến",
      pros: [
        "Dễ đọc và quen thuộc với HR Việt Nam",
        "Tương thích tốt với hệ thống AI parsing",
        "Theo chuẩn định dạng văn bản",
      ],
      cons: [
        "Thiết kế đơn giản, ít nổi bật",
        "Không phù hợp với ngành sáng tạo",
      ],
      bestFor: [
        "Sinh viên mới ra trường",
        "Vị trí văn phòng, quản lý",
        "Ngành tài chính, ngân hàng",
      ],
    },
    {
      id: "tech-developer",
      name: "CV cho Developer/IT",
      description: "Tối ưu cho các vị trí kỹ thuật và công nghệ",
      pros: [
        "Highlight skills và projects rõ ràng",
        "Có section cho GitHub, portfolio",
        "Emphasis trên technical achievements",
      ],
      cons: ["Không phù hợp cho ngành khác", "Có thể quá chi tiết kỹ thuật"],
      bestFor: [
        "Software Developers",
        "Data Scientists",
        "DevOps Engineers",
        "Technical Managers",
      ],
    },
    {
      id: "creative-design",
      name: "CV Sáng tạo/Thiết kế",
      description: "Dành cho các vị trí sáng tạo với yếu tố visual",
      pros: [
        "Thể hiện khả năng thiết kế",
        "Layout attractive và unique",
        "Có space cho portfolio links",
      ],
      cons: ["Có thể khó parse bằng AI", "Không phù hợp môi trường formal"],
      bestFor: [
        "Graphic Designers",
        "UI/UX Designers",
        "Marketing Creative",
        "Content Creators",
      ],
    },
  ];

  const qualityChecklist = [
    {
      category: "Format & Structure",
      items: [
        "PDF text-based (không phải scan/image)",
        "Font chuẩn: Arial, Times New Roman, Calibri",
        "Cấu trúc rõ ràng với các section riêng biệt",
        "Spacing hợp lý, không quá dày đặc",
      ],
    },
    {
      category: "Content Quality",
      items: [
        "Thông tin liên hệ đầy đủ và chính xác",
        "Kinh nghiệm được mô tả cụ thể",
        "Kỹ năng được phân loại và đánh giá",
        "Không có lỗi chính tả",
      ],
    },
    {
      category: "Technical Optimization",
      items: [
        "Tên file theo format: Ten_Ung_Vien.pdf",
        "Kích thước file < 5MB",
        "Không có password protection",
        "Encoding UTF-8 chuẩn",
      ],
    },
  ];

  const renderContent = () => (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="sections">Cấu trúc CV</TabsTrigger>
          <TabsTrigger value="templates">Mẫu CV</TabsTrigger>
          <TabsTrigger value="quality">Checklist</TabsTrigger>
          <TabsTrigger value="tips">Tips & Tricks</TabsTrigger>
        </TabsList>

        <TabsContent value="sections" className="space-y-4">
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-semibold">Cấu trúc CV chuẩn</h3>
              <p className="text-gray-600">
                Hướng dẫn chi tiết cho từng section trong CV để đạt kết quả tốt
                nhất
              </p>
            </div>

            {cvSections.map((section) => {
              const IconComponent = section.icon;
              return (
                <Card key={section.id}>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <IconComponent className="h-5 w-5" />
                      {section.title}
                      {section.required && (
                        <Badge variant="destructive" className="text-xs">
                          Bắt buộc
                        </Badge>
                      )}
                    </CardTitle>
                    <p className="text-sm text-gray-600">
                      {section.description}
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Tips */}
                      <div>
                        <h4 className="font-medium mb-2 flex items-center gap-1">
                          <Lightbulb className="h-4 w-4" />
                          Tips quan trọng:
                        </h4>
                        <ul className="space-y-1">
                          {section.tips.map((tip, index) => (
                            <li
                              key={index}
                              className="text-sm flex items-start gap-2"
                            >
                              <CheckCircle className="h-3 w-3 text-green-500 mt-0.5 flex-shrink-0" />
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Examples */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-medium mb-2 text-green-700 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" />✅ Ví dụ tốt:
                          </h4>
                          <div className="bg-green-50 p-3 rounded-lg">
                            {section.examples.good.map((example, index) => (
                              <p
                                key={index}
                                className="text-sm text-green-800 mb-1"
                              >
                                {example}
                              </p>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-medium mb-2 text-red-700 flex items-center gap-1">
                            <XCircle className="h-4 w-4" />❌ Tránh viết:
                          </h4>
                          <div className="bg-red-50 p-3 rounded-lg">
                            {section.examples.bad.map((example, index) => (
                              <p
                                key={index}
                                className="text-sm text-red-800 mb-1"
                              >
                                {example}
                              </p>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <div className="text-center space-y-2 mb-6">
            <h3 className="text-lg font-semibold">Mẫu CV được đề xuất</h3>
            <p className="text-gray-600">
              Chọn template phù hợp với ngành nghề và vị trí ứng tuyển
            </p>
          </div>

          <div className="grid gap-4">
            {cvTemplates.map((template) => (
              <Card key={template.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{template.name}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onDownloadTemplate?.(template.id)}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Tải xuống
                    </Button>
                  </CardTitle>
                  <p className="text-sm text-gray-600">
                    {template.description}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <h4 className="font-medium text-green-700 mb-2">
                        ✅ Ưu điểm:
                      </h4>
                      <ul className="space-y-1">
                        {template.pros.map((pro, index) => (
                          <li
                            key={index}
                            className="text-sm flex items-start gap-2"
                          >
                            <CheckCircle className="h-3 w-3 text-green-500 mt-0.5 flex-shrink-0" />
                            {pro}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-medium text-yellow-700 mb-2">
                        ⚠️ Nhược điểm:
                      </h4>
                      <ul className="space-y-1">
                        {template.cons.map((con, index) => (
                          <li
                            key={index}
                            className="text-sm flex items-start gap-2"
                          >
                            <AlertTriangle className="h-3 w-3 text-yellow-500 mt-0.5 flex-shrink-0" />
                            {con}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-medium text-blue-700 mb-2">
                        🎯 Phù hợp với:
                      </h4>
                      <ul className="space-y-1">
                        {template.bestFor.map((use, index) => (
                          <li
                            key={index}
                            className="text-sm flex items-start gap-2"
                          >
                            <Target className="h-3 w-3 text-blue-500 mt-0.5 flex-shrink-0" />
                            {use}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="quality" className="space-y-4">
          <div className="text-center space-y-2 mb-6">
            <h3 className="text-lg font-semibold">Checklist chất lượng CV</h3>
            <p className="text-gray-600">
              Kiểm tra CV trước khi nộp để đảm bảo xử lý tốt nhất
            </p>
          </div>

          <div className="space-y-4">
            {qualityChecklist.map((category, categoryIndex) => (
              <Card key={categoryIndex}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    {category.category}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {category.items.map((item, itemIndex) => (
                      <div key={itemIndex} className="flex items-start gap-3">
                        <div className="w-4 h-4 border-2 border-gray-300 rounded mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{item}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              <strong>Pro tip:</strong> CV đạt được tất cả các tiêu chí trên sẽ
              có tỷ lệ trích xuất thông tin chính xác &gt;95%
            </AlertDescription>
          </Alert>
        </TabsContent>

        <TabsContent value="tips" className="space-y-4">
          <div className="text-center space-y-2 mb-6">
            <h3 className="text-lg font-semibold">
              Tips & Tricks chuyên nghiệp
            </h3>
            <p className="text-gray-600">
              Những bí quyết để CV của bạn nổi bật và được xử lý tốt
            </p>
          </div>

          <div className="grid gap-4">
            <Alert>
              <Zap className="h-4 w-4" />
              <AlertDescription>
                <strong>Tối ưu cho AI parsing:</strong> Sử dụng tiêu đề section
                chuẩn như "KINH NGHIỆM LÀM VIỆC", "HỌC VẤN", "KỸ NĂNG" để hệ
                thống nhận diện chính xác.
              </AlertDescription>
            </Alert>

            <Alert>
              <FileText className="h-4 w-4" />
              <AlertDescription>
                <strong>Format file:</strong> Luôn export CV từ Word/Google Docs
                dưới dạng PDF text-based. Tránh scan/chụp ảnh CV vì sẽ giảm độ
                chính xác.
              </AlertDescription>
            </Alert>

            <Alert>
              <Target className="h-4 w-4" />
              <AlertDescription>
                <strong>Tên file:</strong> Đặt tên file theo format
                "Ten_Ung_Vien.pdf" (không dấu, không khoảng trắng) để dễ quản lý
                và xử lý.
              </AlertDescription>
            </Alert>

            <Alert>
              <Star className="h-4 w-4" />
              <AlertDescription>
                <strong>Keyword matching:</strong> Sử dụng keywords từ job
                description trong CV, nhưng phải tự nhiên và trung thực với kinh
                nghiệm thực tế.
              </AlertDescription>
            </Alert>

            <Alert>
              <BookOpen className="h-4 w-4" />
              <AlertDescription>
                <strong>Độ dài tối ưu:</strong> CV nên từ 1-2 trang. Quá ngắn
                thiếu thông tin, quá dài khó đọc và xử lý.
              </AlertDescription>
            </Alert>

            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Review cuối cùng:</strong> Luôn kiểm tra lại CV bằng
                cách mở file PDF và đọc qua để đảm bảo mọi thông tin hiển thị
                chính xác.
              </AlertDescription>
            </Alert>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );

  if (showInline) {
    return renderContent();
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2">
            <BookOpen className="h-4 w-4" />
            Hướng dẫn viết CV
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Hướng dẫn viết CV chuyên nghiệp
          </DialogTitle>
          <DialogDescription>
            Tối ưu CV để có kết quả trích xuất thông tin tốt nhất
          </DialogDescription>
        </DialogHeader>
        {renderContent()}
      </DialogContent>
    </Dialog>
  );
}

export default CVTemplateGuidance;
