import React from "react";
import { sanitizeEmailHTML } from "@/utils/htmlSanitizer";

interface EmailTemplateHTMLProps {
  candidateName: string;
  position: string;
  startDate?: string;
  location?: string;
  salary?: string;
  contactPerson?: string;
  contactPhone?: string;
}

export const EmailTemplateHTML: React.FC<EmailTemplateHTMLProps> = ({
  candidateName,
  position,
  startDate = "Sẽ thông báo sau",
  location = "66 An Dương Vương, P. An Lạc, TP. HCM",
  salary = "Sẽ thông báo sau",
  contactPerson = "Chị Ngọc",
  contactPhone = "0919 534 349",
}) => {
  const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời nhận việc</title>
    <style>
        body {
            font-family: 'Times New Roman', serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #ffffff;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .title {
            font-size: 24px;
            font-weight: bold;
            text-transform: uppercase;
            margin-bottom: 10px;
            color: #000;
        }
        .divider {
            border-top: 2px solid #000;
            margin: 20px 0;
        }
        .company-name {
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 20px;
        }
        .salutation {
            font-weight: bold;
            margin-bottom: 20px;
        }
        .position-highlight {
            background-color: #ffffcc;
            padding: 10px;
            border: 2px solid #ffcc00;
            text-align: center;
            font-weight: bold;
            font-size: 18px;
            margin: 20px 0;
        }
        .section-title {
            font-weight: bold;
            font-size: 16px;
            margin: 25px 0 15px 0;
            color: #000;
        }
        .info-item {
            margin: 8px 0;
            padding-left: 20px;
        }
        .info-item strong {
            color: #000;
        }
        .document-list {
            margin: 15px 0;
        }
        .document-item {
            margin: 8px 0;
            padding-left: 20px;
        }
        .important-note {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .welcome-message {
            background-color: #d4edda;
            border: 1px solid #c3e6cb;
            padding: 15px;
            margin: 20px 0;
            text-align: center;
            font-weight: bold;
            color: #155724;
        }
        .signature {
            margin-top: 30px;
        }
        .signature-line {
            margin: 5px 0;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 14px;
            color: #666;
        }
        .contact-info {
            margin-top: 10px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời nhận việc</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">CÔNG TY TNHH KIÊN THÀNH TÍN</div>

    <div class="salutation">
        Chúc mừng ${candidateName}<br>
        Kính gửi: ${candidateName},
    </div>

    <p>
        Bộ phận Hành chính – Nhân sự CÔNG TY TNHH KIÊN THÀNH TÍN xin gửi lời chúc mừng đến ${candidateName} 
        đã được đánh giá cao về kỹ năng, thái độ và sự phù hợp với vị trí công việc.
    </p>

    <div class="position-highlight">
        >>> ${position} <<<
    </div>

    <p>
        Chúng tôi trân trọng mời ${candidateName} gia nhập đội ngũ nhân viên Kiên Thành Tín để cùng phát triển bền vững.
    </p>

    <div class="section-title">THÔNG TIN NHẬN VIỆC CỤ THỂ:</div>
    <div class="divider"></div>

    <div class="info-item">
        <strong>• Thời gian nhận việc:</strong> ${startDate}
    </div>
    <div class="info-item">
        <strong>• Địa điểm:</strong> ${location}
    </div>
    <div class="info-item">
        <strong>• Người liên hệ:</strong> ${contactPerson} – ${contactPhone}
    </div>
    <div class="info-item">
        <strong>• Mức lương:</strong> ${salary}
    </div>

    <div class="section-title">HỒ SƠ CẦN BỔ SUNG KHI NHẬN VIỆC:</div>
    <div class="divider"></div>

    <div class="document-list">
        <div class="document-item">01 Đơn xin việc (bản chính)</div>
        <div class="document-item">01 Sơ yếu lý lịch có xác nhận của địa phương</div>
        <div class="document-item">01 Bản sao CCCD (sao y công chứng)</div>
        <div class="document-item">01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)</div>
        <div class="document-item">01 Bản sao bằng cấp/chứng chỉ liên quan</div>
        <div class="document-item">01 Ảnh thẻ 3x4 (file hoặc bản in)</div>
        <div class="document-item">Tài khoản ngân hàng Sacombank - công ty chuyển lương qua ngân hàng này</div>
    </div>

    <div class="section-title">GHI CHÚ QUAN TRỌNG:</div>
    <div class="divider"></div>

    <div class="important-note">
        <p>
            Nếu có thắc mắc hoặc cần điều chỉnh thông tin, vui lòng phản hồi sớm để chúng tôi hỗ trợ.
        </p>
        <div class="welcome-message">
            CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN ${candidateName} GIA NHẬP ĐẠI GIA ĐÌNH KIÊN THÀNH TÍN!
        </div>
        <p>Chúc ${candidateName} thành công!</p>
    </div>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự, HR Manager</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với Kiên Thành Tín!</strong></div>
        <div class="contact-info">
            Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com
        </div>
    </div>
</body>
</html>
  `;

  return (
    <div>
      <h3>Email Template Preview</h3>
      <div
        dangerouslySetInnerHTML={{ __html: sanitizeEmailHTML(htmlContent) }}
        style={{
          border: "1px solid #ddd",
          padding: "20px",
          borderRadius: "8px",
          backgroundColor: "#fff",
        }}
      />

      <div style={{ marginTop: "20px" }}>
        <h4>HTML Code:</h4>
        <pre
          style={{
            backgroundColor: "#f5f5f5",
            padding: "15px",
            borderRadius: "5px",
            overflow: "auto",
            maxHeight: "400px",
          }}
        >
          {htmlContent}
        </pre>
      </div>
    </div>
  );
};

export default EmailTemplateHTML;
