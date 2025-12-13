-- Migration: Add 'decision' category to valid_category constraint
-- Purpose: Allow 'decision' as a valid category value in company_wiki_posts
-- Date: 2025-12-13

-- Drop existing constraint
ALTER TABLE public.company_wiki_posts 
  DROP CONSTRAINT IF EXISTS valid_category;

-- Add new constraint with 'decision' included
ALTER TABLE public.company_wiki_posts
  ADD CONSTRAINT valid_category CHECK (
    category IN (
      'policy', 
      'regulation', 
      'announcement', 
      'guide', 
      'benefit', 
      'handbook', 
      'faq', 
      'decision',
      'general'
    )
  );

-- Comment
COMMENT ON CONSTRAINT valid_category ON public.company_wiki_posts IS 
  'Allowed categories: policy, regulation, announcement, guide, benefit, handbook, faq, decision, general';
