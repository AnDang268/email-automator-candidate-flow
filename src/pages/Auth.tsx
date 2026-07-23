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
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();

  // Get redirect URL from location state or default to HR dashboard
  // If user came from wiki (public), redirect back to wiki
  // Otherwise, redirect to main dashboard
  const from = (location.state as any)?.from?.pathname || "/";

  const [logoUrl, setLogoUrl] = useState("/logo-ktt-do.png");

  useEffect(() => {
    const fetchLogo = async () => {
      try {
        const { data: company } = await supabase
          .from("company_info")
          .select("company_logo_url")
          .eq("code", "KTT")
          .maybeSingle();

        if (company?.company_logo_url) {
          setLogoUrl(company.company_logo_url);
        } else {
          const { data: setting } = await supabase
            .from("system_settings")
            .select("value")
            .eq("key", "ktt_logo_url")
            .maybeSingle();
          if (setting?.value) {
            setLogoUrl(setting.value);
          }
        }
      } catch (err) {
        console.error("Error fetching KTT logo for Auth page:", err);
      }
    };
    fetchLogo();
  }, []);

  useEffect(() => {
    // Only redirect if user is definitely authenticated and auth is not loading
    if (!authLoading && user) {
      console.log("Auth page: User authenticated, redirecting to", from);
      navigate(from, { replace: true });
    }
  }, [user, authLoading, navigate, from]);

  // Show loading while checking authentication state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>{t("auth.checkingStatus")}</p>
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
      console.log(
        "Using client-side password validation for better reliability",
      );
      const isValidPassword = await SecurityUtils.validatePassword(password);
      if (!isValidPassword) {
        setMessage(t("auth.emailPasswordRequired"));
        setLoading(false);
        return;
      }
    } catch (validationError) {
      console.warn("Password validation error:", validationError);
      // Basic fallback validation
      if (password.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
        setMessage(t("auth.emailPasswordRequired"));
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
          t("auth.emailExists", {
            role: existingProfile.role === "admin" ? "Admin" : "User",
          }),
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
          t("auth.linkedCandidate", { name: existingCandidate.full_name }),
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
          setMessage(t("auth.signUpSuccessLinked"));
        } else {
          setMessage(t("auth.signUpSuccess"));
        }
        toast.success(t("auth.signUpSuccessToast"));
      }
    } catch (error) {
      setMessage(t("auth.signUpError"));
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
        password: password,
      });

      if (error) {
        // Translate common errors to Vietnamese/English dynamically
        const errorMessages: Record<string, string> = {
          "Invalid login credentials": t("auth.invalidCredentials"),
          "Email not confirmed": t("auth.emailNotConfirmed"),
          "Too many requests": t("auth.tooManyRequests"),
          "User not found": t("auth.userNotFound"),
        };

        const translatedError = errorMessages[error.message] || error.message;
        setMessage(translatedError);

        // Show toast for email confirmation error
        if (error.message === "Email not confirmed") {
          toast.error(t("auth.emailNotConfirmed").split("\n")[0]);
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
          setMessage(t("auth.checkUserStatusError"));
          // Sign out the user since we can't verify their status
          await supabase.auth.signOut();
        } else if (!profile) {
          console.error("Profile not found for user:", authData.user.id);
          setMessage(t("auth.accountNotFound"));
          // Sign out the user since profile doesn't exist
          await supabase.auth.signOut();
        } else if (!profile.is_active) {
          // User is inactive - prevent login
          console.warn(`Inactive user attempted login: ${email}`);
          setMessage(t("auth.accountDisabled"));
          toast.error(t("auth.accountDisabledToast"));
          // Sign out the user immediately
          await supabase.auth.signOut();
        } else {
          // User is active - allow login
          toast.success(t("auth.signInSuccessToast"));
          navigate(from);
        }
      }
    } catch (error) {
      console.error("Sign in error:", error);
      setMessage(t("auth.signInError"));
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
        setMessage(t("auth.resetLinkSent"));
      } else {
        setMessage(t("auth.resetLinkError"));
      }
    } catch (error) {
      console.error("Password reset error:", error);
      setMessage(t("auth.resetError"));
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
                  src={logoUrl}
                  alt="Kiên Thành Tín Logo"
                  className="h-16 mx-auto"
                  onError={(e) => {
                    if (logoUrl !== "/logo-ktt-do.png") {
                      setLogoUrl("/logo-ktt-do.png");
                    } else {
                      e.currentTarget.style.display = "none";
                      const fallback =
                        document.getElementById("logo-fallback-left");
                      if (fallback) fallback.style.display = "block";
                    }
                  }}
                />
                <div
                  id="logo-fallback-left"
                  className="text-3xl font-bold text-red-600 hidden"
                >
                  KIÊN THÀNH TÍN
                </div>
              </div>

              <div className="space-y-4">
                <h1 className="text-4xl font-bold leading-tight text-red-700">
                  {t("auth.systemTitle")}
                </h1>
                <p className="text-xl text-gray-600 max-w-md">
                  {t("auth.systemDesc")}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 text-left max-w-sm">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <span className="text-gray-700">
                    {t("auth.featureSmart")}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                  <span className="text-gray-700">{t("auth.featureAI")}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-red-600 rounded-full"></div>
                  <span className="text-gray-700">
                    {t("auth.featureAnalytics")}
                  </span>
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
                  src={logoUrl}
                  alt="Kiên Thành Tín Logo"
                  className="h-12"
                  onError={(e) => {
                    if (logoUrl !== "/logo-ktt-do.png") {
                      setLogoUrl("/logo-ktt-do.png");
                    } else {
                      e.currentTarget.style.display = "none";
                      const fallback = document.getElementById(
                        "logo-fallback-mobile",
                      );
                      if (fallback) fallback.style.display = "block";
                    }
                  }}
                />
                <div
                  id="logo-fallback-mobile"
                  className="text-xl font-bold text-red-600 hidden"
                >
                  KIÊN THÀNH TÍN
                </div>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">
                {t("auth.systemTitle")}
              </h1>
            </div>

            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-8">
                <TabsTrigger value="signin" className="text-sm">
                  {t("auth.loginBtn")}
                </TabsTrigger>
                <TabsTrigger value="signup" className="text-sm">
                  {t("auth.signUpBtn")}
                </TabsTrigger>
                <TabsTrigger value="reset" className="text-sm">
                  {t("auth.forgotTitle")}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <Card className="border-0 shadow-2xl">
                  <CardHeader className="space-y-1 pb-8">
                    <CardTitle className="text-2xl font-bold text-center">
                      {t("auth.loginTitle")}
                    </CardTitle>
                    <CardDescription className="text-center text-gray-600">
                      {t("auth.loginDesc")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pb-8">
                    <form onSubmit={handleSignIn} className="space-y-6">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label
                            htmlFor="signin-email"
                            className="text-sm font-medium"
                          >
                            {t("auth.email")}
                          </Label>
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
                          <Label
                            htmlFor="signin-password"
                            className="text-sm font-medium"
                          >
                            {t("auth.password")}
                          </Label>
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
                          background:
                            "linear-gradient(to right, #dc2626, #b91c1c)",
                          borderColor: "#dc2626",
                        }}
                      >
                        {loading ? t("auth.loggingInBtn") : t("auth.loginBtn")}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="signup">
                <Card className="border-0 shadow-2xl">
                  <CardHeader className="space-y-1 pb-8">
                    <CardTitle className="text-2xl font-bold text-center">
                      {t("auth.signUpTitle")}
                    </CardTitle>
                    <CardDescription className="text-center text-gray-600">
                      {t("auth.signUpDesc")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pb-8">
                    <form onSubmit={handleSignUp} className="space-y-6">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label
                            htmlFor="signup-name"
                            className="text-sm font-medium"
                          >
                            {t("auth.fullName")}
                          </Label>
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
                          <Label
                            htmlFor="signup-email"
                            className="text-sm font-medium"
                          >
                            {t("auth.email")}
                          </Label>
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
                          <Label
                            htmlFor="signup-password"
                            className="text-sm font-medium"
                          >
                            {t("auth.passwordMin")}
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
                              title={t("auth.emailPasswordRequired")}
                              className="h-12 text-base pr-10"
                              placeholder="••••••••"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setShowSignupPassword(!showSignupPassword)
                              }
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
                            <p className="font-medium mb-2">
                              {t("auth.strongPasswordTitle")}
                            </p>
                            <ul className="space-y-1">
                              <li>{t("auth.strongPasswordLen")}</li>
                              <li>{t("auth.strongPasswordCase")}</li>
                              <li>{t("auth.strongPasswordNum")}</li>
                              <li>{t("auth.strongPasswordCommon")}</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                      <Button
                        type="submit"
                        className="w-full h-12 text-base bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                        disabled={loading}
                        style={{
                          background:
                            "linear-gradient(to right, #ef4444, #dc2626)",
                          borderColor: "#ef4444",
                        }}
                      >
                        {loading ? t("auth.signingUpBtn") : t("auth.signUpBtn")}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="reset">
                <Card className="border-0 shadow-2xl">
                  <CardHeader className="space-y-1 pb-8">
                    <CardTitle className="text-2xl font-bold text-center">
                      {t("auth.forgotTitle")}
                    </CardTitle>
                    <CardDescription className="text-center text-gray-600">
                      {t("auth.forgotDesc")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pb-8">
                    {!resetSent ? (
                      <form
                        onSubmit={handleResetPassword}
                        className="space-y-6"
                      >
                        <div className="space-y-2">
                          <Label
                            htmlFor="reset-email"
                            className="text-sm font-medium"
                          >
                            {t("auth.email")}
                          </Label>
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
                            background:
                              "linear-gradient(to right, #ef4444, #b91c1c)",
                            borderColor: "#ef4444",
                          }}
                        >
                          {loading
                            ? t("auth.sendingResetBtn")
                            : t("auth.sendResetBtn")}
                        </Button>
                      </form>
                    ) : (
                      <div className="text-center space-y-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                          <svg
                            className="w-8 h-8 text-green-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M5 13l4 4L19 7"
                            ></path>
                          </svg>
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-lg font-semibold">
                            {t("auth.emailSentTitle")}
                          </h3>
                          <p className="text-gray-600">
                            {t("auth.emailSentDesc")}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => setResetSent(false)}
                          className="w-full h-12"
                        >
                          {t("auth.sendAgain")}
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
                  {process.env.NODE_ENV === "development" && (
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          try {
                            const { data: session } =
                              await supabase.auth.getSession();
                            const { data: user } =
                              await supabase.auth.getUser();
                            console.log("🔍 Auth Diagnostics:", {
                              session: !!session?.session,
                              user: !!user?.user,
                            });
                            toast.info(
                              `Auth status: ${session?.session ? "Logged in" : "Not logged in"}`,
                            );
                          } catch (error) {
                            console.error("Diagnostics error:", error);
                            toast.error("Failed to run diagnostics");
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
                            toast.info("Cleared session and storage");
                          } catch (error) {
                            console.error("Auto fix error:", error);
                            toast.error("Failed to clear session");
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
