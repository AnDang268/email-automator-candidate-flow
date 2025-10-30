-- Create storage bucket for candidate files
INSERT INTO storage.buckets (id, name, public) 
VALUES ('candidate-files', 'candidate-files', false);

-- Create storage policies for candidate files
CREATE POLICY "Allow authenticated users to upload candidate files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'candidate-files' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to view candidate files" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'candidate-files' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to delete candidate files" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'candidate-files' AND auth.role() = 'authenticated');