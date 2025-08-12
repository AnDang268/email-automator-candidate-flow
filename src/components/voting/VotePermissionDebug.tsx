import React from "react";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { useEnhancedPermissions } from "@/hooks/useEnhancedPermissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const VotePermissionDebug: React.FC = () => {
  const { user, profile } = useAuth();
  const { can } = usePermissions();
  const { can: enhancedCan, permissions, loading: enhancedLoading, debug } = useEnhancedPermissions();
  const [showEnhanced, setShowEnhanced] = React.useState(false);

  // Only show in development
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  return (
    <Card className="mb-4 border-yellow-300 bg-yellow-50">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm">🔧 Vote Show Permission Debug</CardTitle>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setShowEnhanced(!showEnhanced)}
        >
          {showEnhanced ? 'Basic' : 'Enhanced'}
        </Button>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <strong>User ID:</strong> {user?.id || 'None'}
          </div>
          <div>
            <strong>Email:</strong> {user?.email || 'None'}
          </div>
          <div>
            <strong>Profile Role:</strong> {profile?.role || 'None'}
          </div>
          <div>
            <strong>Role Code:</strong> {profile?.role_code || 'None'}
          </div>
          <div>
            <strong>Is Active:</strong> {profile?.is_active ? 'Yes' : 'No'}
          </div>
          <div>
            <strong>Full Name:</strong> {profile?.full_name || 'None'}
          </div>
        </div>
        
        {!showEnhanced ? (
          <div className="pt-2 border-t">
            <strong>Basic Vote Show Permissions:</strong>
            <div className="flex gap-1 mt-1">
              <Badge variant={can.canAccessVoteShow() ? "default" : "secondary"}>
                Access: {can.canAccessVoteShow() ? 'YES' : 'NO'}
              </Badge>
              <Badge variant={can.canManageVoteShow() ? "default" : "secondary"}>
                Manage: {can.canManageVoteShow() ? 'YES' : 'NO'}
              </Badge>
              <Badge variant={can.accessAdminFeatures() ? "default" : "secondary"}>
                Admin: {can.accessAdminFeatures() ? 'YES' : 'NO'}
              </Badge>
            </div>
          </div>
        ) : (
          <div className="pt-2 border-t space-y-2">
            <div>
              <strong>Enhanced Permissions:</strong>
              {enhancedLoading ? (
                <Badge variant="secondary">Loading...</Badge>
              ) : (
                <div className="grid grid-cols-2 gap-1 mt-1">
                  <Badge variant={enhancedCan.canAccessVoteShow() ? "default" : "secondary"}>
                    Access: {enhancedCan.canAccessVoteShow() ? 'YES' : 'NO'}
                  </Badge>
                  <Badge variant={enhancedCan.canManageVoteShow() ? "default" : "secondary"}>
                    Manage: {enhancedCan.canManageVoteShow() ? 'YES' : 'NO'}
                  </Badge>
                  <Badge variant={enhancedCan.canAdminVoteShow() ? "default" : "secondary"}>
                    Admin: {enhancedCan.canAdminVoteShow() ? 'YES' : 'NO'}
                  </Badge>
                  <Badge variant={enhancedCan.canExportVoteShow() ? "default" : "secondary"}>
                    Export: {enhancedCan.canExportVoteShow() ? 'YES' : 'NO'}
                  </Badge>
                </div>
              )}
            </div>
            
            <div className="pt-1 border-t">
              <strong>Debug Info:</strong>
              <div className="text-xs text-gray-600">
                Permissions: {debug.permissionCount} loaded, User: {debug.userId?.slice(0, 8)}...
              </div>
            </div>

            {permissions.length > 0 && (
              <div className="pt-1 border-t">
                <strong>All Permissions:</strong>
                <div className="max-h-20 overflow-y-auto">
                  {permissions.map((perm, index) => (
                    <div key={index} className="text-xs">
                      <Badge variant={perm.has_permission ? "default" : "outline"} className="mr-1 mb-1 text-xs">
                        {perm.permission_code}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};