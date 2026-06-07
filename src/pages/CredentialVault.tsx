/**
 * 🔐 Credential Vault
 *
 * Table + expandable row layout.
 * Click any row to expand and see all fields inline.
 * 8 categories matching the design spec.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/ui/responsive-layout';
import { useTranslation } from 'react-i18next';
import {
    Copy, Eye, EyeOff, RefreshCw, Plus, Trash2, Pencil,
    Shield, ChevronDown, ChevronRight, Search, X,
    Laptop, Server, Package, Cloud, Globe, Wifi, Smartphone, FolderKey
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface CredentialField {
    id: string;
    label: string;
    value: string;
    type: 'text' | 'password' | 'textarea' | 'url';
    secret: boolean;
}

export interface Credential {
    id: string;
    category: string;
    name: string;
    description?: string;
    tags: string[];
    expiry?: string | null;
    linked_asset?: string | null;
    linked_employee?: string | null;
    fields: CredentialField[];
    strength: number;
    created_by?: string;
    created_at: string;
    updated_at: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants — 8 categories matching spec
// ─────────────────────────────────────────────────────────────────────────────

const CRED_CATS = [
    { id: 'device', label: 'Thiết bị', icon: <Laptop className="w-3.5 h-3.5" />, emoji: '💻', color: '#4F8EF7' },
    { id: 'server', label: 'Server / VPS', icon: <Server className="w-3.5 h-3.5" />, emoji: '🖥️', color: '#10B981' },
    { id: 'software', label: 'Phần mềm', icon: <Package className="w-3.5 h-3.5" />, emoji: '📦', color: '#F59E0B' },
    { id: 'cloud', label: 'Cloud / SaaS', icon: <Cloud className="w-3.5 h-3.5" />, emoji: '☁️', color: '#6C63FF' },
    { id: 'domain', label: 'Domain / Hosting', icon: <Globe className="w-3.5 h-3.5" />, emoji: '🌐', color: '#EF4444' },
    { id: 'social', label: 'Tài sản số', icon: <Smartphone className="w-3.5 h-3.5" />, emoji: '📱', color: '#EC4899' },
    { id: 'network', label: 'Hạ tầng mạng', icon: <Wifi className="w-3.5 h-3.5" />, emoji: '🔌', color: '#14B8A6' },
    { id: 'other', label: 'Khác', icon: <FolderKey className="w-3.5 h-3.5" />, emoji: '🗂️', color: '#8B5CF6' },
];

const CRED_TEMPLATES: Record<string, Omit<CredentialField, 'id'>[]> = {
    server: [
        { label: 'IP / Host', value: '', type: 'text', secret: false },
        { label: 'Port', value: '22', type: 'text', secret: false },
        { label: 'Username', value: 'root', type: 'text', secret: false },
        { label: 'Password', value: '', type: 'password', secret: true },
        { label: 'SSH Private Key', value: '', type: 'textarea', secret: true },
    ],
    device: [
        { label: 'Serial Number', value: '', type: 'text', secret: false },
        { label: 'Login User', value: '', type: 'text', secret: false },
        { label: 'Login Password', value: '', type: 'password', secret: true },
        { label: 'BIOS Password', value: '', type: 'password', secret: true },
    ],
    cloud: [
        { label: 'Account Email', value: '', type: 'text', secret: false },
        { label: 'Password', value: '', type: 'password', secret: true },
        { label: 'Account ID', value: '', type: 'text', secret: false },
        { label: 'Access Key', value: '', type: 'text', secret: false },
        { label: 'Secret Key', value: '', type: 'password', secret: true },
    ],
    software: [
        { label: 'Email / Username', value: '', type: 'text', secret: false },
        { label: 'Password', value: '', type: 'password', secret: true },
        { label: 'License Key', value: '', type: 'text', secret: false },
        { label: 'Số seats', value: '', type: 'text', secret: false },
    ],
    domain: [
        { label: 'Registrar', value: '', type: 'text', secret: false },
        { label: 'Account Email', value: '', type: 'text', secret: false },
        { label: 'Password', value: '', type: 'password', secret: true },
        { label: 'Ngày hết hạn', value: '', type: 'text', secret: false },
        { label: 'cPanel Password', value: '', type: 'password', secret: true },
    ],
    social: [
        { label: 'URL', value: '', type: 'url', secret: false },
        { label: 'Email / User', value: '', type: 'text', secret: false },
        { label: 'Password', value: '', type: 'password', secret: true },
        { label: '2FA / Backup Code', value: '', type: 'password', secret: true },
    ],
    network: [
        { label: 'IP Management', value: '192.168.1.1', type: 'text', secret: false },
        { label: 'Username', value: 'admin', type: 'text', secret: false },
        { label: 'Password', value: '', type: 'password', secret: true },
        { label: 'Enable Secret', value: '', type: 'password', secret: true },
    ],
    other: [
        { label: 'Username', value: '', type: 'text', secret: false },
        { label: 'Password', value: '', type: 'password', secret: true },
    ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function getCat(id: string) {
    return CRED_CATS.find(c => c.id === id) ?? CRED_CATS[CRED_CATS.length - 1];
}

function calcStrength(pwd: string): number {
    if (!pwd) return 0;
    let s = 0;
    if (pwd.length >= 8) s += 20;
    if (pwd.length >= 12) s += 15;
    if (pwd.length >= 16) s += 10;
    if (/[a-z]/.test(pwd)) s += 10;
    if (/[A-Z]/.test(pwd)) s += 15;
    if (/[0-9]/.test(pwd)) s += 15;
    if (/[^a-zA-Z0-9]/.test(pwd)) s += 15;
    return Math.min(s, 100);
}

function strengthColor(s: number) {
    return s >= 85 ? '#10B981' : s >= 65 ? '#F59E0B' : '#EF4444';
}
function strengthLabel(s: number, t: (key: string, def?: string) => string) {
    return s >= 85 ? t('vault.strengthStrong', 'Mạnh') : s >= 65 ? t('vault.strengthMedium', 'Trung bình') : t('vault.strengthWeak', 'Yếu');
}

function genPassword(len = 16): string {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=';
    return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function isExpired(expiry?: string | null) {
    return !!expiry && new Date(expiry) < new Date();
}

function isExpiringSoon(expiry?: string | null) {
    if (!expiry) return false;
    const diff = new Date(expiry).getTime() - Date.now();
    return diff > 0 && diff < 60 * 86400 * 1000;
}

function fmtDate(d?: string | null, lang = 'vi') {
    if (!d) return '—';
    return new Date(d).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function calcOverallStrength(fields: Omit<CredentialField, 'id'>[]): number {
    const pw = fields.filter(f => f.type === 'password' && f.value);
    if (!pw.length) return 0;
    return Math.round(pw.reduce((s, f) => s + calcStrength(f.value), 0) / pw.length);
}

// ─────────────────────────────────────────────────────────────────────────────
// ExpandedFieldRow — inline field display inside expanded table row
// ─────────────────────────────────────────────────────────────────────────────

function ExpandedFieldRow({ field }: { field: CredentialField }) {
    const { t } = useTranslation();
    const [revealed, setRevealed] = useState(false);
    const [copied, setCopied] = useState(false);

    const copy = () => {
        navigator.clipboard.writeText(field.value).catch(() => { });
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="flex items-start gap-2 py-1.5 border-b border-border/40 last:border-0">
            <span className="text-[10px] text-muted-foreground font-medium w-28 flex-shrink-0 pt-0.5">{t('vault.fields.' + field.label, field.label)}</span>
            <div className="flex-1 min-w-0">
                {field.secret && !revealed
                    ? <span className="tracking-widest text-muted-foreground/60 text-xs">{'●'.repeat(Math.min(field.value?.length || 8, 14))}</span>
                    : field.type === 'textarea'
                        ? <span className="font-mono text-[10px] text-foreground whitespace-pre-wrap break-all leading-relaxed">{field.value}</span>
                        : <span className="text-xs text-foreground break-all">{field.value || <span className="text-muted-foreground italic">—</span>}</span>
                }
            </div>
            <div className="flex gap-0.5 flex-shrink-0">
                {field.secret && (
                    <button
                        onClick={() => setRevealed(r => !r)}
                        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    >
                        {revealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                )}
                <button
                    onClick={copy}
                    className={`p-1 rounded hover:bg-muted transition-colors ${copied ? 'text-green-500' : 'text-muted-foreground hover:text-foreground'}`}
                >
                    {copied ? <span className="text-[10px] font-bold">✓</span> : <Copy className="w-3 h-3" />}
                </button>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// StrengthBar
// ─────────────────────────────────────────────────────────────────────────────

function StrengthBar({ value, compact = false }: { value: number; compact?: boolean }) {
    const { t } = useTranslation();
    const color = strengthColor(value);
    if (compact) {
        return (
            <div className="flex items-center gap-1.5">
                <div className="w-16 h-1 bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} />
                </div>
                <span className="text-[9px] font-mono font-semibold" style={{ color }}>{value}%</span>
            </div>
        );
    }
    return (
        <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground min-w-[50px]">{t('vault.strengthLabel')}</span>
            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${value}%`, background: color }} />
            </div>
            <span className="font-mono text-xs font-semibold" style={{ color }}>{value}% · {strengthLabel(value, t)}</span>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// CredFormModal — create / edit
// ─────────────────────────────────────────────────────────────────────────────

type DynField = Omit<CredentialField, 'id'> & { _id: number };

interface CredFormModalProps {
    initial?: Credential | null;
    onClose: () => void;
    onSave: (cred: Credential) => void;
    currentUser?: string;
}

function CredFormModal({ initial, onClose, onSave, currentUser }: CredFormModalProps) {
    const { t } = useTranslation();
    const isEdit = !!initial;
    const [step, setStep] = useState(isEdit ? 2 : 1);
    const [catId, setCatId] = useState(initial?.category ?? '');
    const [name, setName] = useState(initial?.name ?? '');
    const [desc, setDesc] = useState(initial?.description ?? '');
    const [tags, setTags] = useState(initial?.tags?.join(', ') ?? '');
    const [expiry, setExpiry] = useState(initial?.expiry ?? '');
    const [fields, setFields] = useState<DynField[]>(
        initial?.fields ? initial.fields.map((f, i) => ({ ...f, _id: i })) : []
    );
    const [genP, setGenP] = useState('');
    const [showGen, setShowGen] = useState(false);
    const [saving, setSaving] = useState(false);

    const applyTemplate = (cid: string) => {
        setCatId(cid);
        setFields((CRED_TEMPLATES[cid] ?? CRED_TEMPLATES.other).map((f, i) => ({ ...f, _id: i })));
        setStep(2);
    };

    const addField = () => setFields(prev => [...prev, { _id: Date.now(), type: 'text', label: '', secret: false, value: '' }]);
    const rmField = (id: number) => setFields(prev => prev.filter(f => f._id !== id));
    const upField = <K extends keyof DynField>(id: number, k: K, v: DynField[K]) =>
        setFields(prev => prev.map(f => f._id === id ? { ...f, [k]: v } : f));

    useEffect(() => { if (showGen) setGenP(genPassword()); }, [showGen]);

    const overallStr = calcOverallStrength(fields);

    const handleSave = async () => {
        setSaving(true);
        const credObj: Credential = {
            id: initial?.id ?? `CR${Date.now()}`,
            category: catId,
            name,
            description: desc || undefined,
            tags: tags.split(',').map(t => t.trim()).filter(Boolean),
            expiry: expiry || null,
            linked_asset: initial?.linked_asset ?? null,
            linked_employee: initial?.linked_employee ?? null,
            fields: fields.map((f, i) => ({
                id: `f${i + 1}`,
                type: f.type,
                label: f.label,
                value: f.value,
                secret: f.secret || f.type === 'password',
            })),
            strength: overallStr || initial?.strength || 0,
            created_by: initial?.created_by ?? currentUser ?? 'IT Admin',
            created_at: initial?.created_at ?? new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };

        try {
            if (isEdit) {
                const { error } = await supabase
                    .from('credentials')
                    .update({ ...credObj, tags: credObj.tags, fields: credObj.fields as unknown as Record<string, unknown>[] })
                    .eq('id', credObj.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('credentials')
                    .insert([{ ...credObj, tags: credObj.tags, fields: credObj.fields as unknown as Record<string, unknown>[] }]);
                if (error) throw error;
            }
            onSave(credObj);
            onClose();
        } catch (err: unknown) {
            console.error('Save credential error:', err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-primary" />
                        {isEdit ? t('vault.editTitle') : t('vault.createTitle')}
                    </DialogTitle>
                </DialogHeader>

                {/* Step 1 – category picker */}
                {step === 1 && !isEdit && (
                    <div>
                        <p className="text-sm text-muted-foreground mb-3">{t('vault.selectType')}</p>
                        <div className="grid grid-cols-4 gap-2">
                            {CRED_CATS.map(cat => (
                                <button
                                    key={cat.id}
                                    onClick={() => applyTemplate(cat.id)}
                                    className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all hover:border-primary/60 hover:bg-muted/60 ${catId === cat.id ? 'border-primary bg-primary/5' : 'border-border'}`}
                                >
                                    <span className="text-2xl">{cat.emoji}</span>
                                    <span className="text-[10px] font-semibold text-muted-foreground text-center leading-tight">{t('vault.categories.' + cat.id, cat.label)}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Step 2 – details */}
                {step === 2 && (
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label>{t('vault.nameLabel')} <span className="text-destructive">*</span></Label>
                                <Input value={name} onChange={e => setName(e.target.value)} placeholder={t('vault.namePlaceholder')} />
                            </div>
                            <div className="space-y-1">
                                <Label>{t('vault.typeLabel')}</Label>
                                <Select value={catId} onValueChange={applyTemplate}>
                                    <SelectTrigger><SelectValue placeholder={t('vault.selectType')} /></SelectTrigger>
                                    <SelectContent>
                                        {CRED_CATS.map(c => <SelectItem key={c.id} value={c.id}>{c.emoji} {t('vault.categories.' + c.id, c.label)}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <Label>{t('vault.descLabel')}</Label>
                            <Input value={desc} onChange={e => setDesc(e.target.value)} placeholder={t('vault.descPlaceholder')} />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label>{t('vault.tagsLabel')}</Label>
                                <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="tag1, tag2, ..." />
                            </div>
                            <div className="space-y-1">
                                <Label>{t('vault.expiryLabel')}</Label>
                                <Input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} />
                            </div>
                        </div>

                        <div className="border-t pt-3">
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-sm font-semibold">{t('vault.loginInfo')}</p>
                                <div className="flex gap-1.5">
                                    <Button variant="outline" size="sm" onClick={() => setShowGen(s => !s)}>
                                        <RefreshCw className="w-3 h-3 mr-1" /> {t('vault.generatePass')}
                                    </Button>
                                    <Button variant="outline" size="sm" onClick={addField}>
                                        <Plus className="w-3 h-3 mr-1" /> {t('vault.addField')}
                                    </Button>
                                </div>
                            </div>

                            {showGen && (
                                <div className="bg-muted rounded-lg p-2.5 mb-2.5 flex items-center gap-2">
                                    <code className="flex-1 text-xs font-mono bg-background border rounded px-2 py-1 select-all">{genP}</code>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setGenP(genPassword())}><RefreshCw className="w-3.5 h-3.5" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigator.clipboard.writeText(genP).catch(() => { })}><Copy className="w-3.5 h-3.5" /></Button>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <div className="grid grid-cols-[1fr_1fr_90px_28px] gap-1.5 text-[9px] uppercase tracking-wider text-muted-foreground font-bold px-1">
                                    <span>{t('vault.labelCol')}</span><span>{t('vault.valueCol')}</span><span>{t('vault.typeCol')}</span><span />
                                </div>
                                {fields.map(f => (
                                    <div key={f._id} className="grid grid-cols-[1fr_1fr_90px_28px] gap-1.5 items-center">
                                        <Input className="h-7 text-xs" value={f.label} onChange={e => upField(f._id, 'label', e.target.value)} placeholder={t('vault.fieldNamePlaceholder')} />
                                        <Input className="h-7 text-xs font-mono" value={f.value} onChange={e => upField(f._id, 'value', e.target.value)} placeholder={t('vault.fieldValuePlaceholder')} type={f.type === 'password' ? 'password' : 'text'} />
                                        <Select value={f.type} onValueChange={(v) => upField(f._id, 'type', v as DynField['type'])}>
                                            <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                {([['text', 'Text'], ['password', 'Password'], ['textarea', 'Textarea'], ['url', 'URL']] as const).map(([v, l]) => (
                                                    <SelectItem key={v} value={v}>{l}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <button onClick={() => rmField(f._id)} className="h-7 w-7 flex items-center justify-center rounded hover:bg-destructive/10 text-destructive">
                                            <Trash2 className="w-3 h-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {overallStr > 0 && <div className="mt-2"><StrengthBar value={overallStr} /></div>}
                        </div>
                    </div>
                )}

                <DialogFooter>
                    {step === 2 && !isEdit && <Button variant="ghost" onClick={() => setStep(1)}>{t('vault.changeType')}</Button>}
                    <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
                    {step === 2 && (
                        <Button disabled={!name || !catId || saving} onClick={handleSave}>
                            {saving ? t('common.saving') : isEdit ? `💾 ${t('common.save')}` : `✅ ${t('common.add')}`}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// ExpandedRow — inline expanded content inside the table
// ─────────────────────────────────────────────────────────────────────────────

function ExpandedRow({
    cred,
    onEdit,
    onDelete,
}: {
    cred: Credential;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const { t, i18n } = useTranslation();
    const cat = getCat(cred.category);
    const expD = isExpired(cred.expiry);
    const expW = isExpiringSoon(cred.expiry);

    return (
        <tr className="bg-muted/30">
            <td colSpan={7} className="p-0">
                <div className="px-8 py-4 border-t border-border/50">
                    <div className="grid grid-cols-[1fr_auto] gap-6">
                        {/* Fields */}
                        <div>
                            {cred.description && (
                                <p className="text-xs text-muted-foreground mb-3 italic">{cred.description}</p>
                            )}
                            <div className="divide-y divide-border/40">
                                {cred.fields.length === 0
                                    ? <p className="text-xs text-muted-foreground italic">{t('vault.noFields')}</p>
                                    : cred.fields.map(f => <ExpandedFieldRow key={f.id} field={f} />)
                                }
                            </div>
                        </div>

                        {/* Meta + actions */}
                        <div className="w-56 space-y-3 flex-shrink-0">
                            <StrengthBar value={cred.strength} />

                            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                                {[
                                    { l: t('vault.created'), v: fmtDate(cred.created_at, i18n.language) },
                                    { l: t('vault.updated'), v: fmtDate(cred.updated_at, i18n.language) },
                                    { l: t('vault.creator'), v: cred.created_by || '—' },
                                    {
                                        l: t('vault.expiryLabel'),
                                        v: cred.expiry ? fmtDate(cred.expiry, i18n.language) : t('vault.unlimited'),
                                        cls: expD ? 'text-destructive' : expW ? 'text-amber-600' : '',
                                    },
                                ].map(({ l, v, cls }) => (
                                    <div key={l} className="bg-background rounded p-1.5 border border-border/50">
                                        <div className="text-muted-foreground mb-0.5">{l}</div>
                                        <div className={`font-semibold ${cls ?? ''}`}>{v}</div>
                                    </div>
                                ))}
                            </div>

                            {cred.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                    {cred.tags.map(t => (
                                        <span key={t} className="text-[9px] px-1.5 py-0.5 bg-muted rounded-full text-muted-foreground border border-border/50">{t}</span>
                                    ))}
                                </div>
                            )}

                            <div className="flex gap-2 pt-1">
                                <Button variant="outline" size="sm" className="flex-1 h-7 text-xs" onClick={onEdit}>
                                    <Pencil className="w-3 h-3 mr-1" />{t('common.edit')}
                                </Button>
                                <Button variant="outline" size="sm" className="h-7 text-xs text-destructive hover:text-destructive" onClick={onDelete}>
                                    <Trash2 className="w-3 h-3" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </td>
        </tr>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// CredentialVault — main page
// ─────────────────────────────────────────────────────────────────────────────

export default function CredentialVault() {
    const { t, i18n } = useTranslation();
    const { profile } = useAuth();
    const { toast } = useToast();

    const [creds, setCreds] = useState<Credential[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [catFilter, setCatFilter] = useState('all');
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [showCreate, setShowCreate] = useState(false);
    const [editCred, setEditCred] = useState<Credential | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Credential | null>(null);
    const [copyMsg, setCopyMsg] = useState('');

    // ── Fetch ────────────────────────────────────────────────────────────────
    const fetchCreds = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('credentials')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            toast({ title: t('employees.loadError', 'Lỗi tải dữ liệu'), description: error.message, variant: 'destructive' });
        } else {
            setCreds((data ?? []).map(row => ({
                ...row,
                tags: Array.isArray(row.tags) ? row.tags : [],
                fields: Array.isArray(row.fields) ? (row.fields as unknown as CredentialField[]) : [],
            })));
        }
        setLoading(false);
    }, [toast, t]);

    useEffect(() => { fetchCreds(); }, [fetchCreds]);

    // ── Filters ──────────────────────────────────────────────────────────────
    const filtered = useMemo(() =>
        creds.filter(c =>
            (catFilter === 'all' || c.category === catFilter) &&
            (c.name.toLowerCase().includes(search.toLowerCase()) ||
                c.tags?.some(t => t.toLowerCase().includes(search.toLowerCase())) ||
                c.description?.toLowerCase().includes(search.toLowerCase()))
        ), [creds, catFilter, search]);

    const catCounts = useMemo(() => {
        const m: Record<string, number> = {};
        CRED_CATS.forEach(c => { m[c.id] = creds.filter(cr => cr.category === c.id).length; });
        return m;
    }, [creds]);

    // ── Handlers ─────────────────────────────────────────────────────────────
    const handleSave = (cred: Credential) => {
        setCreds(prev => editCred ? prev.map(c => c.id === cred.id ? cred : c) : [cred, ...prev]);
        setEditCred(null);
        toast({ title: editCred ? t('vault.toastUpdated') : t('vault.toastCreated'), description: `"${cred.name}"` });
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        const { error } = await supabase.from('credentials').delete().eq('id', deleteTarget.id);
        if (error) {
            toast({ title: t('employees.deleteError', 'Xóa thất bại'), description: error.message, variant: 'destructive' });
        } else {
            setCreds(prev => prev.filter(c => c.id !== deleteTarget.id));
            if (expandedId === deleteTarget.id) setExpandedId(null);
            toast({ title: t('vault.toastDeleted'), description: `"${deleteTarget.name}"` });
        }
        setDeleteTarget(null);
    };

    const toggleRow = (id: string) => setExpandedId(prev => prev === id ? null : id);

    return (
        <div className="h-full flex flex-col">
            <div className="px-6 pt-6 pb-4">
                <PageHeader
                    title={t('vault.title')}
                    subtitle={t('vault.subtitle')}
                    showBack={false}
                />
            </div>

            <Tabs defaultValue="vault" className="flex-1 flex flex-col overflow-hidden px-6">
                <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
                    <TabsList>
                        <TabsTrigger value="vault">{t('vault.tabTitle', { count: creds.length })}</TabsTrigger>
                    </TabsList>

                    <div className="flex items-center gap-2 ml-auto">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <Input
                                placeholder={t('vault.searchPlaceholder')}
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                className="pl-8 h-8 w-52 text-sm"
                            />
                            {search && (
                                <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
                            )}
                        </div>
                        <Button size="sm" onClick={() => { setEditCred(null); setShowCreate(true); }}>
                            <Plus className="w-3.5 h-3.5 mr-1" /> {t('common.add')}
                        </Button>
                    </div>
                </div>

                {/* Category filter chips */}
                <div className="flex gap-1.5 mb-3 flex-wrap">
                    <button
                        onClick={() => setCatFilter('all')}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${catFilter === 'all' ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-primary/50'}`}
                    >
                        {t('common.all')} {creds.length}
                    </button>
                    {CRED_CATS.filter(c => catCounts[c.id] > 0).map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setCatFilter(cat.id)}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${catFilter === cat.id ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-primary/50'}`}
                        >
                            <span>{cat.emoji}</span> {t('vault.categories.' + cat.id, cat.label)} {catCounts[cat.id]}
                        </button>
                    ))}
                </div>

                <TabsContent value="vault" className="flex-1 overflow-auto mt-0">
                    <div className="rounded-lg border border-border overflow-hidden">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-border bg-muted/40">
                                    <th className="text-left py-2.5 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-6"></th>
                                    <th className="text-left py-2.5 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{t('vault.nameLabel')}</th>
                                    <th className="text-left py-2.5 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{t('vault.typeLabel')}</th>
                                    <th className="text-left py-2.5 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{t('vault.strengthLabel')}</th>
                                    <th className="text-left py-2.5 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{t('vault.tagsLabel')}</th>
                                    <th className="text-left py-2.5 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{t('vault.expiryLabel')}</th>
                                    <th className="py-2.5 px-3 w-5"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={7} className="py-16 text-center text-muted-foreground">
                                            <div className="flex items-center justify-center gap-2">
                                                <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                                                {t('common.loading')}
                                            </div>
                                        </td>
                                    </tr>
                                ) : filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-16 text-center text-muted-foreground text-sm">
                                            {search ? `🔍 ${t('common.noResults')}` : `🔐 ${t('vault.noFields')}`}
                                        </td>
                                    </tr>
                                ) : filtered.map(cred => {
                                    const cat = getCat(cred.category);
                                    const expD = isExpired(cred.expiry);
                                    const expW = isExpiringSoon(cred.expiry);
                                    const isOpen = expandedId === cred.id;

                                    return (
                                        <React.Fragment key={cred.id}>
                                            <tr
                                                onClick={() => toggleRow(cred.id)}
                                                className={`border-b border-border/60 cursor-pointer hover:bg-muted/40 transition-colors ${isOpen ? 'bg-primary/5' : ''}`}
                                            >
                                                {/* Expand chevron */}
                                                <td className="py-3 px-3 text-muted-foreground">
                                                    {isOpen
                                                        ? <ChevronDown className="w-3.5 h-3.5" />
                                                        : <ChevronRight className="w-3.5 h-3.5" />}
                                                </td>

                                                {/* Name + icon */}
                                                <td className="py-3 px-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <div
                                                            className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs flex-shrink-0"
                                                            style={{ background: cat.color }}
                                                        >
                                                            {cat.icon}
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold text-foreground text-xs">{cred.name}</div>
                                                            {cred.description && (
                                                                <div className="text-[10px] text-muted-foreground truncate max-w-[240px]">{cred.description}</div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Category */}
                                                <td className="py-3 px-3">
                                                    <Badge variant="outline" className="text-[9px] font-semibold" style={{ color: cat.color, borderColor: `${cat.color}50` }}>
                                                        {cat.emoji} {t('vault.categories.' + cat.id, cat.label)}
                                                    </Badge>
                                                </td>

                                                {/* Strength */}
                                                <td className="py-3 px-3">
                                                    <StrengthBar value={cred.strength} compact />
                                                </td>

                                                {/* Tags */}
                                                <td className="py-3 px-3">
                                                    <div className="flex gap-1 flex-wrap">
                                                        {cred.tags.slice(0, 3).map(t => (
                                                            <span key={t} className="text-[9px] px-1 bg-muted rounded text-muted-foreground">{t}</span>
                                                        ))}
                                                        {cred.tags.length > 3 && (
                                                            <span className="text-[9px] text-muted-foreground">+{cred.tags.length - 3}</span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Expiry */}
                                                <td className="py-3 px-3">
                                                    {expD
                                                        ? <span className="text-[9px] font-bold text-destructive">{t('vault.expired')}</span>
                                                        : expW
                                                            ? <span className="text-[9px] font-bold text-amber-500">⚠ {fmtDate(cred.expiry, i18n.language)}</span>
                                                            : <span className="text-[10px] text-muted-foreground">{cred.expiry ? fmtDate(cred.expiry, i18n.language) : '—'}</span>
                                                    }
                                                </td>

                                                {/* Fields count indicator */}
                                                <td className="py-3 px-3 text-right">
                                                    <span className="text-[9px] text-muted-foreground font-mono">{cred.fields.length}f</span>
                                                </td>
                                            </tr>

                                            {/* Expanded row */}
                                            {isOpen && (
                                                <ExpandedRow
                                                    cred={cred}
                                                    onEdit={() => { setEditCred(cred); setShowCreate(true); }}
                                                    onDelete={() => setDeleteTarget(cred)}
                                                />
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </TabsContent>
            </Tabs>

            {/* Modals */}
            {(showCreate || editCred) && (
                <CredFormModal
                    initial={editCred}
                    currentUser={profile?.full_name ?? 'IT Admin'}
                    onClose={() => { setShowCreate(false); setEditCred(null); }}
                    onSave={handleSave}
                />
            )}

            <AlertDialog open={!!deleteTarget} onOpenChange={o => { if (!o) setDeleteTarget(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Xóa credential?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Credential <strong>"{deleteTarget?.name}"</strong> sẽ bị xóa vĩnh viễn.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Hủy</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Xóa</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Copy toast */}
            {copyMsg && (
                <div className="fixed bottom-6 right-6 z-50 bg-foreground text-background text-sm px-3 py-2 rounded-lg shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
                    <Copy className="w-3.5 h-3.5" /> {copyMsg}
                </div>
            )}
        </div>
    );
}
