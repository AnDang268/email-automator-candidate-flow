import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';

interface PrintLayoutXPrinterProps {
    products: any[];
    qrConfig?: {
        contentFields: string[];
        displayFields: string[];
        separator: string;
        marginTop: number;
        marginBottom: number;
        labelHeight: number;
        labelWidth: number;
        paperWidth: string;
        horizontalGap?: number;
        verticalGap?: number;
        qrSize?: number;
        verticalAlign?: 'start' | 'center' | 'end';
        textAlign?: 'left' | 'center' | 'right';
        fontSizeScale?: number;
        maxLines?: number;
        displayTextFontSize?: number;
    };
}

export const PrintLayoutXPrinter: React.FC<PrintLayoutXPrinterProps> = ({ products, qrConfig }) => {
    const [mounted, setMounted] = useState(false);
    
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
    
    useEffect(() => {
        setMounted(true);
        return () => setMounted(false);
    }, []);

    // Default config fallback
    const config = {
        contentFields: qrConfig?.contentFields || ['sku', 'lot_no'],
        displayFields: qrConfig?.displayFields || ['product_name'],
        separator: qrConfig?.separator || '|',
        marginTop: qrConfig?.marginTop ?? 0,
        marginBottom: qrConfig?.marginBottom ?? 0,
        labelHeight: qrConfig?.labelHeight || 50,
        labelWidth: qrConfig?.labelWidth || 50,
        paperWidth: qrConfig?.paperWidth || '105mm',
        horizontalGap: qrConfig?.horizontalGap ?? 0,
        verticalGap: qrConfig?.verticalGap ?? 2,
        qrSize: qrConfig?.qrSize || 28,
        verticalAlign: qrConfig?.verticalAlign || 'center',
        textAlign: qrConfig?.textAlign || 'center',
        fontSizeScale: qrConfig?.fontSizeScale || 1.0,
        maxLines: qrConfig?.maxLines || 2,
        displayTextFontSize: qrConfig?.displayTextFontSize || 9
    };

    const itemsToPrint = products.flatMap(p =>
        Array(p.print_qty || 1).fill({ ...p })
    );

    const labelWidth = config.labelWidth;
    const labelHeight = config.labelHeight;
    const hGap = config.horizontalGap;
    const vGap = config.verticalGap;
    const paperWidthStr = config.paperWidth;
    
    // Calculate how many text lines we are rendering
    const displayFields = config.displayFields || [];
    const hasProductName = displayFields.includes('product_name');
    const hasLotNo = displayFields.includes('lot_no');
    
    let textLinesCount = 0;
    if (hasProductName) textLinesCount += (config.maxLines || 2);
    if (hasLotNo) textLinesCount += 1;
    
    displayFields.forEach(field => {
        if (field !== 'product_name' && field !== 'lot_no') {
            textLinesCount += 1;
        }
    });
    
    const estimatedTextHeight = textLinesCount * 2.6 * (config.fontSizeScale || 1.0);
    const paddingHeight = 5.5 + (config.marginTop || 0) + (config.marginBottom || 0);
    const requiredNonQrHeight = estimatedTextHeight + paddingHeight;

    // Auto-cap QR size to fit label height and leave room for text (min 12mm)
    const rawQrSize = config.qrSize || 28;
    const qrSize = Math.max(12, Math.min(rawQrSize, labelHeight - requiredNonQrHeight));
    
    let pWidthNum = 105;
    if (paperWidthStr.endsWith('mm')) {
        pWidthNum = parseFloat(paperWidthStr);
    } else if (paperWidthStr === 'A4') {
        pWidthNum = 210;
    } else if (paperWidthStr === 'auto') {
        pWidthNum = 100;
    }

    const itemsPerRow = Math.floor((pWidthNum + hGap) / (labelWidth + hGap)) || 1;

    // Group items into rows
    const rows: any[][] = [];
    for (let i = 0; i < itemsToPrint.length; i += itemsPerRow) {
        rows.push(itemsToPrint.slice(i, i + itemsPerRow));
    }

    const isA4 = paperWidthStr === 'A4';
    const isThermal = !isA4 && paperWidthStr !== 'auto';
    const containerWidth = isA4 ? '210mm' : (paperWidthStr === 'auto' ? '100mm' : paperWidthStr);

    const content = (
        <div id="print-area" className="hidden print:block bg-white" data-print-root="true" style={{ width: containerWidth }}>
            <style>{`
                @media print {
                    @page {
                        size: ${isA4 ? 'A4' : `${paperWidthStr} ${labelHeight}mm`};
                        margin: 0;
                    }
                    /* Base clean up */
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    /* Hide ALL other direct children of body */
                    body > *:not(#print-area) {
                        display: none !important;
                        visibility: hidden !important;
                    }
                    /* Reset print area for natural paging */
                    #print-area {
                        display: block !important;
                        visibility: visible !important;
                        position: relative !important;
                        width: ${containerWidth} !important;
                        margin: 0 !important;
                        padding: 1px !important;
                        box-sizing: border-box !important;
                    }
                    #print-area * {
                        visibility: visible !important;
                    }
                    .print-row {
                        display: flex !important;
                        flex-direction: row !important;
                        width: 100% !important;
                        height: calc(${labelHeight}mm - 2px) !important;
                        column-gap: ${hGap}mm !important;
                        margin-bottom: ${isA4 ? vGap : 0}mm !important;
                        padding: 0 !important;
                        box-sizing: border-box !important;
                        page-break-after: ${isA4 ? 'avoid' : 'always'} !important;
                        page-break-inside: avoid !important;
                        break-after: ${isA4 ? 'avoid' : 'page'} !important;
                    }
                }
            `}</style>

            <div className="flex flex-col w-full">
                {rows.map((row, rowIdx) => (
                    <div 
                        key={`row-${rowIdx}`} 
                        className="print-row"
                        style={{ 
                            width: '100%', 
                            height: `${labelHeight}mm`,
                            boxSizing: 'border-box',
                            display: 'flex',
                            flexDirection: 'row',
                            columnGap: `${hGap}mm`,
                            marginBottom: `${vGap}mm`
                        }}
                    >
                        {row.map((item, idx) => {
                            const qrValue = (config.contentFields || ['sku', 'lot_no'])
                                .map(f => {
                                    const rawVal = item[f as keyof typeof item];
                                    if (!rawVal) return '';
                                    if (f === 'expiry_date' || f === 'production_date') return formatDate(rawVal);
                                    return String(rawVal);
                                })
                                .join(config.separator || '|');

                            const displayFields = config.displayFields;
                            const hasProductName = displayFields.includes('product_name');
                            const hasLotNo = displayFields.includes('lot_no');

                            let productName = item.product_name ? String(item.product_name) : '';
                            if (hasProductName) {
                                productName = productName.replace(/\s*[-–—]\s*$/, '');
                            }

                            // Dynamic Font Scaling Logic
                            const contentScale = config.fontSizeScale;
                            const autoShrink = productName.length > 45 ? 0.9 : 1.0;
                            const finalScale = contentScale * autoShrink;

                            return (
                                <div
                                    key={`${item.id}-${rowIdx}-${idx}`}
                                    style={{
                                        width: `calc(${labelWidth}mm - 2px)`,
                                        height: `calc(${labelHeight}mm - 2px)`,
                                        border: '1px solid #ccc',
                                        paddingLeft: '2mm',
                                        paddingRight: '2mm',
                                        paddingTop: `${2 + config.marginTop}mm`,
                                        paddingBottom: `${2 + config.marginBottom}mm`,
                                        boxSizing: 'border-box',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: (config.textAlign === 'left' ? 'start' : (config.textAlign === 'right' ? 'end' : 'center')),
                                        justifyContent: config.verticalAlign,
                                        overflow: 'hidden',
                                        position: 'relative',
                                        backgroundColor: 'white',
                                        color: 'black'
                                    }}
                                    className="print-item"
                                >
                                    <div className="flex-none flex items-center justify-center w-full" style={{ marginBottom: '2mm' }}>
                                        <QRCodeSVG
                                            value={qrValue || 'QR'}
                                            size={qrSize * 3.78} 
                                            style={{ width: `${qrSize}mm`, height: `${qrSize}mm` }}
                                            level="M"
                                            marginSize={0}
                                        />
                                    </div>

                                    <div className="flex flex-col w-full" style={{ textAlign: config.textAlign as any, overflow: 'hidden' }}>
                                        {hasProductName && (
                                            <div 
                                                className="font-bold break-words w-full" 
                                                style={{ 
                                                    marginBottom: '1px',
                                                    fontSize: `${(config.displayTextFontSize + 2) * finalScale}px`,
                                                    lineHeight: '1.1',
                                                    display: '-webkit-box',
                                                    WebkitBoxOrient: 'vertical',
                                                    WebkitLineClamp: config.maxLines,
                                                    overflow: 'hidden'
                                                }}
                                            >
                                                {productName}
                                            </div>
                                        )}
                                        {hasLotNo && (
                                            <div className="font-bold w-full truncate" style={{ fontSize: `${(config.displayTextFontSize + 1) * finalScale}px`, lineHeight: '1.1' }}>
                                                {item.lot_no}
                                            </div>
                                        )}
                                        {displayFields.map(field => {
                                            if (field === 'product_name' || field === 'lot_no') return null;
                                            const val = item[field];
                                            if (!val) return null;
                                            const displayVal = (field === 'expiry_date' || field === 'production_date') ? formatDate(val) : val;
                                            return (
                                                <div 
                                                    key={field} 
                                                    className="font-bold w-full truncate"
                                                    style={{ fontSize: `${config.displayTextFontSize * finalScale}px`, lineHeight: '1.1' }}
                                                >
                                                    {displayVal}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
        </div>
    );

    if (!mounted) return null;
    return createPortal(content, document.body);
};
