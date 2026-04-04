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
  Check, Layers, Loader2, X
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
  departments?: { name: string; code: string }; // For joined data
}

export interface BudgetTransaction {
  id: string;
  title: string;
  amount: number;
  status: string;
  created_at: string;
  budget_item_id: string;
  type: 'PR' | 'ASSET' | 'RESOURCE';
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

  // Form state for add/edit modal (fallback for inline)
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Đầu tư');
  const [parentCategory, setParentCategory] = useState('');
  const [plannedAmount, setPlannedAmount] = useState('0');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [priority, setPriority] = useState('0');
  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [availableDepartments, setAvailableDepartments] = useState<Department[]>([]);

  // Inline editing state
  const [editingCell, setEditingCell] = useState<{ id: string, field: keyof BudgetItem } | null>(null);

  // Group Management state
  const [showGroupDialog, setShowGroupDialog] = useState(false);
  const [groupSearch, setGroupSearch] = useState('');
  const [editingGroupName, setEditingGroupName] = useState<{ old: string, new: string } | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Categories & Groups as Tree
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
      const itDept = data.find(d => d.code === 'IT');
      if (itDept) setDepartmentId(itDept.id);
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
        query = query
          .gte('year', parseInt(selectedYear))
          .lte('year', parseInt(selectedYearEnd));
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
            type: 'MAINTENANCE' as any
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

      // Update all budget items using this group if name changed
      if (oldName !== newName) {
        const { error: updateItemsErr } = await supabase
          .from('budget_items')
          .update({ parent_category: newName })
          .eq('parent_category', oldName);
          // Removed year filter to ensure global consistency if groups are shared or moved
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
      // Check if used - NOW CHECKING ALL YEARS explicitly
      const { data: itemUsage, error: usageErr } = await supabase
        .from('budget_items')
        .select('id, year')
        .eq('parent_category', groupName);

      if (usageErr) throw usageErr;

      const hasChildren = dbGroups.some(g => g.parent_id === group.id);
      const isUsed = itemUsage && itemUsage.length > 0;

      if (isUsed || hasChildren) {
        const affectedYears = Array.from(new Set(itemUsage?.map(i => i.year))).sort();
        const yearsStr = affectedYears.length > 0 ? ` (Ảnh hưởng các năm: ${affectedYears.join(', ')})` : '';

        if (!window.confirm(`Nhóm này đang được sử dụng${yearsStr}${hasChildren ? ' và có nhóm con' : ''}. Bạn có chắc muốn xóa? Các hạng mục sẽ được chuyển về "CHƯA PHÂN LOẠI".`)) {
          return;
        }

        // Auto-reassign items cross-year
        if (isUsed) {
          const { error: updErr } = await supabase.from('budget_items').update({ parent_category: null }).eq('parent_category', groupName);
          if (updErr) throw updErr;
        }
        // Auto-reassign sub-groups to be top-level or clean them up
        if (hasChildren) {
          const { error: updCatErr } = await supabase.from('app_categories').update({ parent_id: null }).eq('parent_id', group.id);
          if (updCatErr) throw updCatErr;
        }
      } else {
        if (!window.confirm(`Xác nhận xóa nhóm "${groupName}"?`)) {
          setLoading(false);
          return;
        }
      }

      const { error: delErr } = await supabase.from('app_categories').delete().eq('id', group.id);
      if (delErr) throw delErr;

      toast({ title: 'Đã xóa', description: `Đã xóa nhóm ${groupName}` });
      
      // Explicitly await refreshes to ensure UI consistency
      await Promise.all([
        loadBudgetData(),
        loadCategories()
      ]);
      
      // Force refresh group tree search if applicable
      setGroupSearch('');
    } catch (err: any) {
      console.error('Error deleting group:', err);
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

        const sheetName = wb.SheetNames.find(n => n.includes('Budget')) || wb.SheetNames[0];
        const ws = wb.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        const importedItems: any[] = [];
        let currentCategory = 'Định phí';

        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || row.length === 0) continue;

          const firstVal = String(row[0] || '').trim().toUpperCase();
          const secondVal = String(row[1] || '').trim();

          if (firstVal === 'ĐẦU TƯ') { currentCategory = 'Đầu tư'; continue; }
          if (firstVal === 'CỐ ĐỊNH' || secondVal === 'Định phí') { currentCategory = 'Định phí'; continue; }
          if (secondVal === 'Biến phí') { currentCategory = 'Biến phí'; continue; }
          if (secondVal === 'Đào tạo') { currentCategory = 'Đào tạo'; continue; }
          if (secondVal === 'Vendor') { currentCategory = 'Vendor'; continue; }

          if (secondVal === 'HẠNG MỤC' || !secondVal || secondVal === 'STT') continue;
          if (secondVal.includes('TỔNG:')) break;

          const planned = parseFloat(String(row[5] || '0').replace(/[^0-9]/g, ''));
          if (isNaN(planned) && !secondVal) continue;

