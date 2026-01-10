import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Product, QRConfig } from '@/types/printing';

interface SingleLabelPreviewProps {
    product: Product;
    config: QRConfig;
}

export const SingleLabelPreview = ({ product, config }: SingleLabelPreviewProps) => {
    const [qrDataUrl, setQrDataUrl] = useState<string>('');

    useEffect(() => {
        const generateQR = async () => {
            if (!product) return;
            try {
                const qrData = (config.contentFields || ['sku', 'lot_no'])
                    .map(f => product[f as keyof Product] ? String(product[f as keyof Product]) : '')
                    .join(config.separator);

                const url = await QRCode.toDataURL(qrData, {
                    margin: 0,
                    width: 200,
                    errorCorrectionLevel: 'M'
                });
                setQrDataUrl(url);
            } catch (err) {
                console.error("QR Generation failed", err);
            }
        };
        generateQR();
    }, [product, config]);

    if (!product) return null;

    // Calculate dimensions
    const labelWidthMm = config.labelWidth || 50;
    const labelHeightMm = config.labelHeight || 50;

    // Convert mm to pixels (approx 3.78 px per mm for screen, but for print we use mm units)
    // We'll use mm for the container to match physical size

    const hasProductName = config.displayFields?.includes('product_name');
    const hasLotNo = config.displayFields?.includes('lot_no');

    return (
        <div
            className="print-label-container flex flex-col items-center justify-start bg-white text-black overflow-hidden relative mx-auto border border-gray-200 shadow-sm print:shadow-none print:border-none"
            style={{
                width: `${labelWidthMm}mm`,
                height: `${labelHeightMm}mm`,
                paddingTop: `${config.marginTop}mm`,
                paddingBottom: `${config.marginBottom}mm`,
                boxSizing: 'border-box'
            }}
        >
            {/* QR Code */}
            {qrDataUrl && (
                <img
                    src={qrDataUrl}
                    alt="QR"
                    style={{
                        width: '70%',
                        height: 'auto',
                        aspectRatio: '1/1',
                        objectFit: 'contain',
                        marginBottom: '2px'
                    }}
                />
            )}

            {/* Content Text */}
            <div className="text-center w-full px-1" style={{ fontSize: '10px', lineHeight: '1.2' }}>
                {hasProductName && (
                    <div className="font-bold line-clamp-2 w-full break-words leading-tight mb-0.5">
                        {product.product_name?.replace(/\s*-\s*$/, '')}
                    </div>
                )}
                {hasLotNo && product.lot_no && (
                    <div className="font-mono font-bold text-[11px] mt-0.5">
                        {product.lot_no}
                    </div>
                )}
            </div>

            <style>{`
                @media print {
                    @page {
                        size: ${config.paperWidth} auto;
                        margin: 0;
                    }
                    body * {
                        visibility: hidden;
                    }
                    .print-label-container, .print-label-container * {
                        visibility: visible;
                    }
                    .print-label-container {
                        position: absolute;
                        left: 50%;
                        top: 0;
                        transform: translateX(-50%);
                        margin: 0;
                        box-shadow: none !important;
                        border: none !important;
                    }
                }
            `}</style>
        </div>
    );
};
