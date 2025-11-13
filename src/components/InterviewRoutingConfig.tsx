/**
 * 🔀 Interview Routing Configuration
 *
 * UI for managing interview routing rules - which roles interview at each stage
 * Replaces hardcoded routing rules with database-driven configuration
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { InterviewSchedulingService } from '@/services/interviewSchedulingService';
import { ArrowRight, Plus, X, Save, RefreshCw, CheckCircle2, Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RoutingRule {
  id: string;
  stage: string;
  stage_name: string;
  next_stage: string | null;
  requires_interviewer: boolean;
  default_roles: string[];
  min_interviewers: number;
  max_interviewers: number;
  auto_assign: boolean;
  description: string | null;
  is_active: boolean;
}

const STAGE_ORDER = ['screening', 'interview_r1', 'interview_r2', 'final_decision'];

interface PositionOption {
  value: string;
  label: string;
  count?: number;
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

export function InterviewRoutingConfig() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [editingStage, setEditingStage] = useState<string | null>(null);
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [loadingInterviewers, setLoadingInterviewers] = useState(false);
  const [searchTerm, setSearchTerm] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    loadRules();
    loadInterviewers();
  }, []);

  const loadInterviewers = async () => {
    setLoadingInterviewers(true);
    try {
      console.log('🔍 Loading interviewers from company_contacts...');
      console.log('📋 Query filters: is_active=true, can_be_interviewer=true');

      const { data, error, count } = await supabase
        .from('company_contacts')
        .select('id, employee_code, full_name, position_title, email, phone, department_id, can_be_interviewer', { count: 'exact' })
        .eq('is_active', true)
        .eq('can_be_interviewer', true)
        .order('full_name', { ascending: true });

      if (error) {
        console.error('❌ Supabase query error:', error);
        console.error('Error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        throw error;
      }

      console.log('✅ Query successful!');
      console.log('📊 Total records found:', count ?? data?.length ?? 0);
      console.log('📝 Sample data (first record):', data?.[0]);

      if (!data || data.length === 0) {
        console.warn('⚠️ No interviewers found in company_contacts table');
        console.warn('💡 Please check:');
        console.warn('   1. Table "company_contacts" has data');
        console.warn('   2. Some records have can_be_interviewer = true');
        console.warn('   3. Some records have is_active = true');
        toast.warning('Không tìm thấy người phỏng vấn nào. Vui lòng kiểm tra dữ liệu trong bảng company_contacts.');
      }

      setInterviewers(data || []);
    } catch (error) {
      console.error('❌ Error loading interviewers:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast.error(`Không thể tải danh sách người phỏng vấn: ${errorMessage}`);

      // Show more detailed error in console for debugging
      console.error('🔍 Debugging info:');
      console.error('   - Check if company_contacts table exists');
      console.error('   - Check if you have SELECT permission on company_contacts');
      console.error('   - Check if RLS policies allow reading the table');
    } finally {
      setLoadingInterviewers(false);
    }
  };

  const loadRules = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('interview_routing_rules')
        .select('*')
        .order('stage', { ascending: true });

      if (error) throw error;

      // Sort by stage order and ensure default_roles is always an array
      const sortedData = (data || []).sort((a, b) => {
        return STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage);
      }).map(rule => ({
        ...rule,
        default_roles: Array.isArray(rule.default_roles) ? rule.default_roles : []
      }));

      setRules(sortedData);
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
          updated_at: new Date().toISOString()
        })
        .eq('id', rule.id);

      if (error) throw error;

      // Clear routing cache so service will reload rules
      InterviewSchedulingService.clearRoutingCache();

      toast.success(`Đã cập nhật cấu hình cho ${rule.stage_name}`);
      setEditingStage(null);
      await loadRules();
    } catch (error) {
      console.error('Error saving rule:', error);
      toast.error('Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  const updateRule = (stage: string, updates: Partial<RoutingRule>) => {
    setRules(prevRules =>
      prevRules.map(rule => {
        if (rule.stage === stage) {
          const updatedRule = { ...rule, ...updates };
          // Ensure default_roles is always an array
          if (updates.default_roles !== undefined) {
            updatedRule.default_roles = Array.isArray(updates.default_roles) ? updates.default_roles : [];
          }
          console.log(`📝 Updated rule for ${stage}:`, {
            previous: rule.default_roles?.length ?? 0,
            current: updatedRule.default_roles?.length ?? 0,
            selected: updatedRule.default_roles
          });
          return updatedRule;
        }
        return rule;
      })
    );
  };

  const toggleInterviewer = (stage: string, interviewerId: string) => {
    const rule = rules.find(r => r.stage === stage);
    if (!rule) return;

    // Ensure default_roles is always an array
    const currentRoles = Array.isArray(rule.default_roles) ? rule.default_roles : [];
    const isSelected = currentRoles.includes(interviewerId);

    if (isSelected) {
      updateRule(stage, {
        default_roles: currentRoles.filter(id => id !== interviewerId)
      });
    } else {
      updateRule(stage, {
        default_roles: [...currentRoles, interviewerId]
      });
    }
  };

  const getFilteredInterviewers = (stage: string) => {
    const search = searchTerm[stage]?.toLowerCase() || '';
    if (!search) return interviewers;

    return interviewers.filter(interviewer =>
      interviewer.full_name.toLowerCase().includes(search) ||
      interviewer.employee_code?.toLowerCase().includes(search) ||
      interviewer.position_title?.toLowerCase().includes(search) ||
      interviewer.email?.toLowerCase().includes(search) ||
      interviewer.phone?.toLowerCase().includes(search)
    );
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
            Quản lý quy tắc routing và phân công người phỏng vấn theo từng vòng
          </p>
        </div>
        <Button onClick={loadRules} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Tải lại
        </Button>
      </div>

      <div className="grid gap-6">
        {rules.map((rule, index) => (
          <Card key={rule.id} className={!rule.is_active ? 'opacity-60' : ''}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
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
                    {rule.is_active ? 'Đang hoạt động' : 'Tắt'}
                  </span>
                </div>
              </div>
              {rule.description && (
                <CardDescription>{rule.description}</CardDescription>
              )}
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Interviewers configuration */}
              {rule.requires_interviewer && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Người phỏng vấn cho vòng này ({(Array.isArray(rule.default_roles) ? rule.default_roles : []).length} đã chọn)</Label>
                    {editingStage === rule.stage && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => updateRule(rule.stage, { default_roles: [] })}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Bỏ chọn tất cả
                      </Button>
                    )}
                  </div>

                  {/* Search bar */}
                  {editingStage === rule.stage && (
                    <Input
                      placeholder="Tìm kiếm theo tên, mã NV, chức vụ, email, SĐT..."
                      value={searchTerm[rule.stage] || ''}
                      onChange={(e) => setSearchTerm({ ...searchTerm, [rule.stage]: e.target.value })}
                      className="mb-2"
                    />
                  )}

                  {/* Interviewer list */}
                  <div className="border rounded-lg divide-y max-h-[400px] overflow-y-auto">
                    {loadingInterviewers ? (
                      <div className="flex items-center justify-center py-8">
                        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                        <span className="text-sm text-muted-foreground">Đang tải danh sách...</span>
                      </div>
                    ) : getFilteredInterviewers(rule.stage).length === 0 ? (
                      <div className="py-8 text-center text-sm text-muted-foreground">
                        {searchTerm[rule.stage] ? 'Không tìm thấy người phỏng vấn phù hợp' : 'Chưa có người phỏng vấn nào'}
                      </div>
                    ) : (
                      getFilteredInterviewers(rule.stage).map((interviewer) => {
                        const currentRoles = Array.isArray(rule.default_roles) ? rule.default_roles : [];
                        const isSelected = currentRoles.includes(interviewer.id);
                        return (
                          <div
                            key={interviewer.id}
                            className={cn(
                              "p-3 hover:bg-accent/50 transition-colors",
                              editingStage === rule.stage ? "cursor-pointer" : "",
                              isSelected ? "bg-accent/30" : ""
                            )}
                            onClick={() => {
                              if (editingStage === rule.stage) {
                                toggleInterviewer(rule.stage, interviewer.id);
                              }
                            }}
                          >
                            <div className="flex items-start gap-3">
                              {editingStage === rule.stage && (
                                <div className="flex items-center h-5 mt-0.5">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => {
                                      e.stopPropagation();
                                      toggleInterviewer(rule.stage, interviewer.id);
                                    }}
                                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                  />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{interviewer.full_name}</span>
                                  {interviewer.employee_code && (
                                    <Badge variant="secondary" className="text-xs">
                                      {interviewer.employee_code}
                                    </Badge>
                                  )}
                                  {isSelected && editingStage !== rule.stage && (
                                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                                  )}
                                </div>
                                <div className="text-sm text-muted-foreground mt-1">
                                  {interviewer.position_title && (
                                    <span>{interviewer.position_title}</span>
                                  )}
                                </div>
                                {interviewer.email && (
                                  <div className="text-xs text-muted-foreground mt-0.5">
                                    {interviewer.email}
                                  </div>
                                )}
                                {interviewer.phone && (
                                  <div className="text-xs text-muted-foreground">
                                    📞 {interviewer.phone}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground">
                    💡 Danh sách chỉ hiển thị những người được đánh dấu "Có thể phỏng vấn" trong Danh mục.
                    Dữ liệu được lưu bằng ID người phỏng vấn.
                  </p>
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
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-2 pt-4 border-t">
                {editingStage === rule.stage ? (
                  <>
                    <Button onClick={() => saveRule(rule)} disabled={saving}>
                      <Save className="h-4 w-4 mr-2" />
                      {saving ? 'Đang lưu...' : 'Lưu'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingStage(null);
                        loadRules(); // Reload to discard changes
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
                    Chỉnh sửa
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Info box */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <CheckCircle2 className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="font-medium text-blue-900">Hướng dẫn sử dụng</p>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Chọn người phỏng vấn cho từng vòng bằng cách tick checkbox</li>
                <li>Chỉ những người được đánh dấu "Có thể phỏng vấn" trong Danh mục mới xuất hiện</li>
                <li>Auto-assign sẽ tự động chọn người có ít lịch phỏng vấn nhất (load balancing)</li>
                <li>Có thể tìm kiếm theo tên, mã NV, chức vụ, email, hoặc số điện thoại</li>
                <li>Dữ liệu được lưu vào database dưới dạng ID người phỏng vấn (UUID)</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
