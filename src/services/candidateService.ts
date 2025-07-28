import { supabase } from "@/integrations/supabase/client";
import { 
  Candidate, 
  Application, 
  CandidateWithApplication,
  CandidateInsert,
  CandidateUpdate,
  ApplicationUpdate,
  ApplicationFormData
} from "@/types/database";

export class CandidateService {
  // Fetch all candidates with their applications
  static async getCandidatesWithApplications(): Promise<CandidateWithApplication[]> {
    try {
      const { data: candidates, error: candidatesError } = await supabase
        .from('candidates')
        .select('*')
        .order('created_at', { ascending: false });

      if (candidatesError) throw candidatesError;

      if (!candidates || candidates.length === 0) {
        return [];
      }

      // Fetch applications for all candidates
      const candidateIds = candidates.map(c => c.id);
      const { data: applications, error: applicationsError } = await supabase
        .from('applications')
        .select('*')
        .in('candidate_id', candidateIds)
        .order('created_at', { ascending: false });

      if (applicationsError) throw applicationsError;

      // Combine candidates with their most recent application
      const candidatesWithApplications: CandidateWithApplication[] = candidates.map(candidate => {
        const candidateApplications = applications?.filter(app => app.candidate_id === candidate.id) || [];
        const latestApplication = candidateApplications[0]; // Already sorted by created_at desc

        return {
          ...candidate,
          application: latestApplication
        };
      });

      return candidatesWithApplications;
    } catch (error) {
      console.error('Error fetching candidates with applications:', error);
      throw error;
    }
  }

