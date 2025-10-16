-- 🔄 UPDATE EMAIL TEMPLATES - CHỈ BỎ CHỮ "Liên hệ:" THÔI
-- Giữ nguyên thông tin contact (email, phone, address) ở cuối
-- Chỉ bỏ text "Liên hệ:" header

-- =============================================================================
-- TEMPLATE UPDATES - REMOVE "Liên hệ:" TEXT ONLY
-- =============================================================================

-- 1. TEMPLATE_WELCOME
UPDATE email_templates
SET
    template_name = 'Chào mừng nhân viên mới',
    subject_template = 'Chào mừng {{candidateName}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Thay mặt toàn thể cán bộ nhân viên Công ty TNHH Kiên Thành Tín, chúng tôi xin chào mừng {{candidateName}} chính thức trở thành thành viên của đại gia đình Kiên Thành Tín!

Chúng tôi tin tưởng rằng với kinh nghiệm và năng lực của mình, {{candidateName}} sẽ đóng góp tích cực vào sự phát triển chung của công ty và đạt được nhiều thành công trong công việc.

Thông tin quan trọng:

Ngày bắt đầu làm việc: {{startDate}}
Vị trí: {{position}}
Phòng ban: {{department}}
Người quản lý trực tiếp: {{manager}}

Trong những ngày đầu tiên, đội ngũ nhân sự và các đồng nghiệp sẽ hỗ trợ {{candidateName}} làm quen với môi trường làm việc, quy trình và văn hóa công ty.

Nếu có bất kỳ thắc mắc hoặc cần hỗ trợ gì, {{candidateName}} vui lòng liên hệ trực tiếp với Phòng Hành chính - Nhân sự.

Chúc {{candidateName}} có những trải nghiệm làm việc thú vị và đạt được nhiều thành công tại Kiên Thành Tín!

Trân trọng,

Phòng Hành chính - Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com',
    variables = '["candidateName", "position", "startDate", "department", "manager"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_WELCOME';

-- 2. TEMPLATE_POLITE_REJECTION
UPDATE email_templates
SET
    template_name = 'Thư từ chối lịch sự',
    subject_template = 'Kết quả ứng tuyển - {{position}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự trân trọng cảm ơn {{candidateName}} đã quan tâm và ứng tuyển vị trí {{position}} tại Công ty TNHH Kiên Thành Tín.

Thông qua quá trình xem xét hồ sơ và phỏng vấn, Công ty rất tiếc thông báo rằng chúng tôi không thể tiếp tục với đơn ứng tuyển của {{candidateName}} cho vị trí này.

Chúng tôi đánh giá cao sự quan tâm và thời gian {{candidateName}} đã dành cho quá trình ứng tuyển. Hồ sơ của {{candidateName}} sẽ được lưu trong hệ thống để tham khảo cho các cơ hội tương lai phù hợp.

Chúng tôi chúc {{candidateName}} sức khỏe và thành công trong sự nghiệp.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com',
    variables = '["candidateName", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_POLITE_REJECTION';

-- 3. TEMPLATE_THANKS_AFTER_INTERVIEW
UPDATE email_templates
SET
    template_name = 'Cảm ơn sau phỏng vấn - Từ chối lịch sự',
    subject_template = 'Cảm ơn {{candidateName}} - Kết quả trao đổi tại Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Công ty TNHH Kiên Thành Tín chân thành cảm ơn {{candidateName}} đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.

Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của {{candidateName}} trong buổi phỏng vấn về vị trí {{position}}.

Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateName}}.

Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateName}} trong tương lai.

Kính chúc {{candidateName}} luôn mạnh khỏe và thành công trên con đường sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com',
    variables = '["candidateName", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_AFTER_INTERVIEW';

-- 4. TEMPLATE_THANKS_INTERN_APPLICANT
UPDATE email_templates
SET
    template_name = 'Cảm ơn ứng viên thực tập sinh',
    subject_template = 'Cảm ơn {{candidateName}} - Kết quả ứng tuyển thực tập tại Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Công ty TNHH Kiên Thành Tín xin chân thành cảm ơn {{candidateName}} đã dành thời gian và nỗ lực để ứng tuyển vào vị trí thực tập sinh cho {{position}}.

Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng {{candidateName}} vì sự nhiệt huyết và yêu thích công việc mà {{candidateName}} đã thể hiện.

Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.

Kiên Thành Tín chúc {{candidateName}} sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.

Kính chúc {{candidateName}} mọi điều tốt đẹp trong tương lai!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com',
    variables = '["candidateName", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_INTERN_APPLICANT';

