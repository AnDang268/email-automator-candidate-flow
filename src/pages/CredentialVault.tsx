/**
 * 🔐 Credential Vault
 *
 * Secure storage for passwords, server credentials, software licenses, etc.
 * Data is stored in the `credentials` Supabase table.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/ui/responsive-layout';
import { Copy, Eye, EyeOff, RefreshCw, Plus, Trash2, Pencil, Shield, Lock, Server, Cloud, Laptop, Package, Globe, Key } from 'lucide-react';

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
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const CRED_CATS = [
    { id: 'server', label: 'Server', icon: <Server className="w-4 h-4" />, color: '#3B82F6' },
    { id: 'cloud', label: 'Cloud', icon: <Cloud className="w-4 h-4" />, color: '#8B5CF6' },
    { id: 'device', label: 'Device', icon: <Laptop className="w-4 h-4" />, color: '#10B981' },
    { id: 'software', label: 'Software', icon: <Package className="w-4 h-4" />, color: '#F59E0B' },
    { id: 'domain', label: 'Domain/Web', icon: <Globe className="w-4 h-4" />, color: '#EF4444' },
    { id: 'other', label: 'Khác', icon: <Key className="w-4 h-4" />, color: '#6B7280' },
];

const CRED_TEMPLATES: Record<string, Omit<CredentialField, 'id'>[]> = {
    server: [{ label: 'IP / Host', value: '', type: 'text', secret: false }, { label: 'Username', value: '', type: 'text', secret: false }, { label: 'Password', value: '', type: 'password', secret: true }, { label: 'Port SSH', value: '22', type: 'text', secret: false }],
    cloud: [{ label: 'Account ID', value: '', type: 'text', secret: false }, { label: 'Root Email', value: '', type: 'text', secret: false }, { label: 'Root Password', value: '', type: 'password', secret: true }, { label: 'Access Key', value: '', type: 'text', secret: false }, { label: 'Secret Key', value: '', type: 'password', secret: true }],
    device: [{ label: 'Username', value: '', type: 'text', secret: false }, { label: 'Password', value: '', type: 'password', secret: true }, { label: 'Serial', value: '', type: 'text', secret: false }],
    software: [{ label: 'Admin Email', value: '', type: 'text', secret: false }, { label: 'Password', value: '', type: 'password', secret: true }, { label: 'License Key', value: '', type: 'password', secret: true }],
    domain: [{ label: 'Account Email', value: '', type: 'text', secret: false }, { label: 'Password', value: '', type: 'password', secret: true }, { label: 'cPanel / Admin Pass', value: '', type: 'password', secret: true }],
    other: [{ label: 'Username', value: '', type: 'text', secret: false }, { label: 'Password', value: '', type: 'password', secret: true }],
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
    if (s >= 80) return '#10B981';
    if (s >= 60) return '#F59E0B';
    if (s >= 40) return '#F97316';
    return '#EF4444';
}

function strengthLabel(s: number) {
    if (s >= 80) return 'Rất mạnh';
    if (s >= 60) return 'Mạnh';
    if (s >= 40) return 'Trung bình';
    return 'Yếu';
}

function genPassword(len = 18): string {
    const alpha = 'abcdefghijklmnopqrstuvwxyz';
    const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const digits = '0123456789';
    const symbols = '!@#$%^&*()_+-=';
    const all = alpha + ALPHA + digits + symbols;
    let pwd = '';
    pwd += alpha[Math.floor(Math.random() * alpha.length)];
    pwd += ALPHA[Math.floor(Math.random() * ALPHA.length)];
    pwd += digits[Math.floor(Math.random() * digits.length)];
    pwd += symbols[Math.floor(Math.random() * symbols.length)];
    for (let i = 4; i < len; i++) pwd += all[Math.floor(Math.random() * all.length)];
    return pwd.split('').sort(() => Math.random() - 0.5).join('');
}

function isExpired(expiry?: string | null): boolean {
    if (!expiry) return false;
    return new Date(expiry) < new Date();
}

function isExpiringSoon(expiry?: string | null): boolean {
    if (!expiry) return false;
    const diff = new Date(expiry).getTime() - Date.now();
    return diff > 0 && diff < 30 * 24 * 3600 * 1000;
}

function fmtDate(d?: string | null) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function calcOverallStrength(fields: Omit<CredentialField, 'id'>[]): number {
    const pwFields = fields.filter(f => f.type === 'password' && f.value);
    if (!pwFields.length) return 0;
    return Math.round(pwFields.reduce((sum, f) => sum + calcStrength(f.value), 0) / pwFields.length);
}

// ─────────────────────────────────────────────────────────────────────────────
// FieldRow – single credential field display
// ─────────────────────────────────────────────────────────────────────────────

function FieldRow({ field, onCopy }: { field: CredentialField; onCopy: (label: string) => void }) {
    const [revealed, setRevealed] = useState(false);
    const [copied, setCopied] = useState(false);

    const copy = () => {
        navigator.clipboard.writeText(field.value).catch(() => { });
        setCopied(true);
        onCopy(field.label);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="grid grid-cols-[130px_1fr_auto] gap-2 items-center py-2 border-b border-border/50 last:border-0">
            <span className="text-xs text-muted-foreground font-medium truncate">{field.label}</span>
            <div className="overflow-hidden">
                {field.secret && !revealed
                    ? <span className="tracking-widest text-muted-foreground text-sm">{'●'.repeat(Math.min(field.value?.length || 10, 16))}</span>
                    : field.type === 'textarea'
                        ? <span className="font-mono text-xs text-foreground whitespace-pre-wrap break-all leading-relaxed">{field.value}</span>
                        : <span className="text-sm text-foreground truncate block">{field.value}</span>
                }
            </div>
            <div className="flex gap-1">
                {field.secret && (
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setRevealed(r => !r)}>
                        {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                )}
                <Button variant="ghost" size="icon" className={`h-7 w-7 ${copied ? 'text-green-500' : ''}`} onClick={copy}>
                    {copied ? <span className="text-xs font-bold">✓</span> : <Copy className="h-3.5 w-3.5" />}
                </Button>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// StrengthBar
// ─────────────────────────────────────────────────────────────────────────────

function StrengthBar({ value }: { value: number }) {
    const color = strengthColor(value);
    const label = strengthLabel(value);
    return (
        <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground min-w-[60px]">Độ mạnh</span>
            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value}%`, background: color }} />
            </div>
            <span className="font-mono text-xs font-semibold" style={{ color }}>{value}%</span>
            <span className="text-xs font-bold" style={{ color }}>{label}</span>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// CredDetail – right panel detail view
// ─────────────────────────────────────────────────────────────────────────────

interface CredDetailProps {
    cred: Credential;
    onEdit: () => void;
    onDelete: () => void;
    onCopy: (label: string) => void;
}

function CredDetail({ cred, onEdit, onDelete, onCopy }: CredDetailProps) {
    const cat = getCat(cred.category);
    const expW = isExpiringSoon(cred.expiry);
    const expD = isExpired(cred.expiry);

    return (
        <div className="flex flex-col h-full overflow-y-auto">
            {/* Header */}
            <div className="flex items-start gap-4 p-5 border-b border-border">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 text-white" style={{ background: cat.color }}>
                    {cat.icon}
                </div>
                <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-base text-foreground leading-tight">{cred.name}</h2>
                    {cred.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{cred.description}</p>}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                        <Badge variant="outline" className="text-[10px]" style={{ color: cat.color, borderColor: `${cat.color}50` }}>{cat.label}</Badge>
                        {cred.tags.map(t => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}
                        {expD && <Badge variant="destructive" className="text-[10px]">🔴 Hết hạn</Badge>}
                        {expW && !expD && <Badge className="text-[10px] bg-amber-100 text-amber-700 border-amber-200">⚠ Sắp hết hạn</Badge>}
                    </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                    <Button variant="outline" size="sm" onClick={onEdit}><Pencil className="w-3.5 h-3.5 mr-1" />Sửa</Button>
                    <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={onDelete}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
            </div>

            {/* Body */}
            <div className="flex-1 p-5 space-y-5">
                <StrengthBar value={cred.strength} />

                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">🔑 Thông tin đăng nhập</p>
                    {cred.fields.length === 0
                        ? <p className="text-sm text-muted-foreground italic">Chưa có field nào</p>
                        : cred.fields.map(f => <FieldRow key={f.id} field={f} onCopy={onCopy} />)
                    }
                </div>

                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">ℹ️ Thông tin quản lý</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { label: 'Tạo lúc', value: fmtDate(cred.created_at) },
                            { label: 'Cập nhật', value: fmtDate(cred.updated_at) },
                            { label: 'Người tạo', value: cred.created_by || '—' },
                            { label: 'Hết hạn', value: cred.expiry ? fmtDate(cred.expiry) : 'Không giới hạn', highlight: expD ? 'red' : expW ? 'amber' : undefined },
                        ].map(({ label, value, highlight }) => (
                            <div key={label} className="bg-muted/40 rounded-lg p-3">
                                <div className="text-[10px] text-muted-foreground mb-0.5">{label}</div>
                                <div className={`text-xs font-semibold ${highlight === 'red' ? 'text-destructive' : highlight === 'amber' ? 'text-amber-600' : 'text-foreground'}`}>{value}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// CredFormModal – create / edit credential
// ─────────────────────────────────────────────────────────────────────────────

interface CredFormModalProps {
    initial?: Credential | null;
    onClose: () => void;
    onSave: (cred: Credential) => void;
    currentUser?: string;
}

type DynField = Omit<CredentialField, 'id'> & { _id: number };

function CredFormModal({ initial, onClose, onSave, currentUser }: CredFormModalProps) {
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
        const tpl = CRED_TEMPLATES[cid] ?? CRED_TEMPLATES.other;
        setFields(tpl.map((f, i) => ({ ...f, _id: i })));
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
            fields: fields.map((f, i) => ({ id: `f${i + 1}`, type: f.type, label: f.label, value: f.value, secret: f.secret || f.type === 'password' })),
            strength: overallStr || initial?.strength || 0,
            created_by: initial?.created_by ?? currentUser ?? 'IT Admin',
            created_at: initial?.created_at ?? new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };

        try {
            if (isEdit) {
                const { error } = await supabase.from('credentials').update({
                    ...credObj,
                    tags: credObj.tags,
                    fields: credObj.fields as unknown as Record<string, unknown>[],
                }).eq('id', credObj.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('credentials').insert([{
                    ...credObj,
                    tags: credObj.tags,
                    fields: credObj.fields as unknown as Record<string, unknown>[],
                }]);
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
                        {isEdit ? 'Chỉnh sửa credential' : 'Thêm credential mới'}
                    </DialogTitle>
                </DialogHeader>

                {/* Step 1 – category picker */}
                {step === 1 && !isEdit && (
                    <div>
                        <p className="text-sm text-muted-foreground mb-3">Chọn loại credential:</p>
                        <div className="grid grid-cols-3 gap-3">
                            {CRED_CATS.map(cat => (
                                <button
                                    key={cat.id}
                                    onClick={() => applyTemplate(cat.id)}
                                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all hover:border-primary/60 hover:bg-muted/60 ${catId === cat.id ? 'border-primary bg-primary/5' : 'border-border'}`}
                                >
                                    <span className="text-xl p-2 rounded-lg" style={{ background: `${cat.color}18`, color: cat.color }}>{cat.icon}</span>
                                    <span className="text-xs font-semibold text-muted-foreground">{cat.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Step 2 – details */}
                {step === 2 && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label>Tên <span className="text-destructive">*</span></Label>
                                <Input value={name} onChange={e => setName(e.target.value)} placeholder="VD: Production Server #1" />
                            </div>
                            <div className="space-y-1">
                                <Label>Loại</Label>
                                <Select value={catId} onValueChange={applyTemplate}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Chọn loại..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CRED_CATS.map(c => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <Label>Mô tả</Label>
                            <Input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Mô tả ngắn..." />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label>Tags (phân cách bởi dấu phẩy)</Label>
                                <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="tag1, tag2, ..." />
                            </div>
                            <div className="space-y-1">
                                <Label>Hết hạn</Label>
                                <Input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} />
                            </div>
                        </div>

                        <div className="border-t pt-4">
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-sm font-semibold">🔑 Thông tin đăng nhập</p>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => setShowGen(s => !s)}>
                                        <RefreshCw className="w-3.5 h-3.5 mr-1" /> Tạo pass
                                    </Button>
                                    <Button variant="outline" size="sm" onClick={addField}>
                                        <Plus className="w-3.5 h-3.5 mr-1" /> Field
                                    </Button>
                                </div>
                            </div>

                            {showGen && (
                                <div className="bg-muted rounded-lg p-3 mb-3 flex items-center gap-3">
                                    <code className="flex-1 text-sm font-mono bg-background border rounded px-2 py-1 select-all">{genP}</code>
                                    <Button variant="ghost" size="icon" onClick={() => setGenP(genPassword())}><RefreshCw className="w-4 h-4" /></Button>
                                    <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(genP).catch(() => { }); }}>
                                        <Copy className="w-4 h-4" />
                                    </Button>
                                </div>
                            )}

                            <div className="space-y-2">
                                <div className="grid grid-cols-[1fr_1fr_90px_32px] gap-2 text-[10px] uppercase tracking-wider text-muted-foreground font-bold px-1">
                                    <span>Nhãn</span><span>Giá trị</span><span>Kiểu</span><span />
                                </div>
                                {fields.map(f => (
                                    <div key={f._id} className="grid grid-cols-[1fr_1fr_90px_32px] gap-2 items-center">
                                        <Input className="h-8 text-sm" value={f.label} onChange={e => upField(f._id, 'label', e.target.value)} placeholder="Tên field" />
                                        <Input className="h-8 text-sm font-mono" value={f.value} onChange={e => upField(f._id, 'value', e.target.value)} placeholder="Giá trị..." type={f.type === 'password' && f.secret ? 'password' : 'text'} />
                                        <Select value={f.type} onValueChange={(v) => upField(f._id, 'type', v as DynField['type'])}>
                                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                {([['text', 'Text'], ['password', 'Password'], ['textarea', 'Textarea'], ['url', 'URL']] as const).map(([v, l]) => (
                                                    <SelectItem key={v} value={v}>{l}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => rmField(f._id)}>
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>

                            {overallStr > 0 && (
                                <div className="mt-3">
                                    <StrengthBar value={overallStr} />
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <DialogFooter>
                    {step === 2 && !isEdit && (
                        <Button variant="ghost" onClick={() => setStep(1)}>← Đổi loại</Button>
                    )}
                    <Button variant="ghost" onClick={onClose}>Hủy</Button>
                    {step === 2 && (
                        <Button disabled={!name || !catId || saving} onClick={handleSave}>
                            {saving ? 'Đang lưu...' : isEdit ? '💾 Lưu' : '✅ Tạo'}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// CredentialVault – main page
// ─────────────────────────────────────────────────────────────────────────────

export default function CredentialVault() {
    const { profile } = useAuth();
    const { toast } = useToast();

    const [creds, setCreds] = useState<Credential[]>([]);
    const [loading, setLoading] = useState(true);
    const [selCred, setSelCred] = useState<Credential | null>(null);
    const [search, setSearch] = useState('');
    const [catFilter, setCatFilter] = useState('all');
    const [showCreate, setShowCreate] = useState(false);
    const [editCred, setEditCred] = useState<Credential | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Credential | null>(null);
    const [copyMsg, setCopyMsg] = useState('');

    // ── Fetch creds from Supabase ──────────────────────────────────────────────
    const fetchCreds = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('credentials')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            toast({ title: 'Lỗi tải dữ liệu', description: error.message, variant: 'destructive' });
        } else {
            setCreds((data ?? []).map(row => ({
                ...row,
                tags: Array.isArray(row.tags) ? row.tags : [],
                fields: Array.isArray(row.fields) ? (row.fields as unknown as CredentialField[]) : [],
            })));
        }
        setLoading(false);
    }, [toast]);

    useEffect(() => { fetchCreds(); }, [fetchCreds]);

    // ── Filters ────────────────────────────────────────────────────────────────
    const filtered = useMemo(() =>
        creds.filter(c =>
            (catFilter === 'all' || c.category === catFilter) &&
            (c.name.toLowerCase().includes(search.toLowerCase()) ||
                c.tags?.some(t => t.toLowerCase().includes(search.toLowerCase())))
        ), [creds, catFilter, search]);

    const catCounts = useMemo(() => {
        const m: Record<string, number> = {};
        CRED_CATS.forEach(c => { m[c.id] = creds.filter(cr => cr.category === c.id).length; });
        return m;
    }, [creds]);

    // ── Handlers ───────────────────────────────────────────────────────────────
    const handleSave = (cred: Credential) => {
        setCreds(prev => editCred
            ? prev.map(c => c.id === cred.id ? cred : c)
            : [cred, ...prev]);
        if (editCred && selCred?.id === cred.id) setSelCred(cred);
        else setSelCred(cred);
        setEditCred(null);
        toast({ title: editCred ? '✅ Đã cập nhật' : '✅ Đã tạo mới', description: `Credential "${cred.name}"` });
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        const { error } = await supabase.from('credentials').delete().eq('id', deleteTarget.id);
        if (error) {
            toast({ title: 'Xóa thất bại', description: error.message, variant: 'destructive' });
        } else {
            setCreds(prev => prev.filter(c => c.id !== deleteTarget.id));
            if (selCred?.id === deleteTarget.id) setSelCred(null);
            toast({ title: '🗑 Đã xóa', description: `"${deleteTarget.name}" đã được xóa` });
        }
        setDeleteTarget(null);
    };

    const handleCopy = (label: string) => {
        setCopyMsg(`Đã copy "${label}"`);
        setTimeout(() => setCopyMsg(''), 2000);
    };

    return (
        <div className="h-full flex flex-col">
            <div className="px-6 pt-6 pb-4">
                <PageHeader
                    title="🔐 Credential Vault"
                    subtitle="Kho mật khẩu & thông tin đăng nhập bảo mật"
                    showBack={false}
                />
            </div>

            <div className="flex flex-1 overflow-hidden border-t border-border">
                {/* ── Left: Credential List Panel ── */}
                <div className="w-72 flex-shrink-0 flex flex-col border-r border-border">
                    {/* Search + Category Filters */}
                    <div className="p-3 border-b border-border space-y-2">
                        <div className="relative">
                            <Input
                                placeholder="Tìm credential..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                className="pr-8 h-8 text-sm"
                            />
                            {search && (
                                <button
                                    onClick={() => setSearch('')}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                                >×</button>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                            <button
                                onClick={() => setCatFilter('all')}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${catFilter === 'all' ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary/50'}`}
                            >
                                All {creds.length}
                            </button>
                            {CRED_CATS.filter(c => catCounts[c.id] > 0).map(cat => (
                                <button
                                    key={cat.id}
                                    onClick={() => setCatFilter(cat.id)}
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors flex items-center gap-1 ${catFilter === cat.id ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary/50'}`}
                                >
                                    {cat.icon} {catCounts[cat.id]}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* List */}
                    <div className="flex-1 overflow-y-auto divide-y divide-border/50">
                        {loading ? (
                            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary mr-2" />
                                Đang tải...
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-2">
                                <Lock className="w-10 h-10 opacity-25" />
                                <span className="text-sm font-medium">{search ? 'Không có kết quả' : 'Chưa có credential nào'}</span>
                            </div>
                        ) : filtered.map(c => {
                            const cat = getCat(c.category);
                            return (
                                <button
                                    key={c.id}
                                    onClick={() => setSelCred(c)}
                                    className={`w-full text-left p-3 hover:bg-muted/60 transition-colors ${selCred?.id === c.id ? 'bg-primary/5 border-l-2 border-primary' : 'border-l-2 border-transparent'}`}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-white" style={{ background: cat.color }}>
                                            {cat.icon}
                                        </div>
                                        <span className="text-sm font-semibold text-foreground truncate">{c.name}</span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground truncate pl-9">{c.description || '—'}</p>
                                    <div className="flex items-center gap-2 pl-9 mt-1.5">
                                        <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden max-w-[64px]">
                                            <div className="h-full rounded-full" style={{ width: `${c.strength}%`, background: strengthColor(c.strength) }} />
                                        </div>
                                        <span className="text-[9px] font-mono" style={{ color: strengthColor(c.strength) }}>{c.strength}%</span>
                                        {c.tags.slice(0, 2).map(t => (
                                            <span key={t} className="text-[9px] px-1 bg-muted rounded text-muted-foreground">{t}</span>
                                        ))}
                                        {isExpired(c.expiry) && <span className="text-red-500 text-[9px] font-bold">🔴</span>}
                                        {isExpiringSoon(c.expiry) && !isExpired(c.expiry) && <span className="text-amber-500 text-[9px] font-bold">⚠</span>}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Add button */}
                    <div className="p-3 border-t border-border">
                        <Button className="w-full" onClick={() => { setEditCred(null); setShowCreate(true); }}>
                            <Plus className="w-4 h-4 mr-2" /> Thêm credential
                        </Button>
                    </div>
                </div>

                {/* ── Right: Detail Panel ── */}
                <div className="flex-1 overflow-hidden">
                    {selCred ? (
                        <CredDetail
                            key={selCred.id}
                            cred={selCred}
                            onEdit={() => { setEditCred(selCred); setShowCreate(true); }}
                            onDelete={() => setDeleteTarget(selCred)}
                            onCopy={handleCopy}
                        />
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-3">
                            <Lock className="w-16 h-16 opacity-15" />
                            <span className="font-semibold text-base text-foreground/70">Chọn một credential</span>
                            <span className="text-sm">hoặc thêm mới bên trái</span>
                        </div>
                    )}
                </div>
            </div>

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
                            Credential <strong>"{deleteTarget?.name}"</strong> sẽ bị xóa vĩnh viễn và không thể khôi phục.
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
                <div className="fixed bottom-6 right-6 z-50 bg-foreground text-background text-sm px-4 py-2 rounded-lg shadow-lg animate-in fade-in slide-in-from-bottom-2 flex items-center gap-2">
                    <Copy className="w-4 h-4" /> {copyMsg}
                </div>
            )}
        </div>
    );
}
