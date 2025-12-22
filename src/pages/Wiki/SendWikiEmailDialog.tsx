import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Users, Check } from "lucide-react";
import { EmployeeSelectionDialog } from "@/components/calendar/EmployeeSelectionDialog";
import { RichTextEditor } from "@/components/RichTextEditor"; // Use RichTextEditor for Intro if possible

interface SendWikiEmailDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    post: {
        id: string;
        title: string;
    } | null;
}

export function SendWikiEmailDialog({ open, onOpenChange, post }: SendWikiEmailDialogProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [targetType, setTargetType] = useState<'ALL' | 'CUSTOM'>('ALL');
    const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
    const [isEmployeeDialogOpen, setIsEmployeeDialogOpen] = useState(false);

    const [subject, setSubject] = useState("");
    const [introText, setIntroText] = useState("");
    const [isDraftLoading, setIsDraftLoading] = useState(false);
    const [lastSaved, setLastSaved] = useState<Date | null>(null);

    // UNIQUE KEY for this context: wiki_broadcast_{post_id}
    // This allows different drafts for different posts, or we could just use 'wiki_broadcast_generic'
    // Let's use generic for now as per requirement "mẫu chữ ký hoặc form thông báo chuẩn" (standard form saving).
    // If we want per-post drafts, we'd append post?.id. But user likely wants a template.
    // Let's stick to a generic draft for "wiki_broadcast" so they can reuse their signature/intro.
    const DRAFT_KEY = 'wiki_broadcast_draft';

    // 1. Load Draft on Open
    useEffect(() => {
        if (open) {
            const loadDraft = async () => {
                try {
                    setIsDraftLoading(true);
                    const { data: { user } } = await supabase.auth.getUser();
                    if (!user) return;

                    const { data, error } = await supabase
                        .from('email_drafts')
                        .select('subject, content, updated_at')
                        .eq('user_id', user.id)
                        .eq('draft_key', DRAFT_KEY)
                        .maybeSingle();

                    if (error) throw error;

                    if (data) {
                        if (data.subject) setSubject(data.subject);
                        if (data.content) setIntroText(data.content);
                        if (data.updated_at) setLastSaved(new Date(data.updated_at));
                        console.log("Draft loaded:", data);
                    }
                } catch (err) {
                    console.error("Error loading draft:", err);
                } finally {
                    setIsDraftLoading(false);
                }
            };
            loadDraft();
        }
    }, [open]);

    // 2. Auto-Save Draft (Debounced)
    useEffect(() => {
        if (!open) return; // Don't save if closed (unless we want to save on close, but effect handles changes)

        // Skip saving if empty to avoid overwriting with empty on initial load race condition
        // But we DO want to save empty if user clears it. 
        // We rely on isDraftLoading to avoid saving while loading.
        if (isDraftLoading) return;

        const timer = setTimeout(async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                // Use the RPC helper or direct insert
                const { error } = await supabase.rpc('save_email_draft', {
                    p_draft_key: DRAFT_KEY,
                    p_subject: subject,
                    p_content: introText,
                    p_metadata: { targetType, recipientCount: selectedRecipients.length }
                });

                if (error) throw error;

                setLastSaved(new Date());
            } catch (err) {
                console.error("Error saving draft:", err);
            }
        }, 2000); // Save after 2 seconds of inactivity

        return () => clearTimeout(timer);
    }, [subject, introText, open, isDraftLoading]);

    const handleSend = async () => {
        if (!post) return;

        try {
            setLoading(true);

            let recipients: string[] = [];

            if (targetType === 'ALL') {
                // Fetch all active employees
                const { data, error } = await supabase
                    .from('employees')
                    .select('email')
                    .eq('employment_status', 'ACTIVE')
                    .not('email', 'is', null);

                if (error) throw error;
                recipients = data.map(e => e.email as string);
            } else {
                if (selectedRecipients.length === 0) {
                    toast({
                        title: "Lỗi",
                        description: "Vui lòng chọn ít nhất một người nhận",
                        variant: "destructive",
                    });
                    setLoading(false);
                    return;
                }
                recipients = selectedRecipients;
            }

            // Call RPC
            const { error: rpcError } = await supabase.rpc('broadcast_wiki_post', {
                p_post_id: post.id,
                p_custom_subject: subject || null,
                p_intro_text: introText || null, // Rich text content including signature/images
                p_recipients: recipients
            });

            if (rpcError) throw rpcError;

            toast({
                title: "Đã gửi email",
                description: `Email đang được gửi đến ${recipients.length} người nhận.`,
            });

            // Clear draft after successful send? 
            // Or keep it? User asked for "using again".
            // If we clear it, they lose their signature.
            // Requirement says: "nhớ nội dung cũ mỗi khi mở lại" (remember old content when opening again)
            // So we DO NOT clear it. We keep it as a template.

            onOpenChange(false);
            // We do NOT reset state here so it persists if they re-open immediately
            // But if they change post? The draft key is generic 'wiki_broadcast_draft'.
            // This acts like a signature/template. Perfect.

        } catch (error: any) {
            console.error("Error sending email:", error);
            toast({
                title: "Gửi thất bại",
                description: error.message || "Có lỗi xảy ra khi gửi email",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-[820px] max-h-[95vh] h-full sm:h-[850px] overflow-hidden flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex justify-between items-center">
                            <span>Gửi Email Thông Báo</span>
                            {lastSaved && (
                                <span className="text-xs font-normal text-muted-foreground mr-8">
                                    Đã lưu nháp {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            )}
                        </DialogTitle>
                        <DialogDescription>
                            Gửi email thông báo cho bài viết: <b>{post?.title}</b>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6 py-4 flex-1 overflow-y-auto px-1">
                        {/* 1. Recipients */}
                        <div className="space-y-3">
                            <Label className="text-base">Người nhận</Label>
                            <RadioGroup value={targetType} onValueChange={(v: 'ALL' | 'CUSTOM') => setTargetType(v)}>
                                <div className="flex items-center space-x-2 border p-3 rounded-md cursor-pointer hover:bg-slate-50">
                                    <RadioGroupItem value="ALL" id="r-all" />
                                    <Label htmlFor="r-all" className="flex-1 cursor-pointer font-normal flex items-center">
                                        <Users className="w-4 h-4 mr-2 text-blue-500" />
                                        Tất cả nhân viên đang làm việc (Active)
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-2 border p-3 rounded-md cursor-pointer hover:bg-slate-50">
                                    <RadioGroupItem value="CUSTOM" id="r-custom" />
                                    <Label htmlFor="r-custom" className="flex-1 cursor-pointer font-normal">
                                        Chọn người nhận cụ thể
                                    </Label>
                                    {targetType === 'CUSTOM' && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setIsEmployeeDialogOpen(true)}
                                        >
                                            {selectedRecipients.length > 0 ? `Đã chọn ${selectedRecipients.length}` : "Chọn danh sách"}
                                        </Button>
                                    )}
                                </div>
                            </RadioGroup>

                            {targetType === 'CUSTOM' && selectedRecipients.length > 0 && (
                                <div className="text-sm text-green-600 flex items-center px-2">
                                    <Check className="w-3 h-3 mr-1" /> Đã chọn {selectedRecipients.length} email
                                </div>
                            )}
                        </div>

                        {/* 2. Custom Subject */}
                        <div className="space-y-2">
                            <Label>Tiêu đề Email (Tùy chọn)</Label>
                            <Input
                                placeholder={`🔔 Thông báo mới: ${post?.title}`}
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                            />
                        </div>

                        {/* 3. Intro Text / Body */}
                        <div className="space-y-2">
                            <Label>Lời dẫn / Nội dung thêm (Tùy chọn)</Label>
                            <div className="text-xs text-gray-500 mb-1">
                                Bạn có thể soạn thảo lời dẫn, chèn chữ ký, logo hoặc hình ảnh riêng tại đây. Nội dung này sẽ xuất hiện ở đầu email.
                            </div>
                            {/* We use RichTextEditor here to allow full HTML signature */}
                            <div className="border rounded-md min-h-[250px]">
                                <RichTextEditor
                                    content={introText}
                                    onChange={setIntroText}
                                    placeholder="Nhập lời chào, lý do gửi hoặc chữ ký của bạn..."
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="mt-auto border-t pt-4">
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            Hủy
                        </Button>
                        <Button onClick={handleSend} disabled={loading}>
                            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                            Gửi ngay
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <EmployeeSelectionDialog
                open={isEmployeeDialogOpen}
                onOpenChange={setIsEmployeeDialogOpen}
                onSelect={(emails) => setSelectedRecipients(emails)}
                selectedEmails={selectedRecipients}
            />
        </>
    );
}
