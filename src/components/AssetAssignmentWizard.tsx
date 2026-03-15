import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Check, ChevronRight, Printer, Search, Laptop, Loader2, X, CheckCircle, User, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ResourceHandoverPrintTemplate, ResourceHandoverData } from './ResourceHandoverPrintTemplate';

const WIZARD_UI_CSS = `
  .wizard-step-indicator {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    position: relative;
    padding: 0.5rem 0;
  }
  .wizard-dot {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 600;
    transition: all 0.2s ease;
    border: 1.5px solid #E4E4E7;
    background: #FFFFFF;
    color: #71717A;
  }
  .wizard-dot.active {
    border-color: #18181B;
    background: #18181B;
    color: #FFFFFF;
    box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.1);
  }
  .wizard-dot.completed {
    border-color: #18181B;
    background: #FFFFFF;
    color: #18181B;
  }
  .wizard-line {
    width: 24px;
    height: 1px;
    background: #E4E4E7;
    transition: all 0.2s ease;
  }
  .wizard-line.active {
    background: #18181B;
  }
  .wizard-step-label {
    font-size: 13px;
    font-weight: 500;
    color: #71717A;
    transition: all 0.2s ease;
  }
  .wizard-step-label.active {
    color: #18181B;
  }
  .wizard-card {
    border-radius: 12px;
    border: 1px solid #E4E4E7;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  }
  .wizard-card:hover {
    border-color: #A1A1AA;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  }
  .wizard-card.selected {
    border-color: #18181B;
    background: #FAFAFA;
    ring: 1px solid #18181B;
  }
  .wizard-scroll-container::-webkit-scrollbar {
    width: 6px;
  }
  .wizard-scroll-container::-webkit-scrollbar-track {
    background: transparent;
  }
  .wizard-scroll-container::-webkit-scrollbar-thumb {
    background: #E4E4E7;
    border-radius: 10px;
  }
  .wizard-scroll-container::-webkit-scrollbar-thumb:hover {
    background: #D4D4D8;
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
    asset_name: string;
    category: string;
    status: string;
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

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [assets, setAssets] = useState<Asset[]>([]);

    const [searchEmployee, setSearchEmployee] = useState('');
    const [searchAsset, setSearchAsset] = useState('');

    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [selectedAssets, setSelectedAssets] = useState<Asset[]>([]);
    const [assignmentDate, setAssignmentDate] = useState<Date>(new Date());
    const [note, setNote] = useState('');

    const [showReceipt, setShowReceipt] = useState(false);
    const [receiptData, setReceiptData] = useState<ResourceHandoverData | null>(null);

    useEffect(() => {
        if (open) {
            setStep(1);
            setSelectedEmployee(null);
            setSelectedAssets([]);
            setAssignmentDate(new Date());
            setNote('');
            loadEmployees();
        }
    }, [open]);

    useEffect(() => {
        if (step === 2) {
            loadAssets();
        }
    }, [step]);

    const loadEmployees = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('employees')
                .select('id, full_name, department, position')
                .eq('employment_status', 'ACTIVE');

            if (error) throw error;
            // Map full_name to name to maintain UI compatibility
            const mappedData = (data || []).map(p => ({ ...p, name: p.full_name as string }));
            setEmployees(mappedData as Employee[]);
        } catch (err: any) {
            console.error(err);
            toast({ title: "Lỗi tải nhân sự", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const loadAssets = async () => {
        try {
            setLoading(true);
            // Fetch available assets (status = ACTIVE and not currently assigned in asset_assignments)
            // For simplicity, we fetch ACTIVE assets. If your assets uses employee_id, we could also filter by employee_id is null.
            const { data, error } = await supabase
                .from('assets')
                .select('id, asset_code, asset_name, category, status')
                .eq('status', 'ACTIVE') // or whatever status indicates available
                .is('employee_id', null);

            if (error) throw error;
            setAssets(data || []);
        } catch (err: any) {
            console.error(err);
            toast({ title: "Lỗi tải tài sản", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const filteredEmployees = employees.filter(e =>
        e.name?.toLowerCase().includes(searchEmployee.toLowerCase()) ||
        e.department?.toLowerCase().includes(searchEmployee.toLowerCase())
    );

    const filteredAssets = assets.filter(a =>
        a.asset_name?.toLowerCase().includes(searchAsset.toLowerCase()) ||
        a.asset_code?.toLowerCase().includes(searchAsset.toLowerCase())
    );

    const toggleAssetSelection = (asset: Asset) => {
        setSelectedAssets(prev =>
            prev.find(a => a.id === asset.id)
                ? prev.filter(a => a.id !== asset.id)
                : [...prev, asset]
        );
    };

    const handleAssign = async () => {
        if (!selectedEmployee || selectedAssets.length === 0) return;

        try {
            setSubmitting(true);
            const assignments = selectedAssets.map(asset => ({
                resource_type: 'HARDWARE_DEVICE',
                resource_name: asset.asset_name,
                device_serial: asset.asset_code,
                related_asset_id: asset.id,
                employee_id: selectedEmployee.id,
                employee_name: selectedEmployee.name,
                department: selectedEmployee.department,
                position: selectedEmployee.position,
                allocated_date: format(assignmentDate, 'yyyy-MM-dd'),
                notes: note,
                status: 'ACTIVE',
                handover_status: 'COMPLETED'
            }));

            const { error: insertError } = await supabase
                .from('user_resources')
                .insert(assignments);

            if (insertError) throw insertError;

            const assetIds = selectedAssets.map(a => a.id);
            const { error: updateError } = await supabase
                .from('assets')
                .update({ employee_id: selectedEmployee.id })
                .in('id', assetIds);

            if (updateError) throw updateError;

            toast({ title: "Cấp phát thành công!", description: `Đã bàn giao ${selectedAssets.length} thiết bị.` });

            setReceiptData({
                id: crypto.randomUUID(),
                created_at: assignmentDate.toISOString(),
                employee_code: '-',
                employee_name: selectedEmployee.name,
                department: selectedEmployee.department,
                position: selectedEmployee.position,
                resources: selectedAssets.map(a => ({
                    resource_name: a.asset_name,
                    resource_type: 'HARDWARE_DEVICE',
                    username: '',
                    email: '',
                    device_serial: a.asset_code,
                    allocated_date: format(assignmentDate, 'dd/MM/yyyy'),
                    expiry_date: 'Không có'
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
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 border-none rounded-xl overflow-hidden shadow-2xl">
                <style>{WIZARD_UI_CSS}</style>
                <DialogHeader className="p-8 pb-4 bg-white">
                    <div className="flex justify-between items-start">
                        <div>
                            <DialogTitle className="text-2xl font-semibold tracking-tight text-zinc-900 flex items-center gap-2">
                                <Laptop className="w-6 h-6" />
                                Cấp phát Tài sản
                            </DialogTitle>
                            <DialogDescription className="text-zinc-500 mt-1.5 text-sm">
                                Bàn giao thiết bị cho nhân sự theo quy trình 3 bước chuyên nghiệp.
                            </DialogDescription>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 mt-8">
                        <div className="wizard-step-indicator">
                            <div className={`wizard-dot ${step === 1 ? 'active' : step > 1 ? 'completed' : ''}`}>
                                {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                            </div>
                            <span className={`wizard-step-label ${step === 1 ? 'active' : ''}`}>Chọn nhân sự</span>
                        </div>
                        <div className={`wizard-line ${step > 1 ? 'active' : ''}`} />
                        <div className="wizard-step-indicator">
                            <div className={`wizard-dot ${step === 2 ? 'active' : step > 2 ? 'completed' : ''}`}>
                                {step > 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
                            </div>
                            <span className={`wizard-step-label ${step === 2 ? 'active' : ''}`}>Chọn thiết bị</span>
                        </div>
                        <div className={`wizard-line ${step > 2 ? 'active' : ''}`} />
                        <div className="wizard-step-indicator">
                            <div className={`wizard-dot ${step === 3 ? 'active' : ''}`}>3</div>
                            <span className={`wizard-step-label ${step === 3 ? 'active' : ''}`}>Xác nhận</span>
                        </div>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-8 wizard-scroll-container">
                    {step === 1 && (
                        <div className="space-y-6 max-w-3xl mx-auto">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                                    <Users className="w-4 h-4" />
                                    Danh sách Nhân viên Active
                                </h4>
                                <Badge variant="secondary" className="font-normal text-xs bg-zinc-100 text-zinc-600 border-none">
                                    {filteredEmployees.length} nhân sự
                                </Badge>
                            </div>
                            
                            <div className="relative group">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 group-focus-within:text-zinc-900 transition-colors" />
                                <Input
                                    placeholder="Tìm theo tên, mã hoặc phòng ban..."
                                    value={searchEmployee}
                                    onChange={(e) => setSearchEmployee(e.target.value)}
                                    className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:bg-white focus:ring-2 focus:ring-zinc-900/5 transition-all rounded-xl"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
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
                                            className={`wizard-card p-5 cursor-pointer flex items-center gap-4 ${selectedEmployee?.id === emp.id ? 'selected bg-zinc-50 border-zinc-900 ring-1 ring-zinc-900' : ''}`}
                                        >
                                            <div className="w-12 h-12 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-600 overflow-hidden shrink-0">
                                                <User className="w-6 h-6" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="font-semibold text-[15px] text-zinc-900 truncate">{emp.name}</div>
                                                <div className="text-xs text-zinc-500 mt-0.5 truncate uppercase tracking-wider font-medium">
                                                    {emp.department}
                                                </div>
                                                <div className="text-xs text-zinc-400 mt-1 truncate">
                                                    {emp.position}
                                                </div>
                                            </div>
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${selectedEmployee?.id === emp.id ? 'bg-zinc-900 border-zinc-900 scale-110' : 'border-zinc-200'}`}>
                                                {selectedEmployee?.id === emp.id && <Check className="h-3 w-3 text-white" />}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="flex gap-8 h-[520px]">
                            {/* Assets Selection list */}
                            <div className="flex-1 flex flex-col min-w-0">
                                <div className="flex items-center justify-between mb-3">
                                    <h4 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                                        <Laptop className="w-4 h-4" />
                                        Thiết bị sẵn sàng trong kho
                                    </h4>
                                    <Badge variant="outline" className="text-zinc-500 font-normal border-zinc-200">
                                        {filteredAssets.length} thiết bị
                                    </Badge>
                                </div>
                                <div className="relative group mb-4">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                                    <Input
                                        placeholder="Tìm mã hoặc tên thiết bị..."
                                        value={searchAsset}
                                        onChange={(e) => setSearchAsset(e.target.value)}
                                        className="pl-10 h-10 bg-zinc-50 border-zinc-200 focus:bg-white rounded-xl transition-all"
                                    />
                                </div>
                                <div className="flex-1 overflow-y-auto space-y-2 wizard-scroll-container pr-2">
                                    {loading ? (
                                        <div className="py-20 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-zinc-300" /></div>
                                    ) : filteredAssets.length === 0 ? (
                                        <div className="py-20 text-center border-2 border-dashed border-zinc-50 rounded-2xl">
                                            <p className="text-sm text-zinc-400">Kho hiện tại chưa có thiết bị sẵn sàng</p>
                                        </div>
                                    ) : (
                                        filteredAssets.map(asset => {
                                            const isSelected = selectedAssets.some(a => a.id === asset.id);
                                            return (
                                                <div
                                                    key={asset.id}
                                                    onClick={() => toggleAssetSelection(asset)}
                                                    className={`wizard-card p-4 flex items-center justify-between group cursor-pointer ${isSelected ? 'selected' : ''}`}
                                                >
                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-sm text-zinc-900 truncate">
                                                            {asset.asset_name}
                                                        </div>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <span className="text-[10px] font-mono py-0.5 px-1.5 bg-zinc-100 text-zinc-600 rounded">
                                                                {asset.asset_code}
                                                            </span>
                                                            <span className="text-[10px] text-zinc-400 uppercase tracking-tight">
                                                                {asset.category}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${isSelected ? 'bg-zinc-900 border-zinc-900' : 'border-zinc-200 group-hover:border-zinc-400'}`}>
                                                        {isSelected && <Check className="h-3 w-3 text-white" />}
                                                    </div>
                                                </div>
                                            )
                                        })
                                    )}
                                </div>
                            </div>

                            {/* Summary / Allocation Form */}
                            <div className="w-[300px] flex flex-col bg-zinc-50 border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b bg-white flex justify-between items-center">
                                    <span className="text-sm font-semibold text-zinc-900">Danh sách cấp</span>
                                    <Badge className="bg-zinc-900 text-white border-none h-5 px-1.5">{selectedAssets.length}</Badge>
                                </div>
                                
                                <div className="flex-1 overflow-y-auto p-4 space-y-3 wizard-scroll-container">
                                    {selectedAssets.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                                            <Laptop className="w-8 h-8 mb-2 text-zinc-300" />
                                            <p className="text-[11px] font-medium text-zinc-500">Chưa chọn thiết bị</p>
                                        </div>
                                    ) : (
                                        selectedAssets.map(asset => (
                                            <div key={asset.id} className="group p-2.5 bg-white border border-zinc-100 rounded-xl shadow-sm hover:border-zinc-300 transition-all flex items-center justify-between">
                                                <div className="min-w-0 pr-2">
                                                    <p className="text-xs font-medium text-zinc-900 truncate" title={asset.asset_name}>{asset.asset_name}</p>
                                                    <p className="text-[10px] text-zinc-400 font-mono">{asset.asset_code}</p>
                                                </div>
                                                <button 
                                                    onClick={() => toggleAssetSelection(asset)} 
                                                    className="p-1 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>

                                <div className="p-5 border-t bg-white space-y-4">
                                    <div className="space-y-1.5">
                                        <Label className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest pl-1">Ngày bàn giao</Label>
                                        <Input
                                            type="date"
                                            value={format(assignmentDate, 'yyyy-MM-dd')}
                                            onChange={e => setAssignmentDate(new Date(e.target.value))}
                                            className="h-10 bg-zinc-50/50 border-zinc-200 rounded-xl text-sm focus:ring-0 focus:border-zinc-900 transition-colors"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest pl-1">Ghi chú cấp phát</Label>
                                        <textarea
                                            placeholder="Ghi chú về mục đích, hiện trạng..."
                                            value={note}
                                            onChange={e => setNote(e.target.value)}
                                            className="w-full min-h-[80px] p-3 text-sm bg-zinc-50/50 border border-zinc-200 rounded-xl focus:outline-none focus:border-zinc-900 focus:bg-white transition-all resize-none placeholder:text-zinc-300"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="max-w-2xl mx-auto py-10 space-y-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="relative inline-block">
                                <div className="absolute inset-0 bg-green-500/20 blur-2xl rounded-full scale-150 animate-pulse" />
                                <div className="relative w-24 h-24 bg-zinc-900 rounded-full flex items-center justify-center mx-auto shadow-2xl ring-8 ring-white">
                                    <CheckCircle className="w-12 h-12 text-white" />
                                </div>
                            </div>
                            
                            <div className="space-y-3">
                                <h3 className="text-3xl font-bold tracking-tight text-zinc-900">Hoàn tất cấp phát</h3>
                                <p className="text-zinc-500 text-base max-w-sm mx-auto leading-relaxed">
                                    Đã bàn giao {selectedAssets.length} thiết bị cho <span className="font-semibold text-zinc-900">{selectedEmployee?.name}</span> thành công.
                                </p>
                            </div>

                            <div className="bg-white border border-zinc-200 rounded-2xl shadow-xl p-8 text-left max-w-md mx-auto ring-1 ring-zinc-900/5">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Người nhận bàn giao</p>
                                        <p className="text-lg font-bold text-zinc-900">{selectedEmployee?.name}</p>
                                        <p className="text-xs text-zinc-500 font-medium">{selectedEmployee?.department} · {selectedEmployee?.position}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Thời gian</p>
                                        <p className="text-sm font-semibold text-zinc-900">{format(assignmentDate, 'dd/MM/yyyy')}</p>
                                    </div>
                                </div>

                                <div className="space-y-4 pt-4 border-t border-zinc-100">
                                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Danh mục thiết bị ({selectedAssets.length})</p>
                                    <div className="max-h-[120px] overflow-y-auto space-y-2 pr-2 wizard-scroll-container">
                                        {selectedAssets.map(a => (
                                            <div key={a.id} className="flex items-center gap-3 p-2 bg-zinc-50 rounded-lg">
                                                <div className="w-8 h-8 rounded-md bg-white border border-zinc-200 flex items-center justify-center">
                                                    <Laptop className="w-4 h-4 text-zinc-600" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-zinc-900 truncate">{a.asset_name}</p>
                                                    <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-tighter">{a.asset_code}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="p-6 pb-8 border-t bg-white flex items-center justify-end gap-3 sm:justify-end">
                    {step === 1 && (
                        <>
                            <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 px-6 rounded-xl font-medium">Hủy</Button>
                            <Button disabled={!selectedEmployee} onClick={() => setStep(2)} className="bg-zinc-900 hover:bg-zinc-800 text-white px-8 h-11 rounded-xl shadow-lg shadow-zinc-900/10 font-medium flex items-center gap-2 transition-all active:scale-95">Tiếp tục <ChevronRight className="w-4 h-4" /></Button>
                        </>
                    )}
                    {step === 2 && (
                        <>
                            <Button variant="ghost" onClick={() => setStep(1)} className="text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 px-6 rounded-xl font-medium">Quay lại</Button>
                            <Button disabled={selectedAssets.length === 0 || submitting} onClick={handleAssign} className="bg-zinc-900 hover:bg-zinc-800 text-white px-10 h-11 rounded-xl shadow-lg shadow-zinc-900/20 font-medium flex items-center gap-2 transition-all active:scale-95">
                                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                Xác nhận {selectedAssets.length} thiết bị
                            </Button>
                        </>
                    )}
                    {step === 3 && (
                        <>
                            <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 px-6 rounded-xl font-medium">Đóng</Button>
                            <Button onClick={() => setShowReceipt(true)} className="bg-zinc-900 hover:bg-zinc-800 text-white px-8 h-11 rounded-xl shadow-lg font-medium flex items-center gap-2 transition-all active:scale-95">
                                <Printer className="w-4 h-4" /> In Phiếu Bàn Giao
                            </Button>
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
            {showReceipt && receiptData && (
                <ResourceHandoverPrintTemplate
                    open={showReceipt}
                    onOpenChange={setShowReceipt}
                    data={receiptData}
                />
            )}
        </Dialog>
    );
}
