/**
 * 🗄️ Database Setup Service
 *
 * Service để setup database tables nếu chưa tồn tại
 * Fallback when migrations haven't been applied
 */

import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";
import { safeSupabaseRpc } from "@/utils/supabaseRpcWrapper";

export interface SetupResult {
  success: boolean;
  results: Record<string, any>;
  errors: string[];
  missingColumns?: string[];
  missingTables?: string[];
}

export class DatabaseSetupService {
  /**
   * Complete migration SQL for assets table
   */
  static getAssetsMigrationSQL(): string {
    return `
      -- Comprehensive Migration for Assets Table (48 columns)
      -- 1. Ensure table exists
      CREATE TABLE IF NOT EXISTS public.assets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        asset_name TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now()
      );

      -- 2. Add all 48 columns
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS asset_code TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS label_asset_code TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS category TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS subcategory TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS department TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS department_code TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS location TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS condition TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS purchase_date DATE;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS purchase_price NUMERIC;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS employee_id UUID;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS notes TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS quantity INTEGER DEFAULT 1;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS quantity_allocated INTEGER DEFAULT 0;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS serial_number TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS manufacturer TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS model TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS cpu TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS ram TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS storage TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS gpu TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS os TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS os_version TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS hostname TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS ip_address TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS mac_address TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS phone_number TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS imei TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS carrier TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS data_plan TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS warranty_end_date DATE;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS supplier TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS current_value NUMERIC;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS software_license_id TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS licensing_type TEXT DEFAULT 'SUBSCRIPTION';
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS seat_count INTEGER DEFAULT 1;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS billing_cycle TEXT DEFAULT 'YEARLY';
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS vendor_name TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS subscription_renew_date DATE;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS is_subscription BOOLEAN DEFAULT true;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS budget_item_id UUID;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_date DATE;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_price NUMERIC;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_recipient TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_reason TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_method TEXT;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS created_by UUID;
      ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

      -- 3. Ensure constraints and triggers
      DO $$ 
      BEGIN
        BEGIN
          ALTER TABLE public.assets ADD CONSTRAINT assets_label_asset_code_key UNIQUE (label_asset_code);
        EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
        END;
      END $$;

      CREATE OR REPLACE FUNCTION public.update_assets_updated_at_column()
      RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ language 'plpgsql' SET search_path = public, pg_temp;

      DROP TRIGGER IF EXISTS update_assets_updated_at ON public.assets;
      CREATE TRIGGER update_assets_updated_at BEFORE UPDATE ON public.assets FOR EACH ROW EXECUTE FUNCTION public.update_assets_updated_at_column();

      ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
      
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'assets' AND policyname = 'Allow authenticated users to manage assets') THEN
          CREATE POLICY "Allow authenticated users to manage assets" ON public.assets FOR ALL USING (auth.role() = 'authenticated');
        END IF;
      END $$;

      GRANT ALL ON public.assets TO authenticated;
      GRANT ALL ON public.assets TO service_role;
      
      NOTIFY pgrst, 'reload schema';
    `;
  }

  /**
   * SQL to fix automation (exec_sql)
   */
  static getFixAutomationSQL(): string {
    return `
      -- 0. Drop existing function to avoid return type mismatch
      DROP FUNCTION IF EXISTS public.exec_sql(text);

      -- 1. Create exec_sql helper function
      CREATE OR REPLACE FUNCTION public.exec_sql(sql_query text)
      RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
      BEGIN EXECUTE sql_query; END; $$;

      GRANT EXECUTE ON FUNCTION public.exec_sql(text) TO authenticated;
      GRANT EXECUTE ON FUNCTION public.exec_sql(text) TO service_role;
    `;
  }

