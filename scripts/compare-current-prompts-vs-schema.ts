/**
 * Compare current database prompts vs required schema fields
 */

// Current prompts in database (from user's INSERT statement)
const CURRENT_PROMPTS = [
  'salary_expectation',      // → salary_expectation_low/high (cần tách thành 2)
  'address',                 // ✓ candidates table
  'skills',                  // ✓ candidate_profiles.skills (text)
  'phone',                   // ✓ candidates table
  'date_of_birth',           // → birthday (cần đổi tên)
  'experience_years',        // ✓ candidate_profiles.experience_years
  'location',                // → preferred_location (cần đổi tên)
  'email',                   // ✓ candidates table
  'career_objectives',       // ✓ candidate_profiles.career_objectives
  'full_name',               // ✓ candidates table
  'linkedin_url',            // ✓ candidates table
  'education'                // → education (JSONB) hoặc education_level (text)
];

// Required fields from candidates table
const CANDIDATES_FIELDS = [
  'full_name',      // ✓ Có
  'email',          // ✓ Có
  'phone',          // ✓ Có
  'address',        // ✓ Có
  'gender',         // ❌ THIẾU
  'linkedin_url'    // ✓ Có
];

// Required fields from candidate_profiles table
const CANDIDATE_PROFILES_FIELDS = {
  // Basic info
  birthday: 'date_of_birth',           // ⚠️ Có nhưng tên khác
  marital_status: null,                 // ❌ THIẾU
  nationality: null,                    // ❌ THIẾU

  // Salary
  salary_expectation_low: 'salary_expectation',   // ⚠️ Có nhưng cần tách
  salary_expectation_high: 'salary_expectation',  // ⚠️ Có nhưng cần tách

  // Experience
  experience_years: 'experience_years', // ✓ Có
  career_level: null,                   // ❌ THIẾU

  // Job preferences
  job_type: null,                       // ❌ THIẾU
  preferred_location: 'location',       // ⚠️ Có nhưng tên khác
  preferred_industries: null,           // ❌ THIẾU
  career_objectives: 'career_objectives', // ✓ Có

  // Skills (JSONB)
  language_skills: null,                // ❌ THIẾU
  technical_skills: null,               // ❌ THIẾU
  soft_skills: null,                    // ❌ THIẾU

  // Text summary
  skills: 'skills',                     // ✓ Có (text)

  // Certifications & Education
  certs: null,                          // ❌ THIẾU
  education: 'education',               // ⚠️ Có nhưng không rõ format
  education_level: 'education',         // ⚠️ Có nhưng prompt trả về text, không phải enum
  major: null,                          // ❌ THIẾU

  // Career info
  cv_summary: null,                     // ❌ THIẾU
  current_position: null,               // ❌ THIẾU
  current_company: null,                // ❌ THIẾU
  availability_date: null,              // ❌ THIẾU

  // Work history & achievements
  work_history: null,                   // ❌ THIẾU (JSONB)
  achievements: null,                   // ❌ THIẾU
  professional_references: null,        // ❌ THIẾU (JSONB)

  // Other
  portfolio_url: null,                  // ❌ THIẾU
  notes: null                           // ❌ Không cần prompt (manual)
};

console.log('═'.repeat(80));
console.log('📊 PHÂN TÍCH PROMPTS HIỆN TẠI VS DATABASE SCHEMA');
console.log('═'.repeat(80));
console.log();

console.log('📋 PROMPTS HIỆN CÓ (12 prompts):');
CURRENT_PROMPTS.forEach((prompt, i) => {
  console.log(`${i + 1}. ${prompt}`);
});
console.log();

console.log('═'.repeat(80));
console.log('✅ CANDIDATES TABLE - COVERAGE');
console.log('═'.repeat(80));

let candidatesOK = 0;
let candidatesMissing = 0;

CANDIDATES_FIELDS.forEach(field => {
  const hasPrompt = CURRENT_PROMPTS.includes(field);
  if (hasPrompt) {
    console.log(`✅ ${field} - Có prompt`);
    candidatesOK++;
  } else {
    console.log(`❌ ${field} - THIẾU prompt`);
    candidatesMissing++;
  }
});

console.log();
console.log(`Coverage: ${candidatesOK}/${CANDIDATES_FIELDS.length} (${Math.round(candidatesOK / CANDIDATES_FIELDS.length * 100)}%)`);
console.log();

