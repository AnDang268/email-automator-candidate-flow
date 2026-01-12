import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeftRight, Check, AlertTriangle, AlertCircle, Plus } from "lucide-react";
import { ComparisonResult, ExtractedData } from "@/types/mobileScanner";
import { Product } from "@/types/printing";

interface ComparisonDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    extractedData: ExtractedData | null;
    systemProduct: Product | null;
    comparisonResults: ComparisonResult[];
    onConfirm: (finalData: any) => void;
    onCancel: () => void;
}

export function ComparisonDialog({
    open,
    onOpenChange,
    extractedData,
    systemProduct,
    comparisonResults,
    onConfirm,
    onCancel
}: ComparisonDialogProps) {
    if (!extractedData) return null;

    const hasMismatch = comparisonResults.some(r => r.status === 'mismatch');
    const isNewProduct = !systemProduct;

    const renderStatusIcon = (status: ComparisonResult['status']) => {
        switch (status) {
            case 'match': return <Check className="w-4 h-4 text-green-500" />;
            case 'mismatch': return <ArrowLeftRight className="w-4 h-4 text-orange-500" />;
            case 'missing_in_system': return <Plus className="w-4 h-4 text-blue-500" />;
            case 'missing_in_external': return <AlertCircle className="w-4 h-4 text-gray-400" />;
        }
    };

    const renderRow = (result: ComparisonResult) => (
        <div key={result.field} className="grid grid-cols-7 gap-2 py-3 border-b border-gray-100 last:border-0 items-center text-sm">
            <div className="col-span-2 font-medium text-gray-600 pl-2">{result.label}</div>

            {/* External Value */}
            <div className="col-span-2 break-words">
                {result.externalValue ? (
                    <span className="font-semibold text-gray-800">{String(result.externalValue)}</span>
                ) : (
                    <span className="italic text-gray-400">Not found</span>
                )}
            </div>

            {/* Status Icon */}
            <div className="col-span-1 flex justify-center">
                {renderStatusIcon(result.status)}
            </div>

            {/* System Value */}
            <div className="col-span-2 break-words">
                {result.systemValue ? (
                    <span className={`font-semibold ${result.status === 'mismatch' ? 'text-orange-600' : 'text-gray-800'}`}>
                        {String(result.systemValue)}
                    </span>
                ) : (
                    <span className="italic text-gray-400">
                        {isNewProduct ? '(New)' : 'Empty'}
                    </span>
                )}
            </div>
        </div>
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0">
                <DialogHeader className="p-6 pb-2 border-b">
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        {isNewProduct ? (
                            <span className="text-blue-600 flex items-center gap-2">
                                <Plus className="w-5 h-5" /> Phát hiện sản phẩm mới (External)
                            </span>
                        ) : hasMismatch ? (
                            <span className="text-orange-600 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5" /> Dữ liệu không khớp
                            </span>
                        ) : (
                            <span className="text-green-600 flex items-center gap-2">
                                <Check className="w-5 h-5" /> Dữ liệu khớp hoàn toàn
                            </span>
                        )}
                    </DialogTitle>
                </DialogHeader>

                <div className="grid grid-cols-7 bg-gray-50 p-2 text-xs font-bold text-gray-500 border-b">
                    <div className="col-span-2 pl-4">TRƯỜNG DỮ LIỆU</div>
                    <div className="col-span-2">QUÉT ĐƯỢC (EXTERNAL)</div>
                    <div className="col-span-1 text-center">TRẠNG THÁI</div>
                    <div className="col-span-2">HỆ THỐNG (INTERNAL)</div>
                </div>

                <ScrollArea className="flex-1 p-0">
                    <div className="px-4">
                        {comparisonResults.map(renderRow)}
                    </div>
                    {extractedData.metadata && Object.keys(extractedData.metadata).length > 0 && (
                        <div className="mt-4 px-6 mb-4">
                            <p className="text-xs font-bold text-gray-500 mb-2 uppercase">Dữ liệu bổ sung (Metadata)</p>
                            <div className="bg-slate-50 rounded p-3 text-xs font-mono text-slate-600 whitespace-pre-wrap">
                                {JSON.stringify(extractedData.metadata, null, 2)}
                            </div>
                        </div>
                    )}
                </ScrollArea>

                <DialogFooter className="p-4 border-t bg-gray-50 sm:justify-between">
                    <Button variant="outline" onClick={onCancel}>
                        Quét lại / Hủy
                    </Button>
                    <div className="flex gap-2">
                        {isNewProduct ? (
                            <Button onClick={() => onConfirm(extractedData)}>
                                Lưu & In
                            </Button>
                        ) : (
                            <>
                                {hasMismatch && (
                                    <Button
                                        variant="outline"
                                        className="border-orange-500 text-orange-600 hover:bg-orange-50"
                                        onClick={() => onConfirm({ ...systemProduct, ...extractedData, id: systemProduct!.id })}
                                    >
                                        Cập nhật từ Scan
                                    </Button>
                                )}
                                <Button
                                    className={hasMismatch ? "bg-gray-600" : "bg-green-600 hover:bg-green-700"}
                                    onClick={() => onConfirm(systemProduct)} // Keep System
                                >
                                    {hasMismatch ? 'Giữ dữ liệu cũ' : 'Xác nhận'}
                                </Button>
                            </>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
