#!/usr/bin/env node

/**
 * Setup sample interviewers for testing
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupSampleInterviewers() {
  console.log('🧪 Setting up sample interviewers...');

  const sampleInterviewers = [
    {
      full_name: 'Nguyễn Minh Hùng',
      position: 'Technical Lead',
      department: 'IT Development',
      email: 'hung.nguyen@kienthanhtin.com',
      phone: '0901 234 567',
      can_be_interviewer: true,
      is_active: true,
      speciality: 'Full-stack Development, System Architecture',
      interview_types: 'Technical Interview, System Design'
    },
    {
      full_name: 'Trần Thị Mai',
      position: 'HR Manager',
      department: 'Human Resources',
      email: 'mai.tran@kienthanhtin.com',
      phone: '0912 345 678',
      can_be_interviewer: true,
      is_active: true,
      speciality: 'HR Policies, Culture Fit',
      interview_types: 'HR Interview, Culture Fit Assessment'
    },
    {
      full_name: 'Lê Văn Nam',
      position: 'Project Manager',
      department: 'Operations',
      email: 'nam.le@kienthanhtin.com',
      phone: '0923 456 789',
      can_be_interviewer: true,
      is_active: true,
      speciality: 'Project Management, Team Leadership',
      interview_types: 'Management Interview, Leadership Assessment'
    },
    {
      full_name: 'Phạm Thùy Linh',
      position: 'Senior Developer',
      department: 'IT Development',
      email: 'linh.pham@kienthanhtin.com',
      phone: '0934 567 890',
      can_be_interviewer: true,
      is_active: true,
      speciality: 'Frontend Development, UI/UX',
      interview_types: 'Technical Interview, Code Review'
    },
    {
      full_name: 'Hoàng Đức Anh',
      position: 'DevOps Engineer',
      department: 'IT Infrastructure',
      email: 'anh.hoang@kienthanhtin.com',
      phone: '0945 678 901',
      can_be_interviewer: true,
      is_active: true,
      speciality: 'Cloud Infrastructure, CI/CD',
      interview_types: 'Technical Interview, Infrastructure Design'
    }
  ];

  try {
    console.log('📝 Inserting sample interviewers into company_contacts...');

    for (const interviewer of sampleInterviewers) {
      const { error } = await supabase
        .from('company_contacts')
        .upsert({
          ...interviewer,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'email'
        });

      if (error) {
        console.error(`❌ Error inserting ${interviewer.full_name}:`, error);
      } else {
        console.log(`✅ Added: ${interviewer.full_name} - ${interviewer.position}`);
      }
    }

    console.log('\n🔍 Verifying inserted data...');
    const { data, error } = await supabase
      .from('company_contacts')
      .select('*')
      .eq('can_be_interviewer', true);

    if (error) {
      console.error('❌ Error verifying data:', error);
      return false;
    }

    console.log(`✅ Verification: Found ${data.length} interviewers in company_contacts`);

    // Also check v_interviewers view
    console.log('\n🔍 Checking v_interviewers view...');
    const { data: viewData, error: viewError } = await supabase
      .from('v_interviewers')
      .select('*')
      .limit(5);

    if (viewError) {
      console.error('❌ Error accessing v_interviewers view:', viewError);
      return false;
    }

    console.log(`✅ v_interviewers view: Found ${viewData.length} records`);

    if (viewData.length > 0) {
      console.log('📄 Sample data from v_interviewers:');
      viewData.forEach((record, index) => {
        console.log(`   ${index + 1}. ${record.full_name} - ${record.position}`);
      });
    }

    return true;
  } catch (error) {
    console.error('❌ Error setting up sample interviewers:', error);
    return false;
  }
}

async function main() {
  console.log('🎯 Sample Interviewers Setup');
  console.log('==========================================');

  const success = await setupSampleInterviewers();

  if (success) {
    console.log('\n🎉 SUCCESS: Sample interviewers setup completed!');
    console.log('\n📋 What was added:');
    console.log('✅ 5 sample interviewers in company_contacts table');
    console.log('✅ Mix of Technical, HR, and Management interviewers');
    console.log('✅ All marked as can_be_interviewer = true');
    console.log('\n💡 Next: Refresh the application to see the interviewers list');
  } else {
    console.error('\n❌ Setup failed');
  }
}

main().catch(error => {
  console.error('❌ Script failed:', error);
});