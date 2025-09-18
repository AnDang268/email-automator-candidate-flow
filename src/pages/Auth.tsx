import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { AuthDebugService } from "@/services/authDebugService";
import { SecurityUtils } from "@/utils/securityUtils";
import { AuthEmailService } from "@/services/authEmailService";

const Auth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    // Only redirect if user is definitely authenticated and auth is not loading
    if (!authLoading && user) {
      console.log('Auth page: User authenticated, redirecting to home');
      navigate("/", { replace: true });
    }
  }, [user, authLoading, navigate]);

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
      const { data: securityCheck, error: securityError } = await supabase
        .rpc('check_password_security', {
          password_input: password,
          user_email: email
        });

      if (securityError) {
        console.warn('Password security check failed, using fallback validation:', securityError);
        // Fallback to configurable regex validation
        const isValidPassword = await SecurityUtils.validatePassword(password);
        if (!isValidPassword) {
          setMessage("Mật khẩu phải có ít nhất 8 ký tự, bao gồm ít nhất 1 chữ cái và 1 số");
          setLoading(false);
          return;
        }
      } else if (!securityCheck?.overall_secure) {
        // Show comprehensive password security feedback
        const issues = securityCheck?.password_strength?.issues || [];
        const warnings = securityCheck?.security_warnings || [];
        const allIssues = [...issues, ...warnings];
        
        setMessage(
          allIssues.length > 0 
            ? allIssues[0] 
            : securityCheck?.recommendation || "Mật khẩu không đủ mạnh"
        );
        setLoading(false);
        return;
      }
    } catch (validationError) {
      console.warn('Password validation error, using fallback:', validationError);
      // Fallback to configurable validation
      const isValidPassword = await SecurityUtils.validatePassword(password);
      if (!isValidPassword) {
        setMessage("Mật khẩu phải có ít nhất 8 ký tự, bao gồm ít nhất 1 chữ cái và 1 số");
        setLoading(false);
        return;
      }
    }

    try {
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
      // Use enhanced sign in with better error handling
      const result = await AuthDebugService.enhancedSignIn(email, password);

      if (result.success) {
        toast.success("Đăng nhập thành công!");
        navigate("/");
      } else {
        setMessage(result.error || "Đăng nhập thất bại");
        
        // Show diagnostics if available
        if (result.diagnostics && result.diagnostics.errors.length > 0) {
          console.log('Login diagnostics:', result.diagnostics);
          
          // Auto-fix attempt for common issues
          if (result.diagnostics.errors.some(e => e.includes('session') || e.includes('token'))) {
            console.log('Attempting auto-fix...');
            const fixResult = await AuthDebugService.autoFix();
            if (fixResult.fixed) {
              toast.info(fixResult.message);
            }
          }
        }
      }
    } catch (error) {
      console.error('Sign in error:', error);
      setMessage("Có lỗi xảy ra khi đăng nhập");
      
      // Emergency diagnostics
      try {
        const diagnostics = await AuthDebugService.runDiagnostics();
        console.log('Emergency diagnostics:', diagnostics);
        
        if (!diagnostics.supabaseConnection) {
          setMessage("Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.");
        } else if (diagnostics.suggestions.length > 0) {
          setMessage(diagnostics.suggestions[0]);
        }
      } catch (diagError) {
        console.error('Diagnostics failed:', diagError);
        setMessage("Lỗi hệ thống. Vui lòng thử lại sau.");
      }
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
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center items-center mb-4">
            <img
              src="/logo-ktt-do.png"
              alt="Kiên Thành Tín Logo"
              className="h-12"
              onError={(e) => {
                console.error('Logo load failed, using fallback');
                e.currentTarget.style.display = 'none';
              }}
            />
            {/* Fallback text if logo fails */}
            <div className="text-xl font-bold text-red-600" style={{display: 'none'}} id="logo-fallback">
              KIÊN THÀNH TÍN
            </div>
          </div>
          <h1 className="text-2xl font-bold">Hệ thống quản lý ứng viên</h1>
        </div>

        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="signin">Đăng nhập</TabsTrigger>
            <TabsTrigger value="signup">Đăng ký</TabsTrigger>
            <TabsTrigger value="reset">Quên mật khẩu</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <Card>
              <CardHeader>
                <CardTitle>Đăng nhập</CardTitle>
                <CardDescription>
                  Nhập email và mật khẩu để đăng nhập
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Mật khẩu</Label>
                    <Input
                      id="signin-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="signup">
            <Card>
              <CardHeader>
                <CardTitle>Đăng ký</CardTitle>
                <CardDescription>Tạo tài khoản mới</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Họ tên</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">
                      Mật khẩu (tối thiểu 8 ký tự)
                    </Label>
                    <Input
                      id="signup-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      pattern="^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$"
                      title="Mật khẩu phải có ít nhất 8 ký tự, bao gồm ít nhất 1 chữ cái và 1 số"
                    />
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>Yêu cầu mật khẩu mạnh:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Ít nhất 8 ký tự</li>
                        <li>Chứa chữ hoa và chữ thường</li>
                        <li>Chứa số và ký tự đặc biệt</li>
                        <li>Không sử dụng mật khẩu phổ biến</li>
                        <li>Không chứa thông tin cá nhân</li>
                      </ul>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Đang đăng ký..." : "Đăng ký"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reset">
            <Card>
              <CardHeader>
                <CardTitle>Quên mật khẩu</CardTitle>
                <CardDescription>
                  Nhập email để nhận link đặt lại mật khẩu
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!resetSent ? (
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="reset-email">Email</Label>
                      <Input
                        id="reset-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                      {loading ? "Đang gửi..." : "Gửi link đặt lại"}
                    </Button>
                  </form>
                ) : (
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground mb-4">
                      Link đặt lại mật khẩu đã được gửi đến email của bạn.
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => setResetSent(false)}
                      className="w-full"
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
          <Alert className="mt-4">
            <AlertDescription>
              {message}
              {process.env.NODE_ENV === 'development' && (
                <div className="mt-2 flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={async () => {
                      const diagnostics = await AuthDebugService.runDiagnostics();
                      console.log('🔍 Manual Diagnostics:', diagnostics);
                      toast.info(`Diagnostics: ${diagnostics.errors.length} errors found. Check console for details.`);
                    }}
                  >
                    🔍 Run Diagnostics
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={async () => {
                      const result = await AuthDebugService.autoFix();
                      toast.info(result.message);
                    }}
                  >
                    🔧 Auto Fix
                  </Button>
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
};

export default Auth;
