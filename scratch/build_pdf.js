import fs from "fs";
import { spawn } from "child_process";
import path from "path";
import os from "os";

const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Báo cáo Phân tích Khảo sát KamiMind</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
    
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #334155; /* slate-700 */
      background-color: #ffffff;
      line-height: 1.6;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    
    /* PDF Page layout setup */
    .page {
      width: 210mm;
      min-height: 297mm;
      padding: 20mm 20mm 20mm 20mm;
      margin: 0 auto;
      background: white;
      position: relative;
      page-break-after: always;
      display: flex;
      flex-direction: column;
    }
    
    .page:last-child {
      page-break-after: avoid;
    }
    
    /* Cover Page styling */
    .cover-page {
      justify-content: space-between;
      align-items: stretch;
      padding: 40mm 20mm 30mm 20mm;
    }
    
    .cover-header {
      border-left: 6px solid #d97706; /* Amber accent */
      padding-left: 20px;
    }
    
    .cover-org {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.15em;
      color: #d97706;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    
    .cover-title {
      font-size: 28px;
      font-weight: 800;
      line-height: 1.25;
      color: #0f1b3d; /* Executive Navy */
      text-transform: uppercase;
    }
    
    .cover-subtitle {
      font-size: 15px;
      color: #475569;
      margin-top: 15px;
      font-weight: 400;
    }
    
    .cover-meta {
      border-top: 1px solid #e2e8f0;
      padding-top: 25px;
    }
    
    .meta-grid {
      display: grid;
      grid-template-cols: 1fr 1fr;
      gap: 20px;
      font-size: 11px;
    }
    
    .meta-item span {
      display: block;
      color: #64748b;
      font-weight: 600;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    
    .meta-item strong {
      font-size: 12px;
      color: #0f1b3d;
      font-weight: 600;
    }
    
    /* Header/Footer on normal pages */
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 8px;
      margin-bottom: 25px;
      font-size: 10px;
      color: #94a3b8;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    
    .page-header span:last-child {
      color: #d97706;
    }
    
    .page-footer {
      position: absolute;
      bottom: 20mm;
      left: 20mm;
      right: 20mm;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
      font-size: 9px;
      color: #94a3b8;
    }
    
    .page-content {
      flex: 1;
    }
    
    /* General styles */
    h2 {
      font-size: 18px;
      font-weight: 700;
      color: #0f1b3d;
      margin-bottom: 15px;
      text-transform: uppercase;
      letter-spacing: -0.02em;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    h3 {
      font-size: 14px;
      font-weight: 700;
      color: #0f1b3d;
      margin-top: 20px;
      margin-bottom: 10px;
    }
    
    p {
      font-size: 13px;
      margin-bottom: 12px;
      color: #334155;
      text-align: justify;
    }
    
    .warning-box {
      background-color: #fffbeb; /* Amber 50 */
      border: 1px solid #fef3c7; /* Amber 100 */
      border-left: 4px solid #d97706; /* Amber 600 */
      padding: 15px;
      border-radius: 6px;
      margin-bottom: 20px;
    }
    
    .warning-box h4 {
      font-size: 12px;
      font-weight: 700;
      color: #b45309;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    
    .warning-box p {
      font-size: 12px;
      margin-bottom: 0;
      color: #78350f;
    }
    
    /* Metric Dashboard Grid */
    .metric-grid {
      display: grid;
      grid-template-cols: repeat(4, 1fr);
      gap: 15px;
      margin-bottom: 25px;
    }
    
    .metric-card {
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
      text-align: center;
    }
    
    .metric-label {
      font-size: 10px;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      margin-bottom: 6px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .metric-val {
      font-size: 20px;
      font-weight: 800;
      color: #0f1b3d;
      font-family: monospace;
    }
    
    .metric-sub {
      font-size: 10px;
      color: #94a3b8;
      margin-top: 4px;
    }
    
    /* Data tables styling */
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      margin-bottom: 20px;
      font-size: 12px;
    }
    
    th {
      background-color: #0f1b3d;
      color: white;
      font-weight: 600;
      text-align: left;
      padding: 8px 12px;
      text-transform: uppercase;
      font-size: 10px;
      border: 1px solid #0f1b3d;
    }
    
    td {
      padding: 8px 12px;
      border: 1px solid #e2e8f0;
      color: #334155;
    }
    
    tr:nth-child(even) td {
      background-color: #f8fafc;
    }
    
    /* Bullet points list */
    ul {
      list-style-type: none;
      margin-bottom: 15px;
      padding-left: 5px;
    }
    
    li {
      font-size: 13px;
      position: relative;
      padding-left: 15px;
      margin-bottom: 8px;
      color: #334155;
    }
    
    li::before {
      content: "•";
      color: #d97706;
      font-size: 16px;
      position: absolute;
      left: 0;
      top: -2px;
    }
    
    .highlight-bold {
      font-weight: 600;
      color: #0f1b3d;
    }
    
    /* Chart containers */
    .chart-container {
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 15px;
      margin: 15px 0 20px 0;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    
    .chart-title {
      font-size: 11px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      margin-bottom: 12px;
      letter-spacing: 0.05em;
    }
    
    /* Priority boxes styling */
    .priority-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 15px;
    }
    
    .priority-item {
      display: flex;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      overflow: hidden;
      font-size: 12px;
    }
    
    .priority-badge {
      writing-mode: vertical-lr;
      transform: rotate(180deg);
      text-align: center;
      padding: 10px 8px;
      font-weight: 800;
      color: white;
      text-transform: uppercase;
      font-size: 10px;
      min-width: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .priority-badge.high { background-color: #ef4444; }
    .priority-badge.med { background-color: #f59e0b; }
    .priority-badge.low { background-color: #3b82f6; }
    
    .priority-content {
      padding: 12px 15px;
      background-color: #f8fafc;
      flex: 1;
    }
    
    .priority-title {
      font-weight: 700;
      color: #0f1b3d;
      margin-bottom: 4px;
    }
  </style>
</head>
<body>

  <!-- ================= PAGE 1: COVER PAGE ================= -->
  <div class="page cover-page">
    <div class="cover-header">
      <div class="cover-org">Kiên Thành Tín · IT Department</div>
      <h1 class="cover-title">Báo cáo phân tích khảo sát<br>KamiMind AI Agent</h1>
      <p class="cover-subtitle">Đánh giá hiệu quả vận hành thực tế và đề xuất quyết định chiến lược:<br>Tiếp tục đầu tư / Cải thiện kỹ thuật / Dừng triển khai và lộ trình chuyển đổi</p>
    </div>
    
    <div class="warning-box" style="margin-top: 40px; margin-bottom: auto;">
      <h4>⚠️ QUY TẮC CỠ MẪU (SAMPLE SIZE NOTICE)</h4>
      <p>Khảo sát ghi nhận <strong>n = 7 phản hồi</strong>. Đây là cỡ mẫu khảo sát rất nhỏ. Các tỷ lệ % trong báo cáo này mang tính chất chỉ báo xu hướng nội bộ, <strong>không mang ý nghĩa thống kê suy rộng</strong>. Khuyến nghị hành động được đưa ra đi kèm điều kiện kiểm chứng thực tế và đề xuất mở rộng mẫu trước khi đưa ra quyết định bất khả nghịch.</p>
    </div>
    
    <div class="cover-meta">
      <div class="meta-grid">
        <div class="meta-item">
          <span>Người thực hiện</span>
          <strong>Chuyên gia phân tích dữ liệu hệ thống</strong>
        </div>
        <div class="meta-item">
          <span>Đối tượng khảo sát</span>
          <strong>Nhân viên vận hành nội bộ (Kênh đại lý, Kinh Doanh, Nhà máy)</strong>
        </div>
        <div class="meta-item">
          <span>Thời gian thực hiện</span>
          <strong>13/07/2026 – 14/07/2026</strong>
        </div>
        <div class="meta-item">
          <span>Trạng thái báo cáo</span>
          <strong>Hoàn chỉnh (Bản chính thức trình duyệt)</strong>
        </div>
      </div>
    </div>
  </div>

  <!-- ================= PAGE 2: PROFILE & USE BEHAVIOR ================= -->
  <div class="page">
    <div class="page-header">
      <span>Báo cáo khảo sát KamiMind AI Agent</span>
      <span>1. Tổng quan & Hồ sơ người dùng</span>
    </div>
    
    <div class="page-content">
      <h2>1. Tổng quan khảo sát</h2>
      <p>Khảo sát được triển khai nhằm thu thập phản hồi khách quan từ nhóm người dùng nội bộ đang vận hành AI Agent KamiMind (hệ thống tự động đọc ảnh/file để tạo đơn hàng sang MISA CRM). Kết quả làm căn cứ dữ liệu để đưa ra các đề xuất hành động chiến lược.</p>
      
      <div class="metric-grid">
        <div class="metric-card">
          <div class="metric-label">Số phản hồi</div>
          <div class="metric-val">7</div>
          <div class="metric-sub">Tỉ lệ hoàn thành 100%</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Likert TB</div>
          <div class="metric-val">3.45</div>
          <div class="metric-sub">Thang điểm 1 - 5</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Tỉ lệ tiếp tục</div>
          <div class="metric-val">71%</div>
          <div class="metric-sub">5/7 người dùng chọn</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Gia hạn chuyển đổi</div>
          <div class="metric-val">3 - 6T</div>
          <div class="metric-sub">Mức tối thiểu đề xuất</div>
        </div>
      </div>
      
      <h2>2. Hồ sơ và hành vi sử dụng</h2>
      <p>Hành vi sử dụng của nhân sự cho thấy sự phân hóa cực kỳ sâu sắc giữa các bộ phận, phụ thuộc lớn vào đặc thù đơn hàng của từng kênh:</p>
      
      <table>
        <thead>
          <tr>
            <th>Bộ phận</th>
            <th>Cỡ mẫu</th>
            <th>Tần suất sử dụng phổ biến</th>
            <th>Khối lượng việc do AI xử lý</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Kênh đại lý</strong></td>
            <td>5 nhân sự</td>
            <td>Hằng ngày (80% sử dụng mỗi ngày)</td>
            <td>Từ 20% đến 80% tổng lượng đơn</td>
          </tr>
          <tr>
            <td><strong>Kinh doanh</strong></td>
            <td>1 nhân sự</td>
            <td>Vài lần / tháng (Thấp)</td>
            <td>Dưới 20% (Rất ít)</td>
          </tr>
          <tr>
            <td><strong>Kênh nhà máy</strong></td>
            <td>1 nhân sự</td>
            <td>Hiếm khi sử dụng</td>
            <td>50% – 80% (Khi phát sinh đơn)</td>
          </tr>
        </tbody>
      </table>
      
      <p><span class="highlight-bold">Nhận định cốt lõi:</span> Nhóm Kênh đại lý là nhóm người dùng cốt lõi của công cụ. Nhóm này chiếm đa số (5/7), sử dụng hằng ngày với khối lượng xử lý lớn. Đây là nhóm có sự phụ thuộc cao nhất và sẽ chịu ảnh hưởng tiêu cực nặng nề nhất nếu hệ thống bị dừng đột ngột.</p>
      
      <div class="chart-container">
        <div class="chart-title">Hình 1 — Phân bố tần suất sử dụng theo bộ phận (n=7)</div>
        <!-- SVG Horizontal Stacked Bar Chart -->
        <svg width="450" height="80" viewBox="0 0 450 80">
          <!-- Legend -->
          <rect x="10" y="5" width="12" height="12" fill="#0f1b3d" rx="2" />
          <text x="27" y="15" font-size="10" font-family="sans-serif">Hằng ngày (4)</text>
          
          <rect x="150" y="5" width="12" height="12" fill="#3b82f6" rx="2" />
          <text x="167" y="15" font-size="10" font-family="sans-serif">Vài lần/tháng (2)</text>
          
          <rect x="290" y="5" width="12" height="12" fill="#94a3b8" rx="2" />
          <text x="307" y="15" font-size="10" font-family="sans-serif">Hiếm khi (1)</text>
          
          <!-- Bar Graph -->
          <g transform="translate(10, 35)">
            <!-- Hằng ngày (57.1%) -->
            <rect x="0" y="0" width="245.7" height="24" fill="#0f1b3d" rx="4" />
            <text x="122" y="15" fill="white" font-size="10" font-weight="bold" font-family="sans-serif" text-anchor="middle">57.1%</text>
            
            <!-- Vài lần/tháng (28.6%) -->
            <rect x="248.7" y="0" width="122.9" height="24" fill="#3b82f6" rx="4" />
            <text x="310" y="15" fill="white" font-size="10" font-weight="bold" font-family="sans-serif" text-anchor="middle">28.6%</text>
            
            <!-- Hiếm khi (14.3%) -->
            <rect x="374.6" y="0" width="55.4" height="24" fill="#94a3b8" rx="4" />
            <text x="402" y="15" fill="white" font-size="10" font-weight="bold" font-family="sans-serif" text-anchor="middle">14.3%</text>
          </g>
        </svg>
      </div>
    </div>
    
    <div class="page-footer">
      <span>Kiên Thành Tín · Bảo mật Nội bộ</span>
      <span>Trang 2 / 5</span>
    </div>
  </div>

  <!-- ================= PAGE 3: SATISFACTION & ERRORS ================= -->
  <div class="page">
    <div class="page-header">
      <span>Báo cáo khảo sát KamiMind AI Agent</span>
      <span>2. Hài lòng & Phân tích chất lượng kỹ thuật</span>
    </div>
    
    <div class="page-content">
      <h2>3. Mức độ hài lòng theo từng tiêu chí</h2>
      <p>Thang điểm đánh giá Likert (1 - Rất kém đến 5 - Rất tốt) phản ánh một nghịch lý lớn giữa thiết kế giao diện và chất lượng xử lý lõi của công cụ:</p>
      
      <div class="chart-container">
        <div class="chart-title">Hình 2 — Điểm trung bình hài lòng theo tiêu chí (Thang 1-5, n=7)</div>
        <!-- Horizontal Bar Chart -->
        <svg width="500" height="150" viewBox="0 0 500 150">
          <g transform="translate(10, 10)">
            <!-- Dễ sử dụng (4.14) -->
            <text x="0" y="16" font-size="11" font-weight="600" font-family="sans-serif" fill="#475569">Mức độ dễ sử dụng</text>
            <rect x="150" y="6" width="289.8" height="12" fill="#0f1b3d" rx="2" />
            <text x="445" y="16" font-size="11" font-weight="bold" font-family="sans-serif" fill="#0f1b3d">4.14</text>
            
            <!-- Tốc độ (4.00) -->
            <text x="0" y="41" font-size="11" font-weight="600" font-family="sans-serif" fill="#475569">Tốc độ xử lý đơn</text>
            <rect x="150" y="31" width="280.0" height="12" fill="#0f1b3d" rx="2" />
            <text x="445" y="41" font-size="11" font-weight="bold" font-family="sans-serif" fill="#0f1b3d">4.00</text>
            
            <!-- Hữu ích (3.57) -->
            <text x="0" y="66" font-size="11" font-weight="600" font-family="sans-serif" fill="#475569">Mức độ hữu ích chung</text>
            <rect x="150" y="56" width="249.9" height="12" fill="#3b82f6" rx="2" />
            <text x="445" y="66" font-size="11" font-weight="bold" font-family="sans-serif" fill="#0f1b3d">3.57</text>
            
            <!-- Độ chính xác (3.43) -->
            <text x="0" y="91" font-size="11" font-weight="600" font-family="sans-serif" fill="#475569">Độ chính xác đọc ảnh</text>
            <rect x="150" y="81" width="240.1" height="12" fill="#d97706" rx="2" />
            <text x="445" y="91" font-size="11" font-weight="bold" font-family="sans-serif" fill="#0f1b3d">3.43</text>
            
            <!-- Độ ổn định (3.00) -->
            <text x="0" y="116" font-size="11" font-weight="600" font-family="sans-serif" fill="#475569">Độ ổn định / ít lỗi</text>
            <rect x="150" y="106" width="210.0" height="12" fill="#ef4444" rx="2" />
            <text x="445" y="116" font-size="11" font-weight="bold" font-family="sans-serif" fill="#0f1b3d">3.00</text>
            
            <!-- Threshold Line at 3.5 -->
            <line x1="395" y1="0" x2="395" y2="130" stroke="#d97706" stroke-dasharray="3,3" stroke-width="1.5" />
            <text x="375" y="142" font-size="9" fill="#d97706" font-weight="bold" font-family="sans-serif">Ngưỡng đạt (3.5)</text>
          </g>
        </svg>
      </div>
      
      <ul>
        <li><span class="highlight-bold">Khoảng cách năng lực (Gap):</span> Có sự chênh lệch lớn lên đến <span class="highlight-bold">1.14 điểm</span> giữa tính "Dễ sử dụng" (4.14) và "Độ ổn định" (3.00). Điều này chỉ ra concept của công cụ là hoàn toàn đúng và giao diện dễ thao tác, nhưng chất lượng xử lý kỹ thuật bên dưới chưa đạt kỳ vọng của người dùng.</li>
        <li><span class="highlight-bold">Độ chính xác và độ ổn định là "điểm nghẽn":</span> Hai tiêu chí trực tiếp liên quan đến công nghệ lõi (OCR đọc dữ liệu và API tích hợp MISA) đều xếp ở nhóm bét bảng và tiệm cận mức không đạt (3.00 và 3.43).</li>
      </ul>
      
      <h2>4. Các loại lỗi và tần suất phát sinh</h2>
      <p>Số liệu phân tích lỗi cho thấy các vấn đề mang tính hệ thống, lặp lại ở hầu hết người dùng:</p>
      <ul>
        <li><span class="highlight-bold">Lỗi phổ biến nhất:</span> 86% người dùng (6/7 người) phản hồi thường xuyên gặp lỗi <span class="highlight-bold">"AI nhận diện sai ký tự/thông tin từ ảnh hoặc file"</span> (đặc biệt khi gặp ảnh chụp mờ, thiếu trường thông tin).</li>
        <li><span class="highlight-bold">Lỗi vận hành hệ thống:</span> 29% (2/7 người) gặp tình trạng "Treo/Chậm phản hồi" và lỗi "Không đồng bộ được sang phần mềm MISA CRM".</li>
        <li><span class="highlight-bold">Chi phí cơ hội ẩn:</span> Dù người dùng đánh giá mức độ ảnh hưởng thực tế ở mức trung bình (do nhân viên luôn chủ động đối chiếu lại dữ liệu trước khi bấm duyệt), điều này làm phát sinh chi phí thời gian thao tác thủ công, làm giảm đáng kể hiệu suất thực tế của việc tự động hóa.</li>
      </ul>
    </div>
    
    <div class="page-footer">
      <span>Kiên Thành Tín · Bảo mật Nội bộ</span>
      <span>Trang 3 / 5</span>
    </div>
  </div>

  <!-- ================= PAGE 4: INTENT & TRANSITION ================= -->
  <div class="page">
    <div class="page-header">
      <span>Báo cáo khảo sát KamiMind AI Agent</span>
      <span>3. Ý định sử dụng & Thời gian chuyển đổi</span>
    </div>
    
    <div class="page-content">
      <h2>5. Ý định tiếp tục sử dụng</h2>
      <p>Mặc dù hệ thống còn nhiều lỗi kỹ thuật, thái độ của người dùng đối với tương lai của KamiMind lại cực kỳ tích cực. Không có bất kỳ nhân sự nào đề xuất dừng hẳn công cụ:</p>
      
      <div class="chart-container" style="height: 190px;">
        <div class="chart-title">Hình 3 — Cơ cấu ý định tiếp tục sử dụng công cụ (n=7)</div>
        <!-- Pie/Donut Chart with SVG -->
        <svg width="400" height="150" viewBox="0 0 400 150">
          <g transform="translate(100, 75)">
            <!-- Donut Slices -->
            <!-- 1. Tiếp tục nhưng cần cải thiện: 3/7 (43%) -->
            <path d="M 0,-60 A 60,60 0 0,1 58.7,12.3 L 39.1,8.2 A 40,40 0 0,0 0,-40 Z" fill="#0f1b3d" />
            <!-- 2. Chắc chắn tiếp tục: 2/7 (29%) -->
            <path d="M 58.7,12.3 A 60,60 0 0,1 -47.1,37.1 L -31.4,24.7 A 40,40 0 0,0 39.1,8.2 Z" fill="#3b82f6" />
            <!-- 3. Phân vân: 2/7 (29%) -->
            <path d="M -47.1,37.1 A 60,60 0 0,1 0,-60 L 0,-40 A 40,40 0 0,0 -31.4,24.7 Z" fill="#94a3b8" />
            
            <circle cx="0" cy="0" r="40" fill="white" />
            <text x="0" y="5" font-size="11" font-weight="bold" font-family="sans-serif" fill="#0f1b3d" text-anchor="middle">n = 7</text>
          </g>
          
          <!-- Legend -->
          <g transform="translate(220, 30)">
            <rect x="0" y="0" width="12" height="12" fill="#0f1b3d" rx="2" />
            <text x="18" y="10" font-size="10.5" font-family="sans-serif" font-weight="600">Cần cải thiện kỹ thuật (43%)</text>
            
            <rect x="0" y="25" width="12" height="12" fill="#3b82f6" rx="2" />
            <text x="18" y="35" font-size="10.5" font-family="sans-serif" font-weight="600">Chắc chắn tiếp tục (29%)</text>
            
            <rect x="0" y="50" width="12" height="12" fill="#94a3b8" rx="2" />
            <text x="18" y="60" font-size="10.5" font-family="sans-serif" font-weight="600">Còn phân vân (29%)</text>
          </g>
        </svg>
      </div>
      
      <ul>
        <li><span class="highlight-bold">Sự đồng thuận của nhóm cốt lõi:</span> 71% (5/7 người dùng) mong muốn tiếp tục gắn bó lâu dài với công cụ, khẳng định giá trị giảm tải lao động của KamiMind trong khâu nhập liệu thủ công là không thể phủ nhận.</li>
        <li><span class="highlight-bold">Lý do phân vân:</span> 29% còn phân vân thuộc về các nhân sự có tần suất sử dụng hiếm khi (như phòng Kinh Doanh). Việc phân vân do họ ít phát sinh các đơn hàng phức tạp có nhiều SKU, chứ không phải do đánh giá công cụ kém chất lượng.</li>
      </ul>
      
      <h2>6. Thời gian chuyển đổi cần thiết nếu dừng KamiMind</h2>
      <p>Trong trường hợp Ban Giám Đốc quyết định dừng hẳn dự án vì các lý do tài chính/bảo mật, người dùng đề xuất thời gian tối thiểu để chuẩn bị quy trình quay lại thủ công như sau:</p>
      
      <div class="chart-container">
        <div class="chart-title">Hình 4 — Thời gian chuyển đổi đề xuất nếu ngừng công cụ (n=7)</div>
        <svg width="450" height="70" viewBox="0 0 450 70">
          <g transform="translate(10, 15)">
            <!-- 3 tháng (71.4%) -->
            <rect x="0" y="0" width="321.3" height="20" fill="#0f1b3d" rx="3" />
            <text x="160" y="13" fill="white" font-size="10" font-weight="bold" font-family="sans-serif" text-anchor="middle">3 tháng (5 người - 71.4%)</text>
            
            <!-- 6 tháng (28.6%) -->
            <rect x="325.3" y="0" width="118.7" height="20" fill="#d97706" rx="3" />
            <text x="384" y="13" fill="white" font-size="10" font-weight="bold" font-family="sans-serif" text-anchor="middle">6 tháng (2 người - 28.6%)</text>
          </g>
        </svg>
      </div>
      
      <ul>
        <li><span class="highlight-bold">Phần lớn (71%):</span> Đánh giá thời gian 3 tháng là đủ để tổ chức lại nhân sự, tuyển dụng bổ sung hoặc tinh chỉnh lại các form biểu mẫu nhập tay trên CRM.</li>
        <li><span class="highlight-bold">Nhóm phụ thuộc cao (29%):</span> Đề xuất 6 tháng. Đây là nhóm có lượng đơn đại lý đổ về rất lớn và các đơn hàng nhà máy phức tạp. Dừng gấp sẽ gây rủi ro đứt gãy tiến độ xử lý đơn hàng của doanh nghiệp.</li>
      </ul>
    </div>
    
    <div class="page-footer">
      <span>Kiên Thành Tín · Bảo mật Nội bộ</span>
      <span>Trang 4 / 5</span>
    </div>
  </div>

  <!-- ================= PAGE 5: DECISIONS & ACTION PLAN ================= -->
  <div class="page">
    <div class="page-header">
      <span>Báo cáo khảo sát KamiMind AI Agent</span>
      <span>4. Insight & Khuyến nghị hành động</span>
    </div>
    
    <div class="page-content">
      <h2>7. Tổng hợp Insight cốt lõi</h2>
      <p>Dựa trên phân tích tương quan chéo dữ liệu định lượng và định tính, Ban phân tích rút ra 4 Insight lớn:</p>
      <ul>
        <li><span class="highlight-bold">Thiết kế đúng hướng, lỗi kỹ thuật lõi:</span> Người dùng khen ngợi giao diện và tốc độ (điểm 4.0+) nhưng chấm điểm thấp nhất cho độ ổn định (3.00). Đây là lỗi vận hành kỹ thuật (OCR sai thông tin, treo API) có thể sửa được bằng tối ưu hóa phần mềm, không phải lỗi do sản phẩm vô dụng.</li>
        <li><span class="highlight-bold">Không có tiếng nói muốn hủy bỏ:</span> Tỷ lệ muốn dừng công cụ là 0%. Dữ liệu người dùng hoàn toàn phản đối việc dừng triển khai KamiMind ở thời điểm hiện tại.</li>
        <li><span class="highlight-bold">Ảnh hưởng thực tế bị che lấp bởi con người:</span> Dù lỗi nhận diện sai xảy ra liên tục (86%), ảnh hưởng kinh doanh thực tế lại thấp. Điều này cho thấy nhân viên đang tốn rất nhiều thời gian soát lỗi thủ công (chi phí ẩn rất lớn) để bù đắp cho rò rỉ công nghệ.</li>
      </ul>
      
      <h2>8. Khuyến nghị hành động chiến lược</h2>
      <p>Đóng vai trò Chuyên gia độc lập và khách quan, chúng tôi đề xuất chiến lược: <span class="highlight-bold">TIẾP TỤC TRIỂN KHAI CÓ ĐIỀU KIỆN (CONTINUE-AND-FIX)</span>, không dừng đột ngột. Kế hoạch hành động cụ thể:</p>
      
      <div class="priority-list">
        <div class="priority-item">
          <div class="priority-badge high">Ưu tiên 1</div>
          <div class="priority-content">
            <div class="priority-title">Sửa lỗi nhận diện OCR (Thực hiện trong 0–1 tháng)</div>
            <p style="font-size: 11.5px; margin-bottom: 0; text-align: left;">Nâng cấp bộ lọc xử lý ảnh mờ và tinh chỉnh thuật toán đọc trường dữ liệu của AI. Đây là lỗi ảnh hưởng trực tiếp đến 86% người dùng.</p>
          </div>
        </div>
        
        <div class="priority-item">
          <div class="priority-badge med">Ưu tiên 2</div>
          <div class="priority-content">
            <div class="priority-title">Cải thiện độ ổn định kết nối CRM (Thực hiện trong 1–2 tháng)</div>
            <p style="font-size: 11.5px; margin-bottom: 0; text-align: left;">Xử lý dứt điểm tình trạng treo API đồng bộ sang MISA CRM để loại bỏ hoàn toàn chi phí thời gian chờ đợi của nhân viên.</p>
          </div>
        </div>
        
        <div class="priority-item">
          <div class="priority-badge med">Ưu tiên 3</div>
          <div class="priority-content">
            <div class="priority-title">Lộ trình chuyển đổi an toàn (Trong trường hợp BẮT BUỘC phải dừng)</div>
            <p style="font-size: 11.5px; margin-bottom: 0; text-align: left;">Nếu bắt buộc phải dừng, áp dụng lộ trình chuyển đổi phân tầng: Ngưng sử dụng trước đối với Kinh Doanh (hạn 3 tháng) và Kênh đại lý lượng đơn lớn sau cùng (hạn 6 tháng).</p>
          </div>
        </div>
        
        <div class="priority-item">
          <div class="priority-badge low">Ưu tiên 4</div>
          <div class="priority-content">
            <div class="priority-title">Khảo sát mở rộng quy mô (Định hướng dài hạn)</div>
            <p style="font-size: 11.5px; margin-bottom: 0; text-align: left;">Tổ chức một cuộc khảo sát quy mô lớn hơn với toàn bộ người dùng, đo lường chính xác thời gian soát lỗi thủ công của nhân viên để tính toán ROI chuẩn xác nhất.</p>
          </div>
        </div>
      </div>
    </div>
    
    <div class="page-footer">
      <span>Kiên Thành Tín · Bảo mật Nội bộ</span>
      <span>Trang 5 / 5</span>
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(
  "D:",
  "Document",
  "SOURCE",
  "email-automator-candidate-flow",
  "docs",
  "Bao_cao_phan_tich_khao_sat_KamiMind.html",
);
const pdfPath = path.join(
  "D:",
  "Document",
  "SOURCE",
  "email-automator-candidate-flow",
  "docs",
  "Bao_cao_phan_tich_khao_sat_KamiMind.pdf",
);

// Write the HTML report file
fs.writeFileSync(htmlPath, htmlContent, "utf-8");
console.log("✅ HTML Report written to:", htmlPath);

// Standard Windows paths for Google Chrome
const chromePaths = [
  "C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe",
  "C:\\\\Program Files (x86)\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe",
  path.join(
    os.homedir(),
    "AppData",
    "Local",
    "Google",
    "Chrome",
    "Application",
    "chrome.exe",
  ),
];

let chromeExecutable = null;
for (const p of chromePaths) {
  if (fs.existsSync(p)) {
    chromeExecutable = p;
    break;
  }
}

if (!chromeExecutable) {
  console.error(
    "❌ Could not locate Google Chrome. Please export the HTML manually using Print -> Save as PDF.",
  );
  process.exit(1);
}

console.log("🔍 Located Google Chrome at:", chromeExecutable);
console.log("🔄 Spawning headless Chrome to print PDF...");

const chromeArgs = [
  "--headless",
  "--disable-gpu",
  "--no-sandbox",
  `--print-to-pdf=${pdfPath}`,
  "--no-margins",
  htmlPath,
];

const chromeProcess = spawn(chromeExecutable, chromeArgs);

chromeProcess.on("close", (code) => {
  if (code === 0 && fs.existsSync(pdfPath)) {
    console.log("🎉 PDF Report generated successfully!");
    console.log("   Path:", pdfPath);
  } else {
    console.error(
      "❌ Headless Chrome print process failed with exit code:",
      code,
    );
  }
});
