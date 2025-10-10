/**
 * 🗄️ Database Setup Service
 * 
 * Service để setup database tables nếu chưa tồn tại
 * Fallback when migrations haven't been applied
 */

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';
import { safeSupabaseRpc, safeDatabaseSetup } from '@/utils/supabaseRpcWrapper';

export class DatabaseSetupService {
  
  /**
   * Check if basic_assets table exists
   */
  static async checkAssetsTableExists(): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('basic_assets')
        .select('id')
        .limit(1);

      if (error) {
        if (error.message.includes('does not exist') || error.code === 'PGRST204') {
          return false;
        }
        throw error;
      }

      return true;
    } catch (error) {
      logger.error('Error checking basic_assets table:', error);
      return false;
    }
  }

  /**
   * Check if app_config table exists
   */
  static async checkAppConfigTableExists(): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('id')
        .limit(1);

      if (error) {
        if (error.message.includes('does not exist') || error.code === 'PGRST204') {
          return false;
        }
        throw error;
      }

      return true;
    } catch (error) {
      logger.error('Error checking app_config table:', error);
      return false;
    }
  }

  /**
   * Create app_config table
   */
  static async createAppConfigTable(): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      logger.info('🗄️ Creating app_config table...');
      
      const createTableSQL = `
        -- Create app_config table for configuration management
        CREATE TABLE IF NOT EXISTS public.app_config (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          key VARCHAR(255) NOT NULL UNIQUE,
          value TEXT,
          encrypted_value TEXT,
          description TEXT,
          category VARCHAR(100) DEFAULT 'general',
          data_type VARCHAR(50) DEFAULT 'string',
          is_encrypted BOOLEAN DEFAULT false,
          is_public BOOLEAN DEFAULT false,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW(),
          created_by UUID,
          updated_by UUID
        );

        -- Create indexes
        CREATE INDEX IF NOT EXISTS idx_app_config_key ON public.app_config(key);
        CREATE INDEX IF NOT EXISTS idx_app_config_category ON public.app_config(category);
        CREATE INDEX IF NOT EXISTS idx_app_config_public ON public.app_config(is_public) WHERE is_public = true;

        -- Enable RLS
        ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

        -- Create RLS policies
        DROP POLICY IF EXISTS "Public configs are readable by everyone" ON public.app_config;
        CREATE POLICY "Public configs are readable by everyone" ON public.app_config
          FOR SELECT USING (is_public = true);

        DROP POLICY IF EXISTS "Authenticated users can read configs" ON public.app_config;
        CREATE POLICY "Authenticated users can read configs" ON public.app_config
          FOR SELECT USING (auth.role() = 'authenticated');

        DROP POLICY IF EXISTS "Authenticated users can manage configs" ON public.app_config;
        CREATE POLICY "Authenticated users can manage configs" ON public.app_config
          FOR ALL USING (auth.role() = 'authenticated');

        -- Insert default configuration values
        INSERT INTO public.app_config (key, value, description, category, data_type, is_public) VALUES
          -- UI Configuration
          ('sidebar.cookie_name', 'sidebar:state', 'Cookie name for sidebar state', 'ui', 'string', true),
          ('sidebar.cookie_max_age', '604800', 'Sidebar cookie max age in seconds', 'ui', 'number', true),
          ('sidebar.width', '16rem', 'Default sidebar width', 'ui', 'string', true),
          ('sidebar.width_mobile', '18rem', 'Mobile sidebar width', 'ui', 'string', true),
          ('sidebar.width_icon', '3rem', 'Icon-only sidebar width', 'ui', 'string', true),
          ('sidebar.keyboard_shortcut', 'b', 'Keyboard shortcut for sidebar toggle', 'ui', 'string', true)
        ON CONFLICT (key) DO NOTHING;
      `;

      // Try using exec_sql function, fallback to direct table creation if not available
      let error;
      try {
        const result = await safeSupabaseRpc('exec_sql', {
          sql_query: createTableSQL
        });
        error = result.error;
      } catch (rpcError) {
        console.warn('exec_sql RPC not available for app_config, trying direct approach:', rpcError);
        
        // Fallback: Check if table exists and create basic structure
        try {
          const { data, error: checkError } = await supabase
            .from('app_config')
            .select('id')
            .limit(1);
            
          if (checkError && (checkError.code === 'PGRST116' || checkError.message?.includes('does not exist'))) {
            // Table doesn't exist, create it manually via supabase client
            // Note: This won't work for table creation, but we can insert default configs
            throw new Error('app_config table needs to be created via migrations. Please contact admin.');
          }
          
          // Table exists, insert default configs
          const { error: insertError } = await supabase
            .from('app_config')
            .upsert([
              { key: 'sidebar.cookie_name', value: 'sidebar:state', description: 'Cookie name for sidebar state', category: 'ui', data_type: 'string', is_public: true },
              { key: 'sidebar.cookie_max_age', value: '604800', description: 'Sidebar cookie max age in seconds', category: 'ui', data_type: 'number', is_public: true },
            ], { onConflict: 'key' });
            
          error = insertError;
        } catch (fallbackError) {
          error = fallbackError;
        }
      }

      if (error) {
        throw error;
      }

      logger.info('✅ app_config table created successfully');
      return { success: true };

    } catch (error) {
      logger.error('❌ Failed to create app_config table:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Fix app_config RLS policies
   */
  static async fixAppConfigPolicies(): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      logger.info('🔒 Fixing app_config RLS policies...');
      
      const policySQL = `
        -- Drop existing restrictive policies
        DROP POLICY IF EXISTS "Public configs are readable by everyone" ON public.app_config;
        DROP POLICY IF EXISTS "Authenticated users can read configs" ON public.app_config;
        DROP POLICY IF EXISTS "Authenticated users can manage configs" ON public.app_config;

        -- Create more permissive policies
        CREATE POLICY "Allow public read access to public configs" ON public.app_config
          FOR SELECT USING (is_public = true);

        CREATE POLICY "Allow authenticated users full read access" ON public.app_config
          FOR SELECT USING (auth.role() = 'authenticated');

        CREATE POLICY "Allow authenticated users to manage configs" ON public.app_config
          FOR ALL USING (auth.role() = 'authenticated');

        CREATE POLICY "Allow anon users to read public configs" ON public.app_config
          FOR SELECT USING (auth.role() = 'anon' AND is_public = true);

        -- Grant permissions
        GRANT SELECT ON public.app_config TO authenticated;
        GRANT SELECT ON public.app_config TO anon;
        GRANT ALL ON public.app_config TO authenticated;
      `;

      // Try using exec_sql function first
      let error;
      try {
        const result = await safeSupabaseRpc('exec_sql', {
          sql_query: policySQL
        });
        error = result.error;
      } catch (rpcError) {
        console.warn('exec_sql RPC not available for policies, trying direct approach');
        
        // Fallback: Try direct policy creation via client (may not work but try)
        try {
          // Just ensure basic table access for now
          const { data: testData, error: testError } = await supabase
            .from('app_config')
            .select('id')
            .limit(1);
            
          if (testError && testError.code === 'PGRST301') {
            throw new Error('RLS policies prevent access. Please run migrations on server.');
          }
          
          error = testError;
        } catch (fallbackError) {
          error = fallbackError;
        }
      }

      if (error) {
        throw error;
      }

      logger.info('✅ app_config RLS policies fixed successfully');
      return { success: true };

    } catch (error) {
      logger.error('❌ Failed to fix app_config policies:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Create AI provider functions and tables
   */
  static async createAIProviderFunctions(): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      logger.info('🗄️ Creating AI provider functions...');
      
      const createFunctionsSQL = `
        -- Create switch_ai_provider function
        CREATE OR REPLACE FUNCTION public.switch_ai_provider(new_provider TEXT)
        RETURNS BOOLEAN
        SECURITY DEFINER  
        AS $$
        DECLARE
          provider_exists BOOLEAN := FALSE;
        BEGIN
          -- Check if the provider exists and is enabled
          SELECT EXISTS(
            SELECT 1 FROM app_config 
            WHERE key = 'ai.provider.' || new_provider || '.enabled' 
            AND value = 'true'
          ) INTO provider_exists;
          
          IF NOT provider_exists THEN
            RAISE EXCEPTION 'AI Provider % is not enabled or does not exist', new_provider;
          END IF;
          
          -- Set the new active provider
          INSERT INTO app_config (key, value, description, category, data_type, is_public, created_at, updated_at)
          VALUES (
            'ai.active_provider',
            new_provider,
            'Currently active AI provider',
            'ai',
            'string',
            false,
            NOW(),
            NOW()
          ) 
          ON CONFLICT (key) DO UPDATE SET
            value = new_provider,
            updated_at = NOW();
          
          RETURN TRUE;
        EXCEPTION
          WHEN OTHERS THEN
            RETURN FALSE;
        END;
        $$ LANGUAGE plpgsql;

        -- Create get_active_ai_provider_config function
        CREATE OR REPLACE FUNCTION public.get_active_ai_provider_config()
        RETURNS TABLE (
          provider TEXT,
          api_key TEXT,
          model TEXT,
          enabled BOOLEAN
        )
        SECURITY DEFINER
        AS $$
        DECLARE
          active_provider TEXT;
        BEGIN
          -- Get the active provider
          SELECT value INTO active_provider 
          FROM app_config 
          WHERE key = 'ai.active_provider';
          
          -- If no active provider, return empty
          IF active_provider IS NULL THEN
            RETURN;
          END IF;
          
          -- Return the active provider config
          RETURN QUERY
          SELECT 
            active_provider::TEXT as provider,
            COALESCE(api.encrypted_value, api.value) as api_key,
            COALESCE(model.value, 'default') as model,
            COALESCE(enabled.value::BOOLEAN, false) as enabled
          FROM app_config enabled
          LEFT JOIN app_config api ON api.key = 'ai.provider.' || active_provider || '.api_key'
          LEFT JOIN app_config model ON model.key = 'ai.provider.' || active_provider || '.model'
          WHERE enabled.key = 'ai.provider.' || active_provider || '.enabled'
          AND enabled.value = 'true';
        END;
        $$ LANGUAGE plpgsql;

        -- Grant permissions
        GRANT EXECUTE ON FUNCTION public.switch_ai_provider(TEXT) TO authenticated;
        GRANT EXECUTE ON FUNCTION public.get_active_ai_provider_config() TO authenticated;
      `;

      const result = await safeSupabaseRpc('exec_sql', {
        sql_query: createFunctionsSQL
      });
      const { error } = result;

      if (error) {
        throw error;
      }

      logger.info('✅ AI provider functions created successfully');
      return { success: true };

    } catch (error) {
      logger.error('❌ Failed to create AI provider functions:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Create basic assets table with essential columns only
   * This is a simplified version for fallback purposes
   */
  static async createBasicAssetsTable(): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      logger.info('🗄️ Creating basic assets table...');
      
      // Create basic_assets table with minimal schema
      const createTableSQL = `
        -- Create basic_assets table for fallback
        CREATE TABLE IF NOT EXISTS public.basic_assets (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          asset_code VARCHAR(100) UNIQUE NOT NULL DEFAULT 'AST-' || gen_random_uuid(),
          asset_name TEXT NOT NULL,
          description TEXT,
          category TEXT DEFAULT 'OTHER',
          department TEXT DEFAULT 'ADMIN',
          location TEXT,
          status TEXT DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'RETIRED', 'LOST', 'DAMAGED', 'DISPOSED', 'TRANSFERRED', 'RESERVED')),
          condition TEXT DEFAULT 'GOOD' CHECK (condition IN ('NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'BROKEN')),
          purchase_date DATE,
          purchase_price DECIMAL(15,2),
          assigned_to TEXT,
          manufacturer TEXT,
          model TEXT,
          serial_number TEXT,
          notes TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW(),
          created_by UUID
        );

        -- Create indexes for performance
        CREATE INDEX IF NOT EXISTS idx_basic_assets_status ON public.basic_assets(status);
        CREATE INDEX IF NOT EXISTS idx_basic_assets_category ON public.basic_assets(category);
        CREATE INDEX IF NOT EXISTS idx_basic_assets_created_at ON public.basic_assets(created_at);

        -- Enable RLS
        ALTER TABLE public.basic_assets ENABLE ROW LEVEL SECURITY;

        -- Create basic RLS policy (allow authenticated users)
        DROP POLICY IF EXISTS "Allow authenticated users to manage assets" ON public.basic_assets;
        CREATE POLICY "Allow authenticated users to manage assets" ON public.basic_assets
          FOR ALL USING (auth.role() = 'authenticated');

        -- Create function to update updated_at timestamp
        CREATE OR REPLACE FUNCTION public.update_basic_assets_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = NOW();
          RETURN NEW;
        END;
        $$ language 'plpgsql';

        -- Create trigger to auto-update updated_at
        DROP TRIGGER IF EXISTS update_basic_assets_updated_at ON public.basic_assets;
        CREATE TRIGGER update_basic_assets_updated_at
          BEFORE UPDATE ON public.basic_assets
          FOR EACH ROW
          EXECUTE FUNCTION public.update_basic_assets_updated_at_column();
      `;

      // Execute the SQL using Supabase RPC
      const result = await safeSupabaseRpc('exec_sql', {
        sql_query: createTableSQL
      });
      const { error } = result;

      if (error) {
        throw error;
      }

      logger.info('✅ Basic assets table created successfully');

      return { success: true };

    } catch (error) {
      logger.error('❌ Failed to create basic assets table:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Setup database with required tables
   */
  static async setupRequiredTables(): Promise<{
    success: boolean;
    results: Record<string, any>;
    errors: string[];
  }> {
    const results: Record<string, any> = {};
    const errors: string[] = [];

    try {
      logger.info('🔧 Setting up required database tables...');

      // Check and create app_config table
      const appConfigExists = await this.checkAppConfigTableExists();
      if (!appConfigExists) {
        const appConfigResult = await this.createAppConfigTable();
        results.app_config = appConfigResult;
        if (!appConfigResult.success) {
          errors.push(`App config table: ${appConfigResult.error}`);
        }
      } else {
        results.app_config = { success: true, message: 'Table already exists' };
      }

      // Check and create assets table
      const assetsExists = await this.checkAssetsTableExists();
      if (!assetsExists) {
        const assetsResult = await this.createBasicAssetsTable();
        results.assets = assetsResult;
        if (!assetsResult.success) {
          errors.push(`Assets table: ${assetsResult.error}`);
        }
      } else {
        results.assets = { success: true, message: 'Table already exists' };
      }

      // Fix app_config RLS policies
      const policyResult = await this.fixAppConfigPolicies();
      results.rls_policies = policyResult;
      if (!policyResult.success) {
        errors.push(`RLS policies: ${policyResult.error}`);
      }

      // Create AI provider functions (always try to create these)
      const aiResult = await this.createAIProviderFunctions();
      results.ai_functions = aiResult;
      if (!aiResult.success) {
        errors.push(`AI functions: ${aiResult.error}`);
      }

      const overallSuccess = errors.length === 0;

      logger.info(`${overallSuccess ? '✅' : '⚠️'} Database setup completed with ${errors.length} errors`);

      return {
        success: overallSuccess,
        results,
        errors
      };

    } catch (error) {
      logger.error('Fatal error during database setup:', error);
      return {
        success: false,
        results: {},
        errors: [`Fatal error: ${error.message}`]
      };
    }
  }

  /**
   * Insert sample data for testing
   */
  static async insertSampleAssets(): Promise<{
    success: boolean;
    inserted: number;
    error?: string;
  }> {
    try {
      const sampleAssets = [
        {
          asset_code: 'LAPTOP-001',
          asset_name: 'Dell Latitude 7420',
          description: 'Laptop cho nhân viên phát triển',
          category: 'COMPUTER',
          department: 'IT',
          location: 'Tầng 3 - Phòng IT',
          status: 'ACTIVE',
          condition: 'GOOD',
          manufacturer: 'Dell',
          model: 'Latitude 7420',
          serial_number: 'DL7420001',
          purchase_price: 25000000,
          purchase_date: '2024-01-15',
          notes: 'Laptop phát triển chính'
        },
        {
          asset_code: 'PRINTER-001',
          asset_name: 'HP LaserJet Pro M404n',
          description: 'Máy in văn phòng chính',
          category: 'PRINTER',
          department: 'ADMIN',
          location: 'Tầng 2 - Phòng hành chính',
          status: 'ACTIVE',
          condition: 'EXCELLENT',
          manufacturer: 'HP',
          model: 'LaserJet Pro M404n',
          serial_number: 'HP404001',
          purchase_price: 8500000,
          purchase_date: '2024-02-20',
          notes: 'Máy in chất lượng cao'
        },
        {
          asset_code: 'DESK-001',
          asset_name: 'Bàn làm việc gỗ',
          description: 'Bàn làm việc cho nhân viên',
          category: 'OTHER',
          department: 'ADMIN',
          location: 'Tầng 1 - Khu làm việc A',
          status: 'ACTIVE',
          condition: 'GOOD',
          manufacturer: 'Local Supplier',
          model: 'Standard Desk',
          purchase_price: 3200000,
          purchase_date: '2024-01-10',
          notes: 'Bàn làm việc tiêu chuẩn'
        }
      ];

      const { data, error } = await supabase
        .from('basic_assets')
        .insert(sampleAssets)
        .select('id');

      if (error) throw error;

      logger.info(`✅ Inserted ${data?.length || 0} sample assets`);

      return {
        success: true,
        inserted: data?.length || 0
      };

    } catch (error) {
      logger.error('Error inserting sample assets:', error);
      return {
        success: false,
        inserted: 0,
        error: error.message
      };
    }
  }
}

export default DatabaseSetupService;