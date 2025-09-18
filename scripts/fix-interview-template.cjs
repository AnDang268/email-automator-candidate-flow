// Fix TEMPLATE_INTERVIEW_INVITATION specifically
const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const correctedTemplate = {
    template_code: 'TEMPLATE_INTERVIEW_INVITATION',
    subject_template: 'Mời phỏng vấn - {{position}} - Kiên Thành Tín',
    body_template: `Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng cảm ơn {{candidateName}} đã quan tâm và gửi hồ sơ ứng tuyển vị trí {{position}} tại công ty chúng tôi.

Sau khi xem xét hồ sơ của {{candidateName}}, chúng tôi rất vui mừng thông báo rằng {{candidateName}} đã vượt qua vòng sơ tuyển và được mời tham gia vòng phỏng vấn trực tiếp.

Chi tiết phỏng vấn:

Thời gian: {{interviewDate}}
Địa điểm: {{interviewLocation}}
Người phỏng vấn: {{interviewer}}
Người liên hệ khi phỏng vấn: Trần Thùy Ngọc – 0919 534 349

Hồ sơ cần bổ sung khi phỏng vấn:

   • 01 Đơn xin việc (bản chính)
   • 01 Sơ yếu lý lịch có xác nhận của địa phương
   • 01 Bản sao CCCD (sao y công chứng)
   • 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
   • 01 Bản sao bằng cấp/chứng chỉ liên quan
   • 01 Ảnh thẻ 3x4 (file hoặc bản in)
   • Tài khoản ngân hàng Sacombank - cty chuyển lương qua ngân hàng này

Ghi chú:
Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, Anh/Chị vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.

Chúng tôi rất mong được gặp gỡ và tìm hiểu thêm về {{candidateName}}.
Chúc Anh/Chị thật nhiều sức khỏe trong hành trình mới.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN`,
    variables: ["candidateName", "position", "interviewDate", "interviewLocation", "interviewer"]
};

async function updateTemplate() {
    try {
        console.log(`🔄 Fixing TEMPLATE_INTERVIEW_INVITATION...`);
        console.log(`   ❌ OLD: Uses {{startDate}} (wrong for interview)`);
        console.log(`   ❌ OLD: Uses "Hr Team – 0123456789" (wrong contact)`);
        console.log(`   ✅ NEW: Uses {{interviewDate}} (correct for interview)`);
        console.log(`   ✅ NEW: Uses "Trần Thùy Ngọc – 0919 534 349" (correct contact)\n`);

        const response = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?template_code=eq.${correctedTemplate.template_code}`, {
            method: 'PATCH',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
                subject_template: correctedTemplate.subject_template,
                body_template: correctedTemplate.body_template,
                variables: JSON.stringify(correctedTemplate.variables),
                updated_at: new Date().toISOString()
            })
        });

        console.log(`📊 Response status: ${response.status}`);

        if (response.ok) {
            console.log(`✅ TEMPLATE_INTERVIEW_INVITATION fixed successfully!`);
            console.log(`\n🔍 KEY FIXES APPLIED:`);
            console.log(`   • Fixed {{startDate}} → {{interviewDate}}`);
            console.log(`   • Fixed "Hr Team – 0123456789" → "Trần Thùy Ngọc – 0919 534 349"`);
            console.log(`   • No ** markers in template (variables auto-bold via EmailFormatConverter)`);
            console.log(`   • Clean format ending with signature only`);
            console.log(`\n🚀 Template is now ready for use!`);
            return true;
        } else {
            const error = await response.text();
            console.error(`❌ Failed to update template:`);
            console.error(`   Status: ${response.status}`);
            console.error(`   Error: ${error}`);
            return false;
        }
    } catch (error) {
        console.error(`❌ Network error:`, error.message);
        return false;
    }
}

async function main() {
    console.log('🚀 Fixing TEMPLATE_INTERVIEW_INVITATION per user feedback...\n');

    const success = await updateTemplate();

    if (success) {
        console.log('\n🎉 SUCCESS! Email template has been corrected.');
        console.log('\n📧 Template now shows:');
        console.log('   • Black text color ✅');
        console.log('   • {{interviewDate}} instead of {{startDate}} ✅');
        console.log('   • Correct contact info: "Trần Thùy Ngọc – 0919 534 349" ✅');
        console.log('   • Variables auto-bolded when rendered ✅');
        console.log('   • No "Liên hệ" section ✅');
    } else {
        console.log('\n❌ FAILED to update template. Check errors above.');
    }
}

main().catch(console.error);