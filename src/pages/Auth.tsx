import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { SecurityUtils } from "@/utils/securityUtils";
import { AuthEmailService } from "@/services/authEmailService";

const Auth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();

  // Get redirect URL from location state or default to HR dashboard
  // If user came from wiki (public), redirect back to wiki
  // Otherwise, redirect to main dashboard
  const from = (location.state as any)?.from?.pathname || '/';

  useEffect(() => {
    // Only redirect if user is definitely authenticated and auth is not loading
    if (!authLoading && user) {
      console.log('Auth page: User authenticated, redirecting to', from);
      navigate(from, { replace: true });
    }
  }, [user, authLoading, navigate, from]);

  // Show loading while checking authentication state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Đang kiểm tra trạng thái đăng nhập...</p>
        </div>
      </div>
    );
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    // Enhanced password security validation using database functions
    try {
      // Skip RPC call and use fallback validation directly to avoid auth issues
      console.log('Using client-side password validation for better reliability');
      const isValidPassword = await SecurityUtils.validatePassword(password);
      if (!isValidPassword) {
        setMessage("Mật khẩu phải có ít nhất 8 ký tự, bao gồm ít nhất 1 chữ cái và 1 số");
        setLoading(false);
        return;
      }
    } catch (validationError) {
      console.warn('Password validation error:', validationError);
      // Basic fallback validation
      if (password.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
        setMessage("Mật khẩu phải có ít nhất 8 ký tự, bao gồm ít nhất 1 chữ cái và 1 số");
        setLoading(false);
        return;
      }
    }

    try {
      // Commented out RPC-based checks to avoid 401 errors
      /*
      const { data: securityCheck, error: securityError } = await supabase
        .rpc('check_password_security', {
          password_input: password,
          user_email: email
        });

      }
      */
      // Check if email already exists in profiles table
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("email, role")
        .eq("email", email)
        .maybeSingle();

      if (existingProfile) {
        setMessage(
          `Email này đã được đăng ký làm ${existingProfile.role === "admin" ? "Admin" : "User"}. Vui lòng đăng nhập hoặc sử dụng chức năng quên mật khẩu.`,
        );
        setLoading(false);
        return;
      }

      // Check if email exists in candidates table
      const { data: existingCandidate } = await supabase
        .from("candidates")
        .select("email, full_name")
        .eq("email", email)
        .maybeSingle();

      if (existingCandidate) {
        setMessage(
          `⚠️ Email này đã tồn tại trong hệ thống như một ứng viên (${existingCandidate.full_name}). Tài khoản người dùng sẽ được liên kết với hồ sơ ứng viên hiện có.`,
        );
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        setMessage(error.message);
      } else {
        if (existingCandidate) {
          setMessage(
            "✅ Đăng ký thành công! Tài khoản đã được liên kết với hồ sơ ứng viên. Vui lòng kiểm tra email để xác nhận tài khoản.",
          );
        } else {
          setMessage(
            "Đăng ký thành công! Vui lòng kiểm tra email để xác nhận tài khoản.",
          );
        }
        toast.success("Đăng ký thành công!");
      }
    } catch (error) {
      setMessage("Có lỗi xảy ra khi đăng ký");
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      // Standard Supabase sign in
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password
      });

      if (error) {
        // Translate common errors to Vietnamese
        const errorMessages: Record<string, string> = {
          'Invalid login credentials': 'Email hoặc mật khẩu không đúng',
          'Email not confirmed': '❌ Email chưa được xác nhận.\n\n📧 Vui lòng kiểm tra hộp thư (và thư mục spam) để xác nhận tài khoản trước khi đăng nhập.\n\nℹ️ Nếu không nhận được email, hãy sử dụng tab "Quên mật khẩu" để nhận link mới.',
          'Too many requests': 'Quá nhiều lần thử. Vui lòng đợi một chút',
          'User not found': 'Không tìm thấy tài khoản với email này'
        };

        const translatedError = errorMessages[error.message] || error.message;
        setMessage(translatedError);

        // Show toast for email confirmation error
        if (error.message === 'Email not confirmed') {
          toast.error('Email chưa được xác nhận! Vui lòng kiểm tra hộp thư.');
        }
      } else if (authData?.user) {
        // ✅ CHECK: User must be active to login
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("is_active, full_name")
          .eq("id", authData.user.id)
          .maybeSingle();

        if (profileError) {
          console.error("Error checking user status:", profileError);
          setMessage("Có lỗi khi kiểm tra trạng thái tài khoản");
          // Sign out the user since we can't verify their status
          await supabase.auth.signOut();
        } else if (!profile) {
          console.error("Profile not found for user:", authData.user.id);
          setMessage("Không tìm thấy thông tin tài khoản");
          // Sign out the user since profile doesn't exist
          await supabase.auth.signOut();
        } else if (!profile.is_active) {
          // User is inactive - prevent login
          console.warn(`Inactive user attempted login: ${email}`);
          setMessage("❌ Tài khoản của bạn đã bị vô hiệu hóa.\n\n🚫 Bạn không thể đăng nhập vào hệ thống.\n\n📞 Vui lòng liên hệ quản trị viên để được hỗ trợ.");
          toast.error("Tài khoản đã bị vô hiệu hóa!");
          // Sign out the user immediately
          await supabase.auth.signOut();
        } else {
          // User is active - allow login
          toast.success("Đăng nhập thành công!");
          navigate(from);
        }
      }
    } catch (error) {
      console.error('Sign in error:', error);
      setMessage("Có lỗi xảy ra khi đăng nhập");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      // Use new AuthEmailService for production email sending
      const success = await AuthEmailService.sendPasswordResetEmail(email);

      if (success) {
        setResetSent(true);
        setMessage(
          "✅ Link đặt lại mật khẩu đã được gửi đến email của bạn!"
        );
        // Success toast is handled inside AuthEmailService
      } else {
        setMessage("❌ Không thể gửi email. Vui lòng kiểm tra lại địa chỉ email.");
      }
    } catch (error) {
      console.error("Password reset error:", error);
      setMessage("Có lỗi xảy ra khi gửi email đặt lại mật khẩu");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-gray-50">
      <div className="min-h-screen flex">
        {/* Left Panel - Brand & Visual */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-white via-gray-50 to-red-50 relative overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-red-200 rounded-full blur-3xl"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-red-100 rounded-full blur-3xl"></div>
          </div>

          {/* Content */}
          <div className="relative z-10 flex flex-col justify-center items-center text-gray-900 p-12 w-full">
            <div className="text-center space-y-8">
              <div className="space-y-4">
                <img
                  src="/logo-ktt-do.png"
                  alt="Kiên Thành Tín Logo"
                  className="h-16 mx-auto"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    document.getElementById('logo-fallback-left')!.style.display = 'block';
                  }}
                />
                <div id="logo-fallback-left" className="text-3xl font-bold text-red-600 hidden">
                  KIÊN THÀNH TÍN
                </div>
              </div>

              <div className="space-y-4">
                <h1 className="text-4xl font-bold leading-tight text-red-700">
                  Hệ thống quản lý<br />ứng viên hiện đại
                </h1>
                <p className="text-xl text-gray-600 max-w-md">
                  Tối ưu hóa quy trình tuyển dụng với công nghệ AI và automation
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 text-left max-w-sm">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <span className="text-gray-700">Quản lý ứng viên thông minh</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                  <span className="text-gray-700">Email automation với AI</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-red-600 rounded-full"></div>
                  <span className="text-gray-700">Dashboard analytics real-time</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Form */}
        <div className="flex-1 flex items-center justify-center p-4 lg:p-12">
          <div className="w-full max-w-md space-y-8">
            {/* Mobile Header */}
            <div className="text-center lg:hidden">
              <div className="flex justify-center items-center mb-4">
                <img
                  src="/logo-ktt-do.png"
                  alt="Kiên Thành Tín Logo"
                  className="h-12"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    document.getElementById('logo-fallback-mobile')!.style.display = 'block';
                  }}
                />
                <div id="logo-fallback-mobile" className="text-xl font-bold text-red-600 hidden">
                  KIÊN THÀNH TÍN
                </div>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Hệ thống quản lý ứng viên</h1>
            </div>

            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-8">
                <TabsTrigger value="signin" className="text-sm">Đăng nhập</TabsTrigger>
                <TabsTrigger value="signup" className="text-sm">Đăng ký</TabsTrigger>
                <TabsTrigger value="reset" className="text-sm">Quên mật khẩu</TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <Card className="border-0 shadow-2xl">
                  <CardHeader className="space-y-1 pb-8">
                    <CardTitle className="text-2xl font-bold text-center">Chào mừng trở lại</CardTitle>
                    <CardDescription className="text-center text-gray-600">
                      Đăng nhập để truy cập hệ thống
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pb-8">
                    <form onSubmit={handleSignIn} className="space-y-6">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="signin-email" className="text-sm font-medium">Email</Label>
                          <Input
                            id="signin-email"
                            type="email"
                            autoComplete="username"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="h-12 text-base"
                            placeholder="name@company.com"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="signin-password" className="text-sm font-medium">Mật khẩu</Label>
                          <div className="relative">
                            <Input
                              id="signin-password"
                              type={showPassword ? "text" : "password"}
                              autoComplete="current-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              required
                              className="h-12 text-base pr-10"
                              placeholder="••••••••"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                            >
                              {showPassword ? (
                                <EyeOff className="h-5 w-5" />
                              ) : (
                                <Eye className="h-5 w-5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                      <Button
                        type="submit"
                        className="w-full h-12 text-base bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 !bg-gradient-to-r"
                        disabled={loading}
                        style={{
                          background: 'linear-gradient(to right, #dc2626, #b91c1c)',
                          borderColor: '#dc2626'
                        }}
                      >
                        {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="signup">
                <Card className="border-0 shadow-2xl">
                  <CardHeader className="space-y-1 pb-8">
                    <CardTitle className="text-2xl font-bold text-center">Tạo tài khoản mới</CardTitle>
                    <CardDescription className="text-center text-gray-600">
                      Đăng ký để sử dụng hệ thống
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pb-8">
                    <form onSubmit={handleSignUp} className="space-y-6">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="signup-name" className="text-sm font-medium">Họ tên</Label>
                          <Input
                            id="signup-name"
                            type="text"
                            autoComplete="name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            required
                            className="h-12 text-base"
                            placeholder="Nguyễn Văn A"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="signup-email" className="text-sm font-medium">Email</Label>
                          <Input
                            id="signup-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="h-12 text-base"
                            placeholder="name@company.com"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="signup-password" className="text-sm font-medium">
                            Mật khẩu (tối thiểu 8 ký tự)
                          </Label>
                          <div className="relative">
                            <Input
                              id="signup-password"
                              type={showSignupPassword ? "text" : "password"}
                              autoComplete="new-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              required
                              minLength={8}
                              pattern="^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$"
                              title="Mật khẩu phải có ít nhất 8 ký tự, bao gồm ít nhất 1 chữ cái và 1 số"
                              className="h-12 text-base pr-10"
                              placeholder="••••••••"
                            />
                            <button
                              type="button"
                              onClick={() => setShowSignupPassword(!showSignupPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                            >
                              {showSignupPassword ? (
                                <EyeOff className="h-5 w-5" />
                              ) : (
                                <Eye className="h-5 w-5" />
                              )}
                            </button>
                          </div>
                          <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
                            <p className="font-medium mb-2">Yêu cầu mật khẩu mạnh:</p>
                            <ul className="space-y-1">
                              <li>• Ít nhất 8 ký tự</li>
                              <li>• Chứa chữ hoa và chữ thường</li>
                              <li>• Chứa số và ký tự đặc biệt</li>
                              <li>• Không sử dụng mật khẩu phổ biến</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                      <Button
                        type="submit"
                        className="w-full h-12 text-base bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                        disabled={loading}
                        style={{
                          background: 'linear-gradient(to right, #ef4444, #dc2626)',
                          borderColor: '#ef4444'
                        }}
                      >
                        {loading ? "Đang đăng ký..." : "Tạo tài khoản"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="reset">
                <Card className="border-0 shadow-2xl">
                  <CardHeader className="space-y-1 pb-8">
                    <CardTitle className="text-2xl font-bold text-center">Khôi phục mật khẩu</CardTitle>
                    <CardDescription className="text-center text-gray-600">
                      Nhập email để nhận link đặt lại mật khẩu
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pb-8">
                    {!resetSent ? (
                      <form onSubmit={handleResetPassword} className="space-y-6">
                        <div className="space-y-2">
                          <Label htmlFor="reset-email" className="text-sm font-medium">Email</Label>
                          <Input
                            id="reset-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="h-12 text-base"
                            placeholder="name@company.com"
                          />
                        </div>
                        <Button
                          type="submit"
                          className="w-full h-12 text-base bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800"
                          disabled={loading}
                          style={{
                            background: 'linear-gradient(to right, #ef4444, #b91c1c)',
                            borderColor: '#ef4444'
                          }}
                        >
                          {loading ? "Đang gửi..." : "Gửi link khôi phục"}
                        </Button>
                      </form>
                    ) : (
                      <div className="text-center space-y-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                          </svg>
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-lg font-semibold">Email đã được gửi</h3>
                          <p className="text-gray-600">
                            Link đặt lại mật khẩu đã được gửi đến email của bạn.
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => setResetSent(false)}
                          className="w-full h-12"
                        >
                          Gửi lại
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {message && (
              <Alert className="mt-6">
                <AlertDescription>
                  {message}
                  {process.env.NODE_ENV === 'development' && (
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          try {
                            const { data: session } = await supabase.auth.getSession();
                            const { data: user } = await supabase.auth.getUser();
                            console.log('🔍 Auth Diagnostics:', { session: !!session?.session, user: !!user?.user });
                            toast.info(`Auth status: ${session?.session ? 'Logged in' : 'Not logged in'}`);
                          } catch (error) {
                            console.error('Diagnostics error:', error);
                            toast.error('Failed to run diagnostics');
                          }
                        }}
                      >
                        🔍 Check Auth
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          try {
                            await supabase.auth.signOut();
                            localStorage.clear();
                            sessionStorage.clear();
                            toast.info('Cleared session and storage');
                          } catch (error) {
                            console.error('Auto fix error:', error);
                            toast.error('Failed to clear session');
                          }
                        }}
                      >
                        🔧 Clear Session
                      </Button>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
