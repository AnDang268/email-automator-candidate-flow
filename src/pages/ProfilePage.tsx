import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { User, Mail, Shield, Briefcase, Calendar, LogOut, ArrowLeft, Key } from "lucide-react";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";
import { useTranslation } from "react-i18next";

export default function ProfilePage() {
    const { t, i18n } = useTranslation();
    const { user, profile, signOut } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);

    useEffect(() => {
        if (searchParams.get('action') === 'change-password') {
            setIsPasswordDialogOpen(true);
        }
    }, [searchParams]);

    const formatDate = (dateString?: string) => {
        if (!dateString) return "N/A";
        return new Date(dateString).toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const getInitials = (name?: string) => {
        if (!name) return "U";
        return name
            .split(' ')
            .map(part => part[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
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
                        {t('profile.backToDashboard')}
                    </Button>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('profile.title')}</h1>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Main Profile Card */}
                    <Card className="md:col-span-2 shadow-sm border-slate-200">
                        <CardHeader className="pb-4">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-4">
                                    <Avatar className="h-20 w-20 border-2 border-white shadow-md ring-2 ring-blue-50">
                                        <AvatarImage src="" />
                                        <AvatarFallback className="bg-blue-600 text-white text-xl font-bold">
                                            {getInitials(profile?.full_name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <CardTitle className="text-xl font-bold text-slate-900">
                                            {profile?.full_name || t('profile.defaultUser')}
                                        </CardTitle>
                                        <CardDescription className="flex items-center mt-1 text-slate-500">
                                            <Mail className="w-3.5 h-3.5 mr-1.5" />
                                            {user?.email}
                                        </CardDescription>
                                        <div className="mt-3 flex gap-2">
                                            <Badge variant="secondary" className="bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200">
                                                {profile?.role || 'User'}
                                            </Badge>
                                            {profile?.is_active && (
                                                <Badge variant="outline" className="text-green-600 border-green-600 bg-green-50">
                                                    {t('profile.active')}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        <Separator />
                        <CardContent className="pt-6 space-y-4">
                            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                                <User className="w-4 h-4 text-blue-500" />
                                {t('profile.detailedInfo')}
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <p className="text-slate-500 text-xs mb-1">{t('profile.employeeCode')}</p>
                                    <p className="font-medium text-slate-900 flex items-center gap-2">
                                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                                        {profile?.employee_id || t('profile.notUpdated')}
                                    </p>
                                </div>

                                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <p className="text-slate-500 text-xs mb-1">{t('profile.joinDate')}</p>
                                    <p className="font-medium text-slate-900 flex items-center gap-2">
                                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                        {formatDate(profile?.created_at)}
                                    </p>
                                </div>

                                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <p className="text-slate-500 text-xs mb-1">{t('profile.role')}</p>
                                    <p className="font-medium text-slate-900 flex items-center gap-2">
                                        <Shield className="w-3.5 h-3.5 text-slate-400" />
                                        {profile?.role_code || 'user'}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Actions Card */}
                    <Card className="shadow-sm border-slate-200 h-fit">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold text-slate-900">{t('profile.actions')}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <ChangePasswordDialog
                                userId={user?.id || ""}
                                userEmail={user?.email || ""}
                                userName={profile?.full_name || ""}
                                open={isPasswordDialogOpen}
                                onOpenChange={setIsPasswordDialogOpen}
                                trigger={
                                    <Button
                                        variant="outline"
                                        className="w-full justify-start text-slate-700 hover:text-slate-900 hover:bg-slate-50 border-slate-200"
                                        onClick={() => setIsPasswordDialogOpen(true)}
                                    >
                                        <Key className="w-4 h-4 mr-2" />
                                        {t('profile.changePasswordBtn')}
                                    </Button>
                                }
                            />
                            <Button
                                variant="outline"
                                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                                onClick={() => signOut()}
                            >
                                <LogOut className="w-4 h-4 mr-2" />
                                {t('profile.logoutBtn')}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
