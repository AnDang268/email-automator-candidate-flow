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
    // We use simple textarea for now to avoid complexity of double rich text, 
    // but acts as "Intro Text" which allows HTML if we want, or just text.
    // Requirement: "chữ ký không cần như gửi candidate, người soạn thảo có thể tự chèn hình và thông tin chữ ký logo hoặc html"
    // So validation: we should probably use RichTextEditor for the Intro too?
    // Let's use the existing RichTextEditor component if it supports standalone usage.
    const [introText, setIntroText] = useState("");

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

            onOpenChange(false);
            // Reset state
            setTargetType('ALL');
            setSelectedRecipients([]);
            setSubject("");
            setIntroText("");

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
                        <DialogTitle>Gửi Email Thông Báo</DialogTitle>
                        <DialogDescription>
                            Gửi email thông báo cho bài viết: <b>{post?.title}</b>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6 py-4">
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
                            <div className="border rounded-md min-h-[150px]">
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
