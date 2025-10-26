/**
 * Test CV Import with CHAU_VAN_LEN_AC.pdf
 * Run: npx tsx scripts/test-cv-import.ts
 */

import { readFileSync } from 'fs';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';
import pdfParse from 'pdf-parse';

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testCVImport() {
  console.log('🚀 Testing CV Import with CHAU_VAN_LEN_AC.pdf\n');

  // Step 1: Load prompts from database
  console.log('📋 Step 1: Loading AI prompts from database...');
  const { data: prompts, error: promptError } = await supabase
    .from('ai_extraction_prompts')
    .select('field_name, display_name, priority, prompt_template, is_required')
    .order('priority');

  if (promptError) {
    console.error('❌ Failed to load prompts:', promptError);
    return;
  }

  console.log(`✅ Loaded ${prompts?.length || 0} prompts:\n`);
  prompts?.forEach(p => {
    console.log(`   ${p.priority}. ${p.field_name} (${p.display_name}) ${p.is_required ? '✅ REQUIRED' : '⭕ Optional'}`);
  });

  if (prompts?.length !== 13) {
    console.warn(`\n⚠️  WARNING: Expected 13 prompts, got ${prompts?.length}`);
  }

  // Step 2: Extract text from PDF
  console.log('\n📄 Step 2: Extracting text from PDF...');
  const pdfPath = 'C:/Users/ancld/Downloads/7. CHAU_VAN_LEN_AC.pdf';
  const pdfBuffer = readFileSync(pdfPath);
  const pdfData = await pdfParse(pdfBuffer);
  const cvText = pdfData.text;

  console.log(`✅ Extracted ${cvText.length} characters`);
  console.log(`📝 First 300 chars:\n${cvText.substring(0, 300)}...\n`);

  // Step 3: Get AI provider from app_config
  console.log('🔑 Step 3: Getting AI provider config...');
  const { data: appConfigs } = await supabase
    .from('app_config')
    .select('*');

  console.log(`📋 App configs: ${appConfigs?.length || 0} found`);

  // For now, use hardcoded Gemini key (replace with actual from System Admin)
  const GEMINI_API_KEY = 'AIzaSyBPF4h_wkfuXhgEbTgf-SdNPrwJBkQr0y0'; // TODO: Get from app_config
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

  console.log('✅ AI provider initialized\n');

  // Step 4: Build batch extraction prompt
  console.log('🤖 Step 4: Building AI extraction prompt...');

  const fieldInstructions = prompts
    ?.sort((a, b) => a.priority - b.priority)
    .map(prompt => `
📌 **${prompt.priority}. ${prompt.display_name}** (field: "${prompt.field_name}")
${prompt.is_required ? '✅ REQUIRED' : '⭕ Optional'}

Instructions:
${prompt.prompt_template}
---
`).join('\n');

  const combinedPrompt = `
🤖 **CV DATA EXTRACTION - ALL FIELDS IN ONE RESPONSE**

Extract ALL the following fields from the CV and return as a SINGLE JSON object.

⚠️ CRITICAL RULES:
1. Return VALID JSON only (no markdown, no code blocks)
2. Use EXACT field names as specified
3. For missing fields, use: null for strings, [] for arrays, 0 for numbers
4. Vietnamese text: preserve diacritics (ă, â, đ, ê, ô, ơ, ư)

📋 **FIELDS TO EXTRACT:**

${fieldInstructions}

📄 **CV TEXT:**
${cvText}

🎯 **OUTPUT FORMAT:**
Return a JSON object with this EXACT structure:
{
  "full_name": "string or null",
  "email": "string or null",
  "phone": "string or null",
  "date_of_birth": "string or null",
  "address": "string or null",
  "experience_years": number or 0,
  "education": "string or null",
  "salary_expectation": number or 0,
  "location": "string or null",
  "skills": ["array of strings"] or [],
  "career_objectives": "string or null",
  "linkedin_url": "string or null"
}

⚠️ IMPORTANT: Return ONLY the JSON object, NO other text!
`;

  console.log('✅ Prompt built\n');

  // Step 5: Call Gemini AI
  console.log('🧠 Step 5: Calling Gemini AI...');
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 2000,
    }
  });

  const result = await model.generateContent(combinedPrompt);
  const response = result.response.text();

  console.log('✅ AI response received\n');
  console.log('📤 Raw AI Response:');
  console.log(response);
  console.log('\n');

  // Step 6: Parse JSON
  console.log('🔍 Step 6: Parsing JSON response...');

  let jsonData: any;
  try {
    // Remove markdown code blocks if present
    let cleanedResponse = response.trim();
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
    } else if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.replace(/^```\n/, '').replace(/\n```$/, '');
    }

    jsonData = JSON.parse(cleanedResponse);
    console.log('✅ JSON parsed successfully\n');
  } catch (parseError) {
    console.error('❌ Failed to parse JSON:', parseError);
    console.log('Response was:', response);
    return;
  }

  // Step 7: Display results
  console.log('📊 Step 7: Extraction Results:\n');
  console.log('=' .repeat(60));

  const fields = [
    { name: 'full_name', label: 'Tên đầy đủ', expected: 'Châu Văn Lên' },
    { name: 'email', label: 'Email', expected: 'chaulenac@gmail.com or lenac@gmail.com' },
    { name: 'phone', label: 'Số điện thoại', expected: '0932.790.890' },
    { name: 'date_of_birth', label: 'Ngày sinh', expected: '13/10/1983' },
    { name: 'address', label: 'Địa chỉ', expected: 'TP.HCM or specific address' },
    { name: 'experience_years', label: 'Số năm kinh nghiệm', expected: '~15-20' },
    { name: 'education', label: 'Học vấn', expected: 'Đại học...' },
    { name: 'salary_expectation', label: 'Lương mong muốn', expected: 'Number' },
    { name: 'location', label: 'Địa điểm làm việc', expected: 'TP.HCM' },
    { name: 'skills', label: 'Kỹ năng', expected: 'Array of skills' },
    { name: 'career_objectives', label: 'Mục tiêu', expected: 'Text' },
    { name: 'linkedin_url', label: 'LinkedIn', expected: 'URL or null' },
  ];

  let successCount = 0;
  let missingCount = 0;

  fields.forEach(field => {
    const value = jsonData[field.name];
    const hasValue = value !== null && value !== '' && value !== 0 && (!Array.isArray(value) || value.length > 0);

    if (hasValue) {
      console.log(`✅ ${field.label.padEnd(20)}: ${JSON.stringify(value)}`);
      successCount++;
    } else {
      console.log(`❌ ${field.label.padEnd(20)}: MISSING`);
      missingCount++;
    }

    if (field.expected) {
      console.log(`   Expected: ${field.expected}`);
    }
    console.log('');
  });

  console.log('=' .repeat(60));
  console.log(`\n📈 Summary:`);
  console.log(`   ✅ Extracted: ${successCount}/12 fields (${Math.round(successCount/12*100)}%)`);
  console.log(`   ❌ Missing: ${missingCount}/12 fields`);

  // Step 8: Specific checks for known fields
  console.log('\n🔍 Step 8: Specific Field Validation:\n');

  const checks = [
    {
      field: 'phone',
      value: jsonData.phone,
      expectedPattern: /0932[.\s-]?790[.\s-]?890/,
      message: 'Phone should be "0932.790.890" or similar'
    },
    {
      field: 'email',
      value: jsonData.email,
      expectedPattern: /(chaulenac|lenac)@gmail\.com/,
      message: 'Email should contain "lenac@gmail.com" or "chaulenac@gmail.com"'
    },
    {
      field: 'address',
      value: jsonData.address,
      expectedPattern: /tp\.?hcm|hồ chí minh|sài gòn/i,
      message: 'Address should mention TP.HCM or similar'
    }
  ];

  checks.forEach(check => {
    if (check.value && check.expectedPattern.test(String(check.value))) {
      console.log(`✅ ${check.field}: PASS - ${check.value}`);
    } else {
      console.log(`❌ ${check.field}: FAIL - ${check.value}`);
      console.log(`   ${check.message}`);
    }
  });

  console.log('\n✅ Test completed!\n');
}

testCVImport().catch(err => {
  console.error('💥 Test failed:', err);
  process.exit(1);
});
