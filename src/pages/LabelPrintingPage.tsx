
import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LabelTemplateBuilder } from "@/components/printing/LabelTemplateBuilder";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, Printer, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function LabelPrintingPage() {
    const [activeTab, setActiveTab] = useState("queue");
    const { toast } = useToast();
    const [queue, setQueue] = useState<any[]>([]);

    // Manual Entry State
    const [manualEntry, setManualEntry] = useState({
        product_code: '',
        product_name: '',
        lot_no: '',
        print_qty: 1,
        production_date: '',
        expiry_date: ''
    });

    const loadQueue = async () => {
        // setLoading(true);
        const { data, error } = await supabase
            .from('print_label_queue')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error loading queue', error);
            // Don't show toast on 404/missing table if we know it might not exist yet
        } else {
            setQueue(data || []);
        }
        // setLoading(false);
    };

    useEffect(() => {
        loadQueue();
        // Subscribe to changes? For now just load on mount
    }, []);

    const handleAddToQueue = async () => {
        try {
            const { error } = await supabase.from('print_label_queue').insert([{
                ...manualEntry,
                status: 'PENDING'
            }]);

            if (error) throw error;

            toast({ title: "Added to queue" });
            setManualEntry({
                product_code: '',
                product_name: '',
                lot_no: '',
                print_qty: 1,
                production_date: '',
                expiry_date: ''
            });
            loadQueue();
        } catch (e: any) {
            toast({ title: "Error", description: e.message, variant: "destructive" });
        }
    };

    const setStatus = async (id: string, status: string) => {
        await supabase.from('print_label_queue').update({ status }).eq('id', id);
        loadQueue();
    };

    const deleteItem = async (id: string) => {
        await supabase.from('print_label_queue').delete().eq('id', id);
        loadQueue();
    };

    return (
        <div className="container mx-auto py-8">
            <h1 className="text-3xl font-bold mb-6">QR Label Printing</h1>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="mb-4">
                    <TabsTrigger value="queue">Print Queue</TabsTrigger>
                    <TabsTrigger value="manual">Manual Entry</TabsTrigger>
                    <TabsTrigger value="template">Template Builder</TabsTrigger>
                </TabsList>

                <TabsContent value="queue">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Current Print Jobs</CardTitle>
                            <Button onClick={loadQueue} variant="outline" size="sm">Refresh</Button>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Product</TableHead>
                                        <TableHead>Lot</TableHead>
                                        <TableHead>Qty</TableHead>
                                        <TableHead>Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {queue.length === 0 && <TableRow><TableCell colSpan={5} className="text-center">Queue is empty</TableCell></TableRow>}
                                    {queue.map(item => (
                                        <TableRow key={item.id}>
                                            <TableCell>{item.status}</TableCell>
                                            <TableCell>
                                                <div className="font-medium">{item.product_name}</div>
                                                <div className="text-xs text-gray-500">{item.product_code}</div>
                                            </TableCell>
                                            <TableCell>{item.lot_no}</TableCell>
                                            <TableCell>{item.print_qty}</TableCell>
                                            <TableCell className="flex gap-2">
                                                <Button size="sm" onClick={() => setStatus(item.id, 'PRINTED')}>
                                                    <Printer className="w-4 h-4 mr-1" /> Print
                                                </Button>
                                                <Button size="sm" variant="destructive" onClick={() => deleteItem(item.id)}>
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="manual">
                    <Card className="max-w-2xl">
                        <CardHeader>
                            <CardTitle>Add Individual Item</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Product Code</Label>
                                    <Input value={manualEntry.product_code} onChange={e => setManualEntry({ ...manualEntry, product_code: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Lot No</Label>
                                    <Input value={manualEntry.lot_no} onChange={e => setManualEntry({ ...manualEntry, lot_no: e.target.value })} />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Product Name</Label>
                                <Input value={manualEntry.product_name} onChange={e => setManualEntry({ ...manualEntry, product_name: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Production Date</Label>
                                    <Input type="date" value={manualEntry.production_date} onChange={e => setManualEntry({ ...manualEntry, production_date: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Expiry Date</Label>
                                    <Input type="date" value={manualEntry.expiry_date} onChange={e => setManualEntry({ ...manualEntry, expiry_date: e.target.value })} />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Quantity</Label>
                                <Input type="number" value={manualEntry.print_qty} onChange={e => setManualEntry({ ...manualEntry, print_qty: Number(e.target.value) })} />
                            </div>
                            <Button onClick={handleAddToQueue} className="w-full">
                                <Plus className="w-4 h-4 mr-2" /> Add to Queue
                            </Button>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="template">
                    <LabelTemplateBuilder />
                </TabsContent>
            </Tabs>
        </div>
    );
}
