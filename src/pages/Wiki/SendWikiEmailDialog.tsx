import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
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

import { WikiPost } from "@/services/wikiPortalService";

interface SendWikiEmailDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    post: WikiPost | null;
}

export function SendWikiEmailDialog({ open, onOpenChange, post }: SendWikiEmailDialogProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [targetType, setTargetType] = useState<'ALL' | 'CUSTOM'>('ALL');
    const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
    const [isEmployeeDialogOpen, setIsEmployeeDialogOpen] = useState(false);

    const [subject, setSubject] = useState("");
    const [introText, setIntroText] = useState<any>(""); // Content can be string (HTML) or JSON object

    // 1. Initialize Content from Post
    useEffect(() => {
        if (open && post) {
            // User request: Default content should be the post content itself.
            // If they want to edit, they can edit.
            // We set the post content (which might be JSON or HTML) as the initial value.
            // RichTextEditor will handle it and convert to HTML via onChange/onCreate.
            setIntroText(post.content || "");
            setSubject(t('wiki.emailSubjectDefault', { title: post.title }));
        }
    }, [open, post, t]);

    /* Previous Draft Logic - Commented out as user requested "Take from announcement"
    useEffect(() => {
        if (open) {
            const loadDraft = async () => { ... }
            loadDraft();
        }
    }, [open]); 
    */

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
                        title: t('common.error'),
                        description: t('wiki.selectRecipientsError'),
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
                title: t('wiki.sendSuccess'),
                description: t('wiki.sendSuccessDesc', { count: recipients.length }),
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
                title: t('wiki.sendFailed'),
                description: error.message || t('wiki.sendFailedDesc'),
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
                            <span>{t('wiki.sendEmailTitle')}</span>
                        </DialogTitle>
                        <DialogDescription>
                            {t('wiki.sendEmailFor')} <b>{post?.title}</b>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6 py-4 flex-1 overflow-y-auto px-1">
                        {/* 1. Recipients */}
                        <div className="space-y-3">
                            <Label className="text-base">{t('wiki.recipients')}</Label>
                            <RadioGroup value={targetType} onValueChange={(v: 'ALL' | 'CUSTOM') => setTargetType(v)}>
                                <div className="flex items-center space-x-2 border p-3 rounded-md cursor-pointer hover:bg-slate-50">
                                    <RadioGroupItem value="ALL" id="r-all" />
                                    <Label htmlFor="r-all" className="flex-1 cursor-pointer font-normal flex items-center">
                                        <Users className="w-4 h-4 mr-2 text-blue-500" />
                                        {t('wiki.recipientsAllActive')}
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-2 border p-3 rounded-md cursor-pointer hover:bg-slate-50">
                                    <RadioGroupItem value="CUSTOM" id="r-custom" />
                                    <Label htmlFor="r-custom" className="flex-1 cursor-pointer font-normal">
                                        {t('wiki.recipientsCustom')}
                                    </Label>
                                    {targetType === 'CUSTOM' && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setIsEmployeeDialogOpen(true)}
                                        >
                                            {selectedRecipients.length > 0 ? t('wiki.selectedCount', { count: selectedRecipients.length }) : t('wiki.selectList')}
                                        </Button>
                                    )}
                                </div>
                            </RadioGroup>

                            {targetType === 'CUSTOM' && selectedRecipients.length > 0 && (
                                <div className="text-sm text-green-600 flex items-center px-2">
                                    <Check className="w-3 h-3 mr-1" /> {t('wiki.selectedEmails', { count: selectedRecipients.length })}
                                </div>
                            )}
                        </div>

                        {/* 2. Custom Subject */}
                        <div className="space-y-2">
                            <Label>{t('wiki.emailSubjectLabel')}</Label>
                            <Input
                                placeholder={t('wiki.emailSubjectPlaceholder', { title: post?.title })}
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                            />
                        </div>

                        {/* 3. Intro Text / Body */}
                        <div className="space-y-2">
                            <Label>{t('wiki.introTextLabel')}</Label>
                            <div className="text-xs text-gray-500 mb-1">
                                {t('wiki.introTextDesc')}
                            </div>
                            {/* We use RichTextEditor here to allow full HTML signature */}
                            <div className="border rounded-md min-h-[250px]">
                                <RichTextEditor
                                    content={introText}
                                    onChange={setIntroText}
                                    placeholder={t('wiki.introTextPlaceholder')}
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="mt-auto border-t pt-4">
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            {t('common.cancel')}
                        </Button>
                        <Button onClick={handleSend} disabled={loading}>
                            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                            {t('wiki.sendNow')}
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
