/**
 * 👔 CANDIDATE TO EMPLOYEE CONVERSION SERVICE
 *
 * Handles converting hired candidates into employee profiles
 * - Preserves interview history
 * - Links candidate record to employee profile
 * - Transfers all relevant data
 */

import { BaseService } from "./core/BaseService";
import { supabase } from "@/integrations/supabase/client";
import type { ServiceResult } from "./core/interfaces";

export interface CandidateToEmployeeData {
  // Required fields
  candidateId: string;

  // Employee details (can override candidate data)
  full_name?: string;
  email?: string;
  phone?: string;

  // Employment details
  employee_code: string;
  position: string;
  department?: string;
  team?: string;
  job_title?: string;
  office_location?: string;
  hire_date: string; // YYYY-MM-DD
  employment_status?: "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED";

  // Additional info
  manager_id?: string;
  interview_notes?: string;
}

export interface ConversionResult {
  profileId: string;
  candidateId: string;
  email: string;
  full_name: string;
  employee_code: string;
  hired_date: string;
}

export class CandidateToEmployeeService extends BaseService {
  constructor() {
    super("CandidateToEmployeeService");
  }

  /**
   * Convert candidate to employee profile
   */
  async convertToEmployee(
    data: CandidateToEmployeeData,
  ): Promise<ServiceResult<ConversionResult>> {
    this.validateRequired(data, [
      "candidateId",
      "employee_code",
      "position",
      "hire_date",
    ]);

    return this.execute(
      async () => {
        // 1. Fetch candidate data
        const { data: candidate, error: candidateError } = await supabase
          .from("candidates")
          .select("*")
          .eq("id", data.candidateId)
          .single();

        if (candidateError)
          throw new Error(`Candidate not found: ${candidateError.message}`);
        if (!candidate) throw new Error("Candidate not found");

        // 2. Check if already converted
        if (candidate.converted_to_employee) {
          throw new Error("Candidate already converted to employee");
        }

        // 3. Check if employee_code already exists
        const { data: existingEmployee } = await supabase
          .from("profiles")
          .select("id, employee_code")
          .eq("employee_code", data.employee_code)
          .single();

        if (existingEmployee) {
          throw new Error(`Employee code ${data.employee_code} already exists`);
        }

        // 4. Create employee profile
        const employeeData = {
          // Use provided data or fallback to candidate data
          email: data.email || candidate.email,
          full_name: data.full_name || candidate.full_name,
          phone: data.phone || candidate.phone,

          // Employee-specific fields
          employee_code: data.employee_code,
          position: data.position,
          department: data.department,
          team: data.team,
          job_title: data.job_title || data.position,
          office_location: data.office_location,
          hire_date: data.hire_date,
          employment_status: data.employment_status || "ACTIVE",
          manager_id: data.manager_id,

          // Link to candidate
          candidate_id: data.candidateId,
          hired_date: data.hire_date,
          hired_position: data.position,
          interview_notes: data.interview_notes,

          // Default values
          is_active: true,
          role: "user",
          role_code: "user",
        };

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .insert(employeeData)
          .select()
          .single();

        if (profileError)
          throw new Error(
            `Failed to create employee profile: ${profileError.message}`,
          );
        if (!profile) throw new Error("Failed to create employee profile");

        // 5. Update candidate record
        const { error: updateError } = await supabase
          .from("candidates")
          .update({
            converted_to_employee: true,
            employee_profile_id: profile.id,
            hired_at: new Date().toISOString(),
            // Keep candidate active to preserve history
            // is_active can be set to false manually if needed
          })
          .eq("id", data.candidateId);

        if (updateError) {
          // Rollback profile creation
          await supabase.from("profiles").delete().eq("id", profile.id);
          throw new Error(`Failed to update candidate: ${updateError.message}`);
        }

        return {
          profileId: profile.id,
          candidateId: data.candidateId,
          email: profile.email,
          full_name: profile.full_name,
          employee_code: profile.employee_code,
          hired_date: profile.hire_date,
        };
      },
      "convertToEmployee",
      { candidateId: data.candidateId, employee_code: data.employee_code },
    );
  }

  /**
   * Check if candidate can be converted
   */
  async canConvert(candidateId: string): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const { data: candidate, error } = await supabase
          .from("candidates")
          .select("converted_to_employee, status")
          .eq("id", candidateId)
          .single();

        if (error) throw error;
        if (!candidate) return false;

        // Can convert if:
        // - Not already converted
        // - Status is 'accepted' (passed interview)
        return (
          !candidate.converted_to_employee && candidate.status === "accepted"
        );
      },
      "canConvert",
      { candidateId },
    );
  }

  /**
   * Get candidate's interview history for employee record
   */
  async getCandidateHistory(candidateId: string): Promise<ServiceResult<any>> {
    return this.execute(
      async () => {
        // Fetch candidate with evaluations and interview schedules
        const { data: candidate, error: candidateError } = await supabase
          .from("candidates")
          .select(
            `
            *,
            candidate_evaluations (
              id,
              round,
              score,
              notes,
              evaluator_name,
              evaluation_date,
              decision
            ),
            interview_schedules (
              id,
              interview_date,
              round,
              interviewer_name,
              status,
              location,
              notes
            )
          `,
          )
          .eq("id", candidateId)
          .single();

        if (candidateError) throw candidateError;

        return {
          candidate: candidate,
          evaluations: candidate.candidate_evaluations || [],
          interviews: candidate.interview_schedules || [],
          summary: this.generateHistorySummary(candidate),
        };
      },
      "getCandidateHistory",
      { candidateId },
    );
  }

  /**
   * Generate summary of interview process for notes
   */
  private generateHistorySummary(candidate: any): string {
    const parts: string[] = [];

    parts.push(`Ứng viên: ${candidate.full_name}`);
    parts.push(`Email: ${candidate.email}`);
    parts.push(`Vị trí ứng tuyển: ${candidate.position || "N/A"}`);
    parts.push(`Nguồn: ${candidate.source || "N/A"}`);
    parts.push(
      `Ngày ứng tuyển: ${candidate.created_at ? new Date(candidate.created_at).toLocaleDateString("vi-VN") : "N/A"}`,
    );

    if (
      candidate.candidate_evaluations &&
      candidate.candidate_evaluations.length > 0
    ) {
      parts.push("\nKết quả phỏng vấn:");
      candidate.candidate_evaluations.forEach((evaluation: any) => {
        parts.push(
          `- Vòng ${evaluation.round}: ${evaluation.score}/100 - ${evaluation.decision || "N/A"}`,
        );
        if (evaluation.notes) parts.push(`  Ghi chú: ${evaluation.notes}`);
      });
    }

    if (
      candidate.interview_schedules &&
      candidate.interview_schedules.length > 0
    ) {
      parts.push("\nLịch sử phỏng vấn:");
      candidate.interview_schedules.forEach((schedule: any) => {
        parts.push(
          `- ${new Date(schedule.interview_date).toLocaleDateString("vi-VN")} - Vòng ${schedule.round} - ${schedule.status}`,
        );
      });
    }

    return parts.join("\n");
  }
}

export const candidateToEmployeeService = new CandidateToEmployeeService();
