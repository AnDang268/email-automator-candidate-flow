import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  Save,
  Printer,
  Trash2,
  Plus,
  Upload,
  ArrowUpDown,
  Search,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import * as XLSX from "xlsx";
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
import { cn } from "@/lib/utils";

export interface SaleOrderFormProps {
  orderId?: string;
  onClose: () => void;
  onSaved: () => void;
}

// Searchable Comboboxes
function CustomerCombobox({
  value,
  onChange,
  customers,
}: {
  value: string;
  onChange: (v: string) => void;
  customers: any[];
}) {
  const [open, setOpen] = useState(false);
  const selected = customers.find((c: any) => c.customer_id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full h-8 px-3 font-normal text-sm justify-between bg-white overflow-hidden text-left shadow-sm border-input"
        >
          <span className="truncate">
            {selected
              ? `${selected.misa_code ? `[${selected.misa_code}] ` : ""}${selected.customer_name}`
              : "-- Chọn khách hàng --"}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[450px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Tìm mã hoặc tên khách hàng..." />
          <CommandList>
            <CommandEmpty>Không tìm thấy khách hàng.</CommandEmpty>
            <CommandGroup>
              {customers.map((c: any) => (
                <CommandItem
                  key={c.customer_id}
                  value={`${c.misa_code} ${c.customer_name}`}
                  onSelect={() => {
                    onChange(c.customer_id);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === c.customer_id ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {c.misa_code ? `[${c.misa_code}] ` : ""}
                  {c.customer_name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function ProductCombobox({
  value,
  onChange,
  products,
}: {
  value: string;
  onChange: (v: string) => void;
  products: any[];
}) {
  const [open, setOpen] = useState(false);
  const selected = products.find((p: any) => p.sku_id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full min-w-[300px] h-8 px-2 font-normal text-xs justify-between bg-white overflow-hidden text-left border-input shadow-none focus-within:ring-1"
        >
          <span className="truncate">
            {selected
              ? `${selected.sku_code} - ${selected.product_name}`
              : "[Chọn hàng hóa]"}
          </span>
          <ChevronsUpDown className="ml-1 h-3 w-3 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Tìm mã hoặc tên vật tư..." />
          <CommandList>
            <CommandEmpty>Không tìm thấy sản phẩm.</CommandEmpty>
            <CommandGroup>
              {products.map((p: any) => (
                <CommandItem
                  key={p.sku_id}
                  value={`${p.sku_code} ${p.product_name}`}
                  onSelect={() => {
                    onChange(p.sku_id);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === p.sku_id ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {p.sku_code} - {p.product_name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function SaleOrderForm({
  orderId,
  onClose,
  onSaved,
}: SaleOrderFormProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  const [header, setHeader] = useState({
    order_code: `SO-${new Date().getTime()}`,
    customer_id: "",
    order_date: new Date().toISOString().split("T")[0],
    delivery_date: "",
    status: "DRAFT",
    notes: "",
  });

  const [details, setDetails] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const [detailSearch, setDetailSearch] = useState("");
  const [detailSort, setDetailSort] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);

  useEffect(() => {
    loadMasterData();
    if (orderId) {
      loadOrderDetails();
    } else {
      handleAddRow();
    }
  }, [orderId]);

  const loadMasterData = async () => {
    try {
      const [cusRes, prodRes] = await Promise.all([
        supabase
          .from("dim_customers")
          .select("customer_id, customer_name, misa_code")
          .eq("inactive", false),
        supabase
          .from("dim_products")
          .select("sku_id, sku_code, product_name, unit_price, tax_rate")
          .eq("inactive", false),
      ]);
      setCustomers(cusRes.data || []);
      setProducts(prodRes.data || []);
    } catch (err: any) {
      toast({
        title: "Lỗi tải danh mục",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const loadOrderDetails = async () => {
    if (!orderId) return;
    try {
      const headerRes = await supabase
        .from("sale_orders")
        .select("*")
        .eq("order_id", orderId)
        .single();
      if (headerRes.data) {
        setHeader({
          order_code: headerRes.data.order_code,
          customer_id: headerRes.data.customer_id || "",
          order_date: headerRes.data.order_date,
          delivery_date: headerRes.data.delivery_date || "",
          status: headerRes.data.status,
          notes: headerRes.data.notes || "",
        });
      }

      const detailRes = await supabase
        .from("sale_order_details")
        .select("*")
        .eq("order_id", orderId);
      if (detailRes.data && detailRes.data.length > 0) {
        setDetails(
          detailRes.data.map((d) => ({
            ...d,
            temp_id: Math.random().toString(36),
          })),
        );
      } else {
        handleAddRow();
      }
    } catch (err: any) {
      toast({
        title: "Lỗi tải chi tiết đơn hàng",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const handleAddRow = () => {
    setDetails((prev) => [
      ...prev,
      {
        temp_id: Math.random().toString(36),
        sku_id: "",
        quantity: 1,
        unit_price: 0,
        discount_rate: 0,
        discount_amount: 0,
        tax_rate: 0,
        tax_amount: 0,
        total_amount: 0,
        product_status: "Bình thường",
        description: "",
      },
    ]);
  };

  const handleRemoveRow = (tempId: string) => {
    setDetails((prev) => prev.filter((d) => d.temp_id !== tempId));
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        const importedDetails: any[] = [];
        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || row.length === 0) continue;

          const productName = String(row[1] || "").trim();
          const quantity = parseFloat(row[5] || "1");
          const unitPrice = parseFloat(row[6] || "0");
          const discountRate =
            parseFloat(
              String(row[7] || "0")
                .replace("%", "")
                .trim(),
            ) || 0;

          if (!productName) continue;

          const matchedProduct = products.find(
            (p) =>
              p.product_name.toLowerCase() === productName.toLowerCase() ||
              (p.sku_code &&
                p.sku_code.toLowerCase() === productName.toLowerCase()),
          );

          const finalPrice = unitPrice || matchedProduct?.unit_price || 0;
          const discountAmount = finalPrice * quantity * (discountRate / 100);
          const amountAfterDiscount = quantity * finalPrice - discountAmount;
          const taxRate = matchedProduct?.tax_rate || 0;
          const taxAmount = amountAfterDiscount * (taxRate / 100);
          const totalInfo = amountAfterDiscount + taxAmount;

          importedDetails.push({
            temp_id: Math.random().toString(36),
            sku_id: matchedProduct ? matchedProduct.sku_id : "",
            description: !matchedProduct ? productName : "",
            quantity,
            unit_price: finalPrice,
            discount_rate: discountRate,
            discount_amount: discountAmount,
            tax_rate: taxRate,
            tax_amount: taxAmount,
            total_amount: totalInfo,
            product_status: "Bình thường",
          });
        }

        if (importedDetails.length > 0) {
          const existingValid = details.filter(
            (d) => d.sku_id || d.description,
          );
          setDetails([...existingValid, ...importedDetails]);
          toast({
            title: "Nhập file thành công",
            description: `Đã tải lên ${importedDetails.length} dòng dữ liệu.`,
          });
        } else {
          toast({
            title: "File trống",
            description: "Không tìm thấy dữ liệu hợp lệ trong file Excel.",
          });
        }
      } catch (err: any) {
        toast({
          title: "Lỗi đọc file",
          description: "File Excel không đúng định dạng. " + err.message,
          variant: "destructive",
        });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleDetailChange = (tempId: string, field: string, value: any) => {
    const index = details.findIndex((d) => d.temp_id === tempId);
    if (index === -1) return;
    const newDetails = [...details];
    const row = { ...newDetails[index] };

    if (field === "sku_id") {
      const prod = products.find((p) => p.sku_id === value);
      if (prod) {
        row.sku_id = value;
        row.unit_price = prod.unit_price || 0;
        row.tax_rate = prod.tax_rate || 0; // copy tax rate from master
      }
    } else {
      row[field] = value;
    }

    const qty = parseFloat(row.quantity) || 0;
    const price = parseFloat(row.unit_price) || 0;

    const amountBeforeDiscount = qty * price;
    let discountRate = parseFloat(row.discount_rate) || 0;
    let discountAmount = parseFloat(row.discount_amount) || 0;
    let taxRate = parseFloat(row.tax_rate) || 0;

    if (field === "discount_rate") {
      discountAmount = amountBeforeDiscount * (discountRate / 100);
      row.discount_amount = discountAmount;
    } else if (field === "discount_amount") {
      discountRate =
        amountBeforeDiscount > 0
          ? (parseFloat(value) / amountBeforeDiscount) * 100
          : 0;
      row.discount_rate = discountRate;
      discountAmount = parseFloat(value) || 0;
    } else {
      discountAmount = amountBeforeDiscount * (discountRate / 100);
      row.discount_amount = discountAmount;
    }

    const amountAfterDiscount = amountBeforeDiscount - discountAmount;

    if (field === "tax_rate") {
      row.tax_amount = amountAfterDiscount * (taxRate / 100);
    } else if (field === "tax_amount") {
      taxRate =
        amountAfterDiscount > 0
          ? (parseFloat(value) / amountAfterDiscount) * 100
          : 0;
      row.tax_rate = taxRate;
    } else {
      row.tax_amount = amountAfterDiscount * (taxRate / 100);
    }

    row.total_amount = amountAfterDiscount + (parseFloat(row.tax_amount) || 0);

    newDetails[index] = row;
    setDetails(newDetails);
  };

  const calculateTotals = () => {
    return details.reduce(
      (acc, row) => {
        acc.total_amount +=
          (parseFloat(row.quantity) || 0) * (parseFloat(row.unit_price) || 0);
        acc.total_discount += parseFloat(row.discount_amount) || 0;
        acc.total_tax += parseFloat(row.tax_amount) || 0;
        acc.final_amount += parseFloat(row.total_amount) || 0;
        return acc;
      },
      { total_amount: 0, total_discount: 0, total_tax: 0, final_amount: 0 },
    );
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      if (!header.customer_id) throw new Error("Vui lòng chọn khách hàng");
      if (!header.order_date) throw new Error("Vui lòng chọn ngày lập");

      const totals = calculateTotals();
      let currentOrderId = orderId;

      const orderPayload = {
        order_code: header.order_code,
        customer_id: header.customer_id,
        order_date: header.order_date,
        delivery_date: header.delivery_date || null,
        status: header.status,
        notes: header.notes,
        total_amount: totals.total_amount,
        total_discount: totals.total_discount,
        total_tax: totals.total_tax,
        final_amount: totals.final_amount,
        updated_at: new Date().toISOString(),
      };

      if (!currentOrderId) {
        const { data, error } = await supabase
          .from("sale_orders")
          .insert([orderPayload])
          .select("order_id")
          .single();
        if (error) throw error;
        currentOrderId = data.order_id;
      } else {
        const { error } = await supabase
          .from("sale_orders")
          .update(orderPayload)
          .eq("order_id", currentOrderId);
        if (error) throw error;
      }

      if (orderId) {
        await supabase
          .from("sale_order_details")
          .delete()
          .eq("order_id", currentOrderId);
      }

      const validDetails = details
        .filter((d) => d.sku_id || d.description)
        .map((d) => ({
          order_id: currentOrderId,
          sku_id: d.sku_id || null,
          quantity: d.quantity,
          unit_price: d.unit_price,
          discount_rate: d.discount_rate || 0,
          discount_amount: d.discount_amount || 0,
          tax_rate: d.tax_rate || 0,
          tax_amount: d.tax_amount || 0,
          total_amount: d.total_amount || 0,
          product_status: d.product_status || "Bình thường",
          description: d.description || "",
        }));

      if (validDetails.length > 0) {
        const { error: detErr } = await supabase
          .from("sale_order_details")
          .insert(validDetails);
        if (detErr) throw detErr;
      }

      toast({ title: "Thành công", description: "Đã lưu đơn hàng" });
      onSaved();
    } catch (err: any) {
      toast({
        title: "Lỗi lưu đơn",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const totals = calculateTotals();
  function formatMoney(num: number) {
    return new Intl.NumberFormat("vi-VN").format(num || 0);
  }

  const visibleDetails = [...details].filter((row) => {
    if (!detailSearch) return true;
    const searchLower = detailSearch.toLowerCase();
    const productName =
      products.find((p) => p.sku_id === row.sku_id)?.product_name ||
      row.description ||
      "";
    return productName.toLowerCase().includes(searchLower);
  });

  if (detailSort) {
    visibleDetails.sort((a, b) => {
      let valA: any = a[detailSort.key];
      let valB: any = b[detailSort.key];
      if (detailSort.key === "product_name") {
        valA =
          products.find((p) => p.sku_id === a.sku_id)?.product_name ||
          a.description ||
          "";
        valB =
          products.find((p) => p.sku_id === b.sku_id)?.product_name ||
          b.description ||
          "";
      }
      if (valA < valB) return detailSort.direction === "asc" ? -1 : 1;
      if (valA > valB) return detailSort.direction === "asc" ? 1 : -1;
      return 0;
    });
  }

  const handleDetailSort = (key: string) => {
    setDetailSort((prev) => {
      if (prev?.key === key)
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      return { key, direction: "asc" };
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#FAFBF9]">
      <input
        type="file"
        className="hidden"
        ref={fileInputRef}
        onChange={handleImportExcel}
        accept=".xlsx,.xls,.csv"
      />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <h3 className="text-sm font-bold text-[#1A6B3C] border-b pb-2 mb-4">
            Thông tin chung
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label className="text-xs font-bold text-[#888]">
                Mã đơn hàng
              </Label>
              <Input
                value={header.order_code}
                onChange={(e) =>
                  setHeader({ ...header, order_code: e.target.value })
                }
                className="h-8 text-sm font-bold"
              />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs font-bold text-[#888]">
                Khách hàng
              </Label>
              <CustomerCombobox
                value={header.customer_id}
                onChange={(v) => setHeader({ ...header, customer_id: v })}
                customers={customers}
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-[#888]">Ngày lập</Label>
              <Input
                type="date"
                value={header.order_date}
                onChange={(e) =>
                  setHeader({ ...header, order_date: e.target.value })
                }
                className="h-8 text-sm"
              />
            </div>
            <div className="col-span-1 md:col-span-4">
              <Label className="text-xs font-bold text-[#888]">
                Ghi chú đơn hàng
              </Label>
              <Input
                value={header.notes}
                onChange={(e) =>
                  setHeader({ ...header, notes: e.target.value })
                }
                className="h-8 text-sm"
                placeholder="Nhập ghi chú đơn hàng..."
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
          <div className="bg-[#FAFBF9] p-3 border-b flex justify-between items-center">
            <h3 className="text-sm font-bold text-[#1A6B3C]">
              Chi tiết hàng hóa
            </h3>
            <div className="flex items-center gap-3">
              <div className="relative w-48">
                <Search className="absolute left-2.5 top-1.5 h-3.5 w-3.5 text-[#888]" />
                <Input
                  placeholder="Tìm theo tên..."
                  className="pl-8 h-7 text-xs bg-white border-input"
                  value={detailSearch}
                  onChange={(e) => setDetailSearch(e.target.value)}
                />
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs bg-white text-[#1A6B3C] border-[#1A6B3C] hover:bg-[#F0F7F3]"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-3 h-3 mr-1" /> Import Excel
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs bg-[#1A6B3C] text-white border-[#1A6B3C] hover:bg-[#155730] hover:text-white"
                onClick={handleAddRow}
              >
                <Plus className="w-3 h-3 mr-1" /> Thêm dòng
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table className="text-xs min-w-[1200px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8 px-2">#</TableHead>
                  <TableHead
                    className="w-[200px] cursor-pointer"
                    onClick={() => handleDetailSort("product_name")}
                  >
                    Sản phẩm{" "}
                    {detailSort?.key === "product_name" && (
                      <ArrowUpDown className="inline w-3 h-3" />
                    )}
                  </TableHead>
                  <TableHead className="w-24 px-1">Trạng thái</TableHead>
                  <TableHead className="w-16 px-1 text-right">SL</TableHead>
                  <TableHead className="w-24 px-1 text-right">
                    Đơn giá
                  </TableHead>
                  <TableHead className="w-16 px-1 text-right">% G/G</TableHead>
                  <TableHead className="w-24 px-1 text-right">
                    Tiền G/G
                  </TableHead>
                  <TableHead className="w-16 px-1 text-right">% VAT</TableHead>
                  <TableHead className="w-24 px-1 text-right">
                    Tiền VAT
                  </TableHead>
                  <TableHead className="w-24 px-1 text-right font-bold">
                    Thành tiền
                  </TableHead>
                  <TableHead className="w-32 px-1">Ghi chú</TableHead>
                  <TableHead className="w-8 px-1 text-center">Xóa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleDetails.map((row, idx) => (
                  <TableRow key={row.temp_id} className="p-0">
                    <TableCell className="px-2">{idx + 1}</TableCell>
                    <TableCell className="p-1">
                      {row.description && !row.sku_id ? (
                        <div
                          className="text-xs font-medium text-orange-600 truncate"
                          title="MAPPING FAILED: Not in DB"
                        >
                          ⚠ {row.description}
                        </div>
                      ) : (
                        <ProductCombobox
                          value={row.sku_id}
                          onChange={(v) =>
                            handleDetailChange(row.temp_id, "sku_id", v)
                          }
                          products={products}
                        />
                      )}
                    </TableCell>
                    <TableCell className="p-1">
                      <select
                        className="w-full text-xs h-8 border rounded px-1"
                        value={row.product_status || "Bình thường"}
                        onChange={(e) =>
                          handleDetailChange(
                            row.temp_id,
                            "product_status",
                            e.target.value,
                          )
                        }
                      >
                        <option value="Bình thường">Bình thường</option>
                        <option value="Tốt">Tốt</option>
                        <option value="Bù hàng">Bù hàng</option>
                        <option value="Thiếu hàng">Thiếu hàng</option>
                      </select>
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        className="h-8 text-xs text-right font-mono"
                        value={row.quantity}
                        onChange={(e) =>
                          handleDetailChange(
                            row.temp_id,
                            "quantity",
                            e.target.value,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        type="number"
                        min="0"
                        step="1000"
                        className="h-8 text-xs text-right font-mono"
                        value={row.unit_price}
                        onChange={(e) =>
                          handleDetailChange(
                            row.temp_id,
                            "unit_price",
                            e.target.value,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        className="h-8 text-xs text-right font-mono text-orange-600"
                        value={Math.round(row.discount_rate * 10) / 10}
                        onChange={(e) =>
                          handleDetailChange(
                            row.temp_id,
                            "discount_rate",
                            e.target.value,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        type="number"
                        min="0"
                        step="1000"
                        className="h-8 text-xs text-right font-mono text-orange-600"
                        value={Math.round(row.discount_amount)}
                        onChange={(e) =>
                          handleDetailChange(
                            row.temp_id,
                            "discount_amount",
                            e.target.value,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        className="h-8 text-xs text-right font-mono text-red-600"
                        value={Math.round(row.tax_rate * 10) / 10}
                        onChange={(e) =>
                          handleDetailChange(
                            row.temp_id,
                            "tax_rate",
                            e.target.value,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        type="number"
                        min="0"
                        step="1000"
                        className="h-8 text-xs text-right font-mono text-red-600"
                        value={Math.round(row.tax_amount)}
                        onChange={(e) =>
                          handleDetailChange(
                            row.temp_id,
                            "tax_amount",
                            e.target.value,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell className="p-1 text-right font-mono font-bold text-[#1A6B3C] align-middle">
                      {formatMoney(row.total_amount)}
                    </TableCell>
                    <TableCell className="p-1">
                      <Input
                        className="h-8 text-xs"
                        placeholder="Ghi chú..."
                        value={row.description || ""}
                        onChange={(e) =>
                          handleDetailChange(
                            row.temp_id,
                            "description",
                            e.target.value,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell className="p-1 text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => handleRemoveRow(row.temp_id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      <div className="bg-white border-t p-4 flex justify-between items-center z-10 shadow-[0_-4px_6px_-4px_rgba(0,0,0,0.1)]">
        <Button variant="outline" className="h-9 w-24" onClick={onClose}>
          Huỷ
        </Button>
        <div className="flex gap-4 sm:gap-8 items-center bg-[#F0F7F3] px-6 py-2 rounded-lg border border-[#E8F5E9] overflow-x-auto">
          <div className="text-right">
            <div className="text-[10px] text-[#888] font-bold uppercase">
              Cộng tiền hàng
            </div>
            <div className="font-mono text-sm">
              {formatMoney(totals.total_amount)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-orange-600 font-bold uppercase">
              Trừ Giảm giá
            </div>
            <div className="font-mono text-sm text-orange-600">
              {formatMoney(totals.total_discount)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-red-600 font-bold uppercase">
              Cộng Tiền thuế
            </div>
            <div className="font-mono text-sm text-red-600">
              {formatMoney(totals.total_tax)}
            </div>
          </div>
          <div className="text-right ml-2 border-l pl-4 border-[#1A6B3C]/30">
            <div className="text-[10px] text-[#1A6B3C] font-bold uppercase">
              Tổng cộng thanh toán
            </div>
            <div className="font-mono text-xl font-bold text-[#1A6B3C] leading-none">
              {formatMoney(totals.final_amount)}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="h-9 border-[#1A6B3C] text-[#1A6B3C] hover:bg-[#F0F7F3]"
            onClick={() => window.print()}
          >
            <Printer className="w-4 h-4 mr-2" /> Lưu & In
          </Button>
          <Button
            className="h-9 bg-[#1A6B3C] hover:bg-[#155730] text-white"
            onClick={handleSave}
            disabled={isSaving}
          >
            <Save className="w-4 h-4 mr-2" />{" "}
            {isSaving ? "Đang lưu..." : "Lưu Nháp"}
          </Button>
        </div>
      </div>
    </div>
  );
}
