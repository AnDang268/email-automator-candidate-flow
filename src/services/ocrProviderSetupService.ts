/**
 * 🔧 OCR Provider Setup Service
 *
 * Creates default OCR provider configs and instances in the database
 * Runs programmatically without needing database migrations
 */

import { supabase } from "@/integrations/supabase/client";

export class OCRProviderSetupService {
  /**
   * Setup default OCR provider configurations
   */
  static async setupDefaultProviders(): Promise<{
    success: boolean;
    message: string;
    created: number;
    error?: string;
  }> {
    try {
      console.log("🔧 Setting up default OCR providers...");

      let createdCount = 0;

      // Default provider configurations
      const defaultProviders = [
        {
          provider_id: "tesseract",
          provider_name: "Tesseract.js",
          display_name: "Tesseract OCR (Free)",
          description:
            "Client-side OCR using Tesseract.js engine. Completely free with no API limits.",
          handler_class: "TesseractHandler",
          handler_method: "execute",
          required_fields: [],
          config_schema: {
            language: {
              type: "string",
              enum: ["eng", "vie", "auto"],
              default: "eng",
            },
            psm: { type: "number", default: 3 },
            oem: { type: "number", default: 3 },
          },
          default_config: { language: "eng", psm: 3, oem: 3 },
          enabled: true,
          is_default: true,
          priority: 1,
          supported_formats: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/bmp",
            "application/pdf",
          ],
          max_file_size_mb: 10,
          pricing_model: "free",
          supports_ai_analysis: true,
          ai_confidence_threshold: 0.7,
          version: "5.0.0",
          documentation_url: "https://tesseract.projectnaptha.com/",
        },
        {
          provider_id: "compdf",
          provider_name: "CompDF API",
          display_name: "CompDF OCR (High Quality)",
          description:
            "Professional OCR service with high accuracy for documents and images.",
          handler_class: "CompDFHandler",
          handler_method: "execute",
          required_fields: ["public_key", "secret_key"],
          config_schema: {
            public_key: { type: "string", required: true },
            secret_key: { type: "string", required: true },
            language: {
              type: "string",
              enum: ["eng", "vie", "auto"],
              default: "auto",
            },
            output_format: {
              type: "string",
              enum: ["text", "pdf", "docx"],
              default: "text",
            },
          },
          default_config: { language: "auto", output_format: "text", dpi: 300 },
          enabled: true,
          is_default: false,
          priority: 2,
          supported_formats: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/bmp",
            "application/pdf",
          ],
          max_file_size_mb: 50,
          pricing_model: "paid",
          supports_ai_analysis: true,
          ai_confidence_threshold: 0.8,
          version: "1.0.0",
          documentation_url: "https://developer.compdf.com/ocr",
        },
        {
          provider_id: "ocr_space",
          provider_name: "OCR.space API",
          display_name: "OCR.space (Freemium)",
          description:
            "OCR.space API with free tier and paid plans for higher limits.",
          handler_class: "OCRSpaceHandler",
          handler_method: "execute",
          required_fields: ["api_key"],
          config_schema: {
            api_key: { type: "string", required: true },
            language: { type: "string", enum: ["eng", "vie"], default: "eng" },
            scale: { type: "boolean", default: true },
            isTable: { type: "boolean", default: false },
          },
          default_config: {
            language: "eng",
            scale: true,
            isTable: false,
            OCREngine: 2,
          },
          enabled: true,
          is_default: false,
          priority: 3,
          supported_formats: [
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/webp",
            "image/bmp",
            "application/pdf",
          ],
          max_file_size_mb: 1,
          pricing_model: "freemium",
          supports_ai_analysis: true,
          ai_confidence_threshold: 0.75,
          version: "3.50",
          documentation_url: "https://ocr.space/ocrapi",
        },
        {
          provider_id: "google_vision",
          provider_name: "Google Cloud Vision",
          display_name: "Google Vision API (Premium)",
          description:
            "Google Cloud Vision API with highest accuracy and advanced features.",
          handler_class: "GoogleVisionHandler",
          handler_method: "execute",
          required_fields: ["api_key"],
          config_schema: {
            api_key: { type: "string", required: true },
            language_hints: {
              type: "array",
              items: { type: "string" },
              default: ["en", "vi"],
            },
            model_type: {
              type: "string",
              enum: ["builtin/stable", "builtin/latest"],
              default: "builtin/stable",
            },
          },
          default_config: {
            language_hints: ["en", "vi"],
            model_type: "builtin/stable",
          },
          enabled: true,
          is_default: false,
          priority: 4,
          supported_formats: [
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/webp",
            "image/bmp",
            "application/pdf",
          ],
          max_file_size_mb: 20,
          pricing_model: "paid",
          supports_ai_analysis: true,
          ai_confidence_threshold: 0.9,
          version: "1.0.0",
          documentation_url: "https://cloud.google.com/vision/docs/ocr",
        },
      ];

