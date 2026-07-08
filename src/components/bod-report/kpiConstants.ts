// Shared KPI and BSC Constants to prevent Temporal Dead Zone (TDZ) initialization order bugs.

export const KPI_NOTES: Record<string, string> = {
  "it-kpi-1": "Ngân sách còn dư 472.3M — cần rà soát các hạng mục Cloud, Camera, Zoom.",
  "it-kpi-2": "Blocker: chờ Misa phát triển trường số bao/số thùng để đồng bộ Kho ↔ CRM.",
  "it-kpi-3": "Cần Kho phối hợp UAT bản mobile để đóng KPI.",
  "it-kpi-4": "Scope change: BOD chuyển hướng sang dự án AI phân tích — IT không phát triển thêm.",
  "it-kpi-5": "Scope change: Cty đổi hướng tiếp cận — IT chuyển thành task tự nghiên cứu cá nhân.",
  "it-kpi-6": "Rủi ro lớn nhất — trọng số 25% nhưng mới 10%. Cần khởi động ngay."
};

export const FALLBACK_KPI_DEFINITIONS = {
  IT: [
    { id: "it-kpi-1", perspective: "Tài chính", stt: 1, objective: "Kiểm soát hiệu quả chi phí IT", name: "Chi phí ngoài ngân sách IT năm 2026 không vượt quá 5%", unit: "%", weight: 0.05, direction: "lower_better", formula: "((CP thực tế - CP ngân sách) / CP ngân sách) * 100", target: 0.05, targetText: "5%", responsibility: "IT", notes: "tách: ổn định + đầu tư mới" },
    { id: "it-kpi-2", perspective: "Khách hàng", stt: 2, objective: "Cải tiến hệ thống CRM", name: "Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành", unit: "%", weight: 0.20, direction: "higher_better", formula: "Các tính năng thực tế của CRM so với yêu cầu", target: 1.0, targetText: "100%", responsibility: "IT & MKT & KD", notes: "- ZNS gửi thông báo qua Zalo cho khách hàng\n- Cổng thông tin đặt hàng trên CRM dành cho NPP\n- Email marketing / Tự động gửi Email/SMS chăm sóc KH\n- Báo cáo hiệu quả chăm sóc KH" },
    { id: "it-kpi-3", perspective: "Quy trình nội bộ", stt: 3, objective: "Nâng cao hiệu quả quản lý & vận hành Kho", name: "Launching APP kho đúng thời hạn", unit: "Thời gian", weight: 0.20, direction: "higher_better", formula: "Thời gian launching", target: 1.0, targetText: "Đạt Q2", responsibility: "IT & KHO", notes: "Launching APP kho đúng thời hạn" },
    { id: "it-kpi-4", perspective: "Quy trình nội bộ", stt: 4, objective: "Nâng cao hiệu quả hoạt động mua hàng", name: "Phát triển & triển khai APP dự báo mua hàng", unit: "Ứng dụng", weight: 0.25, direction: "higher_better", formula: "Hoàn thành đặt hàng & PP đưa vào sử dụng", target: 1.0, targetText: "1 (Q4)", responsibility: "IT & PP", notes: "Chi phí APP" },
    { id: "it-kpi-5", perspective: "Học hỏi & Phát triển", stt: 5, objective: "Nâng cao kỹ năng phân tích với Machine Learning", name: "Nâng cao năng lực phân tích data", unit: "Khóa học", weight: 0.05, direction: "higher_better", formula: "Số lượng khóa học hoàn thành", target: 1.0, targetText: "1 khóa", responsibility: "IT", notes: "Chi phí khóa học (nếu có)\nDùng để phân tích APP và phân tích project" },
    { id: "it-kpi-6", perspective: "Học hỏi & Phát triển", stt: 6, objective: "Nâng cao năng lực ứng dụng Automation cho đội ngũ", name: "Tổ chức đào tạo N8N & triển khai Automation", unit: "Số lượng", weight: 0.25, direction: "higher_better", formula: ">=3 sessions; >=6 automations", target: 6.0, targetText: "3 sessions/6 auto", responsibility: "IT & HR", notes: "- IT không chịu trách nhiệm thay thế hoặc thực hiện nghiệp vụ thay cho phòng ban.\n- Yêu cầu các bộ phận phối hợp test/nghiệm thu." }
  ],
  CTY: [
    { id: "cty-kpi-1", perspective: "Tài chính", stt: 1, objective: "Doanh thu thuần", name: "Tổng doanh thu thuần", unit: "Tỷ đồng", weight: 0.40, direction: "higher_better", formula: "Doanh thu thực đạt đến 31/12/2026", target: 137, targetText: "137 tỷ" },
    { id: "cty-kpi-2", perspective: "Tài chính", stt: 2, objective: "Tăng tỷ lệ lợi nhuận", name: "Tỷ lệ lợi nhuận/ doanh thu", unit: "%", weight: 0.00, direction: "higher_better", formula: "Lợi nhuận trước thuế/ Tổng doanh thu", target: 15, targetText: "15%" },
    { id: "cty-kpi-3", perspective: "Tài chính", stt: 3, objective: "Tăng doanh thu sp mới", name: "Doanh thu các sản phẩm mới (thời gian thương mại hóa <12 tháng)", unit: "Tỷ đồng", weight: 0.05, direction: "higher_better", formula: "Doanh thu thực đạt đến 31/12/2026", target: 8, targetText: "8 tỷ" },
    { id: "cty-kpi-4", perspective: "Khách hàng", stt: 4, objective: "Quyền phân phối", name: "Đạt được quyền phân phối chính thức cho Michelin và NTN", unit: "Nhãn", weight: 0.05, direction: "higher_better", formula: "Số lượng nhãn đạt yêu cầu", target: 2, targetText: "2 nhãn" },
    { id: "cty-kpi-5", perspective: "Khách hàng", stt: 5, objective: "Tăng doanh thu bình quân mỗi KH", name: "Tỷ lệ tăng Doanh thu bình quân khách hàng theo kênh", unit: "%", weight: 0.00, direction: "higher_better", formula: "Doanh thu bình quân KH 2026/2025", target: 10, targetText: "10%" },
    { id: "cty-kpi-6", perspective: "Khách hàng", stt: 6, objective: "Phát triển thị kênh công nghiệp", name: "Số lượng KH mới nhóm nhà máy gia công chế tạo máy", unit: "Số KH", weight: 0.05, direction: "higher_better", formula: "Số lượng KH mở mới duy trì trên 3 tháng", target: 8, targetText: "8 KH" },
    { id: "cty-kpi-7", perspective: "Khách hàng", stt: 7, objective: "Tăng chất lượng sản phẩm cung cấp", name: "Tỷ lệ sản phẩm đạt chuẩn được giao cho KH nhà máy", unit: "%", weight: 0.00, direction: "higher_better", formula: "Tỷ lệ SP đạt chuẩn/Tổng số SP giao", target: 0.98, targetText: "98%" },
    { id: "cty-kpi-8", perspective: "Quy trình nội bộ", stt: 8, objective: "Cải tiến hệ thống CRM", name: "Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành", unit: "%", weight: 0.05, direction: "higher_better", formula: "Các tính năng thực tế CRM so với yêu cầu", target: 1.0, targetText: "100%" },
    { id: "cty-kpi-9", perspective: "Quy trình nội bộ", stt: 9, objective: "Tăng tỷ lệ tự động hóa quy trình", name: "30% quy trình nội bộ được tự động hóa", unit: "%", weight: 0.10, direction: "higher_better", formula: "Tỷ lệ quy trình tự động hóa/Tổng số", target: 0.30, targetText: "30%" },
    { id: "cty-kpi-10", perspective: "Học hỏi & Phát triển", stt: 10, objective: "Nâng cao năng lực lãnh đạo", name: "Số lượng Leaders xây dựng IDP và đào tạo Leadership", unit: "Số lượng", weight: 0.10, direction: "higher_better", formula: "Số lượng thực tế", target: 5, targetText: "5 người" },
    { id: "cty-kpi-11", perspective: "Học hỏi & Phát triển", stt: 11, objective: "Nâng cao năng lực triển khai dự án", name: "Số lượng các DA được triển khai thành công", unit: "Số lượng", weight: 0.10, direction: "higher_better", formula: "Số lượng thực tế", target: 5, targetText: "5 DA" },
    { id: "cty-kpi-12", perspective: "Học hỏi & Phát triển", stt: 12, objective: "Đáp ứng đủ nguồn nhân lực", name: "Tỷ lệ đáp ứng nhân sự theo yêu cầu", unit: "%", weight: 0.10, direction: "higher_better", formula: "Số lượng tuyển mới đạt thử việc/Kế hoạch", target: 0.90, targetText: "90%" }
  ]
};

export const KPI_RESULTS_BY_QUARTER: Record<string, Record<string, string[]>> = {
  "it-kpi-1": {
    "Q1": ["Tiến độ: 25% (năm)", "Đang trong ngân sách dự toán Q1", "Thực chi: 95.5M / 150M"],
    "Q2": ["Tiến độ: 50% (năm)", "Thực chi luỹ kế: 211.3M / 683.6M (đạt trong ngân sách)"]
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
    "Q2": ["Lũy kế: 10%", "Nghiên cứu các tool hỗ trợ Automation bổ trợ", "Xác định 6 luồng trọng tâm tự động hóa liên phòng ban"]
  }
};
