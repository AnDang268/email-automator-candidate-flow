
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, FullScreenDialogContent } from "@/components/ui/dialog";
import { LabelPreview } from './LabelPreview';
import { Palette, Type, QrCode, FileType, ListChecks, Save, Library, Database, Printer, X, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import DatabaseSetupService from '@/services/databaseSetupService';
import { cn } from "@/lib/utils";

interface AssetLabelConfig {
    layout: 'layout_a' | 'standard';
    width: number;
    height: number;
    showLogo: boolean;
    logoUrl: string;
    companyName: string;
    primaryColor: string;
    fontSize: number;
    qrFields: string[];
    showBarcode: boolean;
    barcodeField: string;
    showName: boolean;
    showCode: boolean;
    showDept: boolean;
    showUser: boolean;
    showLocation: boolean;
    // Multi-column and Page layout
    labelsPerRow: number;
    horizontalGap: number;
    verticalGap: number;
    paperWidth: number; // Total roll/sheet width
    printMode: 'roll' | 'sheet';
    pageMargin: number;
    pageType: 'A4' | 'A5' | 'Letter';
    // Advanced QR
    qrMode: 'url' | 'pure_id' | 'json' | 'combined_text';
    qrUrlPattern: string;
    qrSize: number; // pt or mm relative
    headerFontSize: number; // pt
}

const defaultAssetConfig: AssetLabelConfig = {
    layout: 'layout_a',
    width: 50,
    height: 50,
    showLogo: true,
    logoUrl: '',
    companyName: 'BOD REPORTING SYSTEM',
    primaryColor: '#000000',
    fontSize: 8,
    qrFields: ['label_asset_code', 'department'],
    showBarcode: true,
    barcodeField: 'label_asset_code',
    showName: true,
    showCode: true,
    showDept: true,
    showUser: true,
    showLocation: true,
    labelsPerRow: 1,
    horizontalGap: 0,
    verticalGap: 0,
    paperWidth: 50,
    qrMode: 'url',
    qrUrlPattern: 'https://app.domain.com/assets/{{asset_id}}',
    printMode: 'roll',
    pageMargin: 10,
    pageType: 'A4',
    headerFontSize: 10,
    qrSize: 40
};

const sampleAsset = {
    asset_name: 'MacBook Pro M3 Max 64GB',
    label_asset_code: 'IT-2025-0042',
    asset_code: 'AST-001',
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    department: 'PHÒNG CÔNG NGHỆ THÔNG TIN',
    employee_name: 'Nguyễn Văn A',
    location: 'Tòa nhà A, Tầng 3',
    serial_number: 'SN987654321',
    purchase_date: '2025-01-15'
};

const availableFields = [
    { id: 'label_asset_code', label: 'Mã in tem' },
    { id: 'asset_name', label: 'Tên tài sản' },
    { id: 'department', label: 'Phòng ban' },
    { id: 'employee_name', label: 'Người sử dụng' },
    { id: 'serial_number', label: 'Số Serial' },
    { id: 'location', label: 'Vị trí' },
    { id: 'purchase_date', label: 'Ngày mua' },
];

interface AssetLabelDesignerProps {
    assetsForPrint?: any[];
    onClose?: () => void;
}

export const AssetLabelDesigner = ({ assetsForPrint = [], onClose }: AssetLabelDesignerProps) => {
    const [config, setConfig] = useState<AssetLabelConfig>(defaultAssetConfig);
    const [templates, setTemplates] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [templateName, setTemplateName] = useState("Thiết kế mới");
    const [tableMissing, setTableMissing] = useState(false);
    const [showManualSql, setShowManualSql] = useState(false);
    const [manualSql, setManualSql] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        loadTemplates();
        const saved = localStorage.getItem('asset_label_config');
        if (saved) {
            try {
                setConfig(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to parse saved asset config");
            }
        }
    }, []);

    const loadTemplates = async () => {
        try {
            const { data, error } = await supabase
                .from('label_templates')
                .select('*')
                .order('updated_at', { ascending: false });
            
            if (error) {
                if (error.message.includes('not found') || error.code === 'PGRST204' || error.message.includes('does not exist')) {
                    setTableMissing(true);
                }
                throw error;
            }
            setTableMissing(false);
            const loadedTemplates = data || [];
            setTemplates(loadedTemplates);
            
            if (loadedTemplates.length > 0) {
                const latestTemplate = loadedTemplates[0];
                setConfig(latestTemplate.config);
                setTemplateName(latestTemplate.name);
            }
        } catch (error) {
            console.error("Error loading templates:", error);
        }
    };

    const handleSetupDB = async () => {
        setIsLoading(true);
        try {
            const result = await DatabaseSetupService.setupRequiredTables();
            if (result.success) {
                toast({ title: "Đồng bộ thành công", description: "Toàn bộ cấu trúc cơ sở dữ liệu đã được khởi tạo và cập nhật." });
                setTableMissing(false);
                loadTemplates();
            } else {
                setManualSql(DatabaseSetupService.getAssetsMigrationSQL());
                setShowManualSql(true);
                throw new Error("Không thể tự động cập nhật. Vui lòng thực hiện thủ công.");
            }
        } catch (error: any) {
            toast({ title: "Lỗi cập nhật", description: error.message, variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSaveLocal = () => {
        localStorage.setItem('asset_label_config', JSON.stringify(config));
        toast({ title: "Đã lưu nháp!", description: "Cấu hình tem đã được lưu trên trình duyệt này." });
    };

    const handleSaveToDB = async () => {
        setIsLoading(true);
        try {
            const { error } = await supabase
                .from('label_templates')
                .upsert({
                    name: templateName,
                    config: config as any,
                    updated_at: new Date().toISOString()
                }, { onConflict: 'name' });

            if (error) throw error;
            
            toast({ title: "Đã lưu!", description: `Thiết kế "${templateName}" đã được lưu vào hệ thống.` });
            loadTemplates();
        } catch (error: any) {
            if (error.message.includes('not found') || error.code === 'PGRST204' || error.message.includes('does not exist')) {
                setTableMissing(true);
            }
            toast({ 
                title: "Lỗi lưu mẫu", 
                description: error.message, 
                variant: "destructive" 
            });
        } finally {
            setIsLoading(false);
        }
    };

    const loadTemplateConfig = (tpl: any) => {
        setConfig(tpl.config);
        setTemplateName(tpl.name);
        toast({ title: "Đã tải mẫu", description: `Đã áp dụng thiết kế "${tpl.name}"` });
    };

    const handleDeleteTemplate = async (templateId: string, name: string) => {
        if (!window.confirm(`Bạn có chắc muốn xóa mẫu thiết kế "${name}"?`)) return;
        
        setIsLoading(true);
        try {
            const { error } = await supabase
                .from('label_templates')
                .delete()
                .eq('id', templateId);

            if (error) throw error;
            
            toast({ title: "Đã xóa", description: `Thiết kế "${name}" đã được gỡ bỏ khỏi hệ thống.` });
            
            if (templateName === name) {
                setConfig(defaultAssetConfig);
                setTemplateName("Thiết kế mới");
            }
            
            loadTemplates();
        } catch (error: any) {
            toast({ 
                title: "Lỗi xóa mẫu", 
                description: error.message, 
                variant: "destructive" 
            });
        } finally {
            setIsLoading(false);
        }
    };

    const toggleQrField = (fieldId: string) => {
        setConfig(prev => {
            const newFields = prev.qrFields.includes(fieldId)
                ? prev.qrFields.filter(f => f !== fieldId)
                : [...prev.qrFields, fieldId];
            return { ...prev, qrFields: newFields };
        });
    };

    return (
        <div className="w-full max-w-none p-10 grid grid-cols-1 xl:grid-cols-12 gap-8 animate-in fade-in duration-500">
            <div className="xl:col-span-12 mb-2 flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Thiết kế Tem tài sản (Layout A)</h2>
                    <p className="text-muted-foreground italic">Tùy chỉnh nội dung và định dạng in ấn theo chuẩn 50x50mm</p>
                </div>
                {templates.length > 0 && (
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border shadow-sm">
                        <Library className="w-4 h-4 text-zinc-400" />
                        <span className="text-xs font-bold text-zinc-500 mr-2">Mẫu đã lưu:</span>
                        <div className="flex gap-1 overflow-x-auto max-w-[400px] items-center">
                            {templates.slice(0, 5).map(tpl => (
                                <div key={tpl.id} className="group relative flex items-center">
                                    <Button 
                                        variant={templateName === tpl.name ? "default" : "outline"} 
                                        size="sm" 
                                        className={cn(
                                            "h-7 text-[10px] px-2 pr-6 bg-zinc-50 relative",
                                            templateName === tpl.name && "bg-zinc-900 border-zinc-900"
                                        )}
                                        onClick={() => loadTemplateConfig(tpl)}
                                    >
                                        {tpl.name}
                                    </Button>
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteTemplate(tpl.id, tpl.name);
                                        }}
                                        className={cn(
                                            "absolute right-1 p-0.5 rounded-sm hover:bg-zinc-200 transition-colors",
                                            templateName === tpl.name ? "text-white/50 hover:text-white" : "text-zinc-400 hover:text-red-500"
                                        )}
                                        title="Xóa mẫu này"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <Card className="xl:col-span-7 shadow-xl border-zinc-100 rounded-2xl overflow-hidden">
                <CardHeader className="bg-zinc-50/50 border-b p-4">
                    <CardTitle className="text-lg flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <ListChecks className="w-5 h-5 text-zinc-500" />
                            Bộ tùy chỉnh thiết kế
                        </div>
                        {tableMissing && (
                            <Button 
                                variant="destructive" 
                                size="sm" 
                                className="h-8 animate-pulse shadow-lg font-bold"
                                onClick={handleSetupDB}
                                disabled={isLoading}
                            >
                                <Database className="w-4 h-4 mr-2" />
                                Cập nhật cấu trúc Bảng
                            </Button>
                        )}
                        {tableMissing && (
                            <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-8 ml-2 border-zinc-200 hover:bg-zinc-100 font-bold"
                                onClick={() => {
                                    const sql = DatabaseSetupService.getAssetsMigrationSQL();
                                    navigator.clipboard.writeText(sql);
                                    toast({ title: "Đã sao chép SQL", description: "Vui lòng dán vào SQL Editor trong Supabase và chạy." });
                                }}
                            >
                                <Copy className="w-3 h-3 mr-2 text-blue-600" />
                                Sao chép Mã SQL đầy đủ
                            </Button>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="p-6 bg-zinc-50/30 border-b space-y-4">
                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label className="font-bold flex items-center gap-2">
                                    <Type className="w-4 h-4" />
                                    Tên công ty (Header)
                                </Label>
                                <Input 
                                    className="bg-white"
                                    value={config.companyName} 
                                    onChange={e => setConfig({...config, companyName: e.target.value})} 
                                    placeholder="Nhập tên doanh nghiệp..."
                                />
                            </div>
                            <div className="space-y-2">
                                <div className="flex items-center justify-between mb-1">
                                    <Label className="font-bold flex items-center gap-2">
                                        <Palette className="w-4 h-4" />
                                        Logo công ty
                                    </Label>
                                    <Switch checked={config.showLogo} onCheckedChange={val => setConfig({...config, showLogo: val})} />
                                </div>
                                {config.showLogo && (
                                    <Input 
                                        className="bg-white"
                                        value={config.logoUrl} 
                                        onChange={e => setConfig({...config, logoUrl: e.target.value})} 
                                        placeholder="URL Logo (https://...)"
                                    />
                                )}
                            </div>
                        </div>
                    </div>

                    <Tabs defaultValue="content" className="w-full">
                        <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-12 px-2 gap-2">
                            <TabsTrigger value="content" className="data-[state=active]:bg-zinc-100 gap-1.5"><ListChecks className="w-4 h-4"/> Nội dung</TabsTrigger>
                            <TabsTrigger value="qr" className="data-[state=active]:bg-zinc-100 gap-1.5"><QrCode className="w-4 h-4"/> QR/Barcode</TabsTrigger>
                            <TabsTrigger value="style" className="data-[state=active]:bg-zinc-100 gap-1.5"><Palette className="w-4 h-4"/> Màu sắc</TabsTrigger>
                            <TabsTrigger value="font" className="data-[state=active]:bg-zinc-100 gap-1.5"><Type className="w-4 h-4"/> Font chữ</TabsTrigger>
                            <TabsTrigger value="page" className="data-[state=active]:bg-zinc-100 gap-1.5"><FileType className="w-4 h-4"/> Khổ giấy</TabsTrigger>
                        </TabsList>

                        <div className="p-6">
                            <TabsContent value="content" className="space-y-6 mt-0">
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4 pt-2">
                                        <div className="flex items-center space-x-2 border p-3 rounded-lg">
                                            <Checkbox id="showName" checked={config.showName} onCheckedChange={val => setConfig({...config, showName: !!val})} />
                                            <Label htmlFor="showName">Hiện tên tài sản</Label>
                                        </div>
                                        <div className="flex items-center space-x-2 border p-3 rounded-lg">
                                            <Checkbox id="showCode" checked={config.showCode} onCheckedChange={val => setConfig({...config, showCode: !!val})} />
                                            <Label htmlFor="showCode">Hiện mã tài sản</Label>
                                        </div>
                                        <div className="flex items-center space-x-2 border p-3 rounded-lg">
                                            <Checkbox id="showDept" checked={config.showDept} onCheckedChange={val => setConfig({...config, showDept: !!val})} />
                                            <Label htmlFor="showDept">Hiện phòng ban</Label>
                                        </div>
                                        <div className="flex items-center space-x-2 border p-3 rounded-lg">
                                            <Checkbox id="showUser" checked={config.showUser} onCheckedChange={val => setConfig({...config, showUser: !!val})} />
                                            <Label htmlFor="showUser">Hiện người dùng</Label>
                                        </div>
                                        <div className="flex items-center space-x-2 border p-3 rounded-lg">
                                            <Checkbox id="showLocation" checked={config.showLocation} onCheckedChange={val => setConfig({...config, showLocation: !!val})} />
                                            <Label htmlFor="showLocation">Hiện vị trí</Label>
                                        </div>
                                    </div>
                                </div>
                            </TabsContent>

                             <TabsContent value="qr" className="space-y-6 mt-0">
                                <div className="space-y-6">
                                    <div className="space-y-3">
                                        <Label className="font-bold underline">Chế độ QR Code:</Label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <Button 
                                                variant={config.qrMode === 'url' ? 'default' : 'outline'} 
                                                size="sm"
                                                onClick={() => setConfig({...config, qrMode: 'url'})}
                                            >URL Hồ sơ</Button>
                                            <Button 
                                                variant={config.qrMode === 'pure_id' ? 'default' : 'outline'} 
                                                size="sm"
                                                onClick={() => setConfig({...config, qrMode: 'pure_id'})}
                                            >Mã thuần (ID)</Button>
                                            <Button 
                                                variant={config.qrMode === 'combined_text' ? 'default' : 'outline'} 
                                                size="sm"
                                                onClick={() => setConfig({...config, qrMode: 'combined_text'})}
                                            >Mã tổng hợp (Text)</Button>
                                            <Button 
                                                variant={config.qrMode === 'json' ? 'default' : 'outline'} 
                                                size="sm"
                                                onClick={() => setConfig({...config, qrMode: 'json'})}
                                            >Mã JSON (Máy)</Button>
                                        </div>
                                    </div>

                                    {config.qrMode === 'url' && (
                                        <div className="space-y-2 p-3 bg-zinc-50 rounded-lg border">
                                            <Label>Cấu hình URL mẫu</Label>
                                            <Input 
                                                value={config.qrUrlPattern} 
                                                onChange={e => setConfig({...config, qrUrlPattern: e.target.value})}
                                                placeholder="https://app.com/assets/{{asset_id}}"
                                            />
                                            <p className="text-[10px] text-zinc-400">Dùng: {"{{asset_id}}"}, {"{{asset_code}}"}, {"{{label_asset_code}}"}</p>
                                        </div>
                                    )}

                                    <div className="space-y-3">
                                        <Label className="font-bold underline text-blue-600">Dữ liệu mã hóa (Cho Text/JSON):</Label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {availableFields.map(field => (
                                                <div key={field.id} className="flex items-center space-x-2 p-2 border rounded hover:bg-zinc-50 transition-colors">
                                                    <Checkbox 
                                                        id={`qr-${field.id}`} 
                                                        checked={config.qrFields.includes(field.id)} 
                                                        onCheckedChange={() => toggleQrField(field.id)}
                                                    />
                                                    <Label htmlFor={`qr-${field.id}`} className="cursor-pointer text-sm">{field.label}</Label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t space-y-4">
                                        <div className="space-y-2">
                                            <Label className="flex justify-between">
                                                <span>Kích thước QR Code:</span>
                                                <span className="font-mono text-zinc-400">{config.qrSize}%</span>
                                            </Label>
                                            <Input 
                                                type="range" 
                                                min="20" 
                                                max="60" 
                                                step="1"
                                                value={config.qrSize} 
                                                onChange={e => setConfig({...config, qrSize: parseInt(e.target.value)})}
                                            />
                                        </div>

                                        <div className="flex items-center justify-between p-3 bg-zinc-50 rounded-lg border border-zinc-100">
                                            <Label htmlFor="showBarcode" className="cursor-pointer font-bold">Hiển thị Barcode (Dưới chân)</Label>
                                            <Switch id="showBarcode" checked={config.showBarcode} onCheckedChange={val => setConfig({...config, showBarcode: val})} />
                                        </div>
                                        {config.showBarcode && (
                                            <div className="space-y-2">
                                                <Label>Dữ liệu in Barcode</Label>
                                                <select 
                                                    className="w-full h-10 border rounded px-3 transition-all focus:ring-2 focus:ring-zinc-900"
                                                    value={config.barcodeField}
                                                    onChange={e => setConfig({...config, barcodeField: e.target.value})}
                                                >
                                                    <option value="label_asset_code">Mã in tem</option>
                                                    <option value="asset_code">Mã nội bộ</option>
                                                    <option value="serial_number">Số Serial</option>
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="style" className="space-y-4 mt-0">
                                <div className="space-y-2">
                                    <Label>Màu sắc chủ đạo (Viền, Line)</Label>
                                    <div className="flex gap-2">
                                        <Input 
                                            type="color" 
                                            value={config.primaryColor} 
                                            onChange={e => setConfig({...config, primaryColor: e.target.value})}
                                            className="w-16 h-10 p-1"
                                        />
                                        <Input 
                                            value={config.primaryColor} 
                                            onChange={e => setConfig({...config, primaryColor: e.target.value})}
                                            className="font-mono flex-grow"
                                            placeholder="#000000"
                                        />
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="font" className="space-y-6 mt-0">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label className="flex justify-between">
                                            <span>Cỡ chữ Tiêu đề (pt):</span>
                                            <span className="font-mono text-zinc-400">{config.headerFontSize}pt</span>
                                        </Label>
                                        <Input 
                                            type="range" 
                                            min="5" 
                                            max="12" 
                                            step="0.5"
                                            value={config.headerFontSize} 
                                            onChange={e => setConfig({...config, headerFontSize: parseFloat(e.target.value)})}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="flex justify-between">
                                            <span>Cỡ chữ Nội dung (pt):</span>
                                            <span className="font-mono text-zinc-400">{config.fontSize}pt</span>
                                        </Label>
                                        <Input 
                                            type="range" 
                                            min="6" 
                                            max="14" 
                                            step="0.5"
                                            value={config.fontSize} 
                                            onChange={e => setConfig({...config, fontSize: parseFloat(e.target.value)})}
                                        />
                                    </div>
                                </div>
                            </TabsContent>

                             <TabsContent value="page" className="space-y-4 mt-0">
                                <div className="space-y-4">
                                    <div className="space-y-3">
                                        <Label className="font-bold underline">Chế độ in (Print Mode):</Label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <Button 
                                                variant={config.printMode === 'roll' ? 'default' : 'outline'} 
                                                size="sm"
                                                onClick={() => setConfig({...config, printMode: 'roll'})}
                                            >Máy Barcode (Cuộn)</Button>
                                            <Button 
                                                variant={config.printMode === 'sheet' ? 'default' : 'outline'} 
                                                size="sm"
                                                onClick={() => setConfig({...config, printMode: 'sheet'})}
                                            >Máy Văn phòng (Tờ)</Button>
                                        </div>
                                    </div>

                                    {config.printMode === 'sheet' && (
                                        <div className="p-4 bg-zinc-50 border rounded-lg space-y-4">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label>Khổ tờ in</Label>
                                                    <select 
                                                        className="w-full h-10 border rounded px-3 bg-white"
                                                        value={config.pageType}
                                                        onChange={e => setConfig({...config, pageType: e.target.value as any})}
                                                    >
                                                        <option value="A4">A4 (210x297mm)</option>
                                                        <option value="A5">A5 (148x210mm)</option>
                                                        <option value="Letter">Letter</option>
                                                    </select>
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Lề trang (mm)</Label>
                                                    <Input 
                                                        type="number" 
                                                        value={config.pageMargin} 
                                                        onChange={e => setConfig({...config, pageMargin: parseInt(e.target.value)})}
                                                    />
                                                </div>
                                            </div>
                                            <p className="text-[10px] text-zinc-500 italic">Số lượng tem trên mỗi trang sẽ được tự động tính toán dựa trên cỡ tem.</p>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Chiều rộng Tem (mm)</Label>
                                            <Input 
                                                type="number" 
                                                value={config.width} 
                                                onChange={e => {
                                                    const w = parseInt(e.target.value);
                                                    setConfig({...config, width: w, paperWidth: Math.max(config.paperWidth, w * config.labelsPerRow)});
                                                }}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Chiều cao Tem (mm)</Label>
                                            <Input 
                                                type="number" 
                                                value={config.height} 
                                                onChange={e => setConfig({...config, height: parseInt(e.target.value)})}
                                            />
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t space-y-4">
                                        <Label className="font-bold underline">Cấu hình Bố cục in (Multi-column):</Label>
                                        
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label>Số tem trên hàng (1, 2, 3...)</Label>
                                                <Input 
                                                    type="number" 
                                                    min="1"
                                                    max="10"
                                                    value={config.labelsPerRow} 
                                                    onChange={e => {
                                                        const count = parseInt(e.target.value);
                                                        setConfig({...config, labelsPerRow: count, paperWidth: Math.max(config.paperWidth, config.width * count)});
                                                    }}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>{config.printMode === 'roll' ? 'Tổng chiều rộng Cuộn' : 'Rộng tờ in'} (mm)</Label>
                                                <Input 
                                                    type="number" 
                                                    value={config.paperWidth} 
                                                    onChange={e => setConfig({...config, paperWidth: parseInt(e.target.value)})}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label>Khoảng cách ngang (Gap X - mm)</Label>
                                                <Input 
                                                    type="number" 
                                                    step="0.5"
                                                    value={config.horizontalGap} 
                                                    onChange={e => setConfig({...config, horizontalGap: parseFloat(e.target.value)})}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Khoảng cách dọc (Gap Y - mm)</Label>
                                                <Input 
                                                    type="number" 
                                                    step="0.5"
                                                    value={config.verticalGap} 
                                                    onChange={e => setConfig({...config, verticalGap: parseFloat(e.target.value)})}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-zinc-50 rounded border border-dashed text-[10px] text-zinc-500">
                                        {config.printMode === 'roll' 
                                            ? "Sử dụng cho máy in chuyên dụng (TSC, Zebra...) với cuộn tem liên tục."
                                            : "Sử dụng cho máy in văn phòng (HP, Canon...) với giấy Decal dạng tờ."
                                        }
                                    </div>
                                </div>
                            </TabsContent>
                        </div>
                    </Tabs>
                    <div className="p-4 bg-zinc-50 border-t flex items-center justify-between gap-4">
                        <div className="flex-grow flex items-center gap-2">
                            <Input 
                                value={templateName}
                                onChange={e => setTemplateName(e.target.value)}
                                className="h-9 bg-white max-w-[200px]"
                                placeholder="Tên mẫu thiết kế..."
                            />
                            <Button 
                                onClick={handleSaveToDB} 
                                disabled={isLoading}
                                variant="outline"
                                className="h-9 gap-2 border-zinc-300 hover:bg-zinc-100"
                            >
                                <Database className="w-4 h-4 text-zinc-500" />
                                Lưu vào Hệ thống
                            </Button>
                        </div>
                        <Button onClick={handleSaveLocal} className="bg-zinc-900 h-9 gap-2">
                            <Save className="w-4 h-4"/> Lưu nháp trình duyệt
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card className="xl:col-span-5 shadow-xl border-zinc-100 rounded-2xl bg-zinc-50/30 overflow-hidden">
                <CardHeader className="bg-white/50 border-b p-4">
                    <CardTitle className="text-lg flex items-center gap-2 text-zinc-600">
                        <QrCode className="w-5 h-5" />
                        Xem trước tem thực tế
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center p-12 min-h-[400px]">
                    <div className="mb-4 text-xs font-bold text-zinc-400 uppercase tracking-widest bg-white px-3 py-1 rounded-full shadow-sm border">
                        {config.paperWidth}mm (Roll) | {config.width}x{config.height}mm (Label)
                    </div>
                    <div className="flex flex-col gap-8 items-center bg-white p-6 rounded-xl border shadow-inner">
                        <div className="grid" style={{ 
                            gridTemplateColumns: `repeat(${config.labelsPerRow}, ${config.width}mm)`,
                            gap: `${config.verticalGap}mm ${config.horizontalGap}mm`
                        }}>
                            {Array.from({ length: Math.min(config.labelsPerRow * 2, 6) }).map((_, i) => {
                                const assetIdx = assetsForPrint.length > 0 ? i % assetsForPrint.length : 0;
                                const currentAsset = assetsForPrint.length > 0 ? assetsForPrint[assetIdx] : sampleAsset;
                                
                                return (
                                    <div key={i} className={i >= config.labelsPerRow ? 'opacity-30' : ''}>
                                        <LabelPreview 
                                            width={config.width}
                                            height={config.height}
                                            data={{
                                                ...currentAsset,
                                                employee_name: currentAsset.employees?.full_name || currentAsset.employee_name
                                            }}
                                            config={config}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    
                    <div className="mt-12 w-full space-y-4">
                        <div className="flex items-center gap-2 text-amber-600 text-[10px] font-bold uppercase tracking-wider bg-amber-50 p-3 rounded-lg border border-amber-100">
                            Lưu ý: Khi in thực tế, hãy chọn "Margins: None" trong cài đặt trình duyệt để đảm bảo kích thước chính xác.
                        </div>
                        
                        {assetsForPrint.length > 0 && (
                            <Button 
                                onClick={() => window.print()} 
                                className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold gap-2 shadow-lg"
                            >
                                <Printer className="w-5 h-5" />
                                IN {assetsForPrint.length} TEM THỰC TẾ
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Print Area - Hidden on screen, visible on print */}
            {/* Print Area - Hidden on screen, visible on print */}
            <div data-print-portal="labels" className="hidden print:block fixed inset-0 bg-white z-[9999]">
                <style>{`
                    @media print {
                        @page {
                            size: ${config.printMode === 'roll' ? `${config.width}mm ${config.height}mm` : config.pageType};
                            margin: 0;
                        }
                        
                        body {
                            margin: 0;
                            padding: 0;
                        }

                        /* Hide everything but the portal */
                        body > *:not([data-print-portal="labels"]) {
                            display: none !important;
                        }

                        [data-print-portal="labels"] {
                            visibility: visible !important;
                            display: block !important;
                            position: absolute !important;
                            left: 0 !important;
                            top: 0 !important;
                            width: 100% !important;
                        }

                        .print-item {
                            page-break-after: always;
                            break-after: page;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            width: 100%;
                            height: ${config.printMode === 'roll' ? `${config.height}mm` : 'auto'};
                        }

                        /* For sheet mode, we might want a grid instead */
                        ${config.printMode === 'sheet' ? `
                            .print-container {
                                display: grid;
                                grid-template-columns: repeat(${config.labelsPerRow}, ${config.width}mm);
                                gap: ${config.verticalGap}mm ${config.horizontalGap}mm;
                                padding: ${config.pageMargin}mm;
                            }
                            .print-item {
                                page-break-after: auto;
                                break-after: auto;
                                width: ${config.width}mm;
                                height: ${config.height}mm;
                            }
                        ` : ''}
                    }
                `}</style>
                <div className={`print-container ${config.printMode === 'roll' ? 'flex flex-col' : ''}`}>
                    {assetsForPrint.map((asset, idx) => (
                        <div key={asset.id + '-' + idx} className="print-item">
                            <LabelPreview 
                                width={config.width}
                                height={config.height}
                                data={{
                                    ...asset,
                                    employee_name: asset.employees?.full_name || asset.employee_name
                                }}
                                config={config}
                            />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
