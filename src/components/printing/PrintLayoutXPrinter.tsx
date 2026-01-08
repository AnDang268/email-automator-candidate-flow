
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface PrintLayoutXPrinterProps {
    products: any[]; // List of products to print
}

export const PrintLayoutXPrinter: React.FC<PrintLayoutXPrinterProps> = ({ products }) => {
    // We need to flatten the products based on 'print_qty'
    // But typically the user selects a list and we print them.
    // Assuming 'products' here is a list where each item has 'qty_to_print' appended in the parent.

    // We need to render a list of 50x50mm items. 
    // XPrinter 2-column usually acts as a single continuous roll. 
    // The browser sees width ~100mm.
    // CSS Column or Flex wrap is best.

    const itemsToPrint = products.flatMap(p =>
        Array(p.print_qty || 1).fill(p)
    );

    return (
        <div className="hidden print:block absolute inset-0 bg-white z-[99999]" style={{ width: '100%', minHeight: '100vh', left: 0, top: 0 }}>
            <style>{`
                @media print {
                    @page {
                        size: 105mm auto; /* Approx width for 2-col 50mm */
                        margin: 0;
                    }
                    body {
                        margin: 0;
                        padding: 0;
                    }
                }
            `}</style>

            <div className="flex flex-wrap content-start" style={{ width: '102mm' }}> {/* slightly wider to fit 2 */}
                {itemsToPrint.map((item, idx) => (
                    <div
                        key={`${item.id}-${idx}`}
                        style={{
                            width: '50mm',
                            height: '50mm',
                            border: '1px dotted #ccc', // Only for visualization in dev, maybe remove in prod if needed, but usually invisible on thermal
                            padding: '2mm',
                            boxSizing: 'border-box',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            pageBreakInside: 'avoid',
                            overflow: 'hidden'
                        }}
                        className="print-item"
                    >
                        {/* QR Area: 35x35mm centered */}
                        <div style={{ width: '35mm', height: '35mm', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <QRCodeSVG
                                value={`${item.sku || ''}|${item.lot_no || ''}`}
                                size={120} // approx 35mm
                                level="M"
                            />
                        </div>

                        {/* Product Name at bottom */}
                        <div className="text-center font-bold text-xs leading-tight w-full line-clamp-2" style={{ maxHeight: '12mm', overflow: 'hidden' }}>
                            {item.product_name}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
