/**
 * 🧪 TEST VOTING INITIALIZATION
 * 
 * Simple Node.js script to test voting data initialization
 * Run: node test-voting-init.js
 */

import { createClient } from '@supabase/supabase-js';

// Supabase client
const supabase = createClient(
  'https://ulmlrsxpchzqovazyihg.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsbWxyc3hwY2h6cW92YXp5aWhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzM5NzYwNzUsImV4cCI6MjA0OTU1MjA3NX0.OxW8VN2cCR2oGWYYzKdA20zp-Q4Y6nFKHfApOOKHnC0'
);

async function initializeVotingData() {
  try {
    console.log('🎯 Initializing voting system data...');

    // 1. Insert voting system settings
    const now = new Date();
    const startDate = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    const endDate = new Date(startDate.getTime() + 5 * 24 * 60 * 60 * 1000);
    const scoringDeadline = new Date(endDate.getTime() + 2 * 24 * 60 * 60 * 1000);

    const settingsData = {
      contest_name: 'Cuộc thi tài năng Kiên Thành Tín 2025',
      contest_start_date: startDate.toISOString(),
      contest_end_date: endDate.toISOString(),
      scoring_deadline: scoringDeadline.toISOString(),
      public_results_enabled: true,
      max_acts_per_judge: 10,
      scoring_criteria: {
        technical_skill: 40,
        creativity: 30,
        stage_presence: 30
      }
    };

    console.log('📊 Inserting voting settings...');
    const { error: settingsError } = await supabase
      .from('vote_system_settings')
      .upsert(settingsData, { onConflict: 'id' });

    if (settingsError) {
      console.error('Settings error:', settingsError);
      return;
    }
    console.log('✅ Settings inserted');

    // 2. Insert sample acts
    console.log('🎭 Inserting sample acts...');
    const sampleActs = [
      {
        name: 'Múa truyền thống',
        description: 'Tiết mục múa dân gian Việt Nam với trang phục áo dài truyền thống',
        performer: 'Đội văn nghệ HR',
        category: 'Dance',
        performance_order: 1
      },
      {
        name: 'Ca khúc pop hiện đại',
        description: 'Mashup các bài hát pop Việt và quốc tế',
        performer: 'Ban nhạc IT',
        category: 'Music',
        performance_order: 2
      },
      {
        name: 'Kịch ngắn hài hước',
        description: 'Tiểu phẩm về cuộc sống văn phòng',
        performer: 'Nhóm diễn viên Sales',
        category: 'Drama',
        performance_order: 3
      }
    ];

    for (const act of sampleActs) {
      const { error } = await supabase
        .from('vote_acts')
        .upsert(act, { onConflict: 'name' });
      
      if (error) console.error('Act error:', error);
    }
    console.log('✅ Acts inserted');

    // 3. Insert sample judges
    console.log('👥 Inserting sample judges...');
    const sampleJudges = [
      {
        name: 'Nguyễn Văn A',
        title: 'Giám đốc Nhân sự',
        expertise: 'Human Resources, Management',
        email: 'nguyen.van.a@company.com',
        is_external: false
      },
      {
        name: 'Trần Thị B',
        title: 'Trưởng phòng Marketing',
        expertise: 'Marketing, Creative Direction',
        email: 'tran.thi.b@company.com',
        is_external: false
      }
    ];

    for (const judge of sampleJudges) {
      const { error } = await supabase
        .from('vote_judges')
        .upsert(judge, { onConflict: 'email' });
      
      if (error) console.error('Judge error:', error);
    }
    console.log('✅ Judges inserted');

    console.log('🎉 Voting data initialization completed!');

  } catch (error) {
    console.error('❌ Failed to initialize voting data:', error);
  }
}

// Check current data
async function checkData() {
  console.log('🔍 Checking current voting data...');
  
  const { data: settings } = await supabase
    .from('vote_system_settings')
    .select('*')
    .single();
  
  const { count: actsCount } = await supabase
    .from('vote_acts')
    .select('*', { count: 'exact', head: true });

  const { count: judgesCount } = await supabase
    .from('vote_judges')
    .select('*', { count: 'exact', head: true });

  console.log('📊 Current data status:');
  console.log('- Settings:', settings ? 'Found' : 'Not found');
  console.log('- Acts:', actsCount || 0);
  console.log('- Judges:', judgesCount || 0);

  if (!settings || !actsCount || !judgesCount) {
    console.log('🚀 Initializing missing data...');
    await initializeVotingData();
  } else {
    console.log('✅ Data already exists');
  }
}

// Run the check
checkData().then(() => {
  console.log('Done!');
}).catch(error => {
  console.error('Error:', error);
});