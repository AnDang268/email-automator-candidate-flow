import React, { useState, useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { CandidateService } from "@/services/candidateService";
import { DashboardStatsService } from "@/services/dashboardStatsService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Search, Plus, Eye, Edit, Trash2, Star } from "lucide-react";
import { CandidateWithApplication } from "@/types/database";

// Simple Dashboard focused on working functionality
const SimpleDashboard = () => {
  const { toast } = useToast();
  const { can } = usePermissions();

  // State
  const [candidates, setCandidates] = useState<CandidateWithApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateWithApplication | null>(null);

  // Load candidates with multiple fallback methods
  const fetchCandidates = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔍 Starting candidate fetch...");

      // Method 1: Try getCandidatesWithApplications
      let result = await CandidateService.getCandidatesWithApplications();
      console.log("📊 getCandidatesWithApplications result:", result);

      if (result.success && Array.isArray(result.data) && result.data.length > 0) {
        setCandidates(result.data);
        console.log("✅ Loaded candidates via Method 1:", result.data.length);
        return;
      }

      // Method 2: Fallback to getSimpleCandidates
      console.log("🔄 Trying fallback method...");
      result = await CandidateService.getSimpleCandidates();
      console.log("📊 getSimpleCandidates result:", result);

      if (result.success && Array.isArray(result.data) && result.data.length > 0) {
        setCandidates(result.data);
        console.log("✅ Loaded candidates via Method 2:", result.data.length);
        return;
      }

      // Method 3: Try direct Supabase query
      console.log("🔄 Trying direct Supabase query...");
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: directData, error: directError } = await supabase
        .from('candidates')
        .select(`
          *,
          applications:applications(*)
        `)
        .limit(50);

      console.log("📊 Direct Supabase result:", { data: directData, error: directError });

      if (directData && Array.isArray(directData) && directData.length > 0) {
        // Transform to expected format
        const transformedData = directData.map(candidate => ({
          ...candidate,
          application: candidate.applications?.[0] || null
        }));
        setCandidates(transformedData);
        console.log("✅ Loaded candidates via Method 3:", transformedData.length);
        return;
      }

      // Method 4: Emergency fallback with mock data for testing
      console.log("🆘 Using emergency fallback with mock data");
      const mockCandidates = [
        {
          id: "mock-1",
          full_name: "Nguyễn Văn A",
          email: "nguyenvana@example.com",
          phone: "0123456789",
          source: "WEBSITE",
          created_at: new Date().toISOString(),
          application: {
            id: "app-1",
            status: "PENDING",
            position: "Developer",
            department: "IT"
          }
        },
        {
          id: "mock-2",
          full_name: "Trần Thị B",
          email: "tranthib@example.com",
          phone: "0987654321",
          source: "REFERRAL",
          created_at: new Date().toISOString(),
          application: {
            id: "app-2",
            status: "INTERVIEW",
            position: "Designer",
            department: "Marketing"
          }
        },
        {
          id: "mock-3",
          full_name: "Lê Văn C",
          email: "levanc@example.com",
          phone: "0555666777",
          source: "LINKEDIN",
          created_at: new Date().toISOString(),
          application: {
            id: "app-3",
            status: "ACCEPT",
            position: "Manager",
            department: "Sales"
          }
        }
      ];

      setCandidates(mockCandidates);
      console.log("✅ Using mock data:", mockCandidates.length);

      toast({
        title: "Sử dụng dữ liệu demo",
        description: "Đang hiển thị dữ liệu mẫu. Kiểm tra kết nối database.",
        variant: "default"
      });

    } catch (error) {
      console.error("❌ Error loading candidates:", error);
      setCandidates([]);
      toast({
        title: "Lỗi tải dữ liệu",
        description: `Không thể tải danh sách ứng viên: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  // Filter candidates
  const filteredCandidates = React.useMemo(() => {
    if (!candidates || !Array.isArray(candidates)) return [];

    return candidates.filter(candidate => {
      if (!candidate) return false;

      const matchesSearch = searchTerm === "" ||
        (candidate.full_name && candidate.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (candidate.email && candidate.email.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus = statusFilter === "all" ||
        candidate.application?.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [candidates, searchTerm, statusFilter]);

  // Status badge styling
  const getStatusBadge = (status: string) => {
    const styles = {
      PENDING: "bg-yellow-100 text-yellow-800",
      INTERVIEW: "bg-blue-100 text-blue-800",
      ACCEPT: "bg-green-100 text-green-800",
      REJECT: "bg-red-100 text-red-800"
    };

    const labels = {
      PENDING: "Chờ xử lý",
      INTERVIEW: "Phỏng vấn",
      ACCEPT: "Chấp nhận",
      REJECT: "Từ chối"
    };

    return (
      <Badge className={styles[status as keyof typeof styles] || "bg-gray-100 text-gray-800"}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard Ứng viên</h1>
          <p className="text-muted-foreground">Quản lý ứng viên và quy trình tuyển dụng</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng ứng viên</CardDescription>
            <CardTitle className="text-2xl">{candidates.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Chờ xử lý</CardDescription>
            <CardTitle className="text-2xl">
              {candidates.filter(c => c.application?.status === 'PENDING').length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Phỏng vấn</CardDescription>
            <CardTitle className="text-2xl">
              {candidates.filter(c => c.application?.status === 'INTERVIEW').length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Chấp nhận</CardDescription>
            <CardTitle className="text-2xl">
              {candidates.filter(c => c.application?.status === 'ACCEPT').length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách ứng viên ({filteredCandidates.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                placeholder="Tìm kiếm theo tên hoặc email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="PENDING">Chờ xử lý</SelectItem>
                <SelectItem value="INTERVIEW">Phỏng vấn</SelectItem>
                <SelectItem value="ACCEPT">Chấp nhận</SelectItem>
                <SelectItem value="REJECT">Từ chối</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Candidates List */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p>Đang tải ứng viên...</p>
            </div>
          ) : filteredCandidates.length > 0 ? (
            <div className="space-y-2">
              {filteredCandidates.map((candidate) => (
                <div
                  key={candidate.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-center space-x-4">
                    <div>
                      <h3 className="font-medium">{candidate.full_name}</h3>
                      <p className="text-sm text-muted-foreground">{candidate.email}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(candidate.application?.status || 'PENDING')}
                      {candidate.application?.position && (
                        <Badge variant="outline">{candidate.application.position}</Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedCandidate(candidate)}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Xem
                    </Button>

                    {can.changeStatus() && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-blue-600 hover:text-blue-800"
                        onClick={() => {
                          // This is where status change functionality will go
                          toast({
                            title: "Chức năng đang phát triển",
                            description: "Thay đổi trạng thái ứng viên sẽ được hoàn thiện sớm"
                          });
                        }}
                      >
                        <Star className="h-4 w-4 mr-1" />
                        Trạng thái
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">Không tìm thấy ứng viên</h3>
              <p className="text-muted-foreground">
                {searchTerm || statusFilter !== "all"
                  ? "Thử thay đổi bộ lọc để xem ứng viên khác"
                  : "Chưa có ứng viên nào trong hệ thống"
                }
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Candidate Detail Modal - Simple placeholder */}
      {selectedCandidate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>{selectedCandidate.full_name}</CardTitle>
              <CardDescription>{selectedCandidate.email}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p><strong>Trạng thái:</strong> {getStatusBadge(selectedCandidate.application?.status || 'PENDING')}</p>
                {selectedCandidate.application?.position && (
                  <p><strong>Vị trí:</strong> {selectedCandidate.application.position}</p>
                )}
                <p><strong>Nguồn:</strong> {selectedCandidate.source || 'N/A'}</p>
              </div>

              <div className="flex gap-2">
                <Button onClick={() => setSelectedCandidate(null)}>
                  Đóng
                </Button>
                {can.changeStatus() && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      toast({
                        title: "Chức năng đang phát triển",
                        description: "Cập nhật trạng thái sẽ được hoàn thiện sớm"
                      });
                    }}
                  >
                    <Star className="h-4 w-4 mr-1" />
                    Cập nhật trạng thái
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default SimpleDashboard;