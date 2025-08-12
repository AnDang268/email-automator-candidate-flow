import React from "react";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const VotePermissionDebug: React.FC = () => {
  const { user, profile } = useAuth();
  const { can } = usePermissions();

  // Only show in development
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  return (
    <Card className="mb-4 border-yellow-300 bg-yellow-50">
      <CardHeader>
        <CardTitle className="text-sm">🔧 Vote Show Permission Debug</CardTitle>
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
        
        <div className="pt-2 border-t">
          <strong>Vote Show Permissions:</strong>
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
      </CardContent>
    </Card>
  );
};