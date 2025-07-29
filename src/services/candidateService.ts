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
      // Check auth state first
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      console.log('Current auth user:', user);
      console.log('Auth error:', authError);
      
      if (authError) {
        console.error('Auth error:', authError);
        throw new Error(`Authentication error: ${authError.message}`);
      }
      
      if (!user) {
        console.error('No authenticated user found');
        throw new Error('User must be authenticated to update application');
      }
      // First, check if an application exists for this candidate
      console.log('Checking for existing application for candidate:', candidateId);
      const { data: applications, error: fetchError } = await supabase
        .from('applications')
        .select('*')
        .eq('candidate_id', candidateId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (fetchError) {
        console.error('Error fetching existing application:', fetchError);
        throw fetchError;
      }

      const existingApplication = applications && applications.length > 0 ? applications[0] : null;
      console.log('Existing application found:', existingApplication);

      // Check if status is actually changing to trigger email
      const statusChanged = existingApplication && existingApplication.status !== applicationData.status;
      
      console.log('Debug: existingApplication:', existingApplication);
      console.log('Debug: existingApplication.status:', existingApplication?.status);
      console.log('Debug: applicationData.status:', applicationData.status);
      console.log('Debug: statusChanged:', statusChanged);
      
      // Determine email template based on status (only for INTERVIEW, ACCEPT, REJECT)
      const templateCode = applicationData.status === 'INTERVIEW' ? 'TEMPLATE_INTERVIEW_INVITATION' :
                           applicationData.status === 'ACCEPT' ? 'TEMPLATE_JOB_OFFER' : 
                           applicationData.status === 'REJECT' ? 'TEMPLATE_POLITE_REJECTION' : null;

      // Validate required fields
      if (!applicationData.position || applicationData.position.trim() === '') {
        throw new Error('Position is required');
      }

      // Prepare application data for upsert - only include non-null values
      const finalUpsertData: Record<string, any> = {
        candidate_id: candidateId,
        status: applicationData.status,
        position: applicationData.position.trim(),
        last_action_date: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Only add optional fields if they have values
      if (applicationData.department) finalUpsertData.department = applicationData.department;
      if (applicationData.priority) finalUpsertData.priority = applicationData.priority;
      if (applicationData.hr_handler) finalUpsertData.hr_handler = applicationData.hr_handler;
      if (applicationData.notes) finalUpsertData.notes = applicationData.notes;
      if (applicationData.interview_date) finalUpsertData.interview_date = applicationData.interview_date;
      if (applicationData.interview_location) finalUpsertData.interview_location = applicationData.interview_location;
      if (applicationData.interviewer) finalUpsertData.interviewer = applicationData.interviewer;
      if (applicationData.interview_type) finalUpsertData.interview_type = applicationData.interview_type;
      if (applicationData.salary_offer) finalUpsertData.salary_offer = applicationData.salary_offer;
      if (applicationData.decision_reason) finalUpsertData.decision_reason = applicationData.decision_reason;

      // Set email template based on status (only for email-triggering statuses)
      if (templateCode) {
        finalUpsertData.email_template = templateCode;
      }

      // Reset email_sent to false when status changes to allow new email to be sent
      // This is critical for the trigger to fire properly
      if (statusChanged) {
        finalUpsertData.email_sent = false;
        console.log('Status changed - resetting email_sent to false to trigger automation');
      }

      // For new applications, set initial values
      if (!existingApplication) {
        finalUpsertData.applied_date = new Date().toISOString();
        finalUpsertData.created_at = new Date().toISOString();
        finalUpsertData.email_sent = false;
        finalUpsertData.auto_processed = false;
      }

      console.log('Application upsert data:', finalUpsertData);

      let data;
      
      if (existingApplication) {
        // Update existing application
        console.log('Updating existing application:', existingApplication.id);
        const { data: updateData, error: updateError } = await supabase
          .from('applications')
          .update(finalUpsertData as any)
          .eq('id', existingApplication.id)
          .select()
          .single();

        if (updateError) {
          console.error('Database error during update:', updateError);
          console.error('Update error details:', {
            message: updateError.message,
            details: updateError.details,
            hint: updateError.hint,
            code: updateError.code
          });
          throw updateError;
        }
        
        data = updateData;
        console.log('Update successful, result:', data);
      } else {
        // Create new application
        console.log('Creating new application');
        const { data: insertData, error: insertError } = await supabase
          .from('applications')
          .insert(finalUpsertData as any)
          .select()
          .single();

        if (insertError) {
          console.error('Database error during insert:', insertError);
          console.error('Insert error details:', {
            message: insertError.message,
            details: insertError.details,
            hint: insertError.hint,
            code: insertError.code
          });
          throw insertError;
        }
        
        data = insertData;
        console.log('Insert successful, result:', data);
      }

      // Log hr_action for tracking (only for email-triggering statuses)
      if (['INTERVIEW', 'ACCEPT', 'REJECT'].includes(applicationData.status)) {
        const actionType = existingApplication ? 'STATUS_CHANGE' : 'APPLICATION_CREATED';
        const oldValue = existingApplication ? existingApplication.status : null;
        
        console.log(`Logging hr_action: ${actionType} from ${oldValue} to ${applicationData.status}`);
        
        try {
          await supabase
            .from('hr_actions')
            .insert({
              application_id: data.id,
              action_type: actionType,
              old_value: oldValue,
              new_value: applicationData.status,
              performed_by: 'SYSTEM',
              performed_at: new Date().toISOString(),
              source: existingApplication ? 'application_update' : 'application_creation',
              metadata: {
                candidate_id: candidateId,
                position: applicationData.position,
                previous_status: oldValue,
                new_status: applicationData.status,
                changed_at: new Date().toISOString(),
                email_will_be_sent: true
              }
            });
          
          console.log('HR action logged successfully');
        } catch (hrActionError) {
          console.error('Error logging hr_action:', hrActionError);
          // Don't throw here, as the main operation succeeded
        }
      } else {
        console.log('Status not email-triggering:', applicationData.status, '- no hr_action logged');
      }

      return data;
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
