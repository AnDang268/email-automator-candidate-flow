import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AIConfigService } from "@/services/aiConfigService";
import { AIProviderService } from "@/services/aiProviderService";
import { configService } from "@/services/configService";
import { AIConfigAutoMigration } from "@/utils/aiConfigAutoMigration";
import { AIMigrationHelper } from "@/utils/aiMigration";

export default function AIDebugPage() {
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const checkAllConfigs = async () => {
    setLoading(true);
    try {
      console.log("🔍 Checking all AI configurations...");

      // 1. Check AIConfigService (new system)
      const providers = await AIConfigService.getProvidersList();
      const activeProvider = await AIConfigService.getActiveProvider();

      // 2. Check AIProviderService (older system)
      let providerServiceStatus = null;
      try {
        const systemStatus = await AIProviderService.getSystemStatus();
        providerServiceStatus = systemStatus;
      } catch (error) {
        providerServiceStatus = {
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }

      // 3. Check raw app_config values
      const rawConfigs: Record<string, any> = {};
      const configKeys = [
        "ai.gemini.enabled",
        "ai.gemini.api_key",
        "ai.gemini.model",
        "ai.enabled",
        "ai.api_key",
        "ai.active_provider",
      ];

      for (const key of configKeys) {
        try {
          rawConfigs[key] = await configService.getConfig(key);
        } catch (error) {
          rawConfigs[key] =
            `Error: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      }

      // 4. Check migration status
      const migrationStatus = await AIMigrationHelper.getMigrationStatus();

      // 5. Run auto migration check
      const autoMigrationResult = await AIConfigAutoMigration.checkAndMigrate();

      setDebugInfo({
        timestamp: new Date().toLocaleString(),
        aiConfigService: {
          providers: providers.length,
          providersList: providers,
          activeProvider: activeProvider,
        },
        aiProviderService: providerServiceStatus,
        rawAppConfigs: rawConfigs,
        migrationStatus,
        autoMigrationResult,
      });
    } catch (error) {
      console.error("Error checking configs:", error);
      setDebugInfo({
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toLocaleString(),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAllConfigs();
  }, []);

  const runMigration = async () => {
    setLoading(true);
    try {
      console.log("🔄 Running manual migration...");
      const result = await AIConfigAutoMigration.checkAndMigrate();
      console.log("Migration result:", result);

      // Refresh debug info
      await checkAllConfigs();
    } catch (error) {
      console.error("Migration error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">AI Configuration Debug</h1>
        <div className="space-x-2">
          <Button onClick={checkAllConfigs} disabled={loading}>
            {loading ? "Checking..." : "Refresh"}
          </Button>
          <Button onClick={runMigration} disabled={loading} variant="outline">
            Run Migration
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Debug Information</CardTitle>
          <p className="text-sm text-muted-foreground">
            Last updated: {debugInfo.timestamp || "Not loaded"}
          </p>
        </CardHeader>
        <CardContent>
          <pre className="bg-slate-100 p-4 rounded-md overflow-auto text-xs">
            {JSON.stringify(debugInfo, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
