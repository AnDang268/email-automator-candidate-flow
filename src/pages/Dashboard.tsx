import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Users, Clock, CheckCircle, XCircle, TrendingUp, Filter, Loader2, Upload, Download, Plus, LogOut } from "lucide-react";
import { CandidateCard } from "@/components/CandidateCard";
import { WorkflowVisualization } from "@/components/WorkflowVisualization";
import { EmailLogsTable } from "@/components/EmailLogsTable";
import { StatusUpdateDialog } from "@/components/StatusUpdateDialog";
import { EditCandidateDialog } from "@/components/EditCandidateDialog";
import { ImportCandidatesDialog } from "@/components/ImportCandidatesDialog";
import { ExportCandidatesDialog } from "@/components/ExportCandidatesDialog";
import { LoginPage } from "@/components/LoginPage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CandidateWithApplication } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { SupabaseDebug } from "@/utils/debugSupabase";

function Dashboard() {
  const { user, loading: authLoading, isAuthenticated, signOut } = useAuth();
  const [candidates, setCandidates] = useState<CandidateWithApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateWithApplication | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [editCandidateDialogOpen, setEditCandidateDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const { toast } = useToast();

  // Debug Supabase connection on component mount
  useEffect(() => {
    if (isAuthenticated) {
      SupabaseDebug.testConnection();
    }
  }, [isAuthenticated]);

  const handleSignOut = async () => {
    try {
      await signOut();
      toast({
        title: "Đăng xuất thành công",
        description: "Bạn đã được đăng xuất khỏi hệ thống.",
      });
    } catch (error) {
      console.error('Sign out error:', error);
      toast({
        title: "Lỗi đăng xuất",
        description: "Không thể đăng xuất. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  // Fetch candidates from Supabase
  const fetchCandidates = async () => {
    setLoading(true);
    try {
      console.log('📊 Starting to fetch candidates...');
      SupabaseDebug.logAuthState();
      
      if (searchTerm.trim()) {
        console.log('🔍 Searching candidates with term:', searchTerm);
        const searchResults = await CandidateService.searchCandidates(searchTerm);
        setCandidates(searchResults);
        console.log('✅ Search completed, found:', searchResults.length);
      } else if (selectedStatus !== 'all') {
        console.log('🔍 Filtering candidates by status:', selectedStatus);
        const statusResults = await CandidateService.getCandidatesByStatus(selectedStatus);
        setCandidates(statusResults);
        console.log('✅ Filter completed, found:', statusResults.length);
      } else {
        console.log('📊 Fetching all candidates...');
        const allCandidates = await CandidateService.getCandidatesWithApplications();
        setCandidates(allCandidates);
        console.log('✅ Fetch completed, found:', allCandidates.length);
      }
    } catch (error: unknown) {
      console.error('❌ Error fetching candidates:', error);
      
      // Enhanced error handling with specific messages
      let errorMessage = "Không thể tải danh sách ứng viên.";
      let errorDescription = "Vui lòng thử lại.";
      
      if (error instanceof Error) {
        if (error.message?.includes('not authenticated')) {
          errorMessage = "Lỗi xác thực";
          errorDescription = "Bạn cần đăng nhập để truy cập dữ liệu.";
        } else if (error.message?.includes('RLS')) {
          errorMessage = "Lỗi bảo mật dữ liệu";
          errorDescription = "Không có quyền truy cập bảng dữ liệu.";
        } else {
          errorDescription = error.message;
        }
      }
      
      toast({
        title: errorMessage,
        description: errorDescription,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchCandidates();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    
    const debounceTimer = setTimeout(() => {
      fetchCandidates();
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, selectedStatus, isAuthenticated]);

  // Show login page if not authenticated
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span>Đang kiểm tra đăng nhập...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  // Calculate statistics
  const stats = {
    total: candidates.length,
    pending: candidates.filter(c => c.application?.status === 'PENDING').length,
    interview: candidates.filter(c => c.application?.status === 'INTERVIEW').length,
    accepted: candidates.filter(c => c.application?.status === 'ACCEPT').length,
    rejected: candidates.filter(c => c.application?.status === 'REJECT').length,
  };

  const handleEditStatus = (candidate: CandidateWithApplication) => {
    setSelectedCandidate(candidate);
    setStatusDialogOpen(true);
  };

  const handleEditCandidate = (candidate: CandidateWithApplication) => {
    setSelectedCandidate(candidate);
    setEditCandidateDialogOpen(true);
  };

  const handleViewCandidate = (candidate: CandidateWithApplication) => {
    setSelectedCandidate(candidate);
    setViewDialogOpen(true);
  };

  const handleRefresh = () => {
    fetchCandidates();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-primary to-accent text-white py-16">
        <div className="container mx-auto px-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-4xl font-bold mb-4">HR Automation Dashboard</h1>
              <p className="text-xl opacity-90 mb-6">
                Quản lý ứng viên và tự động hóa quy trình tuyển dụng
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm opacity-75">
                Xin chào, {user?.email}
              </span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleSignOut}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Đăng xuất
              </Button>
            </div>
          </div>
          <div className="flex gap-4">
            <Button 
              variant="outline" 
              onClick={() => setIsImportDialogOpen(true)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Upload className="mr-2 h-4 w-4" />
              Import ứng viên
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setIsExportDialogOpen(true)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Download className="mr-2 h-4 w-4" />
              Export báo cáo
            </Button>
            <Button 
              variant="secondary"
              onClick={() => {
                setSelectedCandidate({} as CandidateWithApplication);
                setEditCandidateDialogOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Thêm ứng viên mới
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-sm text-muted-foreground">Tổng ứng viên</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.pending}</p>
                  <p className="text-sm text-muted-foreground">Chờ xử lý</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <TrendingUp className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.interview}</p>
                  <p className="text-sm text-muted-foreground">Phỏng vấn</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.accepted}</p>
                  <p className="text-sm text-muted-foreground">Chấp nhận</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <XCircle className="h-8 w-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{stats.rejected}</p>
                  <p className="text-sm text-muted-foreground">Từ chối</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="candidates" className="space-y-6">
          <TabsList>
            <TabsTrigger value="candidates">Ứng viên</TabsTrigger>
            <TabsTrigger value="workflow">Workflow</TabsTrigger>
            <TabsTrigger value="emails">Email Logs</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
          </TabsList>

          <TabsContent value="candidates" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Danh sách ứng viên</CardTitle>
                <CardDescription>
                  Quản lý và theo dõi tiến trình của các ứng viên
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Search and Filter */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm theo tên, email hoặc vị trí..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="w-full md:w-[200px]">
                      <SelectValue placeholder="Lọc theo trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả trạng thái</SelectItem>
                      <SelectItem value="PENDING">Chờ xử lý</SelectItem>
                      <SelectItem value="INTERVIEW">Phỏng vấn</SelectItem>
                      <SelectItem value="ACCEPT">Chấp nhận</SelectItem>
                      <SelectItem value="REJECT">Từ chối</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button onClick={handleRefresh} variant="outline">
                    <Filter className="h-4 w-4 mr-2" />
                    Làm mới
                  </Button>
                </div>

                {/* Candidates List */}
                {loading ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <span className="ml-2">Đang tải dữ liệu...</span>
                  </div>
                ) : candidates.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">Không tìm thấy ứng viên nào.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {candidates.map((candidate) => (
                      <CandidateCard
                        key={candidate.id}
                        candidate={candidate}
                        onEdit={handleEditStatus}
                        onView={handleViewCandidate}
                        onEditCandidate={handleEditCandidate}
                      />
                    ))}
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
                <CardDescription>
                  Quản lý các mẫu email tự động
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Tính năng quản lý email templates sẽ được phát triển trong phiên bản tiếp theo.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Status Update Dialog */}
      <StatusUpdateDialog
        candidate={selectedCandidate}
        open={statusDialogOpen}
        onOpenChange={setStatusDialogOpen}
        onUpdate={handleRefresh}
      />

      {/* Import Dialog */}
      <ImportCandidatesDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onImportComplete={fetchCandidates}
      />

      {/* Export Dialog */}
      <ExportCandidatesDialog
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        candidates={candidates}
        selectedCandidates={selectedCandidates}
      />

      {/* Edit Candidate Dialog */}
      <EditCandidateDialog
        candidate={selectedCandidate}
        open={editCandidateDialogOpen}
        onOpenChange={setEditCandidateDialogOpen}
        onUpdate={handleRefresh}
      />

      {/* View Candidate Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Chi tiết ứng viên</DialogTitle>
            <DialogDescription>
              Thông tin chi tiết về ứng viên
            </DialogDescription>
          </DialogHeader>
          
          {selectedCandidate && (
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <span className="font-medium">Họ tên:</span>
                <span>{selectedCandidate.full_name}</span>
              </div>
              
              <div className="grid gap-2">
                <span className="font-medium">Email:</span>
                <span>{selectedCandidate.email}</span>
              </div>
              
              {selectedCandidate.phone && (
                <div className="grid gap-2">
                  <span className="font-medium">Số điện thoại:</span>
                  <span>{selectedCandidate.phone}</span>
                </div>
              )}
              
              {selectedCandidate.linkedin_url && (
                <div className="grid gap-2">
                  <span className="font-medium">LinkedIn:</span>
                  <a href={selectedCandidate.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    {selectedCandidate.linkedin_url}
                  </a>
                </div>
              )}
              
              {selectedCandidate.cv_url && (
                <div className="grid gap-2">
                  <span className="font-medium">CV:</span>
                  <a href={selectedCandidate.cv_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    Xem CV
                  </a>
                </div>
              )}
              
              <div className="grid gap-2">
                <span className="font-medium">Vị trí ứng tuyển:</span>
                <span>{selectedCandidate.application?.position || 'Chưa xác định'}</span>
              </div>
              
              <div className="grid gap-2">
                <span className="font-medium">Phòng ban:</span>
                <span>{selectedCandidate.application?.department || 'Chưa xác định'}</span>
              </div>
              
              <div className="grid gap-2">
                <span className="font-medium">Trạng thái:</span>
                <Badge variant={
                  selectedCandidate.application?.status === 'PENDING' ? 'secondary' :
                  selectedCandidate.application?.status === 'INTERVIEW' ? 'outline' :
                  selectedCandidate.application?.status === 'ACCEPT' ? 'default' : 'destructive'
                }>
                  {selectedCandidate.application?.status === 'PENDING' ? 'Chờ xử lý' :
                   selectedCandidate.application?.status === 'INTERVIEW' ? 'Phỏng vấn' :
                   selectedCandidate.application?.status === 'ACCEPT' ? 'Chấp nhận' : 'Từ chối'}
                </Badge>
              </div>
              
              <div className="grid gap-2">
                <span className="font-medium">Ngày ứng tuyển:</span>
                <span>{new Date(selectedCandidate.application?.applied_date || selectedCandidate.created_at).toLocaleDateString('vi-VN')}</span>
              </div>
              
              <div className="grid gap-2">
                <span className="font-medium">Nguồn ứng tuyển:</span>
                <span>{selectedCandidate.source || 'Website'}</span>
              </div>

              {selectedCandidate.application?.notes && (
                <div className="grid gap-2">
                  <span className="font-medium">Ghi chú:</span>
                  <span>{selectedCandidate.application.notes}</span>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Dashboard;