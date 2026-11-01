import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import pptxgen from "pptxgenjs";
import JSZip from "jszip";
import { KTT_LOGO_BASE64 } from "./logoBase64";

// 1. PDF Export using html2canvas & jsPDF with Print-optimized margins, headers, footers & Logo
function removeAccents(str: string) {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/•/g, "-");
}

export function getExportDateStr(): string {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = String(d.getFullYear()).slice(-2);
  return `${day}${month}${year}`;
}

const PRINT_CSS = `
  .pdf-print-mode {
    width: 1920px !important;
    height: auto !important;
    max-height: none !important;
    overflow: visible !important;
    position: relative !important;
    background-color: #ffffff !important;
  }
  .pdf-print-mode [class*="overflow-y-auto"], 
  .pdf-print-mode [class*="overflow-x-auto"], 
  .pdf-print-mode [class*="overflow-auto"], 
  .pdf-print-mode .overflow-y-auto, 
  .pdf-print-mode .overflow-x-auto, 
  .pdf-print-mode .overflow-auto {
    max-height: none !important;
    height: auto !important;
    overflow: visible !important;
  }
  .pdf-print-mode .truncate, 
  .pdf-print-mode [class*="truncate"] {
    overflow: visible !important;
    text-overflow: clip !important;
    white-space: normal !important;
    word-break: break-word !important;
  }
  .pdf-print-mode .line-clamp-1, 
  .pdf-print-mode .line-clamp-2, 
  .pdf-print-mode .line-clamp-3, 
  .pdf-print-mode [class*="line-clamp-"] {
    display: block !important;
    -webkit-line-clamp: unset !important;
    -webkit-box-orient: unset !important;
    overflow: visible !important;
    max-height: none !important;
  }

  /* Lock in crisp desktop grid multi-column layouts across all dashboard sections */
  .pdf-print-mode .grid {
    display: grid !important;
  }
  .pdf-print-mode [class*="lg:grid-cols-12"] {
    grid-template-columns: repeat(12, minmax(0, 1fr)) !important;
  }
  .pdf-print-mode [class*="lg:col-span-5"] {
    grid-column: span 5 / span 5 !important;
  }
  .pdf-print-mode [class*="lg:col-span-7"] {
    grid-column: span 7 / span 7 !important;
  }
  .pdf-print-mode [class*="md:grid-cols-3"],
  .pdf-print-mode [class*="lg:grid-cols-3"],
  .pdf-print-mode [class*="xl:grid-cols-3"] {
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  }
  .pdf-print-mode [class*="md:grid-cols-2"],
  .pdf-print-mode [class*="sm:grid-cols-2"] {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
  .pdf-print-mode [class*="lg:grid-cols-4"],
  .pdf-print-mode [class*="xl:grid-cols-4"],
  .pdf-print-mode [class*="md:grid-cols-4"] {
    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  }
  .pdf-print-mode [class*="xl:grid-cols-5"] {
    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
  }
  .pdf-print-mode [class*="xl:col-span-2"] {
    grid-column: span 2 / span 2 !important;
  }
  .pdf-print-mode [class*="xl:col-span-3"] {
    grid-column: span 3 / span 3 !important;
  }

  /* Ensure hero banner has proper contrast in PDF mode */
  .pdf-print-mode .insights-white-text {
    color: var(--insights-text-white, #ffffff) !important;
  }
  .pdf-print-mode .insights-light-text {
    color: var(--insights-text-light, #f8fafc) !important;
  }
  .pdf-print-mode .insights-muted-text {
    color: var(--insights-text-muted, #cbd5e1) !important;
  }
  .pdf-print-mode .insights-dimmed-text {
    color: var(--insights-text-dimmed, #94a3b8) !important;
  }

  .pdf-print-mode body, 
  .pdf-print-mode p, 
  .pdf-print-mode span, 
  .pdf-print-mode div, 
  .pdf-print-mode h1, 
  .pdf-print-mode h2, 
  .pdf-print-mode h3, 
  .pdf-print-mode h4, 
  .pdf-print-mode table, 
  .pdf-print-mode td, 
  .pdf-print-mode th {
    line-height: 1.45 !important;
  }
  .pdf-print-mode button, 
  .pdf-print-mode input, 
  .pdf-print-mode select, 
  .pdf-print-mode svg.lucide-trash2, 
  .pdf-print-mode svg.lucide-plus, 
  .pdf-print-mode svg.lucide-download, 
  .pdf-print-mode svg.lucide-presentation, 
  .pdf-print-mode svg.lucide-pencil, 
  .pdf-print-mode svg.lucide-save, 
  .pdf-print-mode svg.lucide-refresh-cw, 
  .pdf-print-mode svg.lucide-help-circle, 
  .pdf-print-mode [class*="Slider"], 
  .pdf-print-mode .accent-accent, 
  .pdf-print-mode .sticky, 
  .pdf-print-mode [class*='FilterBar'], 
  .pdf-print-mode .print-hidden {
    display: none !important;
  }
  .pdf-print-mode .card-executive {
    box-shadow: none !important;
    border: 1px solid #e2e8f0 !important;
  }
  .pdf-print-mode .print-block {
    display: block !important;
  }
`;

