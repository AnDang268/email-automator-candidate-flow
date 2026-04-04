import React, { useState, useEffect, useMemo, useRef, Fragment } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import {
  Search, Plus, Trash2, Edit, FileText, Download,
  Printer, PieChart, BarChart3,
  CheckCircle2, RefreshCw, Upload,
  Check, Layers, Loader2, X, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BudgetItem {
  id: string;
  year: number;
  category: string;
  parent_category: string | null;
  name: string;
  planned_amount: number;
  actual_spent: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note: string;
  priority: number;
  department_id?: number;
  departments?: { name: string; code: string };
}

export interface BudgetTransaction {
  id: string;
  title: string;
  amount: number;
  status: string;
  created_at: string;
  budget_item_id: string;
  type: 'PR' | 'ASSET' | 'RESOURCE' | 'MAINTENANCE';
  requester_name?: string;
  quantity?: number;
}

type TabType = 'overview' | 'edit' | 'reports' | 'print' | 'compare';

interface Department {
  id: number;
  name: string;
  code: string;
}

interface AppCategory {
  id: string;
  code: string;
  name: string;
  type: string;
  parent_id?: string | null;
}

export function BudgetManager() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [transactions, setTransactions] = useState<BudgetTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedYearEnd, setSelectedYearEnd] = useState(new Date().getFullYear().toString());
  const [isRangeMode, setIsRangeMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [showDialog, setShowDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [selectedItemForDetail, setSelectedItemForDetail] = useState<BudgetItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Đầu tư');
  const [parentCategory, setParentCategory] = useState('');
  const [plannedAmount, setPlannedAmount] = useState('0');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [priority, setPriority] = useState('0');
  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [availableDepartments, setAvailableDepartments] = useState<Department[]>([]);

  const [editingCell, setEditingCell] = useState<{ id: string, field: keyof BudgetItem } | null>(null);
  const [showGroupDialog, setShowGroupDialog] = useState(false);
  const [groupSearch, setGroupSearch] = useState('');
  const [editingGroupName, setEditingGroupName] = useState<{ old: string, new: string } | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const [dbCategories, setDbCategories] = useState<AppCategory[]>([]);
  const [dbGroups, setDbGroups] = useState<AppCategory[]>([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupParentId, setNewGroupParentId] = useState<string | null>(null);

  useEffect(() => {
    loadBudgetData();
    loadDepartments();
    loadCategories();
  }, [selectedYear, selectedYearEnd, isRangeMode]);

  const loadCategories = async () => {
    const { data } = await supabase
      .from('app_categories')
      .select('*')
      .in('type', ['BUDGET_GROUP', 'BUDGET_CATEGORY'])
      .order('sort_order', { ascending: true });

    if (data) {
      setDbGroups(data.filter(c => c.type === 'BUDGET_GROUP'));
      setDbCategories(data.filter(c => c.type === 'BUDGET_CATEGORY'));
    }
  };

  const loadDepartments = async () => {
    const { data } = await supabase.from('departments').select('id, name, code').order('sort_order', { ascending: true });
    if (data) {
      setAvailableDepartments(data);
    }
  };

  const loadBudgetData = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('budget_items')
        .select('*, departments(name, code)')
        .order('priority', { ascending: true })
        .order('category', { ascending: true });

      if (isRangeMode) {
        query = query.gte('year', parseInt(selectedYear)).lte('year', parseInt(selectedYearEnd));
      } else {
        query = query.eq('year', parseInt(selectedYear));
      }

      const { data, error } = await query;
      if (error) throw error;
      setItems(data || []);

      if (data && data.length > 0) {
        const itemIds = data.map(i => i.id);
        const [prRes, assetRes, resRes, maintRes] = await Promise.all([
          supabase.from('purchase_requests').select('id, title, total_estimated_cost, status, created_at, budget_item_id, profiles(full_name)').in('budget_item_id', itemIds),
          supabase.from('assets').select('id, asset_name, purchase_price, quantity, created_at, purchase_date, budget_item_id').in('budget_item_id', itemIds),
          supabase.from('user_resources').select('id, resource_name, purchase_price, quantity, created_at, allocated_date, budget_item_id').in('budget_item_id', itemIds),
          supabase.from('asset_maintenance_logs').select('id, maintenance_type, cost, maintenance_date, budget_item_id, assets(asset_name)').in('budget_item_id', itemIds)
        ]);

        const allTrans: BudgetTransaction[] = [
          ...(prRes.data || []).map(pr => ({
            id: pr.id,
            title: pr.title,
            amount: pr.total_estimated_cost,
            status: pr.status,
            created_at: pr.created_at,
            budget_item_id: pr.budget_item_id,
            type: 'PR' as const,
            requester_name: (pr as any).profiles?.full_name
          })),
          ...(assetRes.data || []).map(a => ({
            id: a.id,
            title: `[Hardware] ${a.asset_name}`,
            amount: (a.purchase_price || 0) * (a.quantity || 1),
            status: 'COMPLETED',
            created_at: a.purchase_date || a.created_at,
            budget_item_id: a.budget_item_id,
            type: 'ASSET' as const,
            quantity: a.quantity
          })),
          ...(resRes.data || []).map(r => ({
            id: r.id,
            title: `[Resource] ${r.resource_name}`,
            amount: (r.purchase_price || 0) * (r.quantity || 1),
            status: 'COMPLETED',
            created_at: (r as any).allocated_date || r.created_at,
            budget_item_id: r.budget_item_id,
            type: 'RESOURCE' as const,
            quantity: r.quantity
          })),
          ...(maintRes.data || []).map(m => ({
            id: m.id,
            title: `[Maintenance] ${m.maintenance_type}: ${(m as any).assets?.asset_name || 'Thiết bị'}`,
            amount: m.cost || 0,
            status: 'COMPLETED',
            created_at: m.maintenance_date,
            budget_item_id: m.budget_item_id,
            type: 'MAINTENANCE' as const
          }))
        ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        setTransactions(allTrans);
      }
    } catch (err: any) {
      toast({ title: 'Lỗi tải dữ liệu', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (payloadOverride?: any, itemId?: string) => {
    try {
      setSubmitting(true);
      const finalPayload = payloadOverride || {
        name,
        category,
        parent_category: (parentCategory === "none" || !parentCategory) ? null : parentCategory,
        year: parseInt(selectedYear),
        planned_amount: parseInt(plannedAmount),
        note,
        status,
        priority: parseInt(priority) || 0,
        department_id: departmentId,
        updated_at: new Date().toISOString()
      };

      const targetId = itemId || editingItem?.id;
      if (targetId) {
        const { error } = await supabase.from('budget_items').update(finalPayload).eq('id', targetId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('budget_items').insert([finalPayload]);
        if (error) throw error;
      }

      setShowDialog(false);
      setEditingCell(null);
      loadBudgetData();
      toast({ title: 'Thành công', description: 'Dữ liệu đã được cập nhật' });
    } catch (err: any) {
      toast({ title: 'Lỗi', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenameGroup = async (oldName: string, newName: string, parentId?: string | null) => {
    if (!newName.trim()) {
      setEditingGroupName(null);
      return;
    }
    try {
      setSubmitting(true);
      const existingGroup = dbGroups.find(g => g.name === oldName);
      if (existingGroup) {
        const { error } = await supabase
          .from('app_categories')
          .update({
            name: newName,
            code: newName.toUpperCase().replace(/\s+/g, '_'),
            parent_id: parentId === undefined ? existingGroup.parent_id : parentId
          })
          .eq('id', existingGroup.id);
        if (error) throw error;
      }
      if (oldName !== newName) {
        const { error: updateItemsErr } = await supabase
          .from('budget_items')
          .update({ parent_category: newName })
          .eq('parent_category', oldName);
        if (updateItemsErr) throw updateItemsErr;
      }
      toast({ title: 'Thành công', description: `Đã cập nhật nhóm chi phí` });
      setEditingGroupName(null);
      loadBudgetData();
      loadCategories();
    } catch (err: any) {
      toast({ title: 'Lỗi cập nhật', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddGroup = async () => {
    if (!newGroupName.trim()) return;
    try {
      setSubmitting(true);
      const code = newGroupName.toUpperCase().replace(/\s+/g, '_');
      const { error } = await supabase
        .from('app_categories')
        .insert([{
          name: newGroupName,
          code,
          type: 'BUDGET_GROUP',
          parent_id: newGroupParentId,
          sort_order: dbGroups.length * 10 + 10
        }]);
      if (error) throw error;
      toast({ title: 'Thành công', description: `Đã thêm nhóm "${newGroupName}"` });
      setNewGroupName('');
      setNewGroupParentId(null);
      loadCategories();
    } catch (err: any) {
      toast({ title: 'Lỗi thêm nhóm', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGroup = async (groupName: string) => {
    const group = dbGroups.find(g => g.name === groupName);
    if (!group) return;

    try {
      setLoading(true);
      const [
        { data: budgetItems, error: bErr },
        { data: assets, error: aErr },
        { data: resources, error: rErr }
      ] = await Promise.all([
        supabase.from('budget_items').select('id').or(`parent_category.eq."${groupName}",category.eq."${groupName}"`),
        supabase.from('assets').select('id').eq('category', groupName),
        supabase.from('user_resources').select('id').eq('category', groupName)
      ]);

      if (bErr || aErr || rErr) throw (bErr || aErr || rErr);

      const hasChildren = dbGroups.some(g => g.parent_id === group.id);
      const isUsed = (budgetItems?.length || 0) > 0 || (assets?.length || 0) > 0 || (resources?.length || 0) > 0;

      if (isUsed || hasChildren) {
        if (!window.confirm(`Hạng mục "${groupName}" đang chứa dữ liệu${hasChildren ? ' và các nhóm con' : ''}. \n\nTiếp tục xóa sẽ chuyển tất cả dữ liệu liên quan về "CHƯA PHÂN LOẠI". Bạn có chắc chắn?`)) {
          setLoading(false);
          return;
        }

        const updates = [];
        if (budgetItems?.length) {
          updates.push(supabase.from('budget_items').update({ parent_category: null }).eq('parent_category', groupName));
          updates.push(supabase.from('budget_items').update({ category: 'CHƯA PHÂN LOẠI' }).eq('category', groupName));
        }
        if (assets?.length) updates.push(supabase.from('assets').update({ category: 'CHƯA PHÂN LOẠI' }).eq('category', groupName));
        if (resources?.length) updates.push(supabase.from('user_resources').update({ category: 'CHƯA PHÂN LOẠI' }).eq('category', groupName));
        if (hasChildren) updates.push(supabase.from('app_categories').update({ parent_id: null }).eq('parent_id', group.id));

        const results = await Promise.all(updates);
        const firstErr = results.find(r => r.error)?.error;
        if (firstErr) throw firstErr;
      } else {
        if (!window.confirm(`Xác nhận xóa hạng mục "${groupName}"?`)) {
          setLoading(false);
          return;
        }
      }

      const { error: delErr } = await supabase.from('app_categories').delete().eq('id', group.id);
      if (delErr) throw delErr;

      toast({ title: 'Đã xóa', description: `Đã xóa nhóm ${groupName}` });
      await Promise.all([loadBudgetData(), loadCategories()]);
      setGroupSearch('');
    } catch (err: any) {
      toast({ title: 'Lỗi xóa nhóm', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        setLoading(true);
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
        const importedItems: any[] = [];
        for (let i = 1; i < data.length; i++) {
          if (!data[i][1]) continue;
          importedItems.push({
            name: data[i][1],
            category: data[i][2] || 'Định phí',
            year: parseInt(selectedYear),
            planned_amount: parseFloat(String(data[i][5]).replace(/[^0-9]/g, '')) || 0,
            status: 'APPROVED',
            note: data[i][6] || ''
          });
        }
        const { error } = await supabase.from('budget_items').insert(importedItems);
        if (error) throw error;
        toast({ title: 'Nhập thành công', description: `Đã nhập ${importedItems.length} hạng mục` });
        loadBudgetData();
      } catch (err: any) {
        toast({ title: 'Lỗi Excel', description: err.message, variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const handleExportCSV = () => {
    if (items.length === 0) return;
    const headers = ['Nhóm cha', 'Danh mục', 'Hạng mục', 'Dự toán', 'Thực chi'];
    let csvContent = headers.join(',') + '\n';
    items.forEach(item => {
      csvContent += `"${item.parent_category || ''}","${item.category}","${item.name}",${item.planned_amount},${item.actual_spent}\n`;
    });
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Budget_${selectedYear}.csv`);
    link.click();
  };

  const stats = useMemo(() => {
    const totalApproved = items.filter(i => i.status === 'APPROVED').reduce((sum, i) => sum + i.planned_amount, 0);
    const totalProject = items.filter(i => i.category === 'Đầu tư' && i.status !== 'APPROVED').reduce((sum, i) => sum + i.planned_amount, 0);
    const totalActual = items.reduce((sum, i) => sum + i.actual_spent, 0);
    return { 
      totalApproved, 
      totalProject, 
      totalActual, 
      totalSpent: totalActual,
      remaining: totalApproved - totalActual,
      spentPercent: totalApproved > 0 ? (totalActual / totalApproved) * 100 : 0,
      nearLimitItems: items.filter(i => i.planned_amount > 0 && (i.actual_spent / i.planned_amount) >= 0.9),
      pendingCount: items.filter(i => i.status === 'PENDING').length
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(i => i.name.toLowerCase().includes(searchTerm.toLowerCase()))
                .sort((a,b) => (a.priority || 0) - (b.priority || 0));
  }, [items, searchTerm]);

  const groupTree = useMemo(() => {
    const roots = dbGroups.filter(g => !g.parent_id);
    const buildNode = (node: AppCategory, depth: number): any[] => {
      const children = dbGroups.filter(g => g.parent_id === node.id);
      return [{ ...node, depth }, ...children.flatMap(c => buildNode(c, depth + 1))];
    };
    return roots.flatMap(r => buildNode(r, 0));
  }, [dbGroups]);

  const comparisonData = useMemo(() => {
    const nodeMap = new Map<string, any>();
    dbGroups.forEach(g => {
      nodeMap.set(g.id, { id: g.id, name: g.name, parent_id: g.parent_id, planned: 0, actual: 0, details: [], children: [], items: [] });
    });
    items.forEach(item => {
      const group = dbGroups.find(g => g.name === item.parent_category);
      if (group) {
        const node = nodeMap.get(group.id);
        if (node) {
          node.planned += item.planned_amount;
          node.actual += item.actual_spent;
          node.items.push(item);
          node.details.push(...transactions.filter(t => t.budget_item_id === item.id));
        }
      }
    });
    [...groupTree].sort((a,b) => b.depth - a.depth).forEach(info => {
      const current = nodeMap.get(info.id);
      if (current && current.parent_id) {
        const parent = nodeMap.get(current.parent_id);
        if (parent) {
          parent.planned += current.planned;
          parent.actual += current.actual;
          parent.details.push(...current.details);
        }
      }
    });
    const roots: any[] = [];
    dbGroups.forEach(g => {
      const node = nodeMap.get(g.id);
      if (node) {
        if (!g.parent_id) roots.push(node);
        else {
          const parent = nodeMap.get(g.parent_id);
          if (parent && !parent.children.includes(node)) parent.children.push(node);
        }
      }
    });
    return roots.sort((a,b) => a.name.localeCompare(b.name));
  }, [items, transactions, dbGroups, groupTree]);

  const RenderGroupTree = ({ nodes, depth = 0, isPrint = false, mode = 'analysis' }: { nodes: any[], depth?: number, isPrint?: boolean, mode?: 'analysis' | 'budget' | 'actual' | 'print' }) => {
    if (!nodes || nodes.length === 0) return null;
    return (
      <div className={cn("space-y-1", !isPrint && depth === 0 && "space-y-6")}>
        {nodes.map((node) => {
          const isGroup = depth === 0;
          return (
            <div key={node.id} className={cn("rounded-2xl transition-all", isGroup && !isPrint && "border border-zinc-100 bg-white shadow-sm p-4", !isGroup && "ml-4")}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className={cn("flex items-center justify-center rounded-xl shadow-sm", isGroup ? "w-10 h-10 bg-[#1A6B3C] text-white" : "w-7 h-7 bg-zinc-50 text-zinc-400")}>
                    {isGroup ? <Layers className="w-5 h-5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <h4 className={cn("font-black uppercase tracking-tighter", isGroup ? "text-sm text-zinc-800" : "text-[11px] text-zinc-500")}>{node.name}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  {(mode === 'budget' || mode === 'print' || mode === 'analysis') && (
                    <div className="text-right min-w-[90px]">
                      <div className="text-[8px] text-zinc-400 font-black uppercase mb-1">Dự toán</div>
                      <div className="font-mono font-black text-[#1A6B3C] text-xs">{formatCurrency(node.planned)}</div>
                    </div>
                  )}
                  {(mode === 'actual' || mode === 'print' || mode === 'analysis') && (
                    <div className="text-right border-l-2 border-zinc-100 pl-4 min-w-[90px]">
                      <div className="text-[8px] text-zinc-400 font-black uppercase mb-1">Thực tế</div>
                      <div className="font-mono font-black text-zinc-800 text-xs">{formatCurrency(node.actual)}</div>
                    </div>
                  )}
                </div>
              </div>
              {mode === 'budget' && node.items && node.items.length > 0 && (
                <div className="mt-2 ml-12 space-y-1.5 border-l-2 border-[#1A6B3C]/10 pl-4 py-1">
                  {node.items.map((item: any) => (
                    <div key={item.id} className="flex items-center justify-between p-2.5 bg-[#FAFBF9]/50 rounded-xl hover:bg-[#1A6B3C]/5">
                       <span className="text-[11px] font-bold text-zinc-600">{item.name}</span>
                       <span className="font-mono text-[10px] font-black text-[#1A6B3C]">{formatCurrency(item.planned_amount)}</span>
                    </div>
                  ))}
                </div>
              )}
              {mode === 'actual' && node.details && node.details.length > 0 && (
                <div className="mt-2 ml-12 space-y-1.5 border-l-2 border-dashed border-zinc-200 pl-4 py-1">
                  {node.details.map((d: any) => (
                    <div key={d.id} className="flex items-center justify-between p-2.5 bg-white border border-zinc-100 rounded-xl">
                       <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-zinc-700">{d.title}</span>
                          <span className="text-[8px] text-zinc-300">{new Date(d.created_at).toLocaleDateString('vi-VN')}</span>
                       </div>
                       <span className="font-mono text-[10px] font-black text-zinc-900">-{formatCurrency(d.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
              {node.children && node.children.length > 0 && <div className="mt-2"><RenderGroupTree nodes={node.children} depth={depth + 1} isPrint={isPrint} mode={mode} /></div>}
            </div>
          );
        })}
      </div>
    );
  };

  const paginatedItems = filteredItems.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6 font-['Be_Vietnam_Pro'] text-[#1A1A1A]">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { size: A4; margin: 0; }
          aside, header, nav, .no-print, [role="tablist"], button:not(.print-only), input { display: none !important; }
          body { background: white !important; padding: 0 !important; margin: 0 !important; }
          .print-content-wrapper { padding: 0 !important; width: 100% !important; background: white !important; }
        }
      ` }} />
      <input type="file" ref={fileInputRef} onChange={handleImportExcel} accept=".xlsx,.xls" className="hidden" />

      <div className="bg-white border-b -mx-6 -mt-6 px-6 pt-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#1A6B3C]/10 rounded-lg"><BarChart3 className="w-6 h-6 text-[#1A6B3C]" /></div>
            <h1 className="text-xl font-bold">Ngân Sách IT <small className="text-[#BBB] font-normal text-xs ml-1">KTT</small></h1>
          </div>
        </div>
        <div className="flex border-b">
          {[
            { id: 'overview', label: 'Tổng quan', icon: FileText },
            { id: 'edit', label: '✏ Chỉnh sửa', icon: Edit },
            { id: 'compare', label: 'So sánh & In', icon: BarChart3 },
            { id: 'print', label: 'Trình ký', icon: Printer },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as TabType)} className={cn("px-6 py-3 text-sm font-medium transition-all border-b-2 -mb-[2px]", activeTab === tab.id ? "border-[#1A6B3C] text-[#1A6B3C]" : "border-transparent text-[#888]")}>
              <div className="flex items-center gap-2"><tab.icon className="w-4 h-4" />{tab.label}</div>
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-5 gap-3">
            {[
              { label: 'NS đã duyệt', value: stats.totalApproved, color: 'blue' },
              { label: 'Dự án', value: stats.totalProject, color: 'amber' },
              { label: 'Đã thực chi', value: stats.totalSpent, color: 'green' },
              { label: 'Còn lại', value: stats.remaining, color: 'gray' },
              { label: 'Chờ duyệt', value: 0, sub: `${stats.pendingCount} hạng mục`, color: 'orange' },
            ].map((kpi, idx) => (
              <div key={idx} className="bg-white border p-3.5 rounded-xl border-l-4 shadow-sm border-l-[#1A6B3C]">
                <div className="text-[10px] text-[#BBB] font-bold uppercase mb-1">{kpi.label}</div>
                <div className="text-lg font-bold">{new Intl.NumberFormat('vi-VN').format(kpi.value)}</div>
              </div>
            ))}
          </div>

          <Card className="border-none shadow-sm rounded-xl overflow-hidden">
             <Table className="text-[12.5px]">
                <TableHeader className="bg-[#FAFBF9]">
                  <TableRow>
                    <TableHead>Tên hạng mục</TableHead>
                    <TableHead>Loại</TableHead>
                    <TableHead className="text-right">Dự toán</TableHead>
                    <TableHead className="text-right">Thực chi</TableHead>
                    <TableHead>Ghi chú</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedItems.map(item => (
                    <TableRow key={item.id}>
                      <TableCell className="font-semibold">{item.name}</TableCell>
                      <TableCell><Badge variant="outline">{item.category}</Badge></TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(item.planned_amount)}</TableCell>
                      <TableCell className="text-right font-mono text-[#1A6B3C]">{formatCurrency(item.actual_spent)}</TableCell>
                      <TableCell className="text-zinc-400 italic text-xs">{item.note}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
             </Table>
          </Card>
        </div>
      )}

      {activeTab === 'compare' && (
        <div className="grid grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-500">
           <Card className="p-0 border-none shadow-xl rounded-2xl overflow-hidden bg-white">
              <div className="p-6 bg-[#1A1A1A] text-white flex items-center gap-3">
                 <FileText className="w-5 h-5 opacity-50" />
                 <h4 className="font-black text-lg">BÁO CÁO DỰ TOÁN</h4>
              </div>
              <div className="p-8"><RenderGroupTree nodes={comparisonData} mode="budget" /></div>
           </Card>
           <Card className="p-0 border-none shadow-xl rounded-2xl overflow-hidden bg-white">
              <div className="p-6 bg-[#FAFBFF] border-b text-zinc-800 flex items-center gap-3">
                 <RefreshCw className="w-5 h-5 text-[#1A6B3C]" />
                 <h4 className="font-black text-lg">THỰC CHI PHÁT SINH</h4>
              </div>
              <div className="p-8"><RenderGroupTree nodes={comparisonData} mode="actual" /></div>
           </Card>
        </div>
      )}

      {activeTab === 'print' && (
        <div className="bg-[#f0f0f0] -mx-6 -mb-6 p-12 flex justify-center min-h-screen print-content-wrapper">
          <div className="bg-white w-[850px] shadow-2xl p-16 font-['Be_Vietnam_Pro'] space-y-12">
            <div className="flex justify-between items-start border-b-4 border-zinc-900 pb-8">
              <div>
                <h1 className="text-5xl font-black tracking-tighter mb-2">BÁO CÁO NGÂN SÁCH IT</h1>
                <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">{selectedYear}</p>
                <p className="text-xs pt-4 font-bold">Ngày lập: {new Date().toLocaleDateString('vi-VN')}</p>
              </div>
              <div className="text-right">
                <div className="w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center text-white ml-auto"><Layers /></div>
                <div className="text-[9px] font-black pt-2 opacity-50 tracking-widest">KIEN THANH TIN</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-6">
                <div className="bg-zinc-50 p-6 rounded-2xl">
                   <span className="text-[10px] font-bold text-zinc-400 block mb-1">TỔNG NS</span>
                   <span className="text-2xl font-black">{formatCurrency(stats.totalApproved + stats.totalProject)}</span>
                </div>
                <div className="bg-zinc-50 p-6 rounded-2xl">
                   <span className="text-[10px] font-bold text-zinc-400 block mb-1">THỰC CHI</span>
                   <span className="text-2xl font-black">{formatCurrency(stats.totalActual)}</span>
                </div>
                <div className="bg-[#1A6B3C]/5 p-6 rounded-2xl">
                   <span className="text-[10px] font-bold text-zinc-400 block mb-1">CÒN LẠI</span>
                   <span className="text-2xl font-black text-[#1A6B3C]">{formatCurrency(stats.remaining)}</span>
                </div>
            </div>
            <div className="space-y-6">
               <h3 className="text-sm font-black uppercase border-l-4 border-zinc-900 pl-4">Cơ cấu chi tiết</h3>
               <div className="border rounded-2xl overflow-hidden p-6"><RenderGroupTree nodes={comparisonData} mode="print" isPrint={true} /></div>
            </div>
            <div className="grid grid-cols-3 pt-24 text-center gap-16">
                <div className="space-y-16"><div className="text-[10px] uppercase font-bold text-zinc-400">Người lập phiếu</div><div className="border-b" /></div>
                <div className="space-y-16"><div className="text-[10px] uppercase font-bold text-zinc-400">Kế toán trưởng</div><div className="border-b" /></div>
                <div className="space-y-16"><div className="text-[10px] uppercase font-bold text-zinc-900">TGĐ Phê duyệt</div><div className="border-b-2 border-zinc-900" /></div>
            </div>
          </div>
        </div>
      )}

      {/* fallback UI for group management */}
      <Dialog open={showGroupDialog} onOpenChange={setShowGroupDialog}>
        <DialogContent className="max-w-[500px] p-6 rounded-2xl font-['Be_Vietnam_Pro']">
           <DialogHeader><DialogTitle>Quản lý Nhóm chi phí</DialogTitle></DialogHeader>
           <div className="py-4 space-y-4">
              <div className="flex gap-2">
                 <Input value={newGroupName} onChange={e => setNewGroupName(e.target.value)} placeholder="Tên nhóm mới..." />
                 <Button onClick={handleAddGroup} className="bg-[#1A6B3C]">Thêm</Button>
              </div>
              <div className="border rounded-xl max-h-80 overflow-auto">
                 {groupTree.map(g => (
                    <div key={g.id} className="p-3 border-b flex items-center justify-between hover:bg-zinc-50" style={{ paddingLeft: `${g.depth * 20 + 12}px` }}>
                       <span className={cn(g.depth === 0 ? "font-bold text-[#1A6B3C]" : "text-zinc-600")}>{g.name}</span>
                       <Button variant="ghost" size="icon" onClick={() => handleDeleteGroup(g.name)} className="text-red-500 h-8 w-8"><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                 ))}
              </div>
           </div>
           <DialogFooter><Button variant="outline" onClick={() => setShowGroupDialog(false)}>Đóng</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
