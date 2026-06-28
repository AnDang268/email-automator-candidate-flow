import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QRConfig } from '@/types/printing';

interface LiveLabelPreviewProps {
    config: QRConfig;
}

const SAMPLE_PRODUCT = {
    sku: "SKU-SAMPLE-12345",
    product_name: "Sản phẩm Mẫu Demo Chất lượng Cao",
    lot_no: "LOT2026062801",
    expiry_date: "2028-12-31",
    production_date: "2026-06-28",
    origin: "Việt Nam",
    po_number: "PO-998877",
    packaging_spec: "Thùng 24 hộp",
    serial_no: "SN-9876543210",
    stock_qty: 150,
    warehouse: "Kho A"
};

export const LiveLabelPreview: React.FC<LiveLabelPreviewProps> = ({ config }) => {
    const formatDate = (val: any) => {
        if (!val) return "";
        const s = String(val).trim();
        if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s;
        const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (isoMatch) {
            return `${isoMatch[3].padStart(2, '0')}/${isoMatch[2].padStart(2, '0')}/${isoMatch[1]}`;
        }
        return s;
    };

    // Defaults matching PrintLayoutXPrinter
    const labelWidth = config.labelWidth || 50;
    const labelHeight = config.labelHeight || 50;
    const marginTop = config.marginTop || 0;
    const marginBottom = config.marginBottom || 0;
    
    // Auto-cap QR size to fit label height and leave room for text (min 12mm)
    const rawQrSize = config.qrSize || 28;
    const qrSize = Math.max(12, Math.min(rawQrSize, labelHeight - marginTop - marginBottom - 7));
    
    const verticalAlign = config.verticalAlign || 'center';
    const textAlign = config.textAlign || 'center';
    const fontSizeScale = config.fontSizeScale || 1.0;
    const maxLines = config.maxLines || 2;
    const displayTextFontSize = config.displayTextFontSize || 9;
    const contentFields = config.contentFields || ['sku', 'lot_no'];
    const displayFields = config.displayFields || ['product_name'];
    const separator = config.separator || '|';

    // QR Value
    const qrValue = contentFields
        .map(f => {
            const rawVal = SAMPLE_PRODUCT[f as keyof typeof SAMPLE_PRODUCT];
            if (!rawVal) return '';
            if (f === 'expiry_date' || f === 'production_date') return formatDate(rawVal);
            return String(rawVal);
        })
        .join(separator) || 'SAMPLE-QR';

    // Display Text Formatting
    const hasProductName = displayFields.includes('product_name');
    const productName = SAMPLE_PRODUCT.product_name;

    const hasLotNo = displayFields.includes('lot_no');

    // Scaling
    const autoShrink = productName.length > 45 ? 0.9 : 1.0;
    const finalScale = fontSizeScale * autoShrink;

    // Convert label dimensions from mm to pixels for screen representation (roughly 1mm = 3.5px on screen preview)
    const mmToPx = 3.5;
    const widthPx = labelWidth * mmToPx;
    const heightPx = labelHeight * mmToPx;

    return (
        <div 
            className="relative bg-white text-black border border-slate-300 shadow-lg select-none transition-all flex flex-col"
            style={{
                width: `${widthPx}px`,
                height: `${heightPx}px`,
                paddingLeft: '6px',
                paddingRight: '6px',
                paddingTop: `${2 + marginTop}mm`,
                paddingBottom: `${2 + marginBottom}mm`,
                boxSizing: 'border-box',
                alignItems: textAlign === 'left' ? 'flex-start' : (textAlign === 'right' ? 'flex-end' : 'center'),
                justifyContent: verticalAlign === 'start' ? 'flex-start' : (verticalAlign === 'end' ? 'flex-end' : 'center'),
                overflow: 'hidden'
            }}
        >
            {/* QR Code Container */}
            <div className="flex-none flex items-center justify-center w-full" style={{ marginBottom: '1.5mm' }}>
                <QRCodeSVG
                    value={qrValue}
                    size={qrSize * mmToPx}
                    style={{ width: `${qrSize}mm`, height: `${qrSize}mm` }}
                    level="M"
                    marginSize={0}
                />
            </div>

            {/* Display Text Area */}
            <div 
                className="flex flex-col w-full" 
                style={{ 
                    textAlign: textAlign as any,
                    alignItems: textAlign === 'left' ? 'flex-start' : (textAlign === 'right' ? 'flex-end' : 'center'),
                }}
            >
                {hasProductName && (
                    <div 
                        className="font-bold break-words w-full"
                        style={{ 
                            fontSize: `${(displayTextFontSize + 2) * finalScale}px`,
                            lineHeight: '1.1',
                            display: '-webkit-box',
                            WebkitBoxOrient: 'vertical',
                            WebkitLineClamp: maxLines,
                            overflow: 'hidden',
                            marginBottom: '1px'
                        }}
                    >
                        {productName}
                    </div>
                )}
                
                {hasLotNo && (
                    <div 
                        className="font-bold w-full" 
                        style={{ 
                            fontSize: `${(displayTextFontSize + 1) * finalScale}px`, 
                            lineHeight: '1.1' 
                        }}
                    >
                        {SAMPLE_PRODUCT.lot_no}
                    </div>
                )}

                {displayFields.map(field => {
                    if (field === 'product_name' || field === 'lot_no') return null;
                    const val = SAMPLE_PRODUCT[field as keyof typeof SAMPLE_PRODUCT];
                    if (!val) return null;
                    const displayVal = (field === 'expiry_date' || field === 'production_date') ? formatDate(val) : val;
                    return (
                        <div 
                            key={field} 
                            className="font-bold w-full truncate"
                            style={{ 
                                fontSize: `${displayTextFontSize * finalScale}px`, 
                                lineHeight: '1.1' 
                            }}
                        >
                            {displayVal}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
