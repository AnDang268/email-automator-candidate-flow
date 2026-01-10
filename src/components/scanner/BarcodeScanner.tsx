import { useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';

interface BarcodeScannerProps {
    onScanSuccess: (decodedText: string, decodedResult: any) => void;
    onScanFailure?: (error: any) => void;
    fps?: number;
    qrbox?: number | { width: number; height: number };
    aspectRatio?: number;
    disableFlip?: boolean;
    verbose?: boolean;
}

export const BarcodeScanner = (props: BarcodeScannerProps) => {
    const scannerRegionId = "html5qr-code-full-region";
    const scannerRef = useRef<Html5QrcodeScanner | null>(null);

    useEffect(() => {
        // Create configuration
        const config = {
            fps: props.fps || 10,
            qrbox: props.qrbox || { width: 250, height: 250 },
            aspectRatio: props.aspectRatio,
            disableFlip: props.disableFlip,
            verbose: props.verbose,
            // supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA_FOR_DEVICES_AND_DOCUMENTS, Html5QrcodeScanType.SCAN_TYPE_CAMERA_FOR_COMMON_CAMERAS]
        };

        // Initialize scanner
        // Note: We use verbose=false to avoid console spam
        const html5QrcodeScanner = new Html5QrcodeScanner(
            scannerRegionId,
            config,
            props.verbose ?? false
        );
        scannerRef.current = html5QrcodeScanner;

        // Render scanner
        html5QrcodeScanner.render(
            props.onScanSuccess,
            props.onScanFailure
        );

        // Cleanup
        return () => {
            if (scannerRef.current) {
                scannerRef.current.clear().catch(error => {
                    console.error("Failed to clear html5QrcodeScanner. ", error);
                });
            }
        };
    }, []);

    return <div id={scannerRegionId} />;
};
