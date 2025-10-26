const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(
  'https://gfsokdunlgahmjdarwaf.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw'
);

(async () => {
  console.log('Ì¥ç Checking app_config access...');
  
  // Try simple insert
  const { data, error } = await supabase
    .from('app_config')
    .insert({
      key: 'test.ai.access',
      value: 'test',
      description: 'Test AI access'
    });
    
  if (error) {
    console.error('‚ùå Cannot insert to app_config:', error.message);
    console.log('Ì≤° This suggests RLS policy prevents anonymous writes');
  } else {
    console.log('‚úÖ Can write to app_config');
  }
  
  // Try to read existing configs
  const { data: existing } = await supabase
    .from('app_config')
    .select('key, value')
    .limit(5);
    
  console.log(`Ì≥ä Can read ${existing?.length || 0} existing configs`);
})();
