-- Initialize Voting System with Sample Data
-- This will set up the voting system with proper configuration and sample data

-- 1. Insert voting system settings
INSERT INTO vote_system_settings (
  contest_name,
  contest_start_date,
  contest_end_date,
  scoring_deadline,
  public_results_enabled,
  max_acts_per_judge,
  scoring_criteria
) VALUES (
  'Cuộc thi tài năng Kiên Thành Tín 2025',
  '2025-01-15 09:00:00+07',
  '2025-01-20 18:00:00+07',
  '2025-01-22 23:59:59+07',
  true,
  10,
  '{"technical_skill": 40, "creativity": 30, "stage_presence": 30}'
) ON CONFLICT (id) DO UPDATE SET
  contest_name = EXCLUDED.contest_name,
  contest_start_date = EXCLUDED.contest_start_date,
  contest_end_date = EXCLUDED.contest_end_date,
  scoring_deadline = EXCLUDED.scoring_deadline,
  public_results_enabled = EXCLUDED.public_results_enabled,
  max_acts_per_judge = EXCLUDED.max_acts_per_judge,
  scoring_criteria = EXCLUDED.scoring_criteria;

-- 2. Insert sample voting acts
INSERT INTO vote_acts (name, description, performer, category, performance_order) VALUES
('Múa truyền thống', 'Tiết mục múa dân gian Việt Nam với trang phục áo dài truyền thống', 'Đội văn nghệ HR', 'Dance', 1),
('Ca khúc pop hiện đại', 'Mashup các bài hát pop Việt và quốc tế', 'Ban nhạc IT', 'Music', 2),
('Kịch ngắn hài hước', 'Tiểu phẩm về cuộc sống văn phòng', 'Nhóm diễn viên Sales', 'Drama', 3),
('Beatbox và rap', 'Freestyle beatbox kết hợp rap về công ty', 'DJ Marketing', 'Music', 4),
('Múa hip-hop', 'Vũ điệu hip-hop với beat sôi động', 'Dance crew Operations', 'Dance', 5)
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  performer = EXCLUDED.performer,
  category = EXCLUDED.category,
  performance_order = EXCLUDED.performance_order;

-- 3. Insert sample judges
INSERT INTO vote_judges (name, title, expertise, email, is_external) VALUES
('Nguyễn Văn A', 'Giám đốc Nhân sự', 'Human Resources, Management', 'nguyen.van.a@company.com', false),
('Trần Thị B', 'Trưởng phòng Marketing', 'Marketing, Creative Direction', 'tran.thi.b@company.com', false),
('Lê Văn C', 'Chuyên gia nghệ thuật', 'Performing Arts, Music', 'le.van.c@external.com', true),
('Phạm Thị D', 'Giám đốc Kỹ thuật', 'Technology, Innovation', 'pham.thi.d@company.com', false),
('Hoàng Văn E', 'MC chuyên nghiệp', 'Entertainment, Public Speaking', 'hoang.van.e@external.com', true)
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  title = EXCLUDED.title,
  expertise = EXCLUDED.expertise,
  is_external = EXCLUDED.is_external;

-- 4. Insert sample scores (partial scoring to show progress)
DO $$
DECLARE
    act_record RECORD;
    judge_record RECORD;
    sample_scores INTEGER[] := ARRAY[7, 8, 6, 9, 8, 7, 9, 6, 8, 7, 8, 9, 7, 8, 6, 9, 7, 8, 8, 7];
    score_index INTEGER := 1;
BEGIN
    -- Loop through first 3 acts and first 3 judges to create partial scoring
    FOR act_record IN 
        SELECT id FROM vote_acts ORDER BY performance_order LIMIT 3
    LOOP
        FOR judge_record IN 
            SELECT id FROM vote_judges ORDER BY name LIMIT 3
        LOOP
            INSERT INTO vote_scores (
                act_id, 
                judge_id, 
                technical_skill, 
                creativity, 
                stage_presence,
                total_score,
                comments
            ) VALUES (
                act_record.id,
                judge_record.id,
                sample_scores[score_index % array_length(sample_scores, 1) + 1],
                sample_scores[(score_index + 1) % array_length(sample_scores, 1) + 1],
                sample_scores[(score_index + 2) % array_length(sample_scores, 1) + 1],
                sample_scores[score_index % array_length(sample_scores, 1) + 1] + 
                sample_scores[(score_index + 1) % array_length(sample_scores, 1) + 1] + 
                sample_scores[(score_index + 2) % array_length(sample_scores, 1) + 1],
                CASE 
                    WHEN score_index % 3 = 1 THEN 'Tiết mục rất ấn tượng với kỹ thuật tốt'
                    WHEN score_index % 3 = 2 THEN 'Sáng tạo và thu hút khán giả'
                    ELSE 'Cần cải thiện một chút về biểu diễn'
                END
            ) ON CONFLICT (act_id, judge_id) DO UPDATE SET
                technical_skill = EXCLUDED.technical_skill,
                creativity = EXCLUDED.creativity,
                stage_presence = EXCLUDED.stage_presence,
                total_score = EXCLUDED.total_score,
                comments = EXCLUDED.comments;
            
            score_index := score_index + 1;
        END LOOP;
    END LOOP;
END $$;

-- 5. Verify data was inserted
SELECT 'Voting Settings' as table_name, COUNT(*) as count FROM vote_system_settings
UNION ALL
SELECT 'Acts' as table_name, COUNT(*) as count FROM vote_acts
UNION ALL
SELECT 'Judges' as table_name, COUNT(*) as count FROM vote_judges
UNION ALL
SELECT 'Scores' as table_name, COUNT(*) as count FROM vote_scores;