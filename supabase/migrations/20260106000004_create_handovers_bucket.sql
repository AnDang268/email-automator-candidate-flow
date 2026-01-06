-- Create 'handovers' bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('handovers', 'handovers', true)
ON CONFLICT (id) DO NOTHING;

-- Policy: Allow public to view files in 'handovers'
CREATE POLICY "Public Access Handovers"
ON storage.objects FOR SELECT
USING ( bucket_id = 'handovers' );

-- Policy: Allow public to upload to 'handovers' (Needed for anonymous signing)
-- WARNING: This allows anyone to upload. For production, consider Signed URLs or verify token via function.
CREATE POLICY "Public Upload Handovers"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'handovers' );

-- Policy: Allow public to update (if needed) - typically signatures are write-once.
