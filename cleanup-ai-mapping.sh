#!/bin/bash
# ==============================================
# AI MAPPING CONFIG CLEANUP SCRIPT
# ==============================================
# Remove duplicate AI Mapping Config system

echo "🗑️ REMOVING AI MAPPING CONFIG SYSTEM..."

# 1. Remove service files
echo "📁 Removing service files..."
rm -f src/services/aiMappingConfigService.ts
rm -f src/services/dynamicFieldMapper.ts
rm -f src/services/aiTriggerDecisionService.ts

# 2. Remove component files
echo "🎨 Removing UI components..."
rm -f src/components/AIMappingConfigPanel.tsx
rm -f src/components/AIMappingConfigList.tsx

# 3. Remove type definitions
echo "📝 Removing type files..."
rm -f src/types/aiMappingConfig.ts

# 4. Remove references from SystemAdmin
echo "🔧 Will need to update SystemAdmin.tsx manually..."

# 5. Database cleanup SQL
echo "💾 Creating database cleanup SQL..."
cat > cleanup-ai-mapping-config.sql << 'EOF'
-- =============================================
-- CLEANUP AI MAPPING CONFIG TABLES
-- =============================================

-- Drop the duplicate ai_mapping_config table
DROP TABLE IF EXISTS public.ai_mapping_config CASCADE;

-- Remove any app_config entries related to ai_mapping
DELETE FROM public.app_config 
WHERE config_key LIKE 'ai_mapping%' 
   OR config_key LIKE '%mapping_config%';

-- Verify cleanup
SELECT 'AI Mapping Config cleanup completed' as status;
EOF

echo "✅ AI Mapping Config cleanup script ready!"
echo "📋 TODO:"
echo "  1. Run this script to remove files"
echo "  2. Update imports in remaining files"
echo "  3. Run cleanup-ai-mapping-config.sql in database"
echo "  4. Update SystemAdmin.tsx to remove AI Mapping tab"
echo "  5. Test CV import workflow without AI Mapping layer"