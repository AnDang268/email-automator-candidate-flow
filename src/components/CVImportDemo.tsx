/**
 * 📄 CV Import with Storage Options Demo
 *
 * Standalone demo để test ImportCandidatesDialog với các options lưu trữ CV
 */

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ImportCandidatesDialog } from "./ImportCandidatesDialog";
import { FileText, Upload, Info } from "lucide-react";

export default function CVImportDemo() {
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  const handleImportComplete = () => {
    console.log("Import completed");
    // Callback khi import xong
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            CV Import với Storage Options Demo
          </CardTitle>
          <CardDescription>
            Test chức năng import CV với 3 tùy chọn lưu trữ: Auto Upload,
            External URL, và No Storage
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Explanation */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="font-medium text-green-800">
                    Auto Upload
                  </span>
                </div>
                <p className="text-sm text-green-700">
                  File CV được upload lên Supabase Storage. Ổn định, không lo
                  link hết hạn.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="font-medium text-blue-800">
                    External URL
                  </span>
                </div>
                <p className="text-sm text-blue-700">
                  Lưu link CV từ Google Drive, Dropbox. Tiết kiệm storage.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gray-50 border-gray-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                  <span className="font-medium text-gray-800">No Storage</span>
                </div>
                <p className="text-sm text-gray-700">
                  Chỉ trích xuất thông tin, không lưu CV gốc.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Action Button */}
          <div className="text-center">
            <Button
              onClick={() => setImportDialogOpen(true)}
              className="flex items-center gap-2"
              size="lg"
            >
              <Upload className="h-5 w-5" />
              Mở Import CV Dialog
            </Button>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-2">Hướng dẫn test:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Click "Mở Import CV Dialog"</li>
                  <li>Chọn một trong 3 options lưu trữ CV</li>
                  <li>Upload file PDF hoặc DOCX</li>
                  <li>Kiểm tra kết quả import và CV storage</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Current Features */}
          <div className="space-y-3">
            <h3 className="font-medium">Tính năng đã triển khai:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>CV Storage Options UI</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Auto Upload to Supabase Storage</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>External URL input field</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>No Storage option</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>CVViewerDialog integration</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Storage mode warnings</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Import Dialog */}
      <ImportCandidatesDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImportComplete={handleImportComplete}
      />
    </div>
  );
}
