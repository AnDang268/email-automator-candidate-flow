import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { Separator } from "../../components/ui/separator";
import { Badge } from "../../components/ui/badge";
import { Textarea } from "../../components/ui/textarea";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { toast } from "sonner";
import { Copy, ExternalLink, Settings, RotateCcw, Trash2, Mail, Send } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { usePermissions } from "../../hooks/usePermissions";
import type { VoteAct, VoteJudge, VoteScoringCriteria } from "../../types/voting";
import { VoteEmailService } from "../../services/voting/voteEmailService";
import { VotePermissionDebug } from "../../components/voting/VotePermissionDebug";
import { HeaderActionButton, HeaderActionButtonGroup } from "../../components/ui/header-action-button";

// Voting Admin page to manage master data: Judges & Acts  
// - Integrated with HR Authentication system
// - Uses vote_ prefixed tables to avoid conflicts

// Fetch functions for vote_ tables
async function fetchVoteActs(): Promise<VoteAct[]> {
  const { data, error } = await supabase
    .from("vote_acts")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

async function fetchVoteJudges(): Promise<VoteJudge[]> {
  const { data, error } = await supabase
    .from("vote_judges")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

async function fetchVoteScoringCriteria(): Promise<VoteScoringCriteria[]> {
  const { data, error } = await supabase
    .from("vote_scoring_criteria")
    .select("*")
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// Generate judge link helper
function generateJudgeLink(token: string): string {
  const baseUrl = window.location.origin;
  return `${baseUrl}/voting/judge/${token}`;
}

const VotingAdmin: React.FC = () => {
  // Set page metadata
  React.useEffect(() => {
    document.title = "Voting System Admin - HR Management";
    const meta = document.querySelector('meta[name="description"]') || document.createElement("meta");
    meta.setAttribute("name", "description");
    meta.setAttribute("content", "Manage voting system: judges, acts, and scoring criteria");
    document.head.appendChild(meta);
  }, []);

  const { user } = useAuth();
  const qc = useQueryClient();

  // Queries
  const { 
    data: acts, 
    isLoading: loadingActs, 
    error: errorActs 
  } = useQuery({ 
    queryKey: ["vote_acts"], 
    queryFn: fetchVoteActs 
  });

  const { 
    data: judges, 
    isLoading: loadingJudges, 
    error: errorJudges 
  } = useQuery({ 
    queryKey: ["vote_judges"], 
    queryFn: fetchVoteJudges 
  });

  const { 
    data: criteria, 
    isLoading: loadingCriteria, 
    error: errorCriteria 
  } = useQuery({ 
    queryKey: ["vote_scoring_criteria"], 
    queryFn: fetchVoteScoringCriteria 
  });

  // Check if user is admin (from HR system or Vote Show permissions)
  const { can } = usePermissions();
  const isAdmin = can.canManageVoteShow();
  const canWrite = isAdmin;

  // Local form states
  const [newActName, setNewActName] = React.useState("");
  const [newActDesc, setNewActDesc] = React.useState("");
  const [editingAct, setEditingAct] = React.useState<Record<string, { name: string; description: string }>>({});

  const [newJudgeName, setNewJudgeName] = React.useState("");
  const [newJudgeEmail, setNewJudgeEmail] = React.useState("");
  const [editingJudge, setEditingJudge] = React.useState<Record<string, Partial<VoteJudge>>>({});

  const [newCriteriaName, setNewCriteriaName] = React.useState("");
  const [newCriteriaDesc, setNewCriteriaDesc] = React.useState("");
  const [newCriteriaWeight, setNewCriteriaWeight] = React.useState("1.0");
  const [newCriteriaMinScore, setNewCriteriaMinScore] = React.useState("0");
  const [newCriteriaMaxScore, setNewCriteriaMaxScore] = React.useState("20");
  const [editingCriteria, setEditingCriteria] = React.useState<Record<string, Partial<VoteScoringCriteria>>>({});

  // Email states
  const [emailSending, setEmailSending] = React.useState<Record<string, boolean>>({});
  const [contestName, setContestName] = React.useState("Cuộc thi tài năng");
  const [contestDescription, setContestDescription] = React.useState("");
  const [contestDeadline, setContestDeadline] = React.useState("");

  // Email handlers
  const handleSendJudgeInvitation = async (judge: VoteJudge) => {
    if (!judge.email || !judge.genlink) {
      toast.error("Giám khảo cần có email và link chấm điểm");
      return;
    }

    setEmailSending(prev => ({ ...prev, [judge.id]: true }));
    
    try {
      await VoteEmailService.sendJudgeInvitation(
        judge,
        contestName,
        contestDescription || undefined,
        contestDeadline || undefined
      );
      toast.success(`Đã gửi email mời cho ${judge.name}`);
    } catch (error) {
      console.error("Email send error:", error);
      toast.error(`Lỗi gửi email: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setEmailSending(prev => ({ ...prev, [judge.id]: false }));
    }
  };

  const handleSendBulkInvitations = async () => {
    const judgesWithEmailAndLink = judges?.filter(j => j.email && j.genlink) || [];
    
    if (judgesWithEmailAndLink.length === 0) {
      toast.error("Không có giám khảo nào có đầy đủ email và link chấm điểm");
      return;
    }

    setEmailSending(prev => ({ ...prev, bulk: true }));
    
    try {
      const result = await VoteEmailService.sendBulkJudgeInvitations(
        judgesWithEmailAndLink,
        contestName,
        contestDescription || undefined,
        contestDeadline || undefined,
        () => {
          // Progress callback not needed
        }
      );

      toast.success(`Đã gửi email cho ${result.success.length} giám khảo`);
      
      if (result.failed.length > 0) {
        toast.warning(`${result.failed.length} email không gửi được`);
      }
    } catch (error) {
      toast.error(`Lỗi gửi email hàng loạt: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setEmailSending(prev => ({ ...prev, bulk: false }));
    }
  };

  // Mutations for Acts
  const mCreateAct = useMutation({
    mutationFn: async ({ name, description }: { name: string; description: string }) => {
      const { error } = await supabase
        .from("vote_acts")
        .insert({ 
          name, 
          description: description || null,
          created_by: user?.id 
        });
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_acts"] }); 
      toast.success("Đã thêm tiết mục"); 
      setNewActName("");
      setNewActDesc("");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể thêm tiết mục"),
  });

  const mUpdateAct = useMutation({
    mutationFn: async ({ id, name, description }: { id: string; name: string; description: string }) => {
      const { error } = await supabase
        .from("vote_acts")
        .update({ 
          name, 
          description: description || null 
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_acts"] }); 
      toast.success("Đã cập nhật tiết mục"); 
    },
    onError: (e: Error) => toast.error(e.message || "Không thể cập nhật tiết mục"),
  });

  const mDeleteAct = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vote_acts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_acts"] }); 
      toast.success("Đã xóa tiết mục"); 
    },
    onError: (e: Error) => toast.error(e.message || "Không thể xóa tiết mục"),
  });

  // Mutations for Judges
  const mCreateJudge = useMutation({
    mutationFn: async ({ name, email }: { name: string; email?: string }) => {
      const { error } = await supabase
        .from("vote_judges")
        .insert({ 
          name, 
          email: email || null,
          created_by: user?.id 
        });
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_judges"] }); 
      toast.success("Đã thêm giám khảo"); 
      setNewJudgeName("");
      setNewJudgeEmail("");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể thêm giám khảo"),
  });

  const mUpdateJudge = useMutation({
    mutationFn: async ({ id, name, email }: { id: string; name: string; email?: string }) => {
      const { error } = await supabase
        .from("vote_judges")
        .update({ 
          name, 
          email: email || null 
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_judges"] }); 
      toast.success("Đã cập nhật giám khảo"); 
    },
    onError: (e: Error) => toast.error(e.message || "Không thể cập nhật giám khảo"),
  });

  const mDeleteJudge = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vote_judges").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_judges"] }); 
      toast.success("Đã xóa giám khảo"); 
    },
    onError: (e: Error) => toast.error(e.message || "Không thể xóa giám khảo"),
  });

  // Generate judge token and update genlink
  const mCreateJudgeToken = useMutation({
    mutationFn: async (judgeId: string) => {
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("vote_judge_tokens")
        .insert({ 
          judge_id: judgeId, 
          expires_at: expiresAt 
        })
        .select("token")
        .single();
      if (error) throw error;
      
      const link = generateJudgeLink(data.token);
      const { error: updateError } = await supabase
        .from("vote_judges")
        .update({ genlink: link })
        .eq("id", judgeId);
      if (updateError) console.warn("Không thể cập nhật genlink:", updateError);
      
      return { token: data.token as string, link };
    },
    onSuccess: async ({ link }) => {
      qc.invalidateQueries({ queryKey: ["vote_judges"] });
      try {
        await navigator.clipboard.writeText(link);
        toast.success("Đã tạo và sao chép link chấm điểm cho giám khảo");
      } catch {
        toast.success("Đã tạo link chấm điểm cho giám khảo");
      }
    },
    onError: (e: Error) => toast.error(e.message || "Không thể tạo link"),
  });

  // Mutations for Scoring Criteria
  const mCreateCriteria = useMutation({
    mutationFn: async (data: { 
      name: string; 
      description: string; 
      weight: number; 
      min_score: number; 
      max_score: number; 
      display_order: number 
    }) => {
      const { error } = await supabase
        .from("vote_scoring_criteria")
        .insert({ 
          ...data,
          created_by: user?.id 
        });
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_scoring_criteria"] }); 
      toast.success("Đã thêm tiêu chí"); 
      setNewCriteriaName("");
      setNewCriteriaDesc("");
      setNewCriteriaWeight("1.0");
      setNewCriteriaMinScore("0");
      setNewCriteriaMaxScore("20");
    },
    onError: (e: Error) => toast.error(e.message || "Không thể thêm tiêu chí"),
  });

  const mUpdateCriteria = useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & Partial<VoteScoringCriteria>) => {
      const { error } = await supabase
        .from("vote_scoring_criteria")
        .update(data)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_scoring_criteria"] }); 
      toast.success("Đã cập nhật tiêu chí"); 
    },
    onError: (e: Error) => toast.error(e.message || "Không thể cập nhật tiêu chí"),
  });

  const mDeleteCriteria = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vote_scoring_criteria").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { 
      qc.invalidateQueries({ queryKey: ["vote_scoring_criteria"] }); 
      toast.success("Đã xóa tiêu chí"); 
    },
    onError: (e: Error) => toast.error(e.message || "Không thể xóa tiêu chí"),
  });

  // Reset all scores function
  const resetAllScores = async () => {
    if (!canWrite) {
      toast.error("Cần quyền admin để thực hiện chức năng này");
      return;
    }
    
    if (!confirm("⚠️ CẢNH BÁO: Bạn có chắc muốn xóa TẤT CẢ điểm từ database?\n\nHành động này sẽ:\n• Xóa tất cả điểm của giám khảo\n• Xóa tất cả điểm chi tiết theo tiêu chí\n• KHÔNG THỂ HOÀN TÁC!")) {
      return;
    }

    try {
      const confirmation = prompt("Để xác nhận, hãy gõ: XOA TAT CA");
      if (confirmation !== "XOA TAT CA") {
        toast.error("Hủy bỏ - Không nhập đúng cụm từ xác nhận");
        return;
      }

      toast.loading("Đang xóa tất cả điểm...");
      
      // Clear all detailed scores first (due to foreign key constraints)
      const { error: detailedError } = await supabase
        .from("vote_detailed_scores")
        .delete()
        .gte('id', '00000000-0000-0000-0000-000000000000');
      
      if (detailedError) {
        toast.error("Lỗi xóa điểm chi tiết: " + detailedError.message);
        return;
      }

      // Then clear total scores
      const { error: scoresError } = await supabase
        .from("vote_scores")
        .delete()
        .gte('id', '00000000-0000-0000-0000-000000000000');
      
      if (scoresError) {
        toast.error("Lỗi xóa điểm tổng: " + scoresError.message);
        return;
      }
      
      toast.success("✅ Đã xóa tất cả điểm từ database thành công");
    } catch (error) {
      toast.error("Lỗi hệ thống: " + (error as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-white via-gray-50 to-red-50 border-b border-gray-100">
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          <div className="rounded-2xl p-6 bg-white border border-gray-200 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-red-700">
                  Quản lý hệ thống Voting
                </h1>
                <p className="text-gray-600 text-sm mt-1">
                  Quản lý giám khảo, tiết mục, tiêu chí và gửi email mời chấm điểm
                </p>
              </div>
              <HeaderActionButtonGroup>
                <HeaderActionButton icon={RotateCcw} onClick={() => window.location.reload()}>
                  Làm mới
                </HeaderActionButton>
                <HeaderActionButton icon={Settings} onClick={() => window.open('/voting/dashboard', '_self')}>
                  Dashboard Voting
                </HeaderActionButton>
              </HeaderActionButtonGroup>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 pb-12 space-y-10 max-w-6xl">
        <VotePermissionDebug />
        
        {!canWrite && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="py-4">
              <div className="flex items-center gap-2">
                <div className="text-amber-600">⚠️</div>
                <p className="text-sm text-amber-700">
                  <strong>Chế độ chỉ đọc:</strong> Cần quyền admin để thêm/sửa/xóa dữ liệu voting.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Acts Management */}
        <section>
          <Card>
            <CardHeader>
              <CardTitle>Quản lý Tiết mục</CardTitle>
              <CardDescription>Thêm, sửa, xóa các tiết mục tham gia voting</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:grid gap-2 sm:grid-cols-3">
                <Input 
                  placeholder="Tên tiết mục" 
                  value={newActName} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewActName(e.target.value)} 
                />
                <Input 
                  placeholder="Mô tả (tuỳ chọn)" 
                  value={newActDesc} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewActDesc(e.target.value)} 
                  className="sm:col-span-2" 
                />
              </div>
              <Button 
                onClick={() => canWrite ? mCreateAct.mutate({ name: newActName.trim(), description: newActDesc.trim() }) : toast.error("Cần quyền admin")}
                disabled={!canWrite || mCreateAct.isPending || !newActName.trim()}
                className="w-full sm:w-auto"
              >
                Thêm tiết mục
              </Button>
              <Separator />

              {loadingActs ? (
                <div className="text-sm text-muted-foreground">Đang tải...</div>
              ) : errorActs ? (
                <div className="text-sm text-destructive">Lỗi: {errorActs instanceof Error ? errorActs.message : 'Unknown error'}</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Tên</TableHead>
                      <TableHead>Mô tả</TableHead>
                      <TableHead className="text-right">Hành động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {acts?.map((act, idx) => {
                      const state = editingAct[act.id] ?? { name: act.name, description: act.description ?? "" };
                      const editing = editingAct[act.id] !== undefined;
                      return (
                        <TableRow key={act.id}>
                          <TableCell className="font-medium">{idx + 1}</TableCell>
                          <TableCell>
                            {editing ? (
                              <Input 
                                value={state.name} 
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditingAct({ ...editingAct, [act.id]: { ...state, name: e.target.value } })} 
                              />
                            ) : (
                              <span className="text-base font-medium text-primary">{act.name}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {editing ? (
                              <Input 
                                value={state.description} 
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditingAct({ ...editingAct, [act.id]: { ...state, description: e.target.value } })} 
                              />
                            ) : (
                              <span className="text-muted-foreground">{act.description || "—"}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {editing ? (
                              <div className="inline-flex gap-2">
                                <Button 
                                  size="sm" 
                                  variant="secondary" 
                                  onClick={() => setEditingAct((s) => { const { [act.id]: _, ...rest } = s; return rest; })}
                                >
                                  Hủy
                                </Button>
                                <Button 
                                  size="sm" 
                                  onClick={() => {
                                    if (!canWrite) return toast.error("Cần quyền admin");
                                    mUpdateAct.mutate({ id: act.id, name: state.name.trim(), description: state.description.trim() });
                                    setEditingAct((s) => { const { [act.id]: _, ...rest } = s; return rest; });
                                  }} 
                                  disabled={!canWrite || !state.name.trim() || mUpdateAct.isPending}
                                >
                                  {mUpdateAct.isPending ? "Đang lưu..." : "Lưu"}
                                </Button>
                              </div>
                            ) : (
                              <div className="inline-flex gap-2">
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  onClick={() => setEditingAct({ ...editingAct, [act.id]: { name: act.name, description: act.description ?? "" } })}
                                >
                                  Sửa
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="destructive" 
                                  onClick={() => canWrite ? mDeleteAct.mutate(act.id) : toast.error("Cần quyền admin")}
                                >
                                  Xóa
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Contest Settings */}
        <section>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Thông tin cuộc thi
              </CardTitle>
              <CardDescription>Cài đặt thông tin cuộc thi để gửi email mời giám khảo</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="contest-name">Tên cuộc thi</Label>
                  <Input
                    id="contest-name"
                    value={contestName}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setContestName(e.target.value)}
                    placeholder="VD: Cuộc thi tài năng 2024"
                  />
                </div>
                <div>
                  <Label htmlFor="contest-deadline">Hạn chót chấm điểm</Label>
                  <Input
                    id="contest-deadline"
                    type="datetime-local"
                    value={contestDeadline}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setContestDeadline(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="contest-description">Mô tả cuộc thi</Label>
                <Textarea
                  id="contest-description"
                  value={contestDescription}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setContestDescription(e.target.value)}
                  placeholder="Thông tin về cuộc thi, quy tắc, giải thưởng..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Judges Management */}
        <section>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Quản lý Giám khảo</CardTitle>
                  <CardDescription>Thêm, sửa, xóa giám khảo và tạo link chấm điểm</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleSendBulkInvitations}
                    disabled={!canWrite || emailSending.bulk || !judges?.some(j => j.email && j.genlink)}
                    className="text-green-600 border-green-300 hover:bg-green-50"
                  >
                    {emailSending.bulk ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600 mr-2"></div>
                        Đang gửi...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Gửi email hàng loạt
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <Input 
                  placeholder="Tên giám khảo" 
                  value={newJudgeName} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewJudgeName(e.target.value)} 
                  className="flex-1" 
                />
                <Input 
                  type="email"
                  placeholder="Email (tuỳ chọn)" 
                  value={newJudgeEmail} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewJudgeEmail(e.target.value)} 
                  className="flex-1" 
                />
                <Button 
                  onClick={() => canWrite ? mCreateJudge.mutate({ name: newJudgeName.trim(), email: newJudgeEmail.trim() }) : toast.error("Cần quyền admin")}
                  disabled={!canWrite || mCreateJudge.isPending || !newJudgeName.trim()}
                  className="w-full sm:w-auto"
                >
                  Thêm giám khảo
                </Button>
              </div>
              <Separator />

              {loadingJudges ? (
                <div className="text-sm text-muted-foreground">Đang tải...</div>
              ) : errorJudges ? (
                <div className="text-sm text-destructive">Lỗi: {errorJudges instanceof Error ? errorJudges.message : 'Unknown error'}</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Tên</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead className="hidden md:table-cell">Link chấm điểm</TableHead>
                        <TableHead className="text-right">Hành động</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {judges?.map((judge, idx) => {
                        const editState = editingJudge[judge.id] ?? {
                          name: judge.name,
                          email: judge.email ?? ""
                        };
                        const editing = editingJudge[judge.id] !== undefined;
                        
                        return (
                          <TableRow key={judge.id}>
                            <TableCell className="font-medium">{idx + 1}</TableCell>
                            <TableCell>
                              {editing ? (
                                <Input 
                                  value={editState.name || ""} 
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditingJudge({ 
                                    ...editingJudge, 
                                    [judge.id]: { ...editState, name: e.target.value } 
                                  })} 
                                />
                              ) : (
                                <div className="inline-flex items-center">
                                  <span className="px-3 py-1 bg-gradient-to-r from-blue-500 to-purple-500 text-white text-base font-semibold rounded-full shadow-sm">
                                    👨‍⚖️ {judge.name}
                                  </span>
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              {editing ? (
                                <Input 
                                  type="email"
                                  value={editState.email || ""} 
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditingJudge({ 
                                    ...editingJudge, 
                                    [judge.id]: { ...editState, email: e.target.value } 
                                  })} 
                                />
                              ) : (
                                <span className="text-muted-foreground">{judge.email || "—"}</span>
                              )}
                            </TableCell>
                            <TableCell className="hidden md:table-cell max-w-xs">
                              {judge.genlink ? (
                                <div className="space-y-2">
                                  <div className="flex items-center gap-2">
                                    <Badge variant="secondary" className="text-xs">
                                      Link OK
                                    </Badge>
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      onClick={async () => {
                                        try {
                                          await navigator.clipboard.writeText(judge.genlink!);
                                          toast.success("Đã sao chép link chấm điểm");
                                        } catch {
                                          toast.error("Không thể sao chép");
                                        }
                                      }}
                                    >
                                      <Copy className="h-3 w-3" />
                                    </Button>
                                    <Button size="sm" variant="ghost" asChild>
                                      <a href={judge.genlink} target="_blank" rel="noopener noreferrer" title="Mở link chấm điểm">
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    </Button>
                                  </div>
                                  <div className="text-xs text-green-600">
                                    ⏱️ 7 ngày
                                  </div>
                                </div>
                              ) : (
                                <div className="text-muted-foreground text-sm">
                                  <div className="text-xs">Chưa có link</div>
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {editing ? (
                                <div className="flex flex-col sm:flex-row gap-1">
                                  <Button 
                                    size="sm" 
                                    variant="secondary" 
                                    onClick={() => setEditingJudge((s) => { const { [judge.id]: _, ...rest } = s; return rest; })}
                                  >
                                    Hủy
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    onClick={() => {
                                      if (!canWrite) return toast.error("Cần quyền admin");
                                      mUpdateJudge.mutate({ 
                                        id: judge.id, 
                                        name: editState.name?.trim() || "",
                                        email: editState.email?.trim() || undefined
                                      });
                                      setEditingJudge((s) => { const { [judge.id]: _, ...rest } = s; return rest; });
                                    }} 
                                    disabled={!canWrite || !editState.name?.trim()}
                                  >
                                    Lưu
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex flex-col xl:flex-row gap-1">
                                  <div className="flex gap-1">
                                    <Button 
                                      size="sm" 
                                      variant="outline" 
                                      onClick={() => setEditingJudge({ 
                                        ...editingJudge, 
                                        [judge.id]: { name: judge.name, email: judge.email || "" } 
                                      })}
                                    >
                                      Sửa
                                    </Button>
                                    <Button 
                                      size="sm" 
                                      variant="destructive" 
                                      onClick={() => canWrite ? mDeleteJudge.mutate(judge.id) : toast.error("Cần quyền admin")}
                                    >
                                      Xóa
                                    </Button>
                                  </div>
                                  <div className="flex gap-1">
                                    <Button 
                                      size="sm" 
                                      onClick={() => canWrite ? mCreateJudgeToken.mutate(judge.id) : toast.error("Cần quyền admin")} 
                                      disabled={!canWrite || mCreateJudgeToken.isPending} 
                                      className="bg-blue-600 hover:bg-blue-700 text-white"
                                    >
                                      {judge.genlink ? "🔄" : "🔗"}
                                    </Button>
                                    {judge.email && judge.genlink && (
                                      <Button 
                                        size="sm" 
                                        variant="outline"
                                        onClick={() => handleSendJudgeInvitation(judge)}
                                        disabled={!canWrite || emailSending[judge.id]}
                                        className="text-green-600 border-green-300 hover:bg-green-50"
                                      >
                                        {emailSending[judge.id] ? (
                                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-green-600"></div>
                                        ) : (
                                          <Mail className="h-3 w-3" />
                                        )}
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Scoring Criteria Management */}
        <section>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Tiêu chí chấm điểm
              </CardTitle>
              <CardDescription>
                Thiết lập các tiêu chí chấm điểm. Tổng điểm = tổng tất cả tiêu chí × trọng số.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Scoring explanation */}
              {criteria && criteria.length > 0 && (
                <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium mb-3 text-blue-800">📋 Hướng dẫn tính điểm:</p>
                  <div className="text-xs space-y-2 text-blue-700">
                    <div><strong>• Công thức:</strong> Tổng điểm = Σ(Điểm từng tiêu chí × Trọng số)</div>
                    <div className="font-bold border-t pt-2 mt-3 text-blue-800">
                      💯 Điểm tối đa: {criteria.filter(c => c.is_active).reduce((sum, c) => sum + (c.max_score * c.weight), 0)} điểm
                    </div>
                  </div>
                </div>
              )}
              
              <div className="grid gap-2 md:grid-cols-6">
                <Input 
                  placeholder="Tên tiêu chí" 
                  value={newCriteriaName} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCriteriaName(e.target.value)} 
                />
                <Textarea 
                  placeholder="Mô tả hướng dẫn" 
                  value={newCriteriaDesc} 
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewCriteriaDesc(e.target.value)}
                  className="md:col-span-2" 
                />
                <Input 
                  type="number" 
                  step="0.1" 
                  min="0.1" 
                  max="10.0"
                  placeholder="Trọng số (1.0)" 
                  value={newCriteriaWeight} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCriteriaWeight(e.target.value)} 
                />
                <Input 
                  type="number" 
                  min="0" 
                  max="100"
                  placeholder="Điểm min" 
                  value={newCriteriaMinScore} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCriteriaMinScore(e.target.value)} 
                />
                <Input 
                  type="number" 
                  min="1" 
                  max="100"
                  placeholder="Điểm max" 
                  value={newCriteriaMaxScore} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewCriteriaMaxScore(e.target.value)} 
                />
              </div>
              <Button 
                onClick={() => {
                  if (!canWrite) return toast.error("Cần quyền admin");
                  if (!newCriteriaName.trim()) return toast.error("Nhập tên tiêu chí");
                  
                  const weight = parseFloat(newCriteriaWeight) || 1.0;
                  const minScore = parseInt(newCriteriaMinScore) || 0;
                  const maxScore = parseInt(newCriteriaMaxScore) || 20;
                  
                  if (minScore >= maxScore) return toast.error("Điểm min phải nhỏ hơn điểm max");
                  
                  const nextOrder = Math.max(...(criteria?.map(c => c.display_order) || [0])) + 1;
                  mCreateCriteria.mutate({
                    name: newCriteriaName.trim(),
                    description: newCriteriaDesc.trim(),
                    weight,
                    min_score: minScore,
                    max_score: maxScore,
                    display_order: nextOrder
                  });
                }}
                disabled={!canWrite || mCreateCriteria.isPending || !newCriteriaName.trim()}
              >
                Thêm tiêu chí
              </Button>
              <Separator />

              {loadingCriteria ? (
                <div className="text-sm text-muted-foreground">Đang tải...</div>
              ) : errorCriteria ? (
                <div className="text-sm text-destructive">Lỗi: {errorCriteria instanceof Error ? errorCriteria.message : 'Unknown error'}</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>STT</TableHead>
                      <TableHead>Tên tiêu chí</TableHead>
                      <TableHead>Mô tả</TableHead>
                      <TableHead>Trọng số</TableHead>
                      <TableHead>Min/Max</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="text-right">Hành động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {criteria?.map((criterion) => {
                      const editState = editingCriteria[criterion.id] ?? { 
                        name: criterion.name, 
                        description: criterion.description || "", 
                        weight: criterion.weight,
                        min_score: criterion.min_score,
                        max_score: criterion.max_score, 
                        is_active: criterion.is_active,
                        display_order: criterion.display_order 
                      };
                      const editing = editingCriteria[criterion.id] !== undefined;
                      
                      return (
                        <TableRow key={criterion.id}>
                          <TableCell className="font-medium">{criterion.display_order}</TableCell>
                          <TableCell>
                            {editing ? (
                              <Input 
                                value={editState.name || ""} 
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditingCriteria({ 
                                  ...editingCriteria, 
                                  [criterion.id]: { ...editState, name: e.target.value } 
                                })} 
                              />
                            ) : (
                              criterion.name
                            )}
                          </TableCell>
                          <TableCell>
                            {editing ? (
                              <Textarea 
                                value={editState.description || ""} 
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setEditingCriteria({ 
                                  ...editingCriteria, 
                                  [criterion.id]: { ...editState, description: e.target.value } 
                                })} 
                              />
                            ) : (
                              <span className="text-muted-foreground">{criterion.description || "—"}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {editing ? (
                              <Input 
                                type="number" 
                                step="0.1" 
                                min="0.1" 
                                max="100" 
                                value={editState.weight || 1} 
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditingCriteria({ 
                                  ...editingCriteria, 
                                  [criterion.id]: { ...editState, weight: parseFloat(e.target.value) || 1.0 } 
                                })} 
                              />
                            ) : (
                              <Badge variant="outline">{criterion.weight}x</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {editing ? (
                              <div className="flex gap-1">
                                <Input 
                                  type="number" 
                                  min="0" 
                                  max="100" 
                                  value={editState.min_score || 0} 
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditingCriteria({ 
                                    ...editingCriteria, 
                                    [criterion.id]: { ...editState, min_score: parseInt(e.target.value) || 0 } 
                                  })} 
                                  className="w-16"
                                />
                                <span className="flex items-center text-muted-foreground">-</span>
                                <Input 
                                  type="number" 
                                  min="1" 
                                  max="100" 
                                  value={editState.max_score || 20} 
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditingCriteria({ 
                                    ...editingCriteria, 
                                    [criterion.id]: { ...editState, max_score: parseInt(e.target.value) || 20 } 
                                  })} 
                                  className="w-16"
                                />
                              </div>
                            ) : (
                              <Badge variant="secondary">{criterion.min_score} - {criterion.max_score}</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {editing ? (
                              <div className="flex items-center space-x-2">
                                <Switch 
                                  checked={editState.is_active ?? true} 
                                  onCheckedChange={(checked: boolean) => setEditingCriteria({ 
                                    ...editingCriteria, 
                                    [criterion.id]: { ...editState, is_active: checked } 
                                  })} 
                                />
                                <Label>Kích hoạt</Label>
                              </div>
                            ) : (
                              <Badge variant={criterion.is_active ? "default" : "secondary"}>
                                {criterion.is_active ? "Kích hoạt" : "Tạm dừng"}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {editing ? (
                              <div className="inline-flex gap-2">
                                <Button 
                                  size="sm" 
                                  variant="secondary" 
                                  onClick={() => setEditingCriteria((s) => { const { [criterion.id]: _, ...rest } = s; return rest; })}
                                >
                                  Hủy
                                </Button>
                                <Button 
                                  size="sm" 
                                  onClick={() => {
                                    if (!canWrite) return toast.error("Cần quyền admin");
                                    if ((editState.min_score || 0) >= (editState.max_score || 1)) {
                                      return toast.error("Điểm min phải nhỏ hơn điểm max");
                                    }
                                    
                                    mUpdateCriteria.mutate({ 
                                      id: criterion.id, 
                                      ...editState,
                                      name: editState.name?.trim() || "",
                                      description: editState.description?.trim() || ""
                                    });
                                    setEditingCriteria((s) => { const { [criterion.id]: _, ...rest } = s; return rest; });
                                  }} 
                                  disabled={!canWrite || !editState.name?.trim()}
                                >
                                  Lưu
                                </Button>
                              </div>
                            ) : (
                              <div className="inline-flex gap-2">
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  onClick={() => setEditingCriteria({ 
                                    ...editingCriteria, 
                                    [criterion.id]: { 
                                      name: criterion.name, 
                                      description: criterion.description || "", 
                                      weight: criterion.weight, 
                                      min_score: criterion.min_score, 
                                      max_score: criterion.max_score, 
                                      is_active: criterion.is_active, 
                                      display_order: criterion.display_order 
                                    } 
                                  })}
                                >
                                  Sửa
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="destructive" 
                                  onClick={() => canWrite ? mDeleteCriteria.mutate(criterion.id) : toast.error("Cần quyền admin")}
                                >
                                  Xóa
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Data Management - Admin only */}
        {canWrite && (
          <section className="mt-12">
            <Card className="border-orange-200 bg-orange-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-800">
                  <Trash2 className="h-5 w-5" />
                  Quản lý dữ liệu (Nguy hiểm)
                </CardTitle>
                <CardDescription className="text-orange-700">
                  Chức năng này chỉ dành cho admin. Thao tác xóa không thể hoàn tác.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-3 mb-3">
                    <RotateCcw className="h-6 w-6 text-red-600" />
                    <div>
                      <h3 className="font-semibold text-red-800">Xóa tất cả điểm chấm</h3>
                      <p className="text-sm text-red-700 mt-1">
                        Xóa toàn bộ điểm của tất cả giám khảo cho tất cả tiết mục. 
                        Bao gồm điểm tổng và điểm chi tiết theo tiêu chí.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Button 
                      variant="destructive" 
                      onClick={resetAllScores}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Xóa tất cả điểm
                    </Button>
                    <div className="text-xs text-red-600">
                      ⚠️ Yêu cầu xác nhận 2 lần • Chỉ admin có quyền
                    </div>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground p-3 bg-gray-50 rounded border-l-4 border-yellow-400">
                  <strong>Lưu ý bảo mật:</strong> Chức năng này chỉ hiển thị cho admin HR. 
                  Tất cả thao tác được ghi log và yêu cầu xác nhận nhiều lần.
                </div>
              </CardContent>
            </Card>
          </section>
        )}
      </main>
    </div>
  );
};

export default VotingAdmin;