import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { 
    Laptop, Users, Check, Search, X, Printer, 
    Loader2, CheckCircle, User, Plus, ChevronsUpDown 
} from 'lucide-react';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
    Dialog,
    FullScreenDialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ResourceHandoverPrintTemplate, ResourceHandoverData } from './ResourceHandoverPrintTemplate';

const WIZARD_UI_CSS = `
  .wizard-step-indicator {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    position: relative;
    z-index: 10;
  }
  .wizard-dot {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: #f4f4f5;
    color: #71717a;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 700;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    border: 2px solid transparent;
  }
  .wizard-dot.active {
    background: #dc2626;
    color: white;
    transform: scale(1.1);
    box-shadow: 0 10px 25px -5px rgba(220, 38, 38, 0.2);
  }
  .wizard-dot.completed {
    background: #991b1b;
    color: white;
  }
  .wizard-line {
    height: 2px;
    background: #f4f4f5;
    transition: all 0.6s ease;
  }
  .wizard-line.active {
    background: #dc2626;
  }
  .wizard-step-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #a1a1aa;
    transition: color 0.3s ease;
  }
  .wizard-step-label.active {
    color: #dc2626;
  }
  .wizard-card {
    border-radius: 16px;
    background: white;
    border: 1px solid #f4f4f5;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .wizard-card:hover {
    border-color: #fca5a5;
    transform: translateY(-2px);
    box-shadow: 0 12px 24px -8px rgba(220, 38, 38, 0.05);
  }
  .wizard-card.selected {
    border-color: #dc2626;
    background: #fef2f2;
  }
  .wizard-scroll-container::-webkit-scrollbar {
    width: 6px;
  }
  .wizard-scroll-container::-webkit-scrollbar-track {
    background: transparent;
  }
  .wizard-scroll-container::-webkit-scrollbar-thumb {
    background: #ef4444;
    border-radius: 10px;
  }
`;

interface Employee {
    id: string;
    name: string;
    department: string;
    position: string;
}

interface Asset {
    id: string;
    asset_code: string;
    label_asset_code?: string;
    asset_name: string;
    category: string;
    status: string;
    software_license_id?: string;
    licensing_type?: string;
    vendor_name?: string;
    subscription_renew_date?: string;
    seat_count?: number; 
    quantity_allocated?: number;
    quantity?: number; // ✅ Added for unit tracking
    created_at?: string;
    employee_id?: string | null;
}

