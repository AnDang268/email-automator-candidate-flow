-- Remove redundant "CÔNG TY TNHH KIÊN THÀNH TÍN" from email templates
-- This script removes the hardcoded company name that appears at the top of templates
-- The company name will still appear in the signature section via {{companyName}} variable

-- Update TEMPLATE_INTERVIEW_INVITATION
UPDATE email_templates
SET body_template = REPLACE(
    body_template,
    E'THƯ MỜI PHỎNG VẤN\r\n════════════════════════════════════════════════════════════════════════════════\r\nCÔNG TY TNHH KIÊN THÀNH TÍN\r\n\r\nThân gửi {{candidateTitle}} {{candidateName}},\r\n\r\nCông ty TNHH KIÊN THÀNH TÍN trân trọng gửi lời chào đến {{candidateTitle}}.',
    E'THƯ MỜI PHỎNG VẤN\r\n════════════════════════════════════════════════════════════════════════════════\r\n\r\nThân gửi {{candidateTitle}} {{candidateName}},\r\n\r\nCông ty trân trọng gửi lời chào đến {{candidateTitle}}.'
)
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- Update TEMPLATE_JOB_OFFER
UPDATE email_templates
SET body_template = REPLACE(
    body_template,
    E'THƯ MỜI NHẬN VIỆC\r\n════════════════════════════════════════════════════════════════════════════════\r\nCÔNG TY TNHH KIÊN THÀNH TÍN\r\n\r\nCHÚC MỪNG {{candidateTitle}} {{candidateName}}\r\n\r\nKính gửi: {{candidateTitle}} {{candidateName}},\r\n\r\nBộ phận Hành chính – Nhân sự thay mặt CÔNG TY TNHH KIÊN THÀNH TÍN trân trọng gửi lời',
    E'THƯ MỜI NHẬN VIỆC\r\n════════════════════════════════════════════════════════════════════════════════\r\n\r\nCHÚC MỪNG {{candidateTitle}} {{candidateName}}\r\n\r\nKính gửi: {{candidateTitle}} {{candidateName}},\r\n\r\nBộ phận Hành chính – Nhân sự trân trọng gửi lời'
)
WHERE template_code = 'TEMPLATE_JOB_OFFER';

-- Update TEMPLATE_POLITE_REJECTION
UPDATE email_templates
SET body_template = REPLACE(
    body_template,
    E'THÔNG BÁO KẾT QUẢ TRAO ĐỔI\r\n════════════════════════════════════════════════════════════════════════════════\r\nCÔNG TY TNHH KIÊN THÀNH TÍN\r\n\r\nKính gửi {{candidateTitle}} {{candidateName}},\r\n\r\nCÔNG TY TNHH KIÊN THÀNH TÍN chân thành cảm ơn {{candidateTitle}}',
    E'THÔNG BÁO KẾT QUẢ TRAO ĐỔI\r\n════════════════════════════════════════════════════════════════════════════════\r\n\r\nKính gửi {{candidateTitle}} {{candidateName}},\r\n\r\nChúng tôi chân thành cảm ơn {{candidateTitle}}'
)
WHERE template_code = 'TEMPLATE_POLITE_REJECTION';

-- Verify the changes
SELECT template_code,
       SUBSTRING(body_template, 1, 200) as template_preview
FROM email_templates
WHERE template_code IN ('TEMPLATE_INTERVIEW_INVITATION', 'TEMPLATE_JOB_OFFER', 'TEMPLATE_POLITE_REJECTION')
ORDER BY template_code;