function getSplitPoints(element: HTMLElement, pageHeightCssPx: number): number[] {
  const rect = element.getBoundingClientRect();
  const totalHeight = Math.max(
    element.scrollHeight,
    element.offsetHeight,
    Math.round(rect.height),
  );

  const selectors = [
    ".card",
    ".card-executive",
    ".grid > div",
    "tbody > tr",
    "tr",
    "section",
    '[class*="Card"]',
    ".mb-6",
    ".py-6",
    ".my-6",
    ".p-6",
    ".p-4",
    "h2",
    "h3",
    ".recharts-responsive-container",
  ];

  const candidates: { top: number; bottom: number; height: number }[] = [];

  selectors.forEach((selector) => {
    try {
      const elms = element.querySelectorAll(selector);
      elms.forEach((el) => {
        const r = el.getBoundingClientRect();
        const top = Math.round(r.top - rect.top);
        const bottom = Math.round(r.bottom - rect.top);
        const height = Math.round(r.height);

        if (
          top >= 0 &&
          bottom <= totalHeight &&
          height > 20 &&
          height < pageHeightCssPx * 0.95
        ) {
          candidates.push({ top, bottom, height });
        }
      });
    } catch (err) {}
  });

  candidates.sort((a, b) => a.top - b.top);

  const splitPoints: number[] = [0];
  let currentY = 0;

  while (currentY + pageHeightCssPx < totalHeight) {
    const targetY = currentY + pageHeightCssPx;
    let bestSplit = targetY;

    const crossingCandidates = candidates.filter(
      (c) => c.top < targetY && c.bottom > targetY,
    );

    if (crossingCandidates.length > 0) {
      const firstCrossing = crossingCandidates.reduce(
        (min, c) => (c.top < min.top ? c : min),
        crossingCandidates[0],
      );

      if (firstCrossing.top > currentY + 120) {
        bestSplit = firstCrossing.top - 4;
      } else {
        const fittingCandidates = candidates.filter(
          (c) => c.bottom <= targetY && c.bottom > currentY + 120,
        );
        if (fittingCandidates.length > 0) {
          const lastFitting = fittingCandidates.reduce(
            (max, c) => (c.bottom > max.bottom ? c : max),
            fittingCandidates[0],
          );
          bestSplit = lastFitting.bottom + 4;
        } else {
          bestSplit = targetY;
        }
      }
    } else {
      const fittingCandidates = candidates.filter(
        (c) => c.bottom <= targetY && c.bottom > targetY - 120,
      );
      if (fittingCandidates.length > 0) {
        const lastFitting = fittingCandidates.reduce(
          (max, c) => (c.bottom > max.bottom ? c : max),
          fittingCandidates[0],
        );
        bestSplit = lastFitting.bottom + 4;
      } else {
        bestSplit = targetY;
      }
    }

    if (bestSplit <= currentY + 50) {
      bestSplit = targetY;
    }

    splitPoints.push(bestSplit);
    currentY = bestSplit;
  }

  splitPoints.push(totalHeight);
  return splitPoints;
}

