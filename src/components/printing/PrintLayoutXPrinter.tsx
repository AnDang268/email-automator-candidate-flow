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
    };
}

export const PrintLayoutXPrinter: React.FC<PrintLayoutXPrinterProps> = ({ products, qrConfig }) => {
    const [mounted, setMounted] = useState(false);
    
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
        verticalGap: qrConfig?.verticalGap ?? 2
    };

    const itemsToPrint = products.flatMap(p =>
        Array(p.print_qty || 1).fill(p)
    );

    const labelWidth = config.labelWidth;
    const labelHeight = config.labelHeight;
    const hGap = config.horizontalGap;
    const vGap = config.verticalGap;
    const paperWidthStr = config.paperWidth;
    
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
        <div id="print-area" className="hidden print:block bg-white" style={{ width: containerWidth }}>
            <style>{`
                @media print {
                    @page {
                        size: ${isA4 ? 'A4' : `${paperWidthStr} ${labelHeight + vGap}mm`};
                        margin: 0;
                    }
                    /* Standard print reset */
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                    }
                    /* Hide EVERYTHING including root containers */
                    body > *:not(#print-area) {
                        display: none !important;
                        height: 0 !important;
                        overflow: hidden !important;
                    }
                    /* Ensure print area is visible and at the root */
                    #print-area {
                        display: block !important;
                        visibility: visible !important;
                        position: absolute !important;
                        top: 0 !important;
                        left: 0 !important;
                        width: ${containerWidth} !important;
                    }
                    #print-area * {
                        visibility: visible !important;
                    }
                    .print-row {
                        display: flex !important;
                        flex-direction: row !important;
                        width: 100% !important;
                        height: ${labelHeight}mm !important;
                        column-gap: ${hGap}mm !important;
                        margin-bottom: ${vGap}mm !important;
                        padding: 0 !important;
                        box-sizing: border-box !important;
                        page-break-after: ${isThermal ? 'always' : 'auto'} !important;
                        page-break-inside: avoid !important;
                    }
                    /* Force images and colors */
                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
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
                                .map(f => item[f as keyof typeof item] ? String(item[f as keyof typeof item]) : '')
                                .join(config.separator || '|');

                            const displayFields = config.displayFields;
                            const hasProductName = displayFields.includes('product_name');
                            const hasLotNo = displayFields.includes('lot_no');

                            let productName = '';
                            if (hasProductName) {
                                productName = item.product_name ? String(item.product_name) : '';
                                productName = productName.replace(/\s*[-–—]\s*$/, '');
                            }

                            return (
                                <div
                                    key={`${item.id}-${rowIdx}-${idx}`}
                                    style={{
                                        width: `${labelWidth}mm`,
                                        height: `${labelHeight}mm`,
                                        border: '1px solid #ccc',
                                        paddingLeft: '2mm',
                                        paddingRight: '2mm',
                                        paddingTop: `${2 + config.marginTop}mm`,
                                        paddingBottom: `${2 + config.marginBottom}mm`,
                                        boxSizing: 'border-box',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'start',
                                        overflow: 'hidden',
                                        position: 'relative',
                                        backgroundColor: 'white'
                                    }}
                                    className="print-item"
                                >
                                    <div className="flex-none flex items-center justify-center w-full" style={{ marginBottom: '3mm' }}>
                                        <QRCodeSVG
                                            value={qrValue || 'NA'}
                                            size={120}
                                            style={{ width: '28mm', height: '28mm' }}
                                            level="M"
                                            includeMargin={false}
                                        />
                                    </div>

                                    <div className="flex flex-col w-full items-center text-center">
                                        {hasProductName && (
                                            <div className="font-bold text-[11px] leading-tight line-clamp-2 break-words w-full" style={{ color: 'black' }}>
                                                {productName}
                                            </div>
                                        )}
                                        {hasLotNo && (
                                            <div className="font-bold text-[10px] leading-tight mt-[1px] w-full" style={{ color: 'black' }}>
                                                {item.lot_no}
                                            </div>
                                        )}
                                        {displayFields.map(field => {
                                            if (field === 'product_name' || field === 'lot_no') return null;
                                            const val = item[field];
                                            if (!val) return null;
                                            return (
                                                <div key={field} className="text-[9px] leading-tight w-full truncate" style={{ color: 'black' }}>
                                                    {val}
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
