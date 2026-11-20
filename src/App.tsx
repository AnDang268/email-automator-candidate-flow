import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "@/styles/email-fix.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
// import { useAuthDebug } from "@/hooks/useAuthDebug"; // Debug mode available
import ProtectedRoute from "@/components/ProtectedRoute";
import { OperaStyleSidebar } from "@/components/OperaStyleSidebar";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { lazy, Suspense, useState, useEffect } from "react";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";

import { AIMigrationHelper } from "@/utils/aiMigration";
import { PageLoading } from "@/components/ui/loading-states";
import EmergencyAuthChecker from "@/components/EmergencyAuthChecker";
import { initializeSecurity } from "@/utils/securityConfig";
import { scheduledEmailWorker } from "@/services/scheduledEmailWorkerService";
import { Capacitor } from "@capacitor/core";
// import "@/utils/runtimeHealthCheck"; // Disabled for emergency fix
// import "@/utils/supabaseDebug"; // Debug Supabase configuration - temporarily disabled

// Initialize security on app startup
initializeSecurity();

// Lazy load pages for code splitting
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const IntegratedUserManagement = lazy(
  () => import("./pages/IntegratedUserManagement"),
);
const HRDashboard = lazy(() => import("./pages/HRDashboard"));
const EmailConfig = lazy(() => import("./pages/EmailConfig"));
const EmailComposer = lazy(() => import("./pages/EmailComposer"));
// const MasterDataPage = lazy(() => import("./pages/MasterDataPage"));
const ImprovedMasterDataManagement = lazy(
  () => import("./pages/ImprovedMasterDataManagement"),
);
const MisaMasterData = lazy(() => import("./pages/MisaMasterData"));
const ImprovedVotingDashboard = lazy(
  () => import("./pages/Voting/ImprovedVotingDashboard"),
);
const VotingAdmin = lazy(() => import("./pages/Voting/VotingAdmin"));
const JudgeScoring = lazy(() => import("./pages/Voting/JudgeScoring"));
const VotingResults = lazy(() => import("./pages/Voting/VotingResults"));
const VotingAnalytics = lazy(() => import("./pages/Voting/VotingAnalytics"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Email Automation Pages removed - ShareLink moved to SystemAdmin
const SystemAdmin = lazy(() => import("./pages/SystemAdmin"));
const SaleOrdersPage = lazy(() => import("./pages/SaleOrders"));
// OCR components removed - now integrated into System Admin

// Asset Management Pages
const AssetManagement = lazy(() => import("./pages/AssetManagement"));
const AssetMaintenanceReport = lazy(
  () => import("./pages/AssetMaintenanceReport"),
);
const InventoryReport = lazy(() => import("./pages/InventoryReport"));
const ContractManagement = lazy(() => import("./pages/ContractManagement"));
const NetworkInfrastructureManagement = lazy(
  () => import("./pages/NetworkInfrastructureManagement"),
);
const UserResourceManagement = lazy(
  () => import("./pages/UserResourceManagement"),
);
const EmployeeManagementPage = lazy(() =>
  import("./components/EmployeeManagement").then((m) => ({
    default: m.EmployeeManagement,
  })),
);
const ImportConfigSetup = lazy(() => import("./pages/ImportConfigSetup"));
const CredentialVault = lazy(() => import("./pages/CredentialVault"));
const PurchaseRequestManager = lazy(() =>
  import("./components/PurchaseRequestManager").then((m) => ({
    default: m.PurchaseRequestManager,
  })),
);
const BudgetPage = lazy(() => import("./pages/BudgetPage"));
const LicenseManagement = lazy(() => import("./pages/LicenseManagement"));
const AssetDetailView = lazy(() => import("./pages/AssetDetailView"));

// Debug Pages
const ImportErrorRecoveryDemo = lazy(
  () => import("./components/ImportErrorRecoveryDemo"),
);
const CVStorageDemo = lazy(() => import("./components/CVStorageDemo"));
const CVImportDemo = lazy(() => import("./components/CVImportDemo"));

// Evaluation Report
const EvaluationReport = lazy(() => import("./pages/EvaluationReport"));

// Analytics Dashboard
const AnalyticsDashboard = lazy(() => import("./pages/AnalyticsDashboard"));
const HandoverSigningPage = lazy(() => import("./pages/HandoverSigningPage")); // ✅ Added lazy import
const LabelPrintingPage = lazy(() => import("./pages/LabelPrintingPage")); // ✅ QR Label Printing
const BulkQrPrintingPage = lazy(() => import("./pages/BulkQrPrintingPage")); // ✅ Bulk QR Printing
const MobileScannerPage = lazy(() => import("./pages/MobileScannerPage")); // ✅ Mobile Scanner
const MobileTicketManager = lazy(() => import("./pages/MobileTicketManager")); // ✅ New Ticket Manager
const MobileTicketDetail = lazy(() => import("./pages/MobileTicketDetail")); // ✅ New Ticket Detail
const WarehouseCheckReport = lazy(() => import("./pages/WarehouseCheckReport")); // ✅ Warehouse Audit Report
const DesktopScannerPage = lazy(() => import("./pages/DesktopScannerPage")); // ✅ Desktop Gun Scanner

// Interview Routing Configuration
const RoutingTemplateManagement = lazy(
  () => import("./pages/RoutingTemplateManagement"),
);

// Calendar Management
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const PublicCalendarPage = lazy(() => import("./pages/PublicCalendarPage"));
const GoogleCalendarCallback = lazy(
  () => import("./pages/GoogleCalendarCallback"),
);
const FixCalendarEventsPage = lazy(
  () => import("./pages/FixCalendarEventsPage"),
);

// Interviewer Dashboard
const InterviewerDashboard = lazy(() => import("./pages/InterviewerDashboard"));

// Candidate & Evaluation Pages (for email links)
const CandidateDetailPage = lazy(() => import("./pages/CandidateDetailPage"));
const EvaluationFormPage = lazy(() => import("./pages/EvaluationFormPage"));

// Permission Matrix
const PermissionMatrix = lazy(() => import("./components/PermissionMatrix"));

// Company Wiki Portal (public access)
const WikiList = lazy(() =>
  import("./pages/Wiki/WikiList").catch(() => {
    // Fallback on error - reload page to clear cache
    window.location.href = "/wiki";
    return { default: () => <></> };
  }),
);
const WikiDetail = lazy(() =>
  import("./pages/Wiki/WikiDetail").catch(() => {
    // Fallback on error - reload page to clear cache
    window.location.reload();
    return { default: () => <></> };
  }),
);

// User Pages
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const SurveyBuilder = lazy(() => import("./pages/Admin/SurveyBuilder"));
const PublicSurveyForm = lazy(() => import("./pages/PublicSurveyForm"));

// Warehouse Management (Used as component)
// const WarehouseManagement = lazy(() => import("./pages/WarehouseManagement"));

const WikiAdmin = lazy(() =>
  import("./pages/Wiki/WikiAdmin").catch(() => {
    window.location.href = "/wiki/admin";
    return { default: () => <></> };
  }),
);
const WikiAnalytics = lazy(() =>
  import("./pages/Wiki/WikiAnalytics").catch(() => {
    window.location.href = "/wiki/analytics";
    return { default: () => <></> };
  }),
);
const WikiSigningPage = lazy(() =>
  import("./pages/Wiki/WikiSigningPage").catch(() => {
    window.location.reload();
    return { default: () => <></> };
  }),
);
const WikiDocComposerPage = lazy(() =>
  import("./pages/Wiki/WikiDocComposerPage").catch(() => {
    window.location.reload();
    return { default: () => <></> };
  }),
);
const TemplateAdmin = lazy(() =>
  import("./pages/Wiki/TemplateAdmin").catch(() => {
    window.location.reload();
    return { default: () => <></> };
  }),
);

// BOD Quarterly Report
const BODReport = lazy(() => import("./pages/BODReport"));
import {
  applyThemeConfigToDOM,
  DEFAULT_THEME_CONFIG,
} from "@/components/bod-report/ThemeSettings";

const queryClient = new QueryClient();

const AppLayoutContent = ({ children }: { children: React.ReactNode }) => {
  const { open: sidebarExpanded, setOpen: setSidebarExpanded } = useSidebar();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [sidebarPin, setSidebarPin] = useState<"Pinned" | "Floating">(() => {
    try {
      const stored = localStorage.getItem("bod-theme-settings");
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.sidebarPin || "Pinned";
      }
    } catch {
      // ignore JSON parse error and fallback to Pinned
    }
    return "Pinned";
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const config = (e as CustomEvent).detail;
      if (config) {
        if (config.sidebarPin) {
          setSidebarPin(config.sidebarPin);
        }
        applyThemeConfigToDOM(config);
      }
    };
    window.addEventListener("bod-theme-changed", handleThemeChange);
    return () =>
      window.removeEventListener("bod-theme-changed", handleThemeChange);
  }, []);

  return (
    <div className="h-[100dvh] w-full bg-gradient-to-br from-slate-50 to-gray-100 flex overflow-hidden">
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="fixed top-4 left-4 z-[60] lg:hidden bg-white shadow-lg rounded-lg p-2 border"
      >
        {isMobileMenuOpen ? (
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        ) : (
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        )}
      </button>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setIsMobileMenuOpen(false);
            }
          }}
          tabIndex={0}
          role="button"
          aria-label="Close mobile menu"
        />
      )}

      <OperaStyleSidebar
        onToggle={setSidebarExpanded}
        isMobileMenuOpen={isMobileMenuOpen}
        onMobileMenuToggle={setIsMobileMenuOpen}
      />
      <div
        className={`flex-1 transition-all duration-300 ease-in-out ${
          sidebarPin === "Floating"
            ? "lg:ml-0"
            : sidebarExpanded
              ? "lg:ml-72"
              : "lg:ml-16"
        } ml-0 sidebar-content-area overflow-y-auto overflow-x-clip`}
        data-sidebar-expanded={sidebarExpanded}
      >
        <main className="w-full relative flex flex-col min-h-screen">
          {children}
        </main>
      </div>
    </div>
  );
};

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider defaultOpen={false}>
      <AppLayoutContent>{children}</AppLayoutContent>
    </SidebarProvider>
  );
};