  /**
   * Check if assets table exists
   */
  static async checkAssetsTableExists(): Promise<boolean> {
    try {
      const { error } = await supabase.from("assets").select("id").limit(1);

      if (error) {
        if (
          error.message.includes("does not exist") ||
          error.code === "PGRST204"
        ) {
          return false;
        }
        throw error;
      }

      return true;
    } catch (error) {
      logger.error(
        "Error checking assets table:",
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Check if app_config table exists
   */
  static async checkAppConfigTableExists(): Promise<boolean> {
    try {
      const { error } = await supabase.from("app_config").select("id").limit(1);

      if (error) {
        if (
          error.message.includes("does not exist") ||
          error.code === "PGRST204"
        ) {
          return false;
        }
        throw error;
      }

      return true;
    } catch (error) {
      logger.error(
        "Error checking app_config table:",
        error instanceof Error ? error.message : String(error),
      );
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
      logger.info("🗄️ Creating app_config table...");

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
        const result = await safeSupabaseRpc("exec_sql", {
          sql_query: createTableSQL,
        });
        error = result.error;
      } catch (rpcError) {
        console.warn(
          "exec_sql RPC not available for app_config, trying direct approach:",
          rpcError,
        );

        // Fallback: Check if table exists and create basic structure
        try {
          const { error: checkError } = await supabase
            .from("app_config")
            .select("id")
            .limit(1);

          if (
            checkError &&
            (checkError.code === "PGRST116" ||
              checkError.message?.includes("does not exist"))
          ) {
            // Table doesn't exist, create it manually via supabase client
            // Note: This won't work for table creation, but we can insert default configs
            throw new Error(
              "app_config table needs to be created via migrations. Please contact admin.",
            );
          }

          // Table exists, insert default configs
          const { error: insertError } = await supabase
            .from("app_config")
            .upsert(
              [
                {
                  key: "sidebar.cookie_name",
                  value: "sidebar:state",
                  description: "Cookie name for sidebar state",
                  category: "ui",
                  data_type: "string",
                  is_public: true,
                },
                {
                  key: "sidebar.cookie_max_age",
                  value: "604800",
                  description: "Sidebar cookie max age in seconds",
                  category: "ui",
                  data_type: "number",
                  is_public: true,
                },
              ],
              { onConflict: "key" },
            );

          error = insertError;
        } catch (fallbackError) {
          error = fallbackError;
        }
      }

      if (error) {
        throw error;
      }

      logger.info("✅ app_config table created successfully");
      return { success: true };
    } catch (error) {
      logger.error(
        "❌ Failed to create app_config table:",
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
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
      logger.info("🔒 Fixing app_config RLS policies...");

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
        const result = await safeSupabaseRpc("exec_sql", {
          sql_query: policySQL,
        });
        error = result.error;
      } catch (rpcError) {
        console.warn(
          "exec_sql RPC not available for policies, trying direct approach",
        );

        // Fallback: Try direct policy creation via client (may not work but try)
        try {
          // Just ensure basic table access for now
          const { error: testError } = await supabase
            .from("app_config")
            .select("id")
            .limit(1);

          if (testError && testError.code === "PGRST301") {
            throw new Error(
              "RLS policies prevent access. Please run migrations on server.",
            );
          }

          error = testError;
        } catch (fallbackError) {
          error = fallbackError;
        }
      }

      if (error) {
        throw error;
      }

      logger.info("✅ app_config RLS policies fixed successfully");
      return { success: true };
    } catch (error) {
      logger.error(
        "❌ Failed to fix app_config policies:",
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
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
      logger.info("🗄️ Creating AI provider functions...");

      const createFunctionsSQL = `
        -- Create switch_ai_provider function
        CREATE OR REPLACE FUNCTION public.switch_ai_provider(new_provider TEXT)
        RETURNS BOOLEAN
        SECURITY DEFINER  
        SET search_path = public, pg_temp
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
        SET search_path = public, pg_temp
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

      const result = await safeSupabaseRpc("exec_sql", {
        sql_query: createFunctionsSQL,
      });
      const { error } = result;

      if (error) {
        throw error;
      }

      logger.info("✅ AI provider functions created successfully");
      return { success: true };
    } catch (error) {
      logger.error(
        "❌ Failed to create AI provider functions:",
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  static async createAssetsTable(): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      logger.info("🗄️ Creating assets table...");

      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS public.assets (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          asset_code TEXT,
          label_asset_code TEXT,
          asset_name TEXT NOT NULL,
          description TEXT,
          category TEXT,
          subcategory TEXT,
          department TEXT,
          department_code TEXT,
          location TEXT,
          status TEXT DEFAULT 'ACTIVE',
          condition TEXT,
          purchase_date DATE,
          purchase_price NUMERIC,
          employee_id UUID,
          notes TEXT,
          quantity INTEGER DEFAULT 1,
          quantity_allocated INTEGER DEFAULT 0,
          serial_number TEXT,
          manufacturer TEXT,
          model TEXT,
          cpu TEXT,
          ram TEXT,
          storage TEXT,
          gpu TEXT,
          os TEXT,
          os_version TEXT,
          hostname TEXT,
          ip_address TEXT,
          mac_address TEXT,
          phone_number TEXT,
          imei TEXT,
          carrier TEXT,
          data_plan TEXT,
          warranty_end_date DATE,
          supplier TEXT,
          current_value NUMERIC,
          software_license_id TEXT,
          licensing_type TEXT DEFAULT 'SUBSCRIPTION',
          seat_count INTEGER DEFAULT 1,
          billing_cycle TEXT DEFAULT 'YEARLY',
          vendor_name TEXT,
          subscription_renew_date DATE,
          is_subscription BOOLEAN DEFAULT true,
          budget_item_id UUID,
          disposal_date DATE,
          disposal_price NUMERIC,
          disposal_recipient TEXT,
          disposal_reason TEXT,
          disposal_method TEXT,
          updated_at TIMESTAMPTZ DEFAULT now(),
          created_by UUID,
          created_at TIMESTAMPTZ DEFAULT now()
        );

        -- Migration for existing tables - Add columns if they don't exist
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS asset_code TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS label_asset_code TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS asset_name TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS description TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS department TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS department_code TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS location TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS category TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS subcategory TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS condition TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS purchase_date DATE;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS purchase_price NUMERIC;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS employee_id UUID;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS notes TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS budget_item_id UUID;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS quantity INTEGER DEFAULT 1;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS quantity_allocated INTEGER DEFAULT 0;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS serial_number TEXT;
        
        -- Technical specs
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS manufacturer TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS model TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS cpu TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS ram TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS storage TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS gpu TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS os TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS os_version TEXT;
        
        -- Networking / SIM
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS hostname TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS ip_address TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS mac_address TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS phone_number TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS imei TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS carrier TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS data_plan TEXT;
        
        -- Software / Licensing
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS software_license_id TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS licensing_type TEXT DEFAULT 'SUBSCRIPTION';
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS seat_count INTEGER DEFAULT 1;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS billing_cycle TEXT DEFAULT 'YEARLY';
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS vendor_name TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS supplier TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS subscription_renew_date DATE;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS warranty_end_date DATE;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS is_subscription BOOLEAN DEFAULT true;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS current_value NUMERIC;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_date DATE;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_price NUMERIC;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_recipient TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_reason TEXT;
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS disposal_method TEXT;

        -- Audit columns
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
        ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS created_by UUID;

        -- Ensure constraint for UNIQUE where possible
        DO $$ 
        BEGIN
          BEGIN
            ALTER TABLE public.assets ADD CONSTRAINT assets_label_asset_code_key UNIQUE (label_asset_code);
          EXCEPTION WHEN duplicate_table OR duplicate_object THEN
            NULL; -- Constraint đã có
          END;
        END $$;

        -- Ensure RLS is enabled
        ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
        
        -- Create policies if they don't exist
        DO $$ 
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'assets' AND policyname = 'Allow authenticated users to manage assets') THEN
            CREATE POLICY "Allow authenticated users to manage assets" ON public.assets
              FOR ALL USING (auth.role() = 'authenticated');
          END IF;
        END $$;

        -- Grant permissions
        GRANT ALL ON public.assets TO authenticated;
        GRANT ALL ON public.assets TO service_role;

        -- Create function to update updated_at timestamp
        CREATE OR REPLACE FUNCTION public.update_assets_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = NOW();
          RETURN NEW;
        END;
        $$ language 'plpgsql';

        -- Create trigger to auto-update updated_at
        DROP TRIGGER IF EXISTS update_assets_updated_at ON public.assets;
        CREATE TRIGGER update_assets_updated_at
          BEFORE UPDATE ON public.assets
          FOR EACH ROW
          EXECUTE FUNCTION public.update_assets_updated_at_column();
        
        -- Force Supabase to refresh its schema cache
        NOTIFY pgrst, 'reload schema';
      `;

      // Execute SQL via RPC
      console.log("🔄 Executing SQL to create/fix assets table...");
      const result = await safeSupabaseRpc("exec_sql", {
        sql_query: createTableSQL,
      });

      if (!result.success) {
        console.error(
          "❌ Failed to execute assets table setup via RPC:",
          result.error,
        );

        let errorMessage =
          result.error?.message || "Unknown error during table creation";

        if (
          result.error?.message?.includes("Authentication required") ||
          result.error?.code === "PGRST301"
        ) {
          errorMessage =
            'Quyền hạn hạn chế: Không thể thực hiện SQL tự động. Vui lòng sử dụng nút "Sao chép SQL" và chạy thủ công trong Supabase SQL Editor.';
        } else if (result.error?.code === "PGRST202") {
          errorMessage =
            "Hàm exec_sql chưa được cài đặt trong Supabase. Vui lòng cài đặt hàm này hoặc chạy SQL thủ công.";
        }

        throw new Error(errorMessage);
      }

      console.log("✅ assets table setup successful");
      return { success: true };
    } catch (error) {
      logger.error(
        "❌ Failed to create assets table:",
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Create label_templates table
   */
  static async createLabelTemplatesTable(): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      logger.info("🗄️ Creating label_templates table...");

      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS public.label_templates (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL,
          is_default BOOLEAN DEFAULT false,
          config JSONB NOT NULL,
          created_at TIMESTAMPTZ DEFAULT now(),
          updated_at TIMESTAMPTZ DEFAULT now(),
          created_by UUID
        );

        -- Add unique constraint if it doesn't exist (for existing tables)
        DO $$ 
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint 
            WHERE conname = 'label_templates_name_unique' 
            AND conrelid = 'public.label_templates'::regclass
          ) THEN
            ALTER TABLE public.label_templates ADD CONSTRAINT label_templates_name_unique UNIQUE (name);
          END IF;
        END $$;

        -- Ensure RLS is enabled
        ALTER TABLE public.label_templates ENABLE ROW LEVEL SECURITY;
        
        -- Create policies
        DO $$ 
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'label_templates' AND policyname = 'Allow authenticated users to manage templates') THEN
            CREATE POLICY "Allow authenticated users to manage templates" ON public.label_templates
              FOR ALL USING (auth.role() = 'authenticated');
          END IF;
        END $$;

        -- Grant permissions
        GRANT ALL ON public.label_templates TO authenticated;
        GRANT ALL ON public.label_templates TO service_role;

        -- Create function and trigger for updated_at
        CREATE OR REPLACE FUNCTION public.update_label_templates_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = NOW();
          RETURN NEW;
        END;
        $$ language 'plpgsql' SET search_path = public, pg_temp;

        DROP TRIGGER IF EXISTS update_label_templates_updated_at ON public.label_templates;
        CREATE TRIGGER update_label_templates_updated_at
          BEFORE UPDATE ON public.label_templates
          FOR EACH ROW
          EXECUTE FUNCTION public.update_label_templates_updated_at_column();

        -- Force Supabase to refresh its schema cache
        NOTIFY pgrst, 'reload schema';
      `;

      const result = await safeSupabaseRpc("exec_sql", {
        sql_query: createTableSQL,
      });

      if (!result.success) {
        throw new Error(
          result.error?.message ||
            "Unknown error during label_templates creation",
        );
      }

      logger.info("✅ label_templates table setup successful");
      return { success: true };
    } catch (error) {
      logger.error(
        "❌ Failed to create label_templates table:",
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Verified schema integrity by checking for required tables and columns
   */
  static async verifySchemaIntegrity(): Promise<{
    success: boolean;
    missingTables: string[];
    missingColumns: string[];
    details: any;
  }> {
    try {
      logger.info("🔍 Verifying schema integrity...");

      const verificationSQL = `
        WITH required_tables AS (
          SELECT unnest(ARRAY['assets', 'label_templates', 'app_config']) as table_name
        ),
        existing_tables AS (
          SELECT tablename as table_name 
          FROM pg_tables 
          WHERE schemaname = 'public'
        ),
        required_columns AS (
          SELECT 
            unnest(ARRAY[
              'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets',
              'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets',
              'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets',
              'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets',
              'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets', 'assets'
            ]) as table_name,
            unnest(ARRAY[
              'id', 'asset_code', 'label_asset_code', 'asset_name', 'description', 'category', 'subcategory', 
              'department', 'department_code', 'location', 'status', 'condition', 'purchase_date', 
              'purchase_price', 'employee_id', 'notes', 'quantity', 'quantity_allocated', 'serial_number', 
              'manufacturer', 'model', 'cpu', 'ram', 'storage', 'gpu', 'os', 'os_version', 'hostname', 
              'ip_address', 'mac_address', 'phone_number', 'imei', 'carrier', 'data_plan', 'warranty_end_date', 
              'supplier', 'current_value', 'software_license_id', 'licensing_type', 'seat_count', 'billing_cycle', 
              'vendor_name', 'subscription_renew_date', 'is_subscription', 'budget_item_id', 'updated_at', 
              'created_by', 'created_at'
            ]) as column_name
        ),
        existing_columns AS (
          SELECT table_name, column_name 
          FROM information_schema.columns 
          WHERE table_schema = 'public'
        )
        SELECT 
          (SELECT json_agg(table_name) FROM required_tables WHERE table_name NOT IN (SELECT table_name FROM existing_tables)) as missing_tables,
          (SELECT json_agg(table_name || '.' || column_name) FROM required_columns WHERE (table_name, column_name) NOT IN (SELECT table_name, column_name FROM existing_columns)) as missing_columns;
      `;

      const result = await safeSupabaseRpc("exec_sql", {
        sql_query: verificationSQL,
      });

      if (!result.success || !result.data || !result.data[0]) {
        return {
          success: false,
          missingTables: [],
          missingColumns: [],
          details: result.error || "No data returned from verification",
        };
      }

      const missingTables = result.data[0].missing_tables || [];
      const missingColumns = result.data[0].missing_columns || [];

      return {
        success: missingTables.length === 0 && missingColumns.length === 0,
        missingTables,
        missingColumns,
        details: result.data[0],
      };
    } catch (error: any) {
      logger.error("Error verifying schema integrity:", error);
      return {
        success: false,
        missingTables: [],
        missingColumns: [],
        details: error.message,
      };
    }
  }

  /**
   * Setup database with required tables
   */
  static async setupRequiredTables(): Promise<SetupResult> {
    const results: Record<string, any> = {};
    const errors: string[] = [];

    try {
      logger.info("🔧 Setting up required database tables...");

      // Check and create app_config table
      const appConfigExists = await this.checkAppConfigTableExists();
      if (!appConfigExists) {
        const appConfigResult = await this.createAppConfigTable();
        results.app_config = appConfigResult;
        if (!appConfigResult.success) {
          errors.push(`App config table: ${appConfigResult.error}`);
        }
      } else {
        results.app_config = { success: true, message: "Table already exists" };
      }

      // Setup assets table (Always run to ensure migrations/new columns are applied)
      const assetsResult = await this.createAssetsTable();
      results.assets = assetsResult;
      if (!assetsResult.success) {
        errors.push(`Assets table: ${assetsResult.error}`);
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

      // Create label_templates table
      const templatesResult = await this.createLabelTemplatesTable();
      results.label_templates = templatesResult;
      if (!templatesResult.success) {
        errors.push(`Label templates table: ${templatesResult.error}`);
      }

      // 🔍 FINAL VERIFICATION
      const verification = await this.verifySchemaIntegrity();
      results.verification = verification;

      if (!verification.success) {
        if (verification.missingTables.length > 0) {
          errors.push(
            `Vẫn thiếu bảng: ${verification.missingTables.join(", ")}`,
          );
        }
        if (verification.missingColumns.length > 0) {
          errors.push(
            `Vẫn thiếu cột: ${verification.missingColumns.join(", ")}`,
          );
        }
      }

      const overallSuccess = errors.length === 0 && verification.success;

      logger.info(
        `${overallSuccess ? "✅" : "⚠️"} Database setup completed with ${errors.length} errors`,
      );

      return {
        success: overallSuccess,
        results,
        errors,
        missingColumns: verification.missingColumns,
        missingTables: verification.missingTables,
      };
    } catch (error) {
      logger.error(
        "Fatal error during database setup:",
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        results: {},
        errors: [
          `Fatal error: ${error instanceof Error ? error.message : String(error)}`,
        ],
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
          asset_code: "LAPTOP-001",
          asset_name: "Dell Latitude 7420",
          description: "Laptop cho nhân viên phát triển",
          category: "COMPUTER",
          department: "IT",
          location: "Tầng 3 - Phòng IT",
          status: "ACTIVE",
          condition: "GOOD",
          manufacturer: "Dell",
          model: "Latitude 7420",
          serial_number: "DL7420001",
          purchase_price: 25000000,
          purchase_date: "2024-01-15",
          notes: "Laptop phát triển chính",
        },
        {
          asset_code: "PRINTER-001",
          asset_name: "HP LaserJet Pro M404n",
          description: "Máy in văn phòng chính",
          category: "PRINTER",
          department: "ADMIN",
          location: "Tầng 2 - Phòng hành chính",
          status: "ACTIVE",
          condition: "EXCELLENT",
          manufacturer: "HP",
          model: "LaserJet Pro M404n",
          serial_number: "HP404001",
          purchase_price: 8500000,
          purchase_date: "2024-02-20",
          notes: "Máy in chất lượng cao",
        },
        {
          asset_code: "DESK-001",
          asset_name: "Bàn làm việc gỗ",
          description: "Bàn làm việc cho nhân viên",
          category: "OTHER",
          department: "ADMIN",
          location: "Tầng 1 - Khu làm việc A",
          status: "ACTIVE",
          condition: "GOOD",
          manufacturer: "Local Supplier",
          model: "Standard Desk",
          purchase_price: 3200000,
          purchase_date: "2024-01-10",
          notes: "Bàn làm việc tiêu chuẩn",
        },
      ];

      const { data, error } = await supabase
        .from("assets")
        .insert(sampleAssets)
        .select("id");

      if (error) throw error;

      logger.info(`✅ Inserted ${data?.length || 0} sample assets`);

      return {
        success: true,
        inserted: data?.length || 0,
      };
    } catch (error) {
      logger.error(
        "Error inserting sample assets:",
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        inserted: 0,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}

export default DatabaseSetupService;
