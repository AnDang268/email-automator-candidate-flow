/**
 * 🧪 Test AI Field Mapping with Real CV from PDF
 * Run: node test-cv-real.js
 */

// Gemini API Configuration
const API_KEY = 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg';
const MODEL = 'gemini-2.5-flash';

// Real CV Text from: 7. CHAU_VAN_LEN_AC.pdf
const CV_TEXT_FROM_PDF = `
CHÂU VĂN LÊN
ỨNG TUYỂN VỊ TRÍ: KẾ TOÁN TRƯỞNG

❖ Ngày sinh: 13/10/1983;   Giới tính: Nam
❖ Điện thoại: 0932.790.890  (có zalo) ;  Email: chaulenac@gmail.com
❖ Hộ khẩu thường trú: 22/6B Huỳnh Tấn Phát, P.Tân Thuận Đông, Quận 7, Tp.HCM

THÔNG TIN CHUNG
• Trình độ học vấn: Đại học Kế toán tài chính doanh nghiệp.
• Kinh nghiệm: Hơn 15 năm kế toán, trong đó hơn 10 năm liên tiếp là Kế toán trưởng/ kiêm nhiệm Phó giám đốc tài chính
• Chức vụ, cấp bậc hiện tại: Kế toán trưởng
• Mức lương mong muốn tối thiểu: 30 triệu đồng.
• Nơi làm việc mong muốn: Tất cả các quận/huyện Tp.HCM và các tỉnh lân cận Tp.HCM.

MỤC TIÊU NGHỀ NGHIỆP
➢ Tham mưu, đưa ra các hướng dẫn và tư vấn chiến lược nhằm đạt được các cam kết tài chính.
➢ Thiết lập và vận hành tất cả các chính sách, quy trình tài chính kế toán cần thiết
➢ Tìm một công ty phát huy hết sở trường, thể hiện hết khả năng, bằng tư duy, sáng tạo để gắng bó lâu dài
➢ Luôn luôn rèn luyện kỹ năng chuyên môn; Phát huy vai trò lãnh đạo chuyên nghiệp và hiệu quả

KINH NGHIỆM LÀM VIỆC

Công ty thứ 4: Công Ty Cổ Phần Truyền Thông Vinama
Thời gian: 02/2023 – Đến nay (Hơn 1 năm)
Vị trí: Kế toán trưởng
Email công ty: tantran@vinama.asia
Ngành nghề: Quảng cáo Pano, Led, tổ chức sự kiện ngoài trời
Mức lương: 35.000.000đ

Công ty thứ 3: Công Ty CP Sản Xuất Xây Dựng Hưng Long Phước
Thời gian: 05/2017 – 02/2023 (Gần 6 năm)
Vị trí: Kế toán trưởng / kiêm nhiệm Phó giám đốc tài chính
Mức lương: 20.000.000đ - 32.000.000đ

Công ty thứ 2: Công Ty Cổ Phần Thiết Bị Điện Vinasino
Thời gian: 01/2014 - 05/2017 (3.5 năm)
Vị trí: Kế toán trưởng / kiêm nhiệm Phó giám đốc tài chính
Mức lương: 15.000.000 - 20.000.000 đồng

Công ty thứ 1: Công Ty TNHH Thiết Bị Giáo Dục Hồng Anh
Thời gian: 11/2008 - 12/2013 (Hơn 5 năm)
Vị trí: Kế toán viên 2 năm, Kế toán tổng hợp 3 năm, Kế toán trưởng: 2 tháng
Mức lương: 4.000.000đ - 11.000.000đ

HỌC VẤN
• 09/2010 - 09/2013: Đại học Kế toán tài chính doanh nghiệp - Trường ĐH Lương Thế Vinh (liên thông)
• 09/2006 - 10/2008: Trung cấp Hạch toán kế toán doanh nghiệp - Trường TC KTKT Vạn Tường, Quận 10, Tp.HCM
• 08/2013 - 12/2013: Chứng chỉ kế toán trưởng - Trường đại học kinh tế Tp.HCM
• 11/2022 - 03/2023: CFO – Giám đốc tài chính - Học viện doanh nhân PTI
• 05/2023 - 06/2023: Nâng cao năng lực quản lý cấp trung - Học viện doanh nhân PTI
• 06/2022 - 07/2022: CPA - Chứng chỉ hành nghề kế toán, kiểm toán - Bộ tài chính (Đã hoàn thành khóa học năm 2022, chưa thi lấy chứng chỉ)

KỸ NĂNG
✓ Tầm nhìn chiến lược theo chuyên môn.
✓ Kỹ năng tư duy tổng hợp và phân tích; nhạy bén, logic.
✓ Có khả năng đào tạo và hướng dẫn nhân viên.
✓ Kỹ năng lập, theo dõi, thực hiện kế hoạch.
✓ Kỹ năng giao tiếp, đàm phán và giải quyết vấn đề.
✓ Khả năng chịu được áp lực công việc cường độ rất cao.
✓ Quản lý thời gian cá nhân hiệu quả.
✓ Tin học văn phòng và phần mềm kế toán tốt.
✓ Cộng tác và triển khai thành công phần mềm quản lý ERP.
✓ Có thể lái xe ô tô (Hạng B2)

PHẨM CHẤT
✓ Đạo Đức bản thân tốt, tôn trọng đạo đức văn hoá công sở, bảo mật tuyệt đối mọi thông tin.
✓ Đối với công việc luôn Tận Tuỵ, tậm tâm hết lòng hết sức.
✓ Tiên phong, sáng tạo, cam kết, tận tâm, chia sẻ.
`;

