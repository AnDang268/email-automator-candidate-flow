import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Save, RefreshCw, Link as LinkIcon, DatabaseZap } from "lucide-react";
import { MisaIntegrationService } from "@/services/misaIntegrationService";

const MISA_KEYS = [
  "MISA_AMIS_ACT_APP_ID",
  "MISA_AMIS_ACT_ACCESS_CODE",
  "MISA_AMIS_ACT_ORG_CODE",
  "MISA_AMIS_ACT_BASE_URL",
];

export function MisaConfigPanel() {
  const [configs, setConfigs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingCus, setSyncingCus] = useState(false);
  const [syncingProd, setSyncingProd] = useState(false);
  const [syncingGroups, setSyncingGroups] = useState(false);
  const [syncingUnits, setSyncingUnits] = useState(false);
  const [syncingCusGroups, setSyncingCusGroups] = useState(false);
  const [syncingWarehouses, setSyncingWarehouses] = useState(false);
  const { toast } = useToast();

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value, encrypted_value, is_encrypted")
        .in("key", MISA_KEYS);

      if (error) throw error;

      const configMap: Record<string, any> = {};
      MISA_KEYS.forEach((k) => {
        const found = data?.find((d) => d.key === k);
        configMap[k] = found
          ? found.is_encrypted
            ? found.encrypted_value
            : found.value
          : "";
      });
      setConfigs(configMap);
    } catch (err: any) {
      toast({
        title: "Lỗi tải cấu hình MISA",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfigs();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const userId = user?.id;

      for (const key of MISA_KEYS) {
        const val = configs[key] || "";
        const isEncrypted =
          key.includes("ACCESS_CODE") || key.includes("ACCESS_TOKEN");

        const { data: existing } = await supabase
          .from("app_config")
          .select("id")
          .eq("key", key)
          .maybeSingle();

        const payload = {
          key: key,
          category: "misa",
          data_type: "string",
          is_encrypted: isEncrypted,
          is_public: false,
          is_active: true,
          value: isEncrypted ? null : val,
          encrypted_value: isEncrypted ? val : null,
          updated_at: new Date().toISOString(),
          updated_by: userId,
        };

        if (existing) {
          await supabase
            .from("app_config")
            .update(payload)
            .eq("id", existing.id);
        } else {
          await supabase
            .from("app_config")
            .insert([{ ...payload, created_by: userId }]);
        }
      }

      toast({
        title: "Lưu thành công",
        description: "Đã cập nhật cấu hình MISA AMIS vào database",
      });
    } catch (err: any) {
      toast({
        title: "Lỗi lưu cấu hình",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSyncCustomers = async () => {
    setSyncingCus(true);
    try {
      const data = await MisaIntegrationService.syncCustomers();
      console.log("MISA Customers:", data);
      toast({
        title: "Fetch Khách hàng thành công",
        description:
          "Đã gọi API thành công, mời xem Log Console. (Cần MAP data vào Supabase)",
      });
    } catch (err: any) {
      toast({
        title: "Lỗi fetch Khách hàng",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSyncingCus(false);
    }
  };

  const handleSyncProducts = async () => {
    setSyncingProd(true);
    try {
      const data = await MisaIntegrationService.syncProducts();
      console.log("MISA Products:", data);
      toast({
        title: "Fetch Vật tư thành công",
        description:
          "Đã gọi API thành công, mời xem Log Console. (Cần MAP data vào Supabase)",
      });
    } catch (err: any) {
      toast({
        title: "Lỗi fetch Vật tư",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSyncingProd(false);
    }
  };

  const handleSyncGroups = async () => {
    setSyncingGroups(true);
    try {
      const data = await MisaIntegrationService.syncGroups();
      console.log("Groups Data:", data);
      toast({
        title: "Fetch Nhóm V/T thành công",
        description: "Đã gọi API thành công, mời xem Log Console.",
      });
    } catch (err: any) {
      toast({
        title: "Lỗi fetch Nhóm V/T",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSyncingGroups(false);
    }
  };

  const handleSyncUnits = async () => {
    setSyncingUnits(true);
    try {
      const data = await MisaIntegrationService.syncUnits();
      console.log("Units Data:", data);
      toast({
        title: "Fetch Đơn vị tính thành công",
        description: "Đã gọi API thành công, mời xem Log Console.",
      });
    } catch (err: any) {
      toast({
        title: "Lỗi fetch Đơn vị tính",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSyncingUnits(false);
    }
  };

  const handleSyncCusGroups = async () => {
    setSyncingCusGroups(true);
    try {
      const data = await MisaIntegrationService.syncCustomerGroups();
      console.log("Customer Groups Data:", data);
      toast({
        title: "Fetch Nhóm KH thành công",
        description: "Đã gọi API thành công, mời xem Log Console.",
      });
    } catch (err: any) {
      toast({
        title: "Lỗi fetch Nhóm KH",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSyncingCusGroups(false);
    }
  };

  const handleSyncWarehouses = async () => {
    setSyncingWarehouses(true);
    try {
      const data = await MisaIntegrationService.syncWarehouses();
      console.log("Warehouses Data:", data);
      toast({
        title: "Fetch Kho thành công",
        description: "Đã gọi API thành công, mời xem Log Console.",
      });
    } catch (err: any) {
      toast({
        title: "Lỗi fetch Kho",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSyncingWarehouses(false);
    }
  };

  if (loading)
    return (
      <div className="p-8 text-center">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-green-600" />
      </div>
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LinkIcon className="w-5 h-5 text-[#1A6B3C]" />
          MISA AMIS Integration
        </CardTitle>
        <CardDescription>
          Cấu hình thông số kết nối tới MISA AMIS Kế toán (Master Data) lưu
          trong Database (app_config)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Base URL</Label>
          <Input
            value={configs["MISA_AMIS_ACT_BASE_URL"] || ""}
            onChange={(e) =>
              setConfigs({ ...configs, MISA_AMIS_ACT_BASE_URL: e.target.value })
            }
            placeholder="Ví dụ: https://actapp.misa.vn"
          />
        </div>
        <div className="space-y-2">
          <Label>App ID</Label>
          <Input
            value={configs["MISA_AMIS_ACT_APP_ID"] || ""}
            onChange={(e) =>
              setConfigs({ ...configs, MISA_AMIS_ACT_APP_ID: e.target.value })
            }
            placeholder="Nhập App ID (Client ID)"
          />
        </div>
        <div className="space-y-2">
          <Label>Organization Code (ORG_CODE)</Label>
          <Input
            value={configs["MISA_AMIS_ACT_ORG_CODE"] || ""}
            onChange={(e) =>
              setConfigs({ ...configs, MISA_AMIS_ACT_ORG_CODE: e.target.value })
            }
            placeholder="Tên hoặc mã Tổ chức/Công ty"
          />
        </div>
        <div className="space-y-2">
          <Label>Access Code (Mã hóa)</Label>
          <Input
            type="password"
            value={configs["MISA_AMIS_ACT_ACCESS_CODE"] || ""}
            onChange={(e) =>
              setConfigs({
                ...configs,
                MISA_AMIS_ACT_ACCESS_CODE: e.target.value,
              })
            }
            placeholder="Nhập Access Code (Mã này sẽ được mã hóa khi lưu)"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Access Code sẽ được lưu dưới dạng mã hóa (Encrypted) trong Database.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 items-center pt-4 mt-4 border-t border-dashed">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-[#1A6B3C] hover:bg-[#155730] text-white"
          >
            {saving ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Lưu cấu hình MISA
          </Button>

          <Button
            onClick={handleSyncCustomers}
            disabled={syncingCus || saving}
            variant="outline"
            className="border-blue-500 text-blue-600 hover:bg-blue-50"
          >
            {syncingCus ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <DatabaseZap className="w-4 h-4 mr-2" />
            )}
            Sync Danh Mục Khách Hàng
          </Button>

          <Button
            onClick={handleSyncProducts}
            disabled={syncingProd || saving}
            variant="outline"
            className="border-orange-500 text-orange-600 hover:bg-orange-50"
          >
            {syncingProd ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <DatabaseZap className="w-4 h-4 mr-2" />
            )}
            Sync Danh Mục Vật Tư
          </Button>

          <Button
            onClick={handleSyncGroups}
            disabled={syncingGroups || saving}
            variant="outline"
            className="border-purple-500 text-purple-600 hover:bg-purple-50"
          >
            {syncingGroups ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <DatabaseZap className="w-4 h-4 mr-2" />
            )}
            Sync Nhóm V/T
          </Button>

          <Button
            onClick={handleSyncUnits}
            disabled={syncingUnits || saving}
            variant="outline"
            className="border-green-500 text-green-600 hover:bg-green-50"
          >
            {syncingUnits ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <DatabaseZap className="w-4 h-4 mr-2" />
            )}
            Sync Đơn vị tính
          </Button>

          <Button
            onClick={handleSyncCusGroups}
            disabled={syncingCusGroups || saving}
            variant="outline"
            className="border-cyan-500 text-cyan-600 hover:bg-cyan-50"
          >
            {syncingCusGroups ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <DatabaseZap className="w-4 h-4 mr-2" />
            )}
            Sync Nhóm KH
          </Button>

          <Button
            onClick={handleSyncWarehouses}
            disabled={syncingWarehouses || saving}
            variant="outline"
            className="border-amber-500 text-amber-600 hover:bg-amber-50"
          >
            {syncingWarehouses ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <DatabaseZap className="w-4 h-4 mr-2" />
            )}
            Sync Danh mục Kho
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
