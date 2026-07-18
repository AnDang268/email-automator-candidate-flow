import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Bell, Lock, Moon, Shield, Palette, Undo2, RotateCcw } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";
import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { 
  ThemeConfig, 
  DEFAULT_THEME_CONFIG, 
  applyThemeConfigToDOM, 
  getContrastColor 
} from "@/components/bod-report/ThemeSettings";

export default function SettingsPage() {
    const navigate = useNavigate();
    const { user, profile } = useAuth();
    const { t, i18n } = useTranslation();
    const { toast } = useToast();
    const currentLanguage = i18n.language || 'vi';

    const [savedConfig, setSavedConfig] = useState<ThemeConfig>(DEFAULT_THEME_CONFIG);
    const [tempConfig, setTempConfig] = useState<ThemeConfig>(DEFAULT_THEME_CONFIG);
    const [hasBackup, setHasBackup] = useState(false);

    // Load configuration on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem("bod-report-theme-config");
            if (stored) {
                const parsed = JSON.parse(stored);
                setSavedConfig(parsed);
                setTempConfig(parsed);
            }
            
            const backup = localStorage.getItem("bod-report-theme-config-backup");
            setHasBackup(!!backup);
        } catch (e) {
            console.error("Failed to load theme config in SettingsPage:", e);
        }

        // Revert to saved config on unmount if not explicitly saved
        return () => {
            try {
                const current = localStorage.getItem("bod-report-theme-config");
                if (current) {
                    applyThemeConfigToDOM(JSON.parse(current));
                } else {
                    applyThemeConfigToDOM(DEFAULT_THEME_CONFIG);
                }
            } catch {}
        };
    }, []);

    // Helper to update temp config and show live preview
    const handleTempConfigChange = (updater: (prev: ThemeConfig) => ThemeConfig) => {
        setTempConfig(prev => {
            const next = updater(prev);
            applyThemeConfigToDOM(next);
            return next;
        });
    };

    // Save configuration
    const handleSaveConfig = () => {
        try {
            const currentStored = localStorage.getItem("bod-report-theme-config");
            if (currentStored) {
                localStorage.setItem("bod-report-theme-config-backup", currentStored);
                setHasBackup(true);
            }

            localStorage.setItem("bod-report-theme-config", JSON.stringify(tempConfig));
            setSavedConfig(tempConfig);
            applyThemeConfigToDOM(tempConfig);

            // Sync languages
            if (tempConfig.language === "English") {
                i18n.changeLanguage("en");
            } else {
                i18n.changeLanguage("vi");
            }

            // Dispatch custom event to trigger updates
            window.dispatchEvent(new CustomEvent("bod-theme-changed", { detail: tempConfig }));

            toast({
                title: "Lưu cấu hình giao diện thành công",
                description: "Các tùy chỉnh nút bấm và phạm vi đồng bộ mới đã được lưu và áp dụng.",
            });
        } catch (e) {
            console.error(e);
            toast({
                title: "Lỗi lưu cấu hình",
                description: "Không thể lưu cấu hình giao diện.",
                variant: "destructive"
            });
        }
    };

    // Revert backup (Undo last save)
    const handleRevertBackup = () => {
        try {
            const backup = localStorage.getItem("bod-report-theme-config-backup");
            if (backup) {
                const parsed = JSON.parse(backup);
                setTempConfig(parsed);
                setSavedConfig(parsed);
                localStorage.setItem("bod-report-theme-config", backup);
                applyThemeConfigToDOM(parsed);

                window.dispatchEvent(new CustomEvent("bod-theme-changed", { detail: parsed }));

                toast({
                    title: "Đã khôi phục thiết lập trước đó",
                    description: "Giao diện đã quay trở về bản lưu gần nhất.",
                });
            }
        } catch (e) {
            console.error(e);
        }
    };

    // Reset to system default
    const handleResetToDefault = () => {
        handleTempConfigChange(() => DEFAULT_THEME_CONFIG);
        toast({
            title: "Đã đặt lại về mặc định",
            description: "Giao diện đã được đưa về cấu hình chuẩn hệ thống. Nhấn 'Lưu' để áp dụng vĩnh viễn.",
        });
    };

    // Revert changes in live preview
    const handleCancelChanges = () => {
        setTempConfig(savedConfig);
        applyThemeConfigToDOM(savedConfig);
        toast({
            title: "Đã hủy các thay đổi chưa lưu",
            description: "Giao diện đã quay về trạng thái đã lưu.",
        });
    };

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
        localStorage.setItem('app-language', lng);
    };

    return (
        <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-3xl mx-auto">
                <div className="mb-6 flex items-center justify-between">
                    <Button
                        variant="ghost"
                        className="text-slate-500 hover:text-slate-900 -ml-4 cursor-pointer"
                        onClick={() => navigate('/')}
                    >
                        <ArrowLeft className="w-5 h-5 mr-2" />
                        {t('common.backToDashboard')}
                    </Button>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('common.settings')}</h1>
                </div>

                <div className="space-y-6">
                    {/* Language Settings */}
                    <Card className="shadow-sm border-slate-200">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center gap-2">
                                <span className="text-xl">🌐</span>
                                {t('common.language')}
                            </CardTitle>
                            <CardDescription>{t('common.languageDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="space-y-0.5">
                                    <Label className="text-base font-medium">
                                        {currentLanguage === 'vi' ? 'Tiếng Việt' : 'English'}
                                    </Label>
                                    <p className="text-sm text-slate-500">
                                        {currentLanguage === 'vi' 
                                            ? 'Chọn ngôn ngữ hiển thị giao diện hệ thống' 
                                            : 'Select the interface language for the system'}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button 
                                        variant={currentLanguage === 'vi' ? 'default' : 'outline'}
                                        onClick={() => changeLanguage('vi')}
                                        className="w-28 font-medium cursor-pointer"
                                    >
                                        Tiếng Việt
                                    </Button>
                                    <Button 
                                        variant={currentLanguage === 'en' ? 'default' : 'outline'}
                                        onClick={() => changeLanguage('en')}
                                        className="w-28 font-medium cursor-pointer"
                                    >
                                        English
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Appearance Settings */}
                    <Card className="shadow-sm border-slate-200">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center gap-2">
                                <Moon className="w-5 h-5 text-purple-500" />
                                {t('common.appearance')}
                            </CardTitle>
                            <CardDescription>{t('common.appearanceDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="dark-mode" className="text-base font-medium">{t('common.darkMode')}</Label>
                                    <p className="text-sm text-slate-500">{t('common.darkModeDesc')}</p>
                                </div>
                                <Switch id="dark-mode" disabled />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Button and General Interface Customization Card */}
                    <Card className="shadow-sm border-slate-200">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center gap-2">
                                <Palette className="w-5 h-5 text-indigo-500" />
                                Thiết kế Nút bấm & Màu sắc Hệ thống
                            </CardTitle>
                            <CardDescription>
                                Tùy chỉnh màu sắc, kích cỡ, bo góc nút bấm và lựa chọn phạm vi đồng bộ cho toàn bộ hệ thống hoặc chỉ riêng báo cáo.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Màu chủ đạo & Độ đậm tiêu đề */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200/60 shadow-sm">
                                <div className="space-y-2">
                                    <Label className="text-sm font-bold flex items-center gap-1.5 text-slate-700">
                                        <span>🎨 Màu chủ đạo Hệ thống</span>
                                    </Label>
                                    <select
                                        value={tempConfig.primaryColor || "Xanh lam"}
                                        onChange={(e) => {
                                            const newColor = e.target.value;
                                            handleTempConfigChange(prev => ({ 
                                                ...prev, 
                                                primaryColor: newColor 
                                            }));
                                        }}
                                        className="w-full h-10 border rounded px-3 text-sm bg-white text-slate-800"
                                    >
                                        <option value="Đỏ Kiên Thành Tín">Đỏ Kiên Thành Tín (Mặc định)</option>
                                        <option value="Xanh lam">Xanh lam (Blue)</option>
                                        <option value="Xanh ngọc">Xanh ngọc (Teal)</option>
                                        <option value="Tím">Tím (Purple)</option>
                                        <option value="Cam">Cam (Orange)</option>
                                        <option value="Hồng">Hồng (Pink)</option>
                                    </select>
                                    <p className="text-[10px] text-slate-500">Màu sắc chủ đạo cho thanh menu, nút nhấn chính và các điểm nhấn thương hiệu.</p>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-sm font-bold flex items-center gap-1.5 text-slate-700">
                                        <span>✍️ Độ đậm của Tiêu đề (Title Boldness)</span>
                                    </Label>
                                    <select
                                        value={tempConfig.h1Weight === "900" ? "Siêu đậm" : tempConfig.h1Weight === "600" ? "Mặc định" : "Tô đậm"}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            let weight = "700";
                                            if (val === "Siêu đậm") weight = "900";
                                            if (val === "Mặc định") weight = "600";
                                            handleTempConfigChange(prev => ({
                                                ...prev,
                                                h1Weight: weight,
                                                h2Weight: weight,
                                                h3Weight: weight
                                            }));
                                        }}
                                        className="w-full h-10 border rounded px-3 text-sm bg-white text-slate-800"
                                    >
                                        <option value="Mặc định">Mặc định (Semi-bold - 600)</option>
                                        <option value="Tô đậm">Tô đậm (Bold - 700)</option>
                                        <option value="Siêu đậm">Siêu đậm (Extra Bold - 900)</option>
                                    </select>
                                    <p className="text-[10px] text-slate-500">Cấu hình độ dày nét chữ cho các thẻ tiêu đề (H1, H2, H3, H4) trên toàn hệ thống.</p>
                                </div>
                            </div>

                            <Separator />

                            {/* Color settings */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold flex items-center justify-between">
                                        <span>Màu nền Nút chính (Background)</span>
                                        {tempConfig.buttonBgColor && (
                                            <button 
                                                type="button" 
                                                className="text-xs text-red-500 font-bold hover:underline cursor-pointer"
                                                onClick={() => handleTempConfigChange(prev => ({ ...prev, buttonBgColor: "" }))}
                                            >
                                                Mặc định
                                            </button>
                                        )}
                                    </Label>
                                    <div className="flex gap-2 items-center">
                                        <input
                                            type="color"
                                            value={tempConfig.buttonBgColor || "#0f172a"}
                                            onChange={(e) => {
                                                const newBg = e.target.value;
                                                handleTempConfigChange(prev => {
                                                    const contrastColor = getContrastColor(newBg);
                                                    return {
                                                        ...prev,
                                                        buttonBgColor: newBg,
                                                        buttonTextColor: prev.buttonTextColor || contrastColor
                                                    };
                                                });
                                            }}
                                            className="w-10 h-10 p-0.5 border rounded cursor-pointer"
                                        />
                                        <input
                                            type="text"
                                            value={tempConfig.buttonBgColor}
                                            placeholder="Mặc định (Primary Color)"
                                            onChange={(e) => handleTempConfigChange(prev => ({ ...prev, buttonBgColor: e.target.value }))}
                                            className="flex-1 h-10 border rounded px-3 text-sm bg-white text-slate-800"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold flex items-center justify-between">
                                        <span>Màu chữ Nút chính (Text Color)</span>
                                        {tempConfig.buttonTextColor && (
                                            <button 
                                                type="button" 
                                                className="text-xs text-red-500 font-bold hover:underline cursor-pointer"
                                                onClick={() => handleTempConfigChange(prev => ({ ...prev, buttonTextColor: "" }))}
                                            >
                                                Mặc định
                                            </button>
                                        )}
                                    </Label>
                                    <div className="flex gap-2 items-center">
                                        <input
                                            type="color"
                                            value={tempConfig.buttonTextColor || "#ffffff"}
                                            onChange={(e) => handleTempConfigChange(prev => ({ ...prev, buttonTextColor: e.target.value }))}
                                            className="w-10 h-10 p-0.5 border rounded cursor-pointer"
                                        />
                                        <div className="flex-1 flex flex-col gap-1">
                                            <input
                                                type="text"
                                                value={tempConfig.buttonTextColor}
                                                placeholder="Mặc định (Trắng)"
                                                onChange={(e) => handleTempConfigChange(prev => ({ ...prev, buttonTextColor: e.target.value }))}
                                                className="w-full h-10 border rounded px-3 text-sm bg-white text-slate-800"
                                            />
                                        </div>
                                    </div>
                                    {tempConfig.buttonBgColor && (
                                        <div className="text-xs text-slate-500 flex gap-1 items-center mt-1">
                                            <span>Màu chữ khuyên dùng:</span>
                                            <button
                                                type="button"
                                                className="font-bold underline text-indigo-600 hover:text-indigo-800 cursor-pointer"
                                                onClick={() => {
                                                    const rec = getContrastColor(tempConfig.buttonBgColor);
                                                    handleTempConfigChange(prev => ({ ...prev, buttonTextColor: rec }));
                                                }}
                                            >
                                                {getContrastColor(tempConfig.buttonBgColor) === "#ffffff" ? "Màu Trắng (#FFFFFF)" : "Màu Tối (#0F172A)"}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <Separator />

                            {/* Radius and Shadow and Sizes */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold">Cỡ nút bấm (Button Size)</Label>
                                    <select
                                        value={tempConfig.buttonSize || "Mặc định (Standard)"}
                                        onChange={(e) => handleTempConfigChange(prev => ({ ...prev, buttonSize: e.target.value as any }))}
                                        className="w-full h-10 border rounded px-3 text-sm bg-white text-slate-800"
                                    >
                                        <option value="Nhỏ (Compact)">Nhỏ gọn (Compact)</option>
                                        <option value="Mặc định (Standard)">Cân bằng (Standard)</option>
                                        <option value="Lớn (Spacious)">Rộng rãi (Spacious)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold">Bo góc nút (Button Radius)</Label>
                                    <select
                                        value={tempConfig.buttonRadius}
                                        onChange={(e) => handleTempConfigChange(prev => ({ ...prev, buttonRadius: e.target.value as any }))}
                                        className="w-full h-10 border rounded px-3 text-sm bg-white text-slate-800"
                                    >
                                        <option value="Sắc cạnh">Sắc cạnh (Square)</option>
                                        <option value="Hơi bo">Hơi bo (Slightly rounded)</option>
                                        <option value="Mặc định">Mặc định (Default Card)</option>
                                        <option value="Bo nhiều">Bo nhiều (Rounded)</option>
                                        <option value="Tròn (Pill)">Bo tròn hoàn toàn (Pill)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold">Bóng đổ nút (Button Shadow)</Label>
                                    <select
                                        value={tempConfig.buttonShadow}
                                        onChange={(e) => handleTempConfigChange(prev => ({ ...prev, buttonShadow: e.target.value as any }))}
                                        className="w-full h-10 border rounded px-3 text-sm bg-white text-slate-800"
                                    >
                                        <option value="Không shadow">Không shadow</option>
                                        <option value="Shadow nhẹ">Shadow nhẹ</option>
                                        <option value="Shadow nổi">Shadow nổi</option>
                                        <option value="Shadow phát quang (glow)">Phát quang màu chủ đạo</option>
                                    </select>
                                </div>
                            </div>

                            <Separator />

                            {/* Scope settings */}
                            <div className="space-y-3 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-100">
                                <Label className="text-sm font-bold block">Phạm vi áp dụng thiết kế nút bấm</Label>
                                <p className="text-xs text-slate-500 mb-2">
                                    Chọn "Toàn hệ thống" để đồng bộ màu sắc, kích cỡ, bo góc và bóng của nút bấm lên mọi trang web. Chọn "Chỉ Báo cáo BOD" để giới hạn thiết kế này trong trang Dashboard báo cáo.
                                </p>
                                <div className="flex gap-2">
                                    {[
                                        { key: "Toàn hệ thống", label: "🌐 Áp dụng Toàn hệ thống" },
                                        { key: "Chỉ Báo cáo BOD", label: "📊 Chỉ Báo cáo BOD" }
                                    ].map((scope) => (
                                        <button
                                            key={scope.key}
                                            type="button"
                                            onClick={() => handleTempConfigChange(prev => ({ ...prev, scopeButtonStyles: scope.key as any }))}
                                            className={`flex-1 font-semibold h-10 text-xs rounded-lg border cursor-pointer transition-all ${
                                                tempConfig.scopeButtonStyles === scope.key
                                                    ? "border-primary bg-primary/5 text-primary shadow-sm"
                                                    : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                            }`}
                                        >
                                            {scope.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                <div className="flex gap-2">
                                    <Button 
                                        variant="outline" 
                                        size="sm" 
                                        onClick={handleResetToDefault}
                                        className="text-slate-500 border-slate-200 cursor-pointer"
                                    >
                                        <RotateCcw className="w-4 h-4 mr-2" />
                                        Đặt lại mặc định
                                    </Button>

                                    {hasBackup && (
                                        <Button 
                                            variant="outline" 
                                            size="sm" 
                                            onClick={handleRevertBackup}
                                            className="text-slate-500 border-slate-200 cursor-pointer"
                                        >
                                            <Undo2 className="w-4 h-4 mr-2" />
                                            Khôi phục bản lưu trước
                                        </Button>
                                    )}
                                </div>

                                <div className="flex gap-2">
                                    {JSON.stringify(tempConfig) !== JSON.stringify(savedConfig) && (
                                        <Button 
                                            variant="ghost" 
                                            size="sm" 
                                            onClick={handleCancelChanges}
                                            className="text-slate-500 cursor-pointer"
                                        >
                                            Hủy thay đổi
                                        </Button>
                                    )}
                                    <Button 
                                        variant="default" 
                                        size="sm" 
                                        onClick={handleSaveConfig}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                                    >
                                        Lưu cấu hình
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Notification Settings */}
                    <Card className="shadow-sm border-slate-200">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold flex items-center gap-2">
                                <Bell className="w-5 h-5 text-blue-500" />
                                {t('common.notifications')}
                            </CardTitle>
                            <CardDescription>{t('common.notificationsDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="email-notif" className="text-base font-medium">{t('common.emailNotif')}</Label>
                                    <p className="text-sm text-slate-500">{t('common.emailNotifDesc')}</p>
                                </div>
                                <Switch id="email-notif" defaultChecked />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label htmlFor="push-notif" className="text-base font-medium">{t('common.pushNotif')}</Label>
                                    <p className="text-sm text-slate-500">{t('common.pushNotifDesc')}</p>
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
                                {t('common.security')}
                            </CardTitle>
                            <CardDescription>{t('common.securityDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label className="text-base font-medium">{t('common.changePassword')}</Label>
                                    <p className="text-sm text-slate-500">{t('common.changePasswordDesc')}</p>
                                </div>
                                <ChangePasswordDialog
                                    userId={user?.id || ""}
                                    userEmail={user?.email || ""}
                                    userName={profile?.full_name || ""}
                                    trigger={<Button variant="outline" className="cursor-pointer">{t('common.changePassword')}</Button>}
                                />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label className="text-base font-medium">{t('common.twoFactor')}</Label>
                                    <p className="text-sm text-slate-500">{t('common.twoFactorDesc')}</p>
                                </div>
                                <Button variant="outline" disabled className="cursor-pointer">{t('common.comingSoon')}</Button>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="text-center text-sm text-slate-400 pt-6 pb-12">
                        {t('common.systemVersion')} <br />
                        &copy; 2026 Email Automator System
                    </div>
                </div>
            </div>
        </div>
    );
}
