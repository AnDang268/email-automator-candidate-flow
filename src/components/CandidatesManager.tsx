/**
 * 👥 Candidates Manager - Complete CRUD Management
 * 
 * Full CRUD operations for candidate management with enhanced features
 */

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Users,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Calendar,
  MapPin,
  FileText,
  Star,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { StatusUpdateDialog } from "@/components/StatusUpdateDialog";
import { CandidateWithApplication } from "@/types/database";

interface Candidate {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  position_applied?: string;
  experience_years?: number;
  education_level?: string;
  location?: string;
  salary_expectation?: number;
  interview_date?: string;
  notes?: string;
  resume_url?: string;
  skills?: string[];
  source_id?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  applications?: {
    id: string;
    status: 'PENDING' | 'INTERVIEW' | 'ACCEPT' | 'REJECT';
    position?: string;
    department?: string;
    hr_handler?: string;
    interviewer?: string;
    interview_date?: string;
    interview_location?: string;
    interview_type?: string;
    salary_offer?: number;
    start_date?: string;
    decision_reason?: string;
    notes?: string;
    priority?: string;
  }[]; // Applications from Supabase join
}

type FormData = Omit<Candidate, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'applications'>;

const defaultFormData: FormData = {
  full_name: '',
  email: '',
  phone: '',
  position_applied: '',
  experience_years: 0,
  education_level: '',
  location: '',
  salary_expectation: 0,
  interview_date: '',
  notes: '',
  resume_url: '',
  skills: [],
  source_id: '',
};

const statusOptions = [
  { value: 'PENDING', label: 'Chờ xử lý', color: 'bg-yellow-100 text-yellow-800', icon: '⏳' },
  { value: 'INTERVIEW', label: 'Phỏng vấn', color: 'bg-blue-100 text-blue-800', icon: '🎯' },
  { value: 'ACCEPT', label: 'Chấp nhận', color: 'bg-green-100 text-green-800', icon: '✅' },
  { value: 'REJECT', label: 'Từ chối', color: 'bg-red-100 text-red-800', icon: '❌' },
];

const educationLevels = [
  'Trung học phổ thông',
  'Cao đẳng',
  'Đại học',
  'Thạc sĩ',
  'Tiến sĩ',
  'Khác'
];

