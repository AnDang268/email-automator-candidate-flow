const fs = require('fs');
const path = require('path');

// Supabase configuration
const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

// CANDIDATE TEMPLATES ONLY - Follow HR_Email_Rules_KTT.md
// NOTE: USER SYSTEM templates (USER_ACTIVATION, PASSWORD_RESET, FORGOT_PASSWORD) are excluded
// as they use {{full_name}} for user profiles, not candidates
const templateFixes = [
    {
        template_code: 'TEMPLATE_THANKS_AFTER_INTERVIEW',
        subject_template: 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả trao đổi tại Kiên Thành Tín',
        body_template: `Kính gửi: **{{candidateTitle}} {{candidateName}}**,

**Công ty TNHH Kiên Thành Tín** chân thành cảm ơn **{{candidateName}}** đã dành thời gian tham gia buổi phỏng vấn và trao đổi cùng đại diện công ty.

Chúng tôi rất trân trọng những chia sẻ chân thành và góc nhìn chuyên môn của **{{candidateName}}** trong buổi phỏng vấn về vị trí **{{position}}**.

Sau khi cân nhắc kỹ lưỡng các yếu tố liên quan đến định hướng hiện tại của doanh nghiệp, rất tiếc là ở thời điểm này, công ty chưa thể sắp xếp cơ hội hợp tác phù hợp cùng **{{candidateName}}**.

Rất mong sẽ có dịp khác phù hợp hơn để được đồng hành cùng **{{candidateName}}** trong tương lai.

Kính chúc **{{candidateName}}** luôn mạnh khỏe và thành công trên con đường sự nghiệp!

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com`,
        variables: ["candidateName", "candidateTitle", "position"]
    },
    {
        template_code: 'TEMPLATE_THANKS_INTERN_APPLICANT',
        subject_template: 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển thực tập tại Kiên Thành Tín',
        body_template: `Kính gửi: **{{candidateTitle}} {{candidateName}}**,

**Công ty TNHH Kiên Thành Tín** xin chân thành cảm ơn **{{candidateName}}** đã dành thời gian và nỗ lực để ứng tuyển vào vị trí thực tập sinh cho **{{position}}**.

Mặc dù chúng tôi chỉ có thể chọn một số ít ứng viên để gia nhập đội ngũ, nhưng chúng tôi rất trân trọng **{{candidateName}}** vì sự nhiệt huyết và yêu thích công việc mà **{{candidateName}}** đã thể hiện.

Dù kết quả không phải lúc nào cũng như mong đợi, nhưng đây chính là cơ hội học hỏi và phát triển thêm nhiều kỹ năng quý giá. Đừng bao giờ mất niềm tin vào khả năng của mình, vì mỗi bước đi đều mang lại những bài học quý giá.

**Kiên Thành Tín** chúc **{{candidateName}}** sẽ tìm thấy môi trường phù hợp để phát huy hết tiềm năng và bắt đầu một hành trình mới đầy hứng khởi.

Kính chúc **{{candidateName}}** mọi điều tốt đẹp trong tương lai!

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com`,
        variables: ["candidateName", "candidateTitle", "position"]
    },
    {
        template_code: 'TEMPLATE_THANKS_APPLICATION',
        subject_template: 'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả ứng tuyển tại Kiên Thành Tín',
        body_template: `Kính gửi: **{{candidateTitle}} {{candidateName}}**,

**Kiên Thành Tín** xin chân thành cảm ơn **{{candidateName}}** đã dành thời gian quan tâm và gửi hồ sơ ứng tuyển cho vị trí **{{position}}**.

Sau khi xem xét kỹ lưỡng, chúng tôi thật sự trân trọng kinh nghiệm và năng lực của **{{candidateName}}**. Do đặc thù vị trí hiện tại, công ty chưa thể hợp tác cùng **{{candidateName}}** ở thời điểm này.

Hồ sơ của **{{candidateName}}** sẽ được chúng tôi lưu trữ và ưu tiên liên hệ khi có vị trí phù hợp hơn trong tương lai.

Chúng tôi hy vọng sẽ có cơ hội được đồng hành cùng **{{candidateName}}** tại **Kiên Thành Tín** trong thời gian tới.

Kính chúc **{{candidateName}}** luôn thành công và đạt được nhiều cơ hội tốt trong sự nghiệp!

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com`,
        variables: ["candidateName", "candidateTitle", "position"]
    },
    {
        template_code: 'TEMPLATE_WELCOME',
        subject_template: 'Chào mừng {{candidateName}} - Kiên Thành Tín',
        body_template: `Kính gửi: **{{candidateName}}**,

Thay mặt toàn thể cán bộ nhân viên **Công ty TNHH Kiên Thành Tín**, chúng tôi xin chào mừng **{{candidateName}}** chính thức trở thành thành viên của đại gia đình **Kiên Thành Tín**!

Chúng tôi tin tưởng rằng với kinh nghiệm và năng lực của mình, **{{candidateName}}** sẽ đóng góp tích cực vào sự phát triển chung của công ty và đạt được nhiều thành công trong công việc.

Thông tin quan trọng:

Ngày bắt đầu làm việc: **{{startDate}}**
Vị trí: **{{position}}**
Phòng ban: **{{department}}**
Người quản lý trực tiếp: **{{manager}}**

Trong những ngày đầu tiên, đội ngũ nhân sự và các đồng nghiệp sẽ hỗ trợ **{{candidateName}}** làm quen với môi trường làm việc, quy trình và văn hóa công ty.

Nếu có bất kỳ thắc mắc hoặc cần hỗ trợ gì, **{{candidateName}}** vui lòng liên hệ trực tiếp với Phòng Hành chính - Nhân sự.

Chúc **{{candidateName}}** có những trải nghiệm làm việc thú vị và đạt được nhiều thành công tại **Kiên Thành Tín**!

Trân trọng,

**Phòng Hành chính - Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com`,
        variables: ["candidateName", "position", "startDate", "department", "manager"]
    }
];

