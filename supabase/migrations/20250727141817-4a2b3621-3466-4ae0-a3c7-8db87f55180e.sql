-- First, let's identify and merge duplicate candidates before adding the constraint
-- Merge duplicate candidates: keep the most recent one and update applications to point to it

DO $$
DECLARE
    duplicate_email TEXT;
    keep_candidate_id UUID;
    duplicate_ids UUID[];
    candidate_record RECORD;
BEGIN
    -- Process each email that has duplicates
    FOR duplicate_email IN 
        SELECT email 
        FROM candidates 
        GROUP BY email 
        HAVING COUNT(*) > 1
    LOOP
        -- Get all candidates with this email, ordered by created_at (most recent first)
        SELECT ARRAY_AGG(id ORDER BY created_at DESC) INTO duplicate_ids
        FROM candidates 
        WHERE email = duplicate_email;
        
        -- Keep the first (most recent) candidate
        keep_candidate_id := duplicate_ids[1];
        
        -- Update all applications to point to the kept candidate
        UPDATE applications 
        SET candidate_id = keep_candidate_id 
        WHERE candidate_id = ANY(duplicate_ids[2:]);
        
        -- Update candidate profiles to point to the kept candidate
        UPDATE candidate_profiles 
        SET candidate_id = keep_candidate_id 
        WHERE candidate_id = ANY(duplicate_ids[2:]);
        
        -- Delete the duplicate candidates (keep only the first one)
        DELETE FROM candidates 
        WHERE id = ANY(duplicate_ids[2:]);
        
        RAISE NOTICE 'Merged duplicates for email %: kept candidate % and removed %', 
            duplicate_email, keep_candidate_id, array_length(duplicate_ids[2:], 1);
    END LOOP;
END $$;

-- Now add unique constraint on email to prevent future duplicates
ALTER TABLE candidates ADD CONSTRAINT candidates_email_unique UNIQUE (email);

-- Create a function to handle duplicate prevention on insert/update
CREATE OR REPLACE FUNCTION prevent_candidate_email_duplicates()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if email already exists (excluding current record for updates)
    IF TG_OP = 'INSERT' THEN
        IF EXISTS (SELECT 1 FROM candidates WHERE email = NEW.email) THEN
            RAISE EXCEPTION 'Candidate with email % already exists', NEW.email;
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.email != OLD.email AND EXISTS (SELECT 1 FROM candidates WHERE email = NEW.email AND id != NEW.id) THEN
            RAISE EXCEPTION 'Candidate with email % already exists', NEW.email;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to prevent duplicates
CREATE TRIGGER trigger_prevent_candidate_email_duplicates
    BEFORE INSERT OR UPDATE ON candidates
    FOR EACH ROW
    EXECUTE FUNCTION prevent_candidate_email_duplicates();