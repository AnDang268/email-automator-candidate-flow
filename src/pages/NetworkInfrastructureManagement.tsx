import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Search, Plus, Download, Upload, Wifi, Router, Server,
  Shield, Globe, DollarSign, AlertTriangle, CheckCircle,
  Eye, EyeOff, Copy, ExternalLink, Settings, Network
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { NetworkInfrastructureImportService } from '@/services/networkInfrastructureImportService';

// Types based on your Google Sheets structure
interface NetworkDevice {
  id: string;
  location: string;
  ip_address: string;
  admin_username: string;
  admin_password: string;
  wifi_name: string;
  wifi_password: string;
  isp_provider: string;           // Nhà mạng
  service_package: string;        // Gói cước
  notes: string;
  device_type: string;
  status: string;
  monthly_cost?: number;
  installation_date?: string;
}

interface NetworkStats {
  total_devices: number;
  active_devices: number;
  wifi_networks: number;
  total_monthly_cost: number;
  isp_providers: number;
}

export default function NetworkInfrastructureManagement() {
  const { profile } = useAuth();
  const { toast } = useToast();
  
  // State management
  const [devices, setDevices] = useState<NetworkDevice[]>([]);
  const [stats, setStats] = useState<NetworkStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [importService] = useState(new NetworkInfrastructureImportService());
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  
  // Your Google Sheets URL
  const googleSheetsUrl = 'https://docs.google.com/spreadsheets/d/1K0uPaNLMLqzrbmtihhvQkGdBTzm_htK9p6ZS-H5bvxA/edit?usp=sharing';

  // Load network devices data
  const loadNetworkDevices = useCallback(async () => {
    try {
      setLoading(true);
      
      // Mock data based on your Google Sheets structure
      const mockDevices: NetworkDevice[] = [
        {
          id: '1',
          location: 'Văn phòng',
          ip_address: '192.168.11.1',
          admin_username: 'admin',
          admin_password: 'Admin@123',
          wifi_name: 'Kien Thanh Tin Co., Ltd.',
          wifi_password: 'ktt@2024',
          isp_provider: 'FPT',
          service_package: 'SGAAW2',
          notes: 'VNPT đang cài đặt chạy...',
          device_type: 'ROUTER',
          status: 'ACTIVE',
          monthly_cost: 500000,
          installation_date: '2024-01-15'
        },
        {
          id: '2',
          location: 'Modem VNPT (vp)',
          ip_address: '',
          admin_username: 'admin',
          admin_password: 'admin@ktt',
          wifi_name: '',
          wifi_password: '',
          isp_provider: 'VNPT',
          service_package: 'kienthanhtin',
          notes: 'admin/admin@ktt',
          device_type: 'MODEM',
          status: 'ACTIVE',
          monthly_cost: 300000,
          installation_date: '2024-02-01'
        }
      ];
      
      setDevices(mockDevices);
      
      // Calculate stats
      const mockStats: NetworkStats = {
        total_devices: mockDevices.length,
        active_devices: mockDevices.filter(d => d.status === 'ACTIVE').length,
        wifi_networks: mockDevices.filter(d => d.wifi_name).length,
        total_monthly_cost: mockDevices.reduce((sum, d) => sum + (d.monthly_cost || 0), 0),
        isp_providers: new Set(mockDevices.map(d => d.isp_provider).filter(Boolean)).size
      };
      
      setStats(mockStats);
      
    } catch (error) {
      console.error('Error loading network devices:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách thiết bị mạng",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Analyze current Google Sheets
  const analyzeGoogleSheets = useCallback(async () => {
    try {
      setAnalyzing(true);
      
      const result = await importService.analyzeCurrentStructure(googleSheetsUrl);
      setAnalysisResult(result);
      
      toast({
        title: "Phân tích thành công",
        description: `Phát hiện ${result.columns.length} cột dữ liệu`
      });
      
    } catch (error) {
      toast({
        title: "Lỗi phân tích",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setAnalyzing(false);
    }
  }, [importService, toast]);

  // Import from Google Sheets
  const importFromGoogleSheets = useCallback(async () => {
    try {
      const result = await importService.importFromGoogleSheets(googleSheetsUrl);
      
      if (result.success) {
        toast({
          title: "Import thành công!",
          description: `Đã import ${result.imported_count} thiết bị mạng`
        });
        loadNetworkDevices(); // Reload data
      } else {
        toast({
          title: "Import có lỗi",
          description: `${result.failed_count} dòng bị lỗi`,
          variant: "destructive"
        });
      }
      
    } catch (error) {
      toast({
        title: "Lỗi import",
        description: error.message,
        variant: "destructive"
      });
    }
  }, [importService, toast, loadNetworkDevices]);

  // Load data on mount
  useEffect(() => {
    loadNetworkDevices();
  }, [loadNetworkDevices]);

  // Filter devices
  const filteredDevices = devices.filter(device => {
    const searchLower = searchTerm.toLowerCase();
    return device.location.toLowerCase().includes(searchLower) ||
           device.ip_address.toLowerCase().includes(searchLower) ||
           device.wifi_name.toLowerCase().includes(searchLower) ||
           device.isp_provider.toLowerCase().includes(searchLower);
  });

  // Get device type icon
  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case 'ROUTER': return <Router className="h-4 w-4" />;
      case 'MODEM': return <Globe className="h-4 w-4" />;
      case 'SWITCH': return <Network className="h-4 w-4" />;
      case 'WIFI_ROUTER': return <Wifi className="h-4 w-4" />;
      case 'ACCESS_POINT': return <Wifi className="h-4 w-4" />;
      default: return <Server className="h-4 w-4" />;
    }
  };

  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Đã copy",
      description: "Thông tin đã được copy vào clipboard"
    });
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">🌐 Quản Lý Hạ Tầng Mạng & IT</h1>
          <p className="text-muted-foreground">
            Quản lý thiết bị mạng, WiFi, ISP và hợp đồng dịch vụ
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={analyzeGoogleSheets} disabled={analyzing}>
            {analyzing ? 'Đang phân tích...' : 'Phân tích Google Sheets'}
          </Button>
          <Button onClick={importFromGoogleSheets}>
            <Upload className="h-4 w-4 mr-2" />
            Import từ Google Sheets
          </Button>
        </div>
      </div>

      {/* Analysis Result */}
      {analysisResult && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <div><strong>📊 Phân tích Google Sheets:</strong></div>
              <div>• Phát hiện {analysisResult.columns.length} cột: {analysisResult.columns.join(', ')}</div>
              <div>• {analysisResult.sampleData.length} dòng dữ liệu mẫu</div>
              <div className="mt-2">
                <strong>💡 Đề xuất:</strong>
                <ul className="list-disc list-inside text-sm mt-1">
                  {analysisResult.recommendations.map((rec: string, index: number) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Tổng thiết bị</p>
                  <p className="text-2xl font-bold">{stats.total_devices}</p>
                </div>
                <Server className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Đang hoạt động</p>
                  <p className="text-2xl font-bold text-green-600">{stats.active_devices}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Mạng WiFi</p>
                  <p className="text-2xl font-bold text-purple-600">{stats.wifi_networks}</p>
                </div>
                <Wifi className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Nhà mạng</p>
                  <p className="text-2xl font-bold text-orange-600">{stats.isp_providers}</p>
                </div>
                <Globe className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Chi phí/tháng</p>
                  <p className="text-lg font-bold">{formatCurrency(stats.total_monthly_cost)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex justify-between items-center">
            <div className="flex-1 mr-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm theo location, IP, WiFi name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowPasswords(!showPasswords)}
              >
                {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showPasswords ? 'Ẩn' : 'Hiện'} mật khẩu
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Network Devices Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>🌐 Hạ Tầng Mạng & IT</CardTitle>
              <CardDescription>
                {filteredDevices.length} thiết bị mạng được tìm thấy
              </CardDescription>
            </div>
            <Button 
              onClick={() => window.open(googleSheetsUrl, '_blank')}
              variant="outline"
              size="sm"
            >
              <ExternalLink className="h-4 w-4 mr-1" />
              Mở Google Sheets
            </Button>
          </div>
        </CardHeader>
        
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p>Đang tải dữ liệu mạng...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Vị trí</th>
                    <th className="text-left p-2">IP Address</th>
                    <th className="text-left p-2">Admin Account</th>
                    <th className="text-left p-2">WiFi Network</th>
                    <th className="text-left p-2">ISP</th>
                    <th className="text-left p-2">Gói cước</th>
                    <th className="text-left p-2">Chi phí</th>
                    <th className="text-left p-2">Trạng thái</th>
                    <th className="text-left p-2">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevices.map((device) => (
                    <tr key={device.id} className="border-b hover:bg-muted/50">
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          {getDeviceIcon(device.device_type)}
                          <div>
                            <div className="font-medium">{device.location}</div>
                            <Badge variant="outline" className="text-xs mt-1">
                              {device.device_type}
                            </Badge>
                          </div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm">{device.ip_address || '-'}</span>
                          {device.ip_address && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => copyToClipboard(device.ip_address)}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{device.admin_username}</span>
                            {device.admin_username && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => copyToClipboard(device.admin_username)}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-mono">
                              {showPasswords ? device.admin_password : '••••••••'}
                            </span>
                            {device.admin_password && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => copyToClipboard(device.admin_password)}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-2">
                        {device.wifi_name ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Wifi className="h-3 w-3" />
                              <span className="text-sm">{device.wifi_name}</span>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => copyToClipboard(device.wifi_name)}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-mono">
                                {showPasswords ? device.wifi_password : '••••••••'}
                              </span>
                              {device.wifi_password && (
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => copyToClipboard(device.wifi_password)}
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="p-2">
                        <Badge variant="secondary" className="text-xs">
                          {device.isp_provider}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <div className="text-sm">{device.service_package}</div>
                      </td>
                      <td className="p-2">
                        <div className="text-sm">
                          {device.monthly_cost ? formatCurrency(device.monthly_cost) : '-'}
                        </div>
                      </td>
                      <td className="p-2">
                        <Badge className={`text-xs ${
                          device.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {device.status}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm">
                            Chi tiết
                          </Button>
                          <Button variant="ghost" size="sm">
                            Sửa
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {filteredDevices.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Không tìm thấy thiết bị mạng nào</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Google Sheets Integration Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <ExternalLink className="h-4 w-4" />
            Tích Hợp Google Sheets
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Google Sheets URL:</span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.open(googleSheetsUrl, '_blank')}
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Mở Sheet
              </Button>
            </div>
            
            <div className="text-xs text-muted-foreground">
              <strong>Cấu trúc hiện tại:</strong> Location, IP, Admin Credentials, WiFi Info, ISP, Package, Notes
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={analyzeGoogleSheets}>
                📊 Phân tích dữ liệu
              </Button>
              <Button variant="outline" size="sm" onClick={importFromGoogleSheets}>
                📥 Import ngay
              </Button>
              <Button variant="outline" size="sm">
                🔄 Đồng bộ tự động
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Warning */}
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <strong>🔒 Bảo mật:</strong> Dữ liệu chứa thông tin nhạy cảm (passwords, network credentials). 
          Đảm bảo chỉ những người có quyền mới được truy cập.
        </AlertDescription>
      </Alert>
    </div>
  );
}