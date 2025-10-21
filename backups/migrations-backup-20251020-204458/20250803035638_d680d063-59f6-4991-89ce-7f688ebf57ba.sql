-- Add CV_UPLOAD source if it doesn't exist
INSERT INTO candidate_sources (code, label, description, is_active, sort_order)
VALUES ('CV_UPLOAD', 'CV Upload', 'Candidate imported via CV/PDF upload', true, 5)
ON CONFLICT (code) DO NOTHING;