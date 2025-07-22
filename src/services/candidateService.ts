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
  // Verify user authentication before database operations
  private static async verifyAuth(): Promise<void> {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) {
      console.error('❌ Auth verification error:', error);
      throw new Error('Authentication verification failed');
    }
    if (!user) {
      console.error('❌ No authenticated user found');
      throw new Error('User not authenticated');
    }
    console.log('✅ User authenticated:', user.email);
  }
  // Fetch all candidates with their applications
  static async getCandidatesWithApplications(): Promise<CandidateWithApplication[]> {
    try {
      // Verify authentication first
      await this.verifyAuth();
      
      console.log('📊 Fetching candidates with applications...');
      const { data: candidates, error: candidatesError } = await supabase
        .from('candidates')
        .select('*')
        .order('created_at', { ascending: false });

      if (candidatesError) {
        console.error('❌ Error fetching candidates:', candidatesError);
        throw candidatesError;
      }

      console.log(`📊 Found ${candidates?.length || 0} candidates`);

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

      if (applicationsError) {
        console.error('❌ Error fetching applications:', applicationsError);
        throw applicationsError;
      }

      console.log(`📊 Found ${applications?.length || 0} applications`);

      // Combine candidates with their most recent application
      const candidatesWithApplications: CandidateWithApplication[] = candidates.map(candidate => {
        const candidateApplications = applications?.filter(app => app.candidate_id === candidate.id) || [];
        const latestApplication = candidateApplications[0]; // Already sorted by created_at desc

        return {
          ...candidate,
          application: latestApplication
        };
      });

      console.log('✅ Successfully fetched candidates with applications:', candidatesWithApplications.length);
      return candidatesWithApplications;
    } catch (error) {
      console.error('❌ Error in getCandidatesWithApplications:', error);
      throw error;
    }
  }

  // Create a new candidate
  static async createCandidate(candidateData: CandidateInsert): Promise<Candidate> {
    try {
      // Verify authentication first
      await this.verifyAuth();
      
      console.log('📝 Creating new candidate:', candidateData.full_name);
      const { data, error } = await supabase
        .from('candidates')
        .insert(candidateData)
        .select()
        .single();

      if (error) {
        console.error('❌ Error creating candidate:', error);
        throw error;
      }
      
      console.log('✅ Successfully created candidate:', data.id);
      return data;
    } catch (error) {
      console.error('❌ Error in createCandidate:', error);
      throw error;
    }
  }

  // Update candidate information
  static async updateCandidate(candidateId: string, updates: CandidateUpdate): Promise<Candidate> {
    try {
      // Verify authentication first
      await this.verifyAuth();
      
      console.log('📝 Updating candidate:', candidateId);
      const { data, error } = await supabase
        .from('candidates')
        .update(updates)
        .eq('id', candidateId)
        .select()
        .single();

      if (error) {
        console.error('❌ Error updating candidate:', error);
        throw error;
      }
      
      console.log('✅ Successfully updated candidate:', candidateId);
      return data;
    } catch (error) {
      console.error('❌ Error in updateCandidate:', error);
      throw error;
    }
  }

  // Update application status and details
  static async updateApplicationStatus(
    candidateId: string, 
    applicationData: ApplicationFormData
  ): Promise<Application> {
    try {
      // Verify authentication first
      await this.verifyAuth();
      
      console.log('📝 Updating application status for candidate:', candidateId);
      
      // First, check if an application exists for this candidate
      const { data: existingApplication, error: fetchError } = await supabase
        .from('applications')
        .select('*')
        .eq('candidate_id', candidateId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (fetchError) {
        console.error('❌ Error fetching existing application:', fetchError);
        throw fetchError;
      }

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
        updated_at: new Date().toISOString()
      };

      if (existingApplication) {
        // Update existing application
        console.log('📝 Updating existing application:', existingApplication.id);
        const { data, error } = await supabase
          .from('applications')
          .update(applicationUpdate)
          .eq('id', existingApplication.id)
          .select()
          .single();

        if (error) {
          console.error('❌ Error updating application:', error);
          throw error;
        }
        console.log('✅ Successfully updated application:', existingApplication.id);
        return data;
      } else {
        // Create new application
        console.log('📝 Creating new application for candidate:', candidateId);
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

        if (error) {
          console.error('❌ Error creating application:', error);
          throw error;
        }
        console.log('✅ Successfully created application:', data.id);
        return data;
      }
    } catch (error) {
      console.error('❌ Error in updateApplicationStatus:', error);
      throw error;
    }
  }

  // Search candidates by name or email
  static async searchCandidates(searchTerm: string): Promise<CandidateWithApplication[]> {
    try {
      // Verify authentication first
      await this.verifyAuth();
      
      console.log('🔍 Searching candidates with term:', searchTerm);
      const { data: candidates, error } = await supabase
        .from('candidates')
        .select('*')
        .or(`full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error searching candidates:', error);
        throw error;
      }

      console.log(`🔍 Found ${candidates?.length || 0} candidates matching search`);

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

      if (applicationsError) {
        console.error('❌ Error fetching applications for search results:', applicationsError);
        throw applicationsError;
      }

      // Combine with applications
      const candidatesWithApplications: CandidateWithApplication[] = candidates.map(candidate => {
        const candidateApplications = applications?.filter(app => app.candidate_id === candidate.id) || [];
        const latestApplication = candidateApplications[0];

        return {
          ...candidate,
          application: latestApplication
        };
      });

      console.log('✅ Successfully searched candidates:', candidatesWithApplications.length);
      return candidatesWithApplications;
    } catch (error) {
      console.error('❌ Error in searchCandidates:', error);
      throw error;
    }
  }

  // Filter candidates by status
  static async getCandidatesByStatus(status: string): Promise<CandidateWithApplication[]> {
    try {
      // Verify authentication first
      await this.verifyAuth();
      
      console.log('🔍 Filtering candidates by status:', status);
      const { data: applications, error: applicationsError } = await supabase
        .from('applications')
        .select('*, candidates(*)')
        .eq('status', status)
        .order('created_at', { ascending: false });

      if (applicationsError) {
        console.error('❌ Error filtering candidates by status:', applicationsError);
        throw applicationsError;
      }

      console.log(`🔍 Found ${applications?.length || 0} applications with status ${status}`);

      const candidatesWithApplications: CandidateWithApplication[] = (applications || []).map(app => ({
        ...app.candidates as Candidate,
        application: {
          ...app,
          candidates: undefined // Remove nested candidates data
        } as Application
      }));

      console.log('✅ Successfully filtered candidates by status:', candidatesWithApplications.length);
      return candidatesWithApplications;
    } catch (error) {
      console.error('❌ Error in getCandidatesByStatus:', error);
      throw error;
    }
  }
}