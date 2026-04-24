import * as React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Command, 
  CommandEmpty, 
  CommandGroup, 
  CommandInput, 
  CommandItem, 
  CommandList 
} from "@/components/ui/command";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover";
import { ChevronsUpDown, Check, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";

interface ResourceDynamicFieldsProps {
  formData: any;
  setFormData: (fn: (prev: any) => any) => void;
  assets: any[];
  handleAssetSelect: (assetId: string) => void;
}

export const ResourceDynamicFields = ({
  formData,
  setFormData,
  assets,
  handleAssetSelect
}: ResourceDynamicFieldsProps) => {
  const AssetComboBox = ({ 
    selectedId, 
    onSelect, 
    options, 
    placeholder = "-- Chọn tài sản từ kho --",
    emptyText = "Không tìm thấy tài sản."
  }: { 
    selectedId: string, 
    onSelect: (id: string) => void, 
    options: any[],
    placeholder?: string,
    emptyText?: string
  }) => {
    const [open, setOpen] = React.useState(false);
    const selectedAsset = options.find(a => a.id === selectedId);

    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-medium border-slate-200 h-10 bg-white text-sm"
          >
            <div className="flex items-center gap-2 truncate">
              {selectedAsset ? (
                <span className="truncate">
                  📦 {selectedAsset.asset_name} ({selectedAsset.asset_code})
                </span>
              ) : (
                <span className="text-slate-400">{placeholder}</span>
              )}
            </div>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full min-w-[400px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Tìm theo tên hoặc mã tài sản..." className="h-9" />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="none"
                  onSelect={() => {
                    onSelect('');
                    setOpen(false);
                  }}
                >
                  <Check className={cn("mr-2 h-4 w-4", !selectedId ? "opacity-100" : "opacity-0")} />
                  -- Không liên kết kho --
                </CommandItem>
                {options.map((asset) => (
                  <CommandItem
                    key={asset.id}
                    value={asset.id + " " + asset.asset_name + " " + (asset.asset_code || "")}
                    onSelect={() => {
                      onSelect(asset.id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedId === asset.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold">{asset.asset_name}</span>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <span className="font-mono">{asset.asset_code}</span>
                        {asset.category?.toUpperCase() === 'SOFTWARE' ? (
                          <span>- Còn {(asset.quantity || 0) - (asset.quantity_allocated || 0)} seats</span>
                        ) : (
                          <span>- Sẵn sàng</span>
                        )}
                      </div>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  };

  switch (formData.resource_type) {
    case 'EMAIL_ACCOUNT':
      return (
        <div className="grid grid-cols-2 gap-4 border p-3 rounded-md bg-blue-50/50 mt-4">
          <div className="col-span-2 text-sm font-semibold text-blue-700 mb-1 flex items-center gap-2">
            <span className="text-lg">📧</span> Thông tin Tài khoản Email
          </div>
          <div>
            <Label htmlFor="email_registered">Email đăng ký (nếu khác)</Label>
            <Input
              id="email_registered"
              placeholder="it-admin@company.com"
              value={formData.registered_email || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, registered_email: e.target.value }))}
            />
          </div>
          <div className="col-span-2">
            <Label className="flex items-center gap-2 mb-1.5 opacity-80 text-blue-800 font-semibold">Liên kết với Gói License (từ Kho)</Label>
            <AssetComboBox 
              selectedId={formData.related_asset_id}
              onSelect={handleAssetSelect}
              options={assets.filter(a => a.category?.toUpperCase() === 'SOFTWARE')}
              placeholder="-- Cấp phát tự do (Không liên kết kho) --"
            />
            <p className="text-[10px] text-blue-600 mt-1 italic">
              * Ưu tiên chọn từ kho để tự động đồng bộ ngày hết hạn và chi phí.
            </p>
          </div>

          <div>
            <Label htmlFor="provider">Nhà cung cấp</Label>
            <Input
              id="provider"
              value={formData.vendor_name || ''}
              readOnly={!!formData.related_asset_id}
              placeholder="Google, Microsoft..."
              onChange={(e) => setFormData((prev: any) => ({ ...prev, vendor_name: e.target.value }))}
              className={formData.related_asset_id ? "bg-slate-100" : ""}
            />
          </div>
          
          <div className="col-span-2 border-t pt-2 mt-2">
            <div className="flex items-center space-x-2 mb-2">
              <input
                type="checkbox"
                id="mfa_enabled"
                className="h-4 w-4 rounded border-gray-300 text-primary"
                checked={formData.mfa_enabled}
                onChange={(e) => setFormData((prev: any) => ({ ...prev, mfa_enabled: e.target.checked }))}
              />
              <Label htmlFor="mfa_enabled" className="text-sm font-semibold">Bảo mật 2 lớp (2FA/MFA) đã bật</Label>
            </div>
            
            {formData.mfa_enabled && (
              <div className="grid grid-cols-2 gap-3 pl-6">
                <div>
                  <Label className="text-xs">Phương thức MFA</Label>
                  <select
                    title="MFA method"
                    className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                    value={formData.mfa_method || 'TOTP'}
                    onChange={(e) => setFormData((prev: any) => ({ ...prev, mfa_method: e.target.value }))}
                  >
                    <option value="TOTP">Authenticator App (TOTP)</option>
                    <option value="SMS">SMS / Phone call</option>
                    <option value="Hardware key">Hardware Key (Yubikey...)</option>
                    <option value="Recovery codes">Mã khôi phục</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Email/SĐT khôi phục</Label>
                  <Input
                    className="h-8 text-xs font-mono"
                    value={formData.recovery_contact || ''}
                    onChange={(e) => setFormData((prev: any) => ({ ...prev, recovery_contact: e.target.value }))}
                    placeholder="phone or email..."
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      );

    case 'VPN_ACCESS':
      return (
        <div className="grid grid-cols-2 gap-4 border p-3 rounded-md bg-orange-50/50 mt-4">
          <div className="col-span-2 text-sm font-semibold text-orange-700 mb-1 flex items-center gap-2">
            <span className="text-lg">🔒</span> Thông tin Truy cập VPN
          </div>
          <div className="col-span-2">
            <Label htmlFor="vpn_host">Server / Host IP</Label>
            <Input
              id="vpn_host"
              placeholder="vpn.company.com / 103.x.x.x"
              value={formData.access_url || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, access_url: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="vpn_protocol">Giao thức (Protocol)</Label>
            <select
              id="vpn_protocol"
              title="VPN protocol"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
              value={formData.details?.protocol || 'OpenVPN'}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, details: { ...prev.details, protocol: e.target.value } }))}
            >
              <option value="OpenVPN">OpenVPN</option>
              <option value="WireGuard">WireGuard</option>
              <option value="L2TP">L2TP/IPsec</option>
              <option value="FortiClient">FortiClient</option>
            </select>
          </div>
          <div>
            <Label htmlFor="vpn_ip">IP Whitelist / Range</Label>
            <Input
              id="vpn_ip"
              placeholder="192.168.1.0/24"
              value={formData.details?.ip_whitelist || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, details: { ...prev.details, ip_whitelist: e.target.value } }))}
            />
          </div>
          <div className="col-span-2">
            <Label htmlFor="vpn_config">Đường dẫn File Cấu hình / Cert</Label>
            <Input
              id="vpn_config"
              placeholder="config_it_admin.ovpn"
              className="font-mono text-xs"
              value={formData.details?.config_path || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, details: { ...prev.details, config_path: e.target.value } }))}
            />
          </div>

          <div className="col-span-2 border-t pt-2 mt-2">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="mfa_vpn"
                className="h-4 w-4 rounded border-gray-300 text-primary"
                checked={formData.mfa_enabled}
                onChange={(e) => setFormData((prev: any) => ({ ...prev, mfa_enabled: e.target.checked }))}
              />
              <Label htmlFor="mfa_vpn" className="text-sm font-semibold">Tài khoản có 2FA/MFA</Label>
            </div>
          </div>
        </div>
      );

    case 'SYSTEM_ACCESS':
    case 'CLOUD_SERVICE':
    case 'DATABASE_ACCESS':
      return (
        <div className="grid grid-cols-2 gap-4 border p-3 rounded-md bg-orange-50/50 mt-4">
          <div className="col-span-2 text-sm font-semibold text-orange-700 mb-1">
            Thông tin Truy cập Hệ thống
          </div>
          <div className="col-span-2">
            <Label htmlFor="access_url_sys">Link truy cập (URL)</Label>
            <Input
              id="access_url_sys"
              placeholder="https://..."
              value={formData.access_url || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, access_url: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="sys_username">Username / Account</Label>
            <Input
              id="sys_username"
              value={formData.username || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, username: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="password_sys">Password</Label>
            <Input
              id="password_sys"
              type="text"
              value={formData.password || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, password: e.target.value }))}
            />
          </div>
          <div className="col-span-2">
            <Label htmlFor="permissions_sys">Quyền hạn (Role)</Label>
            <Input
              id="permissions_sys"
              placeholder="Admin, Editor, Viewer..."
              value={formData.details?.role || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, details: { ...prev.details, role: e.target.value } }))}
            />
          </div>
        </div>
      );

    case 'SOFTWARE_LICENSE':
    case 'APPLICATION_ACCESS':
      return (
        <div className="grid grid-cols-2 gap-4 border p-3 rounded-md bg-green-50/50 mt-4">
          <div className="col-span-2 text-sm font-semibold text-green-700 mb-1 flex items-center gap-2">
            <span className="text-lg">🔑</span> Thông tin License / App
          </div>
          <div className="col-span-2">
            <Label className="flex items-center gap-2 mb-1.5 opacity-80 text-green-800 font-semibold">Liên kết với Bản quyền Phần mềm (từ Kho)</Label>
            <AssetComboBox 
              selectedId={formData.related_asset_id}
              onSelect={handleAssetSelect}
              options={assets.filter(a => a.category?.toUpperCase() === 'SOFTWARE')}
              placeholder="-- Cấp phát tự do (Không liên kết kho) --"
            />
          </div>
          
          <div className="col-span-2">
            <Label htmlFor="license_key">License Key / Serial / Code</Label>
            <Input
              id="license_key"
              className="font-mono bg-white"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              value={formData.license_key || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, license_key: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="sw_version">Phiên bản (Version)</Label>
            <Input
              id="sw_version"
              className="bg-white"
              value={formData.os_environment || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, os_environment: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="registered_email_sw">Email đăng ký / Login</Label>
            <Input
              id="registered_email_sw"
              className="bg-white"
              placeholder="admin@ktt.com"
              value={formData.registered_email || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, registered_email: e.target.value }))}
            />
          </div>
          <div className="col-span-2 border-t pt-2 mt-2">
            <div className="flex items-center space-x-2 mb-1">
              <input
                type="checkbox"
                id="mfa_enabled_sw"
                className="h-4 w-4 rounded border-gray-300 text-primary"
                checked={formData.mfa_enabled}
                onChange={(e) => setFormData((prev: any) => ({ ...prev, mfa_enabled: e.target.checked }))}
              />
              <Label htmlFor="mfa_enabled_sw" className="text-sm font-semibold">Tài khoản này có 2FA/MFA</Label>
            </div>
          </div>
        </div>
      );

    case 'HARDWARE_DEVICE':
      return (
        <div className="grid grid-cols-2 gap-4 border p-3 rounded-md bg-teal-50/50 mt-4">
          <div className="col-span-2 text-sm font-semibold text-teal-700 mb-1 flex items-center gap-2">
            <span className="text-lg">💻</span> Cấu hình & Vị trí thực tế
          </div>
          
          <div className="col-span-2">
            <Label className="text-blue-700 font-bold flex items-center gap-2 mb-1.5 line-clamp-1">
              <Monitor className="w-4 h-4" /> Liên kết với Thiết bị trong Kho (Asset)
            </Label>
            <AssetComboBox 
              selectedId={formData.related_asset_id}
              onSelect={handleAssetSelect}
              options={assets.filter(a => a.category?.toUpperCase() !== 'SOFTWARE')}
              placeholder="-- Không liên kết kho (Thiết bị ngoài/Cũ) --"
            />
            <p className="text-[10px] text-blue-600 mt-1 italic">
              * Chọn từ kho để tự động điền Tên thiết bị, Nhà cung cấp và Giá mua.
            </p>
          </div>

          <div>
            <Label htmlFor="os_environment">Thông số cấu hình / OS</Label>
            <Input
              id="os_environment"
              placeholder="Windows 11, Core i5, hoặc N/A..."
              value={formData.os_environment || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, details: { ...prev.details, os_environment: e.target.value } }))}
              className="bg-white border-teal-100"
            />
          </div>
          <div>
            <Label htmlFor="physical_location">Vị trí bàn giao / Chỗ làm việc</Label>
            <Input
              id="physical_location"
              placeholder="Văn phòng HCM, Phòng họp, Bàn làm việc số..."
              value={formData.physical_location || ''}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, physical_location: e.target.value }))}
              className="bg-white border-teal-100"
            />
          </div>
        </div>
      );

    default:
      return null;
  }
};
