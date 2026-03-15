
import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Button } from "@/components/ui/button";
import { Printer, CheckCircle2 } from "lucide-react";

export interface ResourceHandoverData {
    id: string;
    created_at: string;
    status?: string;
    signature_url?: string;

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
        <div style={{ fontSize: '11pt' }}>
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
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, position: 'sticky', top: 0, background: '#fff', padding: 8, borderBottom: '1px solid #e5e7eb', zIndex: 10 }}>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button>
                    <Button onClick={handlePrint} style={{ background: '#2563eb', color: '#fff', border: 'none' }}>
                        <Printer style={{ width: 16, height: 16, marginRight: 6 }} />
                        In Biên Bản
                    </Button>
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

                        {/* ═══ HEADER TABLE (4 rows, logo spans all) ═══ */}
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 12 }}>
                            <tbody>
                                <tr>
                                    <td rowSpan={4} style={cell({ width: 130, textAlign: 'center' })}>
                                        <img
                                            src="/logo-ktt-do.png"
                                            alt="KTT Logo"
                                            style={{ maxWidth: 110, height: 'auto', display: 'block', margin: '0 auto' }}
                                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                        />
                                    </td>
                                    <td rowSpan={2} style={cell({ textAlign: 'center', fontWeight: 'bold', verticalAlign: 'middle' })}>
                                        <div style={{ fontSize: '12pt' }}>CTY TNHH KIÊN THÀNH TÍN</div>
                                    </td>
                                    <td style={cell({ fontSize: '9pt', color: '#333', width: 120 })}>Mã số Tài liệu:</td>
                                    <td style={cell({ fontWeight: 'bold', fontSize: '10pt', width: 150 })}>KTT-P.NSHC-QT01-F06</td>
                                </tr>
                                <tr>
                                    <td style={cell({ fontSize: '9pt', color: '#333' })}>Phiên bản:</td>
                                    <td style={cell({ fontWeight: 'bold', fontSize: '10pt' })}>01</td>
                                </tr>
                                <tr>
                                    <td rowSpan={2} style={cell({ textAlign: 'center', fontWeight: 'bold', verticalAlign: 'middle' })}>
                                        <div style={{ fontSize: '13pt', marginTop: 4 }}>
                                            {isRecall ? 'BIÊN BẢN THU HỒI TÀI SẢN' : 'BIÊN BẢN BÀN GIAO TÀI SẢN'}
                                        </div>
                                    </td>
                                    <td style={cell({ fontSize: '9pt', color: '#333' })}>Ngày hiệu lực:</td>
                                    <td style={cell({ fontWeight: 'bold', fontSize: '10pt' })}>{dateStr}</td>
                                </tr>
                                <tr>
                                    <td style={cell({ fontSize: '9pt', color: '#333' })}>Số trang:</td>
                                    <td style={cell({ fontWeight: 'bold', fontSize: '10pt' })}>01</td>
                                </tr>
                            </tbody>
                        </table>

                        {/* ═══ SECTION I: THÀNH PHẦN THAM DỰ ═══ */}
                        <div style={{ fontWeight: 'bold', margin: '10px 0 6px', fontSize: '12pt' }}>
                            I/ THÀNH PHẦN THAM DỰ:
                        </div>
                        <div style={{ marginLeft: 32, lineHeight: 1.9, fontSize: '12pt' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 250px', alignItems: 'baseline' }}>
                                <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    1/ Bên A - Người bàn giao:&nbsp;
                                    <strong>{senderName}</strong>
                                </div>
                                <div>Bộ phận: {senderDept}</div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 250px', alignItems: 'baseline' }}>
                                <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    &nbsp;- Người bàn giao:&nbsp;
                                    <strong>{itName}</strong>
                                </div>
                                <div>Bộ phận: {itDept}</div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 250px', alignItems: 'baseline' }}>
                                <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    2/ Bên B - Người nhận bàn giao:&nbsp;
                                    <strong>{data.employee_name}</strong>
                                </div>
                                <div>Bộ phận: {data.department}</div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 250px', alignItems: 'baseline' }}>
                                <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    3/ Ngày bàn giao:&nbsp;<strong>{dateStr}</strong>
                                </div>
                                {data.id && data.id.startsWith('BBBG') && (
                                <div>
                                    BBBG số:&nbsp;<strong>{data.id}</strong>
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

                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11pt' }}>
                            <thead>
                                <tr style={{ background: '#d9d9d9', fontWeight: 'bold', textAlign: 'center' }}>
                                    {['STT', 'Tên tài sản', 'Hiện trạng', 'Số lượng', 'Ghi chú'].map(h => (
                                        <th key={h} style={{ border: '1px solid #000', padding: '5px 6px', fontWeight: 'bold', textAlign: 'center', verticalAlign: 'middle', fontSize: '11pt' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {data.resources && data.resources.length > 0 ? (
                                    data.resources.map((res, idx) => (
                                        <tr key={idx}>
                                            <td style={{ border: '1px solid #000', padding: '5px 6px', textAlign: 'center', verticalAlign: 'middle' }}>{idx + 1}</td>
                                            <td style={{ border: '1px solid #000', padding: '5px 8px', textAlign: 'left', verticalAlign: 'middle' }}>
                                                <div style={{ fontWeight: 'bold' }}>{res.resource_name}</div>
                                                <div style={{ fontSize: '10pt', marginTop: 2 }}>
                                                    <DetailLine label="Email" value={res.email} />
                                                    <DetailLine label="User" value={res.username} />
                                                    <DetailLine label="Key" value={res.license_key} />
                                                    <DetailLine label="Phiên bản" value={res.version} />
                                                    <DetailLine label="S/N" value={res.device_serial} />
                                                </div>
                                            </td>
                                            <td style={{ border: '1px solid #000', padding: '5px 6px', textAlign: 'center', verticalAlign: 'middle' }}>
                                                {res.condition}
                                            </td>
                                            <td style={{ border: '1px solid #000', padding: '5px 6px', textAlign: 'center', verticalAlign: 'middle' }}>
                                                {res.quantity ? String(res.quantity).padStart(2, '0') : '01'}
                                            </td>
                                            <td style={{ border: '1px solid #000', padding: '5px 6px', textAlign: 'center', verticalAlign: 'middle' }}>
                                                {res.notes ? res.notes.split(/\\n|\n/).map((line: string, i: number, arr: string[]) => (
                                                    <React.Fragment key={i}>
                                                        {line}
                                                        {i < arr.length - 1 && <br />}
                                                    </React.Fragment>
                                                )) : (res.expiry_date && res.expiry_date !== 'Không có' ? `Hạn: ${res.expiry_date}` : '')}
                                            </td>
                                        </tr>
                                    ))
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

                        {/* ═══ SIGNATURES ═══ */}
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <tbody>
                                <tr>
                                    <td style={{ border: '1px solid #000', padding: 6, textAlign: 'center', fontWeight: 'bold', fontSize: '11pt', width: '50%' }}>
                                        CHỮ KÝ BÊN GIAO
                                    </td>
                                    <td style={{ border: '1px solid #000', padding: 6, textAlign: 'center', fontWeight: 'bold', fontSize: '11pt' }}>
                                        CHỮ KÝ BÊN NHẬN
                                    </td>
                                </tr>
                                <tr>
                                    <td style={{ border: '1px solid #000', borderTop: 'none', height: 70, padding: 6, verticalAlign: 'bottom', textAlign: 'center', fontSize: '10pt', fontWeight: 'bold', color: '#000' }}>
                                        {itName}
                                    </td>
                                    <td style={{ border: '1px solid #000', borderTop: 'none', height: 100, padding: 6, verticalAlign: 'bottom', textAlign: 'center' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                            {data.status === 'SIGNED' && data.signature_url && (
                                                <img 
                                                    src={data.signature_url} 
                                                    alt="Signature" 
                                                    style={{ height: 60, objectFit: 'contain', marginBottom: 4 }} 
                                                />
                                            )}
                                            <div style={{ fontSize: '10pt', fontWeight: 'bold', marginTop: 'auto' }}>{data.employee_name}</div>
                                            {data.status === 'SIGNED' && (
                                                <div style={{ fontSize: '8pt', color: '#16a34a', fontWeight: 'bold' }}>ĐÃ KÝ DIGITAL {dateStr}</div>
                                            )}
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
