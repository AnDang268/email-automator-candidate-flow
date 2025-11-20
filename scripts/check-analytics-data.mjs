/**
 * Check Analytics Data
 *
 * Kiểm tra xem có dữ liệu trong bảng candidate_evaluations không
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

async function checkAnalyticsData() {
  console.log('🔍 Checking analytics data...\n');

  // Check candidate_evaluations table
  const { data: evaluations, error: evalError, count } = await supabase
    .from('candidate_evaluations')
    .select('*', { count: 'exact', head: false })
    .limit(5);

  if (evalError) {
    console.error('❌ Error querying candidate_evaluations:', evalError);
    return;
  }

  console.log(`📊 Total evaluations: ${count}`);

  if (count === 0) {
    console.log('\n⚠️  NO DATA FOUND in candidate_evaluations table!');
    console.log('💡 You need to seed sample data for Analytics Dashboard to work.');
    console.log('💡 Run: node scripts/seed-analytics-data.mjs\n');
    return;
  }

  console.log('\n✅ Sample evaluations:');
  console.table(evaluations?.slice(0, 3).map(e => ({
    stage: e.evaluation_stage,
    type: e.evaluation_type,
    role: e.evaluator_role,
    rating: e.overall_rating,
    date: new Date(e.evaluated_at).toLocaleDateString()
  })));

  // Check candidates table
  const { count: candidateCount } = await supabase
    .from('candidates')
    .select('*', { count: 'exact', head: true });

  console.log(`\n👥 Total candidates: ${candidateCount}`);

  // Test RPC functions
  console.log('\n🧪 Testing RPC functions...\n');

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);
  const endDate = new Date();

  // Test funnel analytics
  const { data: funnelData, error: funnelError } = await supabase.rpc(
    'get_recruitment_funnel_analytics',
    {
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      filter_evaluator_role: null,
      filter_evaluation_type: null
    }
  );

  if (funnelError) {
    console.error('❌ get_recruitment_funnel_analytics error:', funnelError);
  } else {
    console.log('✅ get_recruitment_funnel_analytics:', funnelData?.length || 0, 'stages');
  }

  // Test evaluator performance
  const { data: evaluatorData, error: evaluatorError } = await supabase.rpc(
    'compare_evaluator_performance',
    {
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      filter_evaluation_stage: null,
      filter_evaluation_type: null
    }
  );

  if (evaluatorError) {
    console.error('❌ compare_evaluator_performance error:', evaluatorError);
  } else {
    console.log('✅ compare_evaluator_performance:', evaluatorData?.length || 0, 'roles');
  }

  // Test rejection analysis
  const { data: rejectionData, error: rejectionError } = await supabase.rpc(
    'get_rejection_analysis',
    {
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      filter_evaluator_role: null,
      filter_evaluation_stage: null
    }
  );

  if (rejectionError) {
    console.error('❌ get_rejection_analysis error:', rejectionError);
  } else {
    console.log('✅ get_rejection_analysis:', rejectionData?.length || 0, 'reasons');
  }

  // Test source quality
  const { data: sourceData, error: sourceError } = await supabase.rpc(
    'get_candidate_quality_by_source',
    {
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      filter_evaluator_role: null,
      filter_evaluation_stage: null
    }
  );

  if (sourceError) {
    console.error('❌ get_candidate_quality_by_source error:', sourceError);
  } else {
    console.log('✅ get_candidate_quality_by_source:', sourceData?.length || 0, 'sources');
  }

  console.log('\n✅ Analytics check complete!\n');
}

checkAnalyticsData().catch(console.error);
