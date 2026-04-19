import * as React from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Check, ChevronsUpDown, Calendar, User, Package, Save, X, Plus, Edit, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface AssetFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  editingAsset: any | null;
  formData: any;
  setFormData: (data: any) => void;
  employees: any[];
  budgetItems: any[];
  categoryOptions: any[];
  statusOptions: any[];
  conditionOptions: any[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  saving: boolean;
}

export const AssetFormDialog = ({
  isOpen,
  onOpenChange,
  editingAsset,
  formData,
  setFormData,
  employees,
  budgetItems,
  categoryOptions,
  statusOptions,
  conditionOptions,
  onClose,
  onSubmit,
  saving
}: AssetFormDialogProps) => {
  const [openEmployeeCombobox, setOpenEmployeeCombobox] = React.useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[750px] max-h-[90vh] overflow-y-auto p-0 border-none shadow-2xl">
        <form onSubmit={onSubmit}>
          <DialogHeader className="p-6 pb-2 bg-gradient-to-b from-slate-50 to-white">
            <div className="flex items-center gap-3 mb-1">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center",
                editingAsset ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600"
              )}>
                {editingAsset ? <Edit className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              </div>
              <div>
                <DialogTitle className="text-xl font-bold tracking-tight">
                  {editingAsset ? 'Chỉnh sửa tài sản' : 'Thêm tài sản mới'}
                </DialogTitle>
                <DialogDescription>
                  {editingAsset ? 'Cập nhật thông tin chi tiết cho tài sản hiện có' : 'Nhập thông tin để thêm tài sản mới vào hệ thống'}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6 pt-2">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-6 bg-slate-100/50 p-1 rounded-xl">
                <TabsTrigger value="basic" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">📋 Thông tin cơ bản</TabsTrigger>
                <TabsTrigger value="purchase" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">💰 Mua sắm & Bảo hành</TabsTrigger>
                <TabsTrigger value="other" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">⚙️ Khác</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-5 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      <Package className="w-4 h-4 text-slate-400" /> Tên tài sản <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      placeholder="VD: MacBook Pro 14 M3..."
                      value={formData.asset_name}
                      onChange={(e) => setFormData({ ...formData, asset_name: e.target.value })}
                      required
                      className="h-10 rounded-lg border-slate-200 focus:border-blue-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Mã tài sản (Hệ thống) <span className="text-red-500">*</span></Label>
                    <Input
                      placeholder="VD: LAP-001..."
                      value={formData.asset_code}
                      onChange={(e) => setFormData({ ...formData, asset_code: e.target.value })}
                      required
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-blue-600 font-bold">Mã tài sản (Tem dán)</Label>
                    <Input
                      placeholder="Tự động hoặc nhập tay..."
                      value={formData.label_asset_code}
                      onChange={(e) => setFormData({ ...formData, label_asset_code: e.target.value })}
                      className="h-10 rounded-lg border-blue-200 bg-blue-50/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Loại tài sản <span className="text-red-500">*</span></Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value })}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200">
                        <SelectValue placeholder="Chọn loại" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                        {categoryOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value} className="py-2">
                            <span className="flex items-center gap-2">
                              <span>{opt.icon}</span>
                              <span>{opt.label}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Bộ phận sử dụng</Label>
                    <Input
                      placeholder="VD: IT, Marketing..."
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Vị trí</Label>
                    <Input
                      placeholder="VD: Tầng 3, Phòng họp A..."
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-semibold flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-400" /> Người sử dụng
                  </Label>
                  <Popover open={openEmployeeCombobox} onOpenChange={setOpenEmployeeCombobox}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openEmployeeCombobox}
                        className="w-full justify-between h-10 rounded-lg border-slate-200 text-left font-normal"
                      >
                        {formData.employee_id
                          ? employees.find((emp) => emp.id === formData.employee_id)?.full_name
                          : "Chọn nhân viên..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0 sm:w-[500px] rounded-xl border-slate-200 shadow-2xl z-[9999]">
                      <Command className="rounded-xl">
                        <CommandInput placeholder="Tìm nhân viên..." className="h-11" />
                        <CommandList className="max-h-[300px]">
                          <CommandEmpty>Không tìm thấy nhân viên.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="none"
                              onSelect={() => {
                                setFormData({ ...formData, employee_id: '' });
                                setOpenEmployeeCombobox(false);
                              }}
                              className="py-3"
                            >
                              <Check className={cn("mr-2 h-4 w-4", !formData.employee_id ? "opacity-100" : "opacity-0")} />
                              Không có (Trong kho)
                            </CommandItem>
                            {employees.map((emp) => (
                              <CommandItem
                                key={emp.id}
                                value={`${emp.full_name} ${emp.employee_code}`}
                                onSelect={() => {
                                  setFormData({ ...formData, employee_id: emp.id });
                                  setOpenEmployeeCombobox(false);
                                }}
                                className="py-3"
                              >
                                <Check className={cn("mr-2 h-4 w-4", formData.employee_id === emp.id ? "opacity-100" : "opacity-0")} />
                                <div className="flex flex-col">
                                  <span className="font-medium text-slate-900">{emp.full_name}</span>
                                  <span className="text-xs text-slate-500">{emp.employee_code} - {emp.department}</span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </TabsContent>

              <TabsContent value="purchase" className="space-y-5 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" /> Ngày mua
                    </Label>
                    <Input
                      type="date"
                      value={formData.purchase_date}
                      onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      💰 Giá mua (VNĐ)
                    </Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={formData.purchase_price}
                      onChange={(e) => setFormData({ ...formData, purchase_price: Number(e.target.value) })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      🏥 Ngày hết hạn bảo hành
                    </Label>
                    <Input
                      type="date"
                      value={formData.warranty_end_date}
                      onChange={(e) => setFormData({ ...formData, warranty_end_date: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      🏢 Nhà cung cấp
                    </Label>
                    <Input
                      placeholder="VD: Phong Vũ, FPT..."
                      value={formData.supplier}
                      onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label className="text-sm font-semibold">Liên kết Ngân sách (Budget Item)</Label>
                    <Select
                      value={formData.budget_item_id || 'none'}
                      onValueChange={(value) => setFormData({ ...formData, budget_item_id: value === 'none' ? null : value })}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200">
                        <SelectValue placeholder="Chọn khoản ngân sách" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-200 shadow-xl max-h-[300px]">
                        <SelectItem value="none">Không liên kết</SelectItem>
                        {budgetItems.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            <div className="flex flex-col">
                              <span className="font-medium">{item.name}</span>
                              <span className="text-[10px] text-muted-foreground">{item.code} | {item.year} | {Number(item.amount).toLocaleString()} VNĐ</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[10px] text-zinc-500 italic">Liên kết này để theo dõi tiến độ chi tiêu thực tế so với ngân sách đã duyệt.</p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="other" className="space-y-5 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Trạng thái <span className="text-red-500">*</span></Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value: any) => setFormData({ ...formData, status: value })}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200">
                        <SelectValue placeholder="Chọn trạng thái" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                        {statusOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value} className="py-2">
                            <span className="flex items-center gap-2">
                              <span>{opt.icon}</span>
                              <Badge variant="outline" className={cn("text-[10px]", opt.color)}>{opt.label}</Badge>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Tình trạng <span className="text-red-500">*</span></Label>
                    <Select
                      value={formData.condition}
                      onValueChange={(value: any) => setFormData({ ...formData, condition: value })}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200">
                        <SelectValue placeholder="Chọn tình trạng" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                        {conditionOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value} className="py-2">
                            <span className="flex items-center gap-2">
                              <span>{opt.icon}</span>
                              <Badge variant="outline" className={cn("text-[10px]", opt.color)}>{opt.label}</Badge>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Số lượng (mặc định 1)</Label>
                    <Input
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Số Serial / IMEI</Label>
                    <Input
                      placeholder="VD: SN123456789..."
                      value={formData.serial_number}
                      onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Ghi chú</Label>
                  <Textarea
                    placeholder="Thông tin bổ sung về tài sản..."
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="min-h-[100px] rounded-xl border-slate-200 resize-none"
                  />
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <DialogFooter className="p-6 pt-2 bg-slate-50 border-t border-slate-100 flex-col sm:flex-row gap-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto rounded-xl hover:bg-slate-100 transition-all border-slate-200 text-slate-600 font-semibold"
            >
              <X className="w-4 h-4 mr-2" /> Hủy bỏ
            </Button>
            <Button 
              type="submit" 
              disabled={saving}
              className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto rounded-xl bg-slate-900 hover:bg-slate-800 transition-all shadow-md shadow-slate-200 font-bold"
            >
              {saving ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {editingAsset ? 'Cập nhật tài sản' : 'Lưu tài sản'}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
