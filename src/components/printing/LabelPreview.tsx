
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface LabelPreviewProps {
    width: number; // mm
    height: number; // mm
    data: {
        product_code?: string;
        product_name?: string;
        lot_no?: string;
        production_date?: string;
        expiry_date?: string;
        vendor_name?: string;
        [key: string]: any;
    };
    config: {
        showName: boolean;
        showCode: boolean;
        showDates: boolean;
        showVendor: boolean;
        qrFields: string[]; // Fields to include in QR
        fontSize: number;
    };
}

export const LabelPreview: React.FC<LabelPreviewProps> = ({ width, height, data, config }) => {
    const formatDate = (val: any) => {
        if (!val) return "";
        
        // Handle Date objects
        if (val instanceof Date) {
            return `${String(val.getDate()).padStart(2, '0')}/${String(val.getMonth() + 1).padStart(2, '0')}/${val.getFullYear()}`;
        }

        const s = String(val).trim();
        // If already dd/mm/yyyy, return as is
        if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s;
        // If yyyy-mm-dd (ISO)
        const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (isoMatch) {
            return `${isoMatch[3].padStart(2, '0')}/${isoMatch[2].padStart(2, '0')}/${isoMatch[1]}`;
        }
        return s;
    };

    // Construct QR content based on config
    const qrContent = config.qrFields.map(field => {
        const rawVal = data[field];
        if (!rawVal) return '';
        if (field === 'expiry_date' || field === 'production_date') return formatDate(rawVal);
        return String(rawVal);
    }).join('|');

    // Convert mm to pixels (approx 3.78 px per mm)
    const mmToPx = 3.78;
    const hPx = height * mmToPx;

    return (
        <div
            className="label-preview border border-gray-300 bg-white overflow-hidden relative"
            style={{
                width: `${width}mm`,
                height: `${height}mm`,
                padding: '2mm',
                pageBreakInside: 'avoid',
                boxSizing: 'border-box'
            }}
        >
            <div className="flex h-full gap-2">
                {/* Left Side: QR */}
                <div className="flex-shrink-0 flex items-center justify-center" style={{ width: '40%' }}>
                    <QRCodeSVG value={qrContent || 'EMPTY'} size={hPx * 0.7} level="M" />
                </div>

                {/* Right Side: Text */}
                <div className="flex-grow flex flex-col justify-center" style={{ fontSize: `${config.fontSize}pt`, lineHeight: 1.2 }}>
                    {config.showName && (
                        <div className="font-bold mb-1 line-clamp-2">{data.product_name || 'Tên sản phẩm'}</div>
                    )}
                    {config.showCode && (
                        <div><span className="font-semibold">Code:</span> {data.product_code}</div>
                    )}
                    {config.showDates && (
                        <>
                            <div><span className="font-semibold">MFG:</span> {formatDate(data.production_date)}</div>
                            <div><span className="font-semibold">EXP:</span> {formatDate(data.expiry_date)}</div>
                        </>
                    )}
                    {config.showVendor && (
                        <div className="text-[0.8em] text-gray-600 truncate">{data.vendor_name}</div>
                    )}
                    {data.lot_no && (
                        <div><span className="font-semibold">Lot:</span> {data.lot_no}</div>
                    )}
                </div>
            </div>

            {/* Print-specific style to remove border */}
            <style>{`
        @media print {
            .label-preview {
                border: none !important;
                page-break-inside: avoid;
                break-inside: avoid;
            }
        }
      `}</style>
        </div>
    );
};
