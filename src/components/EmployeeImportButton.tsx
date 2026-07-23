/**
 * Employee Import Button with UPSERT support
 * Purpose: Import employees from CSV with automatic UPDATE on email conflict
 * Features:
 * - Validates CSV format
 * - Uses UPSERT (no 409 conflicts)
 * - Shows detailed progress
 * - Reports inserted vs updated counts
 */

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Upload, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import {
  employeeUpsertService,
  EmployeeImportData,
} from "@/services/employeeUpsertService";
import { parseCSV } from "@/utils/csvUtils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const EmployeeImportButton: React.FC = () => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showResultDialog, setShowResultDialog] = useState(false);
  const [importResult, setImportResult] = useState<{
    totalRows: number;
    insertedCount: number;
    updatedCount: number;
    errorCount: number;
    errors: Array<{ row: number; message: string }>;
  } | null>(null);

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setProgress(0);

    try {
      // Step 1: Parse CSV (0-30%)
      setProgress(10);
      const csvText = await file.text();
      const { records, errors: parseErrors } = parseCSV(csvText);

      if (parseErrors.length > 0) {
        toast({
          variant: "destructive",
          title: "CSV Parse Error",
          description: `${parseErrors.length} errors found in CSV file`,
        });
        setImportResult({
          totalRows: records.length,
          insertedCount: 0,
          updatedCount: 0,
          errorCount: parseErrors.length,
          errors: parseErrors,
        });
        setShowResultDialog(true);
        setIsProcessing(false);
        return;
      }

      setProgress(30);

      // Step 2: Validate employee data (30-50%)
      const employees: EmployeeImportData[] = records.map((record) => ({
        email: record.email || "",
        full_name: record.full_name || "",
        phone: record.phone || undefined,
        employee_code: record.employee_code || undefined,
        position: record.position || undefined,
        department: record.department || undefined,
        team: record.team || undefined,
        office_location: record.office_location || undefined,
        hire_date: record.hire_date || undefined,
        employment_status: record.employment_status?.toUpperCase() || "ACTIVE",
      }));

      const validationErrors =
        employeeUpsertService.validateEmployees(employees);
      if (validationErrors.length > 0) {
        toast({
          variant: "destructive",
          title: "Validation Failed",
          description: `${validationErrors.length} validation errors found`,
        });
        setImportResult({
          totalRows: employees.length,
          insertedCount: 0,
          updatedCount: 0,
          errorCount: validationErrors.length,
          errors: validationErrors,
        });
        setShowResultDialog(true);
        setIsProcessing(false);
        return;
      }

      setProgress(50);

      // Step 3: Import with UPSERT (50-100%)
      const result = await employeeUpsertService.importEmployees(employees);

      if (!result.success) {
        toast({
          variant: "destructive",
          title: "Import Failed",
          description: result.error || "Unknown error occurred",
        });
        setIsProcessing(false);
        return;
      }

      setProgress(100);

      // Show results
      setImportResult({
        totalRows: result.data!.totalRows,
        insertedCount: result.data!.insertedCount,
        updatedCount: result.data!.updatedCount,
        errorCount: result.data!.errorCount,
        errors: result.data!.errors,
      });
      setShowResultDialog(true);

      // Success toast
      if (result.data!.errorCount === 0) {
        toast({
          title: "Import Successful! 🎉",
          description: `${result.data!.insertedCount} new, ${result.data!.updatedCount} updated`,
        });
        onImportComplete?.(); // Refresh parent data
      } else {
        toast({
          variant: "destructive",
          title: "Import Completed with Errors",
          description: `${result.data!.insertedCount + result.data!.updatedCount} succeeded, ${result.data!.errorCount} failed`,
        });
      }
    } catch (error) {
      console.error("Import error:", error);
      toast({
        variant: "destructive",
        title: "Import Failed",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setIsProcessing(false);
      event.target.value = ""; // Reset file input
    }
  };

  return (
    <>
      <div className="inline-block">
        <input
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          disabled={isProcessing}
          className="hidden"
          id="employee-csv-upload"
        />
        <label htmlFor="employee-csv-upload">
          <Button asChild disabled={isProcessing}>
            <span>
              <Upload className="h-4 w-4 mr-2" />
              {isProcessing
                ? `Importing... ${progress}%`
                : "Import Employees CSV"}
            </span>
          </Button>
        </label>
      </div>

      {/* Progress Dialog */}
      {isProcessing && (
        <Dialog open={isProcessing}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Importing Employees...</DialogTitle>
              <DialogDescription>
                Please wait while we process your file
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Progress value={progress} />
              <p className="text-sm text-muted-foreground text-center">
                {progress}% complete
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Results Dialog */}
      <Dialog open={showResultDialog} onOpenChange={setShowResultDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import Results</DialogTitle>
            <DialogDescription>
              Summary of employee import operation
            </DialogDescription>
          </DialogHeader>

          {importResult && (
            <div className="space-y-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-4 gap-4">
                <div className="flex flex-col items-center p-4 bg-blue-50 rounded-lg">
                  <span className="text-2xl font-bold text-blue-600">
                    {importResult.totalRows}
                  </span>
                  <span className="text-xs text-blue-600">Total Rows</span>
                </div>
                <div className="flex flex-col items-center p-4 bg-green-50 rounded-lg">
                  <span className="text-2xl font-bold text-green-600">
                    {importResult.insertedCount}
                  </span>
                  <span className="text-xs text-green-600">New Employees</span>
                </div>
                <div className="flex flex-col items-center p-4 bg-yellow-50 rounded-lg">
                  <span className="text-2xl font-bold text-yellow-600">
                    {importResult.updatedCount}
                  </span>
                  <span className="text-xs text-yellow-600">Updated</span>
                </div>
                <div className="flex flex-col items-center p-4 bg-red-50 rounded-lg">
                  <span className="text-2xl font-bold text-red-600">
                    {importResult.errorCount}
                  </span>
                  <span className="text-xs text-red-600">Errors</span>
                </div>
              </div>

              {/* Error Details */}
              {importResult.errors.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-500" />
                    Errors ({importResult.errors.length})
                  </h3>
                  <div className="max-h-60 overflow-y-auto border rounded">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-20">Row</TableHead>
                          <TableHead>Error Message</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importResult.errors.map((error, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-mono">
                              {error.row}
                            </TableCell>
                            <TableCell className="text-red-600">
                              {error.message}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Success Message */}
              {importResult.errorCount === 0 && (
                <div className="flex items-center gap-2 p-4 bg-green-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="text-green-700 font-medium">
                    All employees imported successfully!
                  </span>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
