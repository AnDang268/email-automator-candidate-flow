/**
 * 📊 Google Sheets Configuration Page
 * 
 * Admin page for managing Google Sheets synchronization
 * configurations for all asset management modules
 */

import { GoogleSheetsConfigManager } from '@/components/GoogleSheetsConfigManager';
import {
  PageHeader,
  ResponsiveContainer,
} from '@/components/ui/responsive-layout';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { 
  Database,
  RefreshCw,
  Settings,
  BarChart3,
  Shield
} from 'lucide-react';
import { usePermissions } from '@/hooks/usePermissions';

export default function GoogleSheetsConfig() {
  const { can } = usePermissions();

  // Restrict access to admin users only
  if (!can.accessAdminFeatures()) {
    return (
      <ResponsiveContainer>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Shield className="w-16 h-16 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Không có quyền truy cập
            </h3>
            <p className="text-gray-500 text-center max-w-md">
              Bạn cần quyền quản trị để truy cập trang cấu hình Google Sheets.
            </p>
          </CardContent>
        </Card>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer>
      <PageHeader
        title="Cấu hình Google Sheets"
        subtitle="Quản lý đồng bộ dữ liệu từ Google Sheets cho tất cả các module quản lý tài sản"
        icon={Database}
      />

      <Tabs defaultValue="configurations" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="configurations" className="flex items-center space-x-2">
            <Settings className="w-4 h-4" />
            <span>Cấu hình</span>
          </TabsTrigger>
          <TabsTrigger value="sync-status" className="flex items-center space-x-2">
            <RefreshCw className="w-4 h-4" />
            <span>Trạng thái đồng bộ</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center space-x-2">
            <BarChart3 className="w-4 h-4" />
            <span>Thống kê</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="configurations" className="space-y-6">
          <GoogleSheetsConfigManager />
        </TabsContent>

        <TabsContent value="sync-status" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Trạng thái đồng bộ</CardTitle>
              <CardDescription>
                Theo dõi tiến trình và kết quả đồng bộ dữ liệu từ các Google Sheets
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                <RefreshCw className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Tính năng theo dõi trạng thái đồng bộ sẽ được phát triển</p>
                <p className="text-sm">Hiện tại bạn có thể xem trạng thái trong tab Cấu hình</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Thống kê đồng bộ</CardTitle>
              <CardDescription>
                Phân tích hiệu suất và xu hướng đồng bộ dữ liệu
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Tính năng thống kê và báo cáo sẽ được phát triển</p>
                <p className="text-sm">Sẽ bao gồm biểu đồ tần suất đồng bộ, tỷ lệ thành công, và xu hướng dữ liệu</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </ResponsiveContainer>
  );
}