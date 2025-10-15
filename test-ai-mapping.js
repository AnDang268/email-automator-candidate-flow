/**
 * 🧪 Test AI Field Mapping with Sample Vietnamese CV
 * Run: node test-ai-mapping.js
 */

// Sample Vietnamese CV text (realistic example)
const SAMPLE_CV_TEXT = `
THÔNG TIN ỨNG VIÊN

Họ và tên: NGUYỄN VĂN MINH
Ngày sinh: 15/03/1995
Giới tính: Nam
Điện thoại: 0912345678
Email: nguyenvanminh@gmail.com
Địa chỉ: 123 Đường Lê Lợi, Quận 1, TP. Hồ Chí Minh
LinkedIn: linkedin.com/in/nguyenvanminh

MUC TIÊU NGHỀ NGHIỆP
Mong muốn trở thành một Senior Full-stack Developer tại công ty công nghệ hàng đầu, 
đóng góp vào các dự án có tác động lớn đến cộng đồng.

KỸ NĂNG
• Ngôn ngữ lập trình: JavaScript, TypeScript, Python, Java
• Frontend: React, Vue.js, Angular, Next.js, TailwindCSS
• Backend: Node.js, Express, NestJS, Django, Spring Boot
• Database: PostgreSQL, MongoDB, Redis, MySQL
• DevOps: Docker, Kubernetes, AWS, GCP, CI/CD
• Others: Git, GraphQL, REST API, Microservices

KINH NGHIỆM LÀM VIỆC

Full-stack Developer | ABC Technology Company
Thời gian: 01/2022 - Hiện tại
Mô tả:
• Phát triển và maintain hệ thống quản lý nhân sự cho 500+ nhân viên
• Xây dựng REST API với Node.js và Express, tích hợp PostgreSQL
• Implement frontend với React và TypeScript
• Tối ưu performance, giảm 40% thời gian load trang
• Làm việc theo Agile/Scrum, code review hàng ngày

Junior Developer | XYZ Software Solutions
Thời gian: 06/2020 - 12/2021
Mô tả:
• Phát triển website thương mại điện tử với React và Node.js
• Tích hợp payment gateway (VNPay, MoMo)
• Viết unit test với Jest và React Testing Library
• Collaborate với team 5 người

Intern Developer | Tech Startup Inc
Thời gian: 01/2020 - 05/2020
Email công ty cũ: intern@techstartup.vn
Mô tả:
• Học và thực hành các công nghệ web hiện đại
• Hỗ trợ fix bugs và maintain code

HỌC VẤN

Đại học Bách Khoa TP.HCM
Ngành: Khoa học Máy tính
Thời gian: 2013 - 2017
Tốt nghiệp: Loại Giỏi (GPA: 3.6/4.0)

CHỨNG CHỈ
• AWS Certified Solutions Architect (2023)
• Google Cloud Professional (2022)
• MongoDB Certified Developer (2021)

THÔNG TIN THÊM
• Tuổi: 29
• Tình trạng hôn nhân: Độc thân
• Quốc tịch: Việt Nam
• Mức lương mong muốn: 25-35 triệu VND/tháng
• Hình thức làm việc: Full-time
• Địa điểm ưu tiên: TP. Hồ Chí Minh
• Sẵn sàng làm việc: Ngay lập tức
`;

// Gemini API Configuration
const API_KEY = 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg';
const MODEL = 'gemini-2.5-flash';

// AI Prompt for field extraction
function buildPrompt(cvText) {
  return `You are a professional CV/Resume parser. Extract the following information from the CV text below.
Return the data in JSON format with confidence scores (0-1) for each field.

REQUIRED FIELDS:
- full_name: Full name of the candidate
- email: Email address
- phone: Phone number (Vietnamese format preferred: 0XXXXXXXXX)

OPTIONAL FIELDS:
- address: Full address
- linkedin_url: LinkedIn profile URL
- gender: Gender (Male/Female/Other)
- birthday: Date of birth (YYYY-MM-DD format)
- nationality: Nationality
- marital_status: Marital status
- skills: List of skills (comma-separated)
- experience: Work experience summary
- education: Education background
- career_objectives: Career goals/objectives
- experience_years: Years of experience (number)
- salary_expectation_low: Minimum salary expectation (number in millions VND)
- salary_expectation_high: Maximum salary expectation (number in millions VND)
- preferred_location: Preferred work location
- job_type: Job type preference (Full-time/Part-time/Contract/Freelance)

RULES:
1. If a field is not found in the text, return null for that field with confidence 0
2. For each field, provide a confidence score between 0 and 1
3. Be careful with Vietnamese diacritics (ă, â, đ, ê, ô, ơ, ư, etc.)
4. Extract email from personal info section, NOT from work history
5. Format phone numbers to Vietnamese standard (remove +84, use 0)
6. Parse dates to YYYY-MM-DD format
7. Extract salary as numbers only (remove currency symbols, commas)
8. For experience_years, calculate from work history
9. Preserve Vietnamese characters exactly as they appear

RESPONSE FORMAT:
{
  "full_name": {"value": "string", "confidence": 0.95},
  "email": {"value": "string", "confidence": 0.90},
  "phone": {"value": "string", "confidence": 0.85},
  "address": {"value": "string or null", "confidence": 0.80},
  "linkedin_url": {"value": "string or null", "confidence": 0.75},
  "gender": {"value": "Male/Female/Other or null", "confidence": 0.90},
  "birthday": {"value": "YYYY-MM-DD or null", "confidence": 0.85},
  "nationality": {"value": "string or null", "confidence": 0.80},
  "marital_status": {"value": "string or null", "confidence": 0.75},
  "skills": {"value": "string or null", "confidence": 0.70},
  "experience": {"value": "string or null", "confidence": 0.65},
  "education": {"value": "string or null", "confidence": 0.80},
  "career_objectives": {"value": "string or null", "confidence": 0.75},
  "experience_years": {"value": number or null, "confidence": 0.80},
  "salary_expectation_low": {"value": number or null, "confidence": 0.70},
  "salary_expectation_high": {"value": number or null, "confidence": 0.70},
  "preferred_location": {"value": "string or null", "confidence": 0.75},
  "job_type": {"value": "string or null", "confidence": 0.80}
}

CV TEXT:
${cvText}

Return only the JSON object, no additional text or markdown formatting.`;
}

