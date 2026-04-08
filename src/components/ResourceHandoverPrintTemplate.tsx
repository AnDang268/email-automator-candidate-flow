
import React, { useRef, useState, useEffect } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Button } from "@/components/ui/button";
import { Printer, CheckCircle2, FileText } from "lucide-react";
import { supabase } from '../integrations/supabase/client';

export interface ResourceHandoverData {
    id: string;
    created_at: string;
    status?: string;
    signature_url?: string;
    company_info?: any;

    // Bên B — Người nhận
    employee_code: string;
    employee_name: string;
    department: string;
    position?: string;

    // Bên A — Người bàn giao
    senderName?: string;   // HR/HCNS — default Trần Thị Thúy Ngọc
    senderDept?: string;   // default Nhân sự
    itName?: string;       // IT — default Đặng Hoàng Ân
    itDept?: string;       // default IT

    // Tài sản / tài nguyên
    resources: {
        resource_name: string;
        resource_type: string;
        username?: string;
        password?: string;
        email?: string;
        device_serial?: string;
        license_key?: string;
        version?: string;
        edition?: string;
        allocated_date: string;
        expiry_date: string;
        condition?: string;
        quantity?: number;
        notes?: string;
    }[];
}

interface Props {
    data: ResourceHandoverData | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    isRecall?: boolean;
    recallReason?: string;
    recallDate?: string;
}

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────
const DetailLine = ({ label, value }: { label: string; value?: string }) => {
    if (!value || value === 'null' || value === 'undefined') return null;
    return (
        <div style={{ fontSize: '11px', color: '#666', marginTop: 2 }}>
            <span style={{ fontWeight: 600 }}>{label}: </span>
            <span>{value}</span>
        </div>
    );
};

