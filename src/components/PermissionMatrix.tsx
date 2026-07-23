import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Download,
  Filter,
  Grid3x3,
  Check,
  X,
  Minus,
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
} from "lucide-react";

interface Role {
  code: string;
  name: string;
  permissions: Record<string, any>;
  color?: string;
}

interface Permission {
  id: string;
  code: string;
  name: string;
  path: string;
  module: string;
  level: number;
  parent_id?: string;
  metadata?: any;
}

interface PermissionNode {
  code: string;
  name: string;
  path: string;
  level: number;
  children: PermissionNode[];
  actions?: string[];
}

interface MatrixRow {
  code: string;
  name: string;
  path: string;
  level: number;
  indent: number;
  type: "module" | "page" | "tab" | "action";
  isExpandable: boolean;
}

const PermissionMatrix: React.FC = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [granularStructure, setGranularStructure] = useState<
    Record<string, any>
  >({});

  // UI State
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [showOnlyDifferences, setShowOnlyDifferences] = useState(false);
  const [viewMode, setViewMode] = useState<"basic" | "granular" | "all">("all");
  const [filterModule, setFilterModule] = useState<string>("all");

  // Fetch data
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch roles with permissions
      const { data: rolesData, error: rolesError } = await supabase
        .from("roles")
        .select("*")
        .order("sort_order", { ascending: false });

      if (rolesError) throw rolesError;

      // Load permissions for each role
      const rolesWithPerms = await Promise.all(
        (rolesData || []).map(async (role) => {
          const { data: perms } = await supabase.rpc(
            "get_role_permissions_relational",
            {
              p_role_code: role.code,
            },
          );
          return {
            ...role,
            permissions: perms || {},
          };
        }),
      );

      setRoles(rolesWithPerms);
      setSelectedRoles(rolesWithPerms.slice(0, 4).map((r) => r.code)); // Select first 4 roles by default

      // Fetch granular permission structure
      const { data: structure } = await supabase.rpc(
        "get_permission_structure",
      );
      if (structure) {
        setGranularStructure(structure);
      }

      // Fetch all permissions for filtering
      const { data: permsData } = await supabase
        .from("permissions")
        .select("*")
        .order("level", { ascending: true })
        .order("path", { ascending: true });

      setPermissions(permsData || []);

      toast({
        title: "Thành công",
        description: "Đã tải dữ liệu phân quyền",
      });
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu phân quyền",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Build matrix rows from granular structure
  const matrixRows = useMemo(() => {
    const rows: MatrixRow[] = [];

    if (!granularStructure || Object.keys(granularStructure).length === 0) {
      return rows;
    }

    // Filter by module if selected
    const modules =
      filterModule === "all"
        ? Object.entries(granularStructure)
        : Object.entries(granularStructure).filter(
            ([key]) => key === filterModule,
          );

    modules.forEach(([moduleKey, moduleConfig]: [string, any]) => {
      const isModuleExpanded = expandedNodes.has(moduleKey);

      // Add module row
      rows.push({
        code: moduleKey,
        name: moduleConfig.label || moduleKey,
        path: moduleKey,
        level: 0,
        indent: 0,
        type: "module",
        isExpandable: true,
      });

      if (!isModuleExpanded) return;

      // Add pages
      Object.entries(moduleConfig.pages || {}).forEach(
        ([pageKey, pageConfig]: [string, any]) => {
          const pagePath = `${moduleKey}.${pageKey}`;
          const isPageExpanded = expandedNodes.has(pagePath);

          rows.push({
            code: pageKey,
            name: pageConfig.label || pageKey,
            path: pagePath,
            level: 1,
            indent: 1,
            type: "page",
            isExpandable: !!(pageConfig.tabs || pageConfig.actions),
          });

          if (!isPageExpanded) return;

          // Check if page has tabs or direct actions
          if (pageConfig.tabs) {
            // Page has tabs
            Object.entries(pageConfig.tabs).forEach(
              ([tabKey, tabConfig]: [string, any]) => {
                const tabPath = `${pagePath}.${tabKey}`;
                const isTabExpanded = expandedNodes.has(tabPath);

                rows.push({
                  code: tabKey,
                  name: tabConfig.label || tabKey,
                  path: tabPath,
                  level: 2,
                  indent: 2,
                  type: "tab",
                  isExpandable: !!(
                    tabConfig.actions && tabConfig.actions.length > 0
                  ),
                });

                if (!isTabExpanded) return;

                // Add tab actions
                (tabConfig.actions || []).forEach((action: string) => {
                  rows.push({
                    code: action,
                    name: getActionLabel(action),
                    path: `${tabPath}.${action}`,
                    level: 3,
                    indent: 3,
                    type: "action",
                    isExpandable: false,
                  });
                });
              },
            );
          } else if (pageConfig.actions) {
            // Page has direct actions (no tabs)
            (pageConfig.actions || []).forEach((action: string) => {
              rows.push({
                code: action,
                name: getActionLabel(action),
                path: `${pagePath}.${action}`,
                level: 2,
                indent: 2,
                type: "action",
                isExpandable: false,
              });
            });
          }
        },
      );
    });

    return rows;
  }, [granularStructure, expandedNodes, filterModule]);

  // Get action label in Vietnamese
  const getActionLabel = (action: string): string => {
    const labels: Record<string, string> = {
      view: "👁️ Xem",
      add: "➕ Thêm",
      edit: "✏️ Sửa",
      delete: "🗑️ Xóa",
      export: "📤 Xuất",
      import: "📥 Nhập",
      create: "🆕 Tạo",
      invite: "✉️ Mời",
      sync: "🔄 Đồng bộ",
      assign: "👤 Phân bổ",
      reorder: "↕️ Sắp xếp",
    };
    return labels[action] || action;
  };

  // Check if role has permission for a path
  const hasPermission = (role: Role, path: string): boolean | null => {
    const parts = path.split(".");
    let current: any = role.permissions;

    for (const part of parts) {
      if (current === undefined || current === null) return false;
      current = current[part];
    }

    if (typeof current === "boolean") return current;
    if (typeof current === "object" && current !== null) return null; // Intermediate node
    return false;
  };

  // Get permission icon
  const getPermissionIcon = (hasPermission: boolean | null) => {
    if (hasPermission === true) {
      return <Check className="w-4 h-4 text-green-600 mx-auto" />;
    } else if (hasPermission === false) {
      return <X className="w-4 h-4 text-red-400 mx-auto" />;
    } else {
      return <Minus className="w-4 h-4 text-gray-300 mx-auto" />;
    }
  };

  // Toggle node expansion
  const toggleNode = (path: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedNodes(newExpanded);
  };

  // Expand all nodes
  const expandAll = () => {
    const allPaths = new Set<string>();
    matrixRows.forEach((row) => {
      if (row.isExpandable) {
        allPaths.add(row.path);
      }
    });
    setExpandedNodes(allPaths);
  };

  // Collapse all nodes
  const collapseAll = () => {
    setExpandedNodes(new Set());
  };

  // Export to CSV
  const exportToCSV = () => {
    const headers = [
      "Quyền",
      ...selectedRoles.map((code) => {
        const role = roles.find((r) => r.code === code);
        return role?.name || code;
      }),
    ];

    const csvRows = [headers.join(",")];

    matrixRows.forEach((row) => {
      const indent = "  ".repeat(row.indent);
      const rowData = [
        `"${indent}${row.name}"`,
        ...selectedRoles.map((roleCode) => {
          const role = roles.find((r) => r.code === roleCode);
          if (!role) return "❌";
          const hasPerm = hasPermission(role, row.path);
          return hasPerm === true ? "✅" : hasPerm === false ? "❌" : "➖";
        }),
      ];
      csvRows.push(rowData.join(","));
    });

    const csv = csvRows.join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `permission-matrix-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();

    toast({
      title: "Thành công",
      description: "Đã xuất ma trận phân quyền ra file CSV",
    });
  };

  // Get available modules
  const availableModules = useMemo(() => {
    return Object.keys(granularStructure || {}).map((key) => ({
      key,
      label: granularStructure[key]?.label || key,
    }));
  }, [granularStructure]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải dữ liệu phân quyền...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Grid3x3 className="w-8 h-8" />
            Ma trận Phân quyền
          </h1>
          <p className="text-gray-600 mt-2">
            Xem và so sánh phân quyền giữa các roles theo Module, Page, Tab và
            Action
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchData} variant="outline" disabled={loading}>
            🔄 Làm mới
          </Button>
          <Button onClick={exportToCSV} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Xuất CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Bộ lọc và Cài đặt
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Role Selection */}
          <div>
            <Label className="text-base font-semibold mb-2 block">
              Chọn Roles để hiển thị:
            </Label>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {roles.map((role) => (
                <label
                  key={role.code}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedRoles.includes(role.code)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedRoles([...selectedRoles, role.code]);
                      } else {
                        setSelectedRoles(
                          selectedRoles.filter((c) => c !== role.code),
                        );
                      }
                    }}
                    className="rounded"
                  />
                  <Badge
                    style={{ backgroundColor: role.color }}
                    className="text-white text-xs"
                  >
                    {role.name}
                  </Badge>
                </label>
              ))}
            </div>
          </div>

          {/* Module Filter */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Lọc theo Module:</Label>
              <Select value={filterModule} onValueChange={setFilterModule}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Tất cả modules" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả modules</SelectItem>
                  {availableModules.map((module) => (
                    <SelectItem key={module.key} value={module.key}>
                      {module.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end gap-2">
              <Button variant="outline" onClick={expandAll} className="flex-1">
                <ChevronDown className="w-4 h-4 mr-2" />
                Mở rộng tất cả
              </Button>
              <Button
                variant="outline"
                onClick={collapseAll}
                className="flex-1"
              >
                <ChevronRight className="w-4 h-4 mr-2" />
                Thu gọn tất cả
              </Button>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={showOnlyDifferences}
                  onCheckedChange={setShowOnlyDifferences}
                />
                <span className="text-sm">Chỉ hiện khác biệt</span>
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Permission Matrix Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Ma trận Phân quyền Chi tiết
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({matrixRows.length} mục, {selectedRoles.length} roles)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto border rounded-lg">
            <Table>
              <TableHeader className="bg-gray-50 sticky top-0 z-10">
                <TableRow>
                  <TableHead className="w-96 font-bold">
                    Quyền (Permission)
                  </TableHead>
                  {selectedRoles.map((roleCode) => {
                    const role = roles.find((r) => r.code === roleCode);
                    return (
                      <TableHead
                        key={roleCode}
                        className="text-center min-w-[120px]"
                      >
                        <div className="flex flex-col items-center gap-1">
                          <Badge
                            style={{ backgroundColor: role?.color }}
                            className="text-white text-xs"
                          >
                            {role?.name}
                          </Badge>
                          <code className="text-xs text-gray-500">
                            {roleCode}
                          </code>
                        </div>
                      </TableHead>
                    );
                  })}
                </TableRow>
              </TableHeader>
              <TableBody>
                {matrixRows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={selectedRoles.length + 1}
                      className="text-center py-12"
                    >
                      <div className="text-gray-500">
                        <Grid3x3 className="w-16 h-16 mx-auto mb-4 opacity-30" />
                        <p className="text-lg font-medium">
                          Không có dữ liệu phân quyền
                        </p>
                        <p className="text-sm">
                          Vui lòng kiểm tra kết nối database hoặc chọn module
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  matrixRows.map((row, index) => {
                    // Check if this row has differences across roles
                    const permissions = selectedRoles.map((roleCode) => {
                      const role = roles.find((r) => r.code === roleCode);
                      return role ? hasPermission(role, row.path) : false;
                    });

                    const hasAllSame = permissions.every(
                      (p) => p === permissions[0],
                    );
                    if (showOnlyDifferences && hasAllSame) return null;

                    const isExpanded = expandedNodes.has(row.path);
                    const bgColor =
                      row.level === 0
                        ? "bg-blue-50"
                        : row.level === 1
                          ? "bg-gray-50"
                          : "bg-white";

                    return (
                      <TableRow
                        key={`${row.path}-${index}`}
                        className={bgColor}
                      >
                        <TableCell className="font-medium">
                          <div
                            className="flex items-center gap-2"
                            style={{ paddingLeft: `${row.indent * 24}px` }}
                          >
                            {row.isExpandable && (
                              <button
                                onClick={() => toggleNode(row.path)}
                                className="hover:bg-gray-200 rounded p-1"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4" />
                                ) : (
                                  <ChevronRight className="w-4 h-4" />
                                )}
                              </button>
                            )}
                            {!row.isExpandable && <span className="w-6" />}
                            <span
                              className={
                                row.level === 0 ? "font-bold text-base" : ""
                              }
                            >
                              {row.name}
                            </span>
                            {row.level === 0 && (
                              <Badge variant="outline" className="text-xs">
                                Module
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        {selectedRoles.map((roleCode) => {
                          const role = roles.find((r) => r.code === roleCode);
                          if (!role) return <TableCell key={roleCode} />;

                          const hasPerm = hasPermission(role, row.path);

                          return (
                            <TableCell key={roleCode} className="text-center">
                              {getPermissionIcon(hasPerm)}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Legend */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold mb-3">Chú giải:</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-600" />
                <span>Có quyền</span>
              </div>
              <div className="flex items-center gap-2">
                <X className="w-4 h-4 text-red-400" />
                <span>Không có quyền</span>
              </div>
              <div className="flex items-center gap-2">
                <Minus className="w-4 h-4 text-gray-300" />
                <span>Chưa định nghĩa</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PermissionMatrix;
