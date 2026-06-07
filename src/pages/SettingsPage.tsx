import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Bell, Lock, Moon, Shield } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";
import { useTranslation } from "react-i18next";

export default function SettingsPage() {
    const navigate = useNavigate();
    const { user, profile } = useAuth();
    const { t, i18n } = useTranslation();
    const currentLanguage = i18n.language || 'vi';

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
                        className="text-slate-500 hover:text-slate-900 -ml-4"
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
                                        className="w-28 font-medium"
                                    >
                                        Tiếng Việt
                                    </Button>
                                    <Button 
                                        variant={currentLanguage === 'en' ? 'default' : 'outline'}
                                        onClick={() => changeLanguage('en')}
                                        className="w-28 font-medium"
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
                                    trigger={<Button variant="outline">{t('common.changePassword')}</Button>}
                                />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label className="text-base font-medium">{t('common.twoFactor')}</Label>
                                    <p className="text-sm text-slate-500">{t('common.twoFactorDesc')}</p>
                                </div>
                                <Button variant="outline" disabled>{t('common.comingSoon')}</Button>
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
