import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Plus, 
  Users, 
  Mail, 
  CheckCircle, 
  Clock, 
  XCircle, 
  AlertCircle,
  Filter,
  Download
} from "lucide-react";
import { CandidateCard } from "@/components/CandidateCard";
import { StatusUpdateDialog } from "@/components/StatusUpdateDialog";
import { WorkflowVisualization } from "@/components/WorkflowVisualization";
import { EmailLogsTable } from "@/components/EmailLogsTable";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@/assets/hr-banner.jpg";

interface Candidate {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  position: string;
  status: 'PENDING' | 'INTERVIEW' | 'ACCEPT' | 'REJECT';
  appliedDate: string;
  location: string;
  avatar?: string;
  experience: string;
  lastActionDate?: string;
  emailSent: boolean;
}

const mockCandidates: Candidate[] = [
  {
    id: '1',
    fullName: 'Nguyễn Văn A',
    email: 'nguyenvana@email.com',
    phone: '0901234567',
    position: 'Full Stack Developer',
    status: 'PENDING',
    appliedDate: '2024-01-15',
    location: 'TP. Hồ Chí Minh',
    experience: '3 năm',
    emailSent: false
  },
  {
    id: '2',
    fullName: 'Trần Thị B',
    email: 'tranthib@email.com',
    phone: '0901234568',
    position: 'UI/UX Designer',
    status: 'INTERVIEW',
    appliedDate: '2024-01-14',
    location: 'Hà Nội',
    experience: '2 năm',
    lastActionDate: '2024-01-16T10:30:00Z',
    emailSent: true
  },
  {
    id: '3',
    fullName: 'Lê Văn C',
    email: 'levanc@email.com',
    phone: '0901234569',
    position: 'DevOps Engineer',
    status: 'ACCEPT',
    appliedDate: '2024-01-12',
    location: 'Đà Nẵng',
    experience: '5 năm',
    lastActionDate: '2024-01-17T14:20:00Z',
    emailSent: true
  },
  {
    id: '4',
    fullName: 'Phạm Thị D',
    email: 'phamthid@email.com',
    phone: '0901234570',
    position: 'Marketing Specialist',
    status: 'REJECT',
    appliedDate: '2024-01-10',
    location: 'TP. Hồ Chí Minh',
    experience: '1 năm',
    lastActionDate: '2024-01-13T09:15:00Z',
    emailSent: true
  }
];

export default function Dashboard() {
  const [candidates, setCandidates] = useState<Candidate[]>(mockCandidates);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewCandidate, setViewCandidate] = useState<Candidate | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const { toast } = useToast();

  const filteredCandidates = candidates.filter(candidate =>
    candidate.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    candidate.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    candidate.position.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: candidates.length,
    pending: candidates.filter(c => c.status === 'PENDING').length,
    interview: candidates.filter(c => c.status === 'INTERVIEW').length,
    accepted: candidates.filter(c => c.status === 'ACCEPT').length,
    rejected: candidates.filter(c => c.status === 'REJECT').length,
    emailsSent: candidates.filter(c => c.emailSent).length
  };

  const handleEditCandidate = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setDialogOpen(true);
  };

  const handleViewCandidate = (candidate: Candidate) => {
    setViewCandidate(candidate);
    setViewDialogOpen(true);
  };

  const handleUpdateCandidate = async (candidateId: string, updates: any) => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setCandidates(prev => prev.map(candidate => 
      candidate.id === candidateId 
        ? { 
            ...candidate, 
            ...updates, 
            emailSent: true,
            lastActionDate: new Date().toISOString()
          }
        : candidate
    ));
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div 
        className="relative h-64 bg-gradient-to-r from-primary to-accent overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(rgba(33, 150, 243, 0.8), rgba(0, 188, 212, 0.8)), url(${heroImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-primary/90 to-accent/90" />
        <div className="relative container mx-auto px-6 py-16">
          <h1 className="text-4xl font-bold text-white mb-4">
            HR Automation Dashboard
          </h1>
          <p className="text-xl text-white/90 mb-6">
            Quản lý ứng viên và tự động hóa quy trình gửi email
          </p>
          <div className="flex space-x-4">
            <Button variant="secondary" className="bg-white/20 text-white border-white/30 hover:bg-white/30">
              <Plus className="mr-2 h-4 w-4" />
              Thêm ứng viên
            </Button>
            <Button variant="outline" className="border-white/30 text-white hover:bg-white/10">
              <Download className="mr-2 h-4 w-4" />
              Xuất báo cáo
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-card to-secondary/20">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-xs text-muted-foreground">Tổng ứng viên</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-card to-status-pending/10">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-status-pending" />
                <div>
                  <p className="text-2xl font-bold">{stats.pending}</p>
                  <p className="text-xs text-muted-foreground">Chờ xử lý</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-card to-warning/10">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <AlertCircle className="h-5 w-5 text-warning" />
                <div>
                  <p className="text-2xl font-bold">{stats.interview}</p>
                  <p className="text-xs text-muted-foreground">Phỏng vấn</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-card to-success/10">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-success" />
                <div>
                  <p className="text-2xl font-bold">{stats.accepted}</p>
                  <p className="text-xs text-muted-foreground">Chấp nhận</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-card to-destructive/10">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <XCircle className="h-5 w-5 text-destructive" />
                <div>
                  <p className="text-2xl font-bold">{stats.rejected}</p>
                  <p className="text-xs text-muted-foreground">Từ chối</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-card to-info/10">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Mail className="h-5 w-5 text-info" />
                <div>
                  <p className="text-2xl font-bold">{stats.emailsSent}</p>
                  <p className="text-xs text-muted-foreground">Email đã gửi</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="candidates" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="candidates">Ứng viên</TabsTrigger>
            <TabsTrigger value="workflow">Workflow</TabsTrigger>
            <TabsTrigger value="emails">Email Logs</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
          </TabsList>

          <TabsContent value="candidates" className="space-y-6">
            {/* Search and Filter */}
            <Card>
              <CardHeader>
                <CardTitle>Danh sách ứng viên</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm ứng viên..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                  <Button variant="outline">
                    <Filter className="mr-2 h-4 w-4" />
                    Lọc
                  </Button>
                </div>

                {/* Candidates Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCandidates.map((candidate) => (
                    <CandidateCard
                      key={candidate.id}
                      candidate={candidate}
                      onEdit={handleEditCandidate}
                      onView={handleViewCandidate}
                    />
                  ))}
                </div>

                {filteredCandidates.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Không tìm thấy ứng viên nào</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="workflow">
            <WorkflowVisualization />
          </TabsContent>

          <TabsContent value="emails">
            <EmailLogsTable />
          </TabsContent>

          <TabsContent value="templates">
            <Card>
              <CardHeader>
                <CardTitle>Email Templates</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Quản lý các template email sẽ được triển khai trong phiên bản tiếp theo.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <StatusUpdateDialog
        candidate={selectedCandidate}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onUpdate={handleUpdateCandidate}
      />
    </div>
  );
}