// ────────────────────────────────────────────────────────────
// Component
// ────────────────────────────────────────────────────────────
export const ResourceHandoverPrintTemplate: React.FC<Props> = ({
    data,
    open,
    onOpenChange,
    isRecall,
    recallReason,
    recallDate
}) => {
    const componentRef = useRef<HTMLDivElement>(null);
    const [selectedTemplate, setSelectedTemplate] = useState<'KTT' | 'TFLEX'>('KTT');
    const [tflexLogoUrl, setTflexLogoUrl] = useState('');
    const [delivererSignatureUrl, setDelivererSignatureUrl] = useState('');

    useEffect(() => {
        if (open) {
            supabase.from('system_settings').select('value').eq('key', 'tflex_logo_url').single()
                .then(({ data }) => { if (data?.value) setTflexLogoUrl(data.value); });

            // Reset signature when re-opened
            setDelivererSignatureUrl('');
        }
    }, [open]);

    // Fetch the IT deliverer's signature whenever their name is known
    useEffect(() => {
        if (!open || !data) return;
        const delivererName = data.itName || 'Đặng Hoàng Ân';
        supabase
            .from('employees')
            .select('signature_url')
            .ilike('full_name', delivererName)
            .maybeSingle()
            .then(({ data: emp }) => {
                if (emp?.signature_url) setDelivererSignatureUrl(emp.signature_url);
            });
    }, [open, data]);

    const templateConfig = selectedTemplate === 'TFLEX'
        ? { 
            logoSrc: data?.company_info?.company_logo_url || (tflexLogoUrl && tflexLogoUrl !== 'null' ? tflexLogoUrl : '/logo-tflex.png'), 
            companyName: data?.company_info?.company_full_name || 'T-FLEX ENGINEERING CO. LTD', 
            docCode: data?.company_info?.doc_prefix || 'TFX-P.NSHC-QT01-F06' 
          }
        : { 
            logoSrc: data?.company_info?.company_logo_url || '/logo-ktt-do.png', 
            companyName: data?.company_info?.company_full_name || 'CTY TNHH KIÊN THÀNH TÍN', 
            docCode: data?.company_info?.doc_prefix || 'KTT-P.NSHC-QT01-F06' 
          };

    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: `BB_BanGiao_${data?.employee_name?.replace(/\s+/g, '_') || 'NV'}`,
        onAfterPrint: () => onOpenChange(false),
    });

    if (!open || !data) return null;

    // Defaults match the reference file
    const senderName = data.senderName || 'Trần Thúy Ngọc';
    const senderDept = data.senderDept || 'Nhân sự';
    const itName     = data.itName     || 'Đặng Hoàng Ân';
    const itDept     = data.itDept     || 'IT';

    // Date
    const activeDateStr = isRecall && recallDate ? recallDate : data.created_at;
    const dateObj = new Date(activeDateStr || new Date());
    const dateStr = `${String(dateObj.getDate()).padStart(2,'0')}/${String(dateObj.getMonth()+1).padStart(2,'0')}/${dateObj.getFullYear()}`;

    // Shared cell style
    const cell = (extra: React.CSSProperties = {}): React.CSSProperties => ({
        border: '1px solid #000',
        padding: '3px 7px',
        verticalAlign: 'middle',
        ...extra,
    });

    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)' }}>
            <div style={{ background: '#fff', padding: 16, borderRadius: 8, width: '100%', maxWidth: 960, maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>

                {/* ─── Toolbar ─── */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, position: 'sticky', top: 0, background: '#fff', padding: 8, borderBottom: '1px solid #e5e7eb', zIndex: 10 }}>
                    {/* Template Selector */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: '12px', color: '#6b7280', fontWeight: 600 }}>Mẫu in:</span>
                        <button
                            onClick={() => setSelectedTemplate('KTT')}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px',
                                border: selectedTemplate === 'KTT' ? '2px solid #2563eb' : '2px solid #e5e7eb',
                                borderRadius: 6, background: selectedTemplate === 'KTT' ? '#eff6ff' : '#fff',
                                cursor: 'pointer', fontSize: '12px', fontWeight: 600,
                            }}
                        >
                            <FileText style={{ width: 13, height: 13, color: '#dc2626' }} />
                            KTT
                        </button>
                        <button
                            onClick={() => setSelectedTemplate('TFLEX')}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px',
                                border: selectedTemplate === 'TFLEX' ? '2px solid #2563eb' : '2px solid #e5e7eb',
                                borderRadius: 6, background: selectedTemplate === 'TFLEX' ? '#eff6ff' : '#fff',
                                cursor: 'pointer', fontSize: '12px', fontWeight: 600,
                            }}
                        >
                            <FileText style={{ width: 13, height: 13, color: '#1d4ed8' }} />
                            TFlex
                        </button>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button>
                        <Button onClick={handlePrint} style={{ background: '#2563eb', color: '#fff', border: 'none' }}>
                            <Printer style={{ width: 16, height: 16, marginRight: 6 }} />
                            In Biên Bản
                        </Button>
                    </div>
                </div>

                {/* ─── Print Preview ─── */}
                <div style={{ display: 'flex', justifyContent: 'center', background: '#f3f4f6', padding: 32, overflowX: 'auto' }}>
                    <div
                        ref={componentRef}
                        style={{
                            background: '#fff',
                            padding: '10mm',
                            boxSizing: 'border-box',
                            width: '210mm',
                            minHeight: '297mm',
                            fontFamily: '"Times New Roman", Times, serif',
                            fontSize: '12pt',
                            lineHeight: 1.3,
                            color: '#1a1a1a',
                        }}
                    >
                        {/* Status Banner (Small, for internal view) */}
                        {data.status === 'SIGNED' && (
                            <div style={{ marginBottom: 16, backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#166534' }} className="print:hidden">
                                 <CheckCircle2 style={{ width: 20, height: 20, color: '#16a34a' }} />
                                 <span style={{ fontSize: '10pt', fontWeight: 'bold' }}>Biên bản đã có chữ ký digital</span>
                            </div>
                        )}

                        {/* ═══ HEADER TABLE (Matching Audit Guidelines v2.1) ═══ */}
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10, tableLayout: 'fixed' }}>
                            <tbody>
                                <tr style={{ height: '35px' }}>
                                    <td rowSpan={4} style={cell({ width: '25%', textAlign: 'center', padding: '10px' })}>
                                        <img
                                            src={templateConfig.logoSrc}
                                            alt="Logo"
                                            style={{ maxWidth: '100%', maxHeight: '50px', objectFit: 'contain', display: 'block', margin: '0 auto' }}
                                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                        />
                                    </td>
                                    <td rowSpan={2} style={cell({ width: '37%', textAlign: 'center', fontWeight: 'bold', verticalAlign: 'middle', fontSize: '12pt' })}>
                                        {templateConfig.companyName}
                                    </td>
                                    <td style={cell({ width: '19.76%', fontSize: '9pt', color: '#1a1a1a', padding: '2px 4px' })}>Mã tài liệu:</td>
                                    <td style={cell({ width: '18.24%', fontWeight: 'bold', fontSize: '9pt', padding: '2px 4px' })}>{templateConfig.docCode}</td>
                                </tr>
                                <tr style={{ height: '35px' }}>
                                    <td style={cell({ fontSize: '9pt', color: '#1a1a1a', padding: '2px 4px' })}>Phiên bản:</td>
                                    <td style={cell({ fontWeight: 'bold', fontSize: '9pt', padding: '2px 4px' })}>01</td>
                                </tr>
                                <tr style={{ height: '35px' }}>
                                    <td rowSpan={2} style={cell({ textAlign: 'center', fontWeight: 'bold', verticalAlign: 'middle', fontSize: '13pt' })}>
                                        {isRecall ? 'BIÊN BẢN THU HỒI TÀI SẢN' : 'BIÊN BẢN BÀN GIAO TÀI SẢN'}
                                    </td>
                                    <td style={cell({ fontSize: '9pt', color: '#1a1a1a', padding: '2px 4px' })}>Ngày hiệu lực:</td>
                                    <td style={cell({ fontWeight: 'bold', fontSize: '9pt', padding: '2px 4px' })}>{dateStr}</td>
                                </tr>
                                <tr style={{ height: '35px' }}>
                                    <td style={cell({ fontSize: '9pt', color: '#1a1a1a', padding: '2px 4px' })}>Số trang:</td>
                                    <td style={cell({ fontWeight: 'bold', fontSize: '9pt', padding: '2px 4px' })}>01/01</td>
                                </tr>
                            </tbody>
                        </table>

                        {/* ═══ SECTION I: THÀNH PHẦN THAM DỰ ═══ */}
                        <div style={{ fontWeight: 'bold', margin: '12px 0 6px', fontSize: '12pt', borderBottom: '1px solid #eee', paddingBottom: 2 }}>
                            I/ THÀNH PHẦN THAM DỰ:
                        </div>
                        <div style={{ marginLeft: 15, lineHeight: 1.8, fontSize: '12pt' }}>
                            {/* Bên A - Grouped */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', marginBottom: 4 }}>
                                <div>
                                    1/ Bên A - Người bàn giao: <strong>{senderName}</strong>
                                </div>
                                <div style={{ paddingLeft: 10 }}>Bộ phận: {senderDept}</div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', marginBottom: 8 }}>
                                <div style={{ paddingLeft: 18 }}>
                                    - Người bàn giao: <strong>{itName}</strong>
                                </div>
                                <div style={{ paddingLeft: 10 }}>Bộ phận: {itDept}</div>
                            </div>
                            
                            {/* Bên B */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', marginBottom: 8, paddingTop: 4, borderTop: '1px dashed #f0f0f0' }}>
                                <div>
                                    2/ Bên B - Người nhận: <strong>{data.employee_name} ({data.employee_code || 'N/A'})</strong>
                                </div>
                                <div style={{ paddingLeft: 10 }}>Bộ phận: {data.department}</div>
                            </div>

                            {/* Meta Info */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', marginTop: 4 }}>
                                <div>
                                    3/ Ngày bàn giao: <strong>{dateStr}</strong>
                                </div>
                                {data.id && (data.id.startsWith('BBBG') || data.id.length > 5) && (
                                <div style={{ paddingLeft: 10 }}>
                                    BBBG số: <strong>{data.id}</strong>
                                </div>
                                )}
                            </div>
                        </div>

                        {/* ═══ SECTION II: NỘI DUNG BÀN GIAO ═══ */}
                        <div style={{ fontWeight: 'bold', margin: '12px 0 6px', fontSize: '12pt' }}>
                            II/ NỘI DUNG BÀN GIAO:
                        </div>
                        <div style={{ marginBottom: 8, fontSize: '12pt' }}>
                            {isRecall 
                              ? (recallReason ? `Lý do thu hồi: ${recallReason}` : 'Bên B tiến hành bàn giao/hoàn trả tài sản cho Bên A như sau:')
                              : 'Bên A tiến hành bàn giao tài sản cho Bên B như sau:'}
                        </div>

                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11pt', tableLayout: 'fixed' }}>
                            <thead>
                                <tr style={{ background: '#f5f5f5', fontWeight: 'bold', textAlign: 'center' }}>
                                    <th style={{ border: '1px solid #000', padding: '6px 4px', width: '6%', verticalAlign: 'middle' }}>STT</th>
                                    <th style={{ border: '1px solid #000', padding: '6px 8px', width: '36%', verticalAlign: 'middle' }}>Tên tài sản / Chi tiết</th>
                                    <th style={{ border: '1px solid #000', padding: '6px 4px', width: '12%', verticalAlign: 'middle' }}>Hiện trạng</th>
                                    <th style={{ border: '1px solid #000', padding: '6px 4px', width: '8%', verticalAlign: 'middle' }}>SL</th>
                                    <th style={{ border: '1px solid #000', padding: '6px 8px', width: '38%', verticalAlign: 'middle' }}>Ghi chú</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(() => {
                                    // Smart Grouping Logic: Detect resources that share credentials and group them
                                    const resources = data.resources || [];
                                    const groupedResources: Array<{ 
                                        res: any, 
                                        idx: number, 
                                        sharedCreds?: boolean,
                                        isFirstInGroup?: boolean,
                                        groupSize?: number
                                    }> = [];

                                    // Simple grouping by credentials if they exist
                                    resources.forEach((res, idx) => {
                                        const credKey = (res.username || '') + (res.password || '') + (res.access_url || '');
                                        const isMultiModule = credKey !== '' && resources.filter(r => (r.username || '') + (r.password || '') + (r.access_url || '') === credKey).length > 1;

                                        if (isMultiModule) {
                                            const firstIdx = resources.findIndex(r => (r.username || '') + (r.password || '') + (r.access_url || '') === credKey);
                                            groupedResources.push({
                                                res,
                                                idx,
                                                sharedCreds: true,
                                                isFirstInGroup: firstIdx === idx,
                                                groupSize: resources.filter(r => (r.username || '') + (r.password || '') + (r.access_url || '') === credKey).length
                                            });
                                        } else {
                                            groupedResources.push({ res, idx });
                                        }
                                    });

                                    return groupedResources.map(({ res, idx, sharedCreds, isFirstInGroup, groupSize }, printIdx) => (
                                        <tr key={idx} style={{ minHeight: '30px' }}>
                                            <td style={{ border: '1px solid #000', padding: '6px 4px', textAlign: 'center', verticalAlign: 'top' }}>{idx + 1}</td>
                                            <td style={{ border: '1px solid #000', padding: '6px 8px', textAlign: 'left', verticalAlign: 'top' }}>
                                                <div style={{ fontWeight: 'bold', color: '#000', marginBottom: 2 }}>{res.resource_name}</div>
                                                <div style={{ fontSize: '9pt', color: '#444' }}>
                                                    <DetailLine label="S/N" value={res.device_serial} />
                                                    <DetailLine label="Key" value={res.license_key} />
                                                </div>
                                            </td>
                                            <td style={{ border: '1px solid #000', padding: '6px 4px', textAlign: 'center', verticalAlign: 'top', fontSize: '10pt' }}>
                                                {res.condition || 'Tốt'}
                                            </td>
                                            <td style={{ border: '1px solid #000', padding: '6px 4px', textAlign: 'center', verticalAlign: 'top' }}>
                                                {res.quantity ? String(res.quantity).padStart(2, '0') : '01'}
                                            </td>
                                            <td style={{ 
                                                border: '1px solid #000', 
                                                padding: '6px 8px', 
                                                textAlign: 'left', 
                                                verticalAlign: 'top', 
                                                fontSize: '10pt', 
                                                color: '#555',
                                                ...(sharedCreds && !isFirstInGroup ? { backgroundColor: '#fafafa', borderTop: 'none' } : {})
                                            }}>
                                                {/* Account/Login Block */}
                                                {(res.username || res.password) && (
                                                    <div style={{ 
                                                        marginBottom: 4, 
                                                        paddingBottom: 4, 
                                                        borderBottom: '1px dashed #eee',
                                                        ...(sharedCreds && !isFirstInGroup ? { opacity: 0.4 } : {})
                                                    }}>
                                                        <strong>Acc:</strong> {res.username || '---'} / <strong>Pass:</strong> {res.password || '---'}
                                                        {sharedCreds && isFirstInGroup && <span style={{ marginLeft: 8, fontSize: '8pt', color: '#2563eb', fontStyle: 'italic' }}>(Dùng chung cho nhóm {groupSize})</span>}
                                                    </div>
                                                )}
                                                
                                                {/* Version/Email Block */}
                                                {(res.version || res.email) && (
                                                    <div style={{ marginBottom: 4, fontSize: '9pt', color: '#666' }}>
                                                        {res.email && <div>✉ {res.email}</div>}
                                                        {res.version && <div>📦 Ver: {res.version}</div>}
                                                    </div>
                                                )}

                                                {/* Standard Notes */}
                                                {res.notes ? res.notes.split(/\\n|\n/).map((line: string, i: number, arr: string[]) => (
                                                    <React.Fragment key={i}>
                                                        {line}
                                                        {i < arr.length - 1 && <br />}
                                                    </React.Fragment>
                                                )) : (res.expiry_date && res.expiry_date !== 'Không có' ? <div style={{ fontSize: '9pt' }}>📅 Hạn: {res.expiry_date}</div> : '')}
                                            </td>
                                        </tr>
                                    ));
                                })()}
                                ) : (
                                    <tr>
                                        <td colSpan={5} style={{ border: '1px solid #000', padding: 16, textAlign: 'center', fontStyle: 'italic' }}>Không có dữ liệu tài sản</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>

                        {/* ═══ TERMS ═══ */}
                        <div style={{ margin: '8px 0', fontSize: '12pt' }}>
                            {isRecall
                              ? 'Bên A xác nhận đã nhận lại tài sản với hiện trạng như trên. Mọi trách nhiệm quản lý tài sản của Bên B đối với các mục trên chính thức chấm dứt.'
                              : 'Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc.'}
                        </div>
                        <div style={{ fontStyle: 'italic', fontWeight: 'bold', fontSize: '12pt', margin: '5px 0 14px' }}>
                            Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.
                        </div>

                        {/* ═══ SIGNATURES (Audit Clean Style) ═══ */}
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
                            <tbody>
                                <tr>
                                    <td style={{ border: '1px solid #000', padding: 8, textAlign: 'center', fontWeight: 'bold', fontSize: '12pt', width: '50%', background: '#f9f9f9' }}>
                                        BÊN GIAO (Bên A)
                                    </td>
                                    <td style={{ border: '1px solid #000', padding: 8, textAlign: 'center', fontWeight: 'bold', fontSize: '12pt', background: '#f9f9f9' }}>
                                        BÊN NHẬN (Bên B)
                                    </td>
                                </tr>
                                <tr>
                                    <td style={{ border: '1px solid #000', borderTop: 'none', height: 120, padding: 10, verticalAlign: 'bottom', textAlign: 'center' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                            {delivererSignatureUrl ? (
                                                <img
                                                    src={delivererSignatureUrl}
                                                    alt="Chữ ký người bàn giao"
                                                    style={{ height: 70, maxWidth: '90%', objectFit: 'contain', marginBottom: 5 }}
                                                />
                                            ) : (
                                                <div style={{ fontSize: '9pt', color: '#666', fontStyle: 'italic', marginBottom: 'auto', paddingTop: 10 }}>
                                                    (Xác nhận bởi hệ thống)
                                                </div>
                                            )}
                                            <div style={{ fontSize: '11pt', fontWeight: 'bold', marginTop: 'auto' }}>{itName}</div>
                                        </div>
                                    </td>
                                    <td style={{ border: '1px solid #000', borderTop: 'none', height: 120, padding: 10, verticalAlign: 'bottom', textAlign: 'center' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                            {data.status === 'SIGNED' && data.signature_url ? (
                                                <>
                                                    <img 
                                                        src={data.signature_url} 
                                                        alt="Signature" 
                                                        style={{ height: 70, maxWidth: '90%', objectFit: 'contain', marginBottom: 5 }} 
                                                    />
                                                    <div style={{ fontSize: '8pt', color: '#16a34a', fontWeight: 'bold', marginBottom: 'auto' }}>
                                                        ✓ ĐÃ KÝ DIGITAL {dateStr}
                                                    </div>
                                                </>
                                            ) : (
                                                <div style={{ height: 70 }}></div>
                                            )}
                                            <div style={{ fontSize: '11pt', fontWeight: 'bold', marginTop: 'auto' }}>{data.employee_name}</div>
                                        </div>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};
