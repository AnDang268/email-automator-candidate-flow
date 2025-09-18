// EMERGENCY FIX: Force update templates with correct content
const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

async function emergencyTemplateFix() {
  console.log('🚨 EMERGENCY TEMPLATE FIX: Force correct content...\n');

  // TEMPLATE_JOB_OFFER - CORRECTED
  try {
    console.log('🔧 Fixing TEMPLATE_JOB_OFFER...');

    const correctTemplate = `Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng gửi lời "Chúc mừng" đến {{candidateName}} đã được Ban Phỏng vấn đánh giá cao về kỹ năng, chuyên môn và sự phù hợp với vị trí {{position}}.

Thông qua thư mời này, Công ty kính mời {{candidateName}} gia nhập đội ngũ nhân sự Kiên Thành Tín, cùng đồng hành và phát triển trong chặng đường sắp tới. Thông tin nhận việc như sau:

Thời gian nhận việc: {{startDate}}

Địa điểm: 66 An Dương Vương, P. An Lạc, TP. HCM

(Đối diện cổng sau công viên Phú Lâm – bằng giữ xe ô tô 247, cổng màu xanh, vào cổng queo trái)

Người liên hệ khi nhận việc: Trần Thùy Ngọc – 0919 534 349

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
CÔNG TY TNHH KIÊN THÀNH TÍN`;

    const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?template_code=eq.TEMPLATE_JOB_OFFER`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        body_template: correctTemplate,
        variables: '["candidateName", "position", "startDate"]',
        updated_at: new Date().toISOString()
      })
    });

    if (updateResponse.ok) {
      console.log('✅ TEMPLATE_JOB_OFFER FIXED:');
      console.log('   • NO "Liên hệ" section');
      console.log('   • Correct contact: "Trần Thùy Ngọc – 0919 534 349"');
      console.log('   • Variables: ["candidateName", "position", "startDate"]');
      console.log('   • NO {{contactPerson}}, {{contactPhone}} variables\n');
    } else {
      console.error(`❌ Failed to fix TEMPLATE_JOB_OFFER: ${updateResponse.status}`);
    }

  } catch (error) {
    console.error('❌ Error fixing TEMPLATE_JOB_OFFER:', error.message);
  }

  console.log('🔍 Verifying fix...');

  // Verify the fix
  try {
    const verifyResponse = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?select=body_template,variables&template_code=eq.TEMPLATE_JOB_OFFER`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });

    if (verifyResponse.ok) {
      const templates = await verifyResponse.json();
      if (templates && templates.length > 0) {
        const template = templates[0];
        console.log('📊 VERIFICATION RESULTS:');
        console.log(`   Template length: ${template.body_template.length} chars`);
        console.log(`   Has "Liên hệ": ${template.body_template.includes('Liên hệ:') ? '❌ YES' : '✅ NO'}`);
        console.log(`   Variables: ${template.variables}`);
        console.log(`   Has {{contactPerson}}: ${template.body_template.includes('{{contactPerson}}') ? '❌ YES' : '✅ NO'}`);
        console.log(`   Has "Trần Thùy Ngọc": ${template.body_template.includes('Trần Thùy Ngọc') ? '✅ YES' : '❌ NO'}`);
      }
    }
  } catch (error) {
    console.error('❌ Verification error:', error.message);
  }

  console.log('\n🎉 EMERGENCY FIX COMPLETED!');
  console.log('🔄 Please refresh the page and test the email again');
}

emergencyTemplateFix().catch(console.error);