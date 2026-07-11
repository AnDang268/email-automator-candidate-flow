// Shared KPI and BSC Constants to prevent Temporal Dead Zone (TDZ) initialization order bugs.

export const KPI_NOTES: Record<string, string> = {
  "it-kpi-1": "Ngân sách còn dư 472.3M — cần rà soát các hạng mục Cloud, Camera, Zoom.",
  "it-kpi-2": "Blocker: chờ Misa phát triển trường số bao/số thùng để đồng bộ Kho ↔ CRM.",
  "it-kpi-3": "Cần Kho phối hợp UAT bản mobile để đóng KPI.",
  "it-kpi-4": "Scope change: BOD chuyển hướng sang dự án AI phân tích — IT không phát triển thêm.",
  "it-kpi-5": "Scope change: Cty đổi hướng tiếp cận — IT chuyển thành task tự nghiên cứu cá nhân.",
  "it-kpi-6": "Chậm trễ trong Q2. Đã chuyển toàn bộ kế hoạch đào tạo và triển khai tập trung sang Q3 để bứt phá."
};

export const FALLBACK_KPI_DEFINITIONS = {
  IT: [
    { 
      id: "it-kpi-1", 
      perspective: "Tài chính", 
      stt: 1, 
      objective: "Kiểm soát hiệu quả chi phí IT", 
      name: "Chi phí ngoài ngân sách IT năm 2026 không vượt quá 5%", 
      unit: "%", 
      weight: 0.05, 
      direction: "lower_better", 
      formula: "Ngân sách ≤ 105%", 
      formulaMath: "((CP thực tế - CP ngân sách) / CP ngân sách) * 100",
      target: 0.05, 
      targetText: "5%", 
      targetYear: "5%",
      targetQ1: "—",
      targetQ2: "—",
      targetQ3: "—",
      targetQ4: "—",
      responsibility: "IT", 
      notes: "tách: ổn định + đầu tư mới" 
    },
    { 
      id: "it-kpi-2", 
      perspective: "Khách hàng", 
      stt: 2, 
      objective: "Cải tiến hệ thống CRM", 
      name: "Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành", 
      unit: "%", 
      weight: 0.20, 
      direction: "higher_better", 
      formula: "Các tính năng thực tế của CRM so với yêu cầu trong năm 2026", 
      formulaMath: "",
      target: 1.0, 
      targetText: "100%", 
      targetYear: "100%",
      targetQ1: "—",
      targetQ2: "—",
      targetQ3: "—",
      targetQ4: "—",
      responsibility: "IT & MKT & KD", 
      notes: "- ZNS gửi thông báo qua Zalo cho khách hàng\n- Cổng thông tin đặt hàng trên CRM dành cho NPP\n- Email marketing / Tự động gửi Email/SMS chăm sóc KH\n- Báo cáo hiệu quả chăm sóc KH" 
    },
    { 
      id: "it-kpi-3", 
      perspective: "Quy trình nội bộ", 
      stt: 3, 
      objective: "Nâng cao hiệu quả quản lý & vận hành Kho", 
      name: "Launching APP kho đúng thời hạn", 
      unit: "Thời gian", 
      weight: 0.20, 
      direction: "higher_better", 
      formula: "Thời gian launching", 
      formulaMath: "",
      target: 1.0, 
      targetText: "Đạt Q2", 
      targetYear: "6",
      targetQ1: "6",
      targetQ2: "—",
      targetQ3: "—",
      targetQ4: "—",
      responsibility: "IT & KHO", 
      notes: "Launching APP kho đúng thời hạn" 
    },
    { 
      id: "it-kpi-4", 
      perspective: "Quy trình nội bộ", 
      stt: 4, 
      objective: "Nâng cao hiệu quả hoạt động mua hàng", 
      name: "Phát triển & triển khai APP dự báo mua hàng", 
      unit: "Ứng dụng", 
      weight: 0.25, 
      direction: "higher_better", 
      formula: "Hoàn thành đặt hàng & PP đưa vào sử dụng", 
      formulaMath: "",
      target: 1.0, 
      targetText: "1 (Q4)", 
      targetYear: "1",
      targetQ1: "—",
      targetQ2: "—",
      targetQ3: "1",
      targetQ4: "—",
      responsibility: "IT & PP", 
      notes: "Chi phí APP" 
    },
    { 
      id: "it-kpi-5", 
      perspective: "Học hỏi & Phát triển", 
      stt: 5, 
      objective: "Nâng cao kỹ năng phân tích với Machine Learning", 
      name: "Nâng cao năng lực phân tích data", 
      unit: "Khóa học", 
      weight: 0.05, 
      direction: "higher_better", 
      formula: "Số lượng khóa học hoàn thành", 
      formulaMath: "",
      target: 1.0, 
      targetText: "1 khóa", 
      targetYear: "1",
      targetQ1: "1",
      targetQ2: "—",
      targetQ3: "—",
      targetQ4: "—",
      responsibility: "IT", 
      notes: "Chi phí khóa học (nếu có)\nDùng để phân tích APP và phân tích project" 
    },
    { 
      id: "it-kpi-6", 
      perspective: "Học hỏi & Phát triển", 
      stt: 6, 
      objective: "Nâng cao năng lực ứng dụng Automation cho đội ngũ", 
      name: "Tổ chức đào tạo N8N & triển khai Automation", 
      unit: "Số lượng", 
      weight: 0.25, 
      direction: "higher_better", 
      formula: "- Tổ chức >=3 sessions đào tạo N8N trong 2026\n- Số lượng Automation được triển khai trong năm 2026", 
      formulaMath: "",
      target: 6.0, 
      targetText: "3 sessions/6 auto", 
      targetYear: "3\n6",
      targetQ1: "3",
      targetQ2: "6",
      targetQ3: "—",
      targetQ4: "—",
      responsibility: "IT & HR", 
      notes: "- IT không chịu trách nhiệm thay thế hoặc thực hiện nghiệp vụ thay cho phòng ban.\n- Yêu cầu các bộ phận phối hợp test/nghiệm thu." 
    }
  ],
  CTY: [
    { id: "cty-kpi-1", perspective: "Tài chính", stt: 1, objective: "Doanh thu thuần", name: "Tổng doanh thu thuần", unit: "Tỷ đồng", weight: 0.40, direction: "higher_better", formula: "Doanh thu thực đạt đến 31/12/2026", formulaMath: "", target: 137, targetText: "137 tỷ", targetYear: "137 tỷ", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-2", perspective: "Tài chính", stt: 2, objective: "Tăng tỷ lệ lợi nhuận", name: "Tỷ lệ lợi nhuận/ doanh thu", unit: "%", weight: 0.00, direction: "higher_better", formula: "Lợi nhuận trước thuế/ Tổng doanh thu", formulaMath: "", target: 15, targetText: "15%", targetYear: "15%", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-3", perspective: "Tài chính", stt: 3, objective: "Tăng doanh thu sp mới", name: "Doanh thu các sản phẩm mới (thời gian thương mại hóa <12 tháng)", unit: "Tỷ đồng", weight: 0.05, direction: "higher_better", formula: "Doanh thu thực đạt đến 31/12/2026", formulaMath: "", target: 8, targetText: "8 tỷ", targetYear: "8 tỷ", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-4", perspective: "Khách hàng", stt: 4, objective: "Quyền phân phối", name: "Đạt được quyền phân phối chính thức cho Michelin và NTN", unit: "Nhãn", weight: 0.05, direction: "higher_better", formula: "Số lượng nhãn đạt yêu cầu", formulaMath: "", target: 2, targetText: "2 nhãn", targetYear: "2 nhãn", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-5", perspective: "Khách hàng", stt: 5, objective: "Tăng doanh thu bình quân mỗi KH", name: "Tỷ lệ tăng Doanh thu bình quân khách hàng theo kênh", unit: "%", weight: 0.00, direction: "higher_better", formula: "Doanh thu bình quân KH 2026/2025", formulaMath: "", target: 10, targetText: "10%", targetYear: "10%", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-6", perspective: "Khách hàng", stt: 6, objective: "Phát triển thị kênh công nghiệp", name: "Số lượng KH mới nhóm nhà máy gia công chế tạo máy", unit: "Số KH", weight: 0.05, direction: "higher_better", formula: "Số lượng KH mở mới duy trì trên 3 tháng", formulaMath: "", target: 8, targetText: "8 KH", targetYear: "8 KH", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-7", perspective: "Khách hàng", stt: 7, objective: "Tăng chất lượng sản phẩm cung cấp", name: "Tỷ lệ sản phẩm đạt chuẩn được giao cho KH nhà máy", unit: "%", weight: 0.00, direction: "higher_better", formula: "Tỷ lệ SP đạt chuẩn/Tổng số SP giao", formulaMath: "", target: 0.98, targetText: "98%", targetYear: "98%", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-8", perspective: "Quy trình nội bộ", stt: 8, objective: "Cải tiến hệ thống CRM", name: "Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành", unit: "%", weight: 0.05, direction: "higher_better", formula: "Các tính năng thực tế CRM so với yêu cầu", formulaMath: "", target: 1.0, targetText: "100%", targetYear: "100%", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-9", perspective: "Quy trình nội bộ", stt: 9, objective: "Tăng tỷ lệ tự động hóa quy trình", name: "30% quy trình nội bộ được tự động hóa", unit: "%", weight: 0.10, direction: "higher_better", formula: "Tỷ lệ quy trình tự động hóa/Tổng số", formulaMath: "", target: 0.30, targetText: "30%", targetYear: "30%", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-10", perspective: "Học hỏi & Phát triển", stt: 10, objective: "Nâng cao năng lực lãnh đạo", name: "Số lượng Leaders xây dựng IDP và đào tạo Leadership", unit: "Số lượng", weight: 0.10, direction: "higher_better", formula: "Số lượng thực tế", formulaMath: "", target: 5, targetText: "5 người", targetYear: "5 người", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-11", perspective: "Học hỏi & Phát triển", stt: 11, objective: "Nâng cao năng lực triển khai dự án", name: "Số lượng các DA được triển khai thành công", unit: "Số lượng", weight: 0.10, direction: "higher_better", formula: "Số lượng thực tế", formulaMath: "", target: 5, targetText: "5 DA", targetYear: "5 DA", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" },
    { id: "cty-kpi-12", perspective: "Học hỏi & Phát triển", stt: 12, objective: "Đáp ứng đủ nguồn nhân lực", name: "Tỷ lệ đáp ứng nhân sự theo yêu cầu", unit: "%", weight: 0.10, direction: "higher_better", formula: "Số lượng tuyển mới đạt thử việc/Kế hoạch", formulaMath: "", target: 0.90, targetText: "90%", targetYear: "90%", targetQ1: "—", targetQ2: "—", targetQ3: "—", targetQ4: "—" }
  ]
};
export const KPI_RESULTS_BY_QUARTER: Record<string, Record<string, string[]>> = {
  "it-kpi-1": {
    "Q1": ["Tiến độ: 25% (năm)", "Đang trong ngân sách dự toán Q1", "Thực chi: 95.5M / 150M"],
    "Q2": ["Tiến độ: 60% (năm)", "Thực chi luỹ kế: 210.4M / 683.6M (đạt trong ngân sách)"]
  },
  "it-kpi-2": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Đồng bộ API CRM sang ERP cơ bản", "Cải tiến CRM cơ bản"],
    "Q2": [
      "Lũy kế: 60%",
      "Đã bật tính năng NPP cho Online thực hiện (Cần plan phối hợp)",
      "ZNS: Gửi thông tin đơn hàng bình thường. Gửi số bao/số thùng chưa triển khai do thiếu trường đồng bộ từ Kho (Chờ Misa hỗ trợ)",
      "Cải tiến luồng CRM đồng bộ sang công việc và Kho hàng, và ngược lại",
      "Xử lý AI --> CRM (Sort thứ tự hàng hóa)",
      "Xử lý tra cứu tồn kho theo đơn vị tính nhỏ nhất",
      "Bỏ lấy kho ở Kho A để check dữ liệu tồn kho đúng"
    ]
  },
  "it-kpi-3": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Dán tem LotNo hàng nhập khẩu", "UAT app PDA Kho"],
    "Q2": ["Lũy kế: 70%", "Hoàn thành UAT PDA App Kho thực tế", "Golive tính năng LotNo & vị trí kệ hàng"]
  },
  "it-kpi-4": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Thu thập dữ liệu mua hàng 3 năm", "Làm sạch & chuẩn hóa dữ liệu"],
    "Q2": ["Lũy kế: 60%", "Hoàn thành thuật toán Machine Learning dự báo mua hàng", "Xây dựng dashboard phân tích dự báo (PowerBI/Custom Web)"]
  },
  "it-kpi-5": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Đào tạo nhân sự về Data Processing", "Nghiên cứu mô hình dự báo"],
    "Q2": ["Lũy kế: 50%", "Hoàn thành khoá học nâng cao Data Science & Machine Learning", "Ứng dụng thực hành vào bài toán dự báo mua hàng (IT-4)"]
  },
  "it-kpi-6": {
    "Q1": ["Tiến độ: 100% tiến độ Q1", "Tổ chức 1 buổi workshop giới thiệu N8N", "Chuẩn hóa quy trình 2 luồng tự động"],
    "Q2": ["Lũy kế: 10%", "Nghiên cứu các tool hỗ trợ Automation bổ trợ", "Xác định 6 luồng trọng tâm tự động hóa liên phòng ban (Dời triển khai sang Q3)"]
  }
};

