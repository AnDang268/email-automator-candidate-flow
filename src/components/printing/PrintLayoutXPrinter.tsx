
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

    // If paperWidth is 'A4', we typically don't set a hard @page size, letting browser handle it.
    // Or we set it to A4.
    // Ideally, for thermal, we need @page size for correct cutting.
    // For A4, we might want 'auto'.
    const isThermal = config.paperWidth !== 'A4' && config.paperWidth !== 'auto';
    const containerWidth = config.paperWidth === 'A4' ? '210mm' : config.paperWidth;

    return (
        <div id="print-area" className="hidden print:block absolute inset-0 bg-white z-[99999]" style={{ width: '100%', minHeight: '100vh', left: 0, top: 0 }}>
            {isThermal && (
                <style>{`
                    @media print {
                        @page {
                            size: ${config.paperWidth} auto;
                            margin: 0;
                        }
                        body * {
                            visibility: hidden;
                        }
                        #print-area, #print-area * {
                            visibility: visible;
                        }
                        #print-area {
                            position: absolute;
                            left: 0;
                            top: 0;
                            width: 100%;
                        }
                    }
                `}</style>
            )}
            {!isThermal && (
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
                            position: absolute;
                            left: 0;
                            top: 0;
                            width: 100%;
                        }
                    }
                `}</style>
            )}

            {/* Container */}
            <div className="flex flex-wrap content-start" style={{ width: containerWidth === 'A4' ? '100%' : containerWidth }}>
                {itemsToPrint.map((item, idx) => {
                    // Build QR Value as JSON object containing only selected fields
                    const qrDataObject: Record<string, any> = {};
                    (config.contentFields || ['sku', 'lot_no']).forEach(f => {
                        if (item[f as keyof typeof item]) {
                            qrDataObject[f] = item[f as keyof typeof item];
                        }
                    });
                    const qrValue = JSON.stringify(qrDataObject);

                    // Logic to separate fields like in BulkQrPrintingPage
                    const displayFields = config.displayFields;
                    const hasProductName = displayFields.includes('product_name');
                    const hasLotNo = displayFields.includes('lot_no');

                    let productName = '';
                    if (hasProductName) {
                        productName = item.product_name ? String(item.product_name) : '';
                        productName = productName.replace(/\s*[-–—]\s*$/, ''); // Clean trailing dash
                    }

                    // Padding logic
                    const paddingTop = `${2 + config.marginTop}mm`;
                    const paddingBottom = `${2 + config.marginBottom}mm`;

                    return (
                        <div
                            key={`${item.id}-${idx}`}
                            style={{
                                width: '50mm',
                                height: `${config.labelHeight}mm`,
                                border: '1px dotted #ccc',
                                paddingLeft: '2mm',
                                paddingRight: '2mm',
                                paddingTop,
                                paddingBottom,
                                boxSizing: 'border-box',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'start', // Align start to stack from top
                                pageBreakInside: 'avoid',
                                overflow: 'hidden',
                                position: 'relative'
                            }}
                            className="print-item"
                        >
                            {/* QR Area: Centered */}
                            <div className="flex-none flex items-center justify-center w-full" style={{ marginBottom: '3mm' }}>
                                <QRCodeSVG
                                    value={qrValue}
                                    size={120}
                                    style={{ width: '28mm', height: '28mm' }} // Slightly smaller to fit text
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
        </div>
    );
};
