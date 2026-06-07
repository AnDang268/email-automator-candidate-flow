
import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, AlertCircle, Camera } from "lucide-react";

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
    const [cameraMode, setCameraMode] = useState<"environment" | "user">("environment");
    const isMounted = useRef(false);

    // Initial Start
    useEffect(() => {
        isMounted.current = true;
        startScanner(cameraMode);

        return () => {
            isMounted.current = false;
            stopScanner();
        };
    }, []); // Run once on mount

    // Restart when camera mode changes, but only if explicitly triggered
    // Actually, handling this inside a useEffect dependent on cameraMode is better
    useEffect(() => {
        if (isMounted.current && !loading) {
            restartScanner(cameraMode);
        }
    }, [cameraMode]);

    const stopScanner = async () => {
        if (scannerRef.current) {
            const s = scannerRef.current;
            try {
                if (s.isScanning) {
                    await s.stop();
                }
                s.clear();
            } catch (e) {
                console.warn("Stop failed", e);
            }
        }
    };

    const startScanner = async (mode: "environment" | "user") => {
        // Wait for cleanup if needed? 
        // Html5Qrcode needs clean state.

        // Ensure DOM is ready
        setTimeout(async () => {
            if (!isMounted.current) return;

            // Cleanup previous if exists? 
            if (scannerRef.current && scannerRef.current.isScanning) {
                await stopScanner();
            }

            // Create new instance if null
            if (!scannerRef.current) {
                scannerRef.current = new Html5Qrcode(scannerId, { verbose: false });
            }

            const scanner = scannerRef.current;

            try {
                setLoading(true);
                setError(null);

                const config = {
                    fps: 10,
                    qrbox: { width: 250, height: 250 },
                    // aspectRatio: window.innerWidth / window.innerHeight, // Removed to let library handle it
                    disableFlip: false,
                    experimentalFeatures: {
                        useBarCodeDetectorIfSupported: true
                    },
                    videoConstraints: {
                        facingMode: mode,
                        focusMode: "continuous", // Try to force focus
                        width: { min: 640, ideal: 1280, max: 1920 },
                        height: { min: 480, ideal: 720, max: 1080 },
                    }
                };

                await scanner.start(
                    { facingMode: mode }, // Use selected mode
                    config,
                    (decodedText) => {
                        if (isMounted.current) {
                            onScanSuccess(decodedText);
                        }
                    },
                    (errorMessage) => {
                        // Suppress standard scan errors to clean logs
                        // Only report permission errors
                        if (errorMessage?.includes("permission") && onError) {
                            onError(errorMessage);
                        }
                    }
                );

                if (isMounted.current) setLoading(false);

            } catch (err: any) {
                if (isMounted.current) {
                    console.error("Camera start failed", err);
                    let msg = "Không thể mở camera.";
                    if (typeof err === 'string') msg = err;
                    else if (err.message) msg = err.message;

                    if (msg.includes("Permission")) msg = "Vui lòng cấp quyền Camera.";
                    else if (msg.includes("NotFoundError")) msg = "Không tìm thấy Camera phù hợp.";

                    setError(msg);
                    setLoading(false);
                }
            }
        }, 300);
    };

    const restartScanner = async (newMode: "environment" | "user") => {
        setLoading(true);
        await stopScanner();
        await startScanner(newMode);
    };

    const handleRetry = () => {
        window.location.reload();
    };

    const toggleCamera = () => {
        setCameraMode(prev => prev === "environment" ? "user" : "environment");
    };

    return (
        <div className="relative w-full h-screen bg-black overflow-hidden">
            {/* Camera Container - Full Screen */}
            <div id={scannerId} className="w-full h-full object-cover"></div>

            {/* Custom Overlay */}
            {!loading && !error && (
                <>
                    {/* Dark Background Mask */}
                    <div className="absolute inset-0 z-10 pointer-events-none">
                        <div className="absolute inset-0 bg-black/60"></div>
                        <div
                            style={{
                                position: 'absolute',
                                top: '50%', left: '50%',
                                transform: 'translate(-50%, -50%)',
                                width: `${qrbox}px`,
                                height: `${qrbox}px`,
                                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.6)',
                                borderRadius: '12px'
                            }}
                        >
                            <div className="w-full h-full relative border-2 border-white/20 rounded-lg overflow-hidden">
                                <div className="absolute top-0 left-0 w-8 h-8 border-l-4 border-t-4 border-white rounded-tl-lg shadow-sm"></div>
                                <div className="absolute top-0 right-0 w-8 h-8 border-r-4 border-t-4 border-white rounded-tr-lg shadow-sm"></div>
                                <div className="absolute bottom-0 left-0 w-8 h-8 border-l-4 border-b-4 border-white rounded-bl-lg shadow-sm"></div>
                                <div className="absolute bottom-0 right-0 w-8 h-8 border-r-4 border-b-4 border-white rounded-br-lg shadow-sm"></div>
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

                    {/* Camera Toggle Button (Clickable layer) */}
                    <div className="absolute top-4 right-4 z-50 pointer-events-auto">
                        <Button
                            variant="secondary"
                            size="icon"
                            className="bg-black/50 text-white hover:bg-black/70 rounded-full h-10 w-10 border border-white/20 backdrop-blur-md"
                            onClick={toggleCamera}
                        >
                            <Camera className="w-5 h-5" />
                        </Button>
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
                    <Button variant="outline" onClick={handleRetry} className="border-gray-200 bg-white !text-black hover:bg-gray-200 hover:!text-black min-w-[150px]">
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
