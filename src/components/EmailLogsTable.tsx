import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, Mail, Search, Filter } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface EmailLog {
  id: string;
  applicationId: string;
  candidateEmail: string;
  candidateName: string;
  templateUsed: string;
  subject: string;
  emailBody: string;
  status: 'SENT' | 'FAILED' | 'PENDING';
  sentAt: string;
  executionId: string;
}

const mockEmailLogs: EmailLog[] = [
  {
    id: '1',
    applicationId: 'app-001',
    candidateEmail: 'nguyenvana@email.com',
    candidateName: 'Nguyễn Văn A',
    templateUsed: 'TEMPLATE_JOB_OFFER',
    subject: 'Thư mời làm việc - Vị trí Developer',
    emailBody: 'Chúc mừng anh đã được nhận vào làm việc tại công ty...',
    status: 'SENT',
    sentAt: '2024-01-15T10:30:00Z',
    executionId: 'exec-123'
  },
  {
    id: '2',
    applicationId: 'app-002',
    candidateEmail: 'tranthib@email.com',
    candidateName: 'Trần Thị B',
    templateUsed: 'TEMPLATE_INTERVIEW_INVITATION',
    subject: 'Lịch hẹn phỏng vấn - Vị trí Designer',
    emailBody: 'Chúng tôi rất vui mừng được mời chị tham gia phỏng vấn...',
    status: 'SENT',
    sentAt: '2024-01-14T14:20:00Z',
    executionId: 'exec-124'
  },
  {
    id: '3',
    applicationId: 'app-003',
    candidateEmail: 'levand@email.com',
    candidateName: 'Lê Văn D',
    templateUsed: 'TEMPLATE_POLITE_REJECTION',
    subject: 'Kết quả ứng tuyển - Vị trí Marketing',
    emailBody: 'Cảm ơn anh đã quan tâm đến vị trí tại công ty chúng tôi...',
    status: 'SENT',
    sentAt: '2024-01-13T09:15:00Z',
    executionId: 'exec-125'
  }
];

const templateNames = {
  'TEMPLATE_JOB_OFFER': 'Thư mời làm việc',
  'TEMPLATE_INTERVIEW_INVITATION': 'Thư mời phỏng vấn',
  'TEMPLATE_POLITE_REJECTION': 'Thư từ chối'
};

const statusColors = {
  'SENT': 'success',
  'FAILED': 'destructive',
  'PENDING': 'warning'
} as const;

export function EmailLogsTable() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmail, setSelectedEmail] = useState<EmailLog | null>(null);

  const filteredLogs = mockEmailLogs.filter(log =>
    log.candidateName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.candidateEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <span>Lịch sử Email</span>
          </CardTitle>
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 w-[300px]"
              />
            </div>
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-2" />
              Lọc
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ứng viên</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>Tiêu đề</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Thời gian gửi</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{log.candidateName}</div>
                      <div className="text-sm text-muted-foreground">{log.candidateEmail}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {templateNames[log.templateUsed as keyof typeof templateNames]}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[300px] truncate">{log.subject}</TableCell>
                  <TableCell>
                    <Badge variant={statusColors[log.status]}>
                      {log.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(log.sentAt).toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell className="text-right">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedEmail(log)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Xem
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Chi tiết Email</DialogTitle>
                          <DialogDescription>
                            Email gửi đến {log.candidateName} ({log.candidateEmail})
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <h4 className="font-semibold mb-2">Tiêu đề:</h4>
                            <p className="text-sm bg-muted p-2 rounded">{log.subject}</p>
                          </div>
                          <div>
                            <h4 className="font-semibold mb-2">Nội dung:</h4>
                            <div className="text-sm bg-muted p-4 rounded max-h-[300px] overflow-y-auto">
                              {log.emailBody}
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="font-medium">Template:</span> {templateNames[log.templateUsed as keyof typeof templateNames]}
                            </div>
                            <div>
                              <span className="font-medium">Execution ID:</span> {log.executionId}
                            </div>
                            <div>
                              <span className="font-medium">Application ID:</span> {log.applicationId}
                            </div>
                            <div>
                              <span className="font-medium">Trạng thái:</span> 
                              <Badge variant={statusColors[log.status]} className="ml-2">
                                {log.status}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        
        {filteredLogs.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Không tìm thấy email nào
          </div>
        )}
      </CardContent>
    </Card>
  );
}