// Call Gemini API
async function callGeminiAPI(cvText) {
  console.log('🤖 Calling Gemini API...');
  console.log(`📝 CV text length: ${cvText.length} chars\n`);
  
  const prompt = `You are a professional CV/Resume parser. Extract the following information from the Vietnamese CV text below.
Return the data in JSON format with confidence scores (0-1) for each field.

REQUIRED FIELDS:
- full_name: Full name of the candidate
- email: Email address  
- phone: Phone number (Vietnamese format: 0XXXXXXXXX)

OPTIONAL FIELDS:
- address: Full address
- gender: Gender (Male/Female/Other in Vietnamese: Nam/Nữ/Khác)
- birthday: Date of birth (YYYY-MM-DD format)
- nationality: Nationality
- marital_status: Marital status (in Vietnamese)
- skills: List of skills (comma-separated)
- experience: Work experience summary
- education: Education background
- career_objectives: Career goals/objectives
- experience_years: Years of experience (number)
- salary_expectation_low: Minimum salary (number in millions VND)
- salary_expectation_high: Maximum salary (number in millions VND)
- preferred_location: Preferred work location
- job_type: Job type (Full-time/Part-time/etc)

IMPORTANT RULES:
1. Extract email from PERSONAL INFO section ONLY, NOT from work history
2. Preserve ALL Vietnamese diacritics (ă, â, đ, ê, ô, ơ, ư, etc.)
3. Format dates to YYYY-MM-DD
4. Phone: remove +84, use 0XXXXXXXXX
5. Return null with confidence 0 if field not found
6. Be very careful with the candidate's actual email vs company emails

RESPONSE FORMAT (JSON only, no markdown):
{
  "full_name": {"value": "FULL NAME", "confidence": 0.95},
  "email": {"value": "email@example.com", "confidence": 0.90},
  "phone": {"value": "0912345678", "confidence": 0.85},
  "address": {"value": "address or null", "confidence": 0.80},
  "gender": {"value": "Nam/Nữ or null", "confidence": 0.75},
  "birthday": {"value": "1995-03-15 or null", "confidence": 0.80},
  "nationality": {"value": "nationality or null", "confidence": 0.70},
  "marital_status": {"value": "status or null", "confidence": 0.70},
  "skills": {"value": "skills or null", "confidence": 0.65},
  "experience": {"value": "experience or null", "confidence": 0.60},
  "education": {"value": "education or null", "confidence": 0.75},
  "career_objectives": {"value": "objectives or null", "confidence": 0.70},
  "experience_years": {"value": 5 or null, "confidence": 0.75},
  "salary_expectation_low": {"value": 15 or null, "confidence": 0.60},
  "salary_expectation_high": {"value": 25 or null, "confidence": 0.60},
  "preferred_location": {"value": "location or null", "confidence": 0.65},
  "job_type": {"value": "type or null", "confidence": 0.70}
}

CV TEXT:
${cvText}

Return ONLY the JSON object, no additional text or markdown.`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          topP: 0.95,
          topK: 40,
          maxOutputTokens: 4096,
        }
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Gemini API error: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    
    if (!data.candidates || !data.candidates[0]?.content?.parts[0]?.text) {
      throw new Error('Invalid response from Gemini API');
    }

    const generatedText = data.candidates[0].content.parts[0].text;
    const tokenUsage = data.usageMetadata;
    
    console.log('✅ Gemini response received');
    console.log(`📊 Tokens: ${tokenUsage?.totalTokenCount || 0} (prompt: ${tokenUsage?.promptTokenCount || 0}, response: ${tokenUsage?.candidatesTokenCount || 0})\n`);
    
    return generatedText;
    
  } catch (error) {
    console.error('❌ API Error:', error.message);
    throw error;
  }
}

