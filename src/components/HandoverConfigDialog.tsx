import { useEffect, useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { supabase } from '../integrations/supabase/client';
import { toast } from 'sonner';
import { Settings, ExternalLink, Upload, ImageIcon } from 'lucide-react';

interface HandoverConfigDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function HandoverConfigDialog({ open, onOpenChange }: HandoverConfigDialogProps) {
    const [driveUrl, setDriveUrl] = useState('');
    const [tflexLogoUrl, setTflexLogoUrl] = useState('');
    const [kttLogoUrl, setKttLogoUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadingKtt, setUploadingKtt] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const kttFileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            fetchSettings();
        }
    }, [open]);

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const [driveRes, tflexLogoRes, kttLogoRes] = await Promise.all([
                supabase.from('system_settings').select('value').eq('key', 'handover_drive_url').maybeSingle(),
                supabase.from('system_settings').select('value').eq('key', 'tflex_logo_url').maybeSingle(),
                supabase.from('system_settings').select('value').eq('key', 'ktt_logo_url').maybeSingle(),
            ]);
            
            if (driveRes.data?.value) setDriveUrl(driveRes.data.value);
            if (tflexLogoRes.data?.value) setTflexLogoUrl(tflexLogoRes.data.value);
            if (kttLogoRes.data?.value) setKttLogoUrl(kttLogoRes.data.value);
        } catch (error) {
            console.error('Error fetching settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const upserts = [
                { key: 'handover_drive_url', value: driveUrl, description: 'Public Google Drive folder for storing handover PDFs' },
                { key: 'tflex_logo_url', value: tflexLogoUrl, description: 'Logo URL for TFlex print template' },
                { key: 'ktt_logo_url', value: kttLogoUrl, description: 'Logo URL for KTT print template' },
            ];
            const { error } = await supabase.from('system_settings').upsert(upserts);
            if (error) throw error;
            toast.success("Đã lưu cấu hình thành công!");
            onOpenChange(false);
        } catch (error) {
            console.error('Error saving settings:', error);
            toast.error("Lỗi khi lưu cấu hình.");
        } finally {
            setSaving(false);
        }
    };

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast.error('Chỉ chấp nhận file ảnh'); return; }
        try {
            setUploading(true);
            const ext = file.name.split('.').pop();
            const path = `company-logos/tflex-logo-${Date.now()}.${ext}`;
            const { error: upErr } = await supabase.storage.from('handover-docs').upload(path, file, { upsert: true });
            if (upErr) throw upErr;
            const { data: urlData } = supabase.storage.from('handover-docs').getPublicUrl(path);
            setTflexLogoUrl(urlData.publicUrl);
            toast.success('Đã upload logo TFlex thành công!');
        } catch (err) {
            console.error(err);
            toast.error('Lỗi khi upload logo TFlex');
        } finally {
            setUploading(false);
        }
    };

    const handleKttLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast.error('Chỉ chấp nhận file ảnh'); return; }
        try {
            setUploadingKtt(true);
            const ext = file.name.split('.').pop();
            const path = `company-logos/ktt-logo-${Date.now()}.${ext}`;
            const { error: upErr } = await supabase.storage.from('handover-docs').upload(path, file, { upsert: true });
            if (upErr) throw upErr;
            const { data: urlData } = supabase.storage.from('handover-docs').getPublicUrl(path);
            setKttLogoUrl(urlData.publicUrl);
            toast.success('Đã upload logo KTT thành công!');
        } catch (err) {
            console.error(err);
            toast.error('Lỗi khi upload logo KTT');
        } finally {
            setUploadingKtt(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Settings className="h-5 w-5" /> Cấu hình Bàn giao
                    </DialogTitle>
                    <DialogDescription>
                        Cài đặt đường dẫn lưu trữ và thương hiệu cho quy trình bàn giao.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="drive-url">Link Thư mục Google Drive (Chung)</Label>
                        <Input
                            id="drive-url"
                            value={driveUrl}
                            onChange={(e) => setDriveUrl(e.target.value)}
                            placeholder="https://drive.google.com/..."
                        />
                        <p className="text-xs text-gray-500">
                            Link này sẽ được hiển thị cho nhân viên sau khi ký nhận để họ upload file.
                        </p>
                    </div>

                    {driveUrl && (
                        <div className="text-sm">
                            <a
                                href={driveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline flex items-center gap-1"
                            >
                                <ExternalLink className="h-3 w-3" /> Kiểm tra liên kết
                            </a>
                        </div>
                    )}

                    {/* KTT Logo */}
                    <div className="grid gap-2 border-t pt-4">
                        <Label className="flex items-center gap-1 font-semibold text-blue-700">
                            <ImageIcon className="h-4 w-4" /> Logo mẫu in KTT (Standard)
                        </Label>
                        <div className="flex items-center gap-2">
                            <Input
                                value={kttLogoUrl}
                                onChange={(e) => setKttLogoUrl(e.target.value)}
                                placeholder="https://... (URL ảnh logo)"
                                className="flex-1"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => kttFileInputRef.current?.click()}
                                disabled={uploadingKtt}
                            >
                                <Upload className="h-3.5 w-3.5 mr-1" />
                                {uploadingKtt ? 'Đang upload...' : 'Upload'}
                            </Button>
                            <input ref={kttFileInputRef} type="file" accept="image/*" className="hidden" onChange={handleKttLogoUpload} />
                        </div>
                        {kttLogoUrl && (
                            <div className="flex items-center gap-3 p-2 border rounded bg-gray-50">
                                <img src={kttLogoUrl} alt="KTT Logo" className="h-10 object-contain border" onError={(e) => { (e.target as HTMLImageElement).style.display='none'; }} />
                                <span className="text-xs text-gray-500">Preview logo KTT</span>
                            </div>
                        )}
                        <p className="text-xs text-gray-500">Logo hiển thị trong mẫu in biên bản tiêu chuẩn (KTT).</p>
                    </div>

                    {/* TFlex Logo */}
                    <div className="grid gap-2 border-t pt-4">
                        <Label className="flex items-center gap-1 font-semibold text-orange-700">
                            <ImageIcon className="h-4 w-4" /> Logo mẫu in TFlex
                        </Label>
                        <div className="flex items-center gap-2">
                            <Input
                                value={tflexLogoUrl}
                                onChange={(e) => setTflexLogoUrl(e.target.value)}
                                placeholder="https://... (URL ảnh logo)"
                                className="flex-1"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                            >
                                <Upload className="h-3.5 w-3.5 mr-1" />
                                {uploading ? 'Đang upload...' : 'Upload'}
                            </Button>
                            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                        </div>
                        {tflexLogoUrl && (
                            <div className="flex items-center gap-3 p-2 border rounded bg-gray-50">
                                <img src={tflexLogoUrl} alt="TFlex Logo" className="h-10 object-contain border" onError={(e) => { (e.target as HTMLImageElement).style.display='none'; }} />
                                <span className="text-xs text-gray-500">Preview logo TFlex</span>
                            </div>
                        )}
                        <p className="text-xs text-gray-500">Logo hiển thị trong mẫu in biên bản của TFlex Engineering.</p>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Hủy</Button>
                    <Button onClick={handleSave} disabled={saving || loading}>
                        {saving ? 'Đang lưu...' : 'Lưu Thay đổi'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
