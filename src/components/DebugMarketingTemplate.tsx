/**
 * Debug Component: Check Marketing Template Status
 * Add this to any page temporarily to check database status
 */

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle, AlertTriangle, Loader2 } from "lucide-react";

export function DebugMarketingTemplate() {
  const [isLoading, setIsLoading] = useState(true);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    checkDatabase();
  }, []);

  const checkDatabase = async () => {
    setIsLoading(true);
    const results: any = {
      department: null,
      template: null,
      rounds: [],
      candidate: null,
      application: null,
    };

    try {
      // 1. Check Marketing department
      const { data: depts } = await supabase
        .from("departments")
        .select("id, name, code")
        .or("name.ilike.%marketing%,code.ilike.%MKT%")
        .limit(1);

      results.department = depts?.[0] || null;

      if (results.department) {
        // 2. Check routing template for Marketing
        const { data: templates } = await supabase
          .from("routing_templates")
          .select("*")
          .eq("department_id", results.department.id)
          .eq("is_active", true);

        results.template = templates?.[0] || null;

        if (results.template) {
          // 3. Check rounds for this template
          const { data: rounds } = await supabase
            .from("interview_routing_rules")
            .select(
              "id, stage, stage_name, next_stage, display_order, is_final_stage, is_active",
            )
            .eq("routing_template_id", results.template.id)
            .eq("is_active", true)
            .order("display_order");

          results.rounds = rounds || [];
        }
      }

      // 4. Check candidate Dương Lê Yến Ngọc
      const { data: candidates } = await supabase
        .from("candidates")
        .select("id, full_name, email, routing_template_id")
        .ilike("full_name", "%Dương%Ngọc%")
        .limit(1);

      results.candidate = candidates?.[0] || null;

      if (results.candidate) {
        // 5. Check applications
        const { data: apps } = await supabase
          .from("applications")
          .select("id, position, department, routing_template_id, created_at")
          .eq("candidate_id", results.candidate.id)
          .order("created_at", { ascending: false })
          .limit(1);

        results.application = apps?.[0] || null;
      }

      setResults(results);
    } catch (error) {
      console.error("Error checking database:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="border-blue-200">
        <CardContent className="pt-6 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          <span className="ml-2">Đang kiểm tra database...</span>
        </CardContent>
      </Card>
    );
  }

  if (!results) return null;

  const hasDepartment = !!results.department;
  const hasTemplate = !!results.template;
  const roundsCount = results.rounds.length;
  const hasCandidate = !!results.candidate;
  const hasApplication = !!results.application;

  return (
    <Card className="border-2 border-blue-500 bg-blue-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🐛 Debug: Marketing Template Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Department Check */}
        <div className="flex items-start gap-2">
          {hasDepartment ? (
            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
          ) : (
            <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
          )}
          <div>
            <div className="font-semibold">1. Marketing Department</div>
            {hasDepartment ? (
              <div className="text-sm text-green-700">
                ✅ Found: {results.department.name} (ID: {results.department.id}
                )
              </div>
            ) : (
              <div className="text-sm text-red-700">
                ❌ Marketing department not found in database
              </div>
            )}
          </div>
        </div>

        {/* Template Check */}
        <div className="flex items-start gap-2">
          {hasTemplate ? (
            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
          ) : (
            <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
          )}
          <div>
            <div className="font-semibold">2. Routing Template</div>
            {hasTemplate ? (
              <div className="text-sm text-green-700">
                ✅ Found: {results.template.name}
                <br />
                Template ID: {results.template.id}
              </div>
            ) : (
              <div className="text-sm text-red-700">
                ❌ No routing template found for Marketing department
                <br />
                <span className="font-medium">
                  → This is why you see 4 rounds (fallback)!
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Rounds Check */}
        <div className="flex items-start gap-2">
          {roundsCount === 5 ? (
            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
          ) : roundsCount > 0 ? (
            <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
          ) : (
            <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
          )}
          <div>
            <div className="font-semibold">3. Interview Rounds</div>
            {roundsCount > 0 ? (
              <div
                className={
                  roundsCount === 5
                    ? "text-sm text-green-700"
                    : "text-sm text-orange-700"
                }
              >
                {roundsCount === 5 ? "✅" : "⚠️"} Found {roundsCount} rounds
                {roundsCount !== 5 && " (Expected 5 rounds for Marketing)"}
                <ul className="mt-1 ml-4 list-disc">
                  {results.rounds.map((round: any, i: number) => (
                    <li key={round.id}>
                      {i + 1}. {round.stage_name}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="text-sm text-red-700">
                ❌ No rounds configured
              </div>
            )}
          </div>
        </div>

        {/* Candidate Check */}
        <div className="flex items-start gap-2">
          {hasCandidate ? (
            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
          ) : (
            <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
          )}
          <div>
            <div className="font-semibold">4. Candidate: Dương Lê Yến Ngọc</div>
            {hasCandidate ? (
              <div className="text-sm text-green-700">
                ✅ Found: {results.candidate.full_name}
                <br />
                Candidate ID: {results.candidate.id}
                <br />
                Direct routing_template_id:{" "}
                {results.candidate.routing_template_id || "NULL"}
              </div>
            ) : (
              <div className="text-sm text-red-700">❌ Candidate not found</div>
            )}
          </div>
        </div>

        {/* Application Check */}
        {hasCandidate && (
          <div className="flex items-start gap-2">
            {hasApplication ? (
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
            ) : (
              <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
            )}
            <div>
              <div className="font-semibold">5. Latest Application</div>
              {hasApplication ? (
                <div className="text-sm text-green-700">
                  ✅ Position: {results.application.position}
                  <br />
                  Department: {results.application.department}
                  <br />
                  App routing_template_id:{" "}
                  {results.application.routing_template_id || "NULL"}
                </div>
              ) : (
                <div className="text-sm text-red-700">
                  ❌ No applications found
                </div>
              )}
            </div>
          </div>
        )}

        {/* Summary */}
        <Alert
          className={
            roundsCount === 5
              ? "bg-green-50 border-green-200"
              : "bg-red-50 border-red-200"
          }
        >
          <AlertDescription>
            <div className="font-semibold mb-2">📊 Summary:</div>
            {roundsCount === 5 ? (
              <div className="text-green-800">
                ✅ Marketing template is correctly configured with 5 rounds!
                <br />
                If you still see 4 rounds in the UI, try:
                <ul className="mt-1 ml-4 list-disc">
                  <li>Hard refresh the page (Ctrl+Shift+R or Cmd+Shift+R)</li>
                  <li>Clear browser cache</li>
                  <li>Check browser console for errors (F12)</li>
                </ul>
              </div>
            ) : (
              <div className="text-red-800">
                {!hasTemplate ? (
                  <>
                    ❌ Marketing routing template NOT FOUND in database
                    <br />
                    <span className="font-semibold">Action required:</span>
                    <ul className="mt-1 ml-4 list-disc">
                      <li>Go to "Quản lý Routing Templates"</li>
                      <li>Create new template for Marketing department</li>
                      <li>Add 5 interview rounds</li>
                    </ul>
                  </>
                ) : roundsCount !== 5 ? (
                  <>
                    ⚠️ Marketing template exists but has {roundsCount} rounds
                    (expected 5)
                    <br />
                    <span className="font-semibold">Action required:</span>
                    <ul className="mt-1 ml-4 list-disc">
                      <li>Edit the Marketing template</li>
                      <li>Adjust rounds to have exactly 5 rounds</li>
                    </ul>
                  </>
                ) : null}
              </div>
            )}
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
