import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function checkRawData() {
  const { data, error } = await supabase
    .from('candidate_profiles')
    .select('work_experience, languages, skills, certifications, marital_status, education_level, major')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error) {
    console.error('Error:', error);
    return;
  }

  console.log('📊 Database raw data (latest candidate):\n');
  console.log('work_experience:', data.work_experience?.substring(0, 200), '...');
  console.log('\nlanguages:', data.languages);
  console.log('\nskills:', data.skills);
  console.log('\ncertifications:', data.certifications);
  console.log('\nmarital_status:', data.marital_status);
  console.log('\neducation_level:', data.education_level);
  console.log('\nmajor:', data.major);
}

checkRawData().catch(console.error);
