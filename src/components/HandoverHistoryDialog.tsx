import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { supabase } from '../integrations/supabase/client';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { ExternalLink, Copy, Edit2, Save, X, Printer, FileText } from 'lucide-react';
import { AssetHandoverPrintTemplate } from './AssetHandoverPrintTemplate';
import { AssetHandoverPrintTemplateTFlex } from './AssetHandoverPrintTemplateTFlex';

interface HandoverHistoryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employees: any[];
}

export function HandoverHistoryDialog({ open, onOpenChange, employees }: HandoverHistoryDialogProps) {
    const [handovers, setHandovers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editForm, setEditForm] = useState({ document_url: '', storage_provider: 'SUPABASE' });
    const [globalDriveUrl, setGlobalDriveUrl] = useState('');
    const [companies, setCompanies] = useState<any[]>([]);

    // Print State
    const [showPrintDialog, setShowPrintDialog] = useState(false);
    const [printData, setPrintData] = useState<any>(null);
    const [showTemplateSelector, setShowTemplateSelector] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState<'KTT' | 'TFLEX'>('KTT');

    useEffect(() => {
        if (open) {
            fetchHandovers();
            fetchSettings();
            fetchCompanies();
        }
    }, [open]);

    const fetchSettings = async () => {
        try {
            const { data } = await supabase
                .from('system_settings')
                .select('value')
                .eq('key', 'handover_drive_url')
                .maybeSingle();
            if (data?.value) setGlobalDriveUrl(data.value);
        } catch (error) {
            console.error('Error fetching settings:', error);
        }
    };

    const fetchCompanies = async () => {
        const { data } = await supabase
            .from('company_info')
            .select('*');
        if (data) setCompanies(data);
    };

    const fetchHandovers = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('asset_handovers')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error(error);
            toast.error("Không thể tải lịch sử bàn giao");
        } else {
            setHandovers(data || []);
        }
        setLoading(false);
    };

    const startEdit = (item: any) => {
        setEditingId(item.id);
        setEditForm({
            document_url: item.document_url || '',
            storage_provider: item.storage_provider || 'SUPABASE'
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditForm({ document_url: '', storage_provider: 'SUPABASE' });
    };

    const saveEdit = async (id: string) => {
        const { error } = await supabase
            .from('asset_handovers')
            .update({
                document_url: editForm.document_url,
                storage_provider: editForm.storage_provider
            })
            .eq('id', id);

        if (error) {
            toast.error("Lỗi khi cập nhật");
        } else {
            toast.success("Đã cập nhật thông tin lưu trữ");
            setHandovers(prev => prev.map(h => h.id === id ? { ...h, ...editForm } : h));
            setEditingId(null);
        }
    };

    const handlePrint = async (item: any, employee: any) => {
        try {
            // Fetch deliverer (creator) info
            let delivererName = 'IT Department';
            let delivererDept = 'IT';

            if (item.created_by) {
                const { data: creator } = await supabase
                    .from('profiles')
                    .select('full_name, department')
                    .eq('id', item.created_by)
                    .single();

                if (creator) {
                    delivererName = creator.full_name || 'IT Staff';
                    delivererDept = creator.department || 'IT';
                }
            }

            // Map resources
            // Assuming item.resources is an array of strings or objects. 
            // If it's pure strings, map to object. If objects, use as is.
            // Based on user feedback: "Lây các thông tin chi tiết trong userresource điền vào"

            let mappedResources: any[] = [];
            if (item.resources) {
                // Handle cases where resources is a snapshot object or just an array
                const resourcesArray = item.resources.resources || (Array.isArray(item.resources) ? item.resources : []);
                
                mappedResources = resourcesArray.map((res: any) => {
                    if (typeof res === 'string') {
                        return { resource_name: res, quantity: 1, status: 'New' };
                    }
                    return {
                        resource_name: res.resource_name || res.name || 'Unknown Asset',
                        resource_code: res.resource_code || res.asset_code || '',
                        status: res.condition || res.status || 'Good',
                        quantity: res.quantity || 1,
                        notes: res.notes || res.handover_notes || '',
                        warranty_info: res.warranty_info || ''
                    };
                });
            }

            // Find branding
            const companyInfo = companies.find(c => c.code === item.template_type || c.id === item.template_type) 
                             || companies.find(c => c.is_default)
                             || companies[0];

            setPrintData({
                id: item.id,
                created_at: item.created_at,
                receiver_name: employee?.full_name || 'N/A',
                receiver_department: employee?.department || '',
                deliverer_name: delivererName,
                deliverer_department: delivererDept,
                resources: mappedResources,
                status: item.status,
                signature_url: item.signature_url,
                company_info: companyInfo
            });
            setShowTemplateSelector(true);
        } catch (error) {
            console.error("Error preparing print data:", error);
            toast.error("Không thể tạo bản in");
        }
    };

    return (
        <>
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>📋 Lịch sử Bàn giao Tài sản (Digital)</DialogTitle>
                    <DialogDescription>
                        Quản lý các biên bản bàn giao và link lưu trữ tài liệu.
                        <br />
                        {globalDriveUrl && (
                            <a
                                href={globalDriveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 underline inline-flex items-center gap-1 mt-1"
                            >
                                📂 Mở Thư mục Bàn giao Chung (Google Drive) <ExternalLink className="h-3 w-3" />
                            </a>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-4">
                    {loading ? (
                        <div className="text-center py-8">Đang tải...</div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Ngày tạo</TableHead>
                                    <TableHead>Người nhận</TableHead>
                                    <TableHead>Trạng thái</TableHead>
                                    <TableHead>Link Ký</TableHead>
                                    <TableHead className="w-[300px]">Lưu trữ Tài liệu (Drive/FTP)</TableHead>
                                    <TableHead></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {handovers.map((item) => {
                                    const employee = employees.find(e => e.id === item.employee_id);
                                    const isEditing = editingId === item.id;
                                    const link = `${window.location.origin}/handover/sign/${item.token}`;

                                    return (
                                        <TableRow key={item.id}>
                                            <TableCell>{format(new Date(item.created_at), 'dd/MM/yyyy HH:mm')}</TableCell>
                                            <TableCell>
                                                <div className="font-medium">{employee?.full_name || 'Unknown'}</div>
                                                <div className="text-xs text-gray-500">{employee?.department}</div>
                                            </TableCell>
                                            <TableCell>
                                                <span className={`px-2 py-1 rounded-full text-xs font-bold ${item.status === 'SIGNED' ? 'bg-green-100 text-green-700' :
                                                    item.status === 'CANCELLED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                                                    }`}>
                                                    {item.status}
                                                </span>
                                                {item.status === 'SIGNED' && item.signed_at && (
                                                    <div className="text-xs text-gray-500 mt-1">{format(new Date(item.signed_at), 'dd/MM/yy HH:mm')}</div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1">
                                                    <Button
                                                        variant="ghost" size="icon" className="h-6 w-6"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(link);
                                                            toast.success("Copied!");
                                                        }}
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </Button>
                                                    <a href={link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1 text-xs">
                                                        Mở <ExternalLink className="h-3 w-3" />
                                                    </a>
                                                </div>
                                                <Button
                                                    variant="ghost" size="sm" className="h-6 mt-1 text-xs text-gray-500 gap-1 w-full justify-start pl-0 hover:text-blue-600"
                                                    onClick={() => handlePrint(item, employee)}
                                                >
                                                    <Printer className="h-3 w-3" /> In Biên bản
                                                </Button>
                                            </TableCell>
                                            <TableCell>
                                                {isEditing ? (
                                                    <div className="space-y-2">
                                                        <Select
                                                            value={editForm.storage_provider}
                                                            onValueChange={(val) => setEditForm({ ...editForm, storage_provider: val })}
                                                        >
                                                            <SelectTrigger className="h-8 text-xs">
                                                                <SelectValue placeholder="Provider" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="SUPABASE">Supabase</SelectItem>
                                                                <SelectItem value="GOOGLE_DRIVE">Google Drive</SelectItem>
                                                                <SelectItem value="ONEDRIVE">OneDrive</SelectItem>
                                                                <SelectItem value="FTP">FTP</SelectItem>
                                                                <SelectItem value="OTHER">Khác</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                        <Input
                                                            value={editForm.document_url}
                                                            onChange={(e) => setEditForm(prev => ({ ...prev, document_url: e.target.value }))}
                                                            placeholder="https://drive.google.com/..."
                                                            className="h-8 text-xs"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="text-xs">
                                                        {item.storage_provider !== 'SUPABASE' && (
                                                            <div className="font-semibold text-gray-600 mb-1">{item.storage_provider}</div>
                                                        )}
                                                        {item.document_url ? (
                                                            <a href={item.document_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline break-all line-clamp-2">
                                                                {item.document_url}
                                                            </a>
                                                        ) : (
                                                            <span className="text-gray-400 italic">Chưa có link lưu trữ</span>
                                                        )}
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {isEditing ? (
                                                    <div className="flex gap-1">
                                                        <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600" onClick={() => saveEdit(item.id)}>
                                                            <Save className="h-4 w-4" />
                                                        </Button>
                                                        <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" onClick={cancelEdit}>
                                                            <X className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => startEdit(item)}>
                                                        <Edit2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </div>

                <DialogFooter>
                    <Button onClick={() => onOpenChange(false)}>Đóng</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        {/* Template Selector Modal */}
        {showTemplateSelector && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
                <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
                    <h3 className="text-lg font-bold mb-1">Chọn mẫu in</h3>
                    <p className="text-sm text-gray-500 mb-4">Chọn mẫu biên bản bàn giao tài sản phù hợp.</p>
                    <div className="grid grid-cols-2 gap-3 mb-5">
                        <button
                            onClick={() => setSelectedTemplate('KTT')}
                            className={`border-2 rounded-lg p-4 text-left transition-all ${
                                selectedTemplate === 'KTT'
                                    ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200'
                                    : 'border-gray-200 hover:border-blue-300'
                            }`}
                        >
                            <div className="flex items-center gap-2 mb-2">
                                <FileText className="w-5 h-5 text-red-600" />
                                <span className="font-semibold text-sm">Mẫu KTT</span>
                            </div>
                            <div className="text-xs text-gray-500">CTY TNHH KIÊN THÀNH TÍN</div>
                        </button>
                        <button
                            onClick={() => setSelectedTemplate('TFLEX')}
                            className={`border-2 rounded-lg p-4 text-left transition-all ${
                                selectedTemplate === 'TFLEX'
                                    ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200'
                                    : 'border-gray-200 hover:border-blue-300'
                            }`}
                        >
                            <div className="flex items-center gap-2 mb-2">
                                <FileText className="w-5 h-5 text-blue-700" />
                                <span className="font-semibold text-sm">Mẫu TFlex</span>
                            </div>
                            <div className="text-xs text-gray-500">T-FLEX ENGINEERING CO. LTD</div>
                        </button>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => { setShowTemplateSelector(false); setPrintData(null); }}>Hủy</Button>
                        <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => { setShowTemplateSelector(false); setShowPrintDialog(true); }}>
                            <Printer className="w-4 h-4 mr-2" /> Tiếp tục
                        </Button>
                    </div>
                </div>
            </div>
        )}
        {printData && selectedTemplate === 'KTT' && (
            <AssetHandoverPrintTemplate
                data={printData}
                open={showPrintDialog}
                onOpenChange={setShowPrintDialog}
            />
        )}
        {printData && selectedTemplate === 'TFLEX' && (
            <AssetHandoverPrintTemplateTFlex
                data={printData}
                open={showPrintDialog}
                onOpenChange={setShowPrintDialog}
            />
        )}
        </>
    );
}