export const CandidatesManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // State
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [sources, setSources] = useState<{ id: string; name: string; }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);
  const [statusUpdateDialogOpen, setStatusUpdateDialogOpen] = useState(false);
  const [selectedCandidateForStatus, setSelectedCandidateForStatus] = useState<Candidate | null>(null);

  // Handle status update
  const handleStatusUpdate = (candidate: Candidate) => {
    // Convert local Candidate to CandidateWithApplication format
    const candidateWithApplication: CandidateWithApplication = {
      ...candidate,
      application: candidate.applications?.[0] // Get first application if exists
    };
    setSelectedCandidateForStatus(candidateWithApplication as Candidate);
    setStatusUpdateDialogOpen(true);
  };

  // Load candidates
  const loadCandidates = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('candidates')
        .select(`
          *,
          candidate_sources!left(id, name),
          applications!left(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCandidates(data || []);
    } catch (error) {
      console.error('Error loading candidates:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách ứng viên",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Load candidate sources
  const loadSources = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('candidate_sources')
        .select('id, name')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setSources(data || []);
    } catch (error) {
      console.error('Error loading candidate sources:', error);
    }
  }, []);

  useEffect(() => {
    loadCandidates();
    loadSources();
  }, [loadCandidates, loadSources]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);
      
      const candidateData = {
        ...formData,
        skills: Array.isArray(formData.skills) ? formData.skills : 
                formData.skills ? formData.skills.toString().split(',').map(s => s.trim()) : [],
        salary_expectation: formData.salary_expectation ? Number(formData.salary_expectation) : null,
        experience_years: formData.experience_years ? Number(formData.experience_years) : null,
        interview_date: formData.interview_date || null,
        updated_at: new Date().toISOString(),
      };

      if (editingCandidate) {
        // Update existing candidate
        const { error } = await supabase
          .from('candidates')
          .update(candidateData)
          .eq('id', editingCandidate.id);

        if (error) throw error;

        toast({
          title: "Cập nhật thành công",
          description: "Thông tin ứng viên đã được cập nhật",
        });
      } else {
        // Create new candidate
        const { error } = await supabase
          .from('candidates')
          .insert([{
            ...candidateData,
            created_by: user.id,
            created_at: new Date().toISOString(),
          }]);

        if (error) throw error;

        toast({
          title: "Tạo thành công",
          description: "Ứng viên mới đã được tạo",
        });
      }

      await loadCandidates();
      handleCloseDialog();
    } catch (error) {
      console.error('Error saving candidate:', error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description: "Không thể lưu thông tin ứng viên",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async (candidateId: string) => {
    try {
      const { error } = await supabase
        .from('candidates')
        .delete()
        .eq('id', candidateId);

      if (error) throw error;

      toast({
        title: "Xóa thành công",
        description: "Ứng viên đã được xóa",
      });

      await loadCandidates();
    } catch (error) {
      console.error('Error deleting candidate:', error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa ứng viên",
        variant: "destructive"
      });
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (candidate?: Candidate) => {
    if (candidate) {
      setEditingCandidate(candidate);
      setFormData({
        full_name: candidate.full_name,
        email: candidate.email || '',
        phone: candidate.phone || '',
        position_applied: candidate.position_applied || '',
        experience_years: candidate.experience_years || 0,
        education_level: candidate.education_level || '',
        location: candidate.location || '',
        salary_expectation: candidate.salary_expectation || 0,
        interview_date: candidate.interview_date || '',
        notes: candidate.notes || '',
        resume_url: candidate.resume_url || '',
        skills: candidate.skills || [],
        source_id: candidate.source_id || '',
      });
    } else {
      setEditingCandidate(null);
      setFormData(defaultFormData);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingCandidate(null);
    setFormData(defaultFormData);
  };

  // Get candidate status from latest application
  const getCandidateStatus = (candidate: Candidate): string => {
    if (!candidate.applications || candidate.applications.length === 0) {
      return 'PENDING';
    }
    // Get the latest application status
    return candidate.applications[0]?.status || 'PENDING';
  };

  // Filter candidates
  const filteredCandidates = candidates.filter(candidate => {
    const matchesSearch =
      candidate.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      candidate.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      candidate.position_applied?.toLowerCase().includes(searchTerm.toLowerCase());

    const candidateStatus = getCandidateStatus(candidate);
    const matchesStatus = statusFilter === 'all' || candidateStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Get status info
  const getStatusInfo = (status: string) => {
    return statusOptions.find(opt => opt.value === status) || statusOptions[0];
  };

  // Get statistics
  const stats = {
    total: candidates.length,
    pending: candidates.filter(c => getCandidateStatus(c) === 'PENDING').length,
    interview: candidates.filter(c => getCandidateStatus(c) === 'INTERVIEW').length,
    accepted: candidates.filter(c => getCandidateStatus(c) === 'ACCEPT').length,
    rejected: candidates.filter(c => getCandidateStatus(c) === 'REJECT').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">👥 Quản Lý Ứng Viên</h2>
          <p className="text-muted-foreground">
            Quản lý hồ sơ và tình trạng ứng viên
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => loadCandidates()}
            variant="outline"
            size="sm"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Thêm Ứng Viên
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Tổng số</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <div className="text-sm text-muted-foreground">Chờ xử lý</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.interview}</div>
              <div className="text-sm text-muted-foreground">Phỏng vấn</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.accepted}</div>
              <div className="text-sm text-muted-foreground">Chấp nhận</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
              <div className="text-sm text-muted-foreground">Từ chối</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm ứng viên..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background"
                aria-label="Lọc theo trạng thái"
              >
                <option value="all">Tất cả trạng thái</option>
                {statusOptions.map(status => (
                  <option key={status.value} value={status.value}>
                    {status.icon} {status.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Candidates Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh Sách Ứng Viên</CardTitle>
          <CardDescription>
            {filteredCandidates.length} ứng viên được tìm thấy
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Vị trí</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Kinh nghiệm</TableHead>
                  <TableHead>Liên hệ</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCandidates.map((candidate) => {
                  const candidateStatus = getCandidateStatus(candidate);
                  const statusInfo = getStatusInfo(candidateStatus);
                  return (
                    <TableRow key={candidate.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{candidate.full_name}</div>
                          {candidate.education_level && (
                            <div className="text-xs text-muted-foreground">
                              {candidate.education_level}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <div className="truncate">{candidate.position_applied || '-'}</div>
                          {candidate.location && (
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {candidate.location}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusInfo.color}>
                          {statusInfo.icon} {statusInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {candidate.experience_years ? `${candidate.experience_years} năm` : '-'}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {candidate.email && (
                            <div className="text-xs flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {candidate.email}
                            </div>
                          )}
                          {candidate.phone && (
                            <div className="text-xs flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {candidate.phone}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {new Date(candidate.created_at).toLocaleDateString('vi-VN')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusUpdate(candidate)}
                            title="Cập nhật trạng thái & Gửi Email"
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <Star className="h-4 w-4 mr-1" />
                            Trạng thái
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenDialog(candidate)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Bạn có chắc chắn muốn xóa ứng viên "{candidate.full_name}"?
                                  Hành động này không thể hoàn tác.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Hủy</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(candidate.id)}
                                >
                                  Xóa
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            
            {filteredCandidates.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Không tìm thấy ứng viên nào</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCandidate ? 'Sửa Ứng Viên' : 'Thêm Ứng Viên'}
            </DialogTitle>
            <DialogDescription>
              {editingCandidate 
                ? 'Cập nhật thông tin ứng viên' 
                : 'Tạo hồ sơ ứng viên mới'
              }
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic">Thông tin cơ bản</TabsTrigger>
                <TabsTrigger value="details">Chi tiết</TabsTrigger>
                <TabsTrigger value="notes">Ghi chú & File</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="full_name">Họ và tên *</Label>
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="position_applied">Vị trí ứng tuyển</Label>
                    <Input
                      id="position_applied"
                      value={formData.position_applied}
                      onChange={(e) => setFormData(prev => ({ ...prev, position_applied: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Số điện thoại</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>


                  <div>
                    <Label htmlFor="source_id">Nguồn ứng viên</Label>
                    <select
                      id="source_id"
                      value={formData.source_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, source_id: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-md"
                      aria-label="Chọn nguồn ứng viên"
                    >
                      <option value="">Chọn nguồn...</option>
                      {sources.map(source => (
                        <option key={source.id} value={source.id}>
                          {source.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="experience_years">Số năm kinh nghiệm</Label>
                    <Input
                      id="experience_years"
                      type="number"
                      min="0"
                      max="50"
                      value={formData.experience_years}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        experience_years: parseInt(e.target.value) || 0 
                      }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="education_level">Trình độ học vấn</Label>
                    <select
                      id="education_level"
                      value={formData.education_level}
                      onChange={(e) => setFormData(prev => ({ ...prev, education_level: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-md"
                      aria-label="Chọn trình độ học vấn"
                    >
                      <option value="">Chọn trình độ...</option>
                      {educationLevels.map(level => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="location">Địa điểm</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="salary_expectation">Mức lương mong muốn (VND)</Label>
                    <Input
                      id="salary_expectation"
                      type="number"
                      min="0"
                      value={formData.salary_expectation}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        salary_expectation: parseInt(e.target.value) || 0 
                      }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="interview_date">Ngày phỏng vấn</Label>
                    <Input
                      id="interview_date"
                      type="datetime-local"
                      value={formData.interview_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, interview_date: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="skills">Kỹ năng (phân cách bằng dấu phẩy)</Label>
                    <Input
                      id="skills"
                      value={Array.isArray(formData.skills) ? formData.skills.join(', ') : formData.skills}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        skills: e.target.value.split(',').map(s => s.trim()) 
                      }))}
                      placeholder="React, TypeScript, Node.js..."
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="notes" className="space-y-4">
                <div>
                  <Label htmlFor="resume_url">Link CV/Resume</Label>
                  <Input
                    id="resume_url"
                    type="url"
                    value={formData.resume_url}
                    onChange={(e) => setFormData(prev => ({ ...prev, resume_url: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Ghi chú</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    rows={6}
                    placeholder="Ghi chú về ứng viên, kết quả phỏng vấn, đánh giá..."
                  />
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                <X className="h-4 w-4 mr-2" />
                Hủy
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingCandidate ? 'Cập nhật' : 'Tạo mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Status Update Dialog */}
      <StatusUpdateDialog
        candidate={selectedCandidateForStatus as CandidateWithApplication | null}
        open={statusUpdateDialogOpen}
        onOpenChange={setStatusUpdateDialogOpen}
        onUpdate={loadCandidates}
      />
    </div>
  );
};