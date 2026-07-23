/**
 * Import Configuration Setup Page
 *
 * One-time setup to initialize import configurations in app_config table
 * After this, all imports are driven by database config (NO HARDCODE)
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Database,
  Upload,
  CheckCircle2,
  XCircle,
  Settings,
  RefreshCw,
} from "lucide-react";
import { initializeImportConfigs } from "@/services/importConfigService";
import {
  importFromExcel,
  ImportResult,
  summarizeResults,
} from "@/services/genericImportEngine";
import { useToast } from "@/hooks/use-toast";

import { PageHeader } from "@/components/ui/responsive-layout";

export default function ImportConfigSetup() {
  const [initializing, setInitializing] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [configCount, setConfigCount] = useState(0);

  const [importing, setImporting] = useState(false);
  const [importResults, setImportResults] = useState<ImportResult[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { toast } = useToast();

  const handleInitialize = async () => {
    try {
      setInitializing(true);
      console.log("🔧 Initializing import configurations...");

      const count = await initializeImportConfigs();

      setConfigCount(count);
      setInitialized(true);

      toast({
        title: "Success!",
        description: `Initialized ${count} import configurations in database`,
        variant: "default",
      });

      console.log(`✅ Initialized ${count} configurations`);
    } catch (error: any) {
      console.error("❌ Initialize error:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setInitializing(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.name.endsWith(".xlsx") || file.name.endsWith(".xls"))) {
      setSelectedFile(file);
      setImportResults([]);
    } else {
      toast({
        title: "Invalid file",
        description: "Please select an Excel file (.xlsx or .xls)",
        variant: "destructive",
      });
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast({
        title: "No file selected",
        description: "Please select an Excel file first",
        variant: "destructive",
      });
      return;
    }

    try {
      setImporting(true);
      setImportResults([]);

      console.log("📊 Starting config-driven import...");

      const results = await importFromExcel(selectedFile, (result) => {
        // Update UI as each sheet completes
        setImportResults((prev) => [...prev, result]);
      });

      const summary = summarizeResults(results);

      toast({
        title: "Import Complete!",
        description: `✅ ${summary.successfulSheets}/${summary.totalSheets} sheets imported | ${summary.totalRecordsInserted} records inserted`,
        variant: "default",
      });

      console.log("✅ Import complete:", summary);
    } catch (error: any) {
      console.error("❌ Import error:", error);
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setImporting(false);
    }
  };

  const summary =
    importResults.length > 0 ? summarizeResults(importResults) : null;

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title="Cấu hình Import"
          description="Khởi tạo và quản lý cấu hình import từ Excel (Dynamic Mapping)"
          breadcrumbs={[
            { label: "Dashboard", href: "/" },
            { label: "Import Setup", href: "/import-setup" },
          ]}
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto max-w-[1170px] space-y-6">
          {/* Step 1: Initialize Configs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Step 1: Initialize Import Configurations
              </CardTitle>
              <CardDescription>
                One-time setup to load import mappings into app_config table
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!initialized ? (
                <>
                  <Alert>
                    <Settings className="w-4 h-4" />
                    <AlertDescription>
                      This will create import configurations for all 15 Excel
                      sheets in the app_config table. After this, all imports
                      will be driven by database config (dynamic, no
                      hardcoding).
                    </AlertDescription>
                  </Alert>

                  <Button
                    onClick={handleInitialize}
                    disabled={initializing}
                    size="lg"
                    className="w-full"
                  >
                    {initializing && (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    {initializing
                      ? "Initializing..."
                      : "Initialize Configurations"}
                  </Button>
                </>
              ) : (
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    ✅ Successfully initialized {configCount} import
                    configurations in database
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Step 2: Import Excel File */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Step 2: Import Excel File (Config-Driven)
              </CardTitle>
              <CardDescription>
                Upload Excel file - all mappings loaded from database
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!initialized && (
                <Alert>
                  <AlertDescription>
                    ⚠️ Please initialize configurations first (Step 1)
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex items-center gap-4">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  disabled={!initialized || importing}
                  className="flex-1"
                />
                <Button
                  onClick={handleImport}
                  disabled={!initialized || !selectedFile || importing}
                  size="lg"
                >
                  {importing && (
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  {importing ? "Importing..." : "Import"}
                </Button>
              </div>

              {selectedFile && (
                <Alert>
                  <AlertDescription>
                    📄 Selected: <strong>{selectedFile.name}</strong> (
                    {(selectedFile.size / 1024).toFixed(2)} KB)
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Import Results */}
          {importResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Import Results</CardTitle>
                <CardDescription>
                  {summary && (
                    <div className="flex gap-4 mt-2">
                      <Badge
                        variant={
                          summary.successfulSheets > 0 ? "default" : "secondary"
                        }
                      >
                        ✅ {summary.successfulSheets}/{summary.totalSheets}{" "}
                        sheets
                      </Badge>
                      <Badge
                        variant={
                          summary.totalRecordsInserted > 0
                            ? "default"
                            : "secondary"
                        }
                      >
                        📝 {summary.totalRecordsInserted} records inserted
                      </Badge>
                      {summary.totalRecordsFailed > 0 && (
                        <Badge variant="destructive">
                          ❌ {summary.totalRecordsFailed} failed
                        </Badge>
                      )}
                    </div>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {importResults.map((result, index) => (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        result.success
                          ? "border-green-200 bg-green-50"
                          : "border-red-200 bg-red-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {result.success ? (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-600" />
                        )}
                        <div>
                          <div className="font-medium">
                            {result.sheet} → {result.table}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {result.success
                              ? `✓ Inserted ${result.recordsInserted} records`
                              : `✗ Error: ${result.error}`}
                          </div>
                        </div>
                      </div>
                      <Badge
                        variant={result.success ? "default" : "destructive"}
                      >
                        {result.recordsProcessed} rows processed
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Info */}
          <Alert>
            <AlertDescription>
              <strong>💡 How it works:</strong>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>
                  All import mappings stored in <code>app_config</code> table
                </li>
                <li>No hardcoded sheet indexes or column mappings in code</li>
                <li>
                  Can be updated via AppConfigManager without code changes
                </li>
                <li>Generic import engine processes all sheets dynamically</li>
              </ul>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    </div>
  );
}
