import React from "react";
import { EmailTemplateHTML } from "./EmailTemplateHTML";

interface EmailTemplateProps {
  candidateName: string;
  position: string;
  interviewDate?: string;
  interviewLocation?: string;
  interviewer?: string;
  startDate?: string;
  salary?: string;
  contactPerson?: string;
  contactPhone?: string;
}

// Template cho email mời phỏng vấn
export const InterviewInvitationTemplate: React.FC<EmailTemplateProps> = ({
  candidateName,
  position,
  interviewDate = "Sẽ thông báo sau",
  interviewLocation = "66 An Dương Vương, P. An Lạc, TP. HCM",
  interviewer = "HR Manager",
  _contactPerson = "Chị Ngọc",
  _contactPhone = "0919 534 349",
}) => {
  const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời phỏng vấn</title>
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
            background-color: #e3f2fd;
            padding: 10px;
            border: 2px solid #2196f3;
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
        .important-note {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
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
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời phỏng vấn</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">CÔNG TY TNHH KIÊN THÀNH TÍN</div>

    <div class="salutation">
        Kính gửi: ${candidateName},
    </div>

    <p>
        Bộ phận Hành chính – Nhân sự CÔNG TY TNHH KIÊN THÀNH TÍN xin gửi lời chúc mừng đến ${candidateName} 
        đã được chọn để tham gia phỏng vấn cho vị trí công việc.
    </p>

    <div class="position-highlight">
        >>> ${position} <<<
    </div>

    <div class="section-title">CHI TIẾT PHỎNG VẤN:</div>
    <div class="divider"></div>

    <div class="info-item">
        <strong>• Thời gian:</strong> ${interviewDate}
    </div>
    <div class="info-item">
        <strong>• Địa điểm:</strong> ${interviewLocation}
    </div>
    <div class="info-item">
        <strong>• Người phỏng vấn:</strong> ${interviewer}
    </div>
    <div class="info-item">
        <strong>• Liên hệ:</strong> ${contactPerson} – ${contactPhone}
    </div>

    <div class="important-note">
        <p><strong>Lưu ý:</strong></p>
        <ul>
            <li>Vui lòng đến trước 15 phút so với giờ hẹn</li>
            <li>Mang theo CV và các giấy tờ liên quan</li>
            <li>Trang phục lịch sự, chuyên nghiệp</li>
            <li>Nếu có thay đổi, vui lòng liên hệ sớm</li>
        </ul>
    </div>

    <p>
        Chúng tôi rất mong được gặp ${candidateName} và hy vọng buổi phỏng vấn sẽ diễn ra tốt đẹp.
    </p>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với Kiên Thành Tín!</strong></div>
        <div>Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com</div>
    </div>
</body>
</html>
  `;

  return (
    <div>
      <h3>Interview Invitation Email Template</h3>
      <div
        dangerouslySetInnerHTML={{ __html: sanitizeEmailHTML(htmlContent) }}
        style={{
          border: "1px solid #ddd",
          padding: "20px",
          borderRadius: "8px",
          backgroundColor: "#fff",
        }}
      />
    </div>
  );
};

// Template cho email từ chối
export const RejectionTemplate: React.FC<EmailTemplateProps> = ({
  candidateName,
  position,
  _contactPerson = "Chị Ngọc",
  _contactPhone = "0919 534 349",
}) => {
  const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thông báo kết quả ứng tuyển</title>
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
            background-color: #ffebee;
            padding: 10px;
            border: 2px solid #f44336;
            text-align: center;
            font-weight: bold;
            font-size: 18px;
            margin: 20px 0;
        }
        .thank-you-note {
            background-color: #f3e5f5;
            border: 1px solid #e1bee7;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .future-opportunity {
            background-color: #e8f5e8;
            border: 1px solid #c8e6c9;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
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
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thông báo kết quả ứng tuyển</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">CÔNG TY TNHH KIÊN THÀNH TÍN</div>

    <div class="salutation">
        Kính gửi: ${candidateName},
    </div>

    <p>
        Cảm ơn ${candidateName} đã quan tâm đến vị trí công việc tại CÔNG TY TNHH KIÊN THÀNH TÍN.
    </p>

    <div class="position-highlight">
        >>> ${position} <<<
    </div>

    <div class="thank-you-note">
        <p>
            Sau khi xem xét kỹ lưỡng hồ sơ và quá trình phỏng vấn của ${candidateName}, 
            chúng tôi rất tiếc phải thông báo rằng chúng tôi không thể tiến hành với đơn ứng tuyển 
            của ${candidateName} vào lúc này.
        </p>
    </div>

    <div class="future-opportunity">
        <p>
            <strong>Chúng tôi đánh giá cao:</strong>
        </p>
        <ul>
            <li>Sự quan tâm của ${candidateName} đến công ty chúng tôi</li>
            <li>Thời gian và công sức ${candidateName} đã dành cho quá trình ứng tuyển</li>
            <li>Những kỹ năng và kinh nghiệm ${candidateName} đã chia sẻ</li>
        </ul>
        <p>
            Chúng tôi sẽ lưu hồ sơ của ${candidateName} và có thể liên hệ lại trong tương lai 
            khi có vị trí phù hợp.
        </p>
    </div>

    <p>
        Chúng tôi chúc ${candidateName} thành công trong sự nghiệp và tìm được cơ hội phù hợp.
    </p>

    <div class="signature">
        <div class="signature-line">Trân trọng,</div>
        <div class="signature-line">Phòng Nhân sự</div>
        <div class="signature-line">Bộ phận Hành chính – Nhân sự</div>
        <div class="signature-line"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></div>
    </div>

    <div class="footer">
        <div><strong>Cảm ơn bạn đã quan tâm đến Kiên Thành Tín!</strong></div>
        <div>Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com</div>
    </div>
</body>
</html>
  `;

  return (
    <div>
      <h3>Rejection Email Template</h3>
      <div
        dangerouslySetInnerHTML={{ __html: sanitizeEmailHTML(htmlContent) }}
        style={{
          border: "1px solid #ddd",
          padding: "20px",
          borderRadius: "8px",
          backgroundColor: "#fff",
        }}
      />
    </div>
  );
};

// Component chính để hiển thị tất cả templates
export const EmailTemplates: React.FC = () => {
  const sampleData = {
    candidateName: "Khôi Minh Đặng",
    position: "IT Staff",
    interviewDate: "15/08/2025 - 14:00",
    interviewLocation: "66 An Dương Vương, P. An Lạc, TP. HCM",
    interviewer: "HR Manager",
    startDate: "01/09/2025",
    salary: "15,000,000 VNĐ/tháng",
    contactPerson: "Chị Ngọc",
    contactPhone: "0919 534 349",
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Email Templates Preview</h2>

      <div style={{ marginBottom: "40px" }}>
        <InterviewInvitationTemplate {...sampleData} />
      </div>

      <div style={{ marginBottom: "40px" }}>
        <EmailTemplateHTML {...sampleData} />
      </div>

      <div style={{ marginBottom: "40px" }}>
        <RejectionTemplate {...sampleData} />
      </div>
    </div>
  );
};

export default EmailTemplates;
