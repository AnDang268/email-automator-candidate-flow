
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { LabelPreview } from './LabelPreview';
// import { Printer } from "lucide-react"; // Unused

interface LabelTemplateConfig {
    width: number;
    height: number;
    showName: boolean;
    showCode: boolean;
    showDates: boolean;
    showVendor: boolean;
    qrFields: string[];
    fontSize: number;
}

const defaultConfig: LabelTemplateConfig = {
    width: 50,
    height: 30,
    showName: true,
    showCode: true,
    showDates: true,
    showVendor: false,
    qrFields: ['product_code', 'lot_no'],
    fontSize: 8
};

const sampleData = {
    product_code: 'PROD-001',
    product_name: 'Sample Product For Testing Label',
    lot_no: 'L12345',
    production_date: '2025-01-01',
    expiry_date: '2026-01-01',
    vendor_name: 'Vendor ABC'
};

const availableFields = [
    { id: 'product_code', label: 'Product Code' },
    { id: 'product_name', label: 'Product Name' },
    { id: 'lot_no', label: 'Lot No' },
    { id: 'production_date', label: 'Production Date' },
    { id: 'expiry_date', label: 'Expiry Date' },
    { id: 'vendor_name', label: 'Vendor' },
];

export const LabelTemplateBuilder = () => {
    const [config, setConfig] = useState<LabelTemplateConfig>(defaultConfig);

    // Load config from local storage
    useEffect(() => {
        const saved = localStorage.getItem('label_printer_config');
        if (saved) {
            try {
                setConfig(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to parse saved config");
            }
        }
    }, []);

    // Save config
    const handleSave = () => {
        localStorage.setItem('label_printer_config', JSON.stringify(config));
        alert('Template saved!');
    };

    const toggleQrField = (fieldId: string) => {
        setConfig(prev => {
            const newFields = prev.qrFields.includes(fieldId)
                ? prev.qrFields.filter(f => f !== fieldId)
                : [...prev.qrFields, fieldId];
            return { ...prev, qrFields: newFields };
        });
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Template Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Width (mm)</Label>
                            <Input
                                type="number"
                                value={config.width}
                                onChange={e => setConfig({ ...config, width: Number(e.target.value) })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Height (mm)</Label>
                            <Input
                                type="number"
                                value={config.height}
                                onChange={e => setConfig({ ...config, height: Number(e.target.value) })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Font Size (pt)</Label>
                        <Input
                            type="number"
                            value={config.fontSize}
                            onChange={e => setConfig({ ...config, fontSize: Number(e.target.value) })}
                        />
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                        <h3 className="font-semibold">Visible Fields</h3>
                        <div className="flex items-center space-x-2">
                            <Switch id="showName" checked={config.showName} onCheckedChange={c => setConfig({ ...config, showName: c })} />
                            <Label htmlFor="showName">Show Product Name</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch id="showCode" checked={config.showCode} onCheckedChange={c => setConfig({ ...config, showCode: c })} />
                            <Label htmlFor="showCode">Show Product Code</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch id="showDates" checked={config.showDates} onCheckedChange={c => setConfig({ ...config, showDates: c })} />
                            <Label htmlFor="showDates">Show Dates (MFG/EXP)</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch id="showVendor" checked={config.showVendor} onCheckedChange={c => setConfig({ ...config, showVendor: c })} />
                            <Label htmlFor="showVendor">Show Vendor</Label>
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                        <h3 className="font-semibold">QR Content Fields</h3>
                        <div className="grid grid-cols-2 gap-2">
                            {availableFields.map(field => (
                                <div key={field.id} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`qr-${field.id}`}
                                        checked={config.qrFields.includes(field.id)}
                                        onCheckedChange={() => toggleQrField(field.id)}
                                    />
                                    <Label htmlFor={`qr-${field.id}`}>{field.label}</Label>
                                </div>
                            ))}
                        </div>
                        <div className="text-xs text-gray-500">
                            Preview content: {config.qrFields.map(f => sampleData[f as keyof typeof sampleData]).join('|')}
                        </div>
                    </div>

                    <div className="pt-4 flex justify-between">
                        <Button variant="outline" onClick={handleSave}>Save Default</Button>
                        {/* <Button onClick={handlePrintTest}><Printer className="w-4 h-4 mr-2"/> Test Print</Button> */}
                    </div>
                </CardContent>
            </Card>

            <Card className="bg-gray-50">
                <CardHeader>
                    <CardTitle>Live Preview</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center p-8">
                    <div className="mb-4 text-sm text-gray-500">
                        Size: {config.width}mm x {config.height}mm
                    </div>
                    <div className="shadow-lg">
                        <LabelPreview
                            width={config.width}
                            height={config.height}
                            data={sampleData}
                            config={config}
                        />
                    </div>

                    <div className="mt-8 p-4 bg-yellow-50 text-yellow-800 text-sm rounded border border-yellow-200">
                        <p>Note: When printing, assume <strong>Margins: None</strong> in browser settings.</p>
                    </div>
                </CardContent>
            </Card>

            {/* Hidden print area for actual printing if we implement direct print */}
            <div className="hidden print:block fixed inset-0 bg-white z-[9999] p-0 m-0">
                {/* We would render list of labels here in print mode */}
            </div>
        </div>
    );
};