// Root route handler with emergency fallback
const RootRoute = () => {
  const { user, loading } = useAuth();
  const [showEmergencyCheck, setShowEmergencyCheck] = useState(false);

  // Show emergency checker after 10 seconds of loading
  useEffect(() => {
    if (loading) {
      const timer = setTimeout(() => {
        setShowEmergencyCheck(true);
      }, 10000); // 10 seconds

      return () => clearTimeout(timer);
    }
  }, [loading]);

  // If running on native platform (Android App), always redirect to Wiki
  if (Capacitor.isNativePlatform()) {
    return <Navigate to="/wiki" replace />;
  }

  if (loading && !showEmergencyCheck) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Đang tải...</p>
          <p className="text-sm text-gray-500 mt-2">
            Nếu trang không tải sau 10 giây, hệ thống sẽ hiển thị tùy chọn debug
          </p>
        </div>
      </div>
    );
  }

  // If loading too long, show emergency checker
  if (loading && showEmergencyCheck) {
    return <EmergencyAuthChecker />;
  }

  // If no user, check if we should show emergency checker or auth page
  if (!user) {
    // DEV BYPASS: Allow rendering the route without auth to inspect styling
    return <Navigate to="/auth" replace />;
  }

  // If user exists, render the dashboard with layout
  return (
    <AppLayout>
      <Suspense fallback={<PageLoading message="Đang tải trang chủ..." />}>
        <Index />
      </Suspense>
    </AppLayout>
  );
};

