/**
 * 🔀 Interview Routing Configuration
 *
 * UI for managing interview routing rules with dynamic rounds and table-based interviewer management
 * Features:
 * - Dynamic interview rounds (add/edit/delete rounds)
 * - Table/Grid view for selected interviewers
 * - Add interviewer via dialog with search
 * - Edit/Delete interviewers in grid
 * - Database-driven configuration
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { InterviewSchedulingService } from '@/services/interviewSchedulingService';
import {
  ArrowRight,
  Plus,
  X,
  Save,
  RefreshCw,
  CheckCircle2,
  Edit2,
  Trash2,
  Search,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RoutingRule {
  id: string;
  stage: string;
  stage_name: string;
  next_stage: string | null;
  requires_interviewer: boolean;
  default_roles: string[]; // Array of interviewer IDs
  min_interviewers: number;
  max_interviewers: number;
  auto_assign: boolean;
  description: string | null;
  is_active: boolean;
  display_order: number;
  is_final_stage: boolean;
}

interface Interviewer {
  id: string;
  employee_code: string | null;
  full_name: string;
  position_title: string | null;
  email: string | null;
  phone: string | null;
  department_id: number | null;
  can_be_interviewer: boolean;
}

interface SelectedInterviewer extends Interviewer {
  // Additional fields can be added here if needed
}

interface Department {
  id: number;
  name: string;
  code: string;
}

export function InterviewRoutingConfig() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [editingStage, setEditingStage] = useState<string | null>(null);
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [loadingInterviewers, setLoadingInterviewers] = useState(false);

  // Department filter
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [loadingDepartments, setLoadingDepartments] = useState(false);

  // Dialog states
  const [addDialogOpen, setAddDialogOpen] = useState<{ [key: string]: boolean }>({});
  const [searchTerm, setSearchTerm] = useState<{ [key: string]: string }>({});
  const [selectedInterviewers, setSelectedInterviewers] = useState<{ [key: string]: SelectedInterviewer[] }>({});

  // Round management dialogs
  const [addRoundDialogOpen, setAddRoundDialogOpen] = useState(false);
  const [newRoundData, setNewRoundData] = useState({
    stage: '',
    stage_name: '',
    next_stage: null as string | null,
    requires_interviewer: true,
    description: ''
  });

  useEffect(() => {
    loadDepartments();
    loadInterviewers();
  }, []);

  useEffect(() => {
    if (selectedDepartmentId !== null) {
      loadRules();
    }
  }, [selectedDepartmentId]);

  // Load selected interviewers when rules change
  useEffect(() => {
    loadSelectedInterviewers();
  }, [rules, interviewers]);

  const loadInterviewers = async () => {
    setLoadingInterviewers(true);
    try {
      console.log('🔍 Loading interviewers from company_contacts...');

      const { data, error } = await supabase
        .from('company_contacts')
        .select('id, employee_code, full_name, position_title, email, phone, department_id, can_be_interviewer')
        .eq('is_active', true)
        .eq('can_be_interviewer', true)
        .order('full_name', { ascending: true });

      if (error) {
        console.error('❌ Supabase query error:', error);
        throw error;
      }

      console.log('✅ Loaded', data?.length || 0, 'interviewers');
      setInterviewers(data || []);
    } catch (error) {
      console.error('❌ Error loading interviewers:', error);
      toast.error('Không thể tải danh sách người phỏng vấn');
    } finally {
      setLoadingInterviewers(false);
    }
  };

  const loadSelectedInterviewers = () => {
    const selected: { [key: string]: SelectedInterviewer[] } = {};

    rules.forEach(rule => {
      const interviewerIds = Array.isArray(rule.default_roles) ? rule.default_roles : [];
      selected[rule.stage] = interviewers.filter(int => interviewerIds.includes(int.id));
    });

    setSelectedInterviewers(selected);
  };

  const loadDepartments = async () => {
    setLoadingDepartments(true);
    try {
      console.log('🏢 Loading departments...');

      const { data, error } = await supabase
        .from('departments')
        .select('id, name, code')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;

      console.log('✅ Loaded', data?.length || 0, 'departments');
      setDepartments(data || []);

      // Auto-select first department if available
      if (data && data.length > 0 && selectedDepartmentId === null) {
        setSelectedDepartmentId(data[0].id);
      }
    } catch (error) {
      console.error('❌ Error loading departments:', error);
      toast.error('Không thể tải danh sách bộ phận');
    } finally {
      setLoadingDepartments(false);
    }
  };

  const loadRules = async () => {
    if (selectedDepartmentId === null) return;

    setLoading(true);
    try {
      console.log('📋 Loading routing rules for department:', selectedDepartmentId);

      // Load rules for selected department OR default rules (NULL department_id)
      const { data, error } = await supabase
        .from('interview_routing_rules')
        .select('*')
        .or(`department_id.eq.${selectedDepartmentId},department_id.is.null`)
        .order('display_order', { ascending: true });

      if (error) throw error;

      // Filter: prefer department-specific rules over default rules
      const departmentRules = (data || []).filter(r => r.department_id === selectedDepartmentId);
      const defaultRules = (data || []).filter(r => r.department_id === null);

      // Use department rules if exist, otherwise use default rules
      const rulesToUse = departmentRules.length > 0 ? departmentRules : defaultRules;

      // Ensure default_roles is always an array
      const normalizedData = rulesToUse.map(rule => ({
        ...rule,
        default_roles: Array.isArray(rule.default_roles) ? rule.default_roles : [],
        display_order: rule.display_order || 0,
        is_final_stage: rule.is_final_stage || false
      }));

      console.log('✅ Loaded', normalizedData.length, 'rules');
      setRules(normalizedData);
    } catch (error) {
      console.error('Error loading routing rules:', error);
      toast.error('Không thể tải cấu hình routing');
    } finally {
      setLoading(false);
    }
  };

  const saveRule = async (rule: RoutingRule) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('interview_routing_rules')
        .update({
          stage_name: rule.stage_name,
          next_stage: rule.next_stage,
          requires_interviewer: rule.requires_interviewer,
          default_roles: rule.default_roles,
          min_interviewers: rule.min_interviewers,
          max_interviewers: rule.max_interviewers,
          auto_assign: rule.auto_assign,
          description: rule.description,
          is_active: rule.is_active,
          display_order: rule.display_order,
          is_final_stage: rule.is_final_stage,
          updated_at: new Date().toISOString()
        })
        .eq('id', rule.id);

      if (error) throw error;

      // Clear routing cache
      InterviewSchedulingService.clearRoutingCache();

      toast.success(`Đã lưu cấu hình cho ${rule.stage_name}`);
      setEditingStage(null);

      // Don't reload rules - just update local state to keep selected interviewers
      // The rule object already has the correct data
    } catch (error) {
      console.error('Error saving rule:', error);
      toast.error('Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  const updateRule = (stage: string, updates: Partial<RoutingRule>) => {
    setRules(prevRules =>
      prevRules.map(rule =>
        rule.stage === stage ? { ...rule, ...updates } : rule
      )
    );
  };

  const addInterviewerToRound = async (stage: string, interviewer: Interviewer) => {
    const rule = rules.find(r => r.stage === stage);
    if (!rule) return;

    const currentRoles = Array.isArray(rule.default_roles) ? rule.default_roles : [];

    // Check if already added
    if (currentRoles.includes(interviewer.id)) {
      toast.warning('Người này đã được thêm vào rồi');
      return;
    }

    const newRoles = [...currentRoles, interviewer.id];

    // Save to database immediately
    setSaving(true);
    try {
      const { error } = await supabase
        .from('interview_routing_rules')
        .update({
          default_roles: newRoles,
          updated_at: new Date().toISOString()
        })
        .eq('id', rule.id);

      if (error) throw error;

      // Update local state after successful save
      updateRule(stage, {
        default_roles: newRoles
      });

      // Update selected interviewers
      setSelectedInterviewers(prev => ({
        ...prev,
        [stage]: [...(prev[stage] || []), interviewer]
      }));

      // Clear routing cache
      InterviewSchedulingService.clearRoutingCache();

      toast.success(`Đã thêm ${interviewer.full_name}`);
    } catch (error) {
      console.error('Error adding interviewer:', error);
      toast.error('Không thể thêm người phỏng vấn');
    } finally {
      setSaving(false);
    }
  };

  const removeInterviewerFromRound = async (stage: string, interviewerId: string) => {
    const rule = rules.find(r => r.stage === stage);
    if (!rule) return;

    const currentRoles = Array.isArray(rule.default_roles) ? rule.default_roles : [];
    const newRoles = currentRoles.filter(id => id !== interviewerId);

    // Save to database immediately
    setSaving(true);
    try {
      const { error } = await supabase
        .from('interview_routing_rules')
        .update({
          default_roles: newRoles,
          updated_at: new Date().toISOString()
        })
        .eq('id', rule.id);

      if (error) throw error;

      // Update local state after successful save
      updateRule(stage, {
        default_roles: newRoles
      });

      // Update selected interviewers
      setSelectedInterviewers(prev => ({
        ...prev,
        [stage]: (prev[stage] || []).filter(int => int.id !== interviewerId)
      }));

      // Clear routing cache
      InterviewSchedulingService.clearRoutingCache();

      toast.success('Đã xóa người phỏng vấn');
    } catch (error) {
      console.error('Error removing interviewer:', error);
      toast.error('Không thể xóa người phỏng vấn');
    } finally {
      setSaving(false);
    }
  };

  const moveInterviewerInRound = async (stage: string, interviewerId: string, direction: 'up' | 'down') => {
    const rule = rules.find(r => r.stage === stage);
    if (!rule) return;

    const currentRoles = Array.isArray(rule.default_roles) ? rule.default_roles : [];
    const currentIndex = currentRoles.indexOf(interviewerId);

    if (currentIndex === -1) return;
    if (direction === 'up' && currentIndex === 0) return;
    if (direction === 'down' && currentIndex === currentRoles.length - 1) return;

    // Swap positions
    const newRoles = [...currentRoles];
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    [newRoles[currentIndex], newRoles[targetIndex]] = [newRoles[targetIndex], newRoles[currentIndex]];

    // Save to database immediately
    setSaving(true);
    try {
      const { error } = await supabase
        .from('interview_routing_rules')
        .update({
          default_roles: newRoles,
          updated_at: new Date().toISOString()
        })
        .eq('id', rule.id);

      if (error) throw error;

      // Update local state
      updateRule(stage, {
        default_roles: newRoles
      });

      // Update selected interviewers with new order
      const selectedList = selectedInterviewers[stage] || [];
      const newSelectedList = newRoles
        .map(id => selectedList.find(int => int.id === id))
        .filter(Boolean) as SelectedInterviewer[];

      setSelectedInterviewers(prev => ({
        ...prev,
        [stage]: newSelectedList
      }));

      // Clear routing cache
      InterviewSchedulingService.clearRoutingCache();

      toast.success('Đã thay đổi thứ tự');
    } catch (error) {
      console.error('Error reordering interviewer:', error);
      toast.error('Không thể thay đổi thứ tự');
    } finally {
      setSaving(false);
    }
  };

  const getFilteredInterviewers = (stage: string) => {
    const search = searchTerm[stage]?.toLowerCase() || '';
    const rule = rules.find(r => r.stage === stage);
    const currentRoles = Array.isArray(rule?.default_roles) ? rule.default_roles : [];

    // Filter out already selected interviewers
    let filtered = interviewers.filter(int => !currentRoles.includes(int.id));

    if (search) {
      filtered = filtered.filter(interviewer =>
        interviewer.full_name.toLowerCase().includes(search) ||
        interviewer.employee_code?.toLowerCase().includes(search) ||
        interviewer.position_title?.toLowerCase().includes(search) ||
        interviewer.email?.toLowerCase().includes(search) ||
        interviewer.phone?.toLowerCase().includes(search)
      );
    }

    return filtered;
  };

  const moveRound = async (stage: string, direction: 'up' | 'down') => {
    const index = rules.findIndex(r => r.stage === stage);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === rules.length - 1) return;

    const newRules = [...rules];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    // Swap display_order
    const temp = newRules[index].display_order;
    newRules[index].display_order = newRules[targetIndex].display_order;
    newRules[targetIndex].display_order = temp;

    // Swap positions
    [newRules[index], newRules[targetIndex]] = [newRules[targetIndex], newRules[index]];

    setRules(newRules);

    // Save both rules
    try {
      await Promise.all([
        supabase
          .from('interview_routing_rules')
          .update({ display_order: newRules[index].display_order })
          .eq('id', newRules[index].id),
        supabase
          .from('interview_routing_rules')
          .update({ display_order: newRules[targetIndex].display_order })
          .eq('id', newRules[targetIndex].id)
      ]);

      toast.success('Đã thay đổi thứ tự vòng phỏng vấn');
    } catch (error) {
      console.error('Error updating round order:', error);
      toast.error('Không thể thay đổi thứ tự');
      loadRules(); // Reload to revert
    }
  };

  const deleteRound = async (ruleId: string, stageName: string) => {
    if (!confirm(`Bạn có chắc muốn xóa vòng "${stageName}"?`)) return;

    try {
      const { error } = await supabase
        .from('interview_routing_rules')
        .delete()
        .eq('id', ruleId);

      if (error) throw error;

      toast.success(`Đã xóa vòng ${stageName}`);
      await loadRules();
    } catch (error) {
      console.error('Error deleting round:', error);
      toast.error('Không thể xóa vòng phỏng vấn');
    }
  };

  const createNewRound = async () => {
    if (!newRoundData.stage || !newRoundData.stage_name) {
      toast.error('Vui lòng nhập đủ thông tin');
      return;
    }

    if (selectedDepartmentId === null) {
      toast.error('Vui lòng chọn bộ phận');
      return;
    }

    try {
      const { error } = await supabase
        .from('interview_routing_rules')
        .insert({
          stage: newRoundData.stage,
          stage_name: newRoundData.stage_name,
          next_stage: newRoundData.next_stage,
          requires_interviewer: newRoundData.requires_interviewer,
          description: newRoundData.description || null,
          default_roles: [],
          min_interviewers: 1,
          max_interviewers: 1,
          auto_assign: true,
          is_active: true,
          is_final_stage: !newRoundData.next_stage,
          department_id: selectedDepartmentId
        });

      if (error) throw error;

      toast.success(`Đã tạo vòng ${newRoundData.stage_name}`);
      setAddRoundDialogOpen(false);
      setNewRoundData({
        stage: '',
        stage_name: '',
        next_stage: null,
        requires_interviewer: true,
        description: ''
      });
      await loadRules();
    } catch (error) {
      console.error('Error creating round:', error);
      toast.error('Không thể tạo vòng phỏng vấn mới');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container-main py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Cấu hình Routing Phỏng vấn</h1>
          <p className="text-muted-foreground mt-2">
            Quản lý các vòng phỏng vấn và phân công người phỏng vấn theo từng bộ phận
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadRules} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Tải lại
          </Button>
          <Dialog open={addRoundDialogOpen} onOpenChange={setAddRoundDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Thêm vòng mới
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Thêm vòng phỏng vấn mới</DialogTitle>
                <DialogDescription>
                  Tạo một vòng phỏng vấn mới với cấu hình tùy chỉnh
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Mã vòng (stage)*</Label>
                  <Input
                    placeholder="vd: interview_r3, technical_test"
                    value={newRoundData.stage}
                    onChange={(e) => setNewRoundData({ ...newRoundData, stage: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Mã định danh duy nhất cho vòng này (không dấu, viết liền)
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Tên vòng*</Label>
                  <Input
                    placeholder="vd: Phỏng vấn vòng 3, Kiểm tra kỹ thuật"
                    value={newRoundData.stage_name}
                    onChange={(e) => setNewRoundData({ ...newRoundData, stage_name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Vòng tiếp theo</Label>
                  <select
                    className="w-full px-3 py-2 border rounded-md"
                    value={newRoundData.next_stage || ''}
                    onChange={(e) => setNewRoundData({
                      ...newRoundData,
                      next_stage: e.target.value || null
                    })}
                  >
                    <option value="">-- Không có (vòng cuối) --</option>
                    {rules.map(rule => (
                      <option key={rule.stage} value={rule.stage}>
                        {rule.stage_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newRoundData.requires_interviewer}
                    onCheckedChange={(checked) =>
                      setNewRoundData({ ...newRoundData, requires_interviewer: checked })
                    }
                  />
                  <Label>Cần người phỏng vấn</Label>
                </div>
                <div className="space-y-2">
                  <Label>Mô tả</Label>
                  <Textarea
                    placeholder="Mô tả mục đích và yêu cầu của vòng phỏng vấn này"
                    value={newRoundData.description}
                    onChange={(e) => setNewRoundData({ ...newRoundData, description: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddRoundDialogOpen(false)}>
                  Hủy
                </Button>
                <Button onClick={createNewRound}>
                  <Plus className="h-4 w-4 mr-2" />
                  Tạo vòng
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Department Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Chọn Bộ phận</CardTitle>
          <CardDescription>
            Mỗi bộ phận có thể có quy trình phỏng vấn riêng (số vòng và người phỏng vấn khác nhau)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingDepartments ? (
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span className="text-sm text-muted-foreground">Đang tải bộ phận...</span>
            </div>
          ) : departments.length === 0 ? (
            <div className="text-sm text-muted-foreground">
              Không có bộ phận nào. Vui lòng tạo bộ phận trước.
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Label htmlFor="department-select" className="min-w-[100px]">
                Bộ phận:
              </Label>
              <select
                id="department-select"
                className="flex h-10 w-full max-w-md rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={selectedDepartmentId || ''}
                onChange={(e) => setSelectedDepartmentId(parseInt(e.target.value))}
              >
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({dept.code})
                  </option>
                ))}
              </select>
              <Badge variant="secondary" className="ml-auto">
                {rules.length} vòng phỏng vấn
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedDepartmentId === null ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              Vui lòng chọn bộ phận để xem và cấu hình routing phỏng vấn
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {rules.map((rule, index) => (
          <Card key={rule.id} className={!rule.is_active ? 'opacity-60' : ''}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Order controls - more visible */}
                  <div className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2 border">
                    <span className="text-sm font-semibold text-primary">
                      #{rule.display_order}
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 w-5 p-0 hover:bg-primary/20"
                        onClick={() => moveRound(rule.stage, 'up')}
                        disabled={index === 0}
                        title="Di chuyển lên"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 w-5 p-0 hover:bg-primary/20"
                        onClick={() => moveRound(rule.stage, 'down')}
                        disabled={index === rules.length - 1}
                        title="Di chuyển xuống"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CardTitle className="flex items-center gap-2">
                    {rule.stage_name}
                    {rule.next_stage && (
                      <>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-normal text-muted-foreground">
                          {rules.find(r => r.stage === rule.next_stage)?.stage_name || rule.next_stage}
                        </span>
                      </>
                    )}
                  </CardTitle>
                  {rule.requires_interviewer && (
                    <Badge variant="default">Cần phỏng vấn</Badge>
                  )}
                  {rule.auto_assign && (
                    <Badge variant="secondary">Auto-assign</Badge>
                  )}
                  {rule.is_final_stage && (
                    <Badge variant="outline">Vòng cuối</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={rule.is_active}
                    onCheckedChange={(checked) => {
                      updateRule(rule.stage, { is_active: checked });
                      saveRule({ ...rule, is_active: checked });
                    }}
                  />
                  <span className="text-sm text-muted-foreground">
                    {rule.is_active ? 'Hoạt động' : 'Tắt'}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteRound(rule.id, rule.stage_name)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
              {rule.description && (
                <CardDescription>{rule.description}</CardDescription>
              )}
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Interviewers Table */}
              {rule.requires_interviewer && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-base">
                      Người phỏng vấn ({(selectedInterviewers[rule.stage] || []).length} người)
                    </Label>
                    <Dialog
                      open={addDialogOpen[rule.stage]}
                      onOpenChange={(open) => setAddDialogOpen({ ...addDialogOpen, [rule.stage]: open })}
                    >
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline">
                          <Plus className="h-4 w-4 mr-2" />
                          Thêm người phỏng vấn
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Chọn người phỏng vấn cho {rule.stage_name}</DialogTitle>
                          <DialogDescription>
                            Tìm và chọn người phỏng vấn từ danh sách
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="Tìm kiếm theo tên, mã NV, chức vụ, email, SĐT..."
                              value={searchTerm[rule.stage] || ''}
                              onChange={(e) => setSearchTerm({ ...searchTerm, [rule.stage]: e.target.value })}
                              className="pl-10"
                            />
                          </div>
                          <div className="border rounded-lg max-h-[400px] overflow-y-auto">
                            {loadingInterviewers ? (
                              <div className="flex items-center justify-center py-8">
                                <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                                <span className="text-sm text-muted-foreground">Đang tải...</span>
                              </div>
                            ) : getFilteredInterviewers(rule.stage).length === 0 ? (
                              <div className="py-8 text-center text-sm text-muted-foreground">
                                {searchTerm[rule.stage]
                                  ? 'Không tìm thấy người phù hợp'
                                  : 'Tất cả người phỏng vấn đã được thêm'}
                              </div>
                            ) : (
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Họ tên</TableHead>
                                    <TableHead>Mã NV</TableHead>
                                    <TableHead>Chức vụ</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead className="w-[100px]">Thao tác</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {getFilteredInterviewers(rule.stage).map((interviewer) => (
                                    <TableRow key={interviewer.id}>
                                      <TableCell className="font-medium">
                                        {interviewer.full_name}
                                      </TableCell>
                                      <TableCell>
                                        {interviewer.employee_code || '-'}
                                      </TableCell>
                                      <TableCell>
                                        {interviewer.position_title || '-'}
                                      </TableCell>
                                      <TableCell>
                                        {interviewer.email || '-'}
                                      </TableCell>
                                      <TableCell>
                                        <Button
                                          size="sm"
                                          onClick={() => {
                                            addInterviewerToRound(rule.stage, interviewer);
                                            setAddDialogOpen({ ...addDialogOpen, [rule.stage]: false });
                                          }}
                                        >
                                          <Plus className="h-4 w-4 mr-1" />
                                          Thêm
                                        </Button>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            )}
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>

                  {/* Selected Interviewers Table */}
                  <div className="border rounded-lg overflow-hidden">
                    {(selectedInterviewers[rule.stage] || []).length === 0 ? (
                      <div className="py-8 text-center text-sm text-muted-foreground">
                        Chưa có người phỏng vấn nào. Nhấn nút "Thêm người phỏng vấn" để thêm.
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[80px]">Thứ tự</TableHead>
                            <TableHead>Họ tên</TableHead>
                            <TableHead>Mã NV</TableHead>
                            <TableHead>Chức vụ</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>SĐT</TableHead>
                            <TableHead className="w-[120px]">Thao tác</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(selectedInterviewers[rule.stage] || []).map((interviewer, index) => (
                            <TableRow key={interviewer.id}>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="font-semibold">
                                    #{index + 1}
                                  </Badge>
                                  <div className="flex flex-col gap-0.5">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-4 w-4 p-0 hover:bg-primary/20"
                                      onClick={() => moveInterviewerInRound(rule.stage, interviewer.id, 'up')}
                                      disabled={index === 0}
                                      title="Di lên"
                                    >
                                      <ArrowUp className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-4 w-4 p-0 hover:bg-primary/20"
                                      onClick={() => moveInterviewerInRound(rule.stage, interviewer.id, 'down')}
                                      disabled={index === (selectedInterviewers[rule.stage] || []).length - 1}
                                      title="Di xuống"
                                    >
                                      <ArrowDown className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="font-medium">
                                {interviewer.full_name}
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary">
                                  {interviewer.employee_code || 'N/A'}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {interviewer.position_title || '-'}
                              </TableCell>
                              <TableCell className="text-sm">
                                {interviewer.email || '-'}
                              </TableCell>
                              <TableCell className="text-sm">
                                {interviewer.phone || '-'}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeInterviewerFromRound(rule.stage, interviewer.id)}
                                  title="Xóa"
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </div>
                </div>
              )}

              {/* Advanced settings */}
              {editingStage === rule.stage && (
                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label>Số người phỏng vấn tối thiểu</Label>
                    <Input
                      type="number"
                      min="1"
                      value={rule.min_interviewers}
                      onChange={(e) => updateRule(rule.stage, { min_interviewers: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Số người phỏng vấn tối đa</Label>
                    <Input
                      type="number"
                      min="1"
                      value={rule.max_interviewers}
                      onChange={(e) => updateRule(rule.stage, { max_interviewers: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <Label>Tên vòng phỏng vấn</Label>
                    <Input
                      value={rule.stage_name}
                      onChange={(e) => updateRule(rule.stage, { stage_name: e.target.value })}
                    />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <Label>Mô tả</Label>
                    <Textarea
                      value={rule.description || ''}
                      onChange={(e) => updateRule(rule.stage, { description: e.target.value })}
                      rows={2}
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={rule.auto_assign}
                      onCheckedChange={(checked) => updateRule(rule.stage, { auto_assign: checked })}
                    />
                    <Label>Tự động phân công (load balancing)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={rule.requires_interviewer}
                      onCheckedChange={(checked) => updateRule(rule.stage, { requires_interviewer: checked })}
                    />
                    <Label>Cần người phỏng vấn</Label>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-2 pt-4 border-t">
                {editingStage === rule.stage ? (
                  <>
                    <Button onClick={() => saveRule(rule)} disabled={saving}>
                      <Save className="h-4 w-4 mr-2" />
                      {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingStage(null);
                        loadRules();
                      }}
                      disabled={saving}
                    >
                      Hủy
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => setEditingStage(rule.stage)}
                  >
                    <Edit2 className="h-4 w-4 mr-2" />
                    Chỉnh sửa cấu hình
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
          ))}
        </div>
      )}

      {/* Info box */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <CheckCircle2 className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="font-medium text-blue-900">Hướng dẫn sử dụng</p>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li><strong>Chọn bộ phận</strong> từ dropdown trước - mỗi bộ phận có routing riêng</li>
                <li>Bộ phận Kho có thể có 2 vòng, Kế toán có 3 vòng, IT có 4 vòng...</li>
                <li>Nhấn "Thêm vòng mới" để tạo vòng cho bộ phận đang chọn (tự động lưu)</li>
                <li>Nhấn "Thêm người phỏng vấn" để thêm người vào vòng (tự động lưu)</li>
                <li>Xóa người phỏng vấn bằng nút Trash trong bảng (tự động lưu)</li>
                <li><strong>Sắp xếp thứ tự người phỏng vấn</strong> bằng nút mũi tên trong cột "Thứ tự" (tự động lưu)</li>
                <li>Thay đổi thứ tự vòng bằng nút mũi tên ở góc trên card (tự động lưu)</li>
                <li>Xóa vòng phỏng vấn bằng nút Trash ở góc card (tự động lưu)</li>
                <li>Nhấn "Chỉnh sửa cấu hình" để thay đổi settings vòng (tên, mô tả, min/max, auto-assign)</li>
                <li>Auto-assign tự động chọn người theo thứ tự ưu tiên và load balancing</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
