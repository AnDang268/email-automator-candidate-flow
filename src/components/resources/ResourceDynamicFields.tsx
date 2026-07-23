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
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ChevronsUpDown, Check, Monitor, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

const EditableTitle = ({
  value,
  onChange,
  defaultText,
  className,
}: {
  value?: string;
  onChange: (val: string) => void;
  defaultText: string;
  className?: string;
}) => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = React.useState(false);
  const [localValue, setLocalValue] = React.useState(value || "");

  React.useEffect(() => {
    setLocalValue(value || "");
  }, [value]);

  const handleBlur = () => {
    setIsEditing(false);
    if (localValue !== value) {
      onChange(localValue);
    }
  };

  const displayValue = isEditing ? localValue : value || defaultText;

  return (
    <input
      type="text"
      className={cn(
        "bg-transparent border-none p-0 h-auto focus-visible:ring-0 transition-colors rounded px-1 -ml-1 w-full outline-none",
        !isEditing && "cursor-pointer hover:bg-slate-200/40",
        isEditing && "bg-white ring-1 ring-blue-400 shadow-sm",
        className,
      )}
      value={displayValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onFocus={() => setIsEditing(true)}
      onBlur={handleBlur}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        }
      }}
      title={t(
        "userResources.dynamicFields.editTitleTooltip",
        "Nhấp để sửa tiêu đề",
      )}
    />
  );
};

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
  handleAssetSelect,
}: ResourceDynamicFieldsProps) => {
  const { t } = useTranslation();

  const AssetComboBox = ({
    selectedId,
    onSelect,
    options,
    placeholder,
    emptyText,
  }: {
    selectedId: string;
    onSelect: (id: string) => void;
    options: any[];
    placeholder?: string;
    emptyText?: string;
  }) => {
    const [open, setOpen] = React.useState(false);
    const selectedAsset = options.find((a) => a.id === selectedId);

    const displayPlaceholder =
      placeholder ||
      t(
        "userResources.dynamicFields.selectAssetPlaceholder",
        "-- Chọn tài sản từ kho --",
      );
    const displayEmptyText =
      emptyText ||
      t("userResources.dynamicFields.noAssetFound", "Không tìm thấy tài sản.");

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
                  {t("userResources.dynamicFields.assetFormat", {
                    name: selectedAsset.asset_name,
                    code: selectedAsset.asset_code,
                  })}
                </span>
              ) : (
                <span className="text-slate-400">{displayPlaceholder}</span>
              )}
            </div>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full min-w-[400px] p-0" align="start">
          <Command>
            <CommandInput
              placeholder={t(
                "userResources.dynamicFields.selectAssetPlaceholder",
                "-- Chọn tài sản từ kho --",
              )}
              className="h-9"
            />
            <CommandList>
              <CommandEmpty>{displayEmptyText}</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="none"
                  onSelect={() => {
                    onSelect("");
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      !selectedId ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {t("userResources.dynamicFields.noInventoryLink")}
                </CommandItem>
                {options.map((asset) => (
                  <CommandItem
                    key={asset.id}
                    value={
                      asset.id +
                      " " +
                      asset.asset_name +
                      " " +
                      (asset.asset_code || "")
                    }
                    onSelect={() => {
                      onSelect(asset.id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedId === asset.id ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold">
                        {asset.asset_name}
                      </span>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <span className="font-mono">{asset.asset_code}</span>
                        {asset.category?.toUpperCase() === "SOFTWARE" ? (
                          <span>
                            {t("userResources.dynamicFields.seatsRemaining", {
                              count:
                                (asset.quantity || 0) -
                                (asset.quantity_allocated || 0),
                            })}
                          </span>
                        ) : (
                          <span>{t("userResources.dynamicFields.ready")}</span>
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
    case "EMAIL_ACCOUNT": {
      const items =
        formData.allocation_items?.length > 0
          ? formData.allocation_items
          : [
              {
                id: "default",
                resource_name: formData.resource_name || "",
                details: {
                  registered_email: formData.registered_email || "",
                  username: formData.username || "",
                  password: formData.password || "",
                  vendor_name: formData.vendor_name || "",
                  mfa_enabled: formData.mfa_enabled || false,
                  mfa_method: formData.mfa_method || "TOTP",
                  recovery_contact: formData.recovery_contact || "",
                },
              },
            ];

      const updateItem = (index: number, field: string, value: any) => {
        setFormData((prev: any) => {
          const newItems = [
            ...(prev.allocation_items?.length
              ? prev.allocation_items
              : [
                  {
                    id: "default",
                    resource_name: prev.resource_name || "",
                    details: {
                      registered_email: prev.registered_email || "",
                      username: prev.username || "",
                      password: prev.password || "",
                      vendor_name: prev.vendor_name || "",
                      mfa_enabled: prev.mfa_enabled || false,
                      mfa_method: prev.mfa_method || "TOTP",
                      recovery_contact: prev.recovery_contact || "",
                    },
                  },
                ]),
          ];

          if (field === "resource_name") {
            newItems[index] = { ...newItems[index], resource_name: value };
          } else {
            newItems[index] = {
              ...newItems[index],
              details: { ...newItems[index].details, [field]: value },
            };
          }

          if (index === 0) {
            const updates: any = {
              allocation_items: newItems,
              details: { ...prev.details, [field]: value },
            };
            if (field === "resource_name") updates.resource_name = value;
            else if (field === "registered_email")
              updates.registered_email = value;
            else if (field === "username") updates.username = value;
            else if (field === "password") updates.password = value;
            else if (field === "vendor_name") updates.vendor_name = value;
            else if (field === "mfa_enabled") updates.mfa_enabled = value;
            else if (field === "mfa_method") updates.mfa_method = value;
            else if (field === "recovery_contact")
              updates.recovery_contact = value;

            return { ...prev, ...updates };
          }

          return { ...prev, allocation_items: newItems };
        });
      };

      const addItem = () => {
        setFormData((prev: any) => ({
          ...prev,
          allocation_items: [
            ...(prev.allocation_items?.length
              ? prev.allocation_items
              : [
                  {
                    id: "default",
                    resource_name: prev.resource_name,
                    resource_type: prev.resource_type,
                    details: {
                      registered_email: prev.registered_email || "",
                      username: prev.username || "",
                      password: prev.password || "",
                      vendor_name: prev.vendor_name || "",
                      mfa_enabled: prev.mfa_enabled || false,
                    },
                  },
                ]),
            {
              id: Math.random().toString(),
              resource_name: prev.resource_name,
              resource_type: prev.resource_type,
              details: {
                registered_email: "",
                username: "",
                password: "",
                vendor_name: "",
                mfa_enabled: false,
              },
            },
          ],
        }));
      };

      const removeItem = (index: number) => {
        setFormData((prev: any) => {
          const newItems = [...(prev.allocation_items || [])];
          newItems.splice(index, 1);
          return { ...prev, allocation_items: newItems };
        });
      };

      return (
        <div className="border p-3 rounded-md bg-blue-50/50 mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-blue-700 flex items-center gap-2 flex-1 mr-4">
              <span className="text-lg">📧</span>
              <EditableTitle
                value={formData.details?.section_title}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    details: { ...prev.details, section_title: val },
                  }))
                }
                defaultText={t("userResources.dynamicFields.emailSectionTitle")}
                className="text-blue-700"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addItem}
              className="h-7 text-xs flex items-center gap-1 border-blue-200 bg-white"
            >
              <Plus className="w-3 h-3" />{" "}
              {t("userResources.dynamicFields.addEmailAccount")}
            </Button>
          </div>

          {items.map((item: any, idx: number) => (
            <div
              key={item.id || idx}
              className="grid grid-cols-2 gap-4 relative border border-blue-200/60 p-3 rounded-md bg-white"
            >
              {items.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                  onClick={() => removeItem(idx)}
                >
                  <X className="w-3 h-3" />
                </Button>
              )}

              <div className="col-span-2">
                <div className="mb-1">
                  <EditableTitle
                    value={item.details?.item_label}
                    onChange={(val) => updateItem(idx, "item_label", val)}
                    defaultText={t(
                      "userResources.dynamicFields.emailItemLabel",
                      { index: items.length > 1 ? `#${idx + 1}` : "" },
                    )}
                    className="text-xs font-semibold text-slate-500 uppercase tracking-wider"
                  />
                </div>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.emailNamePlaceholder",
                  )}
                  value={item.resource_name || ""}
                  onChange={(e) =>
                    updateItem(idx, "resource_name", e.target.value)
                  }
                />
              </div>

              <div>
                <Label>
                  {t("userResources.dynamicFields.registeredEmail")}
                </Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.registeredEmailPlaceholder",
                  )}
                  value={item.details?.registered_email || ""}
                  onChange={(e) =>
                    updateItem(idx, "registered_email", e.target.value)
                  }
                />
              </div>

              <div>
                <Label>{t("userResources.dynamicFields.vendor")}</Label>
                <Input
                  value={item.details?.vendor_name || ""}
                  placeholder={t(
                    "userResources.dynamicFields.vendorPlaceholder",
                  )}
                  onChange={(e) =>
                    updateItem(idx, "vendor_name", e.target.value)
                  }
                />
              </div>

              <div>
                <Label>{t("userResources.dynamicFields.username")}</Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.usernamePlaceholder",
                  )}
                  value={item.details?.username || ""}
                  onChange={(e) => updateItem(idx, "username", e.target.value)}
                />
              </div>

              <div>
                <Label>{t("userResources.dynamicFields.password")}</Label>
                <Input
                  type="text"
                  value={item.details?.password || ""}
                  onChange={(e) => updateItem(idx, "password", e.target.value)}
                />
              </div>

              <div className="col-span-2 border-t pt-2">
                <div className="flex items-center space-x-2 mb-2">
                  <input
                    type="checkbox"
                    id={`mfa_enabled_${idx}`}
                    className="h-4 w-4 rounded border-gray-300 text-primary"
                    checked={item.details?.mfa_enabled || false}
                    onChange={(e) =>
                      updateItem(idx, "mfa_enabled", e.target.checked)
                    }
                  />
                  <Label
                    htmlFor={`mfa_enabled_${idx}`}
                    className="text-sm font-semibold"
                  >
                    {t("userResources.dynamicFields.mfaEnabled")}
                  </Label>
                </div>

                {item.details?.mfa_enabled && (
                  <div className="grid grid-cols-2 gap-3 pl-6">
                    <div>
                      <Label className="text-xs">
                        {t("userResources.dynamicFields.mfaMethod")}
                      </Label>
                      <select
                        title="MFA method"
                        className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        value={item.details?.mfa_method || "TOTP"}
                        onChange={(e) =>
                          updateItem(idx, "mfa_method", e.target.value)
                        }
                      >
                        <option value="TOTP">Authenticator App (TOTP)</option>
                        <option value="SMS">SMS / Phone call</option>
                        <option value="Hardware key">
                          Hardware Key (Yubikey...)
                        </option>
                        <option value="Recovery codes">Mã khôi phục</option>
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs">
                        {t("userResources.dynamicFields.recoveryContact")}
                      </Label>
                      <Input
                        className="h-8 text-xs font-mono"
                        value={item.details?.recovery_contact || ""}
                        onChange={(e) =>
                          updateItem(idx, "recovery_contact", e.target.value)
                        }
                        placeholder="phone or email..."
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          <div className="col-span-2 pt-2">
            <Label className="flex items-center gap-2 mb-1.5 opacity-80 text-blue-800 font-semibold">
              {t("userResources.dynamicFields.licenseLink")}
            </Label>
            <AssetComboBox
              selectedId={formData.related_asset_id}
              onSelect={handleAssetSelect}
              options={assets.filter(
                (a) => a.category?.toUpperCase() === "SOFTWARE",
              )}
              placeholder={t("userResources.dynamicFields.freeAllocation")}
            />
          </div>
        </div>
      );
    }

    case "VPN_ACCESS":
      return (
        <div className="grid grid-cols-2 gap-4 border p-3 rounded-md bg-orange-50/50 mt-4">
          <div className="col-span-2 text-sm font-semibold text-orange-700 mb-1 flex items-center gap-2">
            <span className="text-lg">🔒</span>
            <EditableTitle
              value={formData.details?.section_title}
              onChange={(val) =>
                setFormData((prev) => ({
                  ...prev,
                  details: { ...prev.details, section_title: val },
                }))
              }
              defaultText={t("userResources.dynamicFields.vpnSectionTitle")}
              className="text-orange-700"
            />
          </div>
          <div className="col-span-2">
            <Label htmlFor="vpn_host">
              {t("userResources.dynamicFields.vpnHost")}
            </Label>
            <Input
              id="vpn_host"
              placeholder={t("userResources.dynamicFields.vpnHostPlaceholder")}
              value={formData.access_url || ""}
              onChange={(e) =>
                setFormData((prev: any) => ({
                  ...prev,
                  access_url: e.target.value,
                }))
              }
            />
          </div>
          <div>
            <Label htmlFor="vpn_protocol">
              {t("userResources.dynamicFields.vpnProtocol")}
            </Label>
            <select
              id="vpn_protocol"
              title="VPN protocol"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
              value={formData.details?.protocol || "OpenVPN"}
              onChange={(e) =>
                setFormData((prev: any) => ({
                  ...prev,
                  details: { ...prev.details, protocol: e.target.value },
                }))
              }
            >
              <option value="OpenVPN">OpenVPN</option>
              <option value="WireGuard">WireGuard</option>
              <option value="L2TP">L2TP/IPsec</option>
              <option value="FortiClient">FortiClient</option>
            </select>
          </div>
          <div>
            <Label htmlFor="vpn_ip">
              {t("userResources.dynamicFields.vpnIp")}
            </Label>
            <Input
              id="vpn_ip"
              placeholder={t("userResources.dynamicFields.vpnIpPlaceholder")}
              value={formData.details?.ip_whitelist || ""}
              onChange={(e) =>
                setFormData((prev: any) => ({
                  ...prev,
                  details: { ...prev.details, ip_whitelist: e.target.value },
                }))
              }
            />
          </div>
          <div className="col-span-2">
            <Label htmlFor="vpn_config">
              {t("userResources.dynamicFields.vpnConfig")}
            </Label>
            <Input
              id="vpn_config"
              placeholder={t(
                "userResources.dynamicFields.vpnConfigPlaceholder",
              )}
              className="font-mono text-xs"
              value={formData.details?.config_path || ""}
              onChange={(e) =>
                setFormData((prev: any) => ({
                  ...prev,
                  details: { ...prev.details, config_path: e.target.value },
                }))
              }
            />
          </div>

          <div className="col-span-2 border-t pt-2 mt-2">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="mfa_vpn"
                className="h-4 w-4 rounded border-gray-300 text-primary"
                checked={formData.mfa_enabled}
                onChange={(e) =>
                  setFormData((prev: any) => ({
                    ...prev,
                    mfa_enabled: e.target.checked,
                  }))
                }
              />
              <Label htmlFor="mfa_vpn" className="text-sm font-semibold">
                {t("userResources.dynamicFields.vpnMfa")}
              </Label>
            </div>
          </div>
        </div>
      );

    case "SYSTEM_ACCESS":
    case "CLOUD_SERVICE":
    case "DATABASE_ACCESS": {
      const items =
        formData.allocation_items?.length > 0
          ? formData.allocation_items
          : [
              {
                id: "default",
                details: {
                  access_url: formData.access_url || "",
                  username: formData.username || "",
                  password: formData.password || "",
                  role: formData.details?.role || "",
                },
              },
            ];

      const updateItem = (index: number, field: string, value: string) => {
        setFormData((prev: any) => {
          const newItems = [
            ...(prev.allocation_items?.length
              ? prev.allocation_items
              : [
                  {
                    id: "default",
                    details: {
                      access_url: prev.access_url || "",
                      username: prev.username || "",
                      password: prev.password || "",
                      role: prev.details?.role || "",
                    },
                  },
                ]),
          ];

          if (field === "resource_name") {
            newItems[index] = { ...newItems[index], resource_name: value };
          } else {
            newItems[index] = {
              ...newItems[index],
              details: { ...newItems[index].details, [field]: value },
            };
          }

          // Keep formData in sync for the first item
          if (index === 0) {
            const updates: any = {
              allocation_items: newItems,
              access_url: field === "access_url" ? value : prev.access_url,
              username: field === "username" ? value : prev.username,
              password: field === "password" ? value : prev.password,
              details: { ...prev.details, [field]: value },
            };
            if (field === "resource_name") updates.resource_name = value;
            return { ...prev, ...updates };
          }

          return { ...prev, allocation_items: newItems };
        });
      };

      const addItem = () => {
        setFormData((prev: any) => ({
          ...prev,
          allocation_items: [
            ...(prev.allocation_items?.length
              ? prev.allocation_items
              : [
                  {
                    id: "default",
                    resource_name: prev.resource_name,
                    resource_type: prev.resource_type,
                    details: {
                      access_url: prev.access_url || "",
                      username: prev.username || "",
                      password: prev.password || "",
                      role: prev.details?.role || "",
                    },
                  },
                ]),
            {
              id: Math.random().toString(),
              resource_name: prev.resource_name,
              resource_type: prev.resource_type,
              details: { access_url: "", username: "", password: "", role: "" },
            },
          ],
        }));
      };

      const removeItem = (index: number) => {
        setFormData((prev: any) => {
          const newItems = [...(prev.allocation_items || [])];
          newItems.splice(index, 1);

          // If we remove the first item, sync the new first item to the main form
          if (index === 0 && newItems.length > 0) {
            return {
              ...prev,
              allocation_items: newItems,
              access_url: newItems[0].details.access_url,
              username: newItems[0].details.username,
              password: newItems[0].details.password,
              details: { ...prev.details, role: newItems[0].details.role },
            };
          }

          return { ...prev, allocation_items: newItems };
        });
      };

      return (
        <div className="border p-3 rounded-md bg-orange-50/50 mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-orange-700 flex-1 mr-4">
              <EditableTitle
                value={formData.details?.section_title}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    details: { ...prev.details, section_title: val },
                  }))
                }
                defaultText={t(
                  "userResources.dynamicFields.systemSectionTitle",
                )}
                className="text-orange-700"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addItem}
              className="h-7 text-xs flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />{" "}
              {t("userResources.dynamicFields.addLink")}
            </Button>
          </div>

          {items.map((item: any, idx: number) => (
            <div
              key={item.id || idx}
              className="grid grid-cols-2 gap-4 relative border border-orange-200/60 p-3 rounded-md bg-white"
            >
              {items.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                  onClick={() => removeItem(idx)}
                >
                  <X className="w-3 h-3" />
                </Button>
              )}

              <div className="col-span-2">
                <div className="mb-1">
                  <EditableTitle
                    value={item.details?.item_label}
                    onChange={(val) => updateItem(idx, "item_label", val)}
                    defaultText={t(
                      "userResources.dynamicFields.systemItemLabel",
                      { index: items.length > 1 ? `#${idx + 1}` : "" },
                    )}
                    className="text-xs font-semibold text-slate-500 uppercase tracking-wider"
                  />
                </div>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.systemNamePlaceholder",
                  )}
                  value={item.resource_name || ""}
                  onChange={(e) =>
                    updateItem(idx, "resource_name", e.target.value)
                  }
                />
              </div>

              <div className="col-span-2">
                <Label>{t("userResources.dynamicFields.accessUrl")}</Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.accessUrlPlaceholder",
                  )}
                  value={item.details?.access_url || ""}
                  onChange={(e) =>
                    updateItem(idx, "access_url", e.target.value)
                  }
                />
              </div>
              <div>
                <Label>{t("userResources.dynamicFields.username")}</Label>
                <Input
                  value={item.details?.username || ""}
                  onChange={(e) => updateItem(idx, "username", e.target.value)}
                />
              </div>
              <div>
                <Label>{t("userResources.dynamicFields.password")}</Label>
                <Input
                  type="text"
                  value={item.details?.password || ""}
                  onChange={(e) => updateItem(idx, "password", e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <Label>{t("userResources.dynamicFields.systemRole")}</Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.systemRolePlaceholder",
                  )}
                  value={item.details?.role || ""}
                  onChange={(e) => updateItem(idx, "role", e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case "SOFTWARE_LICENSE":
    case "APPLICATION_ACCESS":
      return (
        <div className="grid grid-cols-2 gap-4 border p-3 rounded-md bg-green-50/50 mt-4">
          <div className="col-span-2 text-sm font-semibold text-green-700 mb-1 flex items-center gap-2">
            <span className="text-lg">🔑</span>
            <EditableTitle
              value={formData.details?.section_title}
              onChange={(val) =>
                setFormData((prev) => ({
                  ...prev,
                  details: { ...prev.details, section_title: val },
                }))
              }
              defaultText={t("userResources.dynamicFields.licenseSectionTitle")}
              className="text-green-700"
            />
          </div>
          <div className="col-span-2">
            <Label className="flex items-center gap-2 mb-1.5 opacity-80 text-green-800 font-semibold">
              {t("userResources.dynamicFields.licenseAssetLink")}
            </Label>
            <AssetComboBox
              selectedId={formData.related_asset_id}
              onSelect={handleAssetSelect}
              options={assets.filter(
                (a) => a.category?.toUpperCase() === "SOFTWARE",
              )}
              placeholder={t("userResources.dynamicFields.freeAllocation")}
            />
          </div>

          <div className="col-span-2">
            <Label htmlFor="license_key">
              {t("userResources.dynamicFields.licenseKey")}
            </Label>
            <Input
              id="license_key"
              className="font-mono bg-white"
              placeholder={t(
                "userResources.dynamicFields.licenseKeyPlaceholder",
              )}
              value={formData.license_key || ""}
              onChange={(e) =>
                setFormData((prev: any) => ({
                  ...prev,
                  license_key: e.target.value,
                }))
              }
            />
          </div>
          <div>
            <Label htmlFor="sw_version">
              {t("userResources.dynamicFields.softwareVersion")}
            </Label>
            <Input
              id="sw_version"
              className="bg-white"
              placeholder={t(
                "userResources.dynamicFields.softwareVersionPlaceholder",
              )}
              value={formData.os_environment || ""}
              onChange={(e) =>
                setFormData((prev: any) => ({
                  ...prev,
                  os_environment: e.target.value,
                }))
              }
            />
          </div>
          <div>
            <Label htmlFor="registered_email_sw">
              {t("userResources.dynamicFields.registeredEmailSw")}
            </Label>
            <Input
              id="registered_email_sw"
              className="bg-white"
              placeholder="admin@ktt.com"
              value={formData.registered_email || ""}
              onChange={(e) =>
                setFormData((prev: any) => ({
                  ...prev,
                  registered_email: e.target.value,
                }))
              }
            />
          </div>
          <div className="col-span-2 border-t pt-2 mt-2">
            <div className="flex items-center space-x-2 mb-1">
              <input
                type="checkbox"
                id="mfa_enabled_sw"
                className="h-4 w-4 rounded border-gray-300 text-primary"
                checked={formData.mfa_enabled}
                onChange={(e) =>
                  setFormData((prev: any) => ({
                    ...prev,
                    mfa_enabled: e.target.checked,
                  }))
                }
              />
              <Label htmlFor="mfa_enabled_sw" className="text-sm font-semibold">
                {t("userResources.dynamicFields.mfaEnabledSw")}
              </Label>
            </div>
          </div>
        </div>
      );

    case "HARDWARE_DEVICE": {
      const items =
        formData.allocation_items?.length > 0
          ? formData.allocation_items
          : [
              {
                id: "default",
                resource_name: formData.resource_name || "",
                asset_id: formData.related_asset_id || "",
                details: {
                  os_environment: formData.os_environment || "",
                  physical_location: formData.physical_location || "",
                  username: formData.username || "",
                  password: formData.password || "",
                  accessories: formData.accessories || "",
                },
              },
            ];

      const updateItem = (index: number, field: string, value: any) => {
        setFormData((prev: any) => {
          const newItems = [
            ...(prev.allocation_items?.length
              ? prev.allocation_items
              : [
                  {
                    id: "default",
                    resource_name: prev.resource_name || "",
                    asset_id: prev.related_asset_id || "",
                    details: {
                      os_environment: prev.os_environment || "",
                      physical_location: prev.physical_location || "",
                      username: prev.username || "",
                      password: prev.password || "",
                      accessories: prev.accessories || "",
                    },
                  },
                ]),
          ];

          if (field === "resource_name") {
            newItems[index] = { ...newItems[index], resource_name: value };
          } else if (field === "asset_id") {
            const asset = assets.find((a) => a.id === value);
            newItems[index] = {
              ...newItems[index],
              asset_id: value,
              resource_name: asset
                ? asset.asset_name
                : newItems[index].resource_name,
              condition: asset
                ? asset.condition || "Tốt"
                : newItems[index].condition,
              details: {
                ...newItems[index].details,
                accessories: asset
                  ? asset.notes || ""
                  : newItems[index].details?.accessories,
                vendor_name: asset
                  ? asset.supplier || ""
                  : newItems[index].details?.vendor_name,
                condition: asset
                  ? asset.condition || "Tốt"
                  : newItems[index].details?.condition,
              },
            };
          } else {
            newItems[index] = {
              ...newItems[index],
              details: { ...newItems[index].details, [field]: value },
            };
          }

          if (index === 0) {
            const updates: any = {
              allocation_items: newItems,
              details: { ...prev.details, [field]: value },
            };
            if (field === "resource_name") updates.resource_name = value;
            else if (field === "asset_id") {
              const asset = assets.find((a) => a.id === value);
              updates.related_asset_id = value;
              if (asset) {
                updates.resource_name = asset.asset_name;
                updates.accessories = asset.notes || "";
                updates.condition = asset.condition || "Tốt";
                updates.details = {
                  ...prev.details,
                  condition: asset.condition || "Tốt",
                };
              }
            } else if (field === "os_environment")
              updates.os_environment = value;
            else if (field === "physical_location")
              updates.physical_location = value;
            else if (field === "username") updates.username = value;
            else if (field === "password") updates.password = value;
            else if (field === "accessories") updates.accessories = value;

            return { ...prev, ...updates };
          }

          return { ...prev, allocation_items: newItems };
        });
      };

      const addItem = () => {
        setFormData((prev: any) => ({
          ...prev,
          allocation_items: [
            ...(prev.allocation_items?.length
              ? prev.allocation_items
              : [
                  {
                    id: "default",
                    resource_name: prev.resource_name,
                    asset_id: prev.related_asset_id,
                    details: {
                      os_environment: prev.os_environment || "",
                      physical_location: prev.physical_location || "",
                      username: prev.username || "",
                      password: prev.password || "",
                      accessories: prev.accessories || "",
                    },
                  },
                ]),
            {
              id: Math.random().toString(),
              resource_name: "",
              asset_id: "",
              details: {
                os_environment: "",
                physical_location: prev.physical_location || "",
                username: "",
                password: "",
                accessories: "",
              },
            },
          ],
        }));
      };

      const removeItem = (index: number) => {
        setFormData((prev: any) => {
          const newItems = [...(prev.allocation_items || [])];
          newItems.splice(index, 1);
          return { ...prev, allocation_items: newItems };
        });
      };

      return (
        <div className="border p-3 rounded-md bg-teal-50/50 mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-teal-700 flex items-center gap-2 flex-1 mr-4">
              <span className="text-lg">💻</span>
              <EditableTitle
                value={formData.details?.section_title}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    details: { ...prev.details, section_title: val },
                  }))
                }
                defaultText={t(
                  "userResources.dynamicFields.hardwareSectionTitle",
                )}
                className="text-teal-700"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addItem}
              className="h-7 text-xs flex items-center gap-1 border-teal-200 bg-white"
            >
              <Plus className="w-3 h-3" />{" "}
              {t("userResources.dynamicFields.addHardwareItem")}
            </Button>
          </div>

          {items.map((item: any, idx: number) => (
            <div
              key={item.id || idx}
              className="grid grid-cols-2 gap-4 relative border border-teal-200/60 p-3 rounded-md bg-white"
            >
              {items.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                  onClick={() => removeItem(idx)}
                >
                  <X className="w-3 h-3" />
                </Button>
              )}

              <div className="col-span-2">
                <div className="mb-1.5 flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-blue-700" />
                  <EditableTitle
                    value={item.details?.item_label}
                    onChange={(val) => updateItem(idx, "item_label", val)}
                    defaultText={t(
                      "userResources.dynamicFields.hardwareItemLabel",
                      { index: items.length > 1 ? `#${idx + 1}` : "" },
                    )}
                    className="text-sm font-bold text-blue-700"
                  />
                </div>
                <AssetComboBox
                  selectedId={
                    item.asset_id ||
                    (idx === 0 ? formData.related_asset_id : "")
                  }
                  onSelect={(val) => updateItem(idx, "asset_id", val)}
                  options={assets.filter(
                    (a) => a.category?.toUpperCase() !== "SOFTWARE",
                  )}
                  placeholder={t(
                    "userResources.dynamicFields.hardwareAssetPlaceholder",
                  )}
                />
              </div>

              <div className="col-span-2">
                <Label>
                  {t(
                    "userResources.dynamicFields.hardwareNamePlaceholder",
                    "Tên hiển thị trên biên bản",
                  )}
                </Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.hardwareNamePlaceholder",
                    "VD: Laptop Dell, Chuột Logitech...",
                  )}
                  value={item.resource_name || ""}
                  onChange={(e) =>
                    updateItem(idx, "resource_name", e.target.value)
                  }
                />
              </div>

              <div>
                <Label>{t("userResources.dynamicFields.hardwareOs")}</Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.hardwareOsPlaceholder",
                  )}
                  value={item.details?.os_environment || ""}
                  onChange={(e) =>
                    updateItem(idx, "os_environment", e.target.value)
                  }
                />
              </div>

              <div>
                <Label>
                  {t("userResources.dynamicFields.hardwareAccessories")}
                </Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.hardwareAccessoriesPlaceholder",
                  )}
                  value={item.details?.accessories || ""}
                  onChange={(e) =>
                    updateItem(idx, "accessories", e.target.value)
                  }
                />
              </div>

              <div>
                <Label>
                  {t("userResources.dynamicFields.hardwareUsername")}
                </Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.hardwareUsernamePlaceholder",
                  )}
                  value={item.details?.username || ""}
                  onChange={(e) => updateItem(idx, "username", e.target.value)}
                />
              </div>

              <div>
                <Label>
                  {t("userResources.dynamicFields.hardwarePassword")}
                </Label>
                <Input
                  placeholder={t(
                    "userResources.dynamicFields.hardwarePasswordPlaceholder",
                  )}
                  value={item.details?.password || ""}
                  onChange={(e) => updateItem(idx, "password", e.target.value)}
                />
              </div>
            </div>
          ))}

          <div className="col-span-2">
            <Label htmlFor="physical_location">
              {t("userResources.dynamicFields.physicalLocation")}
            </Label>
            <Input
              id="physical_location"
              placeholder={t(
                "userResources.dynamicFields.physicalLocationPlaceholder",
              )}
              value={formData.physical_location || ""}
              onChange={(e) =>
                setFormData((prev: any) => ({
                  ...prev,
                  physical_location: e.target.value,
                }))
              }
              className="bg-white border-teal-100"
            />
          </div>
        </div>
      );
    }

    default:
      return null;
  }
};