export const MOCK_TASKS: Record<string, Record<string, any[]>> = {
  IT: {
    Q1: [
      { id: "mock-1", kpiId: "it-kpi-4", code: "1.1", title: "1.1 Thu thập dữ liệu lịch sử", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: các file nhập xuất tồn liên quan đến lịch sử (file excel, csv). Phụ trách: IT & PP & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-2", kpiId: "it-kpi-4", code: "1.2", title: "1.2 Thiết kế và xây dựng kho dữ liệu", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: cấu trúc kho dữ liệu với các bảng chính/phụ, thủ tục tự động nạp dữ liệu hoàn chỉnh (database). Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-3", kpiId: "it-kpi-3", code: "2.1", title: "2.1 Gen code dán tem LotNo + Mã hàng", description: "[KPI 3 - Quản lý Kho] Đầu ra: gen code mã hàng + số lô, dán lên thùng hàng để scan. Phụ trách: IT + Kho.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-4", kpiId: "it-kpi-3", code: "2.2", title: "2.2 Xây dựng thủ tục lưu trữ theo dõi lô", description: "[KPI 3 - Quản lý Kho] Đầu ra: thủ tục quản lý số lô: tạo mới, cập nhật, truy vết, báo cáo. Phụ trách: Kho.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-5", kpiId: "it-kpi-2", code: "3.1", title: "3.1 Khảo sát hiện trạng hệ thống CRM và lập Gap Analysis bổ sung trường thông tin lý do", description: "[KPI 2 - CRM] Đầu ra: làm việc với bộ phận Sale online, để check các hạng mục. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-51", kpiId: "it-kpi-2", code: "3.2", title: "3.2 Thiết kế và xây dựng cổng thông tin đặt hàng trên CRM dành cho khách hàng NPP qua trang web", description: "[KPI 2 - CRM] Đầu ra: check kết quả khi xuất dữ liệu cho Team Sale online. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-6", kpiId: "it-kpi-6", code: "4.1", title: "4.1 Khảo sát nhu cầu tự động hóa và lập danh mục đề xuất 6 luồng quy trình", description: "[KPI 6 - Automation] Đầu ra: danh sách ưu tiên với flow thực hiện, điểm nỗ lực. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-50", kpiId: "it-kpi-5", code: "5.0", title: "5.0 Nghiên cứu các lộ trình và phương án tự học Machine Learning", description: "[KPI 5 - Machine Learning] Đầu ra: tài liệu phương pháp tự học hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 100 }
    ],
    Q2: [
      { id: "mock-7", kpiId: "it-kpi-4", code: "1.3", title: "1.3 Phát triển mô hình và thuật toán dự báo", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: mô hình học máy với độ chính xác >= 80% trên dữ liệu kiểm tra. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 100 },
      { id: "mock-8", kpiId: "it-kpi-4", code: "1.4", title: "1.4 Xây dựng thủ tục lưu trữ cho lập kế hoạch nhu cầu", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: bộ thủ tục với tham số đầu vào XML, xuất kết quả dự báo. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 80 },
      { id: "mock-9", kpiId: "it-kpi-4", code: "1.5", title: "1.5 Tạo báo cáo để hiển thị kế hoạch dự báo", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: bảng điều khiển tương tác với các chỉ số chính xác dự báo, chênh lệch nhu cầu, yêu cầu nguyên vật liệu. Phụ trách: IT & Vendor.", owner: "IT & Vendor", progress: 40 },
      { id: "mock-10", kpiId: "it-kpi-4", code: "1.6", title: "1.6 Kiểm thử người dùng và đào tạo nhóm lập kế hoạch", description: "[KPI 4 - Dự báo mua hàng] Đầu ra: tài liệu đào tạo, 100% nhân viên lập kế hoạch được đào tạo, hệ thống được chấp nhận. Phụ trách: IT & PP.", owner: "IT & Vendor", progress: 20 },
      { id: "mock-11", kpiId: "it-kpi-3", code: "2.3", title: "2.3 Đào tạo nhân viên kho sử dụng APP", description: "[KPI 3 - Quản lý Kho] Đầu ra: nhân viên kho được đào tạo và biết sử dụng (5 người) và có thể training lại. Phụ trách: Quản lý Kho.", owner: "IT & Vendor", progress: 80 },
      { id: "mock-12", kpiId: "it-kpi-3", code: "2.4", title: "2.4 Chạy và giám sát giai đoạn & nghiệm thu", description: "[KPI 3 - Quản lý Kho] Đầu ra: hệ thống hoạt động với bảng điều khiển giám sát. Phụ trách: Nhóm vận hành (Kho, IT, Kế toán, Sales).", owner: "IT & Vendor", progress: 60 },
      { id: "mock-13", kpiId: "it-kpi-2", code: "3.3", title: "3.3 Triển khai ZNS gửi thông báo qua Zalo & cấu hình Email marketing, tự động gửi Email/SMS chăm sóc khách hàng", description: "[KPI 2 - CRM] Đầu ra: Luồng ZNS/Email/SMS chăm sóc khách hàng tự động hoạt động. Phụ trách: IT.", owner: "IT & Vendor", progress: 80 },
      { id: "mock-14", kpiId: "it-kpi-2", code: "3.4", title: "3.4 Xây dựng hệ thống báo cáo đánh giá hiệu quả Chăm sóc Khách hàng", description: "[KPI 2 - CRM] Đầu ra: Báo cáo đánh giá hiệu quả CSKH hoạt động chính thức. Phụ trách: IT.", owner: "IT & Vendor", progress: 40 },
      { id: "mock-15", kpiId: "it-kpi-5", code: "5.1", title: "5.1 Tìm phương án học, lộ trình tự học Machine Learning & đề xuất chi phí học tập", description: "[KPI 5 - Machine Learning] Đầu ra: Bản đề xuất phương án và chi phí học tập hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 30 },
      { id: "mock-16", kpiId: "it-kpi-6", code: "4.2", title: "4.2 Khảo sát nhu cầu và chuẩn bị kế hoạch chuyển đổi triển khai Automation sang Q3", description: "[KPI 6 - Automation] Triển khai dời sang Q3. Q2 tập trung khảo sát luồng nghiệp vụ. Phụ trách: IT.", owner: "IT & Vendor", progress: 10 },
      { id: "mock-17", kpiId: "it-kpi-6", code: "4.3", title: "4.3 Nghiên cứu công cụ và chuẩn bị tài liệu hướng dẫn sử dụng N8N", description: "[KPI 6 - Automation] Chuẩn bị tài liệu đào tạo. Phụ trách: IT.", owner: "IT & Vendor", progress: 10 }
    ],
    Q3: [
      { id: "mock-18", kpiId: "it-kpi-5", code: "5.2", title: "5.2 Tham gia khóa học Machine Learning ứng dụng & áp dụng vào dự án thực tế", description: "[KPI 5 - Machine Learning] Đầu ra: Chứng chỉ hoàn thành khóa học và áp dụng mô hình dự báo. Phụ trách: IT.", owner: "IT & Vendor", progress: 0 },
      { id: "mock-16-rescheduled", kpiId: "it-kpi-6", code: "4.4", title: "4.4 Thiết kế, cấu hình và triển khai 6 luồng automation tự động hóa do IT và team cùng phối hợp xác định", description: "[KPI 6 - Automation] Đầu ra: 6 luồng automation vận hành chính thức. Phụ trách: IT.", owner: "IT & Vendor", progress: 0 },
      { id: "mock-17-rescheduled", kpiId: "it-kpi-6", code: "4.5", title: "4.5 Soạn thảo và hoàn thiện tài liệu hướng dẫn sử dụng N8N", description: "[KPI 6 - Automation] Đầu ra: Bộ tài liệu hướng dẫn sử dụng N8N hoàn thành. Phụ trách: IT.", owner: "IT & Vendor", progress: 0 },
      { id: "mock-19", kpiId: "it-kpi-6", code: "4.6", title: "4.6 Tổ chức 3 lớp hướng dẫn thực hành về N8N cho nhân sự các phòng ban", description: "[KPI 6 - Automation] Đầu ra: 4 buổi đào tạo (Q1, Q2, Q3, Q4) >= 30% nhân viên có thể tự quy trình đơn giản. Phụ trách: IT.", owner: "IT & Vendor", progress: 0 }
    ],
    Q4: []
  }
};
