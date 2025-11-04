// Watch latest candidate_profiles after import test
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function watchLatestImport() {
  console.log('👀 Watching for latest candidate import...\n');

  // Poll every 2 seconds for new candidate
  let lastCandidateId = '';

  const checkInterval = setInterval(async () => {
    const { data: candidates } = await supabase
      .from('candidates')
      .select('id, full_name, created_at')
      .order('created_at', { ascending: false })
      .limit(1);

    if (!candidates || candidates.length === 0) {
      console.log('⏳ No candidates yet...');
      return;
    }

    const latest = candidates[0];

    if (latest.id !== lastCandidateId) {
      lastCandidateId = latest.id;
      console.log('\n🆕 NEW CANDIDATE DETECTED!');
      console.log('='.repeat(80));
      console.log(`Name: ${latest.full_name}`);
      console.log(`ID: ${latest.id}`);
      console.log(`Created: ${latest.created_at}`);
      console.log('='.repeat(80));

      // Check profile
      const { data: profiles } = await supabase
        .from('candidate_profiles')
        .select('*')
        .eq('candidate_id', latest.id);

      if (!profiles || profiles.length === 0) {
        console.log('\n❌ NO PROFILE FOUND!');
        return;
      }

      const profile = profiles[0];

      // Count filled fields
      const allFields = [
        'full_name', 'email', 'phone', 'date_of_birth', 'gender',
        'address', 'city', 'district', 'nationality', 'marital_status',
        'linkedin_url', 'facebook_url', 'portfolio_url',
        'current_position', 'current_company', 'years_of_experience',
        'career_objective', 'work_experience', 'education', 'skills',
        'languages', 'certifications', 'projects', 'awards', 'hobbies',
        'references', 'notes'
      ];

      const filledFields = allFields.filter(f => {
        const value = profile[f];
        return value && value.toString().trim().length > 0;
      });

      const missingFields = allFields.filter(f => {
        const value = profile[f];
        return !value || value.toString().trim().length === 0;
      });

      console.log('\n📊 PROFILE ANALYSIS:');
      console.log('='.repeat(80));
      console.log(`✅ Filled: ${filledFields.length}/27 fields`);
      console.log(`❌ Missing: ${missingFields.length}/27 fields`);
      console.log(`📝 Raw text: ${profile.raw_text?.length || 0} chars`);

      if (filledFields.length > 0) {
        console.log('\n✅ Filled fields:');
        filledFields.forEach(f => {
          const value = profile[f];
          const preview = typeof value === 'string'
            ? value.substring(0, 50)
            : JSON.stringify(value).substring(0, 50);
          console.log(`   - ${f}: ${preview}${value.toString().length > 50 ? '...' : ''}`);
        });
      }

      if (missingFields.length > 0) {
        console.log('\n❌ Missing fields:');
        missingFields.forEach(f => console.log(`   - ${f}`));
      }

      console.log('\n' + '='.repeat(80));

      if (filledFields.length >= 20) {
        console.log('\n🎉 SUCCESS! Most fields are filled!');
      } else if (filledFields.length >= 10) {
        console.log('\n⚠️  PARTIAL: Some fields filled, but many missing');
      } else {
        console.log('\n❌ FAILED: Very few fields filled');
      }

      console.log('\n👉 Import another CV to test again, or press Ctrl+C to stop\n');
    }
  }, 2000);

  // Handle Ctrl+C
  process.on('SIGINT', () => {
    console.log('\n\n👋 Stopping watch...');
    clearInterval(checkInterval);
    process.exit(0);
  });

  console.log('⏳ Waiting for new import... (Press Ctrl+C to stop)');
}

watchLatestImport().catch(console.error);
