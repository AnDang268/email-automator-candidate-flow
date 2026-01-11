import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw } from "lucide-react";

interface BarcodeScannerProps {
    onScanSuccess: (decodedText: string) => void;
    onError?: (error: any) => void;
    qrbox?: number;
}

export const BarcodeScanner = ({ onScanSuccess, onError, qrbox = 250 }: BarcodeScannerProps) => {
    const scannerId = "reader";
    const scannerRef = useRef<Html5Qrcode | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Init scanner
        const scanner = new Html5Qrcode(scannerId);
        scannerRef.current = scanner;

        const startScanner = async () => {
            try {
                setLoading(true);
                // Standard config for Zalo-like experience
                // Use 'environment' for back camera by default
                await scanner.start(
                    { facingMode: "environment" },
                    {
                        fps: 10,
                        qrbox: { width: qrbox, height: qrbox },
                        aspectRatio: 1.0,
                        disableFlip: false
                    },
                    (decodedText) => {
                        // Debounce or just call success
                        onScanSuccess(decodedText);
                        // Optional: Stop scanning immediately if you want single-scan mode
                        // scanner.pause(); 
                    },
                    (errorMessage) => {
                        // determine if it's a critical error
                        if (onError) onError(errorMessage);
                    }
                );
                setLoading(false);
            } catch (err: any) {
                console.error("Camera start failed", err);
                setError("Camera access denied or not available. Please allow permissions.");
                setLoading(false);
            }
        };

        startScanner();

        return () => {
            if (scannerRef.current && scannerRef.current.isScanning) {
                scannerRef.current.stop().then(() => {
                    scannerRef.current?.clear();
                }).catch(err => console.error("Failed to stop scanner", err));
            }
        };
    }, []);

    const handleRetry = () => {
        window.location.reload();
    };

    return (
        <div className="relative w-full h-full bg-black flex flex-col items-center justify-center overflow-hidden">
            <div id={scannerId} className="w-full h-full object-cover"></div>

            {/* Loading Overlay */}
            {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-20">
                    <Loader2 className="w-10 h-10 text-white animate-spin" />
                    <p className="text-white mt-2 ml-2">Starting Camera...</p>
                </div>
            )}

            {/* Error Overlay */}
            {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-30 p-4 text-center">
                    <p className="text-red-400 mb-4">{error}</p>
                    <Button onClick={handleRetry} variant="secondary">
                        <RefreshCw className="mr-2 h-4 w-4" /> Try Again
                    </Button>
                </div>
            )}

            {/* Guide Frame (Visual only, as html5-qrcode draws its own overlay but sometimes we want custom) */}
            {!loading && !error && (
                <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
                    <div className="border-2 border-white/50 w-[250px] h-[250px] relative rounded-lg">
                        <div className="absolute top-0 left-0 w-4 h-4 border-l-2 border-t-2 border-blue-500 -ml-0.5 -mt-0.5"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-r-2 border-t-2 border-blue-500 -mr-0.5 -mt-0.5"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-l-2 border-b-2 border-blue-500 -ml-0.5 -mb-0.5"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-r-2 border-b-2 border-blue-500 -mr-0.5 -mb-0.5"></div>
                        {/* Scan Line */}
                        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-red-500/80 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse"></div>
                    </div>
                </div>
            )}
        </div>
    );
};
