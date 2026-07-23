import React, { useRef, useState, useEffect } from "react";
import SignatureCanvas from "react-signature-canvas";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Eraser, Check } from "lucide-react";

interface SignaturePadProps {
  onSave: (signatureData: string) => void;
  existingSignature?: string;
  disabled?: boolean;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  onSave,
  existingSignature,
  disabled = false,
}) => {
  const sigPadRef = useRef<SignatureCanvas>(null);
  const [isEmpty, setIsEmpty] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // If there's an existing signature, load it
    if (existingSignature && sigPadRef.current) {
      sigPadRef.current.fromDataURL(existingSignature);
      setIsEmpty(false);
    }
  }, [existingSignature]);

  const handleClear = () => {
    if (sigPadRef.current) {
      sigPadRef.current.clear();
      setIsEmpty(true);
    }
  };

  const handleSave = async () => {
    if (sigPadRef.current && !sigPadRef.current.isEmpty()) {
      setIsSaving(true);
      try {
        const signatureData = sigPadRef.current.toDataURL("image/png");
        await onSave(signatureData);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleSignatureEnd = () => {
    if (sigPadRef.current) {
      setIsEmpty(sigPadRef.current.isEmpty());
    }
  };

  // Display mode - show existing signature or legacy acknowledgment
  if (disabled) {
    if (existingSignature) {
      return (
        <Card className="border-green-500 bg-green-50">
          <CardContent className="p-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-green-700 font-medium">
                <Check className="h-5 w-5" />
                <span>Chữ ký của bạn:</span>
              </div>
              <img
                src={existingSignature}
                alt="Chữ ký đã lưu"
                className="border border-gray-300 rounded bg-white max-w-full h-auto"
              />
            </div>
          </CardContent>
        </Card>
      );
    } else {
      // Legacy acknowledgment without signature
      return (
        <Card className="border-green-500 bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-green-700">
              <Check className="h-5 w-5" />
              <span>✅ Bạn đã xác nhận đọc tài liệu này</span>
            </div>
          </CardContent>
        </Card>
      );
    }
  }

  // Signing mode
  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            Vui lòng ký vào ô bên dưới để xác nhận bạn đã đọc và hiểu tài liệu
            này:
          </label>
          <div className="border-2 border-gray-300 rounded-lg bg-white overflow-hidden touch-none">
            <SignatureCanvas
              ref={sigPadRef}
              canvasProps={{
                className: "w-full h-48 cursor-crosshair",
                style: { touchAction: "none" },
              }}
              onEnd={handleSignatureEnd}
              backgroundColor="rgb(255, 255, 255)"
              penColor="rgb(0, 0, 0)"
            />
          </div>
          <p className="text-xs text-gray-500">
            Sử dụng chuột hoặc ngón tay (trên thiết bị cảm ứng) để ký tên
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
            disabled={isEmpty || isSaving}
            className="flex items-center gap-2"
          >
            <Eraser className="h-4 w-4" />
            Xóa và ký lại
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isEmpty || isSaving}
            className="flex items-center gap-2 flex-1"
          >
            <Check className="h-4 w-4" />
            {isSaving ? "Đang lưu..." : "Xác nhận và gửi chữ ký"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
