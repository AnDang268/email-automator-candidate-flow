/**
 * Debug component to check routing templates
 * Add this temporarily to a page to run diagnostics
 */

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function DebugRouting() {
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev, msg]);
    console.log(msg);
  };

  useEffect(() => {
    const runDebug = async () => {
      addLog("🔍 Starting routing template debug...");
      addLog("");

      // 1. Check routing templates
      const { data: templates, error: templatesError } = await supabase
        .from("routing_templates")
        .select("*")
        .order("created_at", { ascending: false });

      if (templatesError) {
        addLog(
          "❌ Error fetching routing templates: " + templatesError.message,
        );
      } else {
        addLog(`✅ Found ${templates?.length || 0} routing templates:`);
        templates?.forEach((t) => {
          addLog(
            `  - ${t.name} (dept_id: ${t.department_id}, active: ${t.is_active})`,
          );
        });
        addLog("");
      }

      // 2. Check departments
      const { data: departments, error: deptsError } = await supabase
        .from("departments")
        .select("id, name, code")
        .order("id", { ascending: true });

      if (deptsError) {
        addLog("❌ Error fetching departments: " + deptsError.message);
      } else {
        addLog(`✅ Found ${departments?.length || 0} departments:`);
        departments?.forEach((d) => {
          addLog(`  - [${d.id}] ${d.name} (${d.code})`);
        });
        addLog("");
      }

      // 3. Check interview routing rules
      const { data: rules, error: rulesError } = await supabase
        .from("interview_routing_rules")
        .select("*")
        .order("routing_template_id", { ascending: true })
        .order("display_order", { ascending: true });

      if (rulesError) {
        addLog("❌ Error fetching routing rules: " + rulesError.message);
      } else {
        addLog(`✅ Found ${rules?.length || 0} routing rules:`);

        // Group by template
        const rulesByTemplate = rules?.reduce(
          (acc, rule) => {
            const key = rule.routing_template_id || "null";
            if (!acc[key]) acc[key] = [];
            acc[key].push(rule);
            return acc;
          },
          {} as Record<string, any[]>,
        );

        Object.entries(rulesByTemplate || {}).forEach(
          ([templateId, templateRules]) => {
            addLog(`  Template: ${templateId}`);
            templateRules.forEach((r) => {
              addLog(
                `    ${r.display_order}. ${r.stage_name} (${r.stage}) → ${r.next_stage || "END"}`,
              );
            });
          },
        );
        addLog("");
      }

      // 4. Check sample candidate
      addLog('🔍 Checking candidate "Dương Lê Yến Ngọc"...');
      addLog("");

      const { data: candidates, error: candError } = await supabase
        .from("candidates")
        .select("id, full_name, routing_template_id")
        .ilike("full_name", "%Dương%")
        .limit(1);

      if (candError) {
        addLog("❌ Error fetching candidate: " + candError.message);
      } else if (candidates && candidates.length > 0) {
        const candidate = candidates[0];
        addLog(`✅ Found candidate: ${candidate.full_name}`);
        addLog(`   - ID: ${candidate.id}`);
        addLog(
          `   - routing_template_id: ${candidate.routing_template_id || "NULL"}`,
        );
        addLog("");

        // Check applications
        const { data: apps, error: appsError } = await supabase
          .from("applications")
          .select("id, position, department, routing_template_id, created_at")
          .eq("candidate_id", candidate.id)
          .order("created_at", { ascending: false });

        if (appsError) {
          addLog("❌ Error fetching applications: " + appsError.message);
        } else {
          addLog(`   Applications (${apps?.length || 0}):`);
          apps?.forEach((app) => {
            addLog(`     - ${app.position} @ ${app.department}`);
            addLog(
              `       routing_template_id: ${app.routing_template_id || "NULL"}`,
            );
          });
        }
      } else {
        addLog("⚠️  Candidate not found");
      }

      addLog("");
      addLog("✅ Debug complete");
    };

    runDebug();
  }, []);

  return (
    <div className="p-6 bg-gray-900 text-green-400 font-mono text-xs overflow-auto max-h-screen">
      <h2 className="text-lg mb-4 text-white">🐛 Routing Template Debug</h2>
      {logs.map((log, i) => (
        <div key={i} className="whitespace-pre">
          {log}
        </div>
      ))}
    </div>
  );
}
