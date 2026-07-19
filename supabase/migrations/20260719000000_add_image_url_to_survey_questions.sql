-- Migration: Add image_url to survey_questions table
-- Date: 2026-07-19

ALTER TABLE public.survey_questions ADD COLUMN IF NOT EXISTS image_url TEXT;
