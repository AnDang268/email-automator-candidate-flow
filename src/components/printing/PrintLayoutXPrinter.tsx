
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
                    // Build QR Value
                    const qrValue = config.contentFields.map(field => item[field] || '').join(config.separator);

                    // Build Display Text
                    // Join multiple fields with space or newline? Space is safer for auto-wrap.
                    const displayText = config.displayFields.map(field => item[field]).filter(Boolean).join(' - ');

                    // Padding logic
                    const paddingTop = `${2 + config.marginTop}mm`;
                    const paddingBottom = `${2 + config.marginBottom}mm`;

                    return (
                        <div
                            key={`${item.id}-${idx}`}
                            style={{
                                width: '50mm',
                                height: `${config.labelHeight}mm`,
                                border: '1px dotted #ccc', // Dev only, maybe make transparent or configurable
                                paddingLeft: '2mm',
                                paddingRight: '2mm',
                                paddingTop,
                                paddingBottom,
                                boxSizing: 'border-box',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                pageBreakInside: 'avoid',
                                overflow: 'hidden',
                                position: 'relative'
                            }}
                            className="print-item"
                        >
                            {/* QR Area: Centered, occupying available space */}
                            <div className="flex-1 flex items-center justify-center w-full" style={{ minHeight: 0 }}>
                                <QRCodeSVG
                                    value={qrValue}
                                    size={120} // Just a base size, SVG scales but we control container
                                    style={{ width: '30mm', height: '30mm' }} // Fixed visual size for consistency
                                    level="M"
                                />
                            </div>

                            {/* Display Text at bottom - Fixed Height to prevent shift */}
                            <div
                                className="text-center font-bold text-xs leading-tight w-full flex items-center justify-center"
                                style={{
                                    height: '12mm',
                                    overflow: 'hidden',
                                    marginTop: '1mm'
                                }}
                            >
                                <span className="line-clamp-3">
                                    {displayText}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
