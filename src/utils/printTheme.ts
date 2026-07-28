export interface PrintTheme {
  fontFamily: string;
  fontLink: string;
  sizes: {
    title: string;       // Tiêu đề chính (Biên bản bàn giao)
    subtitle: string;    // Tên cơ quan, Thành phần tham dự, Tiêu đề cột
    body: string;        // Nội dung văn bản chính
    tableHeader: string; // Header bảng biểu
    tableCell: string;   // Nội dung bảng biểu
    footer: string;      // Page footer, note, copyright
    small: string;       // Meta data nhỏ (IP, Device...)
  };
}

export const getActiveFontFamily = (): string => {
  if (typeof window === "undefined") return "Montserrat";
  try {
    const saved = localStorage.getItem("bod-report-theme-config");
    if (saved) {
      const config = JSON.parse(saved);
      if (config.fontFamily) return config.fontFamily;
    }
  } catch (e) {
    console.error("Error reading theme config:", e);
  }
  return "Montserrat"; // Font mặc định mới của hệ thống
};

export const getPrintTheme = (fontFamily?: string): PrintTheme => {
  const font = fontFamily || getActiveFontFamily();
  const isMontserrat = font.toLowerCase().includes("montserrat");

  if (isMontserrat) {
    return {
      fontFamily: "'Montserrat', sans-serif",
      fontLink: `<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap" rel="stylesheet">`,
      sizes: {
        title: "11pt",
        subtitle: "10pt",
        body: "9.5pt",
        tableHeader: "9pt",
        tableCell: "8.5pt",
        footer: "8.5pt",
        small: "8pt",
      },
    };
  } else {
    // Times New Roman (mặc định gốc)
    return {
      fontFamily: "'Times New Roman', Times, serif",
      fontLink: "", // Đã có sẵn trên hầu hết các máy
      sizes: {
        title: "13pt",
        subtitle: "12pt",
        body: "11.5pt",
        tableHeader: "10.5pt",
        tableCell: "9.5pt",
        footer: "10pt",
        small: "8.5pt",
      },
    };
  }
};