console.log('═'.repeat(80));
console.log('✅ CANDIDATE_PROFILES TABLE - COVERAGE');
console.log('═'.repeat(80));

let profilesOK = 0;
let profilesPartial = 0;
let profilesMissing = 0;

Object.entries(CANDIDATE_PROFILES_FIELDS).forEach(([field, currentPrompt]) => {
  if (currentPrompt && CURRENT_PROMPTS.includes(currentPrompt)) {
    if (currentPrompt === field) {
      console.log(`✅ ${field} - Có prompt chính xác: "${currentPrompt}"`);
      profilesOK++;
    } else {
      console.log(`⚠️  ${field} - Có prompt nhưng tên khác: "${currentPrompt}"`);
      profilesPartial++;
    }
  } else {
    console.log(`❌ ${field} - THIẾU prompt`);
    profilesMissing++;
  }
});

console.log();
console.log(`Coverage: ${profilesOK} chính xác, ${profilesPartial} một phần, ${profilesMissing} thiếu (Tổng: ${Object.keys(CANDIDATE_PROFILES_FIELDS).length})`);
console.log();

console.log('═'.repeat(80));
console.log('⚠️  VẤN ĐỀ CẦN FIX');
console.log('═'.repeat(80));
console.log();

console.log('1. ❌ PROMPTS THIẾU HOÀN TOÀN (20 fields):');
console.log('   candidates:');
console.log('   - gender');
console.log();
console.log('   candidate_profiles:');
const missingFields = Object.entries(CANDIDATE_PROFILES_FIELDS)
  .filter(([_, prompt]) => !prompt)
  .map(([field]) => field);
missingFields.forEach(field => {
  console.log(`   - ${field}`);
});
console.log();

console.log('2. ⚠️  PROMPTS CẦN ĐỔI TÊN (3 fields):');
console.log('   - date_of_birth → birthday (database dùng birthday)');
console.log('   - location → preferred_location (database dùng preferred_location)');
console.log('   - salary_expectation → salary_expectation_low + salary_expectation_high (cần tách thành 2)');
console.log();

console.log('3. ⚠️  PROMPTS CẦN CHỈNH SỬA:');
console.log('   - education: Hiện trả về text "Đại học", cần JSONB format cho education field');
console.log('   - education: Cần thêm education_level (text enum) field riêng');
console.log();

console.log('═'.repeat(80));
console.log('🎯 TÓM TẮT');
console.log('═'.repeat(80));
console.log();
console.log(`Prompts hiện có: 12`);
console.log(`Prompts cần có: ~33 (candidates: 6, candidate_profiles: 27)`);
console.log();
console.log(`✅ Đủ thông tin: ${candidatesOK + profilesOK} fields`);
console.log(`⚠️  Một phần: ${profilesPartial} fields (cần đổi tên/format)`);
console.log(`❌ Thiếu hoàn toàn: ${candidatesMissing + profilesMissing} fields`);
console.log();

console.log('═'.repeat(80));
console.log('💡 KHUYẾN NGHỊ');
console.log('═'.repeat(80));
console.log();
console.log('1. ⭐ Ưu tiên cao (bổ sung ngay):');
console.log('   - gender (candidates)');
console.log('   - salary_expectation_low, salary_expectation_high (tách salary_expectation)');
console.log('   - marital_status, nationality (basic info)');
console.log('   - career_level, education_level, major (career/education)');
console.log('   - current_position, current_company (career info)');
console.log();
console.log('2. 📋 Ưu tiên trung bình:');
console.log('   - job_type, preferred_industries');
console.log('   - cv_summary, availability_date');
console.log('   - portfolio_url, achievements');
console.log();
console.log('3. 📝 Ưu tiên thấp (JSONB fields):');
console.log('   - language_skills, technical_skills, soft_skills');
console.log('   - certs, education (JSONB), work_history');
console.log('   - professional_references');
console.log();
console.log('4. 🔧 Sửa prompts hiện có:');
console.log('   - Đổi tên: date_of_birth → birthday');
console.log('   - Đổi tên: location → preferred_location');
console.log('   - Tách: salary_expectation → _low + _high');
console.log('   - Thêm: education_level (enum validation)');
console.log();
