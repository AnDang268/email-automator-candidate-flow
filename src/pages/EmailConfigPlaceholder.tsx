import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, Settings, ArrowRight, Clock } from "lucide-react";
import { NavLink } from "react-router-dom";

const EmailConfigPlaceholder: React.FC = () => {
  return (
    <div className="container mx-auto max-w-[1170px] py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Mail className="w-8 h-8 text-blue-600" />
            Cấu hình Email
            <Badge
              variant="outline"
              className="text-xs bg-yellow-50 text-yellow-700"
            >
              <Clock className="w-3 h-3 mr-1" />
              Đang phát triển
            </Badge>
          </h1>
          <p className="text-gray-600 mt-2">
            Cấu hình gửi email tự động cho hệ thống
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Coming Soon Card */}
        <Card className="border-2 border-dashed border-blue-200 bg-blue-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <Settings className="w-5 h-5" />
              Tính năng sắp có
            </CardTitle>
            <CardDescription>
              Chúng tôi đang phát triển tính năng cấu hình email tự động
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900">
                Các tính năng sẽ có:
              </h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Cấu hình SMTP providers (Gmail, Outlook, Custom)</li>
                <li>• Templates email tự động</li>
                <li>• Gửi email thông báo ứng viên</li>
                <li>• Tracking email delivery</li>
                <li>• Email scheduling</li>
              </ul>
            </div>

            <div className="pt-4 border-t">
              <p className="text-xs text-gray-500">
                💡 Hiện tại bạn có thể quản lý các tính năng khác trong hệ thống
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-gray-800">
              Các tính năng có sẵn
            </CardTitle>
            <CardDescription>
              Truy cập các tính năng quản lý khác trong hệ thống
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <NavLink
                to="/users"
                className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Mail className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium">Người dùng & Phân quyền</p>
                    <p className="text-sm text-gray-500">
                      Quản lý tài khoản người dùng
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </NavLink>

              <NavLink
                to="/master-data"
                className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <Settings className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium">Quản lý danh mục</p>
                    <p className="text-sm text-gray-500">
                      Cấu hình dữ liệu master
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </NavLink>

              <NavLink
                to="/"
                className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Mail className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-medium">Dashboard</p>
                    <p className="text-sm text-gray-500">
                      Xem tổng quan hệ thống
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </NavLink>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EmailConfigPlaceholder;