      // Insert provider configs
      for (const providerData of defaultProviders) {
        try {
          const { data: existing } = await supabase
            .from("ocr_provider_configs")
            .select("id")
            .eq("provider_id", providerData.provider_id)
            .maybeSingle();

          if (existing) {
            console.log(
              `✅ Provider ${providerData.provider_id} already exists, skipping`,
            );
            continue;
          }

          const { data, error } = await supabase
            .from("ocr_provider_configs")
            .insert([providerData])
            .select("id")
            .single();

          if (error) {
            console.error(
              `❌ Failed to create provider ${providerData.provider_id}:`,
              error,
            );
            continue;
          }

          console.log(
            `✅ Created provider config: ${providerData.display_name}`,
          );
          createdCount++;

          // Create default instances for specific providers
          if (providerData.provider_id === "tesseract") {
            await this.createDefaultInstance(data.id, "tesseract", {
              instance_name: "Tesseract Free OCR",
              instance_description:
                "Default free OCR using Tesseract.js engine",
              config_data: { language: "eng", psm: 3, oem: 3 },
              credentials: {},
              enabled: true,
              is_default: true,
            });
          }

          if (providerData.provider_id === "compdf") {
            await this.createDefaultInstance(data.id, "compdf", {
              instance_name: "CompDF Production",
              instance_description:
                "Default CompDF instance with provided API credentials",
              config_data: {
                language: "auto",
                output_format: "text",
                dpi: 300,
              },
              credentials: {
                public_key: "public_key_7fd99d98a54df65927b703cdbd8dbd33",
                secret_key: "secret_key_235318f80cbc0e79fc8a3eb605806c8a",
              },
              enabled: true,
              is_default: false,
            });
          }
        } catch (error) {
          console.error(
            `❌ Error setting up provider ${providerData.provider_id}:`,
            error,
          );
        }
      }

