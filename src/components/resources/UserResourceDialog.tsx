import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResourceDynamicFields } from "./ResourceDynamicFields";
import {
  X,
  Save,
  RefreshCw,
  Printer,
  ChevronsUpDown,
  Check,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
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

interface UserResourceDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  editingResource: any | null;
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  employeesList: any[];
  assets: any[];
  budgetItems: any[];
  resourceTypeOptions: any[];
  statusOptions: any[];
  handoverStatusOptions: any[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent, printMode?: boolean) => void;
  saving: boolean;
}

export const UserResourceDialog = ({
  isOpen,
  onOpenChange,
  editingResource,
  formData,
  setFormData,
  employeesList,
  assets,
  budgetItems,
  resourceTypeOptions,
  statusOptions,
  handoverStatusOptions,
  onClose,
  onSubmit,
  saving,
}: UserResourceDialogProps) => {
  const { t } = useTranslation();
  const [openEmployeeCombobox, setOpenEmployeeCombobox] = React.useState(false);

  const handleAssetSelect = (assetId: string) => {
    if (!assetId) {
      setFormData((prev: any) => ({
        ...prev,
        related_asset_id: "",
        vendor_name: "",
        unit_monthly_cost: 0,
        monthly_cost: 0,
      }));
      return;
    }

    const asset = assets.find((a) => a.id === assetId);
    if (asset) {
      setFormData((prev: any) => ({
        ...prev,
        related_asset_id: assetId,
        resource_name: asset.asset_name,
        resource_description: asset.notes || asset.asset_name,
        vendor_name: asset.supplier || "",
        quantity: 1,
        unit_monthly_cost: asset.purchase_price || 0,
        monthly_cost: asset.purchase_price || 0,
        billing_cycle: "one_time",
        accessories: asset.notes || "",
        condition: asset.condition || "Tốt",
        details: {
          ...(prev.details || {}),
          condition: asset.condition || "Tốt",
        },
      }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[750px] max-h-[90vh] overflow-y-auto p-0 border-none shadow-2xl">
        <form onSubmit={(e) => onSubmit(e, false)}>
          <DialogHeader className="p-6 pb-2 bg-gradient-to-b from-slate-50 to-white">
            <DialogTitle className="text-xl font-bold">
              {editingResource
                ? t("userResources.dialog.editTitle")
                : t("userResources.dialog.createTitle")}
            </DialogTitle>
            <DialogDescription>
              {editingResource
                ? t("userResources.dialog.editDesc")
                : t("userResources.dialog.createDesc")}
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="basic" className="px-6 pb-6">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="basic">
                {t("userResources.dialog.tabBasic")}
              </TabsTrigger>
              <TabsTrigger value="handover">
                {t("userResources.dialog.tabHandover")}
              </TabsTrigger>
              <TabsTrigger value="cost">
                {t("userResources.dialog.tabCost")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="resource_type">
                    {t("userResources.dialog.resourceType")}
                  </Label>
                  <select
                    id="resource_type"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.resource_type}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        resource_type: e.target.value as any,
                      }))
                    }
                  >
                    {resourceTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.icon} {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label
                    htmlFor="employee_id"
                    className="flex items-center gap-2 mb-1.5"
                  >
                    <Users className="w-4 h-4 text-slate-400" />{" "}
                    {t("userResources.dialog.beneficiary")}
                  </Label>
                  <Popover
                    open={openEmployeeCombobox}
                    onOpenChange={setOpenEmployeeCombobox}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openEmployeeCombobox}
                        className="w-full justify-between font-normal border-slate-200 h-10 bg-white"
                      >
                        <div className="flex items-center gap-2 truncate">
                          {formData.employee_id ? (
                            <span className="truncate">
                              {employeesList.find(
                                (emp) => emp.id === formData.employee_id,
                              )?.full_name ||
                                t("userResources.dialog.beneficiary")}
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              {t("userResources.dialog.selectEmployee")}
                            </span>
                          )}
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-full min-w-[300px] p-0"
                      align="start"
                    >
                      <Command>
                        <CommandInput
                          placeholder={t(
                            "userResources.dialog.searchEmployeePlaceholder",
                          )}
                          className="h-9"
                        />
                        <CommandList>
                          <CommandEmpty>
                            {t("userResources.dialog.noEmployeeFound")}
                          </CommandEmpty>
                          <CommandGroup>
                            {employeesList.map((emp) => (
                              <CommandItem
                                key={emp.id}
                                value={
                                  emp.id +
                                  " " +
                                  emp.full_name +
                                  " " +
                                  (emp.employee_code || "")
                                }
                                onSelect={() => {
                                  setFormData((prev: any) => ({
                                    ...prev,
                                    employee_id: emp.id,
                                    user_id: emp.user_id || null,
                                    department: emp?.department || "",
                                    location: emp?.location || "",
                                  }));
                                  setOpenEmployeeCombobox(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.employee_id === emp.id
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="text-sm font-medium">
                                    {emp.full_name}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {emp.employee_code || "N/A"} -{" "}
                                    {emp.department || "N/A"}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="resource_name">
                    {t("userResources.dialog.resourceName")}
                  </Label>
                  <Input
                    id="resource_name"
                    value={formData.resource_name}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        resource_name: e.target.value,
                      }))
                    }
                    placeholder={t(
                      "userResources.dialog.resourceNamePlaceholder",
                    )}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="status">
                    {t("userResources.dialog.status")}
                  </Label>
                  <select
                    id="status"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        status: e.target.value as any,
                      }))
                    }
                  >
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.icon} {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="quantity">
                    {t("userResources.dialog.quantity")}
                  </Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => {
                      const qty = parseInt(e.target.value) || 1;
                      setFormData((prev: any) => ({
                        ...prev,
                        quantity: qty,
                        monthly_cost: qty * (prev.unit_monthly_cost || 0),
                      }));
                    }}
                  />
                </div>
              </div>

              <ResourceDynamicFields
                formData={formData}
                setFormData={setFormData}
                assets={assets}
                handleAssetSelect={handleAssetSelect}
              />
            </TabsContent>

            <TabsContent value="handover" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="handover_status">
                    {t("userResources.dialog.handoverStatus")}
                  </Label>
                  <select
                    id="handover_status"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.handover_status}
                    onChange={(e) => {
                      const newStatus = e.target.value;
                      setFormData((prev: any) => ({
                        ...prev,
                        handover_status: newStatus as any,
                        // Sync: If COMPLETED, auto-check SIGNED and set date
                        receiver_confirmed:
                          newStatus === "COMPLETED"
                            ? true
                            : prev.receiver_confirmed,
                        handover_date:
                          newStatus === "COMPLETED" && !prev.handover_date
                            ? new Date().toISOString().split("T")[0]
                            : prev.handover_date,
                      }));
                    }}
                  >
                    {handoverStatusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.icon} {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="handover_date">
                    {t("userResources.dialog.handoverDate")}
                  </Label>
                  <Input
                    id="handover_date"
                    type="date"
                    value={formData.handover_date}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        handover_date: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="md:col-span-2 flex items-center justify-between p-3 bg-slate-50 border rounded-md gap-4">
                  <div className="flex items-center gap-6">
                    <div className="min-w-[150px]">
                      <Label className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                        {t("userResources.dialog.handoverBatch")}
                      </Label>
                      <div className="text-sm font-mono font-bold text-slate-700 mt-0.5">
                        {formData.batch_id ? (
                          <span className="text-blue-600">
                            BBBG-{formData.batch_id.padStart(5, "0")}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">
                            {t("userResources.dialog.individualResource")}
                          </span>
                        )}
                      </div>
                    </div>

                    {formData.batch_id && (
                      <div className="flex items-center gap-2 pl-4 border-l border-slate-200">
                        <input
                          type="checkbox"
                          id="apply_to_batch"
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          checked={formData.apply_to_batch || false}
                          onChange={(e) =>
                            setFormData((prev: any) => ({
                              ...prev,
                              apply_to_batch: e.target.checked,
                            }))
                          }
                        />
                        <Label
                          htmlFor="apply_to_batch"
                          className="text-xs font-bold text-blue-700 cursor-pointer"
                        >
                          {t("userResources.dialog.applyToBatch")}
                        </Label>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 px-3 py-1.5 bg-white border rounded shadow-sm">
                    <input
                      type="checkbox"
                      id="receiver_confirmed"
                      className="h-4 w-4 rounded border-gray-300 text-primary"
                      checked={formData.receiver_confirmed}
                      onChange={(e) =>
                        setFormData((prev: any) => ({
                          ...prev,
                          receiver_confirmed: e.target.checked,
                        }))
                      }
                    />
                    <Label
                      htmlFor="receiver_confirmed"
                      className="text-sm font-semibold cursor-pointer whitespace-nowrap"
                    >
                      {t("userResources.dialog.receiverConfirmed")}
                    </Label>
                  </div>
                </div>

                <div className="md:col-span-2 pt-2 border-t mt-2">
                  <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    {t("userResources.dialog.handoverParties")}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="sender_user_id">
                        {t("userResources.dialog.delivererHr")}
                      </Label>
                      <select
                        id="sender_user_id"
                        title="Sender HR representative"
                        value={formData.sender_user_id}
                        onChange={(e) => {
                          const val = e.target.value;
                          const emp = employeesList.find((e) => e.id === val);
                          setFormData((prev: any) => ({
                            ...prev,
                            sender_user_id: val,
                            sender_name: emp?.full_name || "",
                            sender_dept: emp?.department || "Nhân sự",
                          }));
                        }}
                        className="w-full p-2 border border-gray-300 rounded-md"
                      >
                        <option value="">
                          {t("userResources.dialog.selectDeliverer")}
                        </option>
                        {employeesList.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.full_name} - {emp.department}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="it_user_id">
                        {t("userResources.dialog.delivererIt")}
                      </Label>
                      <select
                        id="it_user_id"
                        title="Sender IT representative"
                        value={formData.it_user_id}
                        onChange={(e) => {
                          const val = e.target.value;
                          const emp = employeesList.find((e) => e.id === val);
                          setFormData((prev: any) => ({
                            ...prev,
                            it_user_id: val,
                            it_name: emp?.full_name || "",
                            it_dept: emp?.department || "IT",
                          }));
                        }}
                        className="w-full p-2 border border-gray-300 rounded-md"
                      >
                        <option value="">
                          {t("userResources.dialog.selectDelivererIt")}
                        </option>
                        {employeesList.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.full_name} - {emp.department}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="handover_notes">
                    {t("userResources.dialog.handoverNotes")}
                  </Label>
                  <Textarea
                    id="handover_notes"
                    value={formData.handover_notes}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        handover_notes: e.target.value,
                      }))
                    }
                    rows={4}
                    placeholder={t(
                      "userResources.dialog.handoverNotesPlaceholder",
                    )}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="cost" className="space-y-4">
              <div className="p-3 bg-yellow-50 border border-yellow-100 rounded-md mb-4">
                <Label
                  htmlFor="budget_item_id"
                  className="text-yellow-800 font-bold"
                >
                  {t("userResources.dialog.budgetLink")}
                </Label>
                <select
                  id="budget_item_id"
                  title="Related budget item"
                  className="w-full mt-1.5 p-2 border border-yellow-300 rounded-md bg-white text-sm font-medium focus:ring-yellow-500"
                  value={formData.budget_item_id || ""}
                  onChange={(e) =>
                    setFormData((prev: any) => ({
                      ...prev,
                      budget_item_id: e.target.value,
                    }))
                  }
                >
                  <option value="">
                    {t("userResources.dialog.noBudgetLink")}
                  </option>
                  {budgetItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.category}: {item.name} ({item.year})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-yellow-700 mt-1 italic">
                  {t("userResources.dialog.budgetLinkDesc")}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="billing_cycle">
                    {t("userResources.dialog.billingCycle")}
                  </Label>
                  <select
                    id="billing_cycle"
                    title="Billing cycle"
                    className="w-full p-2 border border-gray-300 rounded-md bg-white text-sm"
                    value={formData.billing_cycle || "na"}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        billing_cycle: e.target.value as any,
                      }))
                    }
                  >
                    <option value="monthly">
                      {t(
                        "userResources.billingCycleOptions.monthly",
                        "Hàng tháng (Monthly)",
                      )}
                    </option>
                    <option value="yearly">
                      {t(
                        "userResources.billingCycleOptions.yearly",
                        "Hàng năm (Yearly)",
                      )}
                    </option>
                    <option value="one_time">
                      {t(
                        "userResources.billingCycleOptions.one_time",
                        "Một lần (One-time)",
                      )}
                    </option>
                    <option value="na">
                      {t(
                        "userResources.billingCycleOptions.na",
                        "Không áp dụng",
                      )}
                    </option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="next_billing_date">
                    {t("userResources.dialog.nextBillingDate")}
                  </Label>
                  <Input
                    id="next_billing_date"
                    type="date"
                    className="bg-orange-50/20 border-orange-200"
                    value={formData.next_billing_date}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        next_billing_date: e.target.value,
                      }))
                    }
                  />
                </div>

                {formData.resource_type === "HARDWARE_DEVICE" ? (
                  <div>
                    <Label htmlFor="purchase_price">
                      {t("userResources.dialog.purchasePrice")}
                    </Label>
                    <Input
                      id="purchase_price"
                      type="number"
                      min="0"
                      className="font-bold text-teal-600 bg-teal-50/20 border-teal-200"
                      value={formData.purchase_price}
                      onChange={(e) =>
                        setFormData((prev: any) => ({
                          ...prev,
                          purchase_price: parseFloat(e.target.value) || 0,
                        }))
                      }
                      placeholder="0"
                    />
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="unit_monthly_cost">
                      {t("userResources.dialog.unitCost")}
                    </Label>
                    <Input
                      id="unit_monthly_cost"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0"
                      value={formData.unit_monthly_cost || ""}
                      onChange={(e) => {
                        const unit = parseFloat(e.target.value) || 0;
                        setFormData((prev: any) => ({
                          ...prev,
                          unit_monthly_cost: unit,
                          monthly_cost: unit * (prev.quantity || 1),
                        }));
                      }}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {t("userResources.dialog.costCalculated", {
                        quantity: formData.quantity,
                      })}
                    </p>
                  </div>
                )}

                <div>
                  <Label htmlFor="monthly_cost">
                    {t("userResources.dialog.monthlyCostEstimated")}
                  </Label>
                  <Input
                    id="monthly_cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.monthly_cost}
                    readOnly
                    className="bg-slate-50 font-bold"
                    placeholder="0"
                  />
                </div>

                <div className="md:col-span-2 grid grid-cols-2 gap-4 border-t pt-4 mt-2">
                  <div>
                    <Label htmlFor="vendor_name">
                      {t("userResources.dialog.vendor")}
                    </Label>
                    <Input
                      id="vendor_name"
                      placeholder="Google, CellphoneS, Adobe..."
                      value={formData.vendor_name}
                      onChange={(e) =>
                        setFormData((prev: any) => ({
                          ...prev,
                          vendor_name: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="invoice_ref">
                      {t("userResources.dialog.invoiceRef")}
                    </Label>
                    <Input
                      id="invoice_ref"
                      placeholder="1C26MDP-535787"
                      value={formData.invoice_ref}
                      onChange={(e) =>
                        setFormData((prev: any) => ({
                          ...prev,
                          invoice_ref: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="currency">
                    {t("userResources.dialog.currency")}
                  </Label>
                  <select
                    id="currency"
                    title="Currency"
                    value={formData.currency}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        currency: e.target.value,
                      }))
                    }
                    className="w-full p-2 border border-gray-300 rounded-md"
                  >
                    <option value="VND">VND</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="cost_center">
                    {t("userResources.dialog.costCenter")}
                  </Label>
                  <Input
                    id="cost_center"
                    value={formData.cost_center}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        cost_center: e.target.value,
                      }))
                    }
                    placeholder="IT-001, HR-002..."
                  />
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="notes">
                    {t("userResources.dialog.generalNotes")}
                  </Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData((prev: any) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    rows={4}
                    placeholder={t(
                      "userResources.dialog.generalNotesPlaceholder",
                    )}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="px-6 py-4 bg-slate-50 border-t flex justify-between sm:justify-between w-full">
            <Button type="button" variant="outline" onClick={onClose}>
              <X className="h-4 w-4 mr-2" />
              {t("userResources.dialog.cancel")}
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={(e) => onSubmit(e, true)}
                disabled={saving}
                className="bg-red-50 text-red-700 hover:bg-red-100 border-red-200"
              >
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Printer className="h-4 w-4 mr-2" />
                )}
                {t("userResources.dialog.confirmPrint")}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingResource
                  ? t("userResources.dialog.update")
                  : t("userResources.dialog.confirm")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
