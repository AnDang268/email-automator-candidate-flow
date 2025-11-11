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

export function InterviewRoutingConfig() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [editingStage, setEditingStage] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<{ [key: string]: string }>({});
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [loadingPositions, setLoadingPositions] = useState(false);
  const [openCombobox, setOpenCombobox] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    loadRules();
    loadPositions();
  }, []);

  const loadPositions = async () => {
    setLoadingPositions(true);
    try {
      const { data, error } = await supabase
        .from('company_contacts')
        .select('position_code, position_title')
        .not('position_code', 'is', null)
        .order('position_title', { ascending: true });

      if (error) throw error;

      // Create unique position options from both position_code and position_title
      const positionMap = new Map<string, PositionOption>();

      (data || []).forEach(contact => {
        if (contact.position_code) {
          const code = contact.position_code.toLowerCase();
          if (!positionMap.has(code)) {
            positionMap.set(code, {
              value: code,
              label: `${contact.position_code}${contact.position_title ? ` - ${contact.position_title}` : ''}`,
              count: 1
            });
          } else {
            const existing = positionMap.get(code)!;
            existing.count = (existing.count || 1) + 1;
          }
        }
      });

      const sortedPositions = Array.from(positionMap.values()).sort((a, b) =>
        a.label.localeCompare(b.label)
      );

      setPositions(sortedPositions);
    } catch (error) {
      console.error('Error loading positions:', error);
      toast.error('Không thể tải danh sách vị trí');
    } finally {
      setLoadingPositions(false);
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

      // Sort by stage order
      const sortedData = (data || []).sort((a, b) => {
        return STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage);
      });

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
      prevRules.map(rule =>
        rule.stage === stage ? { ...rule, ...updates } : rule
      )
    );
  };

  const addRole = (stage: string) => {
    const role = newRole[stage]?.trim();
    if (!role) {
      toast.error('Vui lòng nhập tên role');
      return;
    }

    const rule = rules.find(r => r.stage === stage);
    if (!rule) return;

    if (rule.default_roles.includes(role)) {
      toast.error('Role này đã tồn tại');
      return;
    }

    updateRule(stage, {
      default_roles: [...rule.default_roles, role]
    });

    setNewRole({ ...newRole, [stage]: '' });
  };

  const removeRole = (stage: string, roleToRemove: string) => {
    const rule = rules.find(r => r.stage === stage);
    if (!rule) return;

    updateRule(stage, {
      default_roles: rule.default_roles.filter(role => role !== roleToRemove)
    });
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
              {/* Roles configuration */}
              {rule.requires_interviewer && (
                <div className="space-y-3">
                  <Label>Các role có thể phỏng vấn ở vòng này</Label>
                  <div className="flex flex-wrap gap-2">
                    {rule.default_roles.map((role) => (
                      <Badge key={role} variant="outline" className="gap-2 pr-1">
                        {role}
                        {editingStage === rule.stage && (
                          <button
                            onClick={() => removeRole(rule.stage, role)}
                            className="hover:bg-destructive/20 rounded-full p-0.5"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </Badge>
                    ))}
                  </div>

                  {editingStage === rule.stage && (
                    <div className="flex gap-2">
                      <Popover
                        open={openCombobox[rule.stage]}
                        onOpenChange={(open) => setOpenCombobox({ ...openCombobox, [rule.stage]: open })}
                      >
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={openCombobox[rule.stage]}
                            className="flex-1 justify-between"
                          >
                            {newRole[rule.stage] || "Chọn vị trí hoặc nhập tên role..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[400px] p-0" align="start">
                          <Command>
                            <CommandInput
                              placeholder="Tìm kiếm vị trí..."
                              value={newRole[rule.stage] || ''}
                              onValueChange={(value) => setNewRole({ ...newRole, [rule.stage]: value })}
                            />
                            <CommandList>
                              <CommandEmpty>
                                {loadingPositions ? (
                                  <div className="flex items-center justify-center py-6">
                                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                                    Đang tải...
                                  </div>
                                ) : (
                                  <div className="py-6 text-center text-sm">
                                    Không tìm thấy vị trí.
                                    {newRole[rule.stage] && (
                                      <div className="mt-2">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => {
                                            addRole(rule.stage);
                                            setOpenCombobox({ ...openCombobox, [rule.stage]: false });
                                          }}
                                        >
                                          <Plus className="h-4 w-4 mr-2" />
                                          Thêm "{newRole[rule.stage]}"
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </CommandEmpty>
                              <CommandGroup heading="Vị trí có sẵn">
                                {positions.map((position) => (
                                  <CommandItem
                                    key={position.value}
                                    value={position.value}
                                    onSelect={(value) => {
                                      setNewRole({ ...newRole, [rule.stage]: value });
                                      addRole(rule.stage);
                                      setOpenCombobox({ ...openCombobox, [rule.stage]: false });
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        rule.default_roles.includes(position.value)
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                    <div className="flex-1">
                                      <div>{position.label}</div>
                                      {position.count && position.count > 1 && (
                                        <div className="text-xs text-muted-foreground">
                                          {position.count} người
                                        </div>
                                      )}
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <Button
                        onClick={() => {
                          addRole(rule.stage);
                          setOpenCombobox({ ...openCombobox, [rule.stage]: false });
                        }}
                        size="sm"
                        disabled={!newRole[rule.stage]?.trim()}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground">
                    💡 Hệ thống sẽ match với position_code hoặc position_title trong company_contacts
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
                <li>Các role sẽ được match linh hoạt với position_code và position_title trong company_contacts</li>
                <li>Ví dụ: role "manager" sẽ match với "IT_MANAGER", "PROJECT_MANAGER", "Manager"</li>
                <li>Auto-assign sẽ tự động chọn người có ít lịch phỏng vấn nhất (load balancing)</li>
                <li>Nếu không có ai match role, hệ thống sẽ hiển thị tất cả người có thể phỏng vấn</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