      return {
        success: true,
        message: `Successfully setup ${createdCount} OCR providers`,
        created: createdCount,
      };
    } catch (error: any) {
      console.error("❌ Failed to setup default providers:", error);
      return {
        success: false,
        message: "Failed to setup OCR providers",
        created: 0,
        error: error?.message || "Unknown error",
      };
    }
  }

  /**
   * Create default instance for a provider
   */
  private static async createDefaultInstance(
    providerConfigId: string,
    providerId: string,
    instanceData: {
      instance_name: string;
      instance_description: string;
      config_data: Record<string, any>;
      credentials: Record<string, any>;
      enabled: boolean;
      is_default: boolean;
    },
  ) {
    try {
      const { error } = await supabase.from("ocr_instance_configs").insert([
        {
          provider_config_id: providerConfigId,
          instance_name: instanceData.instance_name,
          instance_description: instanceData.instance_description,
          config_data: instanceData.config_data,
          credentials: instanceData.credentials,
          enabled: instanceData.enabled,
          is_default: instanceData.is_default,
          priority: instanceData.is_default ? 1 : 2,
          total_requests: 0,
          successful_requests: 0,
          failed_requests: 0,
          use_ai_analysis: true,
          ai_provider: "gemini",
          ai_model: "gemini-1.5-flash",
          ai_confidence_threshold: 0.8,
        },
      ]);

      if (error) {
        console.error(`❌ Failed to create instance for ${providerId}:`, error);
      } else {
        console.log(
          `✅ Created default instance: ${instanceData.instance_name}`,
        );
      }
    } catch (error) {
      console.error(`❌ Error creating instance for ${providerId}:`, error);
    }
  }

  /**
   * Create database tables if they don't exist
   */
  static async createTablesIfNeeded(): Promise<{
    success: boolean;
    message: string;
    error?: string;
  }> {
    try {
      console.log("🔧 Checking OCR database tables...");

      // Create ocr_provider_configs table
      await supabase.rpc("exec_sql", {
        sql: `
          CREATE TABLE IF NOT EXISTS ocr_provider_configs (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            provider_id text UNIQUE NOT NULL,
            provider_name text NOT NULL,
            display_name text NOT NULL,
            description text,
            handler_class text NOT NULL,
            handler_method text NOT NULL DEFAULT 'execute',
            required_fields text[] DEFAULT '{}',
            config_schema jsonb DEFAULT '{}',
            default_config jsonb DEFAULT '{}',
            enabled boolean DEFAULT true,
            is_default boolean DEFAULT false,
            priority integer DEFAULT 99,
            supported_formats text[] DEFAULT '{}',
            max_file_size_mb integer DEFAULT 10,
            pricing_model text DEFAULT 'free' CHECK (pricing_model IN ('free', 'paid', 'freemium')),
            supports_ai_analysis boolean DEFAULT true,
            ai_confidence_threshold decimal(3,2) DEFAULT 0.8,
            total_requests integer DEFAULT 0,
            successful_requests integer DEFAULT 0,
            failed_requests integer DEFAULT 0,
            avg_processing_time_ms integer DEFAULT 0,
            last_used_at timestamptz,
            version text DEFAULT '1.0.0',
            documentation_url text,
            created_at timestamptz DEFAULT now(),
            updated_at timestamptz DEFAULT now()
          );
        `,
      });

      // Create ocr_instance_configs table
      await supabase.rpc("exec_sql", {
        sql: `
          CREATE TABLE IF NOT EXISTS ocr_instance_configs (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            provider_config_id uuid REFERENCES ocr_provider_configs(id) ON DELETE CASCADE,
            instance_name text NOT NULL,
            instance_description text,
            config_data jsonb DEFAULT '{}',
            credentials jsonb DEFAULT '{}',
            enabled boolean DEFAULT true,
            is_default boolean DEFAULT false,
            priority integer DEFAULT 99,
            total_requests integer DEFAULT 0,
            successful_requests integer DEFAULT 0,
            failed_requests integer DEFAULT 0,
            last_success_at timestamptz,
            last_failure_at timestamptz,
            last_error_message text,
            use_ai_analysis boolean DEFAULT true,
            ai_provider text DEFAULT 'gemini',
            ai_model text DEFAULT 'gemini-1.5-flash',
            ai_confidence_threshold decimal(3,2) DEFAULT 0.8,
            created_at timestamptz DEFAULT now(),
            updated_at timestamptz DEFAULT now(),
            created_by uuid REFERENCES auth.users(id)
          );
        `,
      });

      // Create indexes
      await supabase.rpc("exec_sql", {
        sql: `
          CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_provider_id ON ocr_provider_configs(provider_id);
          CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_enabled ON ocr_provider_configs(enabled);
          CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_priority ON ocr_provider_configs(priority);
          CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_provider_id ON ocr_instance_configs(provider_config_id);
          CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_enabled ON ocr_instance_configs(enabled);
          CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_default ON ocr_instance_configs(is_default);
        `,
      });

      console.log("✅ OCR database tables verified/created");

      return {
        success: true,
        message: "OCR database tables ready",
      };
    } catch (error: any) {
      console.error("❌ Failed to create OCR tables:", error);
      return {
        success: false,
        message: "Failed to create database tables",
        error: error?.message || "Unknown error",
      };
    }
  }

  /**
   * Complete OCR system initialization
   */
  static async initializeOCRSystem(): Promise<{
    success: boolean;
    message: string;
    details: {
      tablesCreated: boolean;
      providersSetup: boolean;
      migrationCompleted: boolean;
    };
    error?: string;
  }> {
    try {
      console.log("🚀 Initializing complete OCR system...");

      // Step 1: Create tables
      const tablesResult = await this.createTablesIfNeeded();
      if (!tablesResult.success) {
        return {
          success: false,
          message: "Failed to create database tables",
          details: {
            tablesCreated: false,
            providersSetup: false,
            migrationCompleted: false,
          },
          error: tablesResult.error,
        };
      }

      // Step 2: Setup providers
      const providersResult = await this.setupDefaultProviders();

      // Step 3: Auto-migrate if needed
      const { AutoOCRMigrationService } = await import(
        "./autoOCRMigrationService"
      );
      const migrationResult = await AutoOCRMigrationService.autoMigrate();

      return {
        success: true,
        message: "OCR system initialized successfully",
        details: {
          tablesCreated: tablesResult.success,
          providersSetup: providersResult.success,
          migrationCompleted:
            migrationResult.success && migrationResult.migrated,
        },
      };
    } catch (error: any) {
      console.error("❌ Failed to initialize OCR system:", error);
      return {
        success: false,
        message: "OCR system initialization failed",
        details: {
          tablesCreated: false,
          providersSetup: false,
          migrationCompleted: false,
        },
        error: error?.message || "Unknown error",
      };
    }
  }
}