export function AssetAssignmentWizard({
    open,
    onOpenChange,
    onSuccess
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
}) {
    const { toast } = useToast();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [showPrint, setShowPrint] = useState(false);

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [assets, setAssets] = useState<Asset[]>([]);

    const [searchEmployee, setSearchEmployee] = useState('');
    const [searchAsset, setSearchAsset] = useState('');
    const [employeeDepartmentFilter, setEmployeeDepartmentFilter] = useState('all');
    const [assetCategoryFilter, setAssetCategoryFilter] = useState('all');

    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [openEmployeePicker, setOpenEmployeePicker] = useState(false);
    const [existingBatches, setExistingBatches] = useState<any[]>([]);
    const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
    const [selectedAssets, setSelectedAssets] = useState<{ asset: Asset; instanceId: string }[]>([]);
    const [assetEmails, setAssetEmails] = useState<Record<string, string>>({}); // ✅ instanceId -> email mapping
    const [assignmentDate, setAssignmentDate] = useState<Date>(new Date());
    const [note, setNote] = useState('');
    const [assetUsernames, setAssetUsernames] = useState<Record<string, string>>({});
    const [assetPasswords, setAssetPasswords] = useState<Record<string, string>>({});
    const [assetAccessories, setAssetAccessories] = useState<Record<string, string>>({});

    const [receiptData, setReceiptData] = useState<ResourceHandoverData | null>(null);

    const loadEmployees = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('employees')
                .select('id, full_name, department, position')
                .eq('employment_status', 'ACTIVE');

            if (error) throw error;
            const mappedData = (data || []).map((p: any) => ({ 
                id: p.id,
                name: p.full_name as string,
                department: p.department as string,
                position: p.position as string
            }));
            setEmployees(mappedData);
        } catch (err: any) {
            console.error(err);
            toast({ title: "Lỗi tải nhân sự", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const loadExistingBatches = async (employeeId: string) => {
        try {
            const { data, error } = await supabase
                .from('user_resources')
                .select('batch_id, allocated_date, it_name, sender_name')
                .eq('employee_id', employeeId)
                .not('batch_id', 'is', null)
                .in('handover_status', ['NOT_STARTED', 'IN_PROGRESS'])
                .order('allocated_date', { ascending: false });

            if (error) throw error;

            // Unique batches
            const unique = Array.from(new Set(data.map(b => b.batch_id))).map(id => {
                return data.find(b => b.batch_id === id);
            });
            setExistingBatches(unique || []);
        } catch (err) {
            console.error("Error loading existing batches:", err);
        }
    };

    const loadAssets = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('assets')
                .select('id, asset_code, label_asset_code, asset_name, category, status, employee_id, software_license_id, licensing_type, vendor_name, subscription_renew_date, condition, notes, seat_count, quantity, quantity_allocated, created_at')
                // Remove strict positive status filter, instead exclude definitively unavailable items
                .not('status', 'in', ['RETIRED', 'DISPOSED', 'DAMAGED', 'LOST', 'MAINTENANCE'])
                .order('created_at', { ascending: false });

            if (error) throw error;
            
            // Filter out assigned hardware (quantity=1) and fully allocated multi-items
            const available = (data || []).filter(a => {
                const isSoftware = (a as any).category?.toUpperCase() === 'SOFTWARE';
                const quantity = Number((a as any).quantity || 1);
                const seatCount = (a as any).seat_count !== null ? Number((a as any).seat_count) : null;
                const quantityAllocated = Number((a as any).quantity_allocated || 0);
                
                // 1. Hardware - Single item (Quantity 1)
                // We check if it's officially "used" (quantity_allocated >= 1)
                // We allow it to be visible even if an employee_id is set (pre-assignment)
                if (!isSoftware && quantity === 1) {
                    return quantityAllocated < 1;
                }
                
                // 2. Hardware - Multi-item (Quantity > 1) 
                // Must have remaining capacity
                if (!isSoftware && quantity > 1) {
                    return quantityAllocated < quantity;
                }
                
                // 3. Software
                // If seatCount is null, it's unlimited. Otherwise check capacity.
                if (isSoftware) {
                    return seatCount === null || quantityAllocated < seatCount;
                }
                
                return false;
            });
            
            setAssets(available);
        } catch (err: any) {
            console.error(err);
            toast({ title: "Lỗi tải tài sản", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open) {
            setStep(1);
            setSelectedEmployee(null);
            setNote('');
            setAssetEmails({});
            setAssetUsernames({});
            setAssetPasswords({});
            setAssetAccessories({});
            setShowPrint(false);
            // Reset filters to ensure new assets are visible
            setSearchAsset('');
            setAssetCategoryFilter('all');
            setSearchEmployee('');
            setEmployeeDepartmentFilter('all');
            loadEmployees();
        }
    }, [open]);

    useEffect(() => {
        if (step === 2) {
            loadAssets();
        }
    }, [step]);

    useEffect(() => {
        if (selectedEmployee) {
            loadExistingBatches(selectedEmployee.id);
        } else {
            setExistingBatches([]);
            setSelectedBatchId(null);
        }
    }, [selectedEmployee]);

    const uniqueEmployeeDepartments = Array.from(new Set(employees.map(e => e.department).filter(Boolean))).sort() as string[];

    const filteredEmployees = employees.filter(e => {
        // Search by name or department (if not using the new dropdown)
        const matchesSearch = !searchEmployee || 
            e.name?.toLowerCase().includes(searchEmployee.toLowerCase()) ||
            e.department?.toLowerCase().includes(searchEmployee.toLowerCase()) ||
            e.id?.toLowerCase().includes(searchEmployee.toLowerCase());
        
        const matchesDept = employeeDepartmentFilter === 'all' || e.department === employeeDepartmentFilter;
        
        return matchesSearch && matchesDept;
    });

    // ─── SAFE DB HELPERS ──────────────────────────────────────────────────
    const safeInsertUserResources = async (payload: any[]) => {
        // Try the insert
        const { data, error } = await supabase.from('user_resources').insert(payload);
        
        if (error && (error.message?.includes('column') || (error as any).code === 'PGRST204')) {
            console.warn("Retrying with stripped payload due to schema mismatch:", error.message);
            // Identify which columns failed (usually device_serial based on our research)
            const retryPayload = payload.map(row => {
                const r = { ...row };
                // Move device_serial to details if it's causing issues
                if (r.device_serial && !r.details?.device_serial) {
                   r.details = { ...r.details, device_serial: r.device_serial };
                }
                delete r.device_serial;
                // Repeat for others if needed, but device_serial is the prime suspect
                return r;
            });
            return await supabase.from('user_resources').insert(retryPayload);
        }
        return { data, error };
    };

    const uniqueAssetCategories = Array.from(new Set(assets.map(a => a.category).filter(Boolean))).sort() as string[];

    const filteredAssets = assets.filter(a => {
        // 1. Search filter
        const matchesSearch = !searchAsset ||
                             a.asset_name?.toLowerCase().includes(searchAsset.toLowerCase()) ||
                             a.asset_code?.toLowerCase().includes(searchAsset.toLowerCase());
        if (!matchesSearch) return false;

        // 2. Category filter
        const matchesCategory = assetCategoryFilter === 'all' || a.category === assetCategoryFilter;
        if (!matchesCategory) return false;

        // 2. Availability filter (Consistency with loadAssets)
        // Since loadAssets already excludes unavailable items, we only double-check capacity here 
        // without blocking based on the stale employee_id field.
        const isSoftware = a.category?.toUpperCase() === 'SOFTWARE';
        const quantity = Number(a.quantity || 1);
        const seatCount = a.seat_count !== null ? Number(a.seat_count) : null;
        const quantityAllocated = Number(a.quantity_allocated || 0);
        
        if (!isSoftware && quantity === 1) {
            // Hardware with quantity 1 is available if quantityAllocated is 0
            return quantityAllocated < 1;
        }
        
        if (!isSoftware && quantity > 1) {
            return quantityAllocated < quantity;
        }
        
        if (isSoftware) {
            return seatCount === null || quantityAllocated < seatCount;
        }

        return false;
    });

    const toggleAssetSelection = (asset: Asset) => {
        const isSoftware = asset.category?.toUpperCase() === 'SOFTWARE';
        
        setSelectedAssets(prev => {
            if (isSoftware) {
                // For software, we allow adding another instance if space remains
                const currentInstances = prev.filter(a => a.asset.id === asset.id).length;
                const availSeats = asset.seat_count ? (asset.seat_count - (asset.quantity_allocated || 0)) : Infinity;
                
                if (currentInstances < availSeats) {
                    return [...prev, { asset, instanceId: crypto.randomUUID() }];
                } else {
                    toast({ 
                        title: "Hết chỗ", 
                        description: "Không thể chọn thêm seat cho phần mềm này.",
                        variant: "destructive"
                    });
                    return prev;
                }
            } else {
                // For hardware, toggle as usual (only one instance per asset record)
                const exists = prev.find(a => a.asset.id === asset.id);
                if (exists) {
                    return prev.filter(a => a.asset.id !== asset.id);
                } else {
                    const instanceId = asset.id;
                    setAssetAccessories(prev => ({
                        ...prev,
                        [instanceId]: (asset as any).notes || ''
                    }));
                    return [...prev, { asset, instanceId }];
                }
            }
        });
    };

    const removeAssetInstance = (instanceId: string) => {
        setSelectedAssets(prev => prev.filter(i => i.instanceId !== instanceId));
        setAssetEmails(prev => {
            const next = { ...prev };
            delete next[instanceId];
            return next;
        });
        setAssetUsernames(prev => {
            const next = { ...prev };
            delete next[instanceId];
            return next;
        });
        setAssetPasswords(prev => {
            const next = { ...prev };
            delete next[instanceId];
            return next;
        });
        setAssetAccessories(prev => {
            const next = { ...prev };
            delete next[instanceId];
            return next;
        });
    };

    const handleAssign = async () => {
        if (!selectedEmployee || selectedAssets.length === 0) return;

        try {
            setSubmitting(true);
            // Logic for Batch ID: Use selected one, or check for next numeric BBBG-XXXXX
            let finalBatchId = selectedBatchId;
            if (!finalBatchId) {
                try {
                    const { data } = await supabase
                        .from('user_resources')
                        .select('batch_id')
                        .ilike('batch_id', 'BBBG-%')
                        .order('batch_id', { ascending: false })
                        .limit(1);
                    
                    if (data && data.length > 0 && data[0].batch_id) {
                        const match = data[0].batch_id.match(/BBBG-(\d+)/);
                        if (match) {
                            const nextNum = parseInt(match[1]) + 1;
                            finalBatchId = `BBBG-${nextNum.toString().padStart(5, '0')}`;
                        }
                    }
                } catch (e) {
                    console.warn("Failed to generate incrementing ID, falling back to date-based.", e);
                }
                
                if (!finalBatchId) {
                    finalBatchId = `BBBG-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000)}`;
                }
            }

            const assignments = selectedAssets.map(({ asset, instanceId }) => {
                const isSoftware = asset.category?.toUpperCase() === 'SOFTWARE';
                return {
                    resource_type: isSoftware ? 'SOFTWARE_LICENSE' : 'HARDWARE_DEVICE',
                    resource_name: asset.asset_name,
                    license_key: isSoftware ? asset.software_license_id : null,
                    expiry_date: asset.subscription_renew_date,
                    vendor_name: asset.vendor_name,
                    related_asset_id: asset.id,
                    employee_id: selectedEmployee.id,
                    allocated_date: format(assignmentDate, 'yyyy-MM-dd'),
                    notes: note,
                    status: 'ACTIVE',
                    handover_status: 'COMPLETED',
                    registered_email: assetEmails[instanceId] || null,
                    username: assetUsernames[instanceId] || null,
                    password: assetPasswords[instanceId] || null,
                    batch_id: finalBatchId,
                    details: {
                         device_serial: isSoftware ? null : asset.asset_code,
                         condition: (asset as any).condition || 'Tốt',
                         accessories: assetAccessories[instanceId] || null,
                         _source_id: selectedEmployee.id,
                         _employee_name: selectedEmployee.name,
                         _employee_dept: selectedEmployee.department,
                         _employee_pos: selectedEmployee.position
                    }
                };
            });

            const { error: insertError } = await safeInsertUserResources(assignments);

            if (insertError) throw insertError;

            
            // Update asset status/employee_id for quantity=1 items
            const assetsToUpdate = selectedAssets
                .filter(({ asset }) => asset.category?.toUpperCase() !== 'SOFTWARE' && (asset.quantity || 1) === 1);
            
            if (assetsToUpdate.length > 0) {
                const ids = assetsToUpdate.map(({ asset }) => asset.id);
                const { error: updateError } = await supabase
                    .from('assets')
                    .update({ 
                        employee_id: selectedEmployee.id,
                        status: 'ALLOCATED',
                        quantity_allocated: 1
                    })
                    .in('id', ids);

                if (updateError) throw updateError;
            }

            // Increment quantity_allocated for multi-item or software assets
            const multiAssets = selectedAssets
                .filter(({ asset }) => asset.category?.toUpperCase() === 'SOFTWARE' || (asset.quantity || 1) > 1);
            
            if (multiAssets.length > 0) {
                // Group by asset ID to handle multiple seats of same license
                const counts: Record<string, number> = {};
                multiAssets.forEach(({ asset }) => {
                    counts[asset.id] = (counts[asset.id] || 0) + 1;
                });

                for (const assetId in counts) {
                    // We need to fetch current quantity_allocated first or use rpc
                    const asset = assets.find(a => a.id === assetId);
                    if (asset) {
                        const newAllocated = (asset.quantity_allocated || 0) + counts[assetId];
                        const { error: qtyError } = await supabase
                            .from('assets')
                            .update({ quantity_allocated: newAllocated })
                            .eq('id', assetId);
                        
                        if (qtyError) console.error("Failed to update quantity_allocated for", assetId, qtyError);
                    }
                }
            }

            toast({ title: "Cấp phát thành công!", description: `Đã bàn giao ${selectedAssets.length} hạng mục.` });

            setReceiptData({
                id: finalBatchId,
                created_at: assignmentDate.toISOString(),
                employee_code: '-',
                employee_name: selectedEmployee.name,
                department: selectedEmployee.department,
                position: selectedEmployee.position,
                resources: selectedAssets.map(({ asset: a, instanceId: iid }) => ({
                    resource_name: a.asset_name,
                    resource_type: a.category === 'SOFTWARE' ? 'SOFTWARE_LICENSE' : 'HARDWARE_DEVICE',
                    username: assetUsernames[iid] || '',
                    email: assetEmails[iid] || '', 
                    password: assetPasswords[iid] || '',
                    accessories: assetAccessories[iid] || '',
                    license_key: a.software_license_id,
                    device_serial: a.category === 'SOFTWARE' ? '' : a.asset_code,
                    allocated_date: format(assignmentDate, 'dd/MM/yyyy'),
                    expiry_date: a.subscription_renew_date ? format(new Date(a.subscription_renew_date), 'dd/MM/yyyy') : 'Không có'
                }))
            });

            setStep(3);
            if (onSuccess) onSuccess();

        } catch (err: any) {
            console.error(err);
            toast({ title: "Lỗi cấp phát", description: err.message, variant: "destructive" });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <FullScreenDialogContent className="flex flex-col p-0 border-none overflow-hidden bg-white">
                <style>{WIZARD_UI_CSS}</style>
                <DialogHeader className="p-8 pb-4 bg-red-50/50 border-b border-red-100/50">
                    <div className="flex justify-between items-start">
                        <div>
                            <DialogTitle className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
                                <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-red-200">
                                    <Laptop className="w-5 h-5" />
                                </div>
                                Cấp phát Tài sản
                            </DialogTitle>
                            <DialogDescription className="text-slate-500 mt-2 text-sm ml-12">
                                Bàn giao thiết bị cho nhân sự theo quy trình đồng bộ.
                            </DialogDescription>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onOpenChange(false)}
                            className="rounded-full hover:bg-slate-100 transition-colors -mt-2 -mr-2"
                        >
                            <X className="w-6 h-6 text-slate-400" />
                        </Button>
                    </div>

                    <div className="flex items-center justify-center gap-4 mt-8 max-w-2xl mx-auto px-4">
                        <div className="wizard-step-indicator">
                            <div className={`wizard-dot ${step === 1 ? 'active' : step > 1 ? 'completed' : ''}`}>
                                {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                            </div>
                            <span className={`wizard-step-label ${step === 1 ? 'active' : ''}`}>Chọn nhân sự</span>
                        </div>
                        <div className={`wizard-line flex-1 ${step > 1 ? 'active' : ''}`} />
                        <div className="wizard-step-indicator">
                            <div className={`wizard-dot ${step === 2 ? 'active' : step > 2 ? 'completed' : ''}`}>
                                {step > 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
                            </div>
                            <span className={`wizard-step-label ${step === 2 ? 'active' : ''}`}>Chọn thiết bị</span>
                        </div>
                        <div className={`wizard-line flex-1 ${step > 2 ? 'active' : ''}`} />
                        <div className="wizard-step-indicator">
                            <div className={`wizard-dot ${step === 3 ? 'active' : ''}`}>3</div>
                            <span className={`wizard-step-label ${step === 3 ? 'active' : ''}`}>Xác nhận</span>
                        </div>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-hidden">
                    {step === 1 && (
                        <div className="h-full overflow-y-auto p-8 wizard-scroll-container">
                            <div className="w-full space-y-6">
                                <div className="flex items-center justify-between mb-2">
                                    <h4 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                                        <Users className="w-4 h-4" />
                                        Danh sách Nhân viên
                                    </h4>
                                    <Badge variant="secondary" className="font-normal text-xs bg-zinc-100 text-zinc-600 border-none">
                                        {filteredEmployees.length} nhân sự
                                    </Badge>
                                </div>
                                
                                <div className="flex flex-col sm:flex-row gap-4 items-center">
                                    <div className="relative group flex-1 w-full">
                                        <Popover open={openEmployeePicker} onOpenChange={setOpenEmployeePicker}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    role="combobox"
                                                    aria-expanded={openEmployeePicker}
                                                    className="w-full h-12 justify-between bg-zinc-100/50 border-zinc-200 rounded-xl px-4 hover:bg-zinc-100 transition-all font-normal"
                                                >
                                                    <div className="flex items-center gap-3 overflow-hidden">
                                                        <Search className="h-4 w-4 text-zinc-400 shrink-0" />
                                                        <span className="truncate">
                                                            {selectedEmployee ? selectedEmployee.name : "Tìm và chọn nhân sự..."}
                                                        </span>
                                                    </div>
                                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 z-[1000]" align="start">
                                                <Command className="w-full">
                                                    <CommandInput 
                                                        placeholder="Nhập tên hoặc bộ phận..." 
                                                        onValueChange={setSearchEmployee}
                                                    />
                                                    <CommandList className="max-h-[300px]">
                                                        <CommandEmpty>Không tìm thấy nhân sự phù hợp.</CommandEmpty>
                                                        <CommandGroup heading="Danh sách nhân sự">
                                                            {filteredEmployees.map((emp) => (
                                                                <CommandItem
                                                                    key={emp.id}
                                                                    value={`${emp.name} ${emp.department} ${emp.id}`}
                                                                    onSelect={() => {
                                                                        setSelectedEmployee(emp);
                                                                        setOpenEmployeePicker(false);
                                                                    }}
                                                                    className="flex items-center gap-3 p-3 cursor-pointer"
                                                                >
                                                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${selectedEmployee?.id === emp.id ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                                                        <User className="w-4 h-4" />
                                                                    </div>
                                                                    <div className="flex-1 overflow-hidden">
                                                                        <div className="font-medium truncate">{emp.name}</div>
                                                                        <div className="text-[10px] text-zinc-400 uppercase tracking-tighter">{emp.department} • {emp.position}</div>
                                                                    </div>
                                                                    {selectedEmployee?.id === emp.id && (
                                                                        <Check className="h-4 w-4 text-red-600" />
                                                                    )}
                                                                </CommandItem>
                                                            ))}
                                                        </CommandGroup>
                                                    </CommandList>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                    <div className="w-full sm:w-64">
                                        <Select value={employeeDepartmentFilter} onValueChange={setEmployeeDepartmentFilter}>
                                            <SelectTrigger className="h-12 bg-zinc-100/50 border-zinc-200 rounded-xl">
                                                <SelectValue placeholder="Tất cả bộ phận" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Tất cả bộ phận</SelectItem>
                                                {uniqueEmployeeDepartments.map(dept => (
                                                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {selectedEmployee && (
                                    <div className="mt-8 pt-8 border-t border-slate-100 animate-in fade-in slide-in-from-top-4 duration-500">
                                        <div className="flex items-center justify-between mb-4 px-1">
                                            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-tight">
                                                <Printer className="w-4 h-4 text-red-600" />
                                                ĐỢT BÀN GIAO (BẢN GHI)
                                            </h4>
                                            <Badge variant="outline" className="text-[10px] font-bold py-0 h-5 bg-white text-slate-500">
                                                {existingBatches.length > 0 ? `${existingBatches.length} ĐỢT ĐANG TREO` : "ĐỢT MỚI"}
                                            </Badge>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div 
                                                onClick={() => setSelectedBatchId(null)}
                                                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between ${!selectedBatchId ? 'border-red-600 bg-red-50 shadow-md shadow-red-100' : 'border-slate-100 bg-slate-50 hover:border-slate-300'}`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${!selectedBatchId ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                                        <Plus className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-sm">Tạo đợt bàn giao mới</div>
                                                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-medium mt-0.5">Một biên bản BBBG mới hoàn toàn</div>
                                                    </div>
                                                </div>
                                                {!selectedBatchId && <CheckCircle className="w-5 h-5 text-red-600 shrink-0" />}
                                            </div>

                                            {existingBatches.map((batch) => (
                                                <div 
                                                    key={batch.batch_id}
                                                    onClick={() => {
                                                        setSelectedBatchId(batch.batch_id);
                                                        if (batch.allocated_date) setAssignmentDate(new Date(batch.allocated_date));
                                                    }}
                                                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between ${selectedBatchId === batch.batch_id ? 'border-red-600 bg-red-50 shadow-md shadow-red-100' : 'border-slate-100 bg-slate-50 hover:border-slate-300'}`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${selectedBatchId === batch.batch_id ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                                            <CheckCircle className="w-5 h-5" />
                                                        </div>
                                                        <div className="overflow-hidden">
                                                            <div className="font-bold text-sm truncate">{batch.batch_id}</div>
                                                            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-medium mt-0.5 truncate">
                                                                Ngày: {batch.allocated_date ? format(new Date(batch.allocated_date), 'dd/MM/yyyy') : "—"} • IT: {batch.it_name || "—"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {selectedBatchId === batch.batch_id && <CheckCircle className="w-5 h-5 text-red-600 shrink-0" />}
                                                </div>
                                            ))}
                                        </div>

                                        {existingBatches.length > 0 && selectedBatchId && (
                                            <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 flex items-start gap-2 animate-in slide-in-from-left-2 duration-300">
                                                <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                                                <span>
                                                    <strong>Lưu ý:</strong> Tài sản mới sẽ được thêm vào biên bản <strong>{selectedBatchId}</strong>. Ngày cấp phát sẽ được đồng bộ theo biên bản này.
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6 pb-4">
                                    {loading ? (
                                        <div className="col-span-full py-20 text-center">
                                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-zinc-300" />
                                            <p className="text-sm text-zinc-400 mt-2">Đang tải danh sách...</p>
                                        </div>
                                    ) : filteredEmployees.length === 0 ? (
                                        <div className="col-span-full py-20 text-center border-2 border-dashed border-zinc-100 rounded-2xl">
                                            <p className="text-sm text-zinc-400">Không tìm thấy nhân sự phù hợp</p>
                                        </div>
                                    ) : (
                                        filteredEmployees.map(emp => (
                                            <div
                                                key={emp.id}
                                                onClick={() => setSelectedEmployee(emp)}
                                                className={`wizard-card p-5 cursor-pointer flex items-center gap-4 ${selectedEmployee?.id === emp.id ? 'selected bg-red-50 border-red-600 ring-1 ring-red-600' : ''}`}
                                            >
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center overflow-hidden shrink-0 ${selectedEmployee?.id === emp.id ? 'bg-red-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}>
                                                    <User className="w-6 h-6" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className={`font-semibold text-[15px] truncate ${selectedEmployee?.id === emp.id ? 'text-red-900' : 'text-slate-900'}`}>{emp.name}</div>
                                                    <div className="text-xs text-slate-500 mt-0.5 truncate uppercase tracking-wider font-medium">
                                                        {emp.department}
                                                    </div>
                                                </div>
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${selectedEmployee?.id === emp.id ? 'bg-red-600 border-red-600 shadow-sm shadow-red-200' : 'border-slate-200'}`}>
                                                    {selectedEmployee?.id === emp.id && <Check className="h-3 w-3 text-white" />}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="flex h-full overflow-hidden bg-zinc-50/30">
                            {/* Assets Selection list */}
                            <div className="flex-1 flex flex-col min-w-0 p-8">
                                <div className="flex items-center justify-between mb-4">
                                    <h4 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                                        <Laptop className="w-4 h-4" />
                                        Thiết bị / Tài khoản sẵn sàng
                                    </h4>
                                    <Badge variant="outline" className="text-zinc-500 font-normal border-zinc-200 bg-white">
                                        {filteredAssets.length} hạng mục
                                    </Badge>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-4 items-center mb-6">
                                    <div className="relative group flex-1 w-full">
                                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                                        <Input
                                            placeholder="Tìm mã hoặc tên thiết bị..."
                                            value={searchAsset}
                                            onChange={(e) => setSearchAsset(e.target.value)}
                                            className="pl-10 h-11 bg-white border-zinc-200 focus:ring-2 focus:ring-zinc-900/5 rounded-xl transition-all"
                                        />
                                    </div>
                                    <div className="w-full sm:w-56">
                                        <Select value={assetCategoryFilter} onValueChange={setAssetCategoryFilter}>
                                            <SelectTrigger className="h-11 bg-white border-zinc-200 rounded-xl">
                                                <SelectValue placeholder="Tất cả danh mục" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Tất cả danh mục</SelectItem>
                                                {uniqueAssetCategories.map(cat => (
                                                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="flex-1 overflow-y-auto space-y-2.5 wizard-scroll-container pr-2 pb-4">
                                    {loading ? (
                                        <div className="py-20 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-zinc-300" /></div>
                                    ) : filteredAssets.length === 0 ? (
                                        <div className="py-20 text-center border-2 border-dashed border-zinc-100 rounded-3xl bg-white">
                                            <p className="text-sm text-zinc-400">Kho hiện tại chưa có hạng mục sẵn sàng</p>
                                        </div>
                                    ) : (
                                        filteredAssets.map(asset => {
                                            const isSelected = selectedAssets.some(i => i.asset.id === asset.id);
                                            const selectCount = selectedAssets.filter(i => i.asset.id === asset.id).length;
                                            
                                            return (
                                                <div
                                                    key={asset.id}
                                                    onClick={() => toggleAssetSelection(asset)}
                                                    className={`wizard-card p-4 flex items-center justify-between group cursor-pointer bg-white ${isSelected ? 'selected ring-1 ring-red-600 border-red-600 bg-red-50/30' : ''}`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${asset.category === 'SOFTWARE' ? 'bg-purple-50 text-purple-600' : 'bg-slate-100 text-slate-600'}`}>
                                                            {asset.category === 'SOFTWARE' ? <CheckCircle className="w-5 h-5" /> : <Laptop className="w-5 h-5" />}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-[14px] text-zinc-900 group-hover:text-red-700 transition-colors truncate">
                                                                {asset.asset_name}
                                                            </div>
                                                            <div className="flex items-center gap-2 mt-0.5">
                                                                <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 font-bold bg-white text-zinc-500 border-zinc-200">
                                                                    {asset.asset_code}
                                                                </Badge>
                                                                {asset.label_asset_code && asset.label_asset_code !== asset.asset_code && (
                                                                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 font-bold bg-zinc-100 text-zinc-800 border-zinc-300">
                                                                        🏷️ {asset.label_asset_code}
                                                                    </Badge>
                                                                )}
                                                                {asset.category?.toUpperCase() === 'SOFTWARE' ? (
                                                                    <Badge variant="secondary" className="text-[9px] py-0 h-4 bg-purple-50 text-purple-600 border-none font-bold">
                                                                        SEAT: {(asset.quantity_allocated || 0) + selectCount}/{asset.seat_count || '∞'}
                                                                    </Badge>
                                                                ) : (
                                                                    (asset.quantity || 1) > 1 && (
                                                                        <Badge variant="secondary" className="text-[9px] py-0 h-4 bg-blue-50 text-blue-600 border-none font-bold">
                                                                            KHO: {(asset.quantity_allocated || 0) + selectCount}/{asset.quantity}
                                                                        </Badge>
                                                                    )
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${isSelected ? 'bg-red-600 border-red-600 shadow-sm shadow-red-100' : 'border-slate-200 group-hover:border-red-300'}`}>
                                                        {isSelected ? (
                                                            (asset.category?.toUpperCase() === 'SOFTWARE' || (asset.quantity || 1) > 1) ? (
                                                                <span className="text-[10px] text-white font-bold">{selectCount}</span>
                                                            ) : (
                                                                <Check className="h-3 w-3 text-white" />
                                                            )
                                                        ) : (
                                                            <Plus className="h-3 w-3 text-slate-300" />
                                                        )}
                                                    </div>
                                                </div>
                                            )
                                        })
                                    )}
                                </div>
                            </div>

                            {/* Summary / Allocation Form */}
                            <div className="w-[360px] flex flex-col bg-white border-l border-zinc-100 shadow-[-4px_0_20px_rgba(0,0,0,0.02)]">
                                <div className="p-6 border-b flex justify-between items-center bg-zinc-50/50">
                                    <div className="flex items-center gap-2">
                                        <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-tight">Danh sách cấp</h4>
                                        <Badge className="bg-zinc-900 text-white border-none h-5 px-2 text-[11px]">{selectedAssets.length}</Badge>
                                    </div>
                                    {selectedAssets.length > 0 && (
                                        <button onClick={() => setSelectedAssets([])} className="text-xs text-zinc-400 hover:text-red-500 font-medium transition-colors">Xóa hết</button>
                                    )}
                                </div>
                                
                                <div className="flex-1 overflow-y-auto p-6 space-y-3 wizard-scroll-container">
                                    {selectedAssets.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-center py-10">
                                            <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mb-4">
                                                <Laptop className="w-8 h-8 text-zinc-200" />
                                            </div>
                                            <p className="text-sm font-medium text-zinc-400">Vui lòng chọn hạng mục<br/>từ danh sách bên trái</p>
                                        </div>
                                    ) : (
                                        selectedAssets.map(({ asset, instanceId }) => (
                                                <div key={instanceId} className="flex flex-col gap-2 w-full pr-2 animate-in fade-in slide-in-from-right-2 duration-300">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3 min-w-0 pr-2">
                                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border font-mono text-[10px] bg-white ${asset.category === 'SOFTWARE' ? 'text-indigo-500 border-indigo-100' : 'text-zinc-400 border-zinc-100'}`}>
                                                                {asset.category === 'SOFTWARE' ? 'SW' : 'HW'}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-xs font-bold text-zinc-900 truncate" title={asset.asset_name}>{asset.asset_name}</p>
                                                                <p className="text-[10px] text-zinc-400 font-mono mt-0.5">{asset.asset_code}</p>
                                                            </div>
                                                        </div>
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                removeAssetInstance(instanceId);
                                                            }} 
                                                            className="p-1.5 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                                        >
                                                            <X className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                    
                                                    {/* Software Details Input (Email/Account) */}
                                                    {(asset.category === 'SOFTWARE' || (asset.quantity || 1) > 1) && (
                                                        <div className="pl-11 pr-1">
                                                            <Input
                                                                placeholder={asset.category === 'SOFTWARE' ? "Email / Tên tài khoản..." : "SN / Ghi chú riêng..."}
                                                                value={assetEmails[instanceId] || ''}
                                                                onChange={(e) => setAssetEmails(prev => ({ ...prev, [instanceId]: e.target.value }))}
                                                                className="h-8 text-[11px] bg-white border-zinc-200 focus:ring-zinc-900/5 rounded-lg"
                                                            />
                                                        </div>
                                                    )}

                                                    {asset.category !== 'SOFTWARE' && (asset.quantity || 1) === 1 && (
                                                        <div className="pl-11 pr-1 space-y-2 mt-1">
                                                            <div className="flex gap-2">
                                                                <Input
                                                                    placeholder="User đăng nhập máy..."
                                                                    value={assetUsernames[instanceId] || ''}
                                                                    onChange={(e) => setAssetUsernames(prev => ({ ...prev, [instanceId]: e.target.value }))}
                                                                    className="h-7 text-[10px] bg-white border-zinc-100 rounded-lg"
                                                                />
                                                                <Input
                                                                    placeholder="Password login..."
                                                                    value={assetPasswords[instanceId] || ''}
                                                                    onChange={(e) => setAssetPasswords(prev => ({ ...prev, [instanceId]: e.target.value }))}
                                                                    className="h-7 text-[10px] bg-white border-zinc-100 rounded-lg"
                                                                />
                                                            </div>
                                                            <Input
                                                                placeholder="Phụ kiện đi kèm (Chuột, Túi...)"
                                                                value={assetAccessories[instanceId] || ''}
                                                                onChange={(e) => setAssetAccessories(prev => ({ ...prev, [instanceId]: e.target.value }))}
                                                                className="h-7 text-[10px] bg-white border-zinc-100 rounded-lg"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                        ))
                                    )}
                                </div>

                                <div className="p-6 border-t bg-zinc-50/30 space-y-5">
                                    <div className="space-y-2">
                                        <Label className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest pl-1">Ngày bàn giao</Label>
                                        <Input
                                            type="date"
                                            value={format(assignmentDate, 'yyyy-MM-dd')}
                                            onChange={e => setAssignmentDate(new Date(e.target.value))}
                                            className="h-11 bg-white border-zinc-200 rounded-xl text-sm focus:ring-zinc-900 focus:border-zinc-900 transition-all font-medium"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest pl-1">Ghi chú cấp phát</Label>
                                        <textarea
                                            placeholder="Mục đích sử dụng, hiện trạng..."
                                            value={note}
                                            onChange={e => setNote(e.target.value)}
                                            className="w-full min-h-[100px] p-4 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/5 focus:border-zinc-900 transition-all resize-none placeholder:text-zinc-300"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="h-full overflow-y-auto p-8 wizard-scroll-container">
                            <div className="w-full py-6 space-y-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="relative inline-block">
                                    <div className="absolute inset-0 bg-green-500/10 blur-3xl rounded-full scale-150" />
                                    <div className="relative w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center mx-auto shadow-2xl rotate-3">
                                        <CheckCircle className="w-10 h-10 text-white" />
                                    </div>
                                </div>
                                
                                <div className="space-y-3">
                                    <h3 className="text-3xl font-bold tracking-tight text-zinc-900">Hoàn tất cấp phát</h3>
                                    <p className="text-zinc-500 text-base max-w-sm mx-auto leading-relaxed">
                                        Đã bàn giao {selectedAssets.length} hạng mục cho <span className="font-bold text-zinc-900 underline decoration-zinc-200 underline-offset-4">{selectedEmployee?.name}</span>
                                    </p>
                                </div>

                                <div className="bg-white border border-zinc-100 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] p-8 text-left max-w-md mx-auto relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-5">
                                        <Printer className="w-20 h-20 text-zinc-900" />
                                    </div>
                                    <div className="flex items-start justify-between mb-8 relative">
                                        <div className="space-y-1.5">
                                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Người nhận</p>
                                            <p className="text-xl font-bold text-zinc-900">{selectedEmployee?.name}</p>
                                            <Badge variant="secondary" className="bg-zinc-100 text-zinc-600 border-none font-medium px-2 py-0.5">
                                                {selectedEmployee?.department}
                                            </Badge>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Ngày lập</p>
                                            <p className="text-sm font-bold text-zinc-900">{format(assignmentDate, 'dd/MM/yyyy')}</p>
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-6 border-t border-zinc-50 relative">
                                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center justify-between">
                                            Danh mục bàn giao 
                                            <span className="text-zinc-900">{selectedAssets.length}</span>
                                        </p>
                                        <div className="max-h-[160px] overflow-y-auto space-y-2.5 pr-2 wizard-scroll-container">
                                            {selectedAssets.map(({ asset: a, instanceId }) => (
                                                <div key={instanceId} className="flex items-center gap-3 p-3 bg-zinc-50/50 rounded-xl border border-zinc-50 hover:bg-white hover:border-zinc-100 transition-all">
                                                    <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${a.category === 'SOFTWARE' ? 'bg-indigo-50 border-indigo-100 text-indigo-500' : 'bg-white border-zinc-100 text-zinc-400'}`}>
                                                        {a.category === 'SOFTWARE' ? <CheckCircle className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-xs font-bold text-zinc-900 truncate">{a.asset_name}</p>
                                                        <div className="flex items-center gap-2 mt-0.5">
                                                            <p className="text-[10px] font-mono text-zinc-400 uppercase">{a.asset_code}</p>
                                                            {a.software_license_id && (
                                                                <span className="text-[9px] px-1.5 rounded bg-amber-50 text-amber-600 font-medium">LICENSE</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mt-8 flex flex-col gap-3">
                                        <Button 
                                            onClick={() => setShowPrint(true)}
                                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-6 font-bold shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                                        >
                                            <Printer className="w-5 h-5" />
                                            In Phiếu Bàn Giao
                                        </Button>
                                        <Button 
                                            variant="outline"
                                            onClick={() => onOpenChange(false)}
                                            className="w-full border-zinc-200 text-zinc-600 rounded-xl py-6 font-bold hover:bg-zinc-50"
                                        >
                                            Hoàn tất & Đóng
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-6 bg-slate-50 border-t flex justify-between items-center">
                    <Button
                        variant="ghost"
                        onClick={() => setStep(prev => Math.max(1, prev - 1))}
                        disabled={step === 1 || submitting}
                        className="rounded-xl px-6 h-11 font-semibold text-slate-500"
                    >
                        Quay lại
                    </Button>
                    
                    <div className="flex gap-3">
                        {step < 3 && (
                            <Button
                                variant="ghost"
                                onClick={() => onOpenChange(false)}
                                className="rounded-xl px-6 h-11 font-medium text-zinc-500 hover:bg-zinc-100"
                            >
                                Hủy & Thoát
                            </Button>
                        )}
                        
                        {step < 3 ? (
                            <Button
                                onClick={() => {
                                    if (step === 1 && !selectedEmployee) {
                                        toast({ title: "Thông tin thiếu", description: "Vui lòng chọn nhân viên nhận bàn giao", variant: "destructive" });
                                        return;
                                    }
                                    if (step === 2) {
                                        if (selectedAssets.length === 0) {
                                            toast({ title: "Thông tin thiếu", description: "Vui lòng chọn ít nhất 1 hạng mục bàn giao", variant: "destructive" });
                                            return;
                                        }
                                        if (!submitting) {
                                            handleAssign();
                                        }
                                    } else {
                                        setStep(prev => prev + 1);
                                    }
                                }}
                                disabled={submitting}
                                className={cn(
                                    "bg-red-600 hover:bg-red-700 text-white rounded-xl px-8 h-11 font-semibold shadow-lg shadow-red-200",
                                    submitting && "opacity-70 cursor-not-allowed"
                                )}
                            >
                                {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : step === 2 ? "Xác nhận & Hoàn tất" : "Tiếp theo"}
                            </Button>
                        ) : (
                            <Button
                                onClick={() => onOpenChange(false)}
                                className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-8 h-11 font-semibold shadow-lg shadow-red-200"
                            >
                                Hoàn tất & Đóng
                            </Button>
                        )}
                    </div>
                </div>

                {/* Print Template Integration */}
                <ResourceHandoverPrintTemplate 
                    open={showPrint}
                    onOpenChange={setShowPrint}
                    data={receiptData}
                />
                </FullScreenDialogContent>
        </Dialog>
    );
}