  // Create a new candidate
  static async createCandidate(candidateData: CandidateInsert): Promise<Candidate> {
    try {
      const { data, error } = await supabase
        .from('candidates')
        .insert(candidateData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating candidate:', error);
      throw error;
    }
  }

  // Update candidate information
  static async updateCandidate(candidateId: string, updates: CandidateUpdate): Promise<Candidate> {
    try {
      const { data, error } = await supabase
        .from('candidates')
        .update(updates)
        .eq('id', candidateId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating candidate:', error);
      throw error;
    }
  }

  // Update application status and details
  static async updateApplicationStatus(
    candidateId: string, 
    applicationData: ApplicationFormData
  ): Promise<Application> {
    console.log('=== updateApplicationStatus called ===');
    console.log('candidateId:', candidateId);
    console.log('applicationData:', applicationData);
    try {
      // First, check if an application exists for this candidate
      const { data: existingApplication, error: fetchError } = await supabase
        .from('applications')
        .select('*')
        .eq('candidate_id', candidateId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (fetchError) throw fetchError;

      // Check if status is actually changing to trigger email
      const statusChanged = existingApplication && existingApplication.status !== applicationData.status;
      
      console.log('Debug: existingApplication:', existingApplication);
      console.log('Debug: existingApplication.status:', existingApplication?.status);
      console.log('Debug: applicationData.status:', applicationData.status);
      console.log('Debug: statusChanged:', statusChanged);
      
      // Determine email template based on status
      const templateCode = applicationData.status === 'INTERVIEW' ? 'TEMPLATE_INTERVIEW_INVITATION' :
                           applicationData.status === 'ACCEPT' ? 'TEMPLATE_JOB_OFFER' : 
                           applicationData.status === 'REJECT' ? 'TEMPLATE_POLITE_REJECTION' : null;

      const applicationUpdate: ApplicationUpdate = {
        status: applicationData.status,
        position: applicationData.position,
        department: applicationData.department,
        priority: applicationData.priority,
        hr_handler: applicationData.hr_handler,
        notes: applicationData.notes,
        interview_date: applicationData.interview_date,
        interview_location: applicationData.interview_location,
        interviewer: applicationData.interviewer,
        interview_type: applicationData.interview_type,
        salary_offer: applicationData.salary_offer,
        decision_reason: applicationData.decision_reason,
        last_action_date: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        // Set email template based on status
        ...(templateCode && { email_template: templateCode }),
        // Reset email_sent to false when status changes to allow new email to be sent
        ...(statusChanged && { email_sent: false })
      };

      if (existingApplication) {
        // Update existing application
        const { data, error } = await supabase
          .from('applications')
          .update(applicationUpdate)
          .eq('id', existingApplication.id)
          .select()
          .single();

        if (error) throw error;

        // If status changed, manually insert webhook for email automation
        if (statusChanged && ['INTERVIEW', 'ACCEPT', 'REJECT'].includes(applicationData.status)) {
          console.log('Status changed to:', applicationData.status, 'Creating webhook...');
          
          const { data: candidate, error: candidateError } = await supabase
            .from('candidates')
            .select('*')
            .eq('id', candidateId)
            .single();

          if (!candidateError && candidate) {
            const webhookResult = await supabase
              .from('webhook_queue')
              .insert({
                table_name: 'email_automation',
                operation: 'SEND_EMAIL',
                payload: {
                  application_id: data.id,
                  candidate_email: candidate.email,
                  template_code: templateCode,
                  status: applicationData.status,
                  position: applicationData.position,
                  candidate_name: candidate.full_name
                },
                created_at: new Date().toISOString(),
                processed: false
              });
            
            console.log('Webhook creation result:', webhookResult);
            
            // Also log hr_action for status change
            await supabase
              .from('hr_actions')
              .insert({
                application_id: data.id,
                action_type: 'STATUS_CHANGE',
                old_value: existingApplication.status,
                new_value: applicationData.status,
                performed_by: 'SYSTEM',
                performed_at: new Date().toISOString(),
                source: 'application_update',
                metadata: {
                  candidate_id: candidateId,
                  candidate_name: candidate.full_name,
                  position: applicationData.position,
                  previous_status: existingApplication.status,
                  new_status: applicationData.status,
                  changed_at: new Date().toISOString()
                }
              });
          } else {
            console.error('Error fetching candidate for webhook:', candidateError);
          }
        } else {
          console.log('No status change detected or status not email-triggering. StatusChanged:', statusChanged, 'Status:', applicationData.status);
        }

        return data;
      } else {
        // Create new application
        const { data, error } = await supabase
          .from('applications')
          .insert({
            candidate_id: candidateId,
            position: applicationData.position,
            status: applicationData.status,
            department: applicationData.department,
            priority: applicationData.priority,
            hr_handler: applicationData.hr_handler,
            notes: applicationData.notes,
            interview_date: applicationData.interview_date,
            interview_location: applicationData.interview_location,
            interviewer: applicationData.interviewer,
            interview_type: applicationData.interview_type,
            salary_offer: applicationData.salary_offer,
            decision_reason: applicationData.decision_reason,
            applied_date: new Date().toISOString(),
            last_action_date: new Date().toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    } catch (error) {
      console.error('Error updating application status:', error);
      throw error;
    }
  }

  // Search candidates by name or email
  static async searchCandidates(searchTerm: string): Promise<CandidateWithApplication[]> {
    try {
      const { data: candidates, error } = await supabase
        .from('candidates')
        .select('*')
        .or(`full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!candidates || candidates.length === 0) {
        return [];
      }

      // Fetch applications for searched candidates
      const candidateIds = candidates.map(c => c.id);
      const { data: applications, error: applicationsError } = await supabase
        .from('applications')
        .select('*')
        .in('candidate_id', candidateIds)
        .order('created_at', { ascending: false });

      if (applicationsError) throw applicationsError;

      // Combine with applications
      const candidatesWithApplications: CandidateWithApplication[] = candidates.map(candidate => {
        const candidateApplications = applications?.filter(app => app.candidate_id === candidate.id) || [];
        const latestApplication = candidateApplications[0];

        return {
          ...candidate,
          application: latestApplication
        };
      });

      return candidatesWithApplications;
    } catch (error) {
      console.error('Error searching candidates:', error);
      throw error;
    }
  }

  // Filter candidates by status
  static async getCandidatesByStatus(status: string): Promise<CandidateWithApplication[]> {
    try {
      const { data: applications, error: applicationsError } = await supabase
        .from('applications')
        .select('*, candidates(*)')
        .eq('status', status)
        .order('created_at', { ascending: false });

      if (applicationsError) throw applicationsError;

      const candidatesWithApplications: CandidateWithApplication[] = (applications || []).map(app => ({
        ...app.candidates as Candidate,
        application: {
          ...app,
          candidates: undefined // Remove nested candidates data
        } as Application
      }));

      return candidatesWithApplications;
    } catch (error) {
      console.error('Error filtering candidates by status:', error);
      throw error;
    }
  }

  // Delete candidate and all related data
  static async deleteCandidate(candidateId: string): Promise<void> {
    try {
      // Delete in correct order due to foreign key constraints
      // 1. Delete applications first
      const { error: applicationsError } = await supabase
        .from('applications')
        .delete()
        .eq('candidate_id', candidateId);

      if (applicationsError) throw applicationsError;

      // 2. Delete candidate profiles
      const { error: profileError } = await supabase
        .from('candidate_profiles')
        .delete()
        .eq('candidate_id', candidateId);

      if (profileError) throw profileError;

      // 3. Finally delete the candidate
      const { error: candidateError } = await supabase
        .from('candidates')
        .delete()
        .eq('id', candidateId);

      if (candidateError) throw candidateError;
    } catch (error) {
      console.error('Error deleting candidate:', error);
      throw error;
    }
  }
}