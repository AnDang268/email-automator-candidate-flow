import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Search, UserPlus, Eye, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { CandidateDetailDialog } from "@/components/CandidateDetailDialog";
import { AddCandidateDialog } from "@/components/AddCandidateDialog";
import { DeleteCandidateDialog } from "@/components/DeleteCandidateDialog";
import { TalentPoolCandidate } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { useAuth } from "@/hooks/useAuth";

export default function TalentPool() {
  const [candidates, setCandidates] = useState<TalentPoolCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<TalentPoolCandidate | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { profile } = useAuth();

  // Check if user has permission to delete candidates
  const canDelete = profile?.role === 'admin' || profile?.role === 'hr_admin';

  useEffect(() => {
    fetchTalentPool();
  }, []);

  const fetchTalentPool = async () => {
    try {
      setLoading(true);
      
      // First, get all candidate IDs that have applications
      const { data: applicationsData } = await supabase
        .from('applications')
        .select('candidate_id');
      
      const appliedCandidateIds = applicationsData?.map(app => app.candidate_id) || [];
      
      // Then fetch candidates who don't have any applications
      let query = supabase
        .from('candidates')
        .select(`
          *,
          candidate_profiles (*)
        `);
      
      // If there are applied candidates, exclude them using NOT IN with proper array format
      if (appliedCandidateIds.length > 0) {
        query = query.not('id', 'in', `(${appliedCandidateIds.map(id => `"${id}"`).join(',')})`);
      }
      
      const { data: candidatesData, error: candidatesError } = await query;

      if (candidatesError) {
        console.error('Candidates query error:', candidatesError);
        throw candidatesError;
      }

      // Transform data to match TalentPoolCandidate interface
      const transformedData: TalentPoolCandidate[] = candidatesData?.map(candidate => ({
        ...candidate,
        candidate_profiles: candidate.candidate_profiles?.[0] || undefined
      })) || [];

      setCandidates(transformedData);
    } catch (error) {
      console.error('Error fetching talent pool:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách talent pool",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredCandidates = candidates.filter(candidate =>
    candidate.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    candidate.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleViewCandidate = (candidate: TalentPoolCandidate) => {
    setSelectedCandidate(candidate);
    setShowDetailDialog(true);
  };

  const handleCreateApplication = async (candidateId: string) => {
    // Navigate to dashboard with pre-filled candidate info to create application
    navigate(`/?candidate=${candidateId}&action=create-app`);
  };

  const handleDeleteCandidate = (candidate: TalentPoolCandidate) => {
    setSelectedCandidate(candidate);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteCandidate = async () => {
    if (!selectedCandidate) return;

    try {
      await CandidateService.deleteCandidate(selectedCandidate.id);
      toast({
        title: "Xóa thành công",
        description: `Đã xóa ứng viên ${selectedCandidate.full_name} và tất cả dữ liệu liên quan.`,
      });
      setDeleteDialogOpen(false);
      setSelectedCandidate(null);
      fetchTalentPool(); // Refresh list
    } catch (error) {
      console.error('Error deleting candidate:', error);
      toast({
        title: "Lỗi xóa ứng viên",
        description: "Không thể xóa ứng viên. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Talent Pool</h1>
          <p className="text-muted-foreground">
            Quản lý ứng viên tiềm năng chưa có đơn ứng tuyển
          </p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Thêm ứng viên
        </Button>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Tìm kiếm theo tên hoặc email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng ứng viên</CardDescription>
            <CardTitle className="text-2xl">{candidates.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Có profile đầy đủ</CardDescription>
            <CardTitle className="text-2xl">
              {candidates.filter(c => c.candidate_profiles).length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Chưa có profile</CardDescription>
            <CardTitle className="text-2xl">
              {candidates.filter(c => !c.candidate_profiles).length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Candidates Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-muted rounded-full"></div>
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredCandidates.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="text-muted-foreground">
              {searchTerm ? "Không tìm thấy ứng viên nào" : "Chưa có ứng viên trong talent pool"}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCandidates.map((candidate) => (
            <Card key={candidate.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-4 flex-1">
                    <Avatar>
                      <AvatarFallback>{getInitials(candidate.full_name)}</AvatarFallback>
                    </Avatar>
                    <div className="space-y-1 flex-1">
                      <h3 className="font-semibold">{candidate.full_name}</h3>
                      <p className="text-sm text-muted-foreground">{candidate.email}</p>
                      {candidate.phone && (
                        <p className="text-sm text-muted-foreground">{candidate.phone}</p>
                      )}
                      
                      <div className="flex flex-wrap gap-1 mt-2">
                        <Badge variant="secondary">{candidate.source || 'website'}</Badge>
                        {candidate.candidate_profiles ? (
                          <Badge variant="default">Có profile</Badge>
                        ) : (
                          <Badge variant="outline">Chưa có profile</Badge>
                        )}
                      </div>

                      {candidate.candidate_profiles && (
                        <div className="text-xs text-muted-foreground mt-2">
                          {candidate.candidate_profiles.experience_years && (
                            <div>Kinh nghiệm: {candidate.candidate_profiles.experience_years} năm</div>
                          )}
                          {candidate.candidate_profiles.preferred_location && (
                            <div>Địa điểm: {candidate.candidate_profiles.preferred_location}</div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleViewCandidate(candidate)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    Xem
                  </Button>
                  <Button 
                    size="sm"
                    onClick={() => handleCreateApplication(candidate.id)}
                  >
                    <UserPlus className="h-4 w-4 mr-1" />
                    Tạo đơn
                  </Button>
                  {canDelete && (
                    <Button 
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteCandidate(candidate)}
                      className="hover:bg-destructive hover:text-destructive-foreground"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialogs */}
      {selectedCandidate && (
        <CandidateDetailDialog
          open={showDetailDialog}
          onOpenChange={setShowDetailDialog}
          candidate={{
            ...selectedCandidate,
            application: undefined,
            profile: selectedCandidate.candidate_profiles
          }}
          onUpdate={fetchTalentPool}
        />
      )}

      <AddCandidateDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={fetchTalentPool}
      />

      {/* Delete Candidate Dialog */}
      <DeleteCandidateDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        candidate={selectedCandidate ? {
          ...selectedCandidate,
          application: undefined
        } : null}
        onConfirm={confirmDeleteCandidate}
      />
    </div>
  );
}