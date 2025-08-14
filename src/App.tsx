import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ImprovedAppSidebar } from "@/components/ImprovedAppSidebar";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import TalentPool from "./pages/TalentPool";
import UserManagement from "./pages/UserManagement";
import PermissionManagement from "./pages/PermissionManagement";
import ImprovedMasterDataManagement from "./pages/ImprovedMasterDataManagement";
import ImprovedVotingDashboard from "./pages/Voting/ImprovedVotingDashboard";
import VotingAdmin from "./pages/Voting/VotingAdmin";
import JudgeScoring from "./pages/Voting/JudgeScoring";
import VotingResults from "./pages/Voting/VotingResults";
import VotingSettings from "./pages/Voting/VotingSettings";

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AppLayout = ({ children }: { children: React.ReactNode }) => (
  <SidebarProvider>
    <div className="min-h-screen flex w-full">
      <ImprovedAppSidebar />
      <div className="flex-1 flex flex-col">
        <header className="h-12 flex items-center border-b bg-background px-4">
          <SidebarTrigger />
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  </SidebarProvider>
);

// Root route handler
const RootRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Đang tải...</p>
        </div>
      </div>
    );
  }

  // If no user, redirect to auth
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // If user exists, render the dashboard with layout
  return (
    <AppLayout>
      <Index />
    </AppLayout>
  );
};

const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AuthProvider>
            <BrowserRouter>
            <Routes>
              <Route path="/auth" element={<Auth />} />
              <Route path="/" element={<RootRoute />} />
              <Route
                path="/users"
                element={
                  <ProtectedRoute adminOnly>
                    <AppLayout>
                      <UserManagement />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/permissions"
                element={
                  <ProtectedRoute adminOnly>
                    <AppLayout>
                      <PermissionManagement />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/master-data"
                element={
                  <ProtectedRoute adminOnly>
                    <AppLayout>
                      <ImprovedMasterDataManagement />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              {/* Voting System Routes */}
              <Route
                path="/voting"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <ImprovedVotingDashboard />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/voting/dashboard"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <ImprovedVotingDashboard />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/voting/admin"
                element={
                  <ProtectedRoute voteShowAdmin>
                    <AppLayout>
                      <VotingAdmin />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/voting/results"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <VotingResults />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/voting/judge/:token"
                element={<JudgeScoring />}
              />
              <Route
                path="/voting/settings"
                element={
                  <ProtectedRoute adminOnly>
                    <AppLayout>
                      <VotingSettings />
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
                      <Index />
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
                      <VotingAdmin />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/voting/acts"
                element={
                  <ProtectedRoute voteShowAdmin>
                    <AppLayout>
                      <VotingAdmin />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
