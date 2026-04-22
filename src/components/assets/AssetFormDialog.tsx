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
import { Check, ChevronsUpDown, Calendar, User, Package, Save, X, Plus, Edit, RefreshCw, Monitor, Smartphone, Cpu, Globe, Wifi, Info, ShieldCheck, Disc, Layers, Hash, QrCode, Building2, MapPin, CircleDollarSign, Link, Database, HardDrive, Trash2, AlertTriangle, FileText, Gavel } from "lucide-react";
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
  departments?: any[];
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
  saving,
  departments = []
}: AssetFormDialogProps) => {
  const [openEmployeeCombobox, setOpenEmployeeCombobox] = React.useState(false);
  const [openDepartmentCombobox, setOpenDepartmentCombobox] = React.useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[1100px] max-h-[90vh] overflow-y-auto p-0 border-none shadow-2xl">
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
              <TabsList className="flex w-full mb-6 bg-slate-100/50 p-1 rounded-xl overflow-x-auto">
                <TabsTrigger value="basic" className="flex-1 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">📋 Cơ bản</TabsTrigger>
                
                {(['IT', 'COMPUTER', 'SERVER', 'MOBILE', 'PRINTER', 'CAMERA', 'MEETING_EQUIPMENT'].includes(formData.category)) && (
                  <TabsTrigger value="spec" className="flex-1 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">💻 Kỹ thuật</TabsTrigger>
                )}

                {formData.category === 'SOFTWARE' && (
                  <TabsTrigger value="software" className="flex-1 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">💿 Phần mềm</TabsTrigger>
                )}

                <TabsTrigger value="purchase" className="flex-1 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">💰 Mua sắm</TabsTrigger>
                
                {formData.category === 'MOBILE' && (
                  <TabsTrigger value="network" className="flex-1 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">🌐 Mạng/SIM</TabsTrigger>
                )}
                
                <TabsTrigger value="other" className="flex-1 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">⚙️ Khác</TabsTrigger>
                
                {editingAsset && (
                  <TabsTrigger value="liquidation" className="flex-1 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm text-red-600 data-[state=active]:text-red-700">⚖️ Thanh lý</TabsTrigger>
                )}
              </TabsList>

              <TabsContent value="basic" className="space-y-6 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Package className="w-4 h-4 text-slate-400 shrink-0" /> Tên tài sản <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      placeholder="VD: MacBook Pro 14 M3..."
                      value={formData.asset_name}
                      onChange={(e) => setFormData({ ...formData, asset_name: e.target.value })}
                      required
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Hash className="w-4 h-4 text-slate-400 shrink-0" /> Mã tài sản (Hệ thống) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      placeholder="VD: LAP-001..."
                      value={formData.asset_code}
                      onChange={(e) => setFormData({ ...formData, asset_code: e.target.value })}
                      required
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-sm font-bold flex items-center gap-2 text-blue-700 min-h-[1.5rem]">
                      <QrCode className="w-4 h-4 text-blue-400 shrink-0" /> Mã tài sản (Tem dán)
                    </Label>
                    <Input
                      placeholder="Tự động hoặc nhập tay..."
                      value={formData.label_asset_code}
                      onChange={(e) => setFormData({ ...formData, label_asset_code: e.target.value })}
                      className="h-10 rounded-lg border-blue-200 bg-blue-50/50 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Layers className="w-4 h-4 text-slate-400 shrink-0" /> Loại tài sản <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value })}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white shadow-sm">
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
                  <div className="flex flex-col lg:col-span-1 gap-1.5">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Building2 className="w-4 h-4 text-slate-400 shrink-0" /> Bộ phận sử dụng
                    </Label>
                    <div className="flex gap-2">
                        <Popover open={openDepartmentCombobox} onOpenChange={setOpenDepartmentCombobox}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={openDepartmentCombobox}
                              className="flex-grow justify-between h-10 rounded-lg border-slate-200 text-left font-normal bg-white"
                            >
                              <span className="truncate">
                                {formData.department || "Chọn bộ phận..."}
                              </span>
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-full sm:w-[400px] p-0 rounded-xl border-slate-200 shadow-2xl z-[9999]" align="start">
                            <Command className="rounded-xl">
                              <CommandInput placeholder="Tìm bộ phận..." className="h-10" />
                              <CommandList className="max-h-[300px]">
                                <CommandEmpty>Không tìm thấy bộ phận.</CommandEmpty>
                                <CommandGroup>
                                  {departments.map((dept) => (
                                    <CommandItem
                                      key={dept.id || dept.name}
                                      value={`${dept.name} ${dept.code || ''}`}
                                      onSelect={() => {
                                        setFormData({ 
                                          ...formData, 
                                          department: dept.name,
                                          department_code: dept.code || ''
                                        });
                                        setOpenDepartmentCombobox(false);
                                      }}
                                      className="py-2.5 cursor-pointer"
                                    >
                                      <Check className={cn("mr-2 h-4 w-4", formData.department === dept.name ? "opacity-100" : "opacity-0")} />
                                      <div className="flex flex-col">
                                        <span className="font-semibold text-sm">{dept.name}</span>
                                        {dept.code && <span className="text-[10px] text-slate-400 font-mono tracking-wider">Mã: {dept.code}</span>}
                                      </div>
                                    </CommandItem>
                                  ))}
                                  <CommandItem
                                    className="border-t border-slate-100 mt-1 pt-3 text-blue-600 font-bold justify-center"
                                    onSelect={() => {
                                      // Logic to add new might be too complex here, 
                                      // but we allow manual override via Input if needed
                                      setOpenDepartmentCombobox(false);
                                    }}
                                  >
                                    <Plus className="w-3 h-3 mr-2" /> Thêm bộ phận mới (Trong Danh mục)
                                  </CommandItem>
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>

                        <Input
                          placeholder="Mã"
                          value={formData.department_code || ''}
                          onChange={(e) => setFormData({ ...formData, department_code: e.target.value.toUpperCase() })}
                          className="w-20 h-10 rounded-lg border-blue-100 bg-blue-50/20 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all font-bold text-center text-xs"
                          title="Mã viết tắt bộ phận (hiển thị trên tem)"
                        />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" /> Vị trí
                    </Label>
                    <Input
                      placeholder="VD: Tầng 3, Phòng họp A..."
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                    <User className="w-4 h-4 text-slate-400 shrink-0" /> Người sử dụng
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

              <TabsContent value="spec" className="space-y-5 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Building2 className="w-4 h-4 text-slate-400 shrink-0" /> Hãng sản xuất
                    </Label>
                    <Input
                      placeholder="VD: Apple, Dell, HP..."
                      value={formData.manufacturer || ''}
                      onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Package className="w-4 h-4 text-slate-400 shrink-0" /> Model / Đời máy
                    </Label>
                    <Input
                      placeholder="VD: MacBook Pro 2023..."
                      value={formData.model || ''}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Cpu className="w-4 h-4 text-slate-400 shrink-0" /> Bộ vi xử lý (CPU)
                    </Label>
                    <Input
                      placeholder="VD: Apple M3 Max..."
                      value={formData.cpu || ''}
                      onChange={(e) => setFormData({ ...formData, cpu: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Database className="w-4 h-4 text-slate-400 shrink-0" /> Dung lượng RAM
                    </Label>
                    <Input
                      placeholder="VD: 16GB, 32GB..."
                      value={formData.ram || ''}
                      onChange={(e) => setFormData({ ...formData, ram: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <HardDrive className="w-4 h-4 text-slate-400 shrink-0" /> Ổ cứng (Storage)
                    </Label>
                    <Input
                      placeholder="VD: 512GB SSD..."
                      value={formData.storage || ''}
                      onChange={(e) => setFormData({ ...formData, storage: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Monitor className="w-4 h-4 text-slate-400 shrink-0" /> Card đồ họa (GPU)
                    </Label>
                    <Input
                      placeholder="VD: RTX 4060..."
                      value={formData.gpu || ''}
                      onChange={(e) => setFormData({ ...formData, gpu: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Disc className="w-4 h-4 text-slate-400 shrink-0" /> Hệ điều hành
                    </Label>
                    <Input
                      placeholder="VD: Windows, macOS..."
                      value={formData.os || ''}
                      onChange={(e) => setFormData({ ...formData, os: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Info className="w-4 h-4 text-slate-400 shrink-0" /> Phiên bản OS
                    </Label>
                    <Input
                      placeholder="VD: 11 Pro, Sonoma 14..."
                      value={formData.os_version || ''}
                      onChange={(e) => setFormData({ ...formData, os_version: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="software" className="space-y-5 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" /> Mã bản quyền (License Key)
                    </Label>
                    <Input
                      placeholder="VD: XXXX-YYYY-ZZZZ..."
                      value={formData.software_license_id || ''}
                      onChange={(e) => setFormData({ ...formData, software_license_id: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      <Layers className="w-4 h-4 text-slate-400" /> Số lượng Seat / User
                    </Label>
                    <Input
                      type="number"
                      placeholder="1"
                      value={formData.seat_count || 1}
                      onChange={(e) => setFormData({ ...formData, seat_count: Number(e.target.value) })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">Nhà cung cấp phần mềm</Label>
                    <Input
                      placeholder="VD: Microsoft, Adobe..."
                      value={formData.vendor_name || ''}
                      onChange={(e) => setFormData({ ...formData, vendor_name: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">Loại hình cấp phép</Label>
                    <Select
                      value={formData.licensing_type || 'SUBSCRIPTION'}
                      onValueChange={(value) => setFormData({ ...formData, licensing_type: value })}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                        <SelectItem value="SUBSCRIPTION">Thuê bao (Subscription)</SelectItem>
                        <SelectItem value="PERPETUAL">Vĩnh viễn (Perpetual)</SelectItem>
                        <SelectItem value="OPEN_SOURCE">Mã nguồn mở</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">Chu kỳ thanh toán</Label>
                    <Select
                      value={formData.billing_cycle || 'YEARLY'}
                      onValueChange={(value) => setFormData({ ...formData, billing_cycle: value })}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                        <SelectItem value="MONTHLY">Hàng tháng</SelectItem>
                        <SelectItem value="YEARLY">Hàng năm</SelectItem>
                        <SelectItem value="ONCE">Một lần</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">Ngày gia hạn tiếp theo</Label>
                    <Input
                      type="date"
                      value={formData.subscription_renew_date || ''}
                      onChange={(e) => setFormData({ ...formData, subscription_renew_date: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="purchase" className="space-y-5 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" /> Ngày mua
                    </Label>
                    <Input
                      type="date"
                      value={formData.purchase_date}
                      onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <CircleDollarSign className="w-4 h-4 text-slate-400 shrink-0" /> Giá mua (VNĐ)
                    </Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={formData.purchase_price}
                      onChange={(e) => setFormData({ ...formData, purchase_price: Number(e.target.value) })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" /> Hạn bảo hành
                    </Label>
                    <Input
                      type="date"
                      value={formData.warranty_end_date}
                      onChange={(e) => setFormData({ ...formData, warranty_end_date: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Building2 className="w-4 h-4 text-slate-400 shrink-0" /> Nhà cung cấp
                    </Label>
                    <Input
                      placeholder="VD: Phong Vũ, FPT..."
                      value={formData.supplier}
                      onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                      className="h-10 rounded-lg border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Link className="w-4 h-4 text-slate-400 shrink-0" /> Liên kết Ngân sách (Budget Item)
                    </Label>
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

              <TabsContent value="network" className="space-y-5 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      <Globe className="w-4 h-4 text-slate-400" /> Hostname
                    </Label>
                    <Input
                      placeholder="VD: LAPTOP-IT-01..."
                      value={formData.hostname || ''}
                      onChange={(e) => setFormData({ ...formData, hostname: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      <Wifi className="w-4 h-4 text-slate-400" /> Địa chỉ IP
                    </Label>
                    <Input
                      placeholder="VD: 192.168.1.15..."
                      value={formData.ip_address || ''}
                      onChange={(e) => setFormData({ ...formData, ip_address: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">Địa chỉ MAC</Label>
                    <Input
                      placeholder="VD: AA:BB:CC:DD:EE:FF..."
                      value={formData.mac_address || ''}
                      onChange={(e) => setFormData({ ...formData, mac_address: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-slate-400" /> Số điện thoại / SIM
                    </Label>
                    <Input
                      placeholder="VD: 090xxxxxxx..."
                      value={formData.phone_number || ''}
                      onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">IMEI / Serial SIM</Label>
                    <Input
                      placeholder="VD: 861234..."
                      value={formData.imei || ''}
                      onChange={(e) => setFormData({ ...formData, imei: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">Nhà mạng</Label>
                    <Input
                      placeholder="VD: Viettel, Mobifone..."
                      value={formData.carrier || ''}
                      onChange={(e) => setFormData({ ...formData, carrier: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">Gói cước dữ liệu</Label>
                    <Input
                      placeholder="VD: V120, 4G Unlimited..."
                      value={formData.data_plan || ''}
                      onChange={(e) => setFormData({ ...formData, data_plan: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="other" className="space-y-5 animate-in fade-in-50 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <RefreshCw className="w-4 h-4 text-slate-400 shrink-0" /> Trạng thái <span className="text-red-500">*</span>
                    </Label>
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
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Info className="w-4 h-4 text-slate-400 shrink-0" /> Tình trạng <span className="text-red-500">*</span>
                    </Label>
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
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Layers className="w-4 h-4 text-slate-400 shrink-0" /> Số lượng (mặc định 1)
                    </Label>
                    <Input
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Hash className="w-4 h-4 text-slate-400 shrink-0" /> Số Serial / IMEI
                    </Label>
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

              <TabsContent value="liquidation" className="space-y-6 animate-in fade-in-50 duration-300">
                <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-start gap-3 mb-4">
                  <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-red-800">Lưu ý quan trọng về Thanh lý</h4>
                    <p className="text-xs text-red-700 leading-relaxed mt-1">
                      Việc chuyển trạng thái sang <strong>Đã thanh lý</strong> đồng nghĩa với việc tài sản này không còn thuộc quyền quản lý hiện tại của công ty và sẽ được hạch toán giảm tài sản. Hành động này thường đi kèm với Biên bản thanh lý cho phòng kế toán.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" /> Ngày thanh lý
                    </Label>
                    <Input
                      type="date"
                      value={formData.disposal_date || ''}
                      onChange={(e) => setFormData({ ...formData, disposal_date: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <CircleDollarSign className="w-4 h-4 text-slate-400 shrink-0" /> Giá thu hồi (VNĐ)
                    </Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={formData.disposal_price || 0}
                      onChange={(e) => setFormData({ ...formData, disposal_price: Number(e.target.value) })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <User className="w-4 h-4 text-slate-400 shrink-0" /> Người/Đơn vị nhận
                    </Label>
                    <Input
                      placeholder="VD: Công ty phế liệu, Nhân viên mua lại..."
                      value={formData.disposal_recipient || ''}
                      onChange={(e) => setFormData({ ...formData, disposal_recipient: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <Gavel className="w-4 h-4 text-slate-400 shrink-0" /> Hình thức thanh lý
                    </Label>
                    <Select
                      value={formData.disposal_method || 'SOLD'}
                      onValueChange={(value) => setFormData({ ...formData, disposal_method: value })}
                    >
                      <SelectTrigger className="h-10 rounded-lg border-slate-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                        <SelectItem value="SOLD">Bán thanh lý</SelectItem>
                        <SelectItem value="SCRAP">Bán phế liệu / Hủy bỏ</SelectItem>
                        <SelectItem value="DONATED">Tặng / Quyên góp</SelectItem>
                        <SelectItem value="LOST">Mất mát / Thất lạc</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label className="text-sm font-bold flex items-center gap-2 text-slate-700 min-h-[1.5rem]">
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" /> Lý do chi tiết
                    </Label>
                    <Input
                      placeholder="VD: Máy hỏng mainboard, chi phí sửa chữa quá cao..."
                      value={formData.disposal_reason || ''}
                      onChange={(e) => setFormData({ ...formData, disposal_reason: e.target.value })}
                      className="h-10 rounded-lg border-slate-200"
                    />
                  </div>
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
