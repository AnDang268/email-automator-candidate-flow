const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(
  'https://gfsokdunlgahmjdarwaf.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw'
);

(async () => {
  console.log('Ì¥ç Checking AI configuration...');
  
  // Check legacy config
  console.log('\n1. LEGACY CONFIG:');
  const { data: legacyData } = await supabase
    .from('app_config')
    .select('key, value')
    .in('key', ['ai.gemini.api_key', 'ai.gemini.enabled', 'ai.gemini.model'])
    .order('key');
  
  legacyData?.forEach(config => {
    const isApiKey = config.key.includes('api_key');
    const displayValue = isApiKey && config.value ? 
      config.value.substring(0, 15) + '...' : 
      config.value;
    console.log(`  ${config.key}: ${displayValue}`);
  });
  
  // Check new provider system
  console.log('\n2. NEW PROVIDER SYSTEM:');
  const { data: activeProvider } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ai.active_provider')
    .maybeSingle();
  
  console.log(`  ai.active_provider: ${activeProvider?.value || 'NOT SET'}`);
  
  const { data: providersList } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ai_providers_list')
    .maybeSingle();
    
  if (providersList?.value) {
    const providers = JSON.parse(providersList.value);
    console.log(`  ai_providers_list: ${providers.length} providers found`);
    providers.forEach(p => {
      const apiKeyExists = p.apiKey && !p.apiKey.includes('example');
      console.log(`    - ${p.name}: enabled=${p.enabled}, hasApiKey=${apiKeyExists}`);
    });
  } else {
    console.log('  ai_providers_list: NOT SET');
  }
  
  console.log('\n3. DIAGNOSIS:');
  if (legacyData?.length > 0) {
    console.log('  ‚ö†Ô∏è  Using LEGACY config system');
  }
  if (activeProvider?.value) {
    console.log('  ‚úÖ Using NEW provider system');
  }
  if (!activeProvider?.value && (!legacyData || legacyData.length === 0)) {
    console.log('  ‚ùå NO AI configuration found');
  }
})();
