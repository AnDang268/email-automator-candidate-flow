import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { EmailLog } from "@/types/database";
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

interface EmailLogWithCandidate extends EmailLog {
  candidate_name?: string;
}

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
  const [selectedEmail, setSelectedEmail] = useState<EmailLogWithCandidate | null>(null);
  const [emailLogs, setEmailLogs] = useState<EmailLogWithCandidate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEmailLogs = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('email_logs')
          .select(`
            *,
            applications!inner(candidate_id, candidates!inner(full_name))
          `)
          .order('sent_at', { ascending: false })
          .limit(100);

        if (error) {
          console.error('Error fetching email logs:', error);
          return;
        }

        const formattedLogs = data?.map(log => ({
          ...log,
          candidate_name: log.applications?.candidates?.full_name || 'N/A'
        })) || [];

        setEmailLogs(formattedLogs);
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEmailLogs();
  }, []);

  const filteredLogs = emailLogs.filter(log => {
    const searchLower = searchTerm.toLowerCase();
    return (
      (log.candidate_name?.toLowerCase().includes(searchLower)) ||
      (log.candidate_email?.toLowerCase().includes(searchLower)) ||
      (log.subject?.toLowerCase().includes(searchLower))
    );
  });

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
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Đang tải dữ liệu...
                  </TableCell>
                </TableRow>
              ) : (
                filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{log.candidate_name || 'N/A'}</div>
                        <div className="text-sm text-muted-foreground">{log.candidate_email || 'N/A'}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {log.template_used ? (templateNames[log.template_used as keyof typeof templateNames] || log.template_used) : 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate">{log.subject || 'N/A'}</TableCell>
                    <TableCell>
                      <Badge variant={statusColors[log.status as keyof typeof statusColors] || 'default'}>
                        {log.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {log.sent_at ? new Date(log.sent_at).toLocaleString('vi-VN') : 'N/A'}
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
                              Email gửi đến {log.candidate_name} ({log.candidate_email})
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold mb-2">Tiêu đề:</h4>
                              <p className="text-sm bg-muted p-2 rounded">{log.subject || 'N/A'}</p>
                            </div>
                            <div>
                              <h4 className="font-semibold mb-2">Nội dung:</h4>
                              <div className="text-sm bg-muted p-4 rounded max-h-[300px] overflow-y-auto">
                                {log.email_body || 'Không có nội dung'}
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="font-medium">Template:</span> {log.template_used ? (templateNames[log.template_used as keyof typeof templateNames] || log.template_used) : 'N/A'}
                              </div>
                              <div>
                                <span className="font-medium">Execution ID:</span> {log.n8n_execution_id || 'N/A'}
                              </div>
                              <div>
                                <span className="font-medium">Application ID:</span> {log.application_id || 'N/A'}
                              </div>
                              <div>
                                <span className="font-medium">Trạng thái:</span> 
                                <Badge variant={statusColors[log.status as keyof typeof statusColors] || 'default'} className="ml-2">
                                  {log.status}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        
        {!loading && filteredLogs.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Không tìm thấy email nào
          </div>
        )}
      </CardContent>
    </Card>
  );
}