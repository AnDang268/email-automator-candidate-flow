import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Bell, Lock, Moon, Shield } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";

export default function SettingsPage() {
    const navigate = useNavigate();
    const { user, profile } = useAuth();

    return (
        <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-3xl mx-auto">
                <div className="mb-6 flex items-center justify-between">
                    <Button
                        variant="ghost"
                        className="text-slate-500 hover:text-slate-900 -ml-4"
                        onClick={() => navigate('/')}
                    >
                        <ArrowLeft className="w-5 h-5 mr-2" />
                        Quay lại Dashboard
                    </Button>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Cài đặt</h1>
                </div>

                <div className="space-y-6">
                    {/* Appearance Settings */}
                    <Card className="shadow-sm border-slate-200">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center gap-2">
                                <Moon className="w-5 h-5 text-purple-500" />
                                Giao diện
                            </CardTitle>
                            <CardDescription>Tùy chỉnh giao diện hiển thị của ứng dụng</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="dark-mode" className="text-base font-medium">Chế độ tối (Dark Mode)</Label>
                                    <p className="text-sm text-slate-500">Chuyển sang giao diện nền tối giúp bảo vệ mắt</p>
                                </div>
                                <Switch id="dark-mode" disabled />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Notification Settings */}
                    <Card className="shadow-sm border-slate-200">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center gap-2">
                                <Bell className="w-5 h-5 text-blue-500" />
                                Thông báo
                            </CardTitle>
                            <CardDescription>Quản lý cách nhận thông báo từ hệ thống</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="email-notif" className="text-base font-medium">Thông báo qua Email</Label>
                                    <p className="text-sm text-slate-500">Nhận email khi có công việc mới hoặc cập nhật quan trọng</p>
                                </div>
                                <Switch id="email-notif" defaultChecked />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="push-notif" className="text-base font-medium">Thông báo đẩy (Push)</Label>
                                    <p className="text-sm text-slate-500">Nhận thông báo ngay trên trình duyệt</p>
                                </div>
                                <Switch id="push-notif" defaultChecked />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Security Settings */}
                    <Card className="shadow-sm border-slate-200">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center gap-2">
                                <Shield className="w-5 h-5 text-green-500" />
                                Bảo mật
                            </CardTitle>
                            <CardDescription>Bảo vệ tài khoản và dữ liệu cá nhân</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label className="text-base font-medium">Đổi mật khẩu</Label>
                                    <p className="text-sm text-slate-500">Cập nhật mật khẩu định kỳ để bảo mật tài khoản</p>
                                </div>
                                <ChangePasswordDialog
                                    userId={user?.id || ""}
                                    userEmail={user?.email || ""}
                                    userName={profile?.full_name || ""}
                                    trigger={<Button variant="outline">Đổi mật khẩu</Button>}
                                />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label className="text-base font-medium">Xác thực 2 lớp (2FA)</Label>
                                    <p className="text-sm text-slate-500">Tăng cường bảo mật đăng nhập</p>
                                </div>
                                <Button variant="outline" disabled>Sắp ra mắt</Button>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="text-center text-sm text-slate-400 pt-6 pb-12">
                        Phiên bản hệ thống v2.1.0 <br />
                        &copy; 2026 Email Automator System
                    </div>
                </div>
            </div>
        </div>
    );
}
