/**
 * Script to apply template fixes to remove redundant company name
 * Run this script to update the database templates
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function updateTemplates() {
  console.log('🔧 Starting template fixes to remove redundant company name...');

  try {
    // Update TEMPLATE_INTERVIEW_INVITATION
    const { error: error1 } = await supabase
      .from('email_templates')
      .update({
        body_template: `THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════

Thân gửi {{candidateTitle}} {{candidateName}},

Công ty trân trọng gửi lời chào đến {{candidateTitle}}.
Chúng tôi gửi lời cảm ơn đến {{candidateTitle}} vì sự quan tâm và thời gian {{candidateTitle}} đã dành cho việc ứng tuyển vào vị trí {{position}} tại công ty chúng tôi.
THÔNG TIN BUỔI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
• Vị trí tuyển dụng: {{position}}
• Thời gian: {{interviewTime}}, ngày {{interviewDate}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}}

HƯỚNG DẪN ĐẾN ĐỊA ĐIỂM:
════════════════════════════════════════════════════════════════════════════════
{{interviewLocation}}
(Đối diện cổng sau công viên Phú Lâm – phía trước cổng có bảng giữ xe ô tô 24/7, cổng màu xanh, vào cổng quẹo trái ngay)

VUI LÒNG XÁC NHẬN THAM DỰ
{{candidateTitle}} vui lòng xác nhận lại thời gian tham dự qua email này để chúng tôi có thể chuẩn bị tốt nhất cho buổi phỏng vấn.
LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
Nếu {{candidateTitle}} có bất kỳ thay đổi nào hoặc cần hỗ trợ thêm, vui lòng liên hệ với {{contactPerson}} theo số điện thoại {{contactPhone}}

CHÚNG TÔI CHÚC {{candidateTitle}} MỘT BUỔI PHỎNG VẤN SUÔN SẺ VÀ THÀNH CÔNG

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Chúng tôi rất mong được gặp bạn!
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}`
      })
      .eq('template_code', 'TEMPLATE_INTERVIEW_INVITATION');

    if (error1) {
      console.error('❌ Error updating TEMPLATE_INTERVIEW_INVITATION:', error1);
    } else {
      console.log('✅ Updated TEMPLATE_INTERVIEW_INVITATION');
    }

    // Update TEMPLATE_JOB_OFFER
    const { error: error2 } = await supabase
      .from('email_templates')
      .update({
        body_template: `THƯ MỜI NHẬN VIỆC
════════════════════════════════════════════════════════════════════════════════

CHÚC MỪNG {{candidateTitle}} {{candidateName}}

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự trân trọng gửi lời "Chúc mừng" đến {{candidateTitle}} vì đã được Ban Phỏng vấn đánh giá cao về kỹ năng, thái độ và sự phù hợp với tiêu chí tuyển dụng cho vị trí:

>>> {{position}} <<<

Thông qua thư mời này, Công ty kính mời {{candidateTitle}} {{candidateName}} gia nhập đội ngũ nhân sự của Kiên Thành Tín, cùng đồng hành và phát triển bền vững.
THÔNG TIN NHẬN VIỆC CỤ THỂ:
════════════════════════════════════════════════════════════════════════════════
• Thời gian nhận việc: {{startDate}} {{startTime}}
• Địa điểm: {{workLocation}}
• Người liên hệ: {{contactPerson}} – {{contactPhone}}
• Mức lương: {{salaryOffer}}

HỒ SƠ CẦN BỔ SUNG KHI NHẬN VIỆC:
════════════════════════════════════════════════════════════════════════════════
- 01 Đơn xin việc (bản chính)
- 01 Sơ yếu lý lịch có xác nhận của địa phương
- 01 Bản sao CCCD (sao y công chứng)
- 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
- 01 Bản sao bằng cấp/chứng chỉ liên quan
- 01 Ảnh thẻ 3x4 (file hoặc bản in)
- Tài khoản ngân hàng Sacombank - công ty chuyển lương qua ngân hàng này

GHI CHÚ QUAN TRỌNG:
════════════════════════════════════════════════════════════════════════════════
Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, {{candidateTitle}} vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.
CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateTitle}} {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH KIÊN THÀNH TÍN!
Chúc {{candidateTitle}} luôn thành công và nhiều thuận lợi trong hành trình mới.

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Chào mừng bạn đến với Kiên Thành Tín!
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}`
      })
      .eq('template_code', 'TEMPLATE_JOB_OFFER');

    if (error2) {
      console.error('❌ Error updating TEMPLATE_JOB_OFFER:', error2);
    } else {
      console.log('✅ Updated TEMPLATE_JOB_OFFER');
    }

    // Update TEMPLATE_POLITE_REJECTION
    const { error: error3 } = await supabase
      .from('email_templates')
      .update({
        body_template: `THÔNG BÁO KẾT QUẢ TRAO ĐỔI
════════════════════════════════════════════════════════════════════════════════

Kính gửi {{candidateTitle}} {{candidateName}},

Chúng tôi chân thành cảm ơn {{candidateTitle}} đã dành thời gian trao đổi cùng đại diện công ty trong thời gian vừa qua.

Chúng tôi rất trân trọng những chia sẻ thẳng thắn và góc nhìn chuyên môn của {{candidateTitle}} trong buổi trao đổi về vị trí:

>>> {{position}} <<<

Sau khi cân nhắc các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateTitle}}.

Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateTitle}} trong tương lai.
KÍNH CHÚC {{candidateTitle}} LUÔN MẠNH KHỎE VÀ THÀNH CÔNG TRÊN CON ĐƯỜNG SỰ NGHIỆP!

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}`
      })
      .eq('template_code', 'TEMPLATE_POLITE_REJECTION');

    if (error3) {
      console.error('❌ Error updating TEMPLATE_POLITE_REJECTION:', error3);
    } else {
      console.log('✅ Updated TEMPLATE_POLITE_REJECTION');
    }

    console.log('🎉 Template fixes completed successfully!');
    console.log('📧 Redundant "CÔNG TY TNHH KIÊN THÀNH TÍN" text has been removed from template headers.');
    console.log('📝 Company name will still appear in signatures via {{companyName}} variable.');

  } catch (error) {
    console.error('💥 Error applying template fixes:', error);
  }
}

// Run the updates
updateTemplates();