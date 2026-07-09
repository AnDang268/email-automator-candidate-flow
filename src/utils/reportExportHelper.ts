import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import pptxgen from "pptxgenjs";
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

export async function exportToPdf(
  element: HTMLElement, 
  filename: string, 
  reportPeriod?: string,
  pageSize: string = "A4_LANDSCAPE"
) {
  // Pre-load logo image
  const logoImg = new Image();
  logoImg.src = KTT_LOGO_BASE64;
  await new Promise((resolve) => {
    logoImg.onload = resolve;
    logoImg.onerror = resolve;
  });

  // Ensure fonts are fully loaded
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Wait a moment for layout stability
  await new Promise((resolve) => setTimeout(resolve, 300));
  
  // Cache scroll position of scroll container
  const scrollContainer = document.querySelector(".sidebar-content-area") || document.querySelector(".page-scroll-container");
  const originalScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
  
  // Reset scroll to top to ensure complete screenshot capture
  if (scrollContainer) {
    scrollContainer.scrollTop = 0;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  const tempId = `pdf-export-${Date.now()}`;
  element.setAttribute("id", tempId);

  try {
    const canvas = await html2canvas(element, {
      scale: 2, // High resolution
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      onclone: (clonedDoc) => {
        // Inject print-only styles to clean up buttons, filters, sliders, and expand arrow buttons
        const printStyle = clonedDoc.createElement("style");
        printStyle.innerHTML = `
          /* Force full height and remove scrollbars to avoid overlapping elements */
          #${tempId} {
            width: 1480px !important;
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
          }
          /* Force expand scrollable containers during print to prevent cut-offs */
          [class*="overflow-y-auto"], [class*="overflow-auto"], .overflow-y-auto, .overflow-auto {
            max-height: none !important;
            height: auto !important;
            overflow: visible !important;
          }
          /* Disable truncation during print to show full titles and avoid layout overlap */
          .truncate, [class*="truncate"] {
            overflow: visible !important;
            text-overflow: clip !important;
            white-space: normal !important;
            word-break: break-word !important;
          }
          /* Disable line-clamp during print to show full text and avoid html2canvas clipping bugs */
          .line-clamp-1, .line-clamp-2, .line-clamp-3, [class*="line-clamp-"] {
            display: block !important;
            -webkit-line-clamp: unset !important;
            -webkit-box-orient: unset !important;
            overflow: visible !important;
            max-height: none !important;
          }
          /* Increase font sizes globally during print to make A3 highly legible */
          .text-xs, [class*="text-xs"], td, th {
            font-size: 14px !important;
          }
          .text-sm, [class*="text-sm"] {
            font-size: 16px !important;
          }
          .text-base, [class*="text-base"] {
            font-size: 18.5px !important;
          }
          .text-lg, [class*="text-lg"] {
            font-size: 21px !important;
          }
          .text-xl, [class*="text-xl"] {
            font-size: 24px !important;
          }
          .text-2xl, [class*="text-2xl"] {
            font-size: 28px !important;
          }
          .text-3xl, [class*="text-3xl"] {
            font-size: 36px !important;
          }
          body, p, span, div, h1, h2, h3, h4, table, td, th {
            line-height: 1.45 !important;
          }
          /* Hide all action controls, upload buttons, inputs, sliders, delete trash cans, and menus */
          button, label, input, select, svg.lucide-trash2, svg.lucide-plus, svg.lucide-download, 
          svg.lucide-presentation, svg.lucide-pencil, svg.lucide-save, svg.lucide-refresh-cw, 
          svg.lucide-help-circle, [class*="Slider"], .accent-accent, .sticky, [class*='FilterBar'], .print-hidden {
            display: none !important;
          }
          /* Remove cards shadow and add clean borders for print */
          .card-executive {
            box-shadow: none !important;
            border: 1px solid #e2e8f0 !important;
          }
          /* Force show all collapsed details for print */
          .print-block {
            display: block !important;
          }
        `;
        clonedDoc.head.appendChild(printStyle);
      }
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
      pdfFormat = "a4"; // Will override size dynamically
      pdfOrientation = "portrait";
      forceSinglePage = true;
      autoHeight = true;
    } else {
      // default A4 LANDSCAPE
      pdfFormat = "a4";
      pdfOrientation = "landscape";
    }

    let pdf: jsPDF;
    let pageWidth: number;
    let pageHeight: number;
    let contentWidth: number;
    let contentHeight: number;
    let scaleRatio: number;
    let totalScaledHeight: number;
    let totalPages = 1;

    if (autoHeight) {
      pageWidth = 210;
      contentWidth = pageWidth - (margin * 2); // 190mm
      scaleRatio = contentWidth / canvas.width;
      totalScaledHeight = canvas.height * scaleRatio;
      pageHeight = totalScaledHeight + headerHeight + footerHeight;
      contentHeight = totalScaledHeight;
      
      pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [pageWidth, pageHeight]
      });
      totalPages = 1;
    } else {
      pdf = new jsPDF({
        orientation: pdfOrientation,
        unit: "mm",
        format: pdfFormat
      });
      pageWidth = pdf.internal.pageSize.getWidth();
      pageHeight = pdf.internal.pageSize.getHeight();
      contentWidth = pageWidth - (margin * 2);
      contentHeight = pageHeight - headerHeight - footerHeight;

      if (forceSinglePage) {
        const widthRatio = contentWidth / canvas.width;
        const heightRatio = contentHeight / canvas.height;
        scaleRatio = Math.min(widthRatio, heightRatio);
        totalScaledHeight = canvas.height * scaleRatio;
        totalPages = 1;
      } else {
        scaleRatio = contentWidth / canvas.width;
        totalScaledHeight = canvas.height * scaleRatio;
        totalPages = Math.max(1, Math.ceil(totalScaledHeight / contentHeight));
      }
    }

    const periodText = reportPeriod ? ` - ${reportPeriod}` : "";

    for (let i = 0; i < totalPages; i++) {
      if (i > 0) {
        pdf.addPage();
      }

      // 1. Draw scaled image portion shifted vertically
      const yOffset = headerHeight - (i * contentHeight);
      
      let drawY = yOffset;
      let drawX = margin;
      if (forceSinglePage && !autoHeight) {
        const drawWidth = canvas.width * scaleRatio;
        const extraWidth = contentWidth - drawWidth;
        if (extraWidth > 0) {
          drawX = margin + (extraWidth / 2);
        }
        const extraSpace = contentHeight - totalScaledHeight;
        if (extraSpace > 0) {
          drawY = headerHeight + (extraSpace / 2);
        }
      }

      pdf.addImage(imgData, "JPEG", drawX, drawY, canvas.width * scaleRatio, totalScaledHeight);

      // 2. Draw Left/Right margin cover masks to hide image horizontal overflow
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, margin, pageHeight, "F");
      pdf.rect(pageWidth - margin, 0, margin, pageHeight, "F");

      // 3. Draw Header Cover Mask & text
      pdf.setFillColor(15, 27, 61); // Navy #0F1B3D
      pdf.rect(0, 0, pageWidth, headerHeight, "F");
      pdf.setFillColor(201, 168, 76); // Gold #C9A84C line below header
      pdf.rect(0, headerHeight - 1, pageWidth, 1, "F");

      // Draw Logo inside header
      if (logoImg.complete && logoImg.naturalWidth > 0) {
        pdf.addImage(logoImg, "PNG", margin + 2, 2, 12, 12);
      }

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("Helvetica", "bold");
      pdf.setFontSize(pageSize.startsWith("A2") ? 14 : pageSize.startsWith("A3") ? 12 : 10);
      pdf.text("KIEN THANH TIN - HE THONG QUAN TRI DOANH NGHIEP", margin + 17, 7);
      pdf.setFont("Helvetica", "normal");
      pdf.setFontSize(pageSize.startsWith("A2") ? 10 : pageSize.startsWith("A3") ? 9 : 8);
      pdf.setTextColor(201, 168, 76); // Gold text
      pdf.text(
        removeAccents(`BAO CAO CAP LANH DAO (BOD QUARTERLY BSC & KPI REPORT${periodText.toUpperCase()})`), 
        margin + 17, 
        11
      );

      // 4. Draw Footer Cover Mask & text
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, pageHeight - footerHeight, pageWidth, footerHeight, "F");
      pdf.setDrawColor(226, 230, 238);
      pdf.line(margin, pageHeight - footerHeight, pageWidth - margin, pageHeight - footerHeight);

      pdf.setTextColor(107, 115, 128);
      pdf.setFont("Helvetica", "normal");
      pdf.setFontSize(pageSize === "A2_PORTRAIT" ? 10 : pageSize === "A3_PORTRAIT" ? 9 : 8);
      
      const deptName = reportPeriod ? reportPeriod.split(" - ")[0] : "IT";
      const isCty = deptName.toLowerCase() === "cty" || deptName.toLowerCase() === "cong ty";
      const deptDisplayName = isCty ? "Cong ty" : `phong ${deptName}`;
      pdf.text(
        removeAccents(`Bao cao hieu qua BSC & KPI ${deptDisplayName}`), 
        margin + 2, 
        pageHeight - 5
      );
      pdf.text(`Trang ${i + 1} / ${totalPages}`, pageWidth - margin - 20, pageHeight - 5);
    }
    
    pdf.save(filename);
  } finally {
    element.removeAttribute("id");
    // Restore scroll position
    if (scrollContainer) {
      scrollContainer.scrollTop = originalScrollTop;
    }
  }
}

