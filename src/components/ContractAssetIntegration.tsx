import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Package,
  FileText,
  Wrench,
  Shield,
  Calendar,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  ArrowRight,
  Link,
  ExternalLink,
} from "lucide-react";

// Types
interface ContractAssetRelationship {
  contract: {
    id: string;
    contract_number: string;
    contract_title: string;
    contract_type: string;
    counterparty_name: string;
    contract_value: number;
    start_date: string;
    end_date: string;
    status: string;
  };
  assets: Array<{
    id: string;
    asset_code: string;
    asset_name: string;
    category: string;
    purchase_price?: number;
    maintenance_cost?: number;
    warranty_claims?: number;
    relationship_type: string;
  }>;
  financial_summary: {
    total_asset_value: number;
    total_maintenance_cost: number;
    warranty_savings: number;
    roi_percentage: number;
  };
}

interface ContractAssetIntegrationProps {
  contractId?: string;
  assetId?: string;
  viewMode?: "contract_view" | "asset_view" | "integrated_view";
}

export const ContractAssetIntegration: React.FC<
  ContractAssetIntegrationProps
> = ({ contractId, assetId, viewMode = "integrated_view" }) => {
  const [relationships, setRelationships] = useState<
    ContractAssetRelationship[]
  >([]);
  const [loading, setLoading] = useState(true);

  // Mock data for demonstration
  useEffect(() => {
    const mockRelationships: ContractAssetRelationship[] = [
      {
        contract: {
          id: "1",
          contract_number: "PRIT2024001",
          contract_title: "Hợp đồng mua laptop cho phòng IT",
          contract_type: "PROCUREMENT",
          counterparty_name: "FPT Shop",
          contract_value: 150000000,
          start_date: "2024-01-01",
          end_date: "2024-12-31",
          status: "ACTIVE",
        },
        assets: [
          {
            id: "1",
            asset_code: "IT001",
            asset_name: 'MacBook Pro 16" - Nguyễn Văn A',
            category: "HARDWARE",
            purchase_price: 50000000,
            maintenance_cost: 2000000,
            warranty_claims: 1,
            relationship_type: "PURCHASE",
          },
          {
            id: "2",
            asset_code: "IT002",
            asset_name: 'MacBook Pro 16" - Trần Thị B',
            category: "HARDWARE",
            purchase_price: 50000000,
            maintenance_cost: 1500000,
            warranty_claims: 0,
            relationship_type: "PURCHASE",
          },
          {
            id: "3",
            asset_code: "IT003",
            asset_name: 'Dell Monitor 27" 4K',
            category: "HARDWARE",
            purchase_price: 12000000,
            maintenance_cost: 500000,
            warranty_claims: 1,
            relationship_type: "PURCHASE",
          },
        ],
        financial_summary: {
          total_asset_value: 112000000,
          total_maintenance_cost: 4000000,
          warranty_savings: 3500000,
          roi_percentage: 96.4,
        },
      },
      {
        contract: {
          id: "2",
          contract_number: "MTOP2024001",
          contract_title: "Hợp đồng bảo trì thiết bị văn phòng",
          contract_type: "MAINTENANCE",
          counterparty_name: "Canon Vietnam",
          contract_value: 24000000,
          start_date: "2024-01-01",
          end_date: "2024-12-31",
          status: "ACTIVE",
        },
        assets: [
          {
            id: "4",
            asset_code: "OP001",
            asset_name: "Máy photocopy Canon ImageRunner",
            category: "OFFICE_EQUIPMENT",
            purchase_price: 15000000,
            maintenance_cost: 3500000,
            warranty_claims: 2,
            relationship_type: "MAINTENANCE",
          },
          {
            id: "5",
            asset_code: "OP002",
            asset_name: "Máy in Canon LBP6030",
            category: "OFFICE_EQUIPMENT",
            purchase_price: 3000000,
            maintenance_cost: 800000,
            warranty_claims: 0,
            relationship_type: "MAINTENANCE",
          },
        ],
        financial_summary: {
          total_asset_value: 18000000,
          total_maintenance_cost: 4300000,
          warranty_savings: 1200000,
          roi_percentage: 83.3,
        },
      },
    ];

    setRelationships(mockRelationships);
    setLoading(false);
  }, []);

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Get contract type info
  const getContractTypeInfo = (type: string) => {
    switch (type) {
      case "PROCUREMENT":
        return {
          icon: <Package className="h-4 w-4" />,
          color: "bg-blue-100 text-blue-800",
          label: "Mua sắm",
        };
      case "MAINTENANCE":
        return {
          icon: <Wrench className="h-4 w-4" />,
          color: "bg-orange-100 text-orange-800",
          label: "Bảo trì",
        };
      case "WARRANTY":
        return {
          icon: <Shield className="h-4 w-4" />,
          color: "bg-green-100 text-green-800",
          label: "Bảo hành",
        };
      case "SERVICE":
        return {
          icon: <Users className="h-4 w-4" />,
          color: "bg-purple-100 text-purple-800",
          label: "Dịch vụ",
        };
      default:
        return {
          icon: <FileText className="h-4 w-4" />,
          color: "bg-gray-100 text-gray-800",
          label: type,
        };
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
        <p>Đang tải dữ liệu tích hợp...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">🔗 Tích Hợp Hợp Đồng & Tài Sản</h2>
          <p className="text-muted-foreground">
            Xem mối liên kết giữa hợp đồng và tài sản được quản lý
          </p>
        </div>
        <Button variant="outline">
          <ExternalLink className="h-4 w-4 mr-2" />
          Xem chi tiết
        </Button>
      </div>

      {/* Integration Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {relationships.map((relationship) => {
          const typeInfo = getContractTypeInfo(
            relationship.contract.contract_type,
          );

          return (
            <Card key={relationship.contract.id} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {typeInfo.icon}
                    <div>
                      <CardTitle className="text-sm">
                        {relationship.contract.contract_number}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {relationship.contract.counterparty_name}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge className={`text-xs ${typeInfo.color}`}>
                    {typeInfo.label}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Contract Summary */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">📋 Thông tin hợp đồng</h4>
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Giá trị:</span>
                      <span className="font-medium">
                        {formatCurrency(relationship.contract.contract_value)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Thời hạn:</span>
                      <span>
                        {new Date(
                          relationship.contract.end_date,
                        ).toLocaleDateString("vi-VN")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Trạng thái:</span>
                      <Badge variant="outline" className="text-xs h-4">
                        {relationship.contract.status}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Related Assets */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm flex items-center gap-1">
                    <Package className="h-3 w-3" />
                    Tài sản liên quan ({relationship.assets.length})
                  </h4>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {relationship.assets.map((asset) => (
                      <div
                        key={asset.id}
                        className="flex items-center justify-between text-xs p-2 bg-muted/50 rounded"
                      >
                        <div>
                          <div className="font-medium">{asset.asset_code}</div>
                          <div className="text-muted-foreground">
                            {asset.asset_name}
                          </div>
                        </div>
                        <div className="text-right">
                          {asset.purchase_price && (
                            <div>{formatCurrency(asset.purchase_price)}</div>
                          )}
                          {asset.maintenance_cost &&
                            asset.maintenance_cost > 0 && (
                              <div className="text-orange-600">
                                BT: {formatCurrency(asset.maintenance_cost)}
                              </div>
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm flex items-center gap-1">
                    <DollarSign className="h-3 w-3" />
                    Tổng kết tài chính
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="text-center p-2 bg-blue-50 rounded">
                      <div className="font-medium text-blue-600">
                        {formatCurrency(
                          relationship.financial_summary.total_asset_value,
                        )}
                      </div>
                      <div className="text-muted-foreground">Giá trị TS</div>
                    </div>
                    <div className="text-center p-2 bg-orange-50 rounded">
                      <div className="font-medium text-orange-600">
                        {formatCurrency(
                          relationship.financial_summary.total_maintenance_cost,
                        )}
                      </div>
                      <div className="text-muted-foreground">Chi phí BT</div>
                    </div>
                    <div className="text-center p-2 bg-green-50 rounded">
                      <div className="font-medium text-green-600">
                        {formatCurrency(
                          relationship.financial_summary.warranty_savings,
                        )}
                      </div>
                      <div className="text-muted-foreground">Tiết kiệm BH</div>
                    </div>
                    <div className="text-center p-2 bg-purple-50 rounded">
                      <div className="font-medium text-purple-600">
                        {relationship.financial_summary.roi_percentage.toFixed(
                          1,
                        )}
                        %
                      </div>
                      <div className="text-muted-foreground">ROI</div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <FileText className="h-3 w-3 mr-1" />
                    Hợp đồng
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1">
                    <Package className="h-3 w-3 mr-1" />
                    Tài sản
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Detailed Integration Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link className="h-5 w-5" />
            Phân Tích Tích Hợp Chi Tiết
          </CardTitle>
          <CardDescription>
            Phân tích mối liên kết giữa hợp đồng và tài sản theo từng loại
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="procurement" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="procurement">Mua sắm</TabsTrigger>
              <TabsTrigger value="maintenance">Bảo trì</TabsTrigger>
              <TabsTrigger value="warranty">Bảo hành</TabsTrigger>
              <TabsTrigger value="lifecycle">Lifecycle</TabsTrigger>
            </TabsList>

            {/* Procurement Analysis */}
            <TabsContent value="procurement" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Hợp Đồng Mua Sắm → Tài Sản
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {relationships
                        .filter(
                          (r) => r.contract.contract_type === "PROCUREMENT",
                        )
                        .map((rel) => (
                          <div
                            key={rel.contract.id}
                            className="border rounded p-3"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium text-sm">
                                {rel.contract.contract_number}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {rel.assets.length} tài sản
                              </Badge>
                            </div>
                            <div className="text-xs text-muted-foreground mb-2">
                              {rel.contract.contract_title}
                            </div>
                            <div className="flex justify-between text-xs">
                              <span>Giá trị HĐ:</span>
                              <span className="font-medium">
                                {formatCurrency(rel.contract.contract_value)}
                              </span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span>Giá trị TS:</span>
                              <span className="font-medium">
                                {formatCurrency(
                                  rel.financial_summary.total_asset_value,
                                )}
                              </span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span>Hiệu quả:</span>
                              <span
                                className={`font-medium ${
                                  rel.financial_summary.roi_percentage > 95
                                    ? "text-green-600"
                                    : rel.financial_summary.roi_percentage > 85
                                      ? "text-yellow-600"
                                      : "text-red-600"
                                }`}
                              >
                                {rel.financial_summary.roi_percentage.toFixed(
                                  1,
                                )}
                                %
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">
                      📊 Thống Kê Mua Sắm
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm">Tổng hợp đồng mua sắm:</span>
                        <span className="font-medium">
                          {
                            relationships.filter(
                              (r) => r.contract.contract_type === "PROCUREMENT",
                            ).length
                          }
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Tổng tài sản được mua:</span>
                        <span className="font-medium">
                          {relationships
                            .filter(
                              (r) => r.contract.contract_type === "PROCUREMENT",
                            )
                            .reduce((sum, r) => sum + r.assets.length, 0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Tổng giá trị:</span>
                        <span className="font-medium">
                          {formatCurrency(
                            relationships
                              .filter(
                                (r) =>
                                  r.contract.contract_type === "PROCUREMENT",
                              )
                              .reduce(
                                (sum, r) => sum + r.contract.contract_value,
                                0,
                              ),
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">ROI trung bình:</span>
                        <span className="font-medium text-green-600">
                          {(
                            relationships
                              .filter(
                                (r) =>
                                  r.contract.contract_type === "PROCUREMENT",
                              )
                              .reduce(
                                (sum, r) =>
                                  sum + r.financial_summary.roi_percentage,
                                0,
                              ) /
                            relationships.filter(
                              (r) => r.contract.contract_type === "PROCUREMENT",
                            ).length
                          ).toFixed(1)}
                          %
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Maintenance Analysis */}
            <TabsContent value="maintenance" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Wrench className="h-4 w-4" />
                      Hợp Đồng Bảo Trì → Thiết Bị
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {relationships
                        .filter(
                          (r) => r.contract.contract_type === "MAINTENANCE",
                        )
                        .map((rel) => (
                          <div
                            key={rel.contract.id}
                            className="border rounded p-3"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium text-sm">
                                {rel.contract.contract_number}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {rel.assets.length} thiết bị
                              </Badge>
                            </div>
                            <div className="text-xs text-muted-foreground mb-2">
                              {rel.contract.counterparty_name}
                            </div>
                            <div className="space-y-1 text-xs">
                              <div className="flex justify-between">
                                <span>Chi phí HĐ:</span>
                                <span>
                                  {formatCurrency(rel.contract.contract_value)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>Chi phí BT thực tế:</span>
                                <span>
                                  {formatCurrency(
                                    rel.financial_summary
                                      .total_maintenance_cost,
                                  )}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>Hiệu quả:</span>
                                <span
                                  className={
                                    rel.financial_summary
                                      .total_maintenance_cost <=
                                    rel.contract.contract_value
                                      ? "text-green-600"
                                      : "text-red-600"
                                  }
                                >
                                  {rel.financial_summary
                                    .total_maintenance_cost <=
                                  rel.contract.contract_value
                                    ? "Trong ngân sách"
                                    : "Vượt ngân sách"}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">
                      🔧 Hiệu Quả Bảo Trì
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {relationships
                        .filter(
                          (r) => r.contract.contract_type === "MAINTENANCE",
                        )
                        .flatMap((r) => r.assets)
                        .map((asset) => (
                          <div
                            key={asset.id}
                            className="flex justify-between items-center text-xs"
                          >
                            <div>
                              <div className="font-medium">
                                {asset.asset_code}
                              </div>
                              <div className="text-muted-foreground">
                                {asset.asset_name}
                              </div>
                            </div>
                            <div className="text-right">
                              <div>
                                {formatCurrency(asset.maintenance_cost || 0)}
                              </div>
                              <div className="text-muted-foreground">
                                {asset.warranty_claims || 0} claims
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Warranty Analysis */}
            <TabsContent value="warranty" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Phân Tích Bảo Hành
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-green-50 rounded">
                      <div className="text-2xl font-bold text-green-600">
                        {formatCurrency(
                          relationships.reduce(
                            (sum, r) =>
                              sum + r.financial_summary.warranty_savings,
                            0,
                          ),
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Tổng tiết kiệm từ BH
                      </div>
                    </div>
                    <div className="text-center p-4 bg-blue-50 rounded">
                      <div className="text-2xl font-bold text-blue-600">
                        {relationships
                          .flatMap((r) => r.assets)
                          .reduce(
                            (sum, a) => sum + (a.warranty_claims || 0),
                            0,
                          )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Tổng claims BH
                      </div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded">
                      <div className="text-2xl font-bold text-purple-600">
                        {(
                          (relationships.reduce(
                            (sum, r) =>
                              sum + r.financial_summary.warranty_savings,
                            0,
                          ) /
                            relationships.reduce(
                              (sum, r) =>
                                sum + r.financial_summary.total_asset_value,
                              0,
                            )) *
                          100
                        ).toFixed(1)}
                        %
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Tỷ lệ tiết kiệm
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Asset Lifecycle */}
            <TabsContent value="lifecycle" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Lifecycle Tài Sản
                  </CardTitle>
                  <CardDescription>
                    Theo dõi vòng đời tài sản từ mua sắm đến thanh lý
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {relationships
                      .flatMap((r) => r.assets)
                      .map((asset) => (
                        <div key={asset.id} className="border rounded p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h4 className="font-medium">
                                {asset.asset_code} - {asset.asset_name}
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {asset.category}
                              </p>
                            </div>
                            <Badge variant="outline">
                              {asset.relationship_type}
                            </Badge>
                          </div>

                          {/* Lifecycle Timeline */}
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                              <span>Mua sắm</span>
                            </div>
                            <ArrowRight className="h-3 w-3 text-muted-foreground" />
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                              <span>Sử dụng</span>
                            </div>
                            <ArrowRight className="h-3 w-3 text-muted-foreground" />
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-orange-600 rounded-full"></div>
                              <span>Bảo trì</span>
                            </div>
                            <ArrowRight className="h-3 w-3 text-muted-foreground" />
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-purple-600 rounded-full"></div>
                              <span>Bảo hành</span>
                            </div>
                            <ArrowRight className="h-3 w-3 text-muted-foreground" />
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                              <span>Thanh lý</span>
                            </div>
                          </div>

                          {/* Cost Breakdown */}
                          <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                            <div className="text-center p-2 bg-blue-50 rounded">
                              <div className="font-medium">
                                {formatCurrency(asset.purchase_price || 0)}
                              </div>
                              <div className="text-muted-foreground">
                                Giá mua
                              </div>
                            </div>
                            <div className="text-center p-2 bg-orange-50 rounded">
                              <div className="font-medium">
                                {formatCurrency(asset.maintenance_cost || 0)}
                              </div>
                              <div className="text-muted-foreground">
                                Chi phí BT
                              </div>
                            </div>
                            <div className="text-center p-2 bg-green-50 rounded">
                              <div className="font-medium">
                                {asset.warranty_claims || 0}
                              </div>
                              <div className="text-muted-foreground">
                                BH claims
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
