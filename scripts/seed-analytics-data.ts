/**
 * Seed Analytics Data
 *
 * Tạo dữ liệu mẫu cho Analytics Dashboard
 * - Tạo candidates mẫu từ nhiều nguồn khác nhau
 * - Tạo evaluations với các stage, type, role khác nhau
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Sample data
const sources = ['LinkedIn', 'Indeed', 'Referral', 'Company Website', 'JobStreet'];
const stages = ['screening', 'interview_r1', 'interview_r2', 'final_decision'];
const types = ['accept', 'reject', 'hold', 'forward'];
const roles = ['hr', 'interviewer', 'manager', 'director'];

const rejectionReasons = [
  'Thiếu kinh nghiệm kỹ thuật',
  'Yêu cầu lương quá cao',
  'Kỹ năng giao tiếp kém',
  'Không phù hợp văn hóa công ty',
  'Thiếu kỹ năng leadership',
  'Không đáp ứng yêu cầu công việc',
  'Thái độ không phù hợp',
  'Background check không đạt'
];

const strengths = [
  'Kỹ năng kỹ thuật tốt',
  'Kinh nghiệm phong phú',
  'Giao tiếp tốt',
  'Team player',
  'Quick learner',
  'Problem solving',
  'Leadership skills'
];

const weaknesses = [
  'Thiếu kinh nghiệm',
  'Kỹ năng mềm cần cải thiện',
  'Tiếng Anh chưa tốt',
  'Thiếu kiến thức chuyên môn',
  'Chưa có kinh nghiệm quản lý'
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate(daysAgo: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
  return date;
}

async function seedAnalyticsData() {
  console.log('🌱 Seeding analytics data...\n');

  // Get current user for evaluator_id
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    console.error('❌ No authenticated user found. Please login first.');
    process.exit(1);
  }

  const evaluatorId = user.id;
  const evaluatorEmail = user.email || 'hr@example.com';

  // Create sample candidates
  console.log('📝 Creating sample candidates...');

  const candidatesData = [];
  for (let i = 0; i < 50; i++) {
    candidatesData.push({
      name: `Candidate ${i + 1}`,
      email: `candidate${i + 1}@example.com`,
      phone: `098${String(i + 1).padStart(7, '0')}`,
      source: randomItem(sources),
      status: randomItem(['new', 'screening', 'interviewing', 'offer', 'hired', 'rejected']),
      position: randomItem(['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'DevOps Engineer']),
      created_at: randomDate(90).toISOString()
    });
  }

  const { data: candidates, error: candidateError } = await supabase
    .from('candidates')
    .upsert(candidatesData, { onConflict: 'email' })
    .select();

  if (candidateError) {
    console.error('❌ Error creating candidates:', candidateError);
    return;
  }

  console.log(`✅ Created ${candidates?.length || 0} candidates\n`);

  // Create sample evaluations
  console.log('📊 Creating sample evaluations...');

  const evaluationsData = [];

  for (const candidate of candidates || []) {
    // Each candidate goes through 1-4 evaluation stages
    const numStages = randomInt(1, 4);

    for (let stageIndex = 0; stageIndex < numStages; stageIndex++) {
      const stage = stages[stageIndex];
      const isLastStage = stageIndex === numStages - 1;

      // Determine evaluation type based on stage
      let evalType: string;
      if (isLastStage) {
        // Last stage: 60% accept, 30% reject, 10% hold
        const rand = Math.random();
        if (rand < 0.6) evalType = 'accept';
        else if (rand < 0.9) evalType = 'reject';
        else evalType = 'hold';
      } else {
        // Middle stages: mostly accept/forward
        const rand = Math.random();
        if (rand < 0.7) evalType = 'accept';
        else if (rand < 0.85) evalType = 'forward';
        else if (rand < 0.95) evalType = 'hold';
        else evalType = 'reject';
      }

      // Choose evaluator role based on stage
      let evaluatorRole: string;
      if (stage === 'screening') evaluatorRole = 'hr';
      else if (stage === 'interview_r1') evaluatorRole = randomItem(['hr', 'interviewer']);
      else if (stage === 'interview_r2') evaluatorRole = randomItem(['interviewer', 'manager']);
      else evaluatorRole = randomItem(['manager', 'director']);

      const evaluation = {
        candidate_id: candidate.id,
        evaluation_stage: stage,
        evaluation_type: evalType,
        overall_rating: randomInt(1, 5),
        technical_rating: randomInt(1, 5),
        cultural_fit_rating: randomInt(1, 5),
        communication_rating: randomInt(1, 5),
        strengths: [randomItem(strengths), randomItem(strengths)],
        weaknesses: evalType === 'reject' ? [randomItem(weaknesses)] : [],
        decision_reason: evalType === 'reject' ? randomItem(rejectionReasons) : null,
        notes: `Evaluation notes for ${candidate.name} at ${stage} stage`,
        evaluator_id: evaluatorId,
        evaluator_name: evaluatorEmail.split('@')[0],
        evaluator_role: evaluatorRole,
        evaluator_department: 'Engineering',
        evaluated_at: randomDate(90).toISOString(),
        can_reconsider: evalType === 'reject' && Math.random() > 0.5,
        is_final: isLastStage && (evalType === 'accept' || evalType === 'reject')
      };

      evaluationsData.push(evaluation);

      // If rejected, stop creating more stages
      if (evalType === 'reject') break;
    }
  }

  // Insert evaluations in batches
  const batchSize = 100;
  let inserted = 0;

  for (let i = 0; i < evaluationsData.length; i += batchSize) {
    const batch = evaluationsData.slice(i, i + batchSize);
    const { error } = await supabase
      .from('candidate_evaluations')
      .insert(batch);

    if (error) {
      console.error(`❌ Error inserting batch ${i / batchSize + 1}:`, error);
    } else {
      inserted += batch.length;
      console.log(`✅ Inserted ${inserted}/${evaluationsData.length} evaluations`);
    }
  }

  console.log(`\n✅ Seed complete!`);
  console.log(`📊 Created ${candidates?.length || 0} candidates`);
  console.log(`📊 Created ${inserted} evaluations\n`);

  // Show summary
  console.log('📈 Summary by evaluation type:');
  const typeCounts = evaluationsData.reduce((acc, e) => {
    acc[e.evaluation_type] = (acc[e.evaluation_type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  console.table(typeCounts);

  console.log('\n📈 Summary by stage:');
  const stageCounts = evaluationsData.reduce((acc, e) => {
    acc[e.evaluation_stage] = (acc[e.evaluation_stage] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  console.table(stageCounts);

  console.log('\n📈 Summary by evaluator role:');
  const roleCounts = evaluationsData.reduce((acc, e) => {
    acc[e.evaluator_role] = (acc[e.evaluator_role] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  console.table(roleCounts);
}

seedAnalyticsData().catch(console.error);
