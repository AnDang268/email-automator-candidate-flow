import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "@/styles/email-fix.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
// import { useAuthDebug } from "@/hooks/useAuthDebug"; // Debug mode available
import ProtectedRoute from "@/components/ProtectedRoute";
import { OperaStyleSidebar } from "@/components/OperaStyleSidebar";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { lazy, Suspense, useState, useEffect } from "react";
import { AIMigrationHelper } from "@/utils/aiMigration";
import { PageLoading } from "@/components/ui/loading-states";
import EmergencyAuthChecker from "@/components/EmergencyAuthChecker";
import { initializeSecurity } from "@/utils/securityConfig";
// import "@/utils/runtimeHealthCheck"; // Disabled for emergency fix
// import "@/utils/supabaseDebug"; // Debug Supabase configuration - temporarily disabled

// Initialize security on app startup
initializeSecurity();

// Lazy load pages for code splitting
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const IntegratedUserManagement = lazy(() => import("./pages/IntegratedUserManagement"));
const EmailConfig = lazy(() => import("./pages/EmailConfig"));
const ImprovedMasterDataManagement = lazy(() => import("./pages/ImprovedMasterDataManagement"));
// const MasterDataManagement = lazy(() => import("./pages/MasterDataManagement"));
const ImprovedVotingDashboard = lazy(() => import("./pages/Voting/ImprovedVotingDashboard"));
const VotingAdmin = lazy(() => import("./pages/Voting/VotingAdmin"));
const JudgeScoring = lazy(() => import("./pages/Voting/JudgeScoring"));
const VotingResults = lazy(() => import("./pages/Voting/VotingResults"));
const VotingAnalytics = lazy(() => import("./pages/Voting/VotingAnalytics"));
const VotingSettings = lazy(() => import("./pages/Voting/VotingSettings"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Email Automation Pages
const SmartEmailComposerPage = lazy(() => import("./pages/Email/SmartEmailComposerPage"));
const ShareLinkProcessorPage = lazy(() => import("./pages/Email/ShareLinkProcessorPage"));
const CompanyInfoMigration = lazy(() => import("./pages/CompanyInfoMigration"));

const SystemAdmin = lazy(() => import("./pages/SystemAdmin"));
const GoogleSheetsConfig = lazy(() => import("./pages/GoogleSheetsConfig"));
// OCR components removed - now integrated into System Admin

// Asset Management Pages
const AssetManagement = lazy(() => import("./pages/AssetManagement"));
const ContractManagement = lazy(() => import("./pages/ContractManagement"));
const NetworkInfrastructureManagement = lazy(() => import("./pages/NetworkInfrastructureManagement"));
const UserResourceManagement = lazy(() => import("./pages/UserResourceManagement"));
const ExcelImport = lazy(() => import("./pages/ExcelImport"));
const ImportConfigSetup = lazy(() => import("./pages/ImportConfigSetup"));

// Debug Pages
const AIDebugPage = lazy(() => import("./pages/AIDebugPage"));
const ImportErrorRecoveryDemo = lazy(() => import("./components/ImportErrorRecoveryDemo"));
const CVStorageDemo = lazy(() => import("./components/CVStorageDemo"));
const CVImportDemo = lazy(() => import("./components/CVImportDemo"));

// Evaluation Report
const EvaluationReport = lazy(() => import("./pages/EvaluationReport"));

// Analytics Dashboard
const AnalyticsDashboard = lazy(() => import("./pages/AnalyticsDashboard"));

// Interview Routing Configuration
const RoutingTemplateManagement = lazy(() => import("./pages/RoutingTemplateManagement"));

// Calendar Management
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const GoogleCalendarCallback = lazy(() => import("./pages/GoogleCalendarCallback"));
const FixCalendarEventsPage = lazy(() => import("./pages/FixCalendarEventsPage"));

// Interviewer Dashboard
const InterviewerDashboard = lazy(() => import("./pages/InterviewerDashboard"));

// Candidate & Evaluation Pages (for email links)
const CandidateDetailPage = lazy(() => import("./pages/CandidateDetailPage"));
const EvaluationFormPage = lazy(() => import("./pages/EvaluationFormPage"));

const queryClient = new QueryClient();

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="fixed top-4 left-4 z-[60] lg:hidden bg-white shadow-lg rounded-lg p-2 border"
      >
        {isMobileMenuOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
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
        className={`transition-all duration-300 ease-in-out ${
          sidebarExpanded ? 'lg:ml-72' : 'lg:ml-16'
        } ml-0 sidebar-content-area`}
        data-sidebar-expanded={sidebarExpanded}
      >
        {/* Vercel Standard Layout: Container with max-width 1170px */}
        <main className="min-h-screen w-full">
          <div className="container-main section-spacing">
            {children}
          </div>
        </main>
      </div>
    </div>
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
    // Check if there's an auth error pattern
    const hasAuthError = window.location.search.includes('error') || 
                        window.location.hash.includes('error') ||
                        localStorage.getItem('auth_persistent_error') === 'true';
    
    if (hasAuthError) {
      return <EmergencyAuthChecker />;
    }
    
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

const App = () => {
  // Run AI migration on app startup
  useEffect(() => {
    const initializeAI = async () => {
      try {
        console.log('🚀 Starting AI system initialization...');
        await AIMigrationHelper.autoMigrate();
        console.log('✅ AI system initialization completed');
      } catch (error) {
        console.error('❌ Failed to initialize AI system:', error);
      }
    };
    
    initializeAI();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AuthProvider>
            <BrowserRouter>
            <Suspense fallback={<PageLoading message="Đang tải..." />}>
              <Routes>
                <Route 
                  path="/auth" 
                  element={
                    <Suspense fallback={<PageLoading message="Đang tải trang đăng nhập..." />}>
                      <Auth />
                    </Suspense>
                  } 
                />
                <Route path="/" element={<RootRoute />} />
                <Route
                  path="/users"
                  element={
                    <ProtectedRoute adminOnly>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải quản lý người dùng..." />}>
                          <IntegratedUserManagement />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                {/* Redirect /permissions to /users for backward compatibility */}
                <Route path="/permissions" element={<Navigate to="/users" replace />} />
                <Route
                  path="/email-config"
                  element={
                    <ProtectedRoute adminOnly>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải cấu hình email..." />}>
                          <EmailConfig />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/master-data-management"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'master_data' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải dữ liệu master..." />}>
                          <ImprovedMasterDataManagement />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/master-data"
                  element={<Navigate to="/master-data-management" replace />}
                />
                {/* Voting System Routes */}
                <Route
                  path="/voting"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải bảng điều khiển voting..." />}>
                          <ImprovedVotingDashboard />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/voting/dashboard"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải bảng điều khiển voting..." />}>
                          <ImprovedVotingDashboard />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/voting/admin"
                  element={
                    <ProtectedRoute voteShowAdmin>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải quản trị voting..." />}>
                          <VotingAdmin />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/voting/results"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải kết quả voting..." />}>
                          <VotingResults />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/voting/analytics"
                  element={
                    <ProtectedRoute voteShowAdmin>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải analytics voting..." />}>
                          <VotingAnalytics />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/voting/judge/:token"
                  element={
                    <Suspense fallback={<PageLoading message="Đang tải trang chấm điểm..." />}>
                      <JudgeScoring />
                    </Suspense>
                  }
                />
                <Route
                  path="/voting/settings"
                  element={
                    <ProtectedRoute adminOnly>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải cài đặt voting..." />}>
                          <VotingSettings />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                {/* Dashboard route for compatibility */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải trang chủ..." />}>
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
                    <ProtectedRoute requirePermission={{ resource: 'evaluation' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải báo cáo đánh giá..." />}>
                          <EvaluationReport />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                {/* Analytics Dashboard */}
                <Route
                  path="/analytics"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'analytics' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Analytics Dashboard..." />}>
                          <AnalyticsDashboard />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                {/* Routing Template Management */}
                <Route
                  path="/routing-templates"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'routing_templates' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải quản lý routing templates..." />}>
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
                    <ProtectedRoute requirePermission={{ resource: 'calendar' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải lịch..." />}>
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
                    <Suspense fallback={<PageLoading message="Đang xử lý kết nối Google Calendar..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải trang sửa lỗi..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải phỏng vấn của bạn..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải hồ sơ ứng viên..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải form đánh giá..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải quản lý giám khảo..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải quản lý tiết mục..." />}>
                          <VotingAdmin />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                
                {/* Email Automation Routes */}
                <Route
                  path="/email/composer"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'email_automation' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Smart Email Composer..." />}>
                          <SmartEmailComposerPage />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/email/sharelink"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'email_automation' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải ShareLink Processor..." />}>
                          <ShareLinkProcessorPage />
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
                  path="/assets"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'assets' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Quản lý Tài sản..." />}>
                          <AssetManagement />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/contracts"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'contracts' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Quản lý Hợp đồng..." />}>
                          <ContractManagement />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/network"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'network' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Quản lý Hạ tầng Mạng..." />}>
                          <NetworkInfrastructureManagement />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/user-resources"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'user_resources' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Quản lý Tài Nguyên..." />}>
                          <UserResourceManagement />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/excel-import"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'excel_import' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Excel Import..." />}>
                          <ExcelImport />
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
                        <Suspense fallback={<PageLoading message="Đang tải Import Config Setup..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải System Administration..." />}>
                          <SystemAdmin />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />

                {/* OCR routes removed - functionality moved to System Admin */}

                <Route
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
                />

                <Route
                  path="/import-error-recovery-demo"
                  element={
                    <ProtectedRoute adminOnly>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Import Error Recovery Demo..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải CV Storage Demo..." />}>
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
                        <Suspense fallback={<PageLoading message="Đang tải CV Import Demo..." />}>
                          <CVImportDemo />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/google-sheets-config"
                  element={
                    <ProtectedRoute requirePermission={{ resource: 'google_sheets' }}>
                      <AppLayout>
                        <Suspense fallback={<PageLoading message="Đang tải Google Sheets Configuration..." />}>
                          <GoogleSheetsConfig />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />


                {/* Company Info Migration Route - ADMIN ONLY */}
                <Route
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
                />

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route 
                  path="*" 
                  element={
                    <Suspense fallback={<PageLoading message="Đang tải..." />}>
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
