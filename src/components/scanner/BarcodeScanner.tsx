import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw } from "lucide-react";

interface BarcodeScannerProps {
    onScanSuccess: (decodedText: string) => void;
    onError?: (error: any) => void;
    qrbox?: number;
}

export const BarcodeScanner = ({ onScanSuccess, onError, qrbox = 250 }: BarcodeScannerProps) => {
    // Stick to a stable ID
    const scannerId = "html5qr-code-full-region";
    const scannerRef = useRef<Html5Qrcode | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const isMounted = useRef(false);

    useEffect(() => {
        isMounted.current = true;
        let isCancelled = false;

        // Give the DOM a moment to be ready
        const timer = setTimeout(async () => {
            if (isCancelled) return;

            // Cleanup previous instance if exists (Safety)
            if (scannerRef.current) {
                try {
                    if (scannerRef.current.isScanning) {
                        await scannerRef.current.stop();
                    }
                    scannerRef.current.clear();
                } catch (e) {
                    console.warn("Cleanup prev failed", e);
                }
                scannerRef.current = null;
            }

            // Init scanner
            const scanner = new Html5Qrcode(scannerId);
            scannerRef.current = scanner;

            try {
                setLoading(true);
                setError(null);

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
                        if (isMounted.current) {
                            onScanSuccess(decodedText);
                        }
                    },
                    (errorMessage) => {
                        // Ignore minor frame errors, only report if critical?
                        // Actually html5-qrcode sends frequent errors for "no QR found in frame"
                        // checking for real errors:
                        if (errorMessage?.includes("permission")) {
                            if (onError) onError(errorMessage);
                        }
                    }
                );
                if (isMounted.current) setLoading(false);
            } catch (err: any) {
                if (isMounted.current && !isCancelled) {
                    console.error("Camera start failed", err);
                    let msg = "Camera access failed.";
                    if (typeof err === 'string') msg = err;
                    else if (err.message) msg = err.message;

                    if (msg.includes("Permission")) msg = "Check Camera Permissions.";

                    setError(msg);
                    setLoading(false);
                }
            }
        }, 300); // 300ms delay to ensure container renders

        return () => {
            isCancelled = true;
            isMounted.current = false;
            clearTimeout(timer);

            if (scannerRef.current) {
                const s = scannerRef.current;
                // Detach immediately
                scannerRef.current = null;

                if (s.isScanning) {
                    s.stop().then(() => {
                        try { s.clear(); } catch (e) { console.warn(e); }
                    }).catch(console.warn);
                } else {
                    try { s.clear(); } catch (e) { console.warn(e); }
                }
            }
        };
    }, []);

    const handleRetry = () => {
        window.location.reload();
    };

    return (
        <div className="relative w-full h-full bg-black flex flex-col items-center justify-center overflow-hidden">
            {/* 
               IMPORTANT: html5-qrcode needs the container to have dimensions.
               We give it a fixed ID used in useEffect. 
            */}
            <div id={scannerId} className="w-full h-full" style={{ minHeight: '300px' }}></div>

            {/* Loading Overlay */}
            {loading && !error && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-20">
                    <Loader2 className="w-10 h-10 text-white animate-spin" />
                    <p className="text-white mt-2 ml-2">Starting Camera...</p>
                </div>
            )}

            {/* Error Overlay */}
            {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-30 p-4 text-center">
                    <p className="text-red-400 mb-4 font-semibold">{error}</p>
                    <Button onClick={handleRetry} variant="secondary">
                        <RefreshCw className="mr-2 h-4 w-4" /> Reload Page
                    </Button>
                </div>
            )}

            {/* Guide Frame */}
            {!loading && !error && (
                <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
                    <div className="border-2 border-white/50 w-[250px] h-[250px] relative rounded-lg">
                        <div className="absolute top-0 left-0 w-4 h-4 border-l-2 border-t-2 border-blue-500 -ml-0.5 -mt-0.5"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-r-2 border-t-2 border-blue-500 -mr-0.5 -mt-0.5"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-l-2 border-b-2 border-blue-500 -ml-0.5 -mb-0.5"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-r-2 border-b-2 border-blue-500 -mr-0.5 -mb-0.5"></div>
                        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-red-500/80 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse"></div>
                    </div>
                    <div className="absolute bottom-10 text-white text-xs bg-black/50 px-3 py-1 rounded-full">
                        Align QR code within frame
                    </div>
                </div>
            )}
        </div>
    );
};
