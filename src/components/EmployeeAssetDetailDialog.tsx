import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, Laptop, Key, Inbox } from 'lucide-react';
import { format } from 'date-fns';

interface EmployeeAssetDetailDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employee: any;
}

export function EmployeeAssetDetailDialog({ open, onOpenChange, employee }: EmployeeAssetDetailDialogProps) {
    const [loading, setLoading] = useState(false);
    const [hardware, setHardware] = useState<any[]>([]);
    const [resources, setResources] = useState<any[]>([]);

    useEffect(() => {
        if (open && employee) {
            loadData();
        }
    }, [open, employee]);

    const loadData = async () => {
        try {
            setLoading(true);

            // Load hardware from user_resources
            const { data: assignmentsData, error: assignmentsError } = await supabase
                .from('user_resources')
                .select(`*`)
                .eq('employee_id', employee.id)
                .eq('status', 'ACTIVE')
                .eq('resource_type', 'HARDWARE_DEVICE');

            if (assignmentsError) {
                console.error('Error fetching assignments:', assignmentsError);
            } else {
                setHardware(assignmentsData || []);
            }

            // Load digital resources from user_resources
            const { data: resourcesData, error: resourcesError } = await supabase
                .from('user_resources')
                .select('*')
                .eq('employee_id', employee.id)
                .neq('resource_type', 'HARDWARE_DEVICE')
                .eq('status', 'ACTIVE');

            if (resourcesError) {
                console.error('Error fetching resources:', resourcesError);
            } else {
                setResources(resourcesData || []);
            }

        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (!employee) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col p-0">
                <DialogHeader className="p-6 pb-4 border-b">
                    <DialogTitle className="text-xl flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {employee.full_name?.charAt(0) || 'U'}
                        </div>
                        <div>
                            <div className="font-bold">{employee.full_name}</div>
                            <div className="text-sm font-normal text-muted-foreground mt-1">
                                {employee.position} · {employee.department}
                            </div>
                        </div>
                    </DialogTitle>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-6 bg-muted/10">
                    <Tabs defaultValue="hardware" className="w-full h-full flex flex-col">
                        <TabsList className="grid w-full grid-cols-2 mb-4">
                            <TabsTrigger value="hardware" className="flex gap-2">
                                <Laptop className="w-4 h-4" /> Phần cứng ({hardware.length})
                            </TabsTrigger>
                            <TabsTrigger value="resources" className="flex gap-2">
                                <Key className="w-4 h-4" /> Tài khoản/Phần mềm ({resources.length})
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="hardware" className="flex-1 mt-0">
                            {loading ? (
                                <div className="py-10 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></div>
                            ) : hardware.length === 0 ? (
                                <div className="py-12 flex flex-col items-center justify-center text-muted-foreground bg-background rounded-lg border border-dashed">
                                    <Inbox className="w-10 h-10 mb-2 opacity-20" />
                                    <p>Nhân viên chưa được cấp phát phần cứng nào.</p>
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {hardware.map((item) => (
                                        <div key={item.id} className="bg-background border rounded-lg p-4 flex gap-4 items-center">
                                            <div className="w-12 h-12 rounded bg-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                                                <Laptop className="w-6 h-6" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="font-semibold">{item.resource_name || 'Không rõ'}</div>
                                                <div className="text-sm text-muted-foreground font-mono mt-1">
                                                    Serial: {item.device_serial || 'N/A'}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <Badge variant="outline" className="mb-2">Ngày cấp: {item.allocated_date ? format(new Date(item.allocated_date), 'dd/MM/yyyy') : '-'}</Badge>
                                                <div className="text-xs text-muted-foreground">{item.notes}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="resources" className="flex-1 mt-0">
                            {loading ? (
                                <div className="py-10 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></div>
                            ) : resources.length === 0 ? (
                                <div className="py-12 flex flex-col items-center justify-center text-muted-foreground bg-background rounded-lg border border-dashed">
                                    <Inbox className="w-10 h-10 mb-2 opacity-20" />
                                    <p>Nhân viên chưa được cấp tài khoản/phần mềm nào.</p>
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {resources.map((item) => (
                                        <div key={item.id} className="bg-background border rounded-lg p-4 flex gap-4 items-center">
                                            <div className="w-12 h-12 rounded bg-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0">
                                                <Key className="w-6 h-6" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="font-semibold flex items-center gap-2">
                                                    {item.resource_name}
                                                    <Badge variant="secondary" className="text-[10px]">{item.resource_type}</Badge>
                                                </div>
                                                <div className="text-sm text-muted-foreground mt-1">
                                                    {item.username || item.email_assigned || 'Không có tài khoản/email'}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <Badge variant="outline" className="mb-2">Cấp: {item.allocated_date ? format(new Date(item.allocated_date), 'dd/MM/yyyy') : '-'}</Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </DialogContent>
        </Dialog>
    );
}