// Helper layout for Wiki - shows Sidebar only if logged in
const WikiLayout = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();

  if (user) {
    return <AppLayout>{children}</AppLayout>;
  }
  return <>{children}</>;
};

const BulkQrRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoading message="Đang xác thực quyền truy cập..." />;
  }

  return (
    <Suspense
      fallback={<PageLoading message="Đang tải trang in hàng loạt..." />}
    >
      {user ? (
        <AppLayout>
          <BulkQrPrintingPage />
        </AppLayout>
      ) : (
        <SidebarProvider defaultOpen={false}>
          <div className="min-h-screen bg-white">
            <BulkQrPrintingPage />
          </div>
        </SidebarProvider>
      )}
    </Suspense>
  );
};

// Component to dynamically sync browser tab title with i18n systemTitle on route/lang change
const TitleUpdater = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname;

    // Only update default title for general portal pages and auth
    if (
      path === "/" ||
      path === "/auth" ||
      path === "/hr" ||
      path === "/settings" ||
      path === "/profile"
    ) {
      document.title = t("auth.systemTitle");
    }
  }, [location.pathname, t, i18n.language]);

  return null;
};

const App = () => {
  // Run AI migration and start scheduled email worker on app startup
  useEffect(() => {
    const initializeAI = async () => {
      try {
        console.log("🚀 Starting AI system initialization...");
        await AIMigrationHelper.autoMigrate();
        console.log("✅ AI system initialization completed");
      } catch (error) {
        console.error("❌ Failed to initialize AI system:", error);
      }
    };

    const initializeEmailWorker = () => {
      try {
        console.log("🚀 Starting scheduled email worker...");
        const config = scheduledEmailWorker.getConfig();
        if (config.enabled) {
          scheduledEmailWorker.start();
          console.log("✅ Scheduled email worker started automatically");
        } else {
          console.log("ℹ️ Scheduled email worker is disabled in config");
        }
      } catch (error) {
        console.error("❌ Failed to start scheduled email worker:", error);
      }
    };

    // Global error handler for uncaught errors
    const handleGlobalError = (event: ErrorEvent) => {
      // Suppress Range/Selection errors from browser/extensions
      if (event.error && event.error.name === "InvalidNodeTypeError") {
        event.preventDefault();
        console.warn(
          "⚠️ Suppressed InvalidNodeTypeError (likely from browser extension or DevTools)",
        );
        return;
      }
      // Suppress other benign errors
      if (
        event.message &&
        (event.message.includes("selectNode") ||
          event.message.includes("message channel closed"))
      ) {
        event.preventDefault();
        console.warn(
          "⚠️ Suppressed benign error (likely from browser/extension)",
        );
        return;
      }
    };

    // Global unhandled rejection handler
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      // Suppress Chrome Extension errors
      if (event.reason?.message?.includes("message channel closed")) {
        event.preventDefault();
        return;
      }

      // Log but don't crash on API errors
      if (event.reason?.status === 400) {
        event.preventDefault();
        console.warn("⚠️ Caught 400 error:", event.reason);
        return;
      }
    };

    window.addEventListener("error", handleGlobalError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    initializeAI();
    initializeEmailWorker();

    // Sync theme config on mount
    try {
      const stored = localStorage.getItem("bod-report-theme-config");
      let config;
      if (stored) {
        config = JSON.parse(stored);
        // Force upgrade/update to Kiên Thành Tín Red defaults if not customized
        if (
          config.buttonBgColor === undefined ||
          config.buttonBgColor === "" ||
          config.buttonBgColor === "#9F0000"
        ) {
          config.primaryColor = "Đỏ Kiên Thành Tín";
          config.scopePrimaryColor = "Toàn hệ thống";
          config.buttonBgColor = "#9F0000";
          config.buttonTextColor = "#ffffff";
          config.buttonSize = "Mặc định (Standard)";
          config.scopeButtonStyles = "Toàn hệ thống";
          localStorage.setItem(
            "bod-report-theme-config",
            JSON.stringify(config),
          );
        }
      } else {
        // First time initialization, load from our new KTT Red DEFAULT_THEME_CONFIG
        config = DEFAULT_THEME_CONFIG;
        localStorage.setItem("bod-report-theme-config", JSON.stringify(config));
      }
      applyThemeConfigToDOM(config);
    } catch (e) {
      console.error("Failed to sync theme config on mount:", e);
    }

    // Cleanup
    return () => {
      window.removeEventListener("error", handleGlobalError);
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
      );
    };
  }, []);

  // Handle Android Back Button
  useEffect(() => {
    import("@capacitor/app").then(({ App: CapacitorApp }) => {
      CapacitorApp.addListener("backButton", () => {
        if (window.location.pathname === "/wiki") {
          CapacitorApp.exitApp();
        } else {
          // Always go back to Wiki Home if not there
          window.location.href = "/wiki";
        }
      });
    });

    // Cleanup listener handled by Capacitor internally or adding removeListener if needed
    // But for top-level App it's fine
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AuthProvider>
            <BrowserRouter>
              <TitleUpdater />
              <Suspense fallback={<PageLoading message="Đang tải..." />}>
                <Routes>
                  <Route
                    path="/auth"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang tải trang đăng nhập..." />
                        }
                      >
                        <Auth />
                      </Suspense>
                    }
                  />
                  <Route path="/" element={<RootRoute />} />
                  <Route
                    path="/hr"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải HR Dashboard..." />
                            }
                          >
                            <HRDashboard />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/warehouse-check-report"
                    element={<WarehouseCheckReport />}
                  />
                  {/* Master Data Management */}
                  <Route
                    path="/master-data"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Danh mục..." />
                            }
                          >
                            <ImprovedMasterDataManagement />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* <Route path="/warehouses" element={<WarehouseManagement />} /> */}
                  <Route
                    path="/users"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải quản lý người dùng..." />
                            }
                          >
                            <IntegratedUserManagement />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Redirect /permissions to /users for backward compatibility */}
                  <Route
                    path="/permissions"
                    element={<Navigate to="/users" replace />}
                  />

                  {/* Permission Matrix - Visual representation of permissions across roles */}
                  <Route
                    path="/permission-matrix"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải ma trận phân quyền..." />
                            }
                          >
                            <PermissionMatrix />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* ========== COMPANY WIKI PORTAL (PUBLIC ACCESS) ========== */}
                  <Route
                    path="/wiki"
                    element={
                      <Suspense
                        fallback={<PageLoading message="Đang tải Wiki..." />}
                      >
                        <WikiLayout>
                          <WikiList />
                        </WikiLayout>
                      </Suspense>
                    }
                  />
                  <Route
                    path="/wiki/analytics"
                    element={
                      <ProtectedRoute
                        requirePermission={{
                          resource: "wiki_admin",
                          action: "view",
                        }}
                      >
                        <WikiLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Analytics..." />
                            }
                          >
                            <WikiAnalytics />
                          </Suspense>
                        </WikiLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/wiki/templates/admin"
                    element={
                      <ProtectedRoute requirePermissionPath="company_wiki.admin.view">
                        <WikiLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Quản lý Mẫu..." />
                            }
                          >
                            <TemplateAdmin />
                          </Suspense>
                        </WikiLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/wiki/:slug"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang tải tài liệu..." />
                        }
                      >
                        <WikiLayout>
                          <WikiDetail />
                        </WikiLayout>
                      </Suspense>
                    }
                  />
                  <Route
                    path="/wiki/sign/:documentId"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang tải trang ký..." />
                        }
                      >
                        <WikiSigningPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/wiki/docsign/new"
                    element={
                      <ProtectedRoute
                        requirePermission={{
                          resource: "wiki_admin",
                          action: "add",
                        }}
                      >
                        <WikiLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trình soạn thảo..." />
                            }
                          >
                            <WikiDocComposerPage />
                          </Suspense>
                        </WikiLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/wiki/docsign/:id"
                    element={
                      <ProtectedRoute
                        requirePermission={{
                          resource: "wiki_admin",
                          action: "edit",
                        }}
                      >
                        <WikiLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trình soạn thảo..." />
                            }
                          >
                            <WikiDocComposerPage />
                          </Suspense>
                        </WikiLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* User Routes - Profile & Settings */}
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Survey Builder & Take Survey Routes */}
                  <Route
                    path="/surveys"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải danh sách khảo sát..." />
                            }
                          >
                            <SurveyBuilder />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/surveys/:id"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trình thiết kế khảo sát..." />
                            }
                          >
                            <SurveyBuilder />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/survey/take/:id"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang tải trang khảo sát..." />
                        }
                      >
                        <PublicSurveyForm />
                      </Suspense>
                    }
                  />
                  {/* ========== END WIKI ROUTES ========== */}

                  {/* Digital Handover Signing (Public Access via Token) */}
                  <Route
                    path="/handover/sign/:token"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang tải trang ký nhận..." />
                        }
                      >
                        <HandoverSigningPage />
                      </Suspense>
                    }
                  />

                  {/* Public Calendar Sharing View (Access via Token) */}
                  <Route
                    path="/public/calendar/:token"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang tải lịch chia sẻ..." />
                        }
                      >
                        <PublicCalendarPage />
                      </Suspense>
                    }
                  />

                  {/* QR Label Printing */}
                  <Route
                    path="/printing"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trang in tem..." />
                            }
                          >
                            <LabelPrintingPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Bulk QR Printing (Public Access with Smart Layout) */}
                  <Route path="/bulk-printing" element={<BulkQrRoute />} />
                  {/* Inventory Ticket System */}
                  <Route
                    path="/mobile-ticket"
                    element={
                      <ProtectedRoute
                        requirePermission={{
                          resource: "mobile_scanner",
                          action: "add",
                        }}
                      >
                        <AppLayout>
                          <MobileTicketManager />
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/mobile-ticket/:id"
                    element={
                      <ProtectedRoute
                        requirePermission={{
                          resource: "mobile_scanner",
                          action: "add",
                        }}
                      >
                        <AppLayout>
                          <MobileTicketDetail />
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Redirect legacy /mobile-scanner to new system */}
                  <Route
                    path="/mobile-scanner"
                    element={
                      <ProtectedRoute
                        requirePermission={{
                          resource: "mobile_scanner",
                          action: "add",
                        }}
                      >
                        <MobileTicketManager />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/warehouse-report"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "mobile_scanner" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải báo cáo kiểm kho..." />
                            }
                          >
                            <WarehouseCheckReport />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/desktop-scanner"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải máy quét..." />
                            }
                          >
                            <DesktopScannerPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/email-config"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải cấu hình email..." />
                            }
                          >
                            <EmailConfig />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/bod-report"
                    element={
                      <ProtectedRoute requirePermissionPath="bod_report.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải báo cáo quý..." />
                            }
                          >
                            <BODReport />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/sale-orders"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Đơn đặt hàng..." />
                            }
                          >
                            <SaleOrdersPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/misa-master-data"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải MISA Master Data..." />
                            }
                          >
                            <MisaMasterData />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Voting System Routes */}
                  <Route
                    path="/voting"
                    element={
                      <ProtectedRoute requirePermissionPath="vote_show.dashboard.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải bảng điều khiển voting..." />
                            }
                          >
                            <ImprovedVotingDashboard />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/voting/dashboard"
                    element={
                      <ProtectedRoute requirePermissionPath="vote_show.dashboard.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải bảng điều khiển voting..." />
                            }
                          >
                            <ImprovedVotingDashboard />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/voting/admin"
                    element={
                      <ProtectedRoute requirePermissionPath="vote_show.admin.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải quản trị voting..." />
                            }
                          >
                            <VotingAdmin />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/voting/results"
                    element={
                      <ProtectedRoute requirePermissionPath="vote_show.results.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải kết quả voting..." />
                            }
                          >
                            <VotingResults />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/voting/analytics"
                    element={
                      <ProtectedRoute requirePermissionPath="vote_show.analytics.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải analytics voting..." />
                            }
                          >
                            <VotingAnalytics />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/voting/judge/:token"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang tải trang chấm điểm..." />
                        }
                      >
                        <JudgeScoring />
                      </Suspense>
                    }
                  />
                  {/* Redirect voting settings to voting admin tab */}
                  <Route
                    path="/voting/settings"
                    element={
                      <Navigate to="/voting/admin?tab=settings" replace />
                    }
                  />
                  {/* Dashboard route for compatibility */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trang chủ..." />
                            }
                          >
                            <Index />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Evaluation Report */}
                  <Route
                    path="/evaluation-report"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "evaluation" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải báo cáo đánh giá..." />
                            }
                          >
                            <EvaluationReport />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* IT Summary Report Redirect */}
                  <Route
                    path="/it-summary-report"
                    element={<Navigate to="/budget?tab=report" replace />}
                  />
                  {/* Analytics Dashboard */}
                  <Route
                    path="/analytics"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "analytics" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Analytics Dashboard..." />
                            }
                          >
                            <AnalyticsDashboard />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* IT Budget Management */}
                  <Route
                    path="/budget"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "assets" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Quản lý ngân sách..." />
                            }
                          >
                            <BudgetPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* License Management */}
                  <Route
                    path="/license-management"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "assets" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Quản lý Bản quyền..." />
                            }
                          >
                            <LicenseManagement />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Routing Template Management */}
                  <Route
                    path="/routing-templates"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "routing_templates" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải quản lý routing templates..." />
                            }
                          >
                            <RoutingTemplateManagement />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Calendar Management */}
                  <Route
                    path="/calendar"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "calendar" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải lịch..." />
                            }
                          >
                            <CalendarPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Google Calendar OAuth Callback */}
                  <Route
                    path="/calendar/callback"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang xử lý kết nối Google Calendar..." />
                        }
                      >
                        <GoogleCalendarCallback />
                      </Suspense>
                    }
                  />
                  {/* Temporary Admin: Fix Calendar Events */}
                  <Route
                    path="/fix-calendar-events"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trang sửa lỗi..." />
                            }
                          >
                            <FixCalendarEventsPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Interviewer Dashboard */}
                  <Route
                    path="/my-interviews"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải phỏng vấn của bạn..." />
                            }
                          >
                            <InterviewerDashboard />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Candidate Detail Page (for email links) */}
                  <Route
                    path="/candidates/:id"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải hồ sơ ứng viên..." />
                            }
                          >
                            <CandidateDetailPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Evaluation Form Page (for email links) */}
                  <Route
                    path="/evaluations"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải form đánh giá..." />
                            }
                          >
                            <EvaluationFormPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Missing voting sub-routes */}
                  <Route
                    path="/voting/judges"
                    element={
                      <ProtectedRoute voteShowAdmin>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải quản lý giám khảo..." />
                            }
                          >
                            <VotingAdmin />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/voting/acts"
                    element={
                      <ProtectedRoute voteShowAdmin>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải quản lý tiết mục..." />
                            }
                          >
                            <VotingAdmin />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* ShareLink Processor - redirect to System Admin */}
                  <Route
                    path="/email/sharelink"
                    element={
                      <Navigate to="/system-admin?tab=sharelink" replace />
                    }
                  />
                  <Route
                    path="/email/composer"
                    element={
                      <ProtectedRoute>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trình soạn thảo..." />
                            }
                          >
                            <EmailComposer />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Redirect AI Config to System Admin */}
                  <Route
                    path="/ai-config"
                    element={<Navigate to="/system-admin?tab=ai" replace />}
                  />
                  {/* Asset Management Routes */}
                  <Route
                    path="/assets/:id"
                    element={
                      <Suspense
                        fallback={
                          <PageLoading message="Đang tải thông tin tài sản..." />
                        }
                      >
                        <AssetDetailView />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/assets"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "assets" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Quản lý Tài sản..." />
                            }
                          >
                            <AssetManagement />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/reports/asset-maintenance"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "assets" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải báo cáo bảo trì..." />
                            }
                          >
                            <AssetMaintenanceReport />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/reports/inventory"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "assets" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải báo cáo tồn kho..." />
                            }
                          >
                            <InventoryReport />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Credential Vault Route */}
                  <Route
                    path="/vault"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "assets" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Credential Vault..." />
                            }
                          >
                            <CredentialVault />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  {/* Purchase Requests Route */}
                  <Route
                    path="/purchase-requests"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "assets" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Yêu cầu Mua sắm..." />
                            }
                          >
                            <PurchaseRequestManager />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/contracts"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "contracts" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Quản lý Hợp đồng..." />
                            }
                          >
                            <ContractManagement />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/network"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "network" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Quản lý Hạ tầng Mạng..." />
                            }
                          >
                            <NetworkInfrastructureManagement />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/user-resources"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "user_resources" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Quản lý Tài Nguyên..." />
                            }
                          >
                            <UserResourceManagement />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/employees"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Quản lý Nhân Viên..." />
                            }
                          >
                            <EmployeeManagementPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/import-config-setup"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Import Config Setup..." />
                            }
                          >
                            <ImportConfigSetup />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/system-admin"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải System Administration..." />
                            }
                          >
                            <SystemAdmin />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Wiki Admin - Protected Route */}
                  <Route
                    path="/wiki/admin"
                    element={
                      <ProtectedRoute requirePermissionPath="company_wiki.admin.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Wiki Admin..." />
                            }
                          >
                            <WikiAdmin />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Wiki Analytics - Protected Route */}
                  <Route
                    path="/wiki/analytics"
                    element={
                      <ProtectedRoute requirePermissionPath="company_wiki.admin.analytics">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Wiki Analytics..." />
                            }
                          >
                            <WikiAnalytics />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* OCR routes removed - functionality moved to System Admin */}

                  {/* AI Debug - REMOVED by user request */}
                  {/* <Route
                  path="/ai-debug"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'system_debug' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải AI Debug..." />}>
                          <AIDebugPage />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                /> */}

                  <Route
                    path="/import-error-recovery-demo"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Import Error Recovery Demo..." />
                            }
                          >
                            <ImportErrorRecoveryDemo />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/cv-storage-demo"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải CV Storage Demo..." />
                            }
                          >
                            <CVStorageDemo />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/cv-import-demo"
                    element={
                      <ProtectedRoute adminOnly>
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải CV Import Demo..." />
                            }
                          >
                            <CVImportDemo />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Bulk QR Printing */}
                  <Route
                    path="/bulk-qr-print"
                    element={
                      <ProtectedRoute requirePermissionPath="bulk_printing.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trang in QR hàng loạt..." />
                            }
                          >
                            <BulkQrPrintingPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Label Printing */}
                  <Route
                    path="/label-print"
                    element={
                      <ProtectedRoute requirePermissionPath="bulk_printing.view">
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải trang in tem..." />
                            }
                          >
                            <LabelPrintingPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Mobile Scanner */}
                  <Route
                    path="/mobile-scanner"
                    element={
                      <ProtectedRoute
                        requirePermission={{ resource: "mobile_scanner" }}
                      >
                        <AppLayout>
                          <Suspense
                            fallback={
                              <PageLoading message="Đang tải Mobile Scanner..." />
                            }
                          >
                            <MobileScannerPage />
                          </Suspense>
                        </AppLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Company Info Migration - REMOVED by user request */}
                  {/* <Route
                  path="/company-migration"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'migrations' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Company Info Migration..." />}>
                          <CompanyInfoMigration />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                /> */}

                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route
                    path="*"
                    element={
                      <Suspense
                        fallback={<PageLoading message="Đang tải..." />}
                      >
                        <NotFound />
                      </Suspense>
                    }
                  />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
