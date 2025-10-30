// Analyze and clean up redundant AI configurations
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function analyzeAndCleanupConfigs() {
  console.log('🔍 Analyzing AI configuration redundancy...\n');
  
  try {
    // 1. Get all AI-related configs
    const { data: allConfigs, error } = await supabase
      .from('app_config')
      .select('key, value, category, description')
      .eq('category', 'ai')
      .order('key');
      
    if (error) throw error;
    
    console.log('📊 Current AI configs in database:');
    const configGroups = {
      json_format: [],
      individual_gemini: [],
      individual_openai: [],
      individual_claude: [],
      active_provider: [],
      other: []
    };
    
    allConfigs.forEach(config => {
      if (config.key === 'ai_providers_list') {
        configGroups.json_format.push(config);
      } else if (config.key === 'ai.active_provider') {
        configGroups.active_provider.push(config);
      } else if (config.key.startsWith('ai.gemini.')) {
        configGroups.individual_gemini.push(config);
      } else if (config.key.startsWith('ai.openai.')) {
        configGroups.individual_openai.push(config);
      } else if (config.key.startsWith('ai.claude.')) {
        configGroups.individual_claude.push(config);
      } else {
        configGroups.other.push(config);
      }
    });
    
    // Print analysis
    console.log('\n📋 Configuration Groups:');
    Object.entries(configGroups).forEach(([group, configs]) => {
      console.log(`\n${group.toUpperCase()} (${configs.length} items):`);
      configs.forEach(config => {
        const valuePreview = typeof config.value === 'string' && config.value.length > 50 
          ? config.value.substring(0, 50) + '...' 
          : config.value;
        console.log(`  ${config.key} = ${valuePreview}`);
      });
    });
    
    // 2. Determine cleanup strategy
    console.log('\n🧹 Cleanup Strategy:');
    
    const hasJsonFormat = configGroups.json_format.length > 0;
    const hasIndividualConfigs = configGroups.individual_gemini.length > 0 || 
                                configGroups.individual_openai.length > 0 || 
                                configGroups.individual_claude.length > 0;
    
    console.log(`JSON format present: ${hasJsonFormat ? '✅' : '❌'}`);
    console.log(`Individual configs present: ${hasIndividualConfigs ? '✅' : '❌'}`);
    
    if (hasJsonFormat && hasIndividualConfigs) {
      console.log('\n⚠️ REDUNDANCY DETECTED: Both formats exist');
      console.log('Recommendation: Keep JSON format (ai_providers_list) as primary');
      console.log('Action: Remove individual ai.*.* configs to avoid conflicts');
      
      // Show what will be removed
      const toRemove = [
        ...configGroups.individual_gemini,
        ...configGroups.individual_openai, 
        ...configGroups.individual_claude,
        ...configGroups.other.filter(c => !c.key.includes('active_provider'))
      ];
      
      console.log(`\n🗑️ Configs to remove (${toRemove.length} items):`);
      toRemove.forEach(config => {
        console.log(`  - ${config.key}`);
      });
      
      // Execute cleanup
      console.log('\n🚀 Executing cleanup...');
      for (const config of toRemove) {
        const { error: deleteError } = await supabase
          .from('app_config')
          .delete()
          .eq('key', config.key);
          
        if (deleteError) {
          console.error(`❌ Failed to delete ${config.key}:`, deleteError.message);
        } else {
          console.log(`✅ Deleted ${config.key}`);
        }
      }
      
    } else if (hasJsonFormat && !hasIndividualConfigs) {
      console.log('✅ Clean state: Only JSON format exists');
    } else if (!hasJsonFormat && hasIndividualConfigs) {
      console.log('⚠️ Only individual configs exist - this is outdated format');
      console.log('Recommendation: Migrate to JSON format for better management');
    } else {
      console.log('❌ No AI configs found - this should not happen');
    }
    
    // 3. Verify final state
    console.log('\n🔍 Final verification...');
    const { data: finalConfigs } = await supabase
      .from('app_config')
      .select('key, value')
      .eq('category', 'ai')
      .order('key');
      
    console.log(`\n📊 Final AI configs (${finalConfigs?.length || 0} items):`);
    finalConfigs?.forEach(config => {
      const valuePreview = typeof config.value === 'string' && config.value.length > 50 
        ? config.value.substring(0, 50) + '...' 
        : config.value;
      console.log(`  ${config.key} = ${valuePreview}`);
    });
    
    console.log('\n🎉 Cleanup completed successfully!');
    
  } catch (error) {
    console.error('❌ Analysis failed:', error);
  }
}

analyzeAndCleanupConfigs();