
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { LabelPreview } from './LabelPreview';

interface AssetPrintPortalProps {
    assets: any[];
    config: any;
}

/**
 * 🖨️ AssetPrintPortal
 * Uses React Portal to render print content at the document root.
 * This bypasses Dialog/Overlay CSS constraints (fixed, overflow-hidden)
 * ensuring reliable multi-page / roll-mode printing.
 */
export const AssetPrintPortal: React.FC<AssetPrintPortalProps> = ({ assets, config }) => {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        return () => setMounted(false);
    }, []);

    if (!mounted || assets.length === 0) return null;

    // Helper to group assets into rows for multi-column layout
    const groupAssetsIntoRows = (items: any[], itemsPerRow: number) => {
        const rows = [];
        const itemsPerRowVal = Math.max(1, Number(itemsPerRow) || 1);
        for (let i = 0; i < items.length; i += itemsPerRowVal) {
            rows.push(items.slice(i, i + itemsPerRowVal));
        }
        return rows;
    };

    const itemsPerRow = config.printMode === 'roll' ? (Number(config.labelsPerRow) || 1) : 1;
    const assetRows = config.printMode === 'roll' ? groupAssetsIntoRows(assets, itemsPerRow) : [assets];
    
    // Calculate page dimensions to prevent overflow-induced breaks
    const pageW = Number(config.paperWidth) || Number(config.width) || 50;
    const labelH = Number(config.height) || 50;
    const gapY = Number(config.verticalGap) || 0;
    const rowH = labelH + gapY;

    const content = (
        <div id="asset-print-portal" className="hidden print:block bg-white" style={{ width: '100%' }}>
            <style>{`
                @media print {
                    @page {
                        size: ${config.printMode === 'roll' ? `${pageW}mm ${rowH}mm` : config.pageType};
                        margin: 0;
                    }
                    
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        visibility: hidden !important;
                    }

                    #asset-print-portal, #asset-print-portal * {
                        visibility: visible !important;
                        box-sizing: border-box !important;
                    }

                    #asset-print-portal {
                        display: block !important;
                        position: absolute !important;
                        top: 0 !important;
                        left: 0 !important;
                        width: ${pageW}mm !important;
                        background: white !important;
                    }

                    .print-row {
                        page-break-after: always !important;
                        break-after: page !important;
                        display: flex !important;
                        flex-direction: row !important;
                        flex-wrap: nowrap !important;
                        width: ${pageW}mm !important;
                        height: ${rowH}mm !important;
                        gap: ${config.horizontalGap || 0}mm !important;
                        overflow: hidden !important;
                        padding-bottom: ${gapY}mm !important;
                    }

                    .print-item-wrapper {
                        display: flex !important;
                        justify-content: center !important;
                        align-items: center !important;
                        width: ${config.width}mm !important;
                        height: ${labelH}mm !important;
                        flex-shrink: 0 !important;
                    }

                    /* Sheet grid mode support */
                    ${config.printMode === 'sheet' ? `
                        #asset-print-portal-grid {
                            display: grid !important;
                            grid-template-columns: repeat(${config.labelsPerRow}, ${config.width}mm) !important;
                            gap: ${config.verticalGap}mm ${config.horizontalGap}mm !important;
                            padding: ${config.pageMargin}mm !important;
                            width: 100% !important;
                        }
                        .print-item-wrapper {
                            page-break-after: auto !important;
                            break-after: auto !important;
                            width: ${config.width}mm !important;
                            height: ${config.height}mm !important;
                        }
                        .print-row {
                            page-break-after: auto !important;
                            break-after: auto !important;
                            display: contents !important;
                        }
                    ` : ''}
                }
            `}</style>

            <div id="asset-print-portal-grid" className={config.printMode === 'roll' ? 'flex flex-col' : ''}>
                {config.printMode === 'roll' ? (
                    assetRows.map((row, rowIdx) => (
                        <div key={`row-${rowIdx}`} className="print-row">
                            {row.map((asset, idx) => (
                                <div key={`${asset.id}-${idx}`} className="print-item-wrapper">
                                    <LabelPreview 
                                        width={config.width}
                                        height={config.height}
                                        data={{
                                            ...asset,
                                            employee_name: asset.employees?.full_name || asset.employee_name
                                        }}
                                        config={config}
                                    />
                                </div>
                            ))}
                        </div>
                    ))
                ) : (
                    assets.map((asset, idx) => (
                        <div key={`${asset.id}-${idx}`} className="print-item-wrapper">
                            <LabelPreview 
                                width={config.width}
                                height={config.height}
                                data={{
                                    ...asset,
                                    employee_name: asset.employees?.full_name || asset.employee_name
                                }}
                                config={config}
                            />
                        </div>
                    ))
                )}
            </div>
        </div>
    );

    return createPortal(content, document.body);
};