// Call Gemini API
async function callGeminiAPI(prompt) {
  console.log('🤖 Calling Gemini API...');
  console.log(`📝 Prompt length: ${prompt.length} chars`);
  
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
          maxOutputTokens: 4096, // Increased for full response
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
    console.log(`📊 Token usage: ${tokenUsage?.totalTokenCount || 0} total (${tokenUsage?.promptTokenCount || 0} prompt + ${tokenUsage?.candidatesTokenCount || 0} response)`);
    
    return generatedText;
    
  } catch (error) {
    console.error('❌ Gemini API failed:', error.message);
    throw error;
  }
}

// Parse AI response
function parseAIResponse(aiResponse) {
  console.log('\n📊 Parsing AI response...\n');
  
  // Clean response (remove markdown code blocks if any)
  let cleanedResponse = aiResponse.trim();
  if (cleanedResponse.startsWith('```json')) {
    cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '');
  } else if (cleanedResponse.startsWith('```')) {
    cleanedResponse = cleanedResponse.replace(/```\n?/g, '');
  }
  
  try {
    const parsed = JSON.parse(cleanedResponse);
    
    console.log('✅ JSON parsed successfully\n');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📋 EXTRACTED FIELDS:');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    // Display results with confidence scores
    for (const [field, data] of Object.entries(parsed)) {
      const value = data.value;
      const confidence = data.confidence;
      const confidencePercent = (confidence * 100).toFixed(0);
      
      // Color coding for confidence
      let confidenceIcon = '🔴';
      if (confidence >= 0.9) confidenceIcon = '🟢';
      else if (confidence >= 0.7) confidenceIcon = '🟡';
      else if (confidence >= 0.5) confidenceIcon = '🟠';
      
      console.log(`${confidenceIcon} ${field.padEnd(25)} : ${value || 'null'}`);
      console.log(`   ${''.padEnd(25)}   Confidence: ${confidencePercent}%`);
      console.log('');
    }
    
    console.log('═══════════════════════════════════════════════════════════');
    
    // Calculate average confidence
    const confidences = Object.values(parsed)
      .map(d => d.confidence)
      .filter(c => c > 0);
    
    const avgConfidence = confidences.length > 0
      ? confidences.reduce((a, b) => a + b, 0) / confidences.length
      : 0;
    
    console.log(`\n📊 Average Confidence: ${(avgConfidence * 100).toFixed(1)}%`);
    console.log(`📊 Fields Extracted: ${confidences.length}/${Object.keys(parsed).length}`);
    
    // Check for critical fields
    const criticalFields = ['full_name', 'email', 'phone'];
    const criticalMissing = criticalFields.filter(f => !parsed[f]?.value || parsed[f].confidence < 0.5);
    
    if (criticalMissing.length === 0) {
      console.log('\n✅ All critical fields extracted successfully!');
    } else {
      console.log('\n⚠️  Warning: Missing or low confidence critical fields:');
      criticalMissing.forEach(f => console.log(`   - ${f}`));
    }
    
    return parsed;
    
  } catch (error) {
    console.error('❌ Failed to parse JSON:', error.message);
    console.log('\n📄 Raw response:');
    console.log(cleanedResponse);
    throw error;
  }
}

// Main test function
async function testAIMapping() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║     🧪 AI FIELD MAPPING TEST - VIETNAMESE CV             ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');
  
  console.log('📄 Sample CV Text:');
  console.log('─'.repeat(60));
  console.log(SAMPLE_CV_TEXT.substring(0, 500) + '...\n');
  
  console.log('⚙️  Configuration:');
  console.log(`   Model: ${MODEL}`);
  console.log(`   API Key: ${API_KEY.substring(0, 10)}...`);
  console.log(`   CV Length: ${SAMPLE_CV_TEXT.length} characters\n`);
  
  try {
    // Build prompt
    const prompt = buildPrompt(SAMPLE_CV_TEXT);
    
    // Call Gemini API
    const aiResponse = await callGeminiAPI(prompt);
    
    // Parse and display results
    const extractedData = parseAIResponse(aiResponse);
    
    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('🎉 TEST COMPLETED SUCCESSFULLY!');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    return extractedData;
    
  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error('\nStack:', error.stack);
    process.exit(1);
  }
}

// Run test
testAIMapping();