export async function exportToPdf(
  element: HTMLElement,
  filename: string,
  reportPeriod?: string,
  pageSize: string = "A4_LANDSCAPE",
) {
  const logoImg = new Image();
  logoImg.src = KTT_LOGO_BASE64;
  await new Promise((resolve) => {
    logoImg.onload = resolve;
    logoImg.onerror = resolve;
  });

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  await new Promise((resolve) => setTimeout(resolve, 300));

  const scrollContainer =
    document.querySelector(".sidebar-content-area") ||
    document.querySelector(".page-scroll-container");
  const originalScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;

  if (scrollContainer) {
    scrollContainer.scrollTop = 0;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  const tempStyle = document.createElement("style");
  tempStyle.id = `style-pdf-${Date.now()}`;
  tempStyle.innerHTML = PRINT_CSS;
  document.head.appendChild(tempStyle);

  element.classList.add("pdf-print-mode");

  const originalStyles: {
    el: any;
    className: string;
    styleOverflow: string;
    styleOverflowX: string;
  }[] = [];
  const overflowElms = element.querySelectorAll(
    ".overflow-x-auto, .overflow-y-auto, [class*='overflow-']",
  );
  overflowElms.forEach((el: any) => {
    originalStyles.push({
      el,
      className: el.className,
      styleOverflow: el.style.overflow,
      styleOverflowX: el.style.overflowX,
    });
    el.classList.remove(
      "overflow-x-auto",
      "overflow-y-auto",
      "overflow-auto",
      "overflow-hidden",
    );
    el.style.overflow = "visible";
    el.style.overflowX = "visible";
  });

  await new Promise((resolve) => setTimeout(resolve, 150));

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      windowWidth: 1920,
      onclone: (clonedDoc: Document, clonedEl: HTMLElement) => {
        clonedDoc.documentElement.style.width = "1920px";
        clonedDoc.body.style.width = "1920px";
        if (clonedEl) {
          clonedEl.style.width = "1920px";
        }
      },
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.95);

    let pdfFormat: any = "a4";
    let pdfOrientation: "portrait" | "landscape" = "landscape";
    let margin = 10;
    let headerHeight = 16;
    let footerHeight = 12;
    let forceSinglePage = false;
    let autoHeight = false;

    if (pageSize === "A4_PORTRAIT") {
      pdfFormat = "a4";
      pdfOrientation = "portrait";
    } else if (pageSize === "A3_PORTRAIT") {
      pdfFormat = "a3";
      pdfOrientation = "portrait";
      forceSinglePage = true;
    } else if (pageSize === "A3_LANDSCAPE") {
      pdfFormat = "a3";
      pdfOrientation = "landscape";
      forceSinglePage = false;
    } else if (pageSize === "A3_LANDSCAPE_FIT") {
      pdfFormat = "a3";
      pdfOrientation = "landscape";
      forceSinglePage = true;
    } else if (pageSize === "A2_PORTRAIT") {
      pdfFormat = "a2";
      pdfOrientation = "portrait";
      forceSinglePage = true;
    } else if (pageSize === "AUTO_FIT") {
      pdfFormat = "a3";
      pdfOrientation = "landscape";
      forceSinglePage = true;
      autoHeight = true;
    } else {
      pdfFormat = "a4";
      pdfOrientation = "landscape";
    }

    let pdf: jsPDF;
    let pageWidth: number;
    let pageHeight: number;
    let contentWidth: number;
    let contentHeight: number;
    let splitPoints: number[] = [];
    let totalPages = 1;

    pdf = new jsPDF(pdfOrientation, "mm", autoHeight ? "a3" : pdfFormat);
    pageWidth = pdf.internal.pageSize.getWidth();
    pageHeight = pdf.internal.pageSize.getHeight();
    contentWidth = pageWidth - margin * 2;
    contentHeight = pageHeight - headerHeight - footerHeight;

    const elementRect = element.getBoundingClientRect();
    const elementWidth = elementRect.width || 1920;
    const elementHeight = Math.max(
      element.scrollHeight,
      element.offsetHeight,
      Math.round(elementRect.height),
    );

    const mmPerCssPx = contentWidth / elementWidth;
    const pageHeightCssPx = contentHeight / mmPerCssPx;

    if (autoHeight) {
      const totalScaledHeight = elementHeight * mmPerCssPx;
      pageHeight = totalScaledHeight + headerHeight + footerHeight;
      contentHeight = totalScaledHeight;

      pdf = new jsPDF(pageWidth > pageHeight ? "landscape" : "portrait", "mm", [
        pageWidth,
        pageHeight,
      ]);
      totalPages = 1;
      splitPoints = [0, elementHeight];
    } else if (forceSinglePage || elementHeight <= pageHeightCssPx * 1.08) {
      totalPages = 1;
      splitPoints = [0, elementHeight];
    } else {
      splitPoints = getSplitPoints(element, pageHeightCssPx);
      totalPages = splitPoints.length - 1;
    }

    const periodText = reportPeriod ? ` - ${reportPeriod}` : "";
    const canvasScaleY = canvas.height / elementHeight;

    for (let i = 0; i < totalPages; i++) {
      if (i > 0) {
        pdf.addPage(pdfFormat, pdfOrientation);
      }

      const yStartCss = splitPoints[i];
      const yEndCss = splitPoints[i + 1];
      const sliceHeightCss = yEndCss - yStartCss;

      let drawWidthMm = contentWidth;
      let drawHeightMm = sliceHeightCss * mmPerCssPx;
      let drawXMm = margin;
      let drawYMm = headerHeight;

      if (autoHeight) {
        drawHeightMm = contentHeight;
      } else if (forceSinglePage || (totalPages === 1 && elementHeight <= pageHeightCssPx * 1.08)) {
        const widthRatio = contentWidth / elementWidth;
        const heightRatio = contentHeight / elementHeight;
        const fitScale = Math.min(widthRatio, heightRatio);
        drawWidthMm = elementWidth * fitScale;
        drawHeightMm = elementHeight * fitScale;
        drawXMm = margin + (contentWidth - drawWidthMm) / 2;
        drawYMm = headerHeight + (contentHeight - drawHeightMm) / 2;
      }

      const canvasYStart = Math.max(0, Math.round(yStartCss * canvasScaleY));
      const canvasSliceHeight = Math.min(
        Math.round(sliceHeightCss * canvasScaleY),
        canvas.height - canvasYStart,
      );

      if (canvasSliceHeight > 0) {
        const sliceCanvas = document.createElement("canvas");
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = canvasSliceHeight;
        const sCtx = sliceCanvas.getContext("2d");
        if (sCtx) {
          sCtx.fillStyle = "#ffffff";
          sCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          sCtx.drawImage(
            canvas,
            0,
            canvasYStart,
            canvas.width,
            canvasSliceHeight,
            0,
            0,
            canvas.width,
            canvasSliceHeight,
          );
        }

        const sliceImgData = sliceCanvas.toDataURL("image/jpeg", 0.95);

        pdf.addImage(
          sliceImgData,
          "JPEG",
          drawXMm,
          drawYMm,
          drawWidthMm,
          drawHeightMm,
        );
      }

      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, margin, pageHeight, "F");
      pdf.rect(pageWidth - margin, 0, margin, pageHeight, "F");

      pdf.setFillColor(15, 27, 61);
      pdf.rect(0, 0, pageWidth, headerHeight, "F");
      pdf.setFillColor(201, 168, 76);
      pdf.rect(0, headerHeight - 1, pageWidth, 1, "F");

      if (logoImg.complete && logoImg.naturalWidth > 0) {
        pdf.addImage(logoImg, "PNG", margin + 2, 2, 12, 12);
      }

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("Helvetica", "bold");
      pdf.setFontSize(
        pageSize.startsWith("A2")
          ? 14
          : pageSize.startsWith("A3") || pageSize === "AUTO_FIT"
            ? 12
            : 10,
      );
      pdf.text(
        "KIEN THANH TIN - HE THONG QUAN TRI DOANH NGHIEP",
        margin + 17,
        7,
      );
      pdf.setFont("Helvetica", "normal");
      pdf.setFontSize(
        pageSize.startsWith("A2")
          ? 10
          : pageSize.startsWith("A3") || pageSize === "AUTO_FIT"
            ? 9
            : 8,
      );
      pdf.setTextColor(201, 168, 76);
      pdf.text(
        removeAccents(
          `BAO CAO CAP LANH DAO (BOD QUARTERLY BSC & KPI REPORT${periodText.toUpperCase()})`,
        ),
        margin + 17,
        11,
      );

      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, pageHeight - footerHeight, pageWidth, footerHeight, "F");
      pdf.setDrawColor(226, 230, 238);
      pdf.line(
        margin,
        pageHeight - footerHeight,
        pageWidth - margin,
        pageHeight - footerHeight,
      );

      pdf.setTextColor(107, 115, 128);
      pdf.setFont("Helvetica", "normal");
      pdf.setFontSize(
        pageSize === "A2_PORTRAIT"
          ? 10
          : pageSize === "A3_PORTRAIT" || pageSize === "AUTO_FIT"
            ? 9
            : 8,
      );

      const deptName = reportPeriod ? reportPeriod.split(" - ")[0] : "IT";
      const isCty =
        deptName.toLowerCase() === "cty" ||
        deptName.toLowerCase() === "cong ty";
      const deptDisplayName = isCty ? "Cong ty" : `phong ${deptName}`;
      pdf.text(
        removeAccents(`Bao cao hieu qua BSC & KPI ${deptDisplayName}`),
        margin + 2,
        pageHeight - 5,
      );
      pdf.text(
        `Trang ${i + 1} / ${totalPages}`,
        pageWidth - margin - 20,
        pageHeight - 5,
      );
    }

    pdf.save(filename);
  } finally {
    originalStyles.forEach((item) => {
      if (item.el) {
        item.el.className = item.className;
        item.el.style.overflow = item.styleOverflow;
        item.el.style.overflowX = item.styleOverflowX;
      }
    });

    element.classList.remove("pdf-print-mode");
    const styleEl = document.getElementById(tempStyle.id);
    if (styleEl) styleEl.remove();
    if (scrollContainer) {
      scrollContainer.scrollTop = originalScrollTop;
    }
  }
}

