import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Webhook,
  Filter,
  Database,
  Mail,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";

const workflowSteps = [
  {
    id: "webhook",
    title: "Webhook Trigger",
    description: "Nhận thông báo khi status thay đổi",
    icon: Webhook,
    color: "bg-primary text-primary-foreground",
  },
  {
    id: "filter",
    title: "Status Filter",
    description: "Lọc theo trạng thái (ACCEPT/INTERVIEW/REJECT)",
    icon: Filter,
    color: "bg-accent text-accent-foreground",
  },
  {
    id: "data",
    title: "Get Data",
    description: "Lấy thông tin ứng viên và đơn ứng tuyển",
    icon: Database,
    color: "bg-info text-info-foreground",
  },
  {
    id: "template",
    title: "Select Template",
    description: "Chọn template email phù hợp",
    icon: Mail,
    color: "bg-warning text-warning-foreground",
  },
  {
    id: "send",
    title: "Send Email",
    description: "Gửi email và cập nhật log",
    icon: CheckCircle,
    color: "bg-success text-success-foreground",
  },
];

const statusTemplates = [
  {
    status: "ACCEPT",
    template: "TEMPLATE_JOB_OFFER",
    title: "Thư mời làm việc",
    description: "Chúc mừng ứng viên được nhận vào làm việc",
    icon: CheckCircle,
    color: "success",
  },
  {
    status: "INTERVIEW",
    template: "TEMPLATE_INTERVIEW_INVITATION",
    title: "Thư mời phỏng vấn",
    description: "Mời ứng viên tham gia phỏng vấn",
    icon: Clock,
    color: "warning",
  },
  {
    status: "REJECT",
    template: "TEMPLATE_POLITE_REJECTION",
    title: "Thư từ chối lịch sự",
    description: "Thông báo kết quả không phù hợp",
    icon: XCircle,
    color: "destructive",
  },
];

export function WorkflowVisualization() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>Luồng xử lý tự động</span>
            <Badge variant="outline">n8n Workflow</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4 overflow-x-auto pb-4">
            {workflowSteps.map((step, index) => (
              <div
                key={step.id}
                className="flex items-center space-x-4 min-w-fit"
              >
                <div className="flex flex-col items-center space-y-2">
                  <div className={`p-3 rounded-full ${step.color} shadow-lg`}>
                    <step.icon className="h-6 w-6" />
                  </div>
                  <div className="text-center max-w-[120px]">
                    <h4 className="font-semibold text-sm">{step.title}</h4>
                    <p className="text-xs text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </div>
                {index < workflowSteps.length - 1 && (
                  <ArrowRight className="h-5 w-5 text-muted-foreground mt-[-40px]" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Email Templates theo trạng thái</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            {statusTemplates.map((template) => (
              <div
                key={template.status}
                className="border rounded-lg p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Badge
                    variant={
                      template.color as "success" | "warning" | "destructive"
                    }
                    className="text-xs"
                  >
                    {template.status}
                  </Badge>
                  <template.icon className={`h-5 w-5 text-${template.color}`} />
                </div>
                <div>
                  <h4 className="font-medium">{template.title}</h4>
                  <p className="text-sm text-muted-foreground">
                    {template.description}
                  </p>
                </div>
                <div className="text-xs text-muted-foreground">
                  Template:{" "}
                  <code className="bg-muted px-1 rounded">
                    {template.template}
                  </code>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