// 1.1 Merged PDF Export supporting multiple sections
export async function exportMergedToPdf(
  elements: HTMLElement[], 
  filename: string, 
  reportPeriod?: string,
  pageSize: string = "A4_LANDSCAPE"
) {
  // Pre-load logo image
  const logoImg = new Image();
  logoImg.src = KTT_LOGO_BASE64;
  await new Promise((resolve) => {
    logoImg.onload = resolve;
    logoImg.onerror = resolve;
  });

  // Ensure fonts are fully loaded
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Wait a moment for layout stability
  await new Promise((resolve) => setTimeout(resolve, 300));

  let pdf: jsPDF | null = null;
  let isFirstPage = true;

  for (let eIdx = 0; eIdx < elements.length; eIdx++) {
    const element = elements[eIdx];
    if (!element) continue;

    // Cache scroll position of scroll container and reset scroll
    const scrollContainer = element.querySelector(".sidebar-content-area") || element.querySelector(".page-scroll-container");
    const originalScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
      await new Promise((resolve) => setTimeout(resolve, 150));
    }

    const tempId = `pdf-export-merged-${eIdx}-${Date.now()}`;
    element.setAttribute("id", tempId);

    try {
      const canvas = await html2canvas(element, {
        scale: 2, // High resolution
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
        onclone: (clonedDoc) => {
          const printStyle = clonedDoc.createElement("style");
          printStyle.innerHTML = `
             #${tempId} {
               width: 1480px !important;
               height: auto !important;
               max-height: none !important;
               overflow: visible !important;
             }
             /* Force expand scrollable containers during print to prevent cut-offs */
             [class*="overflow-y-auto"], [class*="overflow-auto"], .overflow-y-auto, .overflow-auto {
               max-height: none !important;
               height: auto !important;
               overflow: visible !important;
             }
             /* Disable truncation during print to show full titles and avoid layout overlap */
             .truncate, [class*="truncate"] {
               overflow: visible !important;
               text-overflow: clip !important;
               white-space: normal !important;
               word-break: break-word !important;
             }
              /* Disable line-clamp during print to show full text and avoid html2canvas clipping bugs */
              .line-clamp-1, .line-clamp-2, .line-clamp-3, [class*="line-clamp-"] {
                display: block !important;
                -webkit-line-clamp: unset !important;
                -webkit-box-orient: unset !important;
                overflow: visible !important;
                max-height: none !important;
              }
              /* Increase font sizes globally during print to make A3 highly legible */
              .text-xs, [class*="text-xs"], td, th {
                font-size: 14px !important;
              }
              .text-sm, [class*="text-sm"] {
                font-size: 16px !important;
              }
              .text-base, [class*="text-base"] {
                font-size: 18.5px !important;
              }
              .text-lg, [class*="text-lg"] {
                font-size: 21px !important;
              }
              .text-xl, [class*="text-xl"] {
                font-size: 24px !important;
              }
              .text-2xl, [class*="text-2xl"] {
                font-size: 28px !important;
              }
              .text-3xl, [class*="text-3xl"] {
                font-size: 36px !important;
              }
              body, p, span, div, h1, h2, h3, h4, table, td, th {
                line-height: 1.45 !important;
              }
             button, label, input, select, svg.lucide-trash2, svg.lucide-plus, svg.lucide-download, 
            svg.lucide-presentation, svg.lucide-pencil, svg.lucide-save, svg.lucide-refresh-cw, 
            svg.lucide-help-circle, [class*="Slider"], .accent-accent, .sticky, [class*='FilterBar'], .print-hidden {
              display: none !important;
            }
            .card-executive {
              box-shadow: none !important;
              border: 1px solid #e2e8f0 !important;
            }
            /* Force print blocks to be visible */
            .print-block {
              display: block !important;
            }
          `;
          clonedDoc.head.appendChild(printStyle);
        }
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
        pdfFormat = "a4";
        pdfOrientation = "portrait";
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
      let scaleRatio: number;
      let totalScaledHeight: number;
      let totalPages = 1;

      if (autoHeight) {
        pageWidth = 210;
        contentWidth = pageWidth - (margin * 2);
        scaleRatio = contentWidth / canvas.width;
        totalScaledHeight = canvas.height * scaleRatio;
        pageHeight = totalScaledHeight + headerHeight + footerHeight;
        contentHeight = totalScaledHeight;
        totalPages = 1;
      } else {
        // Compute standard size details
        const tempPdf = new jsPDF({
          orientation: pdfOrientation,
          unit: "mm",
          format: pdfFormat
        });
        pageWidth = tempPdf.internal.pageSize.getWidth();
        pageHeight = tempPdf.internal.pageSize.getHeight();
        contentWidth = pageWidth - (margin * 2);
        contentHeight = pageHeight - headerHeight - footerHeight;

        if (forceSinglePage) {
          const widthRatio = contentWidth / canvas.width;
          const heightRatio = contentHeight / canvas.height;
          scaleRatio = Math.min(widthRatio, heightRatio);
          totalScaledHeight = canvas.height * scaleRatio;
          totalPages = 1;
        } else {
          scaleRatio = contentWidth / canvas.width;
          totalScaledHeight = canvas.height * scaleRatio;
          totalPages = Math.max(1, Math.ceil(totalScaledHeight / contentHeight));
        }
      }

      if (!pdf) {
        pdf = new jsPDF({
          orientation: pdfOrientation,
          unit: "mm",
          format: autoHeight ? [pageWidth, pageHeight] : pdfFormat
        });
      }

      const periodText = reportPeriod ? ` - ${reportPeriod}` : "";

      for (let i = 0; i < totalPages; i++) {
        if (!isFirstPage) {
          pdf.addPage(autoHeight ? [pageWidth, pageHeight] : pdfFormat, pdfOrientation);
        }
        isFirstPage = false;

        const yOffset = headerHeight - (i * contentHeight);
        let drawY = yOffset;
        let drawX = margin;
        if (forceSinglePage && !autoHeight) {
          const drawWidth = canvas.width * scaleRatio;
          const extraWidth = contentWidth - drawWidth;
          if (extraWidth > 0) {
            drawX = margin + (extraWidth / 2);
          }
          const extraSpace = contentHeight - totalScaledHeight;
          if (extraSpace > 0) {
            drawY = headerHeight + (extraSpace / 2);
          }
        }

        pdf.addImage(imgData, "JPEG", drawX, drawY, canvas.width * scaleRatio, totalScaledHeight);

        // Draw Margin covers
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, margin, pageHeight, "F");
        pdf.rect(pageWidth - margin, 0, margin, pageHeight, "F");

        // Draw Header
        pdf.setFillColor(15, 27, 61);
        pdf.rect(0, 0, pageWidth, headerHeight, "F");
        pdf.setFillColor(201, 168, 76);
        pdf.rect(0, headerHeight - 1, pageWidth, 1, "F");

        if (logoImg.complete && logoImg.naturalWidth > 0) {
          pdf.addImage(logoImg, "PNG", margin + 2, 2, 12, 12);
        }

        pdf.setTextColor(255, 255, 255);
        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(pageSize.startsWith("A2") ? 14 : pageSize.startsWith("A3") ? 12 : 10);
        pdf.text("KIEN THANH TIN - HE THONG QUAN TRI DOANH NGHIEP", margin + 17, 7);
        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(pageSize.startsWith("A2") ? 10 : pageSize.startsWith("A3") ? 9 : 8);
        pdf.setTextColor(201, 168, 76);

        // Section header
        const sectionTitle = eIdx === 0 ? "PHAN 1: TONG QUAN DIEU HANH" : "PHAN 2: BANG DIEM BSC & KPI CHI TIET";
        pdf.text(
          removeAccents(`${sectionTitle}${periodText.toUpperCase()}`), 
          margin + 17, 
          11
        );

        // Draw Footer
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, pageHeight - footerHeight, pageWidth, footerHeight, "F");
        pdf.setDrawColor(226, 230, 238);
        pdf.line(margin, pageHeight - footerHeight, pageWidth - margin, pageHeight - footerHeight);

        pdf.setTextColor(107, 115, 128);
        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(pageSize === "A2_PORTRAIT" ? 10 : pageSize === "A3_PORTRAIT" ? 9 : 8);
        
        const deptName = reportPeriod ? reportPeriod.split(" - ")[0] : "IT";
        const isCty = deptName.toLowerCase() === "cty" || deptName.toLowerCase() === "cong ty";
        const deptDisplayName = isCty ? "Cong ty" : `phong ${deptName}`;
        pdf.text(
          removeAccents(`Bao cao hieu qua BSC & KPI ${deptDisplayName}`), 
          margin + 2, 
          pageHeight - 5
        );
        pdf.text(`Trang ${i + 1} (Phan ${eIdx + 1})`, pageWidth - margin - 20, pageHeight - 5);
      }
    } finally {
      element.removeAttribute("id");
      if (scrollContainer) {
        scrollContainer.scrollTop = originalScrollTop;
      }
    }
  }

  if (pdf) {
    pdf.save(filename);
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
  const NAVY = "0F1B3D";      // Primary Navy
  const MID_NAVY = "1E3A5F";  // Secondary Surface
  const GOLD = "C9A84C";      // Highlight Gold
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
    slide.addShape("rect", { x: 0, y: 0, w: 13.33, h: 0.9, fill: { color: NAVY }, line: { color: NAVY } });
    slide.addShape("rect", { x: 0, y: 0.9, w: 13.33, h: 0.05, fill: { color: GOLD }, line: { color: GOLD } });
    
    // Header Title
    slide.addText(titleText, { x: 0.5, y: 0.15, w: 11.5, h: 0.6, fontSize: 20, color: WHITE, bold: true });
    
    // Add Logo to Header
    slide.addImage({
      data: KTT_LOGO_BASE64,
      x: 12.3,
      y: 0.1,
      w: 0.7,
      h: 0.7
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
  slide1.addShape("rect", { x: 0, y: 0, w: 13.33, h: 0.15, fill: { color: GOLD } });

  // Add Logo to Slide 1
  slide1.addImage({
    data: KTT_LOGO_BASE64,
    x: 11.5,
    y: 0.5,
    w: 1.2,
    h: 1.2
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
  
  slide1.addText([
    { text: "Bộ phận: ", options: { color: "9AA6B8" } },
    { text: data.department, options: { color: WHITE, bold: true } },
    { text: "      Năm: ", options: { color: "9AA6B8" } },
    { text: String(data.year), options: { color: WHITE, bold: true } },
    { text: "      Kỳ báo cáo: ", options: { color: "9AA6B8" } },
    { text: data.period, options: { color: WHITE, bold: true } }
  ], {
    x: 0.7,
    y: 5.2,
    w: 10,
    h: 0.5,
    fontSize: 13,
  });


  // --- SLIDE 2: Executive Summary (KPI summary cards) ---
  const slide2 = pptx.addSlide();
  applySlideBoilerplate(slide2, "Tổng quan điều hành - BSC & KPI");

  const cardsData = [
    { title: "ĐIỂM BSC TÍCH LŨY", value: `${data.metrics.bscScore.toFixed(2)}%`, sub: "Trọng số quy đổi tổng ngữ cảnh", color: NAVY },
    { title: "ĐÁNH GIÁ RAG", value: data.metrics.ragLabel, sub: "Đánh giá theo % hoàn thành TB", color: data.metrics.ragLabel === "Đạt yêu cầu" ? GREEN_HEX : ORANGE_HEX },
    { title: "NGÂN SÁCH IT", value: `${data.metrics.budgetUsed.toFixed(1)}%`, sub: `Thực chi ${data.metrics.budgetActual}M / ${data.metrics.budgetPlan}M`, color: MID_NAVY },
    { title: "HOÀN THÀNH TASK WBS", value: `${data.metrics.taskCompletion.toFixed(1)}%`, sub: `${data.metrics.tasksDone} / ${data.metrics.tasksTotal} nhiệm vụ`, color: GREEN_HEX }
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
    { text: `Số chỉ tiêu chưa đạt yêu cầu: ${data.metrics.kpiMissed}` }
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
    { text: `Tiến độ công việc WBS: Hoàn thành ${data.metrics.tasksDone}/${data.metrics.tasksTotal} nhiệm vụ chính.` }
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
    const chartLabels = data.budgetItems.map(item => item.name);
    const chartBudget = data.budgetItems.map(item => item.budget);
    const chartActual = data.budgetItems.map(item => item.actual);

    slide3.addChart(
      pptx.ChartType.bar,
      [
        { name: "Dự toán cấp", labels: chartLabels, values: chartBudget },
        { name: "Thực chi lũy kế", labels: chartLabels, values: chartActual }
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
        barGapSize: 20
      }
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
    { text: "Mã", options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 10, align: "center", valign: "middle" } },
    { text: "Nội dung mục tiêu KPI", options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 10, valign: "middle" } },
    { text: "Tỷ trọng", options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 10, align: "center", valign: "middle" } },
    { text: "Chỉ tiêu", options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 10, align: "center", valign: "middle" } },
    { text: "% Hoàn thành", options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 10, align: "center", valign: "middle" } },
    { text: "Điểm quy đổi", options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 10, align: "center", valign: "middle" } },
    { text: "Đánh giá RAG", options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 10, align: "center", valign: "middle" } }
  ];

  const tableRows = [
    tableHeaders,
    ...data.kpis.map(kpi => [
      { text: kpi.code, options: { bold: true, color: NAVY, fontSize: 9.5, align: "center", valign: "middle" } },
      { text: kpi.title, options: { fontSize: 9.5, color: "333333", valign: "middle" } },
      { text: `${kpi.weight}%`, options: { fontSize: 9.5, align: "center", valign: "middle" } },
      { text: kpi.target, options: { fontSize: 9.5, align: "center", valign: "middle" } },
      { text: `${kpi.progress}%`, options: { fontSize: 9.5, align: "center", valign: "middle" } },
      { text: `${kpi.score.toFixed(2)}%`, options: { fontSize: 9.5, bold: true, align: "center", valign: "middle" } },
      {
        text: getStatusLabel(kpi.status),
        options: {
          fontSize: 8.5,
          bold: true,
          color: WHITE,
          fill: { color: getStatusColor(kpi.status) },
          align: "center",
          valign: "middle"
        }
      }
    ])
  ];

  // Add summary total row in table
  tableRows.push([
    { text: "Tổng cộng", options: { bold: true, color: NAVY, fill: { color: "EAEEF6" }, fontSize: 10, valign: "middle" } },
    { text: "Toàn bộ mục tiêu chiến lược ngữ cảnh", options: { italic: true, fill: { color: "EAEEF6" }, fontSize: 9.5, valign: "middle" } },
    { text: "100%", options: { bold: true, fill: { color: "EAEEF6" }, fontSize: 9.5, align: "center", valign: "middle" } },
    { text: "-", options: { fill: { color: "EAEEF6" }, fontSize: 9.5, align: "center", valign: "middle" } },
    { text: "-", options: { fill: { color: "EAEEF6" }, fontSize: 9.5, align: "center", valign: "middle" } },
    { text: `${data.metrics.bscScore.toFixed(2)}%`, options: { bold: true, color: NAVY, fill: { color: "EAEEF6" }, fontSize: 10, align: "center", valign: "middle" } },
    {
      text: data.metrics.ragLabel === "Đạt yêu cầu" ? "ĐẠT CHỈ TIÊU" : "CẢNH BÁO",
      options: {
        bold: true,
        color: WHITE,
        fill: { color: data.metrics.ragLabel === "Đạt yêu cầu" ? GREEN_HEX : ORANGE_HEX },
        fontSize: 9,
        align: "center",
        valign: "middle"
      }
    }
  ]);

  slide4.addTable(tableRows, {
    x: 0.5,
    y: 1.3,
    w: 12.3,
    colW: [0.9, 4.7, 1.1, 1.4, 1.4, 1.4, 1.4],
    rowH: 0.42,
    border: { type: "solid", color: BORDER_GREY, pt: 1 },
    fontFace: "Calibri"
  });


  // --- SLIDE 5: Conclusions & Directives (Dark Theme) ---
  const slide5 = pptx.addSlide();
  slide5.background = { color: NAVY };
  slide5.addShape("rect", { x: 0, y: 0, w: 13.33, h: 0.15, fill: { color: GOLD } });

  // Add Logo to Slide 5
  slide5.addImage({
    data: KTT_LOGO_BASE64,
    x: 11.5,
    y: 0.5,
    w: 1.2,
    h: 1.2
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
  
  slide5.addText(`Điểm số BSC đạt ${data.metrics.bscScore.toFixed(2)}% — ${data.metrics.ragLabel}`, {
    x: 0.7,
    y: 1.7,
    w: 10,
    h: 0.8,
    fontSize: 28,
    color: WHITE,
    bold: true,
  });

  const conclusionBullets = [
    { text: `Tập trung hoàn thành ${data.metrics.kpiTotal - data.metrics.kpiAchieved} chỉ số KPI đang ở mức Cảnh báo/Chưa đạt.` },
    { text: `Nâng cao hiệu quả đào tạo chuyên môn và nghiệp vụ cho đội ngũ IT (Mục tiêu IT-5).` },
    { text: `Đẩy mạnh giải ngân và nghiệm thu các hạng mục ngân sách CNTT còn lại đúng hạn.` },
    { text: `Duy trì tiến độ hoàn thành các Task WBS nhằm đảm bảo mốc kế hoạch cuối năm.` }
  ];

  slide5.addText(conclusionBullets, {
    x: 0.9,
    y: 2.8,
    w: 10.5,
    h: 3.5,
    fontSize: 16,
    color: "E4EAF3",
    bullet: true,
    lineSpacing: 32,
  });

  // Save the presentation
  await pptx.writeFile({ fileName: filename });
}