export async function exportMergedToPdf(
  elements: HTMLElement[],
  filename: string,
  reportPeriod?: string,
  pageSize: string = "A4_LANDSCAPE",
) {
  const logoImg = new Image();
  logoImg.src = KTT_LOGO_BASE64;
  await new Promise((resolve) => {
    logoImg.onload = resolve;
    logoImg.onerror = resolve;
  });

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  await new Promise((resolve) => setTimeout(resolve, 300));

  let pdf: jsPDF | null = null;
  let isFirstPage = true;

  const tempStyle = document.createElement("style");
  tempStyle.id = `style-pdf-merged-${Date.now()}`;
  tempStyle.innerHTML = PRINT_CSS;
  document.head.appendChild(tempStyle);

  try {
    for (let eIdx = 0; eIdx < elements.length; eIdx++) {
      const element = elements[eIdx];
      if (!element) continue;

      const scrollContainer =
        element.querySelector(".sidebar-content-area") ||
        element.querySelector(".page-scroll-container");
      const originalScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
      if (scrollContainer) {
        scrollContainer.scrollTop = 0;
        await new Promise((resolve) => setTimeout(resolve, 150));
      }

      element.classList.add("pdf-print-mode");

      const originalStyles: {
        el: any;
        className: string;
        styleOverflow: string;
        styleOverflowX: string;
      }[] = [];
      const overflowElms = element.querySelectorAll(
        ".overflow-x-auto, .overflow-y-auto, [class*='overflow-']",
      );
      overflowElms.forEach((el: any) => {
        originalStyles.push({
          el,
          className: el.className,
          styleOverflow: el.style.overflow,
          styleOverflowX: el.style.overflowX,
        });
        el.classList.remove(
          "overflow-x-auto",
          "overflow-y-auto",
          "overflow-auto",
          "overflow-hidden",
        );
        el.style.overflow = "visible";
        el.style.overflowX = "visible";
      });

      await new Promise((resolve) => setTimeout(resolve, 150));

      try {
        const canvas = await html2canvas(element, {
          scale: 2,
          backgroundColor: "#ffffff",
          useCORS: true,
          logging: false,
          windowWidth: 1920,
          onclone: (clonedDoc: Document, clonedEl: HTMLElement) => {
            clonedDoc.documentElement.style.width = "1920px";
            clonedDoc.body.style.width = "1920px";
            if (clonedEl) {
              clonedEl.style.width = "1920px";
            }
          },
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.95);

        let pdfFormat: any = "a4";
        let pdfOrientation: "portrait" | "landscape" = "landscape";
        let margin = 10;
        let headerHeight = 16;
        let footerHeight = 12;
        let forceSinglePage = false;
        let autoHeight = false;

        if (pageSize === "A4_PORTRAIT") {
          pdfFormat = "a4";
          pdfOrientation = "portrait";
        } else if (pageSize === "A3_PORTRAIT") {
          pdfFormat = "a3";
          pdfOrientation = "portrait";
          forceSinglePage = true;
        } else if (pageSize === "A3_LANDSCAPE") {
          pdfFormat = "a3";
          pdfOrientation = "landscape";
          forceSinglePage = false;
        } else if (pageSize === "A3_LANDSCAPE_FIT") {
          pdfFormat = "a3";
          pdfOrientation = "landscape";
          forceSinglePage = true;
        } else if (pageSize === "A2_PORTRAIT") {
          pdfFormat = "a2";
          pdfOrientation = "portrait";
          forceSinglePage = true;
        } else if (pageSize === "AUTO_FIT") {
          pdfFormat = "a3";
          pdfOrientation = "landscape";
          forceSinglePage = true;
          autoHeight = true;
        } else {
          pdfFormat = "a4";
          pdfOrientation = "landscape";
        }

        let pageWidth: number;
        let pageHeight: number;
        let contentWidth: number;
        let contentHeight: number;
        let splitPoints: number[] = [];
        let totalPages = 1;

        const tempPdf = new jsPDF(
          pdfOrientation,
          "mm",
          autoHeight ? "a3" : pdfFormat,
        );
        pageWidth = tempPdf.internal.pageSize.getWidth();
        pageHeight = tempPdf.internal.pageSize.getHeight();
        contentWidth = pageWidth - margin * 2;
        contentHeight = pageHeight - headerHeight - footerHeight;

        const elementRect = element.getBoundingClientRect();
        const elementWidth = elementRect.width || 1920;
        const elementHeight = Math.max(
          element.scrollHeight,
          element.offsetHeight,
          Math.round(elementRect.height),
        );

        const mmPerCssPx = contentWidth / elementWidth;
        const pageHeightCssPx = contentHeight / mmPerCssPx;

        if (autoHeight) {
          const totalScaledHeight = elementHeight * mmPerCssPx;
          pageHeight = totalScaledHeight + headerHeight + footerHeight;
          contentHeight = totalScaledHeight;
          totalPages = 1;
          splitPoints = [0, elementHeight];
        } else if (forceSinglePage || elementHeight <= pageHeightCssPx * 1.08) {
          totalPages = 1;
          splitPoints = [0, elementHeight];
        } else {
          splitPoints = getSplitPoints(element, pageHeightCssPx);
          totalPages = splitPoints.length - 1;
        }

        if (!pdf) {
          pdf = new jsPDF(
            autoHeight
              ? pageWidth > pageHeight
                ? "landscape"
                : "portrait"
              : pdfOrientation,
            "mm",
            autoHeight ? [pageWidth, pageHeight] : pdfFormat,
          );
        }

        const periodText = reportPeriod ? ` - ${reportPeriod}` : "";
        const canvasScaleY = canvas.height / elementHeight;

        for (let i = 0; i < totalPages; i++) {
          if (!isFirstPage) {
            pdf.addPage(
              autoHeight ? [pageWidth, pageHeight] : pdfFormat,
              autoHeight
                ? pageWidth > pageHeight
                  ? "landscape"
                  : "portrait"
                : pdfOrientation,
            );
          }
          isFirstPage = false;

          const yStartCss = splitPoints[i];
          const yEndCss = splitPoints[i + 1];
          const sliceHeightCss = yEndCss - yStartCss;

          let drawWidthMm = contentWidth;
          let drawHeightMm = sliceHeightCss * mmPerCssPx;
          let drawXMm = margin;
          let drawYMm = headerHeight;

          if (autoHeight) {
            drawHeightMm = contentHeight;
          } else if (forceSinglePage || (totalPages === 1 && elementHeight <= pageHeightCssPx * 1.08)) {
            const widthRatio = contentWidth / elementWidth;
            const heightRatio = contentHeight / elementHeight;
            const fitScale = Math.min(widthRatio, heightRatio);
            drawWidthMm = elementWidth * fitScale;
            drawHeightMm = elementHeight * fitScale;
            drawXMm = margin + (contentWidth - drawWidthMm) / 2;
            drawYMm = headerHeight + (contentHeight - drawHeightMm) / 2;
          }

          const canvasYStart = Math.max(0, Math.round(yStartCss * canvasScaleY));
          const canvasSliceHeight = Math.min(
            Math.round(sliceHeightCss * canvasScaleY),
            canvas.height - canvasYStart,
          );

          if (canvasSliceHeight > 0) {
            const sliceCanvas = document.createElement("canvas");
            sliceCanvas.width = canvas.width;
            sliceCanvas.height = canvasSliceHeight;
            const sCtx = sliceCanvas.getContext("2d");
            if (sCtx) {
              sCtx.fillStyle = "#ffffff";
              sCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
              sCtx.drawImage(
                canvas,
                0,
                canvasYStart,
                canvas.width,
                canvasSliceHeight,
                0,
                0,
                canvas.width,
                canvasSliceHeight,
              );
            }

            const sliceImgData = sliceCanvas.toDataURL("image/jpeg", 0.95);

            pdf.addImage(
              sliceImgData,
              "JPEG",
              drawXMm,
              drawYMm,
              drawWidthMm,
              drawHeightMm,
            );
          }

          pdf.setFillColor(255, 255, 255);
          pdf.rect(0, 0, margin, pageHeight, "F");
          pdf.rect(pageWidth - margin, 0, margin, pageHeight, "F");

          pdf.setFillColor(15, 27, 61);
          pdf.rect(0, 0, pageWidth, headerHeight, "F");
          pdf.setFillColor(201, 168, 76);
          pdf.rect(0, headerHeight - 1, pageWidth, 1, "F");

          if (logoImg.complete && logoImg.naturalWidth > 0) {
            pdf.addImage(logoImg, "PNG", margin + 2, 2, 12, 12);
          }

          pdf.setTextColor(255, 255, 255);
          pdf.setFont("Helvetica", "bold");
          pdf.setFontSize(
            pageSize.startsWith("A2")
              ? 14
              : pageSize.startsWith("A3") || pageSize === "AUTO_FIT"
                ? 12
                : 10,
          );
          pdf.text(
            "KIEN THANH TIN - HE THONG QUAN TRI DOANH NGHIEP",
            margin + 17,
            7,
          );
          pdf.setFont("Helvetica", "normal");
          pdf.setFontSize(
            pageSize.startsWith("A2")
              ? 10
              : pageSize.startsWith("A3") || pageSize === "AUTO_FIT"
                ? 9
                : 8,
          );
          pdf.setTextColor(201, 168, 76);

          let sectionTitle = "PHAN 1: TONG QUAN DIEU HANH";
          if (eIdx === 1) {
            sectionTitle = "PHAN 2: BANG DIEM BSC & KPI CHI TIET";
          } else if (eIdx === 2) {
            sectionTitle = "PHAN 3: KE HOACH HANH DONG & GIAI PHAP";
          }
          pdf.text(
            removeAccents(`${sectionTitle}${periodText.toUpperCase()}`),
            margin + 17,
            11,
          );

          pdf.setFillColor(255, 255, 255);
          pdf.rect(0, pageHeight - footerHeight, pageWidth, footerHeight, "F");
          pdf.setDrawColor(226, 230, 238);
          pdf.line(
            margin,
            pageHeight - footerHeight,
            pageWidth - margin,
            pageHeight - footerHeight,
          );

          pdf.setTextColor(107, 115, 128);
          pdf.setFont("Helvetica", "normal");
          pdf.setFontSize(
            pageSize === "A2_PORTRAIT"
              ? 10
              : pageSize === "A3_PORTRAIT" || pageSize === "AUTO_FIT"
                ? 9
                : 8,
          );

          const deptName = reportPeriod ? reportPeriod.split(" - ")[0] : "IT";
          const isCty =
            deptName.toLowerCase() === "cty" ||
            deptName.toLowerCase() === "cong ty";
          const deptDisplayName = isCty ? "Cong ty" : `phong ${deptName}`;
          pdf.text(
            removeAccents(`Bao cao hieu qua BSC & KPI ${deptDisplayName}`),
            margin + 2,
            pageHeight - 5,
          );
          const pageStr =
            totalPages > 1
              ? `Trang ${i + 1} / ${totalPages} (Phan ${eIdx + 1})`
              : `Trang 1 (Phan ${eIdx + 1})`;
          pdf.text(
            pageStr,
            pageWidth - margin - 28,
            pageHeight - 5,
          );
        }
      } finally {
        originalStyles.forEach((item) => {
          if (item.el) {
            item.el.className = item.className;
            item.el.style.overflow = item.styleOverflow;
            item.el.style.overflowX = item.styleOverflowX;
          }
        });

        element.classList.remove("pdf-print-mode");
        if (scrollContainer) {
          scrollContainer.scrollTop = originalScrollTop;
        }
      }
    }

    if (pdf) {
      pdf.save(filename);
    }
  } finally {
    const styleEl = document.getElementById(tempStyle.id);
    if (styleEl) styleEl.remove();
  }
}

// Interfaces for structured PowerPoint export
export interface ExportReportData {
  title: string;
  subtitle: string;
  department: string;
  year: number;
  period: string;
  metrics: {
    totalWeight: number;
    ragLabel: string;
    budgetUsed: number;
    budgetPlan: string;
    budgetActual: string;
    taskCompletion: number;
    tasksDone: number;
    tasksTotal: number;
    bscScore: number;
    kpiTotal: number;
    kpiAchieved: number;
    kpiWarning: number;
    kpiMissed: number;
  };
  kpis: Array<{
    code: string;
    title: string;
    weight: number;
    target: string;
    progress: number;
    score: number;
    status: "achieved" | "warning" | "missed";
    notes?: string;
  }>;
  budgetItems: Array<{
    name: string;
    budget: number;
    actual: number;
    category?: string;
  }>;
  tasks?: Array<{
    title: string;
    progress: number;
    status?: string;
  }>;
}

// 2. PowerPoint Export using pptxgenjs with Company Logo integration
export async function exportToPptx(data: ExportReportData, filename: string) {
  const pptx = new pptxgen();
  pptx.layout = "LAYOUT_WIDE"; // 16:9 widescreen format
  pptx.title = data.title;
  pptx.author = "Kiên Thanh Tín - BSC & KPI System";

  // Palette definitions
  const NAVY = "0F1B3D"; // Primary Navy
  const MID_NAVY = "1E3A5F"; // Secondary Surface
  const GOLD = "C9A84C"; // Highlight Gold
  const WHITE = "FFFFFF";
  const LIGHT_GREY = "F8FAFC";
  const GREY = "6B7280";
  const BORDER_GREY = "E2E6EE";

  // Status colors
  const GREEN_HEX = "10B981";
  const ORANGE_HEX = "F59E0B";
  const RED_HEX = "EF4444";

  const getStatusColor = (status: "achieved" | "warning" | "missed") => {
    if (status === "achieved") return GREEN_HEX;
    if (status === "warning") return ORANGE_HEX;
    return RED_HEX;
  };

  const getStatusLabel = (status: "achieved" | "warning" | "missed") => {
    if (status === "achieved") return "ĐẠT CHỈ TIÊU";
    if (status === "warning") return "CẢNH BÁO";
    return "CHƯA ĐẠT";
  };

  // Helper: Create slide layout boilerplate (banner header + footer)
  const applySlideBoilerplate = (slide: any, titleText: string) => {
    // Banner header
    slide.background = { color: LIGHT_GREY };
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: 13.33,
      h: 0.9,
      fill: { color: NAVY },
      line: { color: NAVY },
    });
    slide.addShape("rect", {
      x: 0,
      y: 0.9,
      w: 13.33,
      h: 0.05,
      fill: { color: GOLD },
      line: { color: GOLD },
    });

    // Header Title
    slide.addText(titleText, {
      x: 0.5,
      y: 0.15,
      w: 11.5,
      h: 0.6,
      fontSize: 20,
      color: WHITE,
      bold: true,
    });

    // Add Logo to Header
    slide.addImage({
      data: KTT_LOGO_BASE64,
      x: 12.3,
      y: 0.1,
      w: 0.7,
      h: 0.7,
    });

    // Footer metadata
    slide.addText(`${data.department} · ${data.period} Báo cáo Quý`, {
      x: 0.5,
      y: 7.1,
      w: 12.33,
      h: 0.3,
      fontSize: 9,
      color: GREY,
      italic: true,
    });
  };

  // --- SLIDE 1: Cover Slide (Dark Theme) ---
  const slide1 = pptx.addSlide();
  slide1.background = { color: NAVY };
  slide1.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.33,
    h: 0.15,
    fill: { color: GOLD },
  });

  // Add Logo to Slide 1
  slide1.addImage({
    data: KTT_LOGO_BASE64,
    x: 11.5,
    y: 0.5,
    w: 1.2,
    h: 1.2,
  });

  slide1.addText("EXECUTIVE REPORTING", {
    x: 0.7,
    y: 2.3,
    w: 10,
    h: 0.4,
    fontSize: 14,
    color: GOLD,
    bold: true,
    charSpacing: 4,
  });

  slide1.addText(data.title, {
    x: 0.7,
    y: 2.8,
    w: 10,
    h: 1.2,
    fontSize: 40,
    color: WHITE,
    bold: true,
  });

  slide1.addText(data.subtitle || "BSC & KPI Quarterly Presentation", {
    x: 0.7,
    y: 4.1,
    w: 10,
    h: 0.5,
    fontSize: 18,
    color: "CFD8E3",
  });

  slide1.addText(
    [
      { text: "Bộ phận: ", options: { color: "9AA6B8" } },
      { text: data.department, options: { color: WHITE, bold: true } },
      { text: "      Năm: ", options: { color: "9AA6B8" } },
      { text: String(data.year), options: { color: WHITE, bold: true } },
      { text: "      Kỳ báo cáo: ", options: { color: "9AA6B8" } },
      { text: data.period, options: { color: WHITE, bold: true } },
    ],
    {
      x: 0.7,
      y: 5.2,
      w: 10,
      h: 0.5,
      fontSize: 13,
    },
  );

  // --- SLIDE 2: Executive Summary (KPI summary cards) ---
  const slide2 = pptx.addSlide();
  applySlideBoilerplate(slide2, "Tổng quan điều hành - BSC & KPI");

  const cardsData = [
    {
      title: "ĐIỂM BSC TÍCH LŨY",
      value: `${data.metrics.bscScore.toFixed(2)}%`,
      sub: "Trọng số quy đổi tổng ngữ cảnh",
      color: NAVY,
    },
    {
      title: "ĐÁNH GIÁ RAG",
      value: data.metrics.ragLabel,
      sub: "Đánh giá theo % hoàn thành TB",
      color: data.metrics.ragLabel === "Đạt yêu cầu" ? GREEN_HEX : ORANGE_HEX,
    },
    {
      title: "NGÂN SÁCH IT",
      value: `${data.metrics.budgetUsed.toFixed(1)}%`,
      sub: `Thực chi ${data.metrics.budgetActual}M / ${data.metrics.budgetPlan}M`,
      color: MID_NAVY,
    },
    {
      title: "HOÀN THÀNH TASK WBS",
      value: `${data.metrics.taskCompletion.toFixed(1)}%`,
      sub: `${data.metrics.tasksDone} / ${data.metrics.tasksTotal} nhiệm vụ`,
      color: GREEN_HEX,
    },
  ];

  // Draw 4 cards side by side
  cardsData.forEach((card, idx) => {
    const xPos = 0.5 + idx * 3.1;
    slide2.addShape("roundRect", {
      x: xPos,
      y: 1.4,
      w: 2.9,
      h: 1.8,
      fill: { color: WHITE },
      line: { color: BORDER_GREY, width: 1 },
      rectRadius: 0.1,
    });

    // Card Title
    slide2.addText(card.title, {
      x: xPos + 0.15,
      y: 1.5,
      w: 2.6,
      h: 0.3,
      fontSize: 8.5,
      color: GREY,
      bold: true,
      charSpacing: 2,
    });

    // Card Value
    slide2.addText(card.value, {
      x: xPos + 0.15,
      y: 1.8,
      w: 2.6,
      h: 0.7,
      fontSize: 28,
      color: card.color,
      bold: true,
    });

    // Card Subtext
    slide2.addText(card.sub, {
      x: xPos + 0.15,
      y: 2.6,
      w: 2.6,
      h: 0.45,
      fontSize: 9.5,
      color: GREY,
    });
  });

  // Summary analysis box (Left column bottom)
  slide2.addShape("roundRect", {
    x: 0.5,
    y: 3.5,
    w: 6.0,
    h: 3.3,
    fill: { color: WHITE },
    line: { color: BORDER_GREY, width: 1 },
    rectRadius: 0.1,
  });

  slide2.addText("CHI TIẾT ĐÁNH GIÁ CHỈ SỐ BSC", {
    x: 0.7,
    y: 3.65,
    w: 5.6,
    h: 0.3,
    fontSize: 9.5,
    color: GREY,
    bold: true,
    charSpacing: 2,
  });

  slide2.addText(`Điểm tích lũy: ${data.metrics.bscScore.toFixed(2)}%`, {
    x: 0.7,
    y: 4.0,
    w: 5.6,
    h: 0.4,
    fontSize: 16,
    color: NAVY,
    bold: true,
  });

  // Add bullet points for metrics summary
  const summaryBullets = [
    { text: `Tổng số KPI theo dõi: ${data.metrics.kpiTotal}` },
    { text: `Số chỉ tiêu đạt xuất sắc (ĐẠT): ${data.metrics.kpiAchieved}` },
    { text: `Số chỉ tiêu ở mức cảnh báo (RAG): ${data.metrics.kpiWarning}` },
    { text: `Số chỉ tiêu chưa đạt yêu cầu: ${data.metrics.kpiMissed}` },
  ];

  slide2.addText(summaryBullets, {
    x: 0.7,
    y: 4.5,
    w: 5.6,
    h: 2.1,
    fontSize: 12,
    color: "333333",
    bullet: true,
    lineSpacing: 24,
  });

  // Budget comparison mini box (Right column bottom)
  slide2.addShape("roundRect", {
    x: 6.8,
    y: 3.5,
    w: 6.0,
    h: 3.3,
    fill: { color: WHITE },
    line: { color: BORDER_GREY, width: 1 },
    rectRadius: 0.1,
  });

  slide2.addText("TỔNG QUAN TIẾN ĐỘ & NGÂN SÁCH", {
    x: 7.0,
    y: 3.65,
    w: 5.6,
    h: 0.3,
    fontSize: 9.5,
    color: GREY,
    bold: true,
    charSpacing: 2,
  });

  slide2.addText(`Tình hình thực thi kế hoạch:`, {
    x: 7.0,
    y: 4.0,
    w: 5.6,
    h: 0.4,
    fontSize: 14,
    color: NAVY,
    bold: true,
  });

  const progressBullets = [
    { text: `Ngân sách giải ngân đạt: ${data.metrics.budgetUsed.toFixed(1)}%` },
    { text: `Tổng ngân sách kế hoạch: ${data.metrics.budgetPlan}M VND` },
    { text: `Thực chi lũy kế đến kỳ: ${data.metrics.budgetActual}M VND` },
    {
      text: `Tiến độ công việc WBS: Hoàn thành ${data.metrics.tasksDone}/${data.metrics.tasksTotal} nhiệm vụ chính.`,
    },
  ];

  slide2.addText(progressBullets, {
    x: 7.0,
    y: 4.5,
    w: 5.6,
    h: 2.1,
    fontSize: 12,
    color: "333333",
    bullet: true,
    lineSpacing: 24,
  });

  // --- SLIDE 3: Budget Chart ---
  const slide3 = pptx.addSlide();
  applySlideBoilerplate(slide3, "Cơ cấu ngân sách IT - Dự toán vs Thực chi");

  if (data.budgetItems && data.budgetItems.length > 0) {
    const chartLabels = data.budgetItems.map((item) => item.name);
    const chartBudget = data.budgetItems.map((item) => item.budget);
    const chartActual = data.budgetItems.map((item) => item.actual);

    slide3.addChart(
      pptx.ChartType.bar,
      [
        { name: "Dự toán cấp", labels: chartLabels, values: chartBudget },
        { name: "Thực chi lũy kế", labels: chartLabels, values: chartActual },
      ],
      {
        x: 0.5,
        y: 1.3,
        w: 12.3,
        h: 5.5,
        barDir: "col",
        chartColors: ["9AB2CC", NAVY],
        showLegend: true,
        legendPos: "t",
        catAxisLabelFontSize: 9,
        valAxisLabelFontSize: 9,
        catAxisLabelRotate: -15,
        valAxisTitle: "Triệu VND",
        showValAxisTitle: true,
        valAxisTitleFontSize: 10,
        barGapSize: 20,
      },
    );
  } else {
    slide3.addText("Không có dữ liệu chi phí ngân sách để vẽ biểu đồ.", {
      x: 1,
      y: 3,
      w: 11.3,
      h: 1,
      fontSize: 16,
      color: GREY,
      align: "center",
    });
  }

  // --- SLIDE 4: Detail Scorecard Table ---
  const slide4 = pptx.addSlide();
  applySlideBoilerplate(slide4, "Kết quả đánh giá theo chỉ số BSC & KPI");

  const tableHeaders = [
    {
      text: "Mã",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: "Nội dung mục tiêu KPI",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        valign: "middle",
      },
    },
    {
      text: "Tỷ trọng",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: "Chỉ tiêu",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: "% Hoàn thành",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: "Điểm quy đổi",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: "Đánh giá RAG",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        align: "center",
        valign: "middle",
      },
    },
  ];

  const tableRows = [
    tableHeaders,
    ...data.kpis.map((kpi) => [
      {
        text: kpi.code,
        options: {
          bold: true,
          color: NAVY,
          fontSize: 9.5,
          align: "center",
          valign: "middle",
        },
      },
      {
        text: kpi.title,
        options: { fontSize: 9.5, color: "333333", valign: "middle" },
      },
      {
        text: `${kpi.weight}%`,
        options: { fontSize: 9.5, align: "center", valign: "middle" },
      },
      {
        text: kpi.target,
        options: { fontSize: 9.5, align: "center", valign: "middle" },
      },
      {
        text: `${kpi.progress}%`,
        options: { fontSize: 9.5, align: "center", valign: "middle" },
      },
      {
        text: `${kpi.score.toFixed(2)}%`,
        options: {
          fontSize: 9.5,
          bold: true,
          align: "center",
          valign: "middle",
        },
      },
      {
        text: getStatusLabel(kpi.status),
        options: {
          fontSize: 8.5,
          bold: true,
          color: WHITE,
          fill: { color: getStatusColor(kpi.status) },
          align: "center",
          valign: "middle",
        },
      },
    ]),
  ];

  // Add summary total row in table
  tableRows.push([
    {
      text: "Tổng cộng",
      options: {
        bold: true,
        color: NAVY,
        fill: { color: "EAEEF6" },
        fontSize: 10,
        valign: "middle",
      },
    },
    {
      text: "Toàn bộ mục tiêu chiến lược ngữ cảnh",
      options: {
        italic: true,
        fill: { color: "EAEEF6" },
        fontSize: 9.5,
        valign: "middle",
      },
    },
    {
      text: "100%",
      options: {
        bold: true,
        fill: { color: "EAEEF6" },
        fontSize: 9.5,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: "-",
      options: {
        fill: { color: "EAEEF6" },
        fontSize: 9.5,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: "-",
      options: {
        fill: { color: "EAEEF6" },
        fontSize: 9.5,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: `${data.metrics.bscScore.toFixed(2)}%`,
      options: {
        bold: true,
        color: NAVY,
        fill: { color: "EAEEF6" },
        fontSize: 10,
        align: "center",
        valign: "middle",
      },
    },
    {
      text:
        data.metrics.ragLabel === "Đạt yêu cầu" ? "ĐẠT CHỈ TIÊU" : "CẢNH BÁO",
      options: {
        bold: true,
        color: WHITE,
        fill: {
          color:
            data.metrics.ragLabel === "Đạt yêu cầu" ? GREEN_HEX : ORANGE_HEX,
        },
        fontSize: 9,
        align: "center",
        valign: "middle",
      },
    },
  ]);

  slide4.addTable(tableRows, {
    x: 0.5,
    y: 1.3,
    w: 12.3,
    colW: [0.9, 4.7, 1.1, 1.4, 1.4, 1.4, 1.4],
    rowH: 0.42,
    border: { type: "solid", color: BORDER_GREY, pt: 1 },
    fontFace: "Calibri",
  });

  // --- SLIDE 5: Executive Notes & Action Plans ---
  const slideNotes = pptx.addSlide();
  applySlideBoilerplate(
    slideNotes,
    "Ghi chú điều hành & Định hướng chỉ tiêu theo KPI",
  );

  const kpisWithNotes = data.kpis.filter((k) => k.notes);
  const itemsToRender = kpisWithNotes.length > 0 ? kpisWithNotes : data.kpis;

  const notesHeaders = [
    {
      text: "Mã & Tên chỉ số KPI",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        valign: "middle",
      },
    },
    {
      text: "Tiến độ",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        align: "center",
        valign: "middle",
      },
    },
    {
      text: "Ghi chú điều hành, thay đổi phạm vi & Kế hoạch hành động",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: NAVY },
        fontSize: 10,
        valign: "middle",
      },
    },
  ];

  const notesRows = [
    notesHeaders,
    ...itemsToRender.map((kpi) => [
      {
        text: `${kpi.code}: ${kpi.title}`,
        options: {
          bold: true,
          color: NAVY,
          fontSize: 9,
          valign: "middle",
        },
      },
      {
        text: `${kpi.progress}% (${getStatusLabel(kpi.status)})`,
        options: {
          bold: true,
          fontSize: 8.5,
          color: getStatusColor(kpi.status),
          align: "center",
          valign: "middle",
        },
      },
      {
        text: kpi.notes || "—",
        options: {
          fontSize: 8.5,
          color: "333333",
          valign: "middle",
        },
      },
    ]),
  ];

  slideNotes.addTable(notesRows, {
    x: 0.5,
    y: 1.3,
    w: 12.3,
    colW: [3.6, 1.8, 6.9],
    rowH: 0.55,
    border: { type: "solid", color: BORDER_GREY, pt: 1 },
    fontFace: "Calibri",
  });

  // --- SLIDE 6: Conclusions & Directives (Dark Theme) ---
  const slide5 = pptx.addSlide();
  slide5.background = { color: NAVY };
  slide5.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.33,
    h: 0.15,
    fill: { color: GOLD },
  });

  // Add Logo to Slide 5
  slide5.addImage({
    data: KTT_LOGO_BASE64,
    x: 11.5,
    y: 0.5,
    w: 1.2,
    h: 1.2,
  });

  slide5.addText("KẾT LUẬN & ĐỊNH HƯỚNG TIẾP THEO", {
    x: 0.7,
    y: 1.2,
    w: 10,
    h: 0.5,
    fontSize: 14,
    color: GOLD,
    bold: true,
    charSpacing: 4,
  });

  slide5.addText(
    `Điểm số BSC đạt ${data.metrics.bscScore.toFixed(2)}% — ${data.metrics.ragLabel}`,
    {
      x: 0.7,
      y: 1.7,
      w: 10,
      h: 0.8,
      fontSize: 28,
      color: WHITE,
      bold: true,
    },
  );

  const conclusionBullets = [
    {
      text: "Tài chính (IT-1): Kiểm soát chi phí ngoài ngân sách ≤ 5%. Thực thi kế hoạch mua bổ sung ổ cứng cho hệ thống Server vào tháng 11.",
    },
    {
      text: "Khách hàng (IT-2): Đề xuất bổ sung resource mapping dữ liệu CRM - Kế toán & kiểm thử đối soát công nợ CTT - MISA. Thử nghiệm cổng đại lý tự đặt hàng.",
    },
    {
      text: "Quy trình nội bộ (IT-3 & IT-4): Q4 nhờ Quản lý kho trực tiếp đánh giá hiệu quả vận hành Mobile App. Hỗ trợ team PP tham vấn giải pháp phần mềm mua hàng từ nhà cung cấp.",
    },
    {
      text: "Học hỏi & Phát triển (IT-5 & IT-6): Hoàn tất 3 buổi đào tạo AI cho CBNV & coaching AI 1-1. Tự động hóa nội bộ IT & lưu trữ hoàn thành 1/6 quy trình; sẵn sàng phối hợp khi các phòng ban có nhu cầu.",
    },
  ];

  slide5.addText(conclusionBullets, {
    x: 0.9,
    y: 2.7,
    w: 11.5,
    h: 3.8,
    fontSize: 14,
    color: "E4EAF3",
    bullet: true,
    lineSpacing: 26,
  });

  // Save the presentation
  await pptx.writeFile({ fileName: filename });
}