-- 5. TEMPLATE_THANKS_APPLICATION
UPDATE email_templates
SET
    template_name = 'Cảm ơn ứng tuyển - Chung',
    subject_template = 'Cảm ơn {{candidateName}} - Kết quả ứng tuyển tại Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Kiên Thành Tín xin chân thành cảm ơn {{candidateName}} đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí {{position}}.

Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của {{candidateName}}. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng {{candidateName}} ở thời điểm này.

Hồ sơ của {{candidateName}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.

Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng {{candidateName}} tại Kiên Thành Tín trong thời gian tới.

Kính chúc {{candidateName}} luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com',
    variables = '["candidateName", "position"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_THANKS_APPLICATION';

-- 6. TEMPLATE_JOB_OFFER
UPDATE email_templates
SET
    template_name = 'Thư mời nhận việc',
    subject_template = 'Mời nhận việc - {{position}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng gửi lời "Chúc mừng" đến {{candidateName}} đã được Ban Phỏng vấn đánh giá cao về kỹ năng, chuyên môn và sự phù hợp với vị trí {{position}}.

Thông qua thư mời này, Công ty kính mời {{candidateName}} gia nhập đội ngũ nhân sự Kiên Thành Tín, cùng đồng hành và phát triển trong chặng đường sắp tới. Thông tin nhận việc như sau:

Thời gian nhận việc: {{startDate}}

Địa điểm: 66 An Dương Vương, P. An Lạc, TP. HCM
(Đối diện cổng sau công viên Phú Lâm – bằng giữ xe ô tô 247, cổng màu xanh, vào cổng queo trái)

Người liên hệ khi nhận việc: {{contactPerson}} – {{contactPhone}}

Hồ sơ cần bổ sung khi nhận việc:

   • 01 Đơn xin việc (bản chính)
   • 01 Sơ yếu lý lịch có xác nhận của địa phương
   • 01 Bản sao CCCD (sao y công chứng)
   • 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
   • 01 Bản sao bằng cấp/chứng chỉ liên quan
   • 01 Ảnh thẻ 3x4 (file hoặc bản in)
   • Tài khoản ngân hàng Sacombank - cty chuyển lương qua ngân hàng này

Ghi chú:
Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, Anh/Chị vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.

Chúng tôi rất mong được chào đón {{candidateName}} chính thức trở thành thành viên của Kiên Thành Tín!
Chúc Anh/Chị thật nhiều sức khỏe trong hành trình mới.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com',
    variables = '["candidateName", "position", "startDate", "contactPerson", "contactPhone"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_JOB_OFFER';

-- 7. TEMPLATE_INTERVIEW_INVITATION
UPDATE email_templates
SET
    template_name = 'Thư mời phỏng vấn',
    subject_template = 'Mời phỏng vấn - {{position}} - Kiên Thành Tín',
    body_template = 'Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng cảm ơn {{candidateName}} đã quan tâm và gửi hồ sơ ứng tuyển vị trí {{position}} tại công ty chúng tôi.

Sau khi xem xét hồ sơ của {{candidateName}}, chúng tôi rất vui mừng thông báo rằng {{candidateName}} đã vượt qua vòng sơ tuyển và được mời tham gia vòng phỏng vấn trực tiếp.

Chi tiết phỏng vấn:

Thời gian: {{interviewDate}}
Địa điểm: {{interviewLocation}}
Người phỏng vấn: {{interviewer}}
{{contactPerson}} – {{contactPhone}}

Lưu ý quan trọng:

   • Vui lòng có mặt trước 15 phút so với giờ hẹn
   • Mang theo CV bản gốc và các giấy tờ liên quan
   • Trang phục lịch sự, chuyên nghiệp
   • Nếu có thay đổi lịch trình, vui lòng liên hệ trước

Chúng tôi rất mong được gặp gỡ và tìm hiểu thêm về {{candidateName}}. Hy vọng buổi phỏng vấn sẽ diễn ra thuận lợi và thành công.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com',
    variables = '["candidateName", "position", "interviewDate", "interviewLocation", "interviewer", "contactPerson", "contactPhone"]',
    updated_at = NOW()
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Check updated templates
SELECT
    template_code,
    template_name,
    LENGTH(body_template) as content_length,
    updated_at
FROM email_templates
WHERE template_code IN (
    'TEMPLATE_WELCOME',
    'TEMPLATE_POLITE_REJECTION',
    'TEMPLATE_THANKS_AFTER_INTERVIEW',
    'TEMPLATE_THANKS_INTERN_APPLICANT',
    'TEMPLATE_THANKS_APPLICATION',
    'TEMPLATE_JOB_OFFER',
    'TEMPLATE_INTERVIEW_INVITATION'
)
ORDER BY template_code;

-- ✅ COMPLETED: Chỉ bỏ chữ "Liên hệ:" - GIỮ NGUYÊN thông tin contact