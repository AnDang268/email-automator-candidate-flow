/**
 * Temporary Admin Page - Fix Calendar Events Organizer ID
 *
 * This page allows admin to fix calendar events that are missing organizer_id
 * After running the fix, this page can be deleted.
 *
 * Access: /fix-calendar-events
 */

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export default function FixCalendarEventsPage() {
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    details?: any;
  } | null>(null);
  const [stats, setStats] = useState<{
    total: number;
    needsFixing: number;
    fixed: number;
  } | null>(null);

  /**
   * Check current state
   */
  const checkStatus = async () => {
    setChecking(true);
    setResult(null);

    try {
      // Count total events
      const { count: total } = await supabase
        .from("calendar_events")
        .select("*", { count: "exact", head: true });

      // Count events needing fix (NULL organizer_id but has created_by)
      const { count: needsFixing } = await supabase
        .from("calendar_events")
        .select("*", { count: "exact", head: true })
        .is("organizer_id", null)
        .not("created_by", "is", null);

      // Count fixed events (has organizer_id)
      const { count: fixed } = await supabase
        .from("calendar_events")
        .select("*", { count: "exact", head: true })
        .not("organizer_id", "is", null);

      setStats({
        total: total || 0,
        needsFixing: needsFixing || 0,
        fixed: fixed || 0,
      });

      if (needsFixing === 0) {
        setResult({
          success: true,
          message: "All events are already fixed! 🎉",
        });
      }
    } catch (error) {
      console.error("Error checking status:", error);
      setResult({
        success: false,
        message: "Failed to check status",
        details: error,
      });
    } finally {
      setChecking(false);
    }
  };

  /**
   * Run the fix
   */
  const runFix = async () => {
    setLoading(true);
    setResult(null);

    try {
      console.log("🔧 Starting fix...");

      // Get events that need fixing
      const { data: eventsToFix, error: fetchError } = await supabase
        .from("calendar_events")
        .select("id, created_by, title")
        .is("organizer_id", null)
        .not("created_by", "is", null);

      if (fetchError) throw fetchError;

      if (!eventsToFix || eventsToFix.length === 0) {
        setResult({
          success: true,
          message:
            "No events need fixing! All events already have organizer_id.",
        });
        return;
      }

      console.log(`Found ${eventsToFix.length} events to fix`);

      let successCount = 0;
      let errorCount = 0;
      const errors: any[] = [];

      // Fix each event
      for (const event of eventsToFix) {
        try {
          // Get user info from users table
          const { data: userData } = await supabase
            .from("users")
            .select("full_name, email")
            .eq("id", event.created_by)
            .single();

          // Get auth user as fallback
          const {
            data: { user: authUser },
          } = await supabase.auth.getUser();

          // Prepare organizer data
          const organizerName =
            userData?.full_name || userData?.email || "Unknown";
          const organizerEmail = userData?.email || "";

          // Update event
          const { error: updateError } = await supabase
            .from("calendar_events")
            .update({
              organizer_id: event.created_by,
              organizer_name: organizerName,
              organizer_email: organizerEmail,
            })
            .eq("id", event.id);

          if (updateError) {
            console.error(`Failed to update event ${event.id}:`, updateError);
            errorCount++;
            errors.push({ event: event.title, error: updateError.message });
          } else {
            console.log(`✅ Fixed: ${event.title}`);
            successCount++;
          }
        } catch (error) {
          console.error(`Error fixing event ${event.id}:`, error);
          errorCount++;
          errors.push({ event: event.title, error });
        }
      }

      // Update stats
      await checkStatus();

      setResult({
        success: errorCount === 0,
        message: `Fixed ${successCount} events${errorCount > 0 ? `, ${errorCount} failed` : ""}`,
        details: {
          success: successCount,
          failed: errorCount,
          errors: errors.length > 0 ? errors : undefined,
        },
      });
    } catch (error) {
      console.error("Error running fix:", error);
      setResult({
        success: false,
        message: "Failed to run fix",
        details: error,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Fix Calendar Events</CardTitle>
          <CardDescription>
            Fix calendar events that are missing organizer_id field
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Status */}
          {stats && (
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{stats.total}</div>
                  <div className="text-sm text-muted-foreground">
                    Total Events
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-green-600">
                    {stats.fixed}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Fixed Events
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-orange-600">
                    {stats.needsFixing}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Need Fixing
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <Button onClick={checkStatus} disabled={checking} variant="outline">
              {checking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Check Status
            </Button>

            <Button
              onClick={runFix}
              disabled={loading || stats?.needsFixing === 0}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Run Fix
            </Button>
          </div>

          {/* Result */}
          {result && (
            <Alert variant={result.success ? "default" : "destructive"}>
              {result.success ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <AlertDescription>
                <div className="font-semibold">{result.message}</div>
                {result.details && (
                  <pre className="mt-2 text-xs overflow-auto">
                    {JSON.stringify(result.details, null, 2)}
                  </pre>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Instructions */}
          <div className="bg-blue-50 p-4 rounded-lg text-sm">
            <div className="font-semibold mb-2">What this does:</div>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Finds all calendar events with NULL organizer_id</li>
              <li>Sets organizer_id = created_by</li>
              <li>
                Populates organizer_name and organizer_email from users table
              </li>
              <li>Makes events visible in the calendar UI</li>
            </ul>
          </div>

          {/* Warning */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Note:</strong> After running this fix and verifying events
              appear correctly, you can delete this page
              (src/pages/FixCalendarEventsPage.tsx) and its route.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