// 3. Export all evidence attachments to a ZIP file
export async function exportEvidenceToZip(
  kpis: Array<{
    id: string;
    code?: string;
    name?: string;
    title?: string;
    evidence?: Array<{ src: string; caption?: string; title?: string }>;
  }>,
  zipFileName: string = "Minh_chung_BSC_IT_2026.zip",
  onProgress?: (current: number, total: number) => void,
) {
  const zip = new JSZip();
  let totalImages = 0;
  kpis.forEach((k) => {
    totalImages += (k.evidence || []).length;
  });

  if (totalImages === 0) {
    throw new Error("Không tìm thấy hình ảnh minh chứng nào để tải về.");
  }

  let downloaded = 0;
  for (const kpi of kpis) {
    const evList = kpi.evidence || [];
    if (evList.length === 0) continue;

    const kpiCode =
      kpi.code ||
      (kpi.id
        ? kpi.id.replace(/^([a-z]+)-kpi-/, "$1-").toUpperCase()
        : "KPI");
    const kpiNameClean = (kpi.name || kpi.title || kpi.id)
      .replace(/[^a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]/g, "_")
      .replace(/_+/g, "_")
      .substring(0, 30);
    const folderName = `${kpiCode}_${kpiNameClean}`;
    const folder = zip.folder(folderName);

    for (let i = 0; i < evList.length; i++) {
      const ev = evList[i];
      if (!ev.src) continue;
      try {
        const response = await fetch(ev.src);
        if (!response.ok) continue;
        const blob = await response.blob();
        const ext = ev.src.split(".").pop()?.split("?")[0] || "png";
        const captionRaw = ev.caption || ev.title || "";
        const captionClean = captionRaw
          ? `_${captionRaw.replace(/[^a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]/g, "_").replace(/_+/g, "_")}`
          : "";
        const indexStr = String(i + 1).padStart(2, "0");
        const fileName = `${kpiCode}_MinhChung_${indexStr}${captionClean}.${ext}`;
        folder?.file(fileName, blob);
      } catch (err) {
        console.warn(`Lỗi tải ảnh minh chứng ${ev.src}:`, err);
      }
      downloaded++;
      if (onProgress) onProgress(downloaded, totalImages);
    }
  }

  const content = await zip.generateAsync({ type: "blob" });
  const downloadUrl = URL.createObjectURL(content);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = zipFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadUrl);
}
