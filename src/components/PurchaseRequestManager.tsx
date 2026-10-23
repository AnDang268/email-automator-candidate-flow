import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import {
  Plus,
  Edit,
  Trash2,
  Search,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  ShoppingCart,
  RefreshCw,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { format } from "date-fns";

export interface PurchaseRequestItem {
  id: string; // local id for form management
  name: string;
  quantity: number;
  estimated_price: number;
  note: string;
}

export interface PurchaseRequest {
  id: string;
  title: string;
  requester_id: string;
  department: string;
  items: PurchaseRequestItem[];
  status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "PURCHASED";
  total_estimated_cost: number;
  note: string;
  created_at: string;
  updated_at: string;
  requester_name?: string;
  budget_item_id?: string;
}

export function PurchaseRequestManager() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [showDialog, setShowDialog] = useState(false);
  const [editingRequest, setEditingRequest] = useState<PurchaseRequest | null>(
    null,
  );

  // Form State
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [note, setNote] = useState("");
  const [items, setItems] = useState<PurchaseRequestItem[]>([]);
  const [budgetItems, setBudgetItems] = useState<any[]>([]);
  const [selectedBudgetItemId, setSelectedBudgetItemId] = useState<
    string | null
  >(null);
  const [submitting, setSubmitting] = useState(false);

  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    loadUserAndRequests();
    loadBudgetItems();

    const handleBudgetUpdate = () => {
      loadBudgetItems();
    };
    window.addEventListener("budget-categories-updated", handleBudgetUpdate);
    return () => {
      window.removeEventListener("budget-categories-updated", handleBudgetUpdate);
    };
  }, []);

  const loadBudgetItems = async () => {
    try {
      const { data, error } = await supabase
        .from("budget_items")
        .select("*")
        .eq("year", new Date().getFullYear())
        .order("name", { ascending: true });
      if (error) throw error;
      setBudgetItems(data || []);
    } catch (err) {
      console.error("Error loading budget items:", err);
    }
  };

  const loadUserAndRequests = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setCurrentUser(user);

      const { data, error } = await supabase
        .from("purchase_requests")
        .select(
          `
          *,
          requester:profiles(full_name)
        `,
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Map requester_name from the join
      const mappedData =
        data?.map((req) => ({
          ...req,
          requester_name: req.requester?.full_name || t("bodReport.unknown"),
        })) || [];

      setRequests(mappedData);
    } catch (err: any) {
      console.error(err);
      toast({
        title: t("purchaseRequests.loadError"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const openNewDialog = () => {
    setEditingRequest(null);
    setTitle("");
    setDepartment("IT"); // Default or auto-fill based on user profile
    setNote("");
    setItems([
      {
        id: crypto.randomUUID(),
        name: "",
        quantity: 1,
        estimated_price: 0,
        note: "",
      },
    ]);
    setSelectedBudgetItemId(null);
    setShowDialog(true);
  };

  const openEditDialog = (req: PurchaseRequest) => {
    setEditingRequest(req);
    setTitle(req.title);
    setDepartment(req.department);
    setNote(req.note || "");
    setItems(req.items || []);
    setSelectedBudgetItemId(req.budget_item_id || null);
    setShowDialog(true);
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        id: crypto.randomUUID(),
        name: "",
        quantity: 1,
        estimated_price: 0,
        note: "",
      },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const handleItemChange = (
    id: string,
    field: keyof PurchaseRequestItem,
    value: any,
  ) => {
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );
  };

  const handleSave = async (submitStatus: "DRAFT" | "PENDING") => {
    try {
      if (!title) {
        toast({
          title: t("purchaseRequests.missingInfo"),
          description: t("purchaseRequests.titleRequired"),
          variant: "destructive",
        });
        return;
      }
      if (items.length === 0 || items.some((i) => !i.name)) {
        toast({
          title: t("purchaseRequests.missingInfo"),
          description: t("purchaseRequests.itemNameRequired"),
          variant: "destructive",
        });
        return;
      }

      setSubmitting(true);
      const totalCost = items.reduce(
        (sum, item) => sum + item.quantity * item.estimated_price,
        0,
      );

      const payload = {
        title,
        department,
        note,
        items,
        total_estimated_cost: totalCost,
        status: submitStatus,
        requester_id: currentUser?.id,
        budget_item_id: selectedBudgetItemId,
      };

      if (editingRequest) {
        const { error } = await supabase
          .from("purchase_requests")
          .update(payload)
          .eq("id", editingRequest.id);
        if (error) throw error;
        toast({
          title: t("common.success"),
          description: t("purchaseRequests.toastSaved"),
        });
      } else {
        const { error } = await supabase
          .from("purchase_requests")
          .insert([payload]);
        if (error) throw error;
        toast({
          title: t("common.success"),
          description: t("purchaseRequests.toastSaved"),
        });
      }

      setShowDialog(false);
      loadUserAndRequests();
    } catch (err: any) {
      console.error(err);
      toast({
        title: t("common.error"),
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const payload: any = { status: newStatus };
      if (newStatus === "APPROVED" || newStatus === "REJECTED") {
        payload.approved_by = currentUser?.id;
        payload.approved_at = new Date().toISOString();
      }
      if (newStatus === "PURCHASED") {
        payload.purchased_at = new Date().toISOString();
      }

      // Update the purchase request status
      const { error } = await supabase
        .from("purchase_requests")
        .update(payload)
        .eq("id", id);

      if (error) throw error;

      toast({
        title: t("common.success"),
        description: t("purchaseRequests.toastStatusUpdated", {
          status: getStatusName(newStatus),
        }),
      });
      loadUserAndRequests();
    } catch (err: any) {
      console.error(err);
      toast({
        title: t("common.error"),
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t("purchaseRequests.confirmDelete"))) return;
    try {
      const { error } = await supabase
        .from("purchase_requests")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast({
        title: t("common.success"),
        description: t("purchaseRequests.toastDeleted"),
      });
      loadUserAndRequests();
    } catch (err: any) {
      toast({
        title: t("common.error"),
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DRAFT":
        return (
          <Badge variant="outline" className="text-gray-500">
            <FileText className="w-3 h-3 mr-1" />{" "}
            {t("purchaseRequests.statusDraft")}
          </Badge>
        );
      case "PENDING":
        return (
          <Badge variant="secondary" className="text-blue-600 bg-blue-100">
            <Clock className="w-3 h-3 mr-1" />{" "}
            {t("purchaseRequests.statusPending")}
          </Badge>
        );
      case "APPROVED":
        return (
          <Badge
            variant="default"
            className="text-green-600 bg-green-100 border-none"
          >
            <CheckCircle className="w-3 h-3 mr-1" />{" "}
            {t("purchaseRequests.statusApproved")}
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />{" "}
            {t("purchaseRequests.statusRejected")}
          </Badge>
        );
      case "PURCHASED":
        return (
          <Badge variant="default" className="bg-purple-600">
            <ShoppingCart className="w-3 h-3 mr-1" />{" "}
            {t("purchaseRequests.statusPurchased")}
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStatusName = (status: string) => {
    const map: any = {
      DRAFT: t("purchaseRequests.statusDraft"),
      PENDING: t("purchaseRequests.statusPending"),
      APPROVED: t("purchaseRequests.statusApproved"),
      REJECTED: t("purchaseRequests.statusRejected"),
      PURCHASED: t("purchaseRequests.statusPurchased"),
    };
    return map[status] || status;
  };

  const filteredRequests = requests.filter(
    (req) =>
      req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (req.requester_name || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-bold flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-primary" />
              {t("purchaseRequests.title")}
            </CardTitle>
            <CardDescription>
              {t("purchaseRequests.description")}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={loadUserAndRequests}>
              <RefreshCw className="w-4 h-4 mr-2" />{" "}
              {t("purchaseRequests.refreshBtn")}
            </Button>
            <Button onClick={openNewDialog}>
              <Plus className="w-4 h-4 mr-2" />{" "}
              {t("purchaseRequests.createBtn")}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 relative max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("purchaseRequests.searchPlaceholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("purchaseRequests.columns.title")}</TableHead>
                  <TableHead>
                    {t("purchaseRequests.columns.requester")}
                  </TableHead>
                  <TableHead>
                    {t("purchaseRequests.columns.itemsCount")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("purchaseRequests.columns.estimatedCost")}
                  </TableHead>
                  <TableHead>{t("purchaseRequests.columns.status")}</TableHead>
                  <TableHead>
                    {t("purchaseRequests.columns.createdAt")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("purchaseRequests.columns.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-8 text-muted-foreground"
                    >
                      {t("purchaseRequests.noRequests")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-medium">{req.title}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span>{req.requester_name}</span>
                          <span className="text-xs text-muted-foreground">
                            {req.department}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {t("purchaseRequests.itemsUnit", {
                          count: req.items?.length || 0,
                        })}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {req.total_estimated_cost
                          ? new Intl.NumberFormat(
                              t("common.language") === "vi" ? "vi-VN" : "en-US",
                              { style: "currency", currency: "VND" },
                            ).format(req.total_estimated_cost)
                          : "-"}
                      </TableCell>
                      <TableCell>{getStatusBadge(req.status)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(req.created_at), "dd/MM/yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {(req.status === "DRAFT" ||
                            req.status === "REJECTED") && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditDialog(req)}
                              >
                                <Edit className="w-4 h-4 text-primary" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(req.id)}
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </>
                          )}
                          {req.status === "PENDING" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-green-200 text-green-700 hover:bg-green-50"
                                onClick={() => updateStatus(req.id, "APPROVED")}
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />{" "}
                                {t("purchaseRequests.approveBtn")}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-red-200 text-red-700 hover:bg-red-50"
                                onClick={() => updateStatus(req.id, "REJECTED")}
                              >
                                <XCircle className="w-4 h-4 mr-1" />{" "}
                                {t("purchaseRequests.rejectBtn")}
                              </Button>
                            </>
                          )}
                          {req.status === "APPROVED" && (
                            <Button
                              variant="default"
                              size="sm"
                              className="bg-purple-600 hover:bg-purple-700"
                              onClick={() => updateStatus(req.id, "PURCHASED")}
                            >
                              <ShoppingCart className="w-4 h-4 mr-1" />{" "}
                              {t("purchaseRequests.purchasedBtn")}
                            </Button>
                          )}
                          {req.status !== "DRAFT" &&
                            req.status !== "REJECTED" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditDialog(req)}
                              >
                                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                              </Button>
                            )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Editor Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-6 pb-2 border-b">
            <DialogTitle>
              {editingRequest &&
              editingRequest.status !== "DRAFT" &&
              editingRequest.status !== "REJECTED"
                ? t("purchaseRequests.detailTitle")
                : editingRequest
                  ? t("purchaseRequests.editTitle")
                  : t("purchaseRequests.createTitle")}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2 md:col-span-1">
                <Label>{t("purchaseRequests.formTitle")}</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("purchaseRequests.formTitlePlaceholder")}
                  disabled={
                    editingRequest?.status === "PENDING" ||
                    editingRequest?.status === "APPROVED" ||
                    editingRequest?.status === "PURCHASED"
                  }
                />
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <Label>{t("purchaseRequests.formDept")}</Label>
                <Input
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  disabled={
                    editingRequest?.status === "PENDING" ||
                    editingRequest?.status === "APPROVED" ||
                    editingRequest?.status === "PURCHASED"
                  }
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>{t("purchaseRequests.formBudget")}</Label>
                <Select
                  value={selectedBudgetItemId || "none"}
                  onValueChange={(val) =>
                    setSelectedBudgetItemId(val === "none" ? null : val)
                  }
                  disabled={
                    editingRequest?.status === "PENDING" ||
                    editingRequest?.status === "APPROVED" ||
                    editingRequest?.status === "PURCHASED"
                  }
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={t("purchaseRequests.formBudgetPlaceholder")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      {t("purchaseRequests.formBudgetNone")}
                    </SelectItem>
                    {budgetItems.map((bi) => (
                      <SelectItem key={bi.id} value={bi.id}>
                        {bi.name} (
                        {new Intl.NumberFormat(
                          t("common.language") === "vi" ? "vi-VN" : "en-US",
                          { style: "currency", currency: "VND" },
                        ).format(bi.planned_amount - bi.actual_spent)}{" "}
                        {t("purchaseRequests.remaining")})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3 border rounded-lg p-4 bg-muted/20">
              <div className="flex justify-between items-center bg-muted/50 p-2 rounded">
                <Label className="font-semibold text-base">
                  {t("purchaseRequests.itemsListTitle")}
                </Label>
                {(!editingRequest ||
                  editingRequest.status === "DRAFT" ||
                  editingRequest.status === "REJECTED") && (
                  <Button variant="outline" size="sm" onClick={handleAddItem}>
                    <Plus className="w-4 h-4 mr-1" />{" "}
                    {t("purchaseRequests.addItemBtn")}
                  </Button>
                )}
              </div>

              <div className="space-y-2">
                {items.map((item, index) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-2 items-center bg-background p-3 rounded border"
                  >
                    <div className="col-span-1 text-center font-medium text-muted-foreground">
                      {index + 1}
                    </div>
                    <div className="col-span-4 space-y-1">
                      <Label className="text-xs">
                        {t("purchaseRequests.itemName")}
                      </Label>
                      <Input
                        value={item.name}
                        onChange={(e) =>
                          handleItemChange(item.id, "name", e.target.value)
                        }
                        placeholder="Laptop..."
                        disabled={
                          editingRequest?.status === "PENDING" ||
                          editingRequest?.status === "APPROVED" ||
                          editingRequest?.status === "PURCHASED"
                        }
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <Label className="text-xs">
                        {t("purchaseRequests.itemQty")}
                      </Label>
                      <Input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(
                            item.id,
                            "quantity",
                            parseInt(e.target.value) || 1,
                          )
                        }
                        disabled={
                          editingRequest?.status === "PENDING" ||
                          editingRequest?.status === "APPROVED" ||
                          editingRequest?.status === "PURCHASED"
                        }
                      />
                    </div>
                    <div className="col-span-3 space-y-1">
                      <Label className="text-xs">
                        {t("purchaseRequests.itemPrice")}
                      </Label>
                      <Input
                        type="number"
                        value={item.estimated_price}
                        onChange={(e) =>
                          handleItemChange(
                            item.id,
                            "estimated_price",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                        disabled={
                          editingRequest?.status === "PENDING" ||
                          editingRequest?.status === "APPROVED" ||
                          editingRequest?.status === "PURCHASED"
                        }
                      />
                    </div>
                    <div className="col-span-1 text-center">
                      {(!editingRequest ||
                        editingRequest.status === "DRAFT" ||
                        editingRequest.status === "REJECTED") &&
                        items.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="mt-5 text-destructive"
                            onClick={() => handleRemoveItem(item.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-right font-bold text-lg mt-4 pr-4 border-t pt-4">
                {t("purchaseRequests.totalEstimated")}{" "}
                <span className="text-primary">
                  {new Intl.NumberFormat(
                    t("common.language") === "vi" ? "vi-VN" : "en-US",
                    { style: "currency", currency: "VND" },
                  ).format(
                    items.reduce(
                      (sum, item) => sum + item.quantity * item.estimated_price,
                      0,
                    ),
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("purchaseRequests.formNotes")}</Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("purchaseRequests.formNotesPlaceholder")}
                disabled={
                  editingRequest?.status === "PENDING" ||
                  editingRequest?.status === "APPROVED" ||
                  editingRequest?.status === "PURCHASED"
                }
              />
            </div>
          </div>
          <DialogFooter className="p-4 border-t bg-muted/5">
            {!editingRequest ||
            editingRequest.status === "DRAFT" ||
            editingRequest.status === "REJECTED" ? (
              <>
                <Button variant="outline" onClick={() => setShowDialog(false)}>
                  {t("common.cancel")}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => handleSave("DRAFT")}
                  disabled={submitting}
                >
                  {t("purchaseRequests.saveDraft")}
                </Button>
                <Button
                  onClick={() => handleSave("PENDING")}
                  disabled={submitting}
                >
                  {submitting && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  {t("purchaseRequests.submitApproval")}
                </Button>
              </>
            ) : (
              <Button onClick={() => setShowDialog(false)}>
                {t("purchaseRequests.close")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
