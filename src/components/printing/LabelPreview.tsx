
import React, { useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import JsBarcode from 'jsbarcode';

interface LabelPreviewProps {
    width?: number; // mm, default 50
    height?: number; // mm, default 50
    data: {
        asset_name?: string;
        label_asset_code?: string;
        asset_code?: string;
        department?: string;
        employee_name?: string;
        serial_number?: string;
        purchase_date?: string;
        location?: string;
        [key: string]: any;
    };
    config: {
        layout: 'layout_a' | 'standard';
        showLogo: boolean;
        logoUrl?: string; // Optional custom logo
        companyName?: string;
        primaryColor?: string;
        fontSize: number;
        qrFields: string[];
        showBarcode: boolean;
        barcodeField: string;
        [key: string]: any;
    };
}

export const LabelPreview = React.memo<LabelPreviewProps>(({ 
    width = 50, 
    height = 50, 
    data, 
    config 
}) => {
    const barcodeRef = useRef<SVGSVGElement>(null);

    const formatDate = (val: any) => {
        if (!val) return "";
        if (val instanceof Date) {
            return `${String(val.getDate()).padStart(2, '0')}/${String(val.getMonth() + 1).padStart(2, '0')}/${val.getFullYear()}`;
        }
        const s = String(val).trim();
        if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s;
        const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (isoMatch) {
            return `${isoMatch[3].padStart(2, '0')}/${isoMatch[2].padStart(2, '0')}/${isoMatch[1]}`;
        }
        return s;
    };

    // Construct QR content based on mode
    const getQrContent = () => {
        const mode = config.qrMode || 'url';
        
        if (mode === 'pure_id') {
            return data.label_asset_code || data.asset_code || 'EMPTY';
        }

        if (mode === 'json') {
            const jsonFields: any = {};
            config.qrFields.forEach(f => {
                jsonFields[f] = f.includes('date') ? formatDate(data[f]) : data[f];
            });
            return JSON.stringify(jsonFields);
        }

        if (mode === 'combined_text') {
            return config.qrFields
                .map(f => {
                    const val = f.includes('date') ? formatDate(data[f]) : data[f];
                    return val ? `${f.toUpperCase()}: ${val}` : null;
                })
                .filter(Boolean)
                .join('\n');
        }

        // Default: URL mode
        const pattern = config.qrUrlPattern || 'https://app.domain.com/assets/{{asset_id}}';
        let url = pattern;
        url = url.replace('{{asset_id}}', data.id || '');
        url = url.replace('{{asset_code}}', data.asset_code || '');
        url = url.replace('{{label_asset_code}}', data.label_asset_code || '');
        return url;
    };

    const qrContent = getQrContent();

    // Generate Barcode
    useEffect(() => {
        if (config.showBarcode && barcodeRef.current && data[config.barcodeField]) {
            try {
                JsBarcode(barcodeRef.current, String(data[config.barcodeField]), {
                    format: "CODE128",
                    width: 1,
                    height: 25,
                    displayValue: true,
                    fontSize: 10,
                    margin: 0
                });
            } catch (e) {
                console.error("Barcode generation failed", e);
            }
        }
    }, [config.showBarcode, config.barcodeField, data, config.layout]);

    // Convert mm to pixels (approx 3.78 px per mm)
    const mmToPx = 3.78;
    const paddingPx = 2 * mmToPx;

    const renderLayoutA = () => {
        return (
            <div className="flex flex-col h-full w-full">
                {/* Zone 1: Header - Tighter height */}
                <div className="flex items-center justify-between border-b pb-0.5 mb-0.5" style={{ borderBottomColor: (config.primaryColor || '#000') + '33' }}>
                    {config.showLogo && (
                        <div className="h-4 w-auto flex items-center overflow-hidden">
                            <img 
                                src={config.logoUrl || "https://placeholder.com/150x50?text=LOGO"} 
                                alt="Logo" 
                                className="h-full object-contain"
                            />
                        </div>
                    )}
                    <div 
                        className="font-black uppercase text-right leading-tight flex-grow ml-2"
                        style={{ fontSize: `${config.headerFontSize || 7}pt` }}
                    >
                        {config.companyName || "COMPANY NAME"}
                    </div>
                </div>

                {/* Zone 2: Middle - Detail info and QR */}
                <div className="flex flex-grow gap-2 items-stretch overflow-hidden">
                    {/* Left: Large QR */}
                    <div className="flex-shrink-0 flex items-center justify-center bg-zinc-50 rounded" style={{ width: `${config.qrSize || 35}%` }}>
                        <QRCodeSVG value={qrContent || 'EMPTY'} size={width * mmToPx * ((config.qrSize || 35) / 100)} level="M" />
                    </div>

                    {/* Right: Info fields */}
                    <div className="flex-grow flex flex-col justify-start min-w-0" style={{ fontSize: `${config.fontSize}pt`, lineHeight: 1.15 }}>
                        {config.showName !== false && (
                            <div className="font-bold text-[1.15em] border-b mb-1 leading-[1.2] py-0.5 break-words text-zinc-900">
                                {data.asset_name || "TÊN TÀI SẢN"}
                            </div>
                        )}
                        <div className="grid grid-cols-1 gap-0.5 mt-0.5">
                            {config.showCode !== false && (
                                <div className="break-words">
                                    <span className="opacity-40 uppercase text-[0.8em] font-normal">M:</span> <span className="font-bold">{data.label_asset_code || data.asset_code}</span>
                                </div>
                            )}
                            {(config.showDept !== false && (data.department_code || data.department)) && (
                                <div className="break-words">
                                    <span className="opacity-40 uppercase text-[0.8em] font-normal">BP:</span> {data.department_code || data.department}
                                </div>
                            )}
                            {(config.showUser !== false && data.employee_name) && (
                                <div className="break-words"><span className="opacity-40 uppercase text-[0.8em] font-normal">ND:</span> {data.employee_name}</div>
                            )}
                            {(config.showLocation !== false && data.location) && (
                                <div className="break-words"><span className="opacity-40 uppercase text-[0.8em] font-normal">VT:</span> {data.location}</div>
                            )}
                            {data.serial_number && <div className="text-[0.81em] break-words opacity-70 italic leading-tight mt-1"><span className="not-italic uppercase opacity-50 font-bold">SN:</span> {data.serial_number}</div>}
                        </div>
                    </div>
                </div>

                {/* Zone 3: Footer - Barcode */}
                {config.showBarcode && (
                    <div className="mt-1 pt-1 border-t flex items-center justify-center overflow-hidden" style={{ borderTopColor: config.primaryColor || '#eee' }}>
                        <svg ref={barcodeRef} className="max-w-full h-auto"></svg>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div
            className="label-preview border border-gray-300 bg-white overflow-hidden relative print:border-none"
            style={{
                width: `${width}mm`,
                height: `${height}mm`,
                padding: '2mm',
                pageBreakInside: 'avoid',
                boxSizing: 'border-box'
            }}
        >
            {config.layout === 'layout_a' ? renderLayoutA() : (
                <div className="flex h-full gap-2 items-center justify-center italic text-zinc-400">
                    Standard Layout Under Construction
                </div>
            )}

            <style>{`
                @media print {
                    .label-preview {
                        border: none !important;
                        page-break-inside: avoid;
                        break-inside: avoid;
                    }
                }
            `}</style>
        </div>
    );
});