          importedItems.push({
            name: secondVal,
            category: currentCategory,
            year: parseInt(selectedYear),
            planned_amount: planned || 0,
            actual_spent: 0,
            status: 'APPROVED',
            note: (row[3] || '') + (row[6] ? ` | ${row[6]}` : '')
          });
        }

        if (importedItems.length === 0) {
          toast({ title: 'Không tìm thấy dữ liệu', description: 'Vui lòng kiểm tra lại cấu trúc file Excel', variant: 'destructive' });
          return;
        }

        const { error } = await supabase.from('budget_items').insert(importedItems);
        if (error) throw error;

        toast({ title: 'Nhập thành công', description: `Đã nhập ${importedItems.length} hạng mục từ Excel` });
        loadBudgetData();
      } catch (err: any) {
        toast({ title: 'Lỗi nhập Excel', description: err.message, variant: 'destructive' });
      } finally {
        setLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bạn có chắc muốn xóa mục này?')) return;
    try {
      const { error } = await supabase.from('budget_items').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Thành công', description: 'Đã xóa mục ngân sách' });
      loadBudgetData();
    } catch (err: any) {
      toast({ title: 'Lỗi', description: err.message, variant: 'destructive' });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const handleExportCSV = () => {
    if (items.length === 0) {
      toast({ title: 'Không có dữ liệu', description: 'Không có dữ liệu để xuất CSV', variant: 'destructive' });
      return;
    }

    const headers = ['Nhóm cha', 'Danh mục', 'Hạng mục', 'NS Dự kiến', 'Đã thực chi', 'Còn lại', 'Tỷ lệ chi', 'Trạng thái', 'Ghi chú'];
    let csvContent = headers.join(',') + '\n';

    const sortedItems = [...items].sort((a, b) => {
      const pComp = (a.parent_category || '').localeCompare(b.parent_category || '');
      if (pComp !== 0) return pComp;
      return (a.category || '').localeCompare(b.category || '');
    });

    sortedItems.forEach(item => {
      const remaining = item.planned_amount - item.actual_spent;
      const pct = item.planned_amount > 0 ? (item.actual_spent / item.planned_amount * 100).toFixed(1) + '%' : '0%';
      const row = [
        `"${item.parent_category || 'CHƯA PHÂN LOẠI'}"`,
        `"${item.category || ''}"`,
        `"${item.name || ''}"`,
        item.planned_amount,
        item.actual_spent,
        remaining,
        `"${pct}"`,
        `"${item.status || ''}"`,
        `"${(item.note || '').replace(/"/g, '""')}"`
      ];
      csvContent += row.join(',') + '\n';
    });

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Ngan_Sach_IT_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: 'Thành công', description: `Đã xuất ${items.length} hạng mục ra file CSV` });
  };

  // KPI Calculations
  const stats = useMemo(() => {
    const approved = items.filter(i => i.status === 'APPROVED');
    const projects = items.filter(i => i.category === 'Đầu tư' && i.status !== 'APPROVED');
    const pending = items.filter(i => (i.category === 'Đào tạo' || i.category === 'Vendor') && i.status === 'PENDING');

    const totalApproved = approved.reduce((sum, i) => sum + i.planned_amount, 0);
    const totalProject = projects.reduce((sum, i) => sum + i.planned_amount, 0);
    const totalSpent = items.reduce((sum, i) => sum + i.actual_spent, 0);

    const nearLimitItems = approved.filter(i => i.planned_amount > 0 && (i.actual_spent / i.planned_amount) >= 0.9);

    return {
      totalApproved,
      totalProject,
      totalSpent,
      remaining: totalApproved - totalSpent,
      pendingCount: pending.length,
      spentPercent: totalApproved > 0 ? (totalSpent / totalApproved) * 100 : 0,
      nearLimitItems
    };
  }, [items]);


  // Sort all filtered items globally by parent then category
  const filteredItems = useMemo(() => {
    const filtered = items.filter(item =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.parent_category || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    return filtered.sort((a, b) => {
      // Sort by priority first (low to high)
      if (a.priority !== b.priority) return a.priority - b.priority;
      
      const pA = a.parent_category || 'ZZZZ';
      const pB = b.parent_category || 'ZZZZ';
      const pComp = pA.localeCompare(pB);
      if (pComp !== 0) return pComp;
      return a.category.localeCompare(b.category);
    });
  }, [items, searchTerm]);

  // Build tree structure for Group Management
  const groupTree = useMemo(() => {
    const roots = dbGroups.filter(g => !g.parent_id);
    const buildNode = (node: AppCategory, depth: number): any[] => {
      const children = dbGroups.filter(g => g.parent_id === node.id);
      return [
        { ...node, depth },
        ...children.flatMap(c => buildNode(c, depth + 1))
      ];
    };
    return roots.flatMap(r => buildNode(r, 0));
  }, [dbGroups]);

  // Aggregated data for Comparison Report (Recursive Tree Rollup)
  const hierarchicalData = useMemo(() => {
    // 1. Initial Map for all category data nodes
    const nodeMap = new Map<string, any>();
    
    // Create base nodes for all groups
    dbGroups.forEach(g => {
      nodeMap.set(g.id, {
        id: g.id,
        name: g.name,
        parent_id: g.parent_id,
        planned: 0,
        actual: 0,
        details: [],
        children: []
      });
    });

    // 2. Distribute items to their immediate leaf nodes
    items.forEach(item => {
      const group = dbGroups.find(g => g.name === item.parent_category);
      if (group) {
        const node = nodeMap.get(group.id);
        if (node) {
          node.planned += item.planned_amount;
          node.actual += item.actual_spent;
          // Add transactions
          const itemTrans = transactions.filter(t => t.budget_item_id === item.id);
          node.details.push(...itemTrans);
        }
      }
    });

    // 3. Recursive Rollup (Bottom-Up)
    // process deepest nodes first
    const sortedNodes = [...groupTree].sort((a,b) => b.depth - a.depth);
    
    sortedNodes.forEach(info => {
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

    // 4. Build the final nested tree structure
    const roots: any[] = [];
    dbGroups.forEach(g => {
      const node = nodeMap.get(g.id);
      if (node) {
        if (!g.parent_id) {
          roots.push(node);
        } else {
          const parent = nodeMap.get(g.parent_id);
          if (parent && !parent.children.includes(node)) {
            parent.children.push(node);
          }
        }
      }
    });

    return roots.sort((a,b) => a.name.localeCompare(b.name));
  }, [items, transactions, dbGroups, groupTree]);

  // Recursive component for tree display in comparison and reports
  const RenderGroupTree = ({ nodes, depth = 0, isPrint = false, mode = 'comparison' }: { nodes: any[], depth?: number, isPrint?: boolean, mode?: 'analysis' | 'comparison' | 'print' }) => {
    return (
      <div className={cn("space-y-3", depth > 0 && "ml-6 border-l-2 border-zinc-100/50 pl-4 py-1")}>
        {nodes.map((node) => {
          const percent = node.planned > 0 ? (node.actual / node.planned) * 100 : 0;
          const variance = node.planned - node.actual;

          return (
            <div key={node.id} className="space-y-2">
              {mode === 'analysis' ? (
                <div className="space-y-1.5 p-3 rounded-lg hover:bg-zinc-50 transition-colors group">
                  <div className="flex justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Layers className={cn("w-3 h-3", depth === 0 ? "text-[#1A6B3C]" : "text-zinc-400")} />
                      <span className={cn("uppercase tracking-tight", depth === 0 ? "font-black text-zinc-800" : "font-bold text-zinc-500")}>
                        {node.name}
                      </span>
                    </div>
                    <span className={cn(
                      "font-bold",
                      percent > 100 ? "text-red-600" : percent > 90 ? "text-orange-600" : "text-[#1A6B3C]"
                    )}>
                      {percent.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-[#F0F0EB] rounded-full overflow-hidden shadow-inner">
                    <div className={cn(
                      "h-full transition-all duration-500",
                      percent > 100 ? "bg-red-500" : percent > 90 ? "bg-orange-500" : "bg-[#1A6B3C]"
                    )} style={{ width: `${Math.min(percent, 100)}%` }} />
                  </div>
                  <div className="grid grid-cols-3 text-[9px] text-[#888] font-medium pt-1 opacity-70 group-hover:opacity-100 transition-opacity">
                    <div>NS: <span className="text-zinc-800 font-bold">{formatCurrency(node.planned)}</span></div>
                    <div className="text-center">Chi: <span className="text-[#1A6B3C] font-bold">{formatCurrency(node.actual)}</span></div>
                    <div className="text-right">Lệch: <span className={cn("font-bold", variance < 0 ? "text-red-500" : "text-blue-500")}>
                      {formatCurrency(variance)}
                    </span></div>
                  </div>
                </div>
              ) : (
                <div className={cn(
                  "flex items-center justify-between p-3 rounded-xl transition-all",
                  depth === 0 ? "bg-zinc-50 border border-zinc-100/50" : "bg-white border-l-2 border-[#1A6B3C]/10 ml-2",
                  isPrint && "border-none p-2 bg-transparent"
                )}>
                  <div className="flex items-center gap-3">
                    <Layers className={cn("w-4 h-4", depth === 0 ? "text-[#1A6B3C]" : "text-zinc-400")} />
                    <span className={cn(
                      "text-xs uppercase tracking-tight",
                      depth === 0 ? "font-black text-zinc-800" : "font-bold text-zinc-500"
                    )}>
                      {node.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right min-w-[100px]">
                      <div className="text-[9px] text-zinc-400 font-bold uppercase leading-none mb-1">Dự toán</div>
                      <div className="font-mono font-bold text-[#1A6B3C] text-xs underline decoration-dotted">
                        {formatCurrency(node.planned)}
                      </div>
                    </div>
                    <div className="text-right border-l-2 border-zinc-50 pl-4 min-w-[100px]">
                      <div className="text-[9px] text-zinc-400 font-bold uppercase leading-none mb-1">Thực tế</div>
                      <div className="font-mono font-bold text-zinc-600 text-xs">
                        {formatCurrency(node.actual)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Render individual transactions for leaf nodes or groups in comparison mode */}
              {mode === 'comparison' && node.details && node.details.length > 0 && (
                <div className="mt-2 ml-8 space-y-2 border-l border-dashed border-zinc-200 pl-4 py-2">
                  {node.details.map((d: any) => (
                    <div key={d.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-zinc-100 shadow-sm transition-all hover:scale-[1.01] hover:shadow-md group/item">
                      <div className="flex flex-col gap-0.5 min-w-0">
                         <div className="text-[11px] font-bold text-zinc-700 truncate group-hover/item:text-[#1A6B3C]">{d.title}</div>
                         <div className="flex items-center gap-2">
                           <Badge variant="outline" className="text-[8px] h-3.5 px-1 py-0 border-none bg-slate-50 text-slate-400 font-black uppercase">{d.type}</Badge>
                           <span className="text-[9px] text-zinc-400">{new Date(d.created_at).toLocaleDateString('vi-VN')}</span>
                           {d.requester_name && <span className="text-[8px] text-zinc-300 italic">| {d.requester_name}</span>}
                         </div>
                      </div>
                      <span className="font-mono font-bold text-[10px] text-[#1A6B3C] whitespace-nowrap ml-2">-{formatCurrency(d.amount)}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Render children recursively */}
              {node.children && node.children.length > 0 && (
                <RenderGroupTree nodes={node.children} depth={depth + 1} isPrint={isPrint} mode={mode} />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // 1D Item-based pagination
  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);
  const paginatedItems = filteredItems.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedYear, searchTerm, activeTab]);

  const PaginationControls = () => (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-zinc-100 italic">
      <div className="text-[11px] text-zinc-400 font-medium tracking-tight">
        Hiển thị {Math.min(filteredItems.length, (currentPage - 1) * ITEMS_PER_PAGE + 1)}-{Math.min(filteredItems.length, currentPage * ITEMS_PER_PAGE)} trong số {filteredItems.length} hạng mục
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === 1}
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          className="h-7 px-3 text-[10px] font-bold border-zinc-200 hover:bg-zinc-50 rounded-lg shadow-sm active:scale-95 transition-all"
        >
          Trang trước
        </Button>
        <div className="flex items-center gap-1 mx-1">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={cn(
                "w-7 h-7 rounded-lg text-[10px] font-bold transition-all",
                currentPage === page
                  ? "bg-[#1A6B3C] text-white shadow-md shadow-[#1A6B3C]/20"
                  : "text-zinc-400 hover:bg-zinc-100"
              )}
            >
              {page}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === totalPages || totalPages === 0}
          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
          className="h-7 px-3 text-[10px] font-bold border-zinc-200 hover:bg-zinc-50 rounded-lg shadow-sm active:scale-95 transition-all"
        >
          Trang sau
        </Button>
      </div>
    </div>
  );

  const uniqueParentCategories = useMemo(() => {
    return Array.from(new Set(items.map(i => i.parent_category).filter(Boolean))) as string[];
  }, [items]);

  return (
    <div className="space-y-6 font-['Be_Vietnam_Pro'] text-[#1A1A1A]">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Page Size & Margins */
          @page {
            size: A4;
            margin: 0;
          }

          /* Hide All Non-Print UI */
          aside, header, nav, 
          .no-print, 
          [role="tablist"], 
          button:not(.print-only),
          input, .fixed, .shadow-xl {
            display: none !important;
          }

          /* General Layout Reset */
          body {
            background: white !important;
            color: #1A1A1A !important;
            padding: 0 !important;
            margin: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .print-content-wrapper {
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
            max-width: none !important;
            background: white !important;
          }

          /* Mockup Header Style in Print */
          .mockup-header {
            background: #1A1A1A !important;
            color: white !important;
            padding: 40px 60px !important;
            -webkit-print-color-adjust: exact !important;
          }

          /* Maintain Shadows and Borders that matter */
          .card-print {
            border: 1px solid #EDEDEB !important;
            box-shadow: none !important;
            margin-bottom: 20px !important;
            break-inside: avoid;
          }

          .font-bold { font-weight: 700 !important; }
        }
      ` }} />

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportExcel}
        accept=".xlsx,.xls"
        className="hidden"
      />

      {/* Header & Tabs */}
      <div className="bg-white border-b -mx-6 -mt-6 px-6 pt-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#1A6B3C]/10 rounded-lg">
              <BarChart3 className="w-6 h-6 text-[#1A6B3C]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1A1A1A]">Ngân Sách IT <small className="text-[#BBB] font-normal text-xs ml-1">KTT · Tflexvn</small></h1>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#999]">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-[#4CAF50] animate-pulse" />
              Realtime
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-[#4CAF50]" />
              Đã kết nối
            </div>
          </div>
        </div>

        <div className="flex border-b">
          {[
            { id: 'overview', label: 'Tổng quan', icon: FileText },
            { id: 'edit', label: '✏ Chỉnh sửa', icon: Edit },
            { id: 'reports', label: 'Báo cáo', icon: PieChart },
            { id: 'compare', label: 'So sánh & In', icon: BarChart3 },
            { id: 'print', label: 'Trình ký', icon: Printer },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={cn(
                "px-6 py-3 text-sm font-medium transition-all border-b-2 -mb-[2px]",
                activeTab === tab.id
                  ? "border-[#1A6B3C] text-[#1A6B3C]"
                  : "border-transparent text-[#888] hover:text-[#555]"
              )}
            >
              <div className="flex items-center gap-2">
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Year Filter & Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-zinc-50 p-1 rounded-lg border border-zinc-200">
            <button
              onClick={() => setIsRangeMode(false)}
              className={cn(
                "px-3 py-1 rounded-md text-[11px] font-bold transition-all",
                !isRangeMode ? "bg-white shadow-sm text-[#1A6B3C]" : "text-zinc-500 hover:text-zinc-700"
              )}
            >
              Năm đơn
            </button>
            <button
              onClick={() => setIsRangeMode(true)}
              className={cn(
                "px-3 py-1 rounded-md text-[11px] font-bold transition-all",
                isRangeMode ? "bg-white shadow-sm text-[#1A6B3C]" : "text-zinc-500 hover:text-zinc-700"
              )}
            >
              Dải năm
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Từ:</span>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="h-8 w-[80px] text-xs font-bold border-zinc-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['2024', '2025', '2026', '2027', '2028'].map(y => (
                  <SelectItem key={y} value={y}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {isRangeMode && (
              <>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Đến:</span>
                <Select value={selectedYearEnd} onValueChange={setSelectedYearEnd}>
                  <SelectTrigger className="h-8 w-[80px] text-xs font-bold border-zinc-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['2024', '2025', '2026', '2027', '2028']
                      .filter(y => parseInt(y) >= parseInt(selectedYear))
                      .map(y => (
                        <SelectItem key={y} value={y}>{y}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs font-semibold"
            onClick={handleExportCSV}
          >
            <Download className="w-3.5 h-3.5 mr-1" /> Xuất CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs font-semibold"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5 mr-1" /> Nhập từ Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs font-semibold text-[#1A6B3C] border-[#1A6B3C]/20 bg-[#1A6B3C]/5"
            onClick={() => setShowGroupDialog(true)}
          >
            <Layers className="w-3.5 h-3.5 mr-1" /> Quản lý Nhóm
          </Button>
          <Button
            size="sm"
            className="h-8 bg-[#1A6B3C] hover:bg-[#155730] text-xs font-semibold"
            onClick={() => {
              setEditingItem(null);
              setName('');
              setCategory('Đầu tư');
              setParentCategory('');
              setPlannedAmount('0');
              setNote('');
              setStatus('PENDING');
              // Default to IT if available
              const itDept = availableDepartments.find(d => d.code === 'IT');
              setDepartmentId(itDept ? itDept.id : (availableDepartments[0]?.id || null));
              setShowDialog(true);
            }}
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Thêm hạng mục
          </Button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Alerts */}
          <div className="space-y-2">
            {stats.totalProject > 0 && (
              <div className="flex gap-3 bg-[#FFF8E1] border border-[#FFE082] text-[#7A5C00] p-3 rounded-lg text-sm">
                <span className="text-lg">⚠</span>
                <p>Phát hiện <strong>{items.filter(i => i.category === 'Đầu tư' && i.status !== 'APPROVED').length}</strong> hạng mục ĐẦU TƯ — ghi chú: <em>"Đưa vào dự án — không tính chi phí cố định."</em></p>
              </div>
            )}
            {stats.nearLimitItems.map(item => (
              <div key={item.id} className="flex gap-3 bg-[#FCE4EC] border border-[#F8BBD0] text-[#880E4F] p-3 rounded-lg text-sm">
                <span className="text-lg">🚨</span>
                <p>Hạng mục <strong>{item.name}</strong> đã sử dụng <strong>{((item.actual_spent / item.planned_amount) * 100).toFixed(0)}%</strong> ngân sách ({formatCurrency(item.actual_spent)} / {formatCurrency(item.planned_amount)}).</p>
              </div>
            ))}
            {stats.pendingCount > 0 && (
              <div className="flex gap-3 bg-[#F3E5F5] border border-[#CE93D8] text-[#6A1B9A] p-3 rounded-lg text-sm">
                <span className="text-lg">📌</span>
                <p>Có <strong>{stats.pendingCount}</strong> hạng mục Đào tạo/Vendor bổ sung cần xác nhận ngân sách thực tế.</p>
              </div>
            )}
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {[
              { label: 'NS cố định đã duyệt', value: stats.totalApproved, sub: `${items.filter(i => i.status === 'APPROVED').length} hạng mục`, color: 'blue' },
              { label: 'Hạng mục Dự án', value: stats.totalProject, sub: 'Chưa tính vào NS cố định', color: 'amber' },
              { label: 'Đã thực chi', value: stats.totalSpent, sub: `${stats.spentPercent.toFixed(0)}% NS đã duyệt`, color: 'green' },
              { label: 'Còn lại', value: stats.remaining, sub: `${(100 - stats.spentPercent).toFixed(0)}% chưa dùng`, color: 'gray' },
              { label: 'Chờ duyệt (Đào tạo/V)', value: 0, sub: `${stats.pendingCount} hạng mục chờ`, color: 'orange' },
            ].map((kpi, idx) => (
              <div key={idx} className={cn(
                "bg-white border p-3.5 rounded-xl border-l-4 shadow-sm",
                kpi.color === 'blue' ? "border-l-[#1565C0]" :
                  kpi.color === 'amber' ? "border-l-[#D68910]" :
                    kpi.color === 'green' ? "border-l-[#1A6B3C]" :
                      kpi.color === 'orange' ? "border-l-[#E67E22]" : "border-l-[#BBB]"
              )}>
                <div className="text-[10px] text-[#BBB] font-bold uppercase tracking-tight mb-1">{kpi.label}</div>
                <div className={cn(
                  "text-lg font-bold leading-none",
                  kpi.color === 'blue' ? "text-[#1565C0]" :
                    kpi.color === 'amber' ? "text-[#D68910]" :
                      kpi.color === 'green' ? "text-[#1A6B3C]" :
                        kpi.color === 'orange' ? "text-[#E67E22]" : "text-[#1A1A1A]"
                )}>
                  {new Intl.NumberFormat('vi-VN').format(kpi.value)}
                </div>
                <div className="text-[10px] text-[#BBB] mt-1">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* Data Table */}
          <Card className="border-none shadow-sm overflow-hidden rounded-xl border">
            <div className="bg-[#FAFBF9] border-b px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#333]">Chi tiết ngân sách <span className="text-[#1A6B3C]">{selectedYear}</span></h3>
              <div className="flex gap-2">
                <Badge variant="outline" className="bg-[#F5F5F2] text-[#777] font-medium border-none">{items.length} hạng mục</Badge>
              </div>
            </div>
            <div className="overflow-x-auto">
              <Table className="text-[12.5px]">
                <TableHeader className="bg-[#FAFBF9]">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase w-[120px]">Hạng mục (Bộ phận)</TableHead>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase">Tên hạng mục</TableHead>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Loại chi phí</TableHead>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Trạng thái</TableHead>
                    <TableHead className="text-right text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Ngân sách</TableHead>
                    <TableHead className="text-right text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Thực chi</TableHead>
                    <TableHead className="text-right text-[10px] font-bold text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Còn lại</TableHead>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase">Ghi chú</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-[#BBB]">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />
                        Đang tải dữ liệu ngân sách...
                      </TableCell>
                    </TableRow>
                  ) : filteredItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-[#BBB] italic">Chưa có dữ liệu ngân sách cho năm {selectedYear}</TableCell>
                    </TableRow>
                  ) : (
                    paginatedItems.map((item, idx) => {
                      const prevItem = paginatedItems[idx - 1];
                      const showParent = !prevItem || prevItem.parent_category !== item.parent_category;
                      const showCat = !prevItem || prevItem.category !== item.category || showParent;

                      return (
                        <Fragment key={item.id}>
                          {showParent && (
                            <TableRow className="bg-zinc-100/50 hover:bg-zinc-100 border-y border-zinc-200">
                              <TableCell colSpan={8} className="py-2.5 px-4">
                                <div className="flex items-center gap-2">
                                  <Layers className="w-3.5 h-3.5 text-[#1A6B3C]" />
                                  <span className="font-extrabold text-[11px] uppercase tracking-[0.1em] text-[#1A6B3C]">{item.parent_category || 'CHƯA PHÂN LOẠI'}</span>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                          {showCat && (
                            <TableRow className={cn(
                              "hover:bg-transparent border-none",
                              item.category === 'Đầu tư' ? "bg-[#FFF8E1]/20" :
                                item.category === 'Định phí' ? "bg-[#E8F5E9]/20" :
                                  item.category === 'Đào tạo' ? "bg-[#F3E5F5]/20" : "bg-[#E0F2F1]/20"
                            )}>
                              <TableCell colSpan={8} className="py-2 pl-8 border-none">
                                <span className="font-bold text-[10px] uppercase tracking-wide text-[#666] opacity-70">{item.category}</span>
                              </TableCell>
                            </TableRow>
                          )}
                          <TableRow key={item.id} className="hover:bg-[#FAFBF9] border-b border-zinc-100/50">
                            <TableCell>
                              <Badge variant="secondary" className="bg-slate-100 text-[#666] border-none font-medium text-[10px]">
                                {item.departments?.name || 'Global'}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-semibold text-[#333]">
                              <div className="flex items-center gap-2 group cursor-pointer hover:text-[#1A6B3C]" onClick={() => { setSelectedItemForDetail(item); setShowDetailDialog(true); }}>
                                {item.name}
                                <BarChart3 className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn(
                                "font-semibold text-[10px] border-none px-2 py-0.5",
                                item.category === 'Đầu tư' ? "bg-[#FFF3E0] text-[#E67E22]" :
                                  item.category === 'Định phí' ? "bg-[#E8F5E9] text-[#1A6B3C]" :
                                    "bg-[#F5F5F2] text-[#777]"
                              )}>
                                {item.category}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge className={cn(
                                "font-semibold text-[10px] border-none px-2 py-0.5 shadow-none",
                                item.status === 'APPROVED' ? "bg-[#E8F5E9] text-[#1A6B3C]" :
                                  item.status === 'REJECTED' ? "bg-[#FCE4EC] text-[#C0392B]" :
                                    "bg-[#FFF8E1] text-[#D68910]"
                              )}>
                                {item.status === 'APPROVED' ? '✓ Đã duyệt' : item.status === 'REJECTED' ? 'Từ chối' : '⏳ Chờ duyệt'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-mono">{formatCurrency(item.planned_amount)}</TableCell>
                            <TableCell className="text-right font-mono text-[#1A6B3C] font-semibold">{formatCurrency(item.actual_spent || 0)}</TableCell>
                            <TableCell className="text-right font-mono font-bold text-slate-700">{formatCurrency(item.planned_amount - (item.actual_spent || 0))}</TableCell>
                            <TableCell className="text-[#888] text-[11px] italic">{item.note}</TableCell>
                          </TableRow>
                        </Fragment>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            <PaginationControls />
          </Card>

          {/* Recent Transactions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#333] flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#1A6B3C]" />
                Giao dịch gần đây (Yêu cầu mua sắm)
              </h3>
            </div>
            <div className="bg-[#FAFBF9] border rounded-xl overflow-hidden shadow-sm">
              <Table className="text-[12.5px]">
                <TableHeader className="bg-white/50">
                  <TableRow>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase">Ngày</TableHead>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase">Nội dung</TableHead>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase">Người yêu cầu</TableHead>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase text-right">Giá trị</TableHead>
                    <TableHead className="text-[10px] font-bold text-[#BBB] uppercase text-right">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-[#BBB]">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto opacity-50" />
                      </TableCell>
                    </TableRow>
                  ) : transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-[#BBB] italic">Chưa có giao dịch hoặc tài sản liên quan</TableCell>
                    </TableRow>
                  ) : (
                    transactions.map(trans => (
                      <TableRow key={trans.id} className="hover:bg-white transition-colors">
                        <TableCell className="text-[#888] font-mono whitespace-nowrap">{new Date(trans.created_at).toLocaleDateString('vi-VN')}</TableCell>
                        <TableCell>
                          <div className="font-medium text-[#333] flex items-center gap-2">
                            {trans.type === 'ASSET' ? <Layers className="w-3 h-3 text-blue-500" /> :
                              trans.type === 'RESOURCE' ? <CheckCircle2 className="w-3 h-3 text-teal-500" /> :
                                <RefreshCw className="w-3 h-3 text-orange-500" />}
                            {trans.title}
                            {trans.quantity && trans.quantity > 1 && (
                              <Badge variant="outline" className="text-[9px] h-4">SL: {trans.quantity}</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-[#666]">
                          {trans.type === 'PR' ? (trans.requester_name || '—') : (
                            <Badge variant="outline" className="text-[9px] border-none bg-slate-100 text-slate-500 uppercase tracking-tighter">
                              {trans.type}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-[#1A6B3C] whitespace-nowrap">{formatCurrency(trans.amount)}</TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <Badge variant="outline" className={cn(
                            "text-[10px] px-1.5 h-4.5 border-none shadow-none",
                            trans.status === 'PURCHASED' || trans.status === 'COMPLETED' ? "bg-[#E8F5E9] text-[#1A6B3C]" :
                              trans.status === 'APPROVED' ? "bg-[#E3F2FD] text-[#1565C0]" :
                                "bg-[#F5F5F2] text-[#777]"
                          )}>
                            {trans.status === 'PURCHASED' || trans.status === 'COMPLETED' ? 'Đã hoàn tất' :
                              trans.status === 'APPROVED' ? 'Đã duyệt' : 'Chờ xử lý'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'edit' && (
        <Card className="border shadow-sm rounded-xl">
          <div className="bg-[#FAFBF9] border-b px-4 py-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#333]">Chỉnh sửa năm <span className="text-[#1A6B3C]">{selectedYear}</span></h3>
            <div className="flex gap-2 relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Tìm hạng mục..."
                className="pl-8 h-8 text-xs bg-white"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table className="text-[12.5px]">
              <TableHeader className="bg-[#FAFBF9]">
                <TableRow>
                  <TableHead className="w-8 text-center text-[#BBB]">#</TableHead>
                  <TableHead className="text-[10px] font-bold text-[#BBB] uppercase w-[120px]">Nhóm cha</TableHead>
                  <TableHead className="text-[10px] font-bold text-[#BBB] uppercase w-[120px]">Hạng mục (Bộ phận)</TableHead>
                  <TableHead className="text-[10px] font-bold text-[#BBB] uppercase">Tên hạng mục</TableHead>
                  <TableHead className="text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Loại chi phí</TableHead>
                  <TableHead className="text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Trạng thái</TableHead>
                  <TableHead className="text-right text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Ngân sách</TableHead>
                  <TableHead className="text-right text-[10px] font-bold text-[#BBB] uppercase w-[100px]">Thực chi</TableHead>
                  <TableHead className="text-[10px] font-bold text-[#BBB] uppercase">Ghi chú</TableHead>
                  <TableHead className="text-center w-24 text-[#BBB]">⚙</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedItems.map((item, idx) => (
                  <TableRow key={item.id} className="group hover:bg-[#F0F7F3]">
                    <TableCell className="text-center text-[#BBB]">{(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}</TableCell>
                    <TableCell
                      className="cursor-pointer hover:bg-[#1A6B3C]/5 rounded transition-colors font-bold text-[#1A6B3C] uppercase text-[10px]"
                      onDoubleClick={() => setEditingCell({ id: item.id, field: 'parent_category' })}
                    >
                      {editingCell?.id === item.id && editingCell.field === 'parent_category' ? (
                        <div className="relative">
                          <select
                            autoFocus
                            className="h-7 w-full text-[10px] border-[#1A6B3C] font-bold rounded"
                            defaultValue={item.parent_category || ''}
                            onBlur={(e) => handleSave({ parent_category: e.target.value || null }, item.id)}
                            onChange={(e) => handleSave({ parent_category: e.target.value || null }, item.id)}
                          >
                            <option value="">Chọn nhóm...</option>
                            {(dbGroups.length > 0 ? dbGroups : uniqueParentCategories.map(c => ({ name: c }))).map((g: any) => (
                              <option key={g.id || g.name} value={g.name}>{g.name}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        item.parent_category || <span className="text-[#CCC] font-normal italic">Chưa phân loại</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-slate-100 text-[#666] border-none font-medium text-[10px]">
                        {item.departments?.name || 'Global'}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className="cursor-pointer hover:bg-[#1A6B3C]/5 rounded transition-colors font-semibold"
                      onDoubleClick={() => setEditingCell({ id: item.id, field: 'name' })}
                    >
                      {editingCell?.id === item.id && editingCell.field === 'name' ? (
                        <Input
                          autoFocus
                          className="h-7 text-xs border-[#1A6B3C]"
                          defaultValue={item.name}
                          onBlur={(e) => handleSave({ name: e.target.value }, item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSave({ name: (e.target as HTMLInputElement).value }, item.id);
                            if (e.key === 'Escape') setEditingCell(null);
                          }}
                        />
                      ) : (
                        <div className="flex items-center justify-between">
                          {item.name}
                          <Edit className="w-3 h-3 text-[#1A6B3C] opacity-0 group-hover:opacity-100" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <select
                        className="bg-transparent border-none focus:ring-0 text-xs"
                        value={item.category}
                        onChange={(e) => handleSave({ category: e.target.value }, item.id)}
                      >
                        {(dbCategories.length > 0 ? dbCategories.map(c => c.name) : ['Đầu tư', 'Định phí', 'Biến phí', 'Đào tạo', 'Vendor']).map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </TableCell>
                    <TableCell>
                      <select
                        className="bg-transparent border-none focus:ring-0 text-xs font-semibold"
                        value={item.status}
                        onChange={(e) => handleSave({ status: e.target.value }, item.id)}
                      >
                        <option value="PENDING">Chờ duyệt</option>
                        <option value="APPROVED">Đã duyệt</option>
                        <option value="REJECTED">Từ chối</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right font-mono underline decoration-dotted decoration-[#BBB] cursor-pointer"
                      onDoubleClick={() => setEditingCell({ id: item.id, field: 'planned_amount' })}
                    >
                      {editingCell?.id === item.id && editingCell.field === 'planned_amount' ? (
                        <Input
                          autoFocus
                          type="number"
                          className="h-7 text-xs border-[#1A6B3C] text-right"
                          defaultValue={item.planned_amount}
                          onBlur={(e) => handleSave({ planned_amount: parseInt(e.target.value) }, item.id)}
                        />
                      ) : formatCurrency(item.planned_amount)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-[#1A6B3C] font-semibold">{formatCurrency(item.actual_spent || 0)}</TableCell>
                    <TableCell
                      className="cursor-pointer hover:bg-[#1A6B3C]/5 rounded transition-colors text-[11px] text-zinc-500 italic"
                      onDoubleClick={() => setEditingCell({ id: item.id, field: 'note' })}
                    >
                      {editingCell?.id === item.id && editingCell.field === 'note' ? (
                        <Input
                          autoFocus
                          className="h-7 text-xs border-[#1A6B3C]"
                          defaultValue={item.note}
                          onBlur={(e) => handleSave({ note: e.target.value }, item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSave({ note: (e.target as HTMLInputElement).value }, item.id);
                            if (e.key === 'Escape') setEditingCell(null);
                          }}
                        />
                      ) : (
                        <div className="flex items-center justify-between gap-1 overflow-hidden">
                          <span className="truncate">{item.note || '—'}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-[#1A6B3C]"
                          onClick={() => {
                            setEditingItem(item);
                            setName(item.name);
                            setCategory(item.category);
                            setParentCategory(item.parent_category || '');
                            setPlannedAmount(item.planned_amount.toString());
                            setNote(item.note || '');
                            setPriority(item.priority?.toString() || '0');
                            setStatus(item.status);
                            setDepartmentId(item.department_id || null);
                            setShowDialog(true);
                          }}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(item.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationControls />
        </Card>
      )}

      {activeTab === 'reports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className="p-4 border shadow-sm rounded-2xl bg-white/50 backdrop-blur-sm">
            <h3 className="font-bold mb-4 text-sm uppercase tracking-wider text-[#999] flex items-center gap-2">
              <div className="w-1 h-4 bg-[#1A6B3C] rounded-full" />
              Theo Nhóm cha (Chi phí tổng - Đã cộng dồn)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <RenderGroupTree nodes={hierarchicalData} mode="analysis" />
            </div>
          </Card>
          <Card className="p-4 border shadow-sm rounded-2xl bg-white/50 backdrop-blur-sm">
            <h3 className="font-bold mb-4 text-sm uppercase tracking-wider text-[#999] flex items-center gap-2">
              <div className="w-1 h-4 bg-amber-500 rounded-full" />
              Top 5 hạng mục lớn nhất
            </h3>
            <div className="space-y-6">
              {[...items].sort((a, b) => b.planned_amount - a.planned_amount).slice(0, 5).map(item => {
                const percent = stats.totalApproved > 0 ? (item.planned_amount / stats.totalApproved) * 100 : 0;
                return (
                  <div key={item.id} className="space-y-1.5 p-2 rounded-lg hover:bg-white transition-colors">
                    <div className="flex justify-between text-xs truncate">
                      <span className="font-bold truncate mr-2 text-zinc-700">{item.name}</span>
                      <Badge variant="outline" className="text-[9px] border-none bg-zinc-100 text-zinc-500">{item.category}</Badge>
                    </div>
                    <div className="h-1.5 bg-[#F0F0EB] rounded-full overflow-hidden">
                      <div className="h-full bg-[#1A6B3C]" style={{ width: `${Math.min(percent * 2, 100)}%` }} />
                    </div>
                    <div className="text-right text-[10px] font-bold text-[#1A6B3C]">
                      {formatCurrency(item.planned_amount)}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'compare' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#333] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#1A6B3C]" />
              So sánh Ngân sách dự kiến vs Thực tế chi ({isRangeMode ? `${selectedYear} - ${selectedYearEnd}` : selectedYear})
            </h3>
            <Button
              variant="outline"
              size="sm"
              className="h-8 bg-[#1A6B3C] hover:bg-[#155730] text-white border-none shadow-sm font-bold px-4"
              onClick={() => window.print()}
            >
              <Printer className="w-3.5 h-3.5 mr-2" />
              In báo cáo này
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-0 border-none shadow-xl rounded-2xl bg-white overflow-hidden">
              <div className="p-6 bg-[#1A1A1A] text-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-lg tracking-tight uppercase">Báo cáo So sánh</h4>
                    <p className="text-[10px] text-white/50 uppercase tracking-widest leading-none mt-1">Dự toán vs Thực tế chi (Cộng dồn)</p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-3">
                <RenderGroupTree nodes={hierarchicalData} mode="comparison" />
              </div>
              <div className="mx-6 mb-6 p-4 bg-[#FAFBF9] rounded-xl border border-dashed border-zinc-200 flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">Tổng dự toán cộng dồn</span>
                  <span className="text-[9px] text-[#1A6B3C] italic">{selectedYear} · Tất cả nhóm</span>
                </div>
                <span className="text-xl font-black text-zinc-800">{formatCurrency(stats.totalApproved + stats.totalProject)}</span>
              </div>
            </Card>

            <Card className="p-0 border-none shadow-xl rounded-2xl bg-[#FAFBF9] overflow-hidden">
               <div className="p-6 bg-zinc-100/50 border-b border-zinc-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#1A6B3C] shadow-sm">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-zinc-800 tracking-tight uppercase">Thực tế phát sinh</h4>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest leading-none mt-1">Giao dịch mua sắm & Bảo trì</p>
                </div>
              </div>

              <div className="p-6 space-y-6 max-h-[600px] overflow-y-auto custom-scrollbar">
                <RenderGroupTree nodes={hierarchicalData} mode="comparison" />
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'print' && (
        <div className="bg-[#f0f0f0] -mx-6 -mb-6 p-10 flex justify-center min-h-[800px] print-content-wrapper">
          <div className="bg-white w-full max-w-[850px] shadow-2xl rounded-sm overflow-hidden space-y-0 print:shadow-none print:w-full print:max-w-none">
            {/* Print Header - MATCHING MOCKUP */}
            <div className="mockup-header bg-[#1A1A1A] p-12 text-white flex justify-between items-start">
               <div>
                  <h1 className="text-4xl font-black tracking-tighter mb-2">QUẢN LÝ NGÂN SÁCH</h1>
                  <p className="text-sm font-medium text-white/60 tracking-wide">PHÒNG BỘ PHẬN IT · {isRangeMode ? `GIAI ĐOẠN ${selectedYear} - ${selectedYearEnd}` : `NĂM TÀI CHÍNH ${selectedYear}`}</p>
                  <div className="mt-6 flex items-center gap-6">
                    <div className="bg-white/10 px-4 py-2 rounded-lg backdrop-blur-sm">
                       <span className="text-[9px] uppercase font-bold text-white/50 block">Ngày lập phiếu</span>
                       <span className="text-xs font-bold">{new Date().toLocaleDateString('vi-VN')}</span>
                    </div>
                    <div className="bg-white/10 px-4 py-2 rounded-lg backdrop-blur-sm">
                       <span className="text-[9px] uppercase font-bold text-white/50 block">Trạng thái</span>
                       <span className="text-xs font-bold">PHIẾU TRÌNH KÝ</span>
                    </div>
                  </div>
               </div>
               <div className="text-right">
                  <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center text-white mb-4">
                    <BarChart3 className="w-8 h-8" />
                  </div>
                  <div className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em]">IT Summary Report</div>
               </div>
            </div>

            <div className="p-12 space-y-8 bg-white">
              {/* Stats Summary - MOCKUP STYLE */}
              <div className="grid grid-cols-3 gap-1 py-1 rounded-2xl overflow-hidden border border-zinc-100 shadow-sm">
                 <div className="bg-[#FAFBF9] p-6 text-center border-r border-zinc-100">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Dự toán đã duyệt</span>
                    <span className="text-xl font-black text-zinc-800">{formatCurrency(stats.totalApproved)}</span>
                 </div>
                 <div className="bg-[#FAFBF9] p-6 text-center border-r border-zinc-100">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">Hạng mục Dự án</span>
                    <span className="text-xl font-black text-amber-600">{formatCurrency(stats.totalProject)}</span>
                 </div>
                 <div className="bg-[#1A6B3C]/5 p-6 text-center">
                    <span className="text-[10px] font-bold text-[#1A6B3C] uppercase tracking-widest block mb-1">Tổng cộng ngân sách</span>
                    <span className="text-xl font-black text-[#1A6B3C]">{formatCurrency(stats.totalApproved + stats.totalProject)}</span>
                 </div>
              </div>

              {/* Hierarchy Table - RECURSIVE Totals */}
              <div className="space-y-4">
                 <h3 className="text-sm font-black text-zinc-800 uppercase tracking-tighter flex items-center gap-2">
                    <div className="w-1.5 h-6 bg-[#1A6B3C] rounded-full" />
                    BẢNG CƠ CẤU CHI TIẾT (Đã cộng dồn)
                 </h3>
                 <Table className="text-[12px] border-zinc-200">
                   <TableHeader className="bg-zinc-50/50">
                     <TableRow>
                       <TableHead className="font-black text-zinc-800 w-12 text-center uppercase tracking-tighter py-4">#</TableHead>
                       <TableHead className="font-black text-zinc-800 uppercase tracking-tighter py-4">DANH MỤC / HẠNG MỤC</TableHead>
                       <TableHead className="text-right font-black text-zinc-800 uppercase tracking-tighter py-4">DỰ TOÁN</TableHead>
                       <TableHead className="text-right font-black text-zinc-800 uppercase tracking-tighter py-4">THỰC CHI</TableHead>
                       <TableHead className="text-right font-black text-zinc-800 uppercase tracking-tighter py-4">TỶ LỆ</TableHead>
                     </TableRow>
                   </TableHeader>
                   <TableBody>
                     {hierarchicalData.map((root, idx) => (
                       <Fragment key={root.id}>
                         <TableRow className="bg-zinc-50/30">
                           <TableCell className="text-center font-bold text-[#1A6B3C]">{idx + 1}</TableCell>
                           <TableCell className="font-black uppercase text-[#1A6B3C]">{root.name}</TableCell>
                           <TableCell className="text-right font-black">{formatCurrency(root.planned)}</TableCell>
                           <TableCell className="text-right font-bold text-blue-600">{formatCurrency(root.actual)}</TableCell>
                           <TableCell className="text-right font-bold text-zinc-400">
                             {root.planned > 0 ? ((root.actual / root.planned) * 100).toFixed(0) : 0}%
                           </TableCell>
                         </TableRow>
                         {root.children?.map((child: any) => (
                           <TableRow key={child.id} className="border-b border-zinc-50">
                             <TableCell />
                             <TableCell className="pl-8 text-zinc-600 flex items-center gap-2 font-medium">
                               <div className="w-1 h-3 bg-zinc-200 rounded-full" />
                               {child.name}
                             </TableCell>
                             <TableCell className="text-right text-zinc-500 font-mono">{formatCurrency(child.planned)}</TableCell>
                             <TableCell className="text-right text-zinc-400 font-mono">{formatCurrency(child.actual)}</TableCell>
                             <TableCell className="text-right text-zinc-300 font-mono">
                               {child.planned > 0 ? ((child.actual / child.planned) * 100).toFixed(0) : 0}%
                             </TableCell>
                           </TableRow>
                         ))}
                       </Fragment>
                     ))}
                   </TableBody>
                 </Table>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-12 pt-12 border-t mt-12 font-['Be_Vietnam_Pro'] px-4">
                <div className="text-center space-y-16">
                  <div>
                    <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-[0.2em] mb-2">Phòng Công nghệ (IT)</div>
                    <div className="text-[11px] font-bold text-zinc-800">Người lập biểu</div>
                  </div>
                  <div className="border-b border-zinc-200 w-full" />
                </div>
                <div className="text-center space-y-16">
                  <div>
                    <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-[0.2em] mb-2">Ban Kế toán</div>
                    <div className="text-[11px] font-bold text-zinc-800">Kế toán trưởng</div>
                  </div>
                  <div className="border-b border-zinc-200 w-full" />
                </div>
                <div className="text-center relative">
                  <div className="space-y-16">
                    <div>
                      <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-[0.2em] mb-2">Ban Giám đốc</div>
                      <div className="text-[11px] font-bold text-zinc-800">TGĐ Phê duyệt</div>
                    </div>
                    <div className="border-b border-zinc-200 w-full" />
                  </div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-4 border-[#1A6B3C] rounded-full w-24 h-24 flex flex-col items-center justify-center -rotate-12 text-[#1A6B3C] font-black text-[9px] leading-tight bg-white p-1 shadow-xl">
                    <Check className="w-8 h-8 mb-1" />
                    <span>✓ ĐÃ PHÊ DUYỆT</span>
                    <span className="text-[7px] text-zinc-400">DIGITAL SIGNATURE</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 no-print pb-6 pt-12">
                 <Button size="sm" variant="outline" className="border-zinc-200" onClick={() => window.print()}>🖨 In / PDF</Button>
                 <Button size="sm" className="bg-[#1A6B3C] hover:bg-[#155730]">✍ Hoàn tất Trình ký</Button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* fallback editor dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[500px] font-['Be_Vietnam_Pro'] px-6 py-6 border-none shadow-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#1A6B3C]" />
              {editingItem ? 'Sửa hạng mục ngân sách' : 'Thêm hạng mục mới'}
            </DialogTitle>
            <p className="text-xs text-[#999]">Nhập thông tin kế hoạch ngân sách cho năm {selectedYear}</p>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-1.5">
              <Label htmlFor="name" className="text-[10px] font-bold uppercase tracking-wide text-[#666]">Tên hạng mục *</Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Vd: Bản quyền phần mềm MS365..." className="rounded-lg h-9 border-[#E8E8E3]" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="department" className="text-[10px] font-bold uppercase tracking-wide text-[#666]">Phòng ban</Label>
              <Select
                value={departmentId?.toString() || "none"}
                onValueChange={(val) => setDepartmentId(val === "none" ? null : parseInt(val))}
              >
                <SelectTrigger id="department" className="rounded-lg h-9 border-[#E8E8E3]">
                  <SelectValue placeholder="Chọn phòng ban" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Tất cả phòng ban (Global)</SelectItem>
                  {availableDepartments.map((dept: Department) => (
                    <SelectItem key={dept.id} value={dept.id.toString()}>{dept.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="category" className="text-[10px] font-bold uppercase tracking-wide text-[#666]">Loại chi phí</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="rounded-lg h-9 border-[#E8E8E3]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(dbCategories.length > 0 ? dbCategories.map(c => c.name) : ['Đầu tư', 'Định phí', 'Biến phí', 'Đào tạo', 'Vendor']).map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5 col-span-2">
                <Label htmlFor="parent_category" className="text-[10px] font-bold uppercase tracking-wide text-[#666]">Nhóm chi phí cha</Label>
                <Select value={parentCategory} onValueChange={setParentCategory}>
                  <SelectTrigger className="rounded-lg h-9 border-[#E8E8E3]">
                    <SelectValue placeholder="Chọn nhóm cha" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">--- Không có (Cấp cao nhất) ---</SelectItem>
                    {groupTree.map((group: any) => (
                      <SelectItem key={group.id} value={group.name} className="py-2">
                        <div className="flex items-center">
                          {Array.from({ length: group.depth }).map((_, i) => (
                            <span key={i} className="inline-block w-4 h-[1px] bg-zinc-200 mr-2 shrink-0" />
                          ))}
                          <span className={cn(group.depth === 0 ? "font-bold text-[#1A6B3C]" : "text-zinc-600")}>
                            {group.name}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="status" className="text-[10px] font-bold uppercase tracking-wide text-[#666]">Trạng thái</Label>
                <div className="space-y-2">
                  <Label htmlFor="note" className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Ghi chú</Label>
                  <Input id="note" className="h-10 text-xs bg-zinc-50 border-none rounded-xl" value={note} onChange={e => setNote(e.target.value)} placeholder="Nhập ghi chú thêm..." />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority" className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Thứ tự ưu tiên</Label>
                  <Input id="priority" type="number" className="h-10 text-xs bg-zinc-50 border-none rounded-xl" value={priority} onChange={e => setPriority(e.target.value)} placeholder="0 (Mặc định)" />
                  <p className="text-[10px] text-zinc-400">Số càng nhỏ sẽ được ưu tiên hiển thị trước.</p>
                </div>
                <Select value={status} onValueChange={(val: any) => setStatus(val)}>
                  <SelectTrigger className="rounded-lg h-9 border-[#E8E8E3]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">⏳ Chờ duyệt</SelectItem>
                    <SelectItem value="APPROVED">✓ Đã duyệt</SelectItem>
                    <SelectItem value="REJECTED">❌ Từ chối</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="planned" className="text-[10px] font-bold uppercase tracking-wide text-[#666]">Dự toán kế hoạch (VNĐ)</Label>
              <Input id="planned" type="number" value={plannedAmount} onChange={e => setPlannedAmount(e.target.value)} className="rounded-lg h-9 border-[#E8E8E3]" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="note" className="text-[10px] font-bold uppercase tracking-wide text-[#666]">Ghi chú / Diễn giải</Label>
              <Input id="note" value={note} onChange={e => setNote(e.target.value)} placeholder="Hạn dùng, điều kiện, nguồn cung cấp..." className="rounded-lg h-9 border-[#E8E8E3]" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDialog(false)} disabled={submitting} className="rounded-lg border-[#E8E8E3]">Hủy</Button>
            <Button onClick={() => handleSave()} disabled={submitting} className="rounded-lg bg-[#1A6B3C] hover:bg-[#155730]">
              {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
              Lưu dữ liệu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="sm:max-w-[700px] font-['Be_Vietnam_Pro'] max-h-[85vh] flex flex-col overflow-hidden border-none shadow-2xl rounded-2xl p-0">
          <DialogHeader className="px-6 py-4 bg-[#1A6B3C]/5 border-b">
            <DialogTitle className="text-xl font-bold flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#1A6B3C]" />
                Chi tiết: {selectedItemForDetail?.name}
              </div>
              <Badge variant="outline" className="bg-white border-[#1A6B3C]/20 text-[#1A6B3C] font-bold">
                Năm {selectedYear}
              </Badge>
            </DialogTitle>
            {selectedItemForDetail && (
              <div className="flex gap-4 mt-2">
                <div className="text-xs text-[#666]">
                  <span className="font-bold">Danh mục:</span> {selectedItemForDetail.category}
                </div>
                <div className="text-xs text-[#666]">
                  <span className="font-bold">Bộ phận:</span> {selectedItemForDetail.departments?.name || 'Global'}
                </div>
              </div>
            )}
          </DialogHeader>

          <div className="flex-1 overflow-auto p-6">
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-[#F8F9F8] p-3 rounded-xl border border-dashed border-[#DDD]">
                <div className="text-[10px] text-[#BBB] font-bold uppercase mb-1">Ngân sách</div>
                <div className="text-lg font-bold">{formatCurrency(selectedItemForDetail?.planned_amount || 0)}</div>
              </div>
              <div className="bg-[#E8F5E9] p-3 rounded-xl border border-[#1A6B3C]/10">
                <div className="text-[10px] text-[#1A6B3C] font-bold uppercase mb-1">Thực chi</div>
                <div className="text-lg font-bold text-[#1A6B3C]">{formatCurrency(selectedItemForDetail?.actual_spent || 0)}</div>
              </div>
              <div className="bg-[#F5F5F2] p-3 rounded-xl border border-dashed border-[#DDD]">
                <div className="text-[10px] text-[#BBB] font-bold uppercase mb-1">Còn lại</div>
                <div className="text-lg font-bold text-[#666]">{formatCurrency((selectedItemForDetail?.planned_amount || 0) - (selectedItemForDetail?.actual_spent || 0))}</div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-bold text-[#333] flex items-center gap-2">
                Danh sách giao dịch đóng góp
              </h4>
              <div className="border rounded-xl overflow-hidden shadow-sm">
                <Table className="text-[12px]">
                  <TableHeader className="bg-[#FAFBF9]">
                    <TableRow>
                      <TableHead className="text-[10px] uppercase font-bold text-[#BBB]">Ngày</TableHead>
                      <TableHead className="text-[10px] uppercase font-bold text-[#BBB]">Nội dung</TableHead>
                      <TableHead className="text-[10px] uppercase font-bold text-[#BBB] text-right">Giá trị</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.filter(t => t.budget_item_id === selectedItemForDetail?.id).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center py-8 text-[#BBB] italic">Chưa có giao dịch ghi nhận cho mục này</TableCell>
                      </TableRow>
                    ) : (
                      transactions
                        .filter(t => t.budget_item_id === selectedItemForDetail?.id)
                        .map(t => (
                          <TableRow key={t.id} className="hover:bg-[#FAFBF9]">
                            <TableCell className="text-[#888] font-mono whitespace-nowrap">{new Date(t.created_at).toLocaleDateString('vi-VN')}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-[8px] h-3.5 border-none bg-slate-100 text-slate-500 uppercase px-1">
                                  {t.type}
                                </Badge>
                                <span className="font-medium">{t.title}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-mono font-bold text-[#1A6B3C]">{formatCurrency(t.amount)}</TableCell>
                          </TableRow>
                        ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {selectedItemForDetail?.note && (
              <div className="mt-6 p-4 bg-amber-50/50 border border-amber-100 rounded-xl">
                <h5 className="text-[10px] font-bold uppercase text-amber-700 mb-1">Ghi chú kế hoạch</h5>
                <p className="text-xs text-amber-900 leading-relaxed italic line-clamp-3">{selectedItemForDetail.note}</p>
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-4 bg-slate-50 border-t">
            <Button variant="outline" onClick={() => setShowDetailDialog(false)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Group Management Dialog */}
      <Dialog open={showGroupDialog} onOpenChange={setShowGroupDialog}>
        <DialogContent className="sm:max-w-[550px] font-['Be_Vietnam_Pro'] border-none shadow-2xl rounded-2xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 bg-[#1A6B3C]/5 border-b">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Layers className="w-5 h-5 text-[#1A6B3C]" />
              Quản lý Nhóm chi phí cha
            </DialogTitle>
            <p className="text-xs text-[#999]">Chỉnh sửa cây phân cấp ngân sách. Click vào biểu tượng sửa để thay đổi.</p>
          </DialogHeader>

          <div className="p-6 space-y-5">
            <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-200 space-y-3">
              <h4 className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider">Thêm nhóm mới</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <Plus className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                  <Input
                    placeholder="Tên nhóm mới..."
                    className="pl-8 h-9 text-xs rounded-lg border-[#E8E8E3] focus:border-[#1A6B3C] bg-white"
                    value={newGroupName}
                    onChange={e => setNewGroupName(e.target.value)}
                  />
                </div>
                <Select value={newGroupParentId || "none"} onValueChange={(val) => setNewGroupParentId(val === "none" ? null : val)}>
                  <SelectTrigger className="h-9 text-xs rounded-lg border-[#E8E8E3] bg-white">
                    <SelectValue placeholder="Chọn cấp cha (tùy chọn)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">--- Cấp cao nhất ---</SelectItem>
                    {groupTree.map((g: any) => (
                      <SelectItem key={g.id} value={g.id}>
                        {Array.from({ length: g.depth }).map((_, i) => (
                          <span key={i} className="inline-block w-3 h-[1px] bg-zinc-200 mr-1 shrink-0" />
                        ))}
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                className="w-full h-9 bg-[#1A6B3C] hover:bg-[#155730] text-[11px] font-bold shadow-sm"
                onClick={() => handleAddGroup()}
                disabled={!newGroupName.trim() || submitting}
              >
                {submitting ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Plus className="w-4 h-4 mr-2" />}
                Xác nhận thêm nhóm
              </Button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <Input
                placeholder="Tìm kiếm nhóm..."
                className="pl-9 h-10 text-xs rounded-xl bg-zinc-50 border-none ring-0 focus-visible:ring-1 focus-visible:ring-[#1A6B3C]/20"
                value={groupSearch}
                onChange={e => setGroupSearch(e.target.value)}
              />
            </div>

            <div className="border rounded-xl overflow-hidden bg-white max-h-[350px] overflow-y-auto">
              <Table>
                <TableHeader className="bg-zinc-50/80 sticky top-0 z-10 backdrop-blur-sm">
                  <TableRow>
                    <TableHead className="text-[10px] uppercase font-bold text-zinc-400 py-3">Cấu trúc nhóm (Tree View)</TableHead>
                    <TableHead className="w-28 text-center text-[10px] uppercase font-bold text-zinc-400 py-3">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {groupTree
                    .filter(cat => cat.name.toLowerCase().includes(groupSearch.toLowerCase()))
                    .map(cat => (
                      <TableRow key={cat.id} className="group hover:bg-[#1A6B3C]/5 transition-colors border-b border-zinc-50 last:border-0">
                        <TableCell className="py-2.5">
                          <div className="flex items-center gap-2" style={{ paddingLeft: `${cat.depth * 24}px` }}>
                            {cat.depth > 0 && <span className="text-zinc-300 font-light translate-y-[-2px]">└─</span>}
                            {editingGroupName && editingGroupName.old === cat.name ? (
                              <div className="flex flex-col gap-2 w-full pr-2">
                                <Input
                                  autoFocus
                                  className="h-8 text-xs border-[#1A6B3C] focus:ring-[#1A6B3C]/20"
                                  value={editingGroupName.new}
                                  onChange={e => {
                                    if (editingGroupName) {
                                      setEditingGroupName({ ...editingGroupName, new: e.target.value });
                                    }
                                  }}
                                  onKeyDown={e => {
                                    if (editingGroupName && e.key === 'Enter') handleRenameGroup(cat.name, editingGroupName.new);
                                    if (e.key === 'Escape') setEditingGroupName(null);
                                  }}
                                />
                                <Select
                                  defaultValue={cat.parent_id || "none"}
                                  onValueChange={(val) => {
                                    if (editingGroupName) {
                                      handleRenameGroup(cat.name, editingGroupName.new, val === "none" ? null : val);
                                    }
                                  }}
                                >
                                  <SelectTrigger className="h-7 text-[10px] py-0 bg-zinc-50 border-zinc-200">
                                    <SelectValue placeholder="Di chuyển cấp cha..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="none">Cấp cao nhất</SelectItem>
                                    {dbGroups.filter(g => g.id !== cat.id).map(g => (
                                      <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            ) : (
                              <div
                                className="font-medium cursor-pointer flex items-center gap-2 w-full group/text py-1"
                                onClick={() => setEditingGroupName({ old: cat.name, new: cat.name })}
                              >
                                <div className={cn(
                                  "w-6 h-6 rounded flex items-center justify-center shrink-0",
                                  cat.depth === 0 ? "bg-[#1A6B3C]/10 text-[#1A6B3C]" : "bg-zinc-100 text-zinc-400"
                                )}>
                                  <Layers className="w-3.5 h-3.5" />
                                </div>
                                <span className={cn(
                                  "flex-1 truncate",
                                  cat.depth === 0 ? "font-bold text-[#1A6B3C] uppercase" : "text-zinc-600"
                                )}>
                                  {cat.name}
                                </span>
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center py-2.5">
                          <div className="flex items-center justify-center gap-1">
                            {editingGroupName?.old === cat.name ? (
                              <>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-green-600 bg-green-50 hover:bg-green-100" onClick={() => editingGroupName && handleRenameGroup(cat.name, editingGroupName.new)}>
                                  <Check className="w-3.5 h-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-zinc-400 bg-zinc-50 hover:bg-zinc-100" onClick={() => setEditingGroupName(null)}>
                                  <X className="w-3.5 h-3.5" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-[#1A6B3C] hover:bg-[#1A6B3C]/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => setEditingGroupName({ old: cat.name, new: cat.name })}
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-red-500 hover:bg-red-50 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => handleDeleteGroup(cat.name)}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  {dbGroups.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={2} className="text-center py-12 text-zinc-400 italic bg-zinc-50/30">
                        <div className="flex flex-col items-center gap-2">
                          <Layers className="w-8 h-8 opacity-20" />
                          <span>Chưa có nhóm nào. Vui lòng thêm nhóm đầu tiên.</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          <DialogFooter className="px-6 py-4 bg-zinc-50 border-t flex items-center justify-between">
            <p className="text-[10px] text-zinc-400 italic">Mẹo: Click vào biểu tượng sửa để thay đổi tên hoặc cha của nhóm.</p>
            <Button variant="outline" className="h-9 px-6 rounded-lg text-xs" onClick={() => setShowGroupDialog(false)}>Hoàn tất</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
