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
    
    // Calculate aspect ratio
    const ratio = labelWidth / labelHeight;
    
    // Bounding box size (max width 260px, max height 180px)
    const maxPreviewWidth = 260;
    const maxPreviewHeight = 180;
    
    let displayWidth = maxPreviewWidth;
    let displayHeight = maxPreviewWidth / ratio;
    
    if (displayHeight > maxPreviewHeight) {
        displayHeight = maxPreviewHeight;
        displayWidth = maxPreviewHeight * ratio;
    }
    
    // Dynamic mm to pixel scale factor
    const mmToPx = displayWidth / labelWidth;
    const fontMultiplier = mmToPx / 3.5; // Scale relative to original reference resolution
    
    const verticalAlign = config.verticalAlign || 'center';
    const textAlign = config.textAlign || 'center';
    const fontSizeScale = config.fontSizeScale || 1.0;
    const maxLines = config.maxLines || 2;
    const displayTextFontSize = config.displayTextFontSize || 9;
    const contentFields = config.contentFields || ['sku', 'lot_no'];
    const displayFields = config.displayFields || ['product_name'];
    const separator = config.separator || '|';

    // Calculate how many text lines we are rendering
    const hasProductName = displayFields.includes('product_name');
    const hasLotNo = displayFields.includes('lot_no');
    
    let textLinesCount = 0;
    if (hasProductName) textLinesCount += maxLines;
    if (hasLotNo) textLinesCount += 1;
    
    displayFields.forEach(field => {
        if (field !== 'product_name' && field !== 'lot_no') {
            textLinesCount += 1;
        }
    });
    
    // Each line of 9px font takes about 2.6mm of height
    const estimatedTextHeight = textLinesCount * 2.6 * fontSizeScale;
    
    // Total spacing required (padding top: 2mm, padding bottom: 2mm, QR margin bottom: 1.5mm)
    const paddingHeight = 5.5 + marginTop + marginBottom; 
    
    // Minimum room we must leave for text and spacing
    const requiredNonQrHeight = estimatedTextHeight + paddingHeight;
    
    // Auto-cap QR size to fit label height and leave room for text (min 12mm)
    const rawQrSize = config.qrSize || 28;
    const qrSize = Math.max(12, Math.min(rawQrSize, labelHeight - requiredNonQrHeight));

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
    const productName = SAMPLE_PRODUCT.product_name;

    // Scaling
    const autoShrink = productName.length > 45 ? 0.9 : 1.0;
    const finalScale = fontSizeScale * autoShrink;

    const widthPx = labelWidth * mmToPx;
    const heightPx = labelHeight * mmToPx;

    return (
        <div 
            className="relative bg-white text-black border border-slate-300 shadow-md select-none transition-all flex flex-col"
            style={{
                width: `${widthPx}px`,
                height: `${heightPx}px`,
                paddingLeft: `${6 * fontMultiplier}px`,
                paddingRight: `${6 * fontMultiplier}px`,
                paddingTop: `${(2 + marginTop) * mmToPx}px`,
                paddingBottom: `${(2 + marginBottom) * mmToPx}px`,
                boxSizing: 'border-box',
                alignItems: textAlign === 'left' ? 'flex-start' : (textAlign === 'right' ? 'flex-end' : 'center'),
                justifyContent: verticalAlign === 'start' ? 'flex-start' : (verticalAlign === 'end' ? 'flex-end' : 'center'),
                overflow: 'hidden'
            }}
        >
            {/* QR Code Container */}
            <div className="flex-none flex items-center justify-center w-full" style={{ marginBottom: `${1.5 * mmToPx}px` }}>
                <QRCodeSVG
                    value={qrValue}
                    size={qrSize * mmToPx}
                    style={{ width: `${qrSize * mmToPx}px`, height: `${qrSize * mmToPx}px` }}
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
                            fontSize: `${(displayTextFontSize + 2) * finalScale * fontMultiplier}px`,
                            lineHeight: '1.1',
                            display: '-webkit-box',
                            WebkitBoxOrient: 'vertical',
                            WebkitLineClamp: maxLines,
                            overflow: 'hidden',
                            marginBottom: `${1 * fontMultiplier}px`
                        }}
                    >
                        {productName}
                    </div>
                )}
                
                {hasLotNo && (
                    <div 
                        className="font-bold w-full" 
                        style={{ 
                            fontSize: `${(displayTextFontSize + 1) * finalScale * fontMultiplier}px`, 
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
                                fontSize: `${displayTextFontSize * finalScale * fontMultiplier}px`, 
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
