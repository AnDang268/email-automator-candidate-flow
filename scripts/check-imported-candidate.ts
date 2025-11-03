// Check imported candidate data to see what fields are missing
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function checkImportedCandidate() {
  console.log('🔍 Checking most recently imported candidate...\n');

  // Get latest candidate
  const { data: candidates, error: candError } = await supabase
    .from('candidates')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1);

  if (candError || !candidates || candidates.length === 0) {
    console.error('❌ Error fetching candidate:', candError?.message || 'No candidates found');
    return;
  }

  const candidate = candidates[0];
  console.log('📋 CANDIDATE TABLE DATA:');
  console.log('='.repeat(80));
  console.log(`ID: ${candidate.id}`);
  console.log(`Full Name: ${candidate.full_name || '❌ MISSING'}`);
  console.log(`Email: ${candidate.email || '❌ MISSING'}`);
  console.log(`Phone: ${candidate.phone || '❌ MISSING'}`);
  console.log(`Date of Birth: ${candidate.date_of_birth || '❌ MISSING'}`);
  console.log(`Status: ${candidate.status || '❌ MISSING'}`);
  console.log(`Source: ${candidate.source || '❌ MISSING'}`);
  console.log('='.repeat(80));

  // Get candidate profile
  const { data: profiles, error: profError } = await supabase
    .from('candidate_profiles')
    .select('*')
    .eq('candidate_id', candidate.id);

  if (profError || !profiles || profiles.length === 0) {
    console.error('\n❌ Error fetching profile:', profError?.message || 'No profile found');
    return;
  }

  const profile = profiles[0];
  console.log('\n📊 CANDIDATE_PROFILES TABLE DATA:');
  console.log('='.repeat(80));

  // All fields from candidate_profiles schema
  const fields = [
    { key: 'full_name', label: 'Full Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'date_of_birth', label: 'Date of Birth' },
    { key: 'gender', label: 'Gender' },
    { key: 'address', label: 'Address' },
    { key: 'city', label: 'City' },
    { key: 'district', label: 'District' },
    { key: 'nationality', label: 'Nationality' },
    { key: 'marital_status', label: 'Marital Status' },
    { key: 'linkedin_url', label: 'LinkedIn URL' },
    { key: 'facebook_url', label: 'Facebook URL' },
    { key: 'portfolio_url', label: 'Portfolio URL' },
    { key: 'current_position', label: 'Current Position' },
    { key: 'current_company', label: 'Current Company' },
    { key: 'years_of_experience', label: 'Years of Experience' },
    { key: 'career_objective', label: 'Career Objective' },
    { key: 'work_experience', label: 'Work Experience' },
    { key: 'education', label: 'Education' },
    { key: 'skills', label: 'Skills' },
    { key: 'languages', label: 'Languages' },
    { key: 'certifications', label: 'Certifications' },
    { key: 'projects', label: 'Projects' },
    { key: 'awards', label: 'Awards' },
    { key: 'hobbies', label: 'Hobbies' },
    { key: 'references', label: 'References' },
    { key: 'notes', label: 'Notes' },
  ];

  const missingFields: string[] = [];
  const filledFields: string[] = [];

  fields.forEach(field => {
    const value = profile[field.key];
    const hasValue = value && value.toString().trim().length > 0;

    if (hasValue) {
      filledFields.push(field.label);
      const preview = value.toString().substring(0, 100);
      console.log(`✅ ${field.label}: ${preview}${value.toString().length > 100 ? '...' : ''}`);
    } else {
      missingFields.push(field.label);
      console.log(`❌ ${field.label}: MISSING`);
    }
  });

  console.log('\n' + '='.repeat(80));
  console.log(`\n📊 SUMMARY:`);
  console.log(`   ✅ Filled: ${filledFields.length}/${fields.length} fields`);
  console.log(`   ❌ Missing: ${missingFields.length}/${fields.length} fields`);

  if (missingFields.length > 0) {
    console.log(`\n⚠️  Missing fields:`);
    missingFields.forEach(f => console.log(`   - ${f}`));
  }

  // Check raw_text
  console.log('\n📝 Raw Text Length:', profile.raw_text?.length || 0, 'chars');
  if (profile.raw_text && profile.raw_text.length > 0) {
    console.log('📝 Raw Text Preview (first 500 chars):');
    console.log('─'.repeat(80));
    console.log(profile.raw_text.substring(0, 500));
    console.log('─'.repeat(80));
  }
}

checkImportedCandidate().catch(console.error);
