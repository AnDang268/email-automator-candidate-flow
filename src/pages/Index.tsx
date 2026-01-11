import Dashboard from "./Dashboard";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { Navigate } from "react-router-dom";
import { PageLoading } from "@/components/ui/loading-states";

const Index = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const { can, loading: permsLoading } = usePermissions();

  if (authLoading || permsLoading) {
    return <PageLoading message="Đang tải..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // 1. HR / Admin / Wiki Admin -> Show Dashboard
  if (
    can.viewCandidates() ||
    can.accessAdminFeatures() ||
    can.canAccessWikiAdmin() // ✅ Wiki Admin needs Dashboard to access admin menu
  ) {
    return <Dashboard />;
  }

  // 2. Print Staff -> Redirect to Bulk QR Print
  if (can.check('bulk_printing.view') || profile?.role_code === 'print_staff') {
    return <Navigate to="/bulk-qr-print" replace />;
  }

  // 3. Wiki / Employee -> Redirect to Wiki
  return <Navigate to="/wiki" replace />;

  return <Dashboard />;
};

export default Index;
