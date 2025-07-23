import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Users, Clock, CheckCircle, XCircle, TrendingUp, Filter, Loader2, Upload, Download, Plus, CalendarIcon, X, LogOut, Settings } from "lucide-react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CandidateCard } from "@/components/CandidateCard";
import { WorkflowVisualization } from "@/components/WorkflowVisualization";
import { EmailLogsTable } from "@/components/EmailLogsTable";
import { StatusUpdateDialog } from "@/components/StatusUpdateDialog";
import { EditCandidateDialog } from "@/components/EditCandidateDialog";
import { ImportCandidatesDialog } from "@/components/ImportCandidatesDialog";
import { ExportCandidatesDialog } from "@/components/ExportCandidatesDialog";
import { AddCandidateDialog } from "@/components/AddCandidateDialog";
import { EmailTemplateManager } from "@/components/EmailTemplateManager";
import { EmailAutomationTest } from "@/components/EmailAutomationTest";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CandidateWithApplication } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { useToast } from "@/hooks/use-toast";

function Dashboard() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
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
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);
  const { toast } = useToast();

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: "Đăng xuất thành công",
      description: "Bạn đã đăng xuất khỏi hệ thống",
    });
  };

  // Fetch candidates from Supabase
  const fetchCandidates = async () => {
    setLoading(true);
    try {
      let allCandidates: CandidateWithApplication[] = [];
      
      if (searchTerm.trim()) {
        allCandidates = await CandidateService.searchCandidates(searchTerm);
      } else if (selectedStatus !== 'all') {
        allCandidates = await CandidateService.getCandidatesByStatus(selectedStatus);
      } else {
        allCandidates = await CandidateService.getCandidatesWithApplications();
      }

      // Apply date filtering
      let filteredCandidates = allCandidates;
      if (fromDate || toDate) {
        filteredCandidates = allCandidates.filter(candidate => {
          const candidateDate = new Date(candidate.application?.applied_date || candidate.created_at);
          
          let matchesDateRange = true;
          if (fromDate) {
            const fromDateStart = new Date(fromDate);
            fromDateStart.setHours(0, 0, 0, 0);
            matchesDateRange = matchesDateRange && candidateDate >= fromDateStart;
          }
          if (toDate) {
            const toDateEnd = new Date(toDate);
            toDateEnd.setHours(23, 59, 59, 999);
            matchesDateRange = matchesDateRange && candidateDate <= toDateEnd;
          }
          
          return matchesDateRange;
        });
      }

      setCandidates(filteredCandidates);
    } catch (error) {
      console.error('Error fetching candidates:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách ứng viên. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidates();
  }, []);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchCandidates();
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, selectedStatus, fromDate, toDate]);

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

  const clearDateFilters = () => {
    setFromDate(undefined);
    setToDate(undefined);
  };

  // Handle clicking on statistics cards
  const handleStatClick = (status: string) => {
    setSelectedStatus(status);
    setSearchTerm(''); // Clear search when filtering by status
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <div className="flex justify-between items-center p-6">
        <div className="flex items-center space-x-4">
          <img 
            src="/lovable-uploads/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png" 
            alt="Kiên Thành Tín Logo" 
            className="h-12 w-auto"
          />
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-muted-foreground">
            Xin chào, {profile?.full_name || user?.email}
          </span>
          {profile?.role === 'admin' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/users')}
            >
              <Settings className="h-4 w-4 mr-2" />
              Quản lý người dùng
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Đăng xuất
          </Button>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-primary to-accent text-white py-16">
        <div className="container mx-auto px-6">
          <p className="text-xl opacity-90 mb-6">
            Hệ thống quản lý ứng viên và tự động hóa quy trình tuyển dụng
          </p>
          <div className="flex gap-4">
            <Button 
              variant="outline" 
              onClick={() => setIsImportDialogOpen(true)}
              className="border-foreground/20 text-foreground hover:bg-foreground/10"
            >
              <Upload className="mr-2 h-4 w-4" />
              Import ứng viên
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setIsExportDialogOpen(true)}
              className="border-foreground/20 text-foreground hover:bg-foreground/10"
            >
              <Download className="mr-2 h-4 w-4" />
              Export báo cáo
            </Button>
            <Button 
              onClick={() => setShowAddDialog(true)}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="mr-2 h-4 w-4" />
              Thêm ứng viên
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-8">
          <Card 
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === 'all' && "ring-2 ring-primary bg-primary/5"
            )}
            onClick={() => handleStatClick('all')}
          >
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

          <Card 
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === 'PENDING' && "ring-2 ring-yellow-500 bg-yellow-50"
            )}
            onClick={() => handleStatClick('PENDING')}
          >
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

          <Card 
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === 'INTERVIEW' && "ring-2 ring-blue-500 bg-blue-50"
            )}
            onClick={() => handleStatClick('INTERVIEW')}
          >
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

          <Card 
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === 'ACCEPT' && "ring-2 ring-green-500 bg-green-50"
            )}
            onClick={() => handleStatClick('ACCEPT')}
          >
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

          <Card 
            className={cn(
              "cursor-pointer transition-all hover:shadow-lg",
              selectedStatus === 'REJECT' && "ring-2 ring-red-500 bg-red-50"
            )}
            onClick={() => handleStatClick('REJECT')}
          >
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
            <TabsTrigger value="automation">Email Test</TabsTrigger>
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
                <div className="flex flex-col gap-4 mb-6">
                  <div className="flex flex-col md:flex-row gap-4">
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

                  {/* Date range filters */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted-foreground">Lọc theo ngày ứng tuyển:</span>
                    
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "justify-start text-left font-normal",
                            !fromDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {fromDate ? format(fromDate, "dd/MM/yyyy") : "Từ ngày"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={fromDate}
                          onSelect={setFromDate}
                          initialFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>

                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "justify-start text-left font-normal",
                            !toDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {toDate ? format(toDate, "dd/MM/yyyy") : "Đến ngày"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={toDate}
                          onSelect={setToDate}
                          initialFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>

                    {(fromDate || toDate) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearDateFilters}
                        className="px-2"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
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
            <EmailTemplateManager />
          </TabsContent>

          <TabsContent value="automation">
            <EmailAutomationTest />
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

      {/* Add Candidate Dialog */}
      <AddCandidateDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={fetchCandidates}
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