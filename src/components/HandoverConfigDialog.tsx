import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { supabase } from '../integrations/supabase/client';
import { toast } from 'sonner';
import { Settings, ExternalLink } from 'lucide-react';

interface HandoverConfigDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function HandoverConfigDialog({ open, onOpenChange }: HandoverConfigDialogProps) {
    const [driveUrl, setDriveUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) {
            fetchSettings();
        }
    }, [open]);

    const fetchSettings = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('system_settings')
            .select('value')
            .eq('key', 'handover_drive_url')
            .single();

        if (error) {
            if (error.code !== 'PGRST116') { // Ignore not found error
                console.error('Error fetching settings:', error);
                toast.error("Không thể tải cài đặt");
            }
        } else if (data) {
            setDriveUrl(data.value || '');
        }
        setLoading(false);
    };

    const handleSave = async () => {
        try {
            setSaving(true);

            // Upsert logic
            const { error } = await supabase
                .from('system_settings')
                .upsert({
                    key: 'handover_drive_url',
                    value: driveUrl,
                    description: 'Public Google Drive folder for storing handover PDFs'
                });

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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Settings className="h-5 w-5" /> Cấu hình Bàn giao
                    </DialogTitle>
                    <DialogDescription>
                        Cài đặt đường dẫn lưu trữ mặc định cho quy trình bàn giao.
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