async function updateTemplate(template) {
    try {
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
                variables: template.variables,
                updated_at: new Date().toISOString()
            })
        });

        if (response.ok) {
            console.log(`✅ Updated ${template.template_code} successfully`);
            return true;
        } else {
            const error = await response.text();
            console.error(`❌ Failed to update ${template.template_code}:`, error);
            return false;
        }
    } catch (error) {
        console.error(`❌ Error updating ${template.template_code}:`, error.message);
        return false;
    }
}

async function main() {
    console.log('🚀 Starting CANDIDATE template fixes according to HR_Email_Rules_KTT.md...\n');
    console.log('📝 NOTE: USER SYSTEM templates (USER_ACTIVATION, PASSWORD_RESET, FORGOT_PASSWORD) are excluded');
    console.log('   as they use {{full_name}} for user profiles, not candidates\n');

    let successCount = 0;
    let totalCount = templateFixes.length;

    for (const template of templateFixes) {
        const success = await updateTemplate(template);
        if (success) successCount++;
        await new Promise(resolve => setTimeout(resolve, 200)); // Small delay between requests
    }

    console.log(`\n📊 Results: ${successCount}/${totalCount} CANDIDATE templates updated successfully`);

    if (successCount === totalCount) {
        console.log('\n🎉 All CANDIDATE templates have been fixed to follow HR rules!');
        console.log('\n✅ Key fixes applied to CANDIDATE templates only:');
        console.log('   • Removed borders (════════)');
        console.log('   • Removed emoji (🔗, 📧, etc.)');
        console.log('   • Removed titles (THƯ MỜI, THÔNG BÁO)');
        console.log('   • Standardized format to "Kính gửi: **{{candidateTitle}} {{candidateName}}**,"');
        console.log('   • Fixed variable lists');
        console.log('   • Applied bold formatting to variables and company name');
        console.log('\n🔧 USER SYSTEM templates remain unchanged (they use different rules)');
    } else {
        console.log('\n⚠️  Some templates could not be updated. Please check the errors above.');
    }
}

main().catch(console.error);