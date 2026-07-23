import { BasicAsset } from "./BasicAssetsManager";

export const handlePrintLabels = (
  assetsToPrint: BasicAsset[],
  printQuantities: Record<string, number>,
  toast: any,
) => {
  if (assetsToPrint.length === 0) return;

  // Expand assets based on quantities
  const expandedAssets: BasicAsset[] = [];
  assetsToPrint.forEach((asset) => {
    const qty = printQuantities[asset.id] || 1;
    for (let i = 0; i < qty; i++) {
      expandedAssets.push(asset);
    }
  });

  // Open a new window for printing
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    toast({
      title: "Lỗi",
      description: "Vui lòng cho phép trình duyệt mở popup để in.",
      variant: "destructive",
    });
    return;
  }

  const savedConfig = localStorage.getItem("asset_label_config");
  const config = savedConfig
    ? JSON.parse(savedConfig)
    : {
        width: 50,
        height: 50,
        labelsPerRow: 1,
        horizontalGap: 0,
        verticalGap: 0,
        paperWidth: 50,
        printMode: "roll",
        pageMargin: 10,
        pageType: "A4",
        companyName: "BOD REPORTING SYSTEM",
        fontSize: 8,
      };

  const isSheet = config.printMode === "sheet";
  const pageWidth = isSheet
    ? config.pageType === "A5"
      ? 148
      : 210
    : config.paperWidth || config.width * config.labelsPerRow;
  const pageHeight = isSheet ? (config.pageType === "A5" ? 210 : 297) : "auto";

  printWindow.document.write(`
    <html>
      <head>
        <title>In Tem Tài Sản - ${isSheet ? "Chế độ Tờ in" : "Chế độ Cuộn"}</title>
        <style>
          @page { 
            margin: 0; 
            size: ${pageWidth}mm ${isSheet ? pageHeight + "mm" : "auto"};
          }
          body { 
            margin: 0; 
            padding: 0; 
            font-family: sans-serif; 
            background: ${isSheet ? "#f0f0f0" : "#fff"}; 
          }
          .print-grid { 
            display: grid; 
            grid-template-columns: repeat(${isSheet ? "auto-fill" : config.labelsPerRow || 1}, ${config.width || 50}mm); 
            gap: ${config.verticalGap || 0}mm ${config.horizontalGap || 0}mm;
            justify-content: ${isSheet ? "center" : "start"};
            width: ${pageWidth}mm;
            padding: ${isSheet ? (config.pageMargin || 0) + "mm" : "0"};
            margin: ${isSheet ? "20px auto" : "0"};
            background: #fff;
            min-height: ${isSheet ? pageHeight + "mm" : "auto"};
            box-sizing: border-box;
          }
          @media print {
            .no-print { display: none; }
            body { background: none; }
            .print-grid { margin: 0; border: none; box-shadow: none; }
          }
          .label-wrapper {
            width: ${config.width || 50}mm;
            height: ${config.height || 50}mm;
            padding: 0;
            margin: 0;
            page-break-inside: avoid;
            overflow: hidden;
            box-sizing: border-box;
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="padding: 20px; background: #fdfdfd; border-bottom: 2px solid #000; display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 100; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
          <div style="display: flex; flex-direction: column; gap: 4px;">
             <div style="display: flex; items-center; gap: 8px;">
               <span style="background: #000; color: #fff; px: 8px; py: 2px; border-radius: 4px; font-size: 10px; font-weight: bold; padding: 2px 6px;">
                  ${isSheet ? "PAGE MODE" : "ROLL MODE"}
               </span>
               <p style="margin: 0; font-weight: bold; font-size: 18px;">${isSheet ? "Máy in Văn phòng (Tờ A4/A5)" : "Máy in Tem (Cuộn Barcode)"}</p>
             </div>
             <p style="margin: 0; font-size: 12px; color: #666;">
                Khổ giấy: ${pageWidth}x${pageHeight}mm | Lề: ${config.pageMargin}mm | Tem: ${config.width}x${config.height}mm
             </p>
          </div>
          <div style="display: flex; gap: 15px; align-items: center;">
            <div style="text-align: right;">
               <span style="display: block; font-size: 11px; color: #999; text-transform: uppercase; font-weight: bold;">Tổng số lượng bản in</span>
               <span style="font-size: 20px; font-weight: 900;">${expandedAssets.length} <small style="font-size: 12px; opacity: 0.5;">TEM</small></span>
            </div>
            <button onclick="window.print()" style="padding: 14px 32px; background: #000; color: #fff; border: none; border-radius: 10px; cursor: pointer; font-weight: 900; box-shadow: 0 10px 20px rgba(0,0,0,0.15); transition: all 0.25s;"> BẮT ĐẦU IN </button>
          </div>
        </div>
        <div id="labels-container" class="print-grid">
          <!-- Labels will be injected here -->
        </div>
      </body>
    </html>
  `);

  const container = printWindow.document.getElementById("labels-container");
  if (container) {
    expandedAssets.forEach((asset) => {
      const wrapper = printWindow.document.createElement("div");
      wrapper.className = "label-wrapper";

      wrapper.innerHTML = `
        <div style="width: 100%; height: 100%; padding: 2mm; box-sizing: border-box; display: flex; flex-direction: column; border: 0.05mm solid #eee;">
          <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 0.3mm solid #000; padding-bottom: 1mm; margin-bottom: 1.5mm;">
             <div style="font-size: 7pt; font-weight: 900; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${config.companyName || "COMPANY"}</div>
          </div>
          <div style="display: flex; flex-grow: 1; gap: 2.5mm; overflow: hidden;">
            <div style="width: 38%; display: flex; align-items: center; justify-content: center; background: #fff; border: 0.1mm solid #f0f0f0;">
              <div style="width: 100%; aspect-ratio: 1/1; background: #eee; display: flex; align-items: center; justify-content: center; font-size: 6pt; color: #999;">QR CODE</div>
            </div>
            <div style="flex-grow: 1; font-size: ${config.fontSize || 8}pt; line-height: 1.25; color: #000;">
              <div style="font-weight: 900; border-bottom: 0.2mm solid #f0f0f0; margin-bottom: 1.5mm; font-size: ${Math.max(6, config.fontSize - 1)}pt; height: 2.8em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">${asset.asset_name || ""}</div>
              <div style="margin-bottom: 0.5mm;"><span style="opacity: 0.6; font-size: 0.85em;">Mã:</span> <b style="letter-spacing: 0.02em;">${asset.label_asset_code || asset.asset_code || ""}</b></div>
              ${asset.department ? `<div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><span style="opacity: 0.6; font-size: 0.85em;">B.Phận:</span> ${asset.department}</div>` : ""}
              ${asset.location ? `<div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><span style="opacity: 0.6; font-size: 0.85em;">Vị trí:</span> ${asset.location}</div>` : ""}
            </div>
          </div>
        </div>
      `;
      container.appendChild(wrapper);
    });
  }
};
