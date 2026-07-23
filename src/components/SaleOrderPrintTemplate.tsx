import { forwardRef } from "react";

export interface PrintOrderData {
  orderCode: string;
  orderDate: string;
  customerName: string;
  taxCode?: string;
  address?: string;
  notes?: string;
  items: {
    idx: number;
    productName: string;
    skuCode?: string;
    quantity: number;
    unitPrice: number;
    discountRate: number;
    discountAmount: number;
    taxRate: number;
    taxAmount: number;
    totalAmount: number;
    productStatus?: string;
    description?: string;
  }[];
  totalAmount: number;
  totalDiscount: number;
  totalTax: number;
  finalAmount: number;
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
}

function formatMoney(num: number) {
  return new Intl.NumberFormat("vi-VN").format(num || 0);
}

function toWords(n: number): string {
  if (n === 0) return "Không đồng";
  const ones = [
    "",
    "một",
    "hai",
    "ba",
    "bốn",
    "năm",
    "sáu",
    "bảy",
    "tám",
    "chín",
  ];
  const teens = [
    "mười",
    "mười một",
    "mười hai",
    "mười ba",
    "mười bốn",
    "mười lăm",
    "mười sáu",
    "mười bảy",
    "mười tám",
    "mười chín",
  ];
  const tens = [
    "",
    "",
    "hai mươi",
    "ba mươi",
    "bốn mươi",
    "năm mươi",
    "sáu mươi",
    "bảy mươi",
    "tám mươi",
    "chín mươi",
  ];

  function convertBelow1000(num: number): string {
    if (num === 0) return "";
    if (num < 10) return ones[num];
    if (num < 20) return teens[num - 10];
    if (num < 100) {
      return (
        tens[Math.floor(num / 10)] +
        (num % 10 !== 0 ? " " + ones[num % 10] : "")
      );
    }
    return (
      ones[Math.floor(num / 100)] +
      " trăm" +
      (num % 100 !== 0 ? " " + convertBelow1000(num % 100) : "")
    );
  }

  const units = ["", " nghìn", " triệu", " tỷ"];
  let result = "";
  let unitIndex = 0;
  let remaining = Math.round(n);

  while (remaining > 0) {
    const chunk = remaining % 1000;
    if (chunk !== 0) {
      const chunkWords = convertBelow1000(chunk);
      result = chunkWords + units[unitIndex] + (result ? " " + result : "");
    }
    remaining = Math.floor(remaining / 1000);
    unitIndex++;
  }

  return result.charAt(0).toUpperCase() + result.slice(1) + " đồng";
}

export const SaleOrderPrintTemplate = forwardRef<
  HTMLDivElement,
  { data: PrintOrderData }