// Parse and display results
function displayResults(jsonResponse) {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📋 EXTRACTED FIELDS FROM CV:');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  // Clean response
  let cleaned = jsonResponse.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/```json\n?/g, '').replace(/```\n?$/g, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/```\n?/g, '');
  }
  
  try {
    const parsed = JSON.parse(cleaned);
    
    // Display each field
    for (const [field, data] of Object.entries(parsed)) {
      const value = data.value;
      const confidence = data.confidence;
      const percent = (confidence * 100).toFixed(0);
      
      // Color indicator
      let icon = '🔴';
      if (confidence >= 0.9) icon = '🟢';
      else if (confidence >= 0.7) icon = '🟡';
      else if (confidence >= 0.5) icon = '🟠';
      
      const displayValue = value === null ? '(not found)' : value;
      console.log(`${icon} ${field.padEnd(25)} : ${displayValue}`);
      console.log(`   ${' '.padEnd(25)}   Confidence: ${percent}%\n`);
    }
    
    console.log('═══════════════════════════════════════════════════════════');
    
    // Calculate stats
    const values = Object.values(parsed);
    const foundFields = values.filter(d => d.value !== null).length;
    const totalFields = values.length;
    const avgConfidence = values.reduce((sum, d) => sum + d.confidence, 0) / totalFields;
    
    console.log(`\n📊 Statistics:`);
    console.log(`   Fields extracted: ${foundFields}/${totalFields}`);
    console.log(`   Average confidence: ${(avgConfidence * 100).toFixed(1)}%`);
    
    // Check critical fields
    const critical = ['full_name', 'email', 'phone'];
    const criticalOK = critical.every(f => parsed[f]?.value && parsed[f].confidence >= 0.7);
    
    if (criticalOK) {
      console.log(`   Critical fields: ✅ All present`);
    } else {
      console.log(`   Critical fields: ⚠️  Some missing`);
    }
    
    console.log('\n═══════════════════════════════════════════════════════════\n');
    
    return parsed;
    
  } catch (error) {
    console.error('❌ Failed to parse JSON:', error.message);
    console.log('\n📄 Raw response:\n', cleaned);
    throw error;
  }
}

// Main test
async function testRealCV() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║   🧪 TEST AI FIELD MAPPING - REAL VIETNAMESE CV          ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');
  
  console.log(`📄 CV File: 7. CHAU_VAN_LEN_AC.pdf`);
  console.log(`📏 Text length: ${CV_TEXT_FROM_PDF.length} characters\n`);
  
  try {
    const aiResponse = await callGeminiAPI(CV_TEXT_FROM_PDF);
    const extracted = displayResults(aiResponse);
    
    console.log('🎉 TEST COMPLETED SUCCESSFULLY!\n');
    return extracted;
    
  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    process.exit(1);
  }
}

testRealCV();
