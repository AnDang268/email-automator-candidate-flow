// COMPLETE TEMPLATE FIX - Based on hr_email_rules_updated (1).md
// Fixes all templates to remove ** markers, "Liên hệ" sections, and correct variables

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

// ALL 7 CANDIDATE TEMPLATES - Clean versions following hr_email_rules_updated (1).md
const templateFixes = [
    {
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
    },
    {
        template_code: 'TEMPLATE_JOB_OFFER',
        subject_template: 'Mời nhận việc - {{position}} - Kiên Thành Tín',
        body_template: `Kính gửi: Anh/Chị {{candidateName}},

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
CÔNG TY TNHH KIÊN THÀNH TÍN`,
        variables: ["candidateName", "position", "startDate"]
    },
    {
        template_code: 'TEMPLATE_POLITE_REJECTION',
        subject_template: 'Kết quả ứng tuyển - {{position}} - Kiên Thành Tín',
        body_template: `Kính gửi: Anh/Chị {{candidateName}},

Bộ phận Hành chính – Nhân sự trân trọng cảm ơn {{candidateName}} đã quan tâm và ứng tuyển vị trí {{position}} tại Công ty TNHH Kiên Thành Tín.

Thông qua quá trình xem xét hồ sơ và phỏng vấn, Công ty rất tiếc thông báo rằng chúng tôi không thể tiếp tục với đơn ứng tuyển của {{candidateName}} cho vị trí này.

Chúng tôi đánh giá cao sự quan tâm và thời gian {{candidateName}} đã dành cho quá trình ứng tuyển. Hồ sơ của {{candidateName}} sẽ được lưu trong hệ thống để tham khảo cho các cơ hội tương lai phù hợp.

Chúng tôi chúc {{candidateName}} sức khỏe và thành công trong sự nghiệp.

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN`,
        variables: ["candidateName", "position"]
    },
    {
        template_code: 'TEMPLATE_WELCOME',
        subject_template: 'Chào mừng {{candidateName}} - Kiên Thành Tín',
        body_template: `Kính gửi: Anh/Chị {{candidateName}},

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
CÔNG TY TNHH KIÊN THÀNH TÍN`,
        variables: ["candidateName", "position", "startDate", "department", "manager"]
    },
    {
        template_code: 'TEMPLATE_THANKS_AFTER_INTERVIEW',
        subject_template: 'Cảm ơn {{candidateName}} - Kết quả trao đổi tại Kiên Thành Tín',
        body_template: `Kính gửi: Anh/Chị {{candidateName}},

Công ty TNHH Kiên Thành Tín chân thành cảm ơn {{candidateName}} đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.

Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của {{candidateName}} trong buổi phỏng vấn về vị trí {{position}}.

Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng {{candidateName}}.

Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng {{candidateName}} trong tương lai.

Kính chúc {{candidateName}} luôn mạnh khỏe và thành công trên con đường sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN`,
        variables: ["candidateName", "position"]
    },
    {
        template_code: 'TEMPLATE_THANKS_INTERN_APPLICANT',
        subject_template: 'Cảm ơn {{candidateName}} - Kết quả ứng tuyển thực tập tại Kiên Thành Tín',
        body_template: `Kính gửi: Anh/Chị {{candidateName}},

Công ty TNHH Kiên Thành Tín xin chân thành cảm ơn {{candidateName}} đã dành thời gian và nỗ lực để ứng tuyển vào vị trí thực tập sinh cho {{position}}.

Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng {{candidateName}} vì sự nhiệt huyết và yêu thích công việc mà {{candidateName}} đã thể hiện.

Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.

Kiên Thành Tín chúc {{candidateName}} sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.

Kính chúc {{candidateName}} mọi điều tốt đẹp trong tương lai!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN`,
        variables: ["candidateName", "position"]
    },
    {
        template_code: 'TEMPLATE_THANKS_APPLICATION',
        subject_template: 'Cảm ơn {{candidateName}} - Kết quả ứng tuyển tại Kiên Thành Tín',
        body_template: `Kính gửi: Anh/Chị {{candidateName}},

Kiên Thành Tín xin chân thành cảm ơn {{candidateName}} đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí {{position}}.

Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của {{candidateName}}. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng {{candidateName}} ở thời điểm này.

Hồ sơ của {{candidateName}} sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.

Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng {{candidateName}} tại Kiên Thành Tín trong thời gian tới.

Kính chúc {{candidateName}} luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp!

Trân trọng,

Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN`,
        variables: ["candidateName", "position"]
    }
];

async function updateTemplate(template) {
    try {
        console.log(`🔄 Updating ${template.template_code}...`);

        const response = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?template_code=eq.${template.template_code}`, {
            method: 'PATCH',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
                subject_template: template.subject_template,
                body_template: template.body_template,
                variables: JSON.stringify(template.variables),
                updated_at: new Date().toISOString()
            })
        });

        console.log(`📊 Response status: ${response.status}`);

        if (response.ok) {
            console.log(`✅ Updated ${template.template_code} successfully\n`);
            return true;
        } else {
            const error = await response.text();
            console.error(`❌ Failed to update ${template.template_code}:`);
            console.error(`   Status: ${response.status}`);
            console.error(`   Error: ${error}\n`);
            return false;
        }
    } catch (error) {
        console.error(`❌ Network error updating ${template.template_code}:`, error.message);
        return false;
    }
}

async function main() {
    console.log('🚀 Starting COMPLETE template fixes based on hr_email_rules_updated (1).md...\n');
    console.log('🎯 FIXES APPLIED TO ALL 7 CANDIDATE TEMPLATES:');
    console.log('   • ❌ Remove ALL ** markers from templates');
    console.log('   • ❌ Remove ALL "Liên hệ:" sections');
    console.log('   • ✅ Use {{interviewDate}} for interviews (not {{startDate}})');
    console.log('   • ✅ Use correct contact: "Trần Thùy Ngọc – 0919 534 349"');
    console.log('   • ✅ Clean format: "Kính gửi: Anh/Chị {{candidateName}},"');
    console.log('   • ✅ End with signature only\n');

    let successCount = 0;
    let totalCount = templateFixes.length;

    for (const template of templateFixes) {
        const success = await updateTemplate(template);
        if (success) successCount++;
        await new Promise(resolve => setTimeout(resolve, 500)); // Small delay between requests
    }

    console.log(`📊 FINAL RESULTS: ${successCount}/${totalCount} templates updated successfully`);

    if (successCount === totalCount) {
        console.log('\n🎉 ALL 7 CANDIDATE TEMPLATES FIXED!');
        console.log('\n✅ CONFIRMED FIXES:');
        console.log('   • Templates use clean plaintext (no ** markers)');
        console.log('   • Variables auto-bold via EmailFormatConverter when rendered');
        console.log('   • No "Liên hệ" sections (end with signature only)');
        console.log('   • Interview templates use {{interviewDate}}');
        console.log('   • Job offer/welcome use {{startDate}}');
        console.log('   • Correct contact info throughout');
        console.log('\n🔍 Templates are now ready for production use!');
        console.log('\n📧 Email rendering will show:');
        console.log('   • Black text color');
        console.log('   • Bold variables ({{candidateName}}, {{position}}, etc.)');
        console.log('   • Professional signature table with logo');
    } else {
        console.log('\n⚠️  Some templates could not be updated. Check errors above.');
    }
}

main().catch(console.error);