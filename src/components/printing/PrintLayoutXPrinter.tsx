
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface PrintLayoutXPrinterProps {
    products: any[]; // List of products to print
    qrConfig?: {
        contentFields: string[];
        displayFields: string[]; // Fields to show below QR
        separator: string;
        marginTop: number;
        marginBottom: number;
        labelHeight: number; // default 50
        paperWidth?: string; // '105mm', 'A4', etc.
    };
}

export const PrintLayoutXPrinter: React.FC<PrintLayoutXPrinterProps> = ({ products, qrConfig }) => {
    // Default config
    const config = {
        contentFields: qrConfig?.contentFields || ['sku', 'lot_no'],
        displayFields: qrConfig?.displayFields || ['product_name'],
        separator: qrConfig?.separator || '|',
        marginTop: qrConfig?.marginTop !== undefined ? qrConfig.marginTop : 0,
        marginBottom: qrConfig?.marginBottom !== undefined ? qrConfig.marginBottom : 0,
        labelHeight: qrConfig?.labelHeight || 50,
        paperWidth: qrConfig?.paperWidth || '105mm'
    };

    const itemsToPrint = products.flatMap(p =>
        Array(p.print_qty || 1).fill(p)
    );

    // Dynamic layout calculation
    const labelWidth = qrConfig?.labelWidth || 50;
    const labelHeight = qrConfig?.labelHeight || 50;
    const hGap = qrConfig?.horizontalGap ?? 0;
    const vGap = qrConfig?.verticalGap ?? 0;
    const paperWidthStr = config.paperWidth;
    
    let pWidthNum = 105;
    if (paperWidthStr.endsWith('mm')) {
        pWidthNum = parseFloat(paperWidthStr);
    } else if (paperWidthStr === 'A4') {
        pWidthNum = 210;
    } else if (paperWidthStr === 'auto') {
        pWidthNum = 100;
    }

    // Formula: (PaperWidth + Gap) / (LabelWidth + Gap)
    const itemsPerRow = Math.floor((pWidthNum + hGap) / (labelWidth + hGap)) || 1;

    // Group items into rows based on calculated itemsPerRow
    const rows: any[][] = [];
    for (let i = 0; i < itemsToPrint.length; i += itemsPerRow) {
        rows.push(itemsToPrint.slice(i, i + itemsPerRow));
    }

    const isA4 = paperWidthStr === 'A4';
    const isThermal = !isA4 && paperWidthStr !== 'auto';
    const containerWidth = isA4 ? '210mm' : (paperWidthStr === 'auto' ? '100mm' : paperWidthStr);

    return (
        <div id="print-area" className="hidden print:block bg-white" style={{ width: '100%', minHeight: '100vh' }}>
            {isThermal && (
                <style>{`
                    @media print {
                        @page {
                            size: ${paperWidthStr} ${labelHeight + vGap}mm;
                            margin: 0;
                        }
                        body {
                            margin: 0;
                        }
                        body * {
                            visibility: hidden;
                        }
                        #print-area, #print-area * {
                            visibility: visible;
                        }
                        #print-area {
                            position: static;
                            width: ${containerWidth};
                        }
                        .print-row {
                            page-break-after: always;
                            page-break-inside: avoid;
                            display: flex !important;
                            flex-direction: row !important;
                            column-gap: ${hGap}mm;
                            margin-bottom: ${vGap}mm;
                        }
                    }
                `}</style>
            )}
            {isA4 && (
                <style>{`
                    @media print {
                        @page {
                            size: A4;
                            margin: 5mm;
                        }
                        body * {
                            visibility: hidden;
                        }
                        #print-area, #print-area * {
                            visibility: visible;
                        }
                        #print-area {
                            position: static;
                            width: 100%;
                        }
                        .print-row {
                            display: flex;
                            flex-direction: row;
                            page-break-inside: avoid;
                            column-gap: ${hGap}mm;
                            margin-bottom: ${vGap}mm;
                        }
                    }
                `}</style>
            )}

            {/* Container */}
            <div className="flex flex-col" style={{ width: containerWidth }}>
                {rows.map((row, rowIdx) => (
                    <div 
                        key={`row-${rowIdx}`} 
                        className="print-row"
                        style={{ 
                            width: '100%', 
                            height: isThermal ? `${labelHeight}mm` : 'auto',
                            boxSizing: 'border-box',
                            display: 'flex',
                            flexDirection: 'row',
                            columnGap: `${hGap}mm`,
                            marginBottom: isA4 ? `${vGap}mm` : '0' // for thermal, @page handles row height
                        }}
                    >
                        {row.map((item, idx) => {
                            // Build QR Value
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

                            const paddingTop = `${2 + config.marginTop}mm`;
                            const paddingBottom = `${2 + config.marginBottom}mm`;

                            return (
                                <div
                                    key={`${item.id}-${rowIdx}-${idx}`}
                                    style={{
                                        width: `${labelWidth}mm`,
                                        height: `${labelHeight}mm`,
                                        border: '1px dotted #eee',
                                        paddingLeft: '2mm',
                                        paddingRight: '2mm',
                                        paddingTop,
                                        paddingBottom,
                                        boxSizing: 'border-box',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'start',
                                        overflow: 'hidden',
                                        position: 'relative'
                                    }}
                                    className="print-item"
                                >
                                    {/* QR Area */}
                                    <div className="flex-none flex items-center justify-center w-full" style={{ marginBottom: '3mm' }}>
                                        <QRCodeSVG
                                            value={qrValue}
                                            size={120}
                                            style={{ width: '28mm', height: '28mm' }}
                                            level="M"
                                        />
                                    </div>

                                    {/* Text Area */}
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
