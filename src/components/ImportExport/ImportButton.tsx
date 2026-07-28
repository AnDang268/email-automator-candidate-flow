/**
 * Import Button Component
 * Generic import component for any table with CSV upload and validation
 */

import { useState, useRef } from "react";
import { Upload, AlertCircle, CheckCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ImportConfig, ImportResult } from "./types";
import { parseCSVFile, validateAndTransformData } from "./csvUtils";

interface ImportButtonProps {
  config: ImportConfig;
  onImportComplete?: (result: ImportResult) => void;
  disabled?: boolean;
  className?: string;
}

export function ImportButton({
  config,
  onImportComplete,
  disabled,
  className,
}: ImportButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset state
    setResult(null);
    setProgress(0);
    setIsProcessing(true);

    try {
      // Step 1: Parse CSV (10%)
      setProgress(10);
      const records = await parseCSVFile(file);

      if (records.length === 0) {
        throw new Error("CSV file is empty or has no data rows");
      }

      // Step 2: Validate and transform (30%)
      setProgress(30);
      const { data, errors } = validateAndTransformData(
        records,
        config.columns,
      );

      // Step 3: Auto-generate codes if needed (40%)
      setProgress(40);
      if (config.generateCode) {
        data.forEach((row, index) => {
          if (
            !row[
              config.columns.find((c) => c.csvHeader.includes("Code"))
                ?.dbField || ""
            ]
          ) {
            const codeField = config.columns.find((c) =>
              c.csvHeader.includes("Code"),
            )?.dbField;
            if (codeField) {
              row[codeField] = config.generateCode!(index);
            }
          }
        });
      }

      // Add timestamps
      const now = new Date().toISOString();
      data.forEach((row) => {
        row.created_at = now;
        row.updated_at = now;
      });

      // If there are validation errors, show them
      if (errors.length > 0) {
        setResult({
          success: false,
          totalRows: records.length,
          successCount: data.length,
          errorCount: errors.length,
          errors,
        });
        setProgress(100);
        setIsProcessing(false);
        return;
      }

      // Step 4: Insert to database (50-90%)
      setProgress(50);

      // Batch insert in chunks of 100
      const chunkSize = 100;
      const insertedIds: string[] = [];
      let successCount = 0;
      const insertErrors: any[] = [];

      for (let i = 0; i < data.length; i += chunkSize) {
        const chunk = data.slice(i, i + chunkSize);

        const { data: inserted, error } = await supabase
          .from(config.tableName)
          .insert(chunk)
          .select("id");

        if (error) {
          insertErrors.push({
            row: i + 2,
            message: error.message,
          });
        } else {
          successCount += inserted?.length || 0;
          insertedIds.push(...(inserted?.map((r: any) => r.id) || []));
        }

        // Update progress
        const chunkProgress = 50 + ((i + chunk.length) / data.length) * 40;
        setProgress(Math.min(chunkProgress, 90));
      }

      // Step 5: Complete (100%)
      setProgress(100);

      const finalResult: ImportResult = {
        success: insertErrors.length === 0,
        totalRows: records.length,
        successCount,
        errorCount: insertErrors.length,
        errors: insertErrors,
        insertedIds,
      };

      setResult(finalResult);

      if (finalResult.success) {
        toast({
          title: "Import successful",
          description: `Successfully imported ${successCount} records`,
        });
        onImportComplete?.(finalResult);
      } else {
        toast({
          variant: "destructive",
          title: "Import completed with errors",
          description: `${successCount} succeeded, ${insertErrors.length} failed`,
        });
      }
    } catch (error: any) {
      console.error("Import error:", error);
      toast({
        variant: "destructive",
        title: "Import failed",
        description: error.message,
      });
      setResult({
        success: false,
        totalRows: 0,
        successCount: 0,
        errorCount: 1,
        errors: [{ row: 0, message: error.message }],
      });
    } finally {
      setIsProcessing(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <>
      <Button
        onClick={() => setIsDialogOpen(true)}
        disabled={disabled}
        variant="outline"
        className={className}
      >
        <Upload className="w-3.5 h-3.5" />
        Import CSV
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import {config.templateName}</DialogTitle>
            <DialogDescription>
              Upload a CSV file to import data. Make sure your file follows the
              template format.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* File upload */}
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                disabled={isProcessing}
                className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-md file:border-0
                  file:text-sm file:font-semibold
                  file:bg-primary file:text-primary-foreground
                  hover:file:bg-primary/90
                  disabled:opacity-50"
              />
            </div>

            {/* Progress */}
            {isProcessing && (
              <div className="space-y-2">
                <Progress value={progress} />
                <p className="text-sm text-muted-foreground text-center">
                  Processing... {progress}%
                </p>
              </div>
            )}

            {/* Results */}
            {result && (
              <div className="space-y-4">
                {/* Summary */}
                <Alert variant={result.success ? "default" : "destructive"}>
                  <div className="flex items-start gap-2">
                    {result.success ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <AlertCircle className="h-5 w-5" />
                    )}
                    <div className="flex-1">
                      <AlertDescription>
                        <div className="font-semibold mb-2">
                          {result.success
                            ? "Import Successful"
                            : "Import Completed with Errors"}
                        </div>
                        <div className="text-sm space-y-1">
                          <div>Total rows: {result.totalRows}</div>
                          <div className="text-green-600">
                            ✓ Imported: {result.successCount}
                          </div>
                          {result.errorCount > 0 && (
                            <div className="text-red-600">
                              ✗ Errors: {result.errorCount}
                            </div>
                          )}
                        </div>
                      </AlertDescription>
                    </div>
                  </div>
                </Alert>

                {/* Error details */}
                {result.errors.length > 0 && (
                  <div className="border rounded-md p-4 max-h-64 overflow-y-auto">
                    <h4 className="font-semibold mb-2 text-sm">
                      Error Details:
                    </h4>
                    <div className="space-y-2 text-sm">
                      {result.errors.slice(0, 50).map((error, index) => (
                        <div key={index} className="text-red-600">
                          <span className="font-mono">Row {error.row}</span>
                          {error.field && (
                            <span className="font-mono"> [{error.field}]</span>
                          )}
                          : {error.message}
                        </div>
                      ))}
                      {result.errors.length > 50 && (
                        <div className="text-muted-foreground italic">
                          ... and {result.errors.length - 50} more errors
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Close button */}
                <div className="flex justify-end">
                  <Button
                    onClick={() => {
                      setIsDialogOpen(false);
                      setResult(null);
                    }}
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
