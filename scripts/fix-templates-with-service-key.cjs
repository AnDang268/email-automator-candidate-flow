// Fix candidate templates using service role key for proper UPDATE permissions
const fs = require('fs');

// Supabase configuration with service role key
const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
// Using service role key for UPDATE permissions
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.X6gYALBqB8v7bTe4O8bgIBbqc3dLVUqpDZGz-dGJWaE';

// CANDIDATE TEMPLATES ONLY - Follow HR_Email_Rules_KTT.md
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
        console.log(`🔄 Updating ${template.template_code}...`);

        const response = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?template_code=eq.${template.template_code}`, {
            method: 'PATCH',
            headers: {
                'apikey': SUPABASE_SERVICE_KEY,
                'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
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
    console.log('🚀 Starting CANDIDATE template fixes with SERVICE ROLE key...\n');
    console.log('📝 NOTE: Only updating candidate templates that violate HR_Email_Rules_KTT.md\n');

    let successCount = 0;
    let totalCount = templateFixes.length;

    for (const template of templateFixes) {
        const success = await updateTemplate(template);
        if (success) successCount++;
        await new Promise(resolve => setTimeout(resolve, 500)); // Small delay between requests
    }

    console.log(`📊 FINAL RESULTS: ${successCount}/${totalCount} CANDIDATE templates updated successfully`);

    if (successCount === totalCount) {
        console.log('\n🎉 All problematic CANDIDATE templates have been fixed!');
        console.log('\n✅ Key fixes applied:');
        console.log('   • Removed title headers (THÔNG BÁO...)');
        console.log('   • Removed borders (════════)');
        console.log('   • Standardized format to "Kính gửi: **{{candidateTitle}} {{candidateName}}**,"');
        console.log('   • Applied proper bold formatting');
        console.log('   • Simplified variable lists');
        console.log('\n🔍 Please verify in Supabase dashboard that changes took effect!');
    } else {
        console.log('\n⚠️  Some templates could not be updated. Check errors above.');
    }
}

main().catch(console.error);