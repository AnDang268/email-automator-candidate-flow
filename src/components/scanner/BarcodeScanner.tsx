
import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, AlertCircle } from "lucide-react";

interface BarcodeScannerProps {
    onScanSuccess: (decodedText: string) => void;
    onError?: (error: any) => void;
    qrbox?: number;
}

export const BarcodeScanner = ({ onScanSuccess, onError, qrbox = 280 }: BarcodeScannerProps) => {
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

            // Cleanup previous instance
            if (scannerRef.current) {
                try {
                    const s = scannerRef.current;
                    if (s.isScanning) {
                        try { await s.stop(); } catch (e) { console.warn("Stop failed", e); }
                    }
                    try { s.clear(); } catch (e) { console.warn("Clear failed", e); }
                } catch (e) {
                    console.warn("Cleanup prev failed", e);
                }
                scannerRef.current = null;
            }

            // Init scanner
            // Use verbose=false to reduce console noise
            const scanner = new Html5Qrcode(scannerId, { verbose: false });
            scannerRef.current = scanner;

            try {
                setLoading(true);
                setError(null);

                const config = {
                    fps: 15, // Increase FPS for smoother feeling
                    qrbox: { width: qrbox, height: qrbox }, // Scanning region
                    aspectRatio: window.innerWidth / window.innerHeight, // Fullscreen ratio
                    disableFlip: false,
                    // Try to use native barcode detector (faster on Android)
                    experimentalFeatures: {
                        useBarCodeDetectorIfSupported: true
                    },
                    videoConstraints: {
                        facingMode: "environment",
                        focusMode: "continuous", // Try to force focus
                        width: { min: 640, ideal: 1280, max: 1920 },
                        height: { min: 480, ideal: 720, max: 1080 }
                    }
                };

                await scanner.start(
                    { facingMode: "environment" },
                    config,
                    (decodedText) => {
                        if (isMounted.current) {
                            // Flash effect or sound could be added here
                            onScanSuccess(decodedText);
                        }
                    },
                    (errorMessage) => {
                        // Report permission errors only
                        if (errorMessage?.includes("permission")) {
                            if (onError) onError(errorMessage);
                        }
                    }
                );
                if (isMounted.current) setLoading(false);
            } catch (err: any) {
                if (isMounted.current && !isCancelled) {
                    console.error("Camera start failed", err);
                    let msg = "Không thể mở camera.";
                    if (typeof err === 'string') msg = err;
                    else if (err.message) msg = err.message;

                    if (msg.includes("Permission")) msg = "Vui lòng cấp quyền Camera.";

                    setError(msg);
                    setLoading(false);
                }
            }
        }, 500); // Increased delay slightly for stability

        return () => {
            isCancelled = true;
            isMounted.current = false;
            clearTimeout(timer);

            if (scannerRef.current) {
                const s = scannerRef.current;
                scannerRef.current = null;
                // Cleanup safely
                if (s.isScanning) {
                    s.stop().then(() => {
                        try { s.clear(); } catch (e) { }
                    }).catch(() => {
                        try { s.clear(); } catch (e) { }
                    });
                } else {
                    try { s.clear(); } catch (e) { }
                }
            }
        };
    }, []);

    const handleRetry = () => {
        window.location.reload();
    };

    return (
        <div className="relative w-full h-screen bg-black overflow-hidden">
            {/* Camera Container - Full Screen */}
            <div id={scannerId} className="w-full h-full object-cover"></div>

            {/* Custom Overlay (replacing library overlay) */}
            {!loading && !error && (
                <>
                    {/* Dark Background Mask */}
                    <div className="absolute inset-0 z-10 pointer-events-none">
                        {/* Semi-transparent background */}
                        <div className="absolute inset-0 bg-black/60"></div>

                        {/* Clear Hole (Clip Path) is hard to animate smoothly with simple CSS. 
                            Instead, let's use borders or separate divs to create the frame.
                            Actually, simpler approach: Just a centered clear box with shadow around it? No.
                            Let's use the 4-div approach to simulate a mask hole if clip-path is tricky.
                            But clip-path is easiest for modern browsers.
                        */}
                        <div
                            style={{
                                position: 'absolute',
                                top: '50%', left: '50%',
                                transform: 'translate(-50%, -50%)',
                                width: `${qrbox}px`,
                                height: `${qrbox}px`,
                                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.6)', // Huge shadow trick
                                borderRadius: '12px'
                            }}
                        >
                            {/* Visual Frame */}
                            <div className="w-full h-full relative border-2 border-white/20 rounded-lg overflow-hidden">
                                {/* Corner Markers (White) */}
                                <div className="absolute top-0 left-0 w-8 h-8 border-l-4 border-t-4 border-white rounded-tl-lg shadow-sm"></div>
                                <div className="absolute top-0 right-0 w-8 h-8 border-r-4 border-t-4 border-white rounded-tr-lg shadow-sm"></div>
                                <div className="absolute bottom-0 left-0 w-8 h-8 border-l-4 border-b-4 border-white rounded-bl-lg shadow-sm"></div>
                                <div className="absolute bottom-0 right-0 w-8 h-8 border-r-4 border-b-4 border-white rounded-br-lg shadow-sm"></div>

                                {/* Scanning Line Animation */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-green-500 shadow-[0_0_15px_rgba(74,222,128,0.9)] animate-scan-y opacity-80"></div>
                            </div>
                        </div>

                        {/* Guide Text */}
                        <div className="absolute bottom-20 left-0 right-0 text-center z-20">
                            <span className="bg-black/60 text-white px-4 py-2 rounded-full text-sm font-medium backdrop-blur-sm border border-white/10">
                                Đưa mã QR vào khung hình
                            </span>
                        </div>
                    </div>
                </>
            )}

            {/* Loading Overlay */}
            {loading && !error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-30">
                    <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
                    <p className="text-white text-lg font-medium">Đang mở camera...</p>
                </div>
            )}

            {/* Error Overlay */}
            {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 z-30 p-6 text-center">
                    <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
                    <h3 className="text-xl font-bold text-white mb-2">Lỗi Camera</h3>
                    <p className="text-zinc-400 mb-6 max-w-xs">{error}</p>
                    <Button onClick={handleRetry} className="bg-white text-black hover:bg-gray-200 min-w-[150px]">
                        <RefreshCw className="mr-2 h-4 w-4" /> Thử lại
                    </Button>
                </div>
            )}

            <style>{`
                @keyframes scan-y {
                    0% { top: 0%; opacity: 0; }
                    50% { opacity: 1; }
                    100% { top: 100%; opacity: 0; }
                }
                .animate-scan-y {
                    animation: scan-y 2.5s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                }
                /* Hide HTML5-QRCode internal elements */
                #html5qr-code-full-region video {
                    object-fit: cover !important;
                    width: 100% !important;
                    height: 100% !important;
                }
                #html5qr-code-full-region canvas {
                   display: none;
                }
            `}</style>
        </div>
    );
};
