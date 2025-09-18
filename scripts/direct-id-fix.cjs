// DIRECT ID FIX: Update template by ID to force the change
const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const TEMPLATE_ID = 'e3bcb0a0-9ade-475e-bf66-25254867605b';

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

async function directIdFix() {
  console.log(`🎯 DIRECT ID FIX: Updating template ${TEMPLATE_ID}...\n`);

  try {
    const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?id=eq.${TEMPLATE_ID}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        body_template: correctTemplate,
        variables: JSON.stringify(["candidateName", "position", "startDate"]),
        updated_at: new Date().toISOString()
      })
    });

    console.log(`📊 Update response status: ${updateResponse.status}`);

    if (updateResponse.ok) {
      console.log('✅ Template updated successfully by ID');
    } else {
      const errorText = await updateResponse.text();
      console.error(`❌ Update failed: ${errorText}`);
    }

    // Verify the change
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second

    const verifyResponse = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?select=body_template,variables&id=eq.${TEMPLATE_ID}`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });

    if (verifyResponse.ok) {
      const templates = await verifyResponse.json();
      if (templates && templates.length > 0) {
        const template = templates[0];
        console.log('\n🔍 VERIFICATION:');
        console.log(`   Template length: ${template.body_template.length} chars`);
        console.log(`   Has "Liên hệ": ${template.body_template.includes('Liên hệ:') ? '❌ YES' : '✅ NO'}`);
        console.log(`   Has {{contactPerson}}: ${template.body_template.includes('{{contactPerson}}') ? '❌ YES' : '✅ NO'}`);
        console.log(`   Has "Trần Thùy Ngọc": ${template.body_template.includes('Trần Thùy Ngọc') ? '✅ YES' : '❌ NO'}`);
        console.log(`   Variables: ${template.variables}`);

        if (!template.body_template.includes('Liên hệ:') &&
            !template.body_template.includes('{{contactPerson}}') &&
            template.body_template.includes('Trần Thùy Ngọc')) {
          console.log('\n🎉 SUCCESS! Template is now correctly fixed!');
        } else {
          console.log('\n⚠️  Template still has issues. May need to clear cache or check for multiple entries.');
        }
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

directIdFix().catch(console.error);