>(({ data }, ref) => {
  const today = new Date(data.orderDate);
  const dd = String(today.getDate()).padStart(2, "0");
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const yyyy = today.getFullYear();

  return (
    <div
      ref={ref}
      className="print-root"
      style={{
        fontFamily: "Arial, sans-serif",
        fontSize: "12px",
        color: "#000",
        background: "#fff",
        padding: "20px 30px",
        maxWidth: "900px",
        margin: "0 auto",
      }}
    >
      <style>{`
          @media print {
            @page { size: A4; margin: 15mm 15mm; }
            body * { visibility: hidden; }
            .print-root, .print-root * { visibility: visible; }
            .print-root { position: absolute; left: 0; top: 0; width: 100%; }
            .no-print { display: none !important; }
          }
          .print-root table { border-collapse: collapse; width: 100%; }
          .print-root th { background: #f1f1f1; }
          .print-root th, .print-root td { border: 1px solid #ccc; padding: 5px 8px; }
          .print-root .text-right { text-align: right; }
          .print-root .text-center { text-align: center; }
          .print-root .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
          .print-root .logo-area { flex: 1; }
          .print-root .title-area { flex: 1; text-align: center; }
          .print-root .code-area { flex: 1; text-align: right; }
          .print-root h1 { font-size: 18px; font-weight: bold; margin: 0; }
          .print-root h2 { font-size: 14px; margin: 4px 0 0 0; }
          .print-root .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; margin: 12px 0; }
          .print-root .info-row { display: flex; gap: 6px; }
          .print-root .info-label { font-weight: bold; min-width: 100px; }
          .print-root .separator { border-top: 2px solid #1A6B3C; margin: 8px 0; }
          .print-root .footer-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-top: 32px; text-align: center; }
          .print-root .sign-box { line-height: 1.6; }
          .print-root .sign-box .sign-title { font-weight: bold; margin-bottom: 60px; }
          .print-root .sign-box .sign-name { font-style: italic; font-size: 11px; }
          .print-root .total-box { background: #f9f9f9; border: 1px solid #ccc; padding: 8px 12px; display: flex; gap: 24px; justify-content: flex-end; margin-top: 6px; }
          .print-root .total-item { text-align: right; }
          .print-root .total-item .label { font-size: 10px; font-weight: bold; color: #555; }
          .print-root .total-item .value { font-size: 13px; font-weight: bold; }
          .print-root .final-total { border-top: 2px solid #1A6B3C; margin-top: 6px; padding-top: 4px; display: flex; justify-content: flex-end; }
          .print-root .words-amount { font-style: italic; font-size: 11px; margin-top: 4px; }
        `}</style>

      {/* HEADER */}
      <div className="header">
        <div className="logo-area">
          <div
            style={{ fontWeight: "bold", fontSize: "14px", color: "#1A6B3C" }}
          >
            {data.companyName || "CÔNG TY TNHH KỸNH THÀNH TÍN"}
          </div>
          <div style={{ fontSize: "11px", color: "#555", marginTop: "2px" }}>
            {data.companyAddress || "An Giang, Việt Nam"}
          </div>
          {data.companyPhone && (
            <div style={{ fontSize: "11px", color: "#555" }}>
              ĐT: {data.companyPhone}
            </div>
          )}
        </div>
        <div className="title-area">
          <h1 style={{ color: "#1A6B3C" }}>ĐƠN ĐẶT HÀNG</h1>
          <h2>SALE ORDER</h2>
        </div>
        <div className="code-area">
          <div style={{ fontSize: "11px", color: "#555" }}>Số phiếu:</div>
          <div
            style={{ fontWeight: "bold", fontSize: "14px", color: "#1A6B3C" }}
          >
            {data.orderCode}
          </div>
          <div style={{ fontSize: "11px", color: "#555", marginTop: "4px" }}>
            Ngày: {dd}/{mm}/{yyyy}
          </div>
        </div>
      </div>

      <div className="separator" />

      {/* CUSTOMER INFO */}
      <div className="info-grid">
        <div>
          <div className="info-row">
            <span className="info-label">Khách hàng:</span>
            <span style={{ fontWeight: "bold" }}>{data.customerName}</span>
          </div>
          {data.taxCode && (
            <div className="info-row">
              <span className="info-label">Mã số thuế:</span>
              <span>{data.taxCode}</span>
            </div>
          )}
          {data.address && (
            <div className="info-row">
              <span className="info-label">Địa chỉ:</span>
              <span>{data.address}</span>
            </div>
          )}
        </div>
        <div>
          {data.notes && (
            <div className="info-row">
              <span className="info-label">Ghi chú:</span>
              <span>{data.notes}</span>
            </div>
          )}
        </div>
      </div>

      {/* ITEMS TABLE */}
      <table style={{ marginTop: "12px" }}>
        <thead>
          <tr>
            <th className="text-center" style={{ width: "30px" }}>
              #
            </th>
            <th>Tên hàng hóa / Dịch vụ</th>
            <th className="text-center" style={{ width: "50px" }}>
              Mã
            </th>
            <th className="text-right" style={{ width: "50px" }}>
              SL
            </th>
            <th className="text-right" style={{ width: "80px" }}>
              Đơn giá
            </th>
            <th className="text-right" style={{ width: "60px" }}>
              G/G (%)
            </th>
            <th className="text-right" style={{ width: "70px" }}>
              Tiền G/G
            </th>
            <th className="text-right" style={{ width: "50px" }}>
              VAT (%)
            </th>
            <th className="text-right" style={{ width: "70px" }}>
              Tiền VAT
            </th>
            <th className="text-right" style={{ width: "80px" }}>
              Thành tiền
            </th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item, i) => (
            <tr key={i}>
              <td className="text-center">{i + 1}</td>
              <td>
                <div style={{ fontWeight: "bold" }}>{item.productName}</div>
                {item.description && (
                  <div
                    style={{
                      fontSize: "10px",
                      color: "#888",
                      fontStyle: "italic",
                    }}
                  >
                    ↳ {item.description}
                  </div>
                )}
                {item.productStatus && item.productStatus !== "Bình thường" && (
                  <div style={{ fontSize: "10px", color: "#c0392b" }}>
                    Trạng thái: {item.productStatus}
                  </div>
                )}
              </td>
              <td
                className="text-center"
                style={{ fontSize: "10px", color: "#666" }}
              >
                {item.skuCode || "-"}
              </td>
              <td className="text-right">{formatMoney(item.quantity)}</td>
              <td className="text-right">{formatMoney(item.unitPrice)}</td>
              <td className="text-right" style={{ color: "#e67e22" }}>
                {item.discountRate
                  ? `${Math.round(item.discountRate * 10) / 10}%`
                  : "-"}
              </td>
              <td className="text-right" style={{ color: "#e67e22" }}>
                {item.discountAmount ? formatMoney(item.discountAmount) : "-"}
              </td>
              <td className="text-right" style={{ color: "#c0392b" }}>
                {item.taxRate ? `${item.taxRate}%` : "0%"}
              </td>
              <td className="text-right" style={{ color: "#c0392b" }}>
                {item.taxAmount ? formatMoney(item.taxAmount) : "-"}
              </td>
              <td
                className="text-right"
                style={{ fontWeight: "bold", color: "#1A6B3C" }}
              >
                {formatMoney(item.totalAmount)}
              </td>
            </tr>
          ))}
          {/* Empty rows for blank form */}
          {data.items.length < 5 &&
            Array.from({ length: 5 - data.items.length }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td style={{ height: "22px" }}></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            ))}
        </tbody>
      </table>

      {/* TOTALS */}
      <div className="total-box">
        <div className="total-item">
          <div className="label">CỘNG TIỀN HÀNG</div>
          <div className="value">{formatMoney(data.totalAmount)}</div>
        </div>
        <div className="total-item">
          <div className="label" style={{ color: "#e67e22" }}>
            TRỪ GIẢM GIÁ
          </div>
          <div className="value" style={{ color: "#e67e22" }}>
            ({formatMoney(data.totalDiscount)})
          </div>
        </div>
        <div className="total-item">
          <div className="label" style={{ color: "#c0392b" }}>
            CỘNG TIỀN THUẾ
          </div>
          <div className="value" style={{ color: "#c0392b" }}>
            {formatMoney(data.totalTax)}
          </div>
        </div>
        <div
          className="total-item"
          style={{ borderLeft: "2px solid #1A6B3C", paddingLeft: "16px" }}
        >
          <div className="label" style={{ color: "#1A6B3C" }}>
            TỔNG CỘNG THANH TOÁN
          </div>
          <div className="value" style={{ fontSize: "16px", color: "#1A6B3C" }}>
            {formatMoney(data.finalAmount)} VNĐ
          </div>
        </div>
      </div>

      <div className="words-amount">
        Bằng chữ: <em>{toWords(Math.round(data.finalAmount))}</em>
      </div>

      {/* SIGNATURES */}
      <div className="footer-grid" style={{ marginTop: "36px" }}>
        <div className="sign-box">
          <div className="sign-title">NGƯỜI LẬP PHIẾU</div>
          <div className="sign-name">(Ký, ghi rõ họ tên)</div>
        </div>
        <div className="sign-box">
          <div className="sign-title">KHÁCH HÀNG</div>
          <div className="sign-name">(Ký, ghi rõ họ tên)</div>
        </div>
        <div className="sign-box">
          <div className="sign-title">TRƯỞNG BỘ PHẬN / GIÁM ĐỐC</div>
          <div className="sign-name">(Ký, ghi rõ họ tên)</div>
        </div>
      </div>

      <div
        style={{
          borderTop: "1px dashed #ccc",
          marginTop: "24px",
          paddingTop: "8px",
          fontSize: "10px",
          color: "#888",
          textAlign: "center",
        }}
      >
        Tài liệu được tạo tự động từ hệ thống HRFlow —{" "}
        {new Date().toLocaleString("vi-VN")}
      </div>
    </div>
  );
});

SaleOrderPrintTemplate.displayName = "SaleOrderPrintTemplate";
