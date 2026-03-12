import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Check, ChevronRight, Printer, Search, Laptop, Loader2, X, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ResourceHandoverPrintTemplate, ResourceHandoverData } from './ResourceHandoverPrintTemplate';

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
            // For simplicity, we fetch ACTIVE assets. If your basic_assets uses assigned_to, we could also filter by assigned_to is null.
            const { data, error } = await supabase
                .from('basic_assets')
                .select('id, asset_code, asset_name, category, status')
                .eq('status', 'ACTIVE') // or whatever status indicates available
                .is('assigned_to', null); // if basic_assets still has this field, otherwise check asset_assignments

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
            const { data: userData } = await supabase.auth.getUser();
            const userId = userData.user?.id;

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

            // 1. Insert into user_resources instead of asset_assignments
            const { error: insertError } = await supabase
                .from('user_resources')
                .insert(assignments);

            if (insertError) throw insertError;

            // 2. Update basic_assets status if needed (e.g. set assigned_to)
            const assetIds = selectedAssets.map(a => a.id);
            const { error: updateError } = await supabase
                .from('basic_assets')
                .update({ assigned_to: selectedEmployee.id })
                .in('id', assetIds);

            if (updateError) throw updateError;

            toast({ title: "Cấp phát thành công!", description: `Đã bàn giao ${selectedAssets.length} thiết bị.` });

            // Move to step 3 (Receipt)
            setReceiptData({
                id: crypto.randomUUID(),
                created_at: assignmentDate.toISOString(),
                employee_code: '-',
                employee_name: selectedEmployee.name,
                department: selectedEmployee.department,
                position: selectedEmployee.position,
                manager: '',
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
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
                <DialogHeader className="p-6 pb-2 border-b">
                    <DialogTitle className="text-xl flex items-center">
                        <Laptop className="w-5 h-5 mr-2" />
                        Cấp phát Tài sản Hàng loạt
                    </DialogTitle>
                    <DialogDescription>
                        Wizard 3 bước giúp bạn bàn giao nhiều thiết bị cho nhân sự.
                    </DialogDescription>

                    <div className="flex items-center gap-2 mt-4 text-sm font-medium">
                        <div className={`flex items-center justify-center w-6 h-6 rounded-full ${step >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>1</div>
                        <span className={step >= 1 ? 'text-primary' : 'text-muted-foreground'}>Chọn người</span>
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        <div className={`flex items-center justify-center w-6 h-6 rounded-full ${step >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>2</div>
                        <span className={step >= 2 ? 'text-primary' : 'text-muted-foreground'}>Chọn thiết bị</span>
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        <div className={`flex items-center justify-center w-6 h-6 rounded-full ${step >= 3 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>3</div>
                        <span className={step >= 3 ? 'text-primary' : 'text-muted-foreground'}>Phiếu bàn giao</span>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-6">
                    {step === 1 && (
                        <div className="space-y-4">
                            <div className="relative">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Tìm nhân sự theo tên hoặc phòng ban..."
                                    value={searchEmployee}
                                    onChange={(e) => setSearchEmployee(e.target.value)}
                                    className="pl-9"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {loading ? (
                                    <div className="col-span-full py-10 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></div>
                                ) : filteredEmployees.length === 0 ? (
                                    <div className="col-span-full py-10 text-center text-muted-foreground">Không tìm thấy nhân sự</div>
                                ) : (
                                    filteredEmployees.map(emp => (
                                        <div
                                            key={emp.id}
                                            onClick={() => setSelectedEmployee(emp)}
                                            className={`p-4 border rounded-lg cursor-pointer transition-colors flex items-center gap-3 ${selectedEmployee?.id === emp.id ? 'bg-primary/5 border-primary ring-1 ring-primary' : 'hover:bg-muted/50'}`}
                                        >
                                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                                {emp.name.charAt(0)}
                                            </div>
                                            <div className="flex-1 overflow-hidden">
                                                <div className="font-semibold text-sm truncate">{emp.name}</div>
                                                <div className="text-xs text-muted-foreground truncate">{emp.position} · {emp.department}</div>
                                            </div>
                                            {selectedEmployee?.id === emp.id && <Check className="h-5 w-5 text-primary" />}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="flex gap-6 h-[500px]">
                            {/* Assets Selection list */}
                            <div className="flex-1 border rounded-lg flex flex-col overflow-hidden">
                                <div className="p-3 border-b bg-muted/30">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder="Tìm thiết bị trong kho..."
                                            value={searchAsset}
                                            onChange={(e) => setSearchAsset(e.target.value)}
                                            className="pl-9 h-9"
                                        />
                                    </div>
                                </div>
                                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                                    {loading ? (
                                        <div className="py-10 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></div>
                                    ) : filteredAssets.length === 0 ? (
                                        <div className="py-10 text-center text-muted-foreground">Không thiết bị nào sẵn sàng trong kho</div>
                                    ) : (
                                        filteredAssets.map(asset => {
                                            const isSelected = selectedAssets.some(a => a.id === asset.id);
                                            return (
                                                <div
                                                    key={asset.id}
                                                    onClick={() => toggleAssetSelection(asset)}
                                                    className={`p-3 border flex items-center justify-between rounded-md cursor-pointer transition-colors ${isSelected ? 'bg-primary/5 border-primary' : 'hover:bg-muted/50'}`}
                                                >
                                                    <div>
                                                        <div className="font-medium text-sm flex items-center gap-2">
                                                            {asset.asset_name}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground font-mono mt-1">{asset.asset_code} · {asset.category}</div>
                                                    </div>
                                                    {isSelected && <Check className="h-4 w-4 text-primary" />}
                                                </div>
                                            )
                                        })
                                    )}
                                </div>
                            </div>

                            {/* Cart / Selected */}
                            <div className="w-1/3 border rounded-lg flex flex-col overflow-hidden bg-muted/10">
                                <div className="p-3 border-b font-medium text-sm flex justify-between items-center bg-muted/30">
                                    <span>Giỏ hàng thiết bị cấp</span>
                                    <Badge variant="secondary">{selectedAssets.length}</Badge>
                                </div>
                                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                                    {selectedAssets.length === 0 ? (
                                        <div className="text-center py-10 text-xs text-muted-foreground">Chưa chọn thiết bị nào</div>
                                    ) : (
                                        selectedAssets.map(asset => (
                                            <div key={asset.id} className="text-sm p-2 bg-background border rounded flex justify-between items-center shadow-sm">
                                                <span className="truncate flex-1" title={asset.asset_name}>{asset.asset_name}</span>
                                                <button onClick={() => toggleAssetSelection(asset)} className="text-muted-foreground hover:text-destructive">
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                                {selectedAssets.length > 0 && (
                                    <div className="p-4 border-t space-y-3 bg-background">
                                        <div>
                                            <Label className="text-xs">Ngày cấp</Label>
                                            {/* Using standard input date since DatePicker might need extensive sub-components */}
                                            <Input
                                                type="date"
                                                value={format(assignmentDate, 'yyyy-MM-dd')}
                                                onChange={e => setAssignmentDate(new Date(e.target.value))}
                                                className="h-8 mt-1 text-xs"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Ghi chú (Tùy chọn)</Label>
                                            <Input
                                                placeholder="Mục đích, phụ kiện đi kèm..."
                                                value={note}
                                                onChange={e => setNote(e.target.value)}
                                                className="h-8 mt-1 text-xs"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="text-center py-8 space-y-4">
                            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                                <CheckCircle className="w-8 h-8" />
                            </div>
                            <h3 className="text-lg font-bold">Cấp phát thành công!</h3>
                            <p className="text-muted-foreground text-sm max-w-md mx-auto">
                                Đã ghi nhận bàn giao {selectedAssets.length} thiết bị cho {selectedEmployee?.name}.
                                Bạn có thể in phiếu bàn giao cho nhân sự ký tên ngay bây giờ.
                            </p>

                            <div className="border rounded-lg p-4 text-left mt-6 max-w-lg mx-auto bg-muted/20">
                                <div className="text-sm font-semibold mb-2">Thông tin Phiếu:</div>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <span className="text-muted-foreground">Người nhận:</span> <span className="font-medium">{selectedEmployee?.name}</span>
                                    <span className="text-muted-foreground">Phòng ban:</span> <span>{selectedEmployee?.department}</span>
                                    <span className="text-muted-foreground">Ngày cấp:</span> <span>{format(assignmentDate, 'dd/MM/yyyy')}</span>
                                    <span className="text-muted-foreground">Ghi chú:</span> <span>{note || 'Không có'}</span>
                                </div>
                                <div className="mt-4 border-t pt-3">
                                    <div className="text-xs font-semibold mb-2 text-muted-foreground uppercase">Danh sách thiết bị ({selectedAssets.length})</div>
                                    <ul className="text-sm space-y-1 list-disc list-inside">
                                        {selectedAssets.map(a => <li key={a.id}>{a.asset_name} <span className="text-xs text-muted-foreground truncate">({a.asset_code})</span></li>)}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="p-4 border-t bg-muted/10">
                    {step === 1 && (
                        <>
                            <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
                            <Button disabled={!selectedEmployee} onClick={() => setStep(2)}>Tiếp tục <ChevronRight className="w-4 h-4 ml-1" /></Button>
                        </>
                    )}
                    {step === 2 && (
                        <>
                            <Button variant="outline" onClick={() => setStep(1)}>Quay lại</Button>
                            <Button disabled={selectedAssets.length === 0 || submitting} onClick={handleAssign}>
                                {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                Xác nhận Cấp phát
                            </Button>
                        </>
                    )}
                    {step === 3 && (
                        <>
                            <Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button>
                            <Button onClick={() => setShowReceipt(true)}>
                                <Printer className="w-4 h-4 mr-2" /> In Phiếu Bàn Giao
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
