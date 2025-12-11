/**
 * 🐛 Debug component to check Wiki Portal permissions
 * Add temporarily to Dashboard to diagnose permission issues
 */

import { useWikiPermissions } from '@/hooks/useWikiPermissions';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function DebugWikiPermissions() {
  const { user, profile } = useAuth();
  const wikiPermissions = useWikiPermissions();

  return (
    <Card className="mb-6 border-yellow-400 bg-yellow-50">
      <CardHeader>
        <CardTitle className="text-lg">🐛 Wiki Permissions Debug</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* User Info */}
        <div>
          <p className="font-semibold">User Info:</p>
          <ul className="text-sm space-y-1 ml-4">
            <li>ID: {user?.id || 'No user'}</li>
            <li>Email: {user?.email || 'N/A'}</li>
            <li>Role: {profile?.role_code || 'N/A'}</li>
            <li>Active: {profile?.is_active ? '✅' : '❌'}</li>
          </ul>
        </div>

        {/* Wiki Permissions Hook Status */}
        <div>
          <p className="font-semibold">Hook Status:</p>
          <ul className="text-sm space-y-1 ml-4">
            <li>Loading: {wikiPermissions.isLoading ? '⏳' : '✅'}</li>
            <li>Error: {wikiPermissions.error ? '❌ ' + String(wikiPermissions.error) : '✅'}</li>
            <li>Data exists: {wikiPermissions.permissions ? '✅' : '❌'}</li>
          </ul>
        </div>

        {/* Permission Values */}
        {wikiPermissions.permissions && (
          <div>
            <p className="font-semibold">Wiki Permissions:</p>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <div className="text-sm">
                <Badge variant={wikiPermissions.permissions.canAccessWiki ? 'default' : 'secondary'}>
                  canAccessWiki: {wikiPermissions.permissions.canAccessWiki ? '✅' : '❌'}
                </Badge>
              </div>
              <div className="text-sm">
                <Badge variant={wikiPermissions.permissions.canAccessAdmin ? 'default' : 'secondary'}>
                  canAccessAdmin: {wikiPermissions.permissions.canAccessAdmin ? '✅' : '❌'}
                </Badge>
              </div>
              <div className="text-sm">
                <Badge variant={wikiPermissions.permissions.canViewPublicList ? 'default' : 'secondary'}>
                  canViewPublicList: {wikiPermissions.permissions.canViewPublicList ? '✅' : '❌'}
                </Badge>
              </div>
              <div className="text-sm">
                <Badge variant={wikiPermissions.permissions.canCreatePost ? 'default' : 'secondary'}>
                  canCreatePost: {wikiPermissions.permissions.canCreatePost ? '✅' : '❌'}
                </Badge>
              </div>
            </div>
          </div>
        )}

        {/* Raw Data */}
        <details className="text-xs">
          <summary className="font-semibold cursor-pointer">Raw Permission Data (click to expand)</summary>
          <pre className="mt-2 p-2 bg-white rounded overflow-auto max-h-60">
            {JSON.stringify(wikiPermissions.permissions, null, 2)}
          </pre>
        </details>

        <p className="text-xs text-muted-foreground mt-4">
          💡 If canAccessWiki is false, the Wiki menu won't appear in sidebar.
          Remove this component after debugging.
        </p>
      </CardContent>
    </Card>
  );
}
