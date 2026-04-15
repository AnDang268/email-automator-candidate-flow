
import React from 'react';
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
        verticalGap: qrConfig?.verticalGap ?? 0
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

    return (
        <div id="print-area" className="hidden print:block bg-white" style={{ width: '100%' }}>
            <style>{`
                @media print {
                    @page {
                        size: ${isA4 ? 'A4' : `${paperWidthStr} ${labelHeight + vGap}mm`};
                        margin: 0;
                    }
                    body {
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    /* Hide everything else */
                    body > * {
                        visibility: hidden !important;
                    }
                    /* Show print area and ALL its parents and children */
                    #print-area, #print-area *, 
                    #print-area-parent, 
                    [data-print-root], 
                    .print-container {
                        visibility: visible !important;
                    }

                    /* Specifically target the print area to be at the top */
                    #print-area {
                        position: fixed !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: ${containerWidth} !important;
                        display: block !important;
                        z-index: 99999 !important;
                    }

                    .print-row {
                        display: flex !important;
                        flex-direction: row !important;
                        width: 100% !important;
                        height: ${labelHeight}mm !important;
                        column-gap: ${hGap}mm !important;
                        margin-bottom: ${vGap}mm !important;
                        page-break-after: ${isThermal ? 'always' : 'auto'} !important;
                        page-break-inside: avoid !important;
                    }
                }
            `}</style>

            {/* Container */}
            <div className="flex flex-col" style={{ width: containerWidth }}>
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
                                        border: '1px dotted #eee',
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
                                        />
                                    </div>

                                    <div className="flex flex-col w-full items-center text-center">
                                        {hasProductName && (
                                            <div className="font-bold text-[11px] leading-tight line-clamp-2 break-words w-full">
                                                {productName}
                                            </div>
                                        )}
                                        {hasLotNo && (
                                            <div className="font-bold text-[10px] leading-tight mt-[1px] w-full">
                                                {item.lot_no}
                                            </div>
                                        )}
                                        {displayFields.map(field => {
                                            if (field === 'product_name' || field === 'lot_no') return null;
                                            const val = item[field];
                                            if (!val) return null;
                                            return (
                                                <div key={field} className="text-[9px] leading-tight w-full truncate">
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
};
