-- Add email templates for CV import notifications
-- These templates will be used for import failure and CV quality feedback

-- Template for import failure notification
INSERT INTO email_templates (
  template_name,
  template_code,
  category,
  subject_template,
  body_template,
  body_template_html,
  available_variables,
  is_active,
  created_at,
  updated_at
) VALUES (
  'CV Import Failed',
  'TEMPLATE_CV_IMPORT_FAILED',
  'system',
  '⚠️ Không thể xử lý CV - {{fileName}}',
  'Kính gửi {{candidateName}},

Chúng tôi đã nhận được CV của bạn ({{fileName}}) nhưng rất tiếc không thể xử lý tự động được.

❌ Các vấn đề phát hiện:
{{#each issues}}
- {{this}}
{{/each}}

💡 Đề xuất khắc phục:
{{#each suggestions}}
- {{this}}
{{/each}}

Để đảm bảo hồ sơ của bạn được xử lý nhanh chóng, vui lòng:

1. Kiểm tra và khắc phục các vấn đề trên
2. Gửi lại CV theo định dạng được khuyến nghị
3. Hoặc liên hệ trực tiếp với chúng tôi qua email/điện thoại

🔗 Hướng dẫn chi tiết: {{guidanceUrl}}

Chúng tôi mong muốn nhận được hồ sơ hoàn chỉnh từ bạn sớm nhất.

Trân trọng,
{{companyName}}
{{contactEmail}} | {{contactPhone}}',
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="text-align: center; margin-bottom: 30px;">
      <h2 style="color: #dc3545;">⚠️ Không thể xử lý CV</h2>
      <p style="color: #666;">File: <strong>{{fileName}}</strong></p>
    </div>
    
    <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #856404; margin-top: 0;">❌ Các vấn đề phát hiện:</h3>
      <ul style="color: #856404;">
        {{#each issues}}
        <li>{{this}}</li>
        {{/each}}
      </ul>
    </div>
    
    <div style="background: #d1ecf1; border: 1px solid #bee5eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #0c5460; margin-top: 0;">💡 Đề xuất khắc phục:</h3>
      <ul style="color: #0c5460;">
        {{#each suggestions}}
        <li>{{this}}</li>
        {{/each}}
      </ul>
    </div>
    
    <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #495057;">📋 Hướng dẫn tiếp theo:</h3>
      <ol style="color: #495057;">
        <li>Kiểm tra và khắc phục các vấn đề trên</li>
        <li>Gửi lại CV theo định dạng được khuyến nghị</li>
        <li>Hoặc liên hệ trực tiếp với chúng tôi</li>
      </ol>
    </div>
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="{{guidanceUrl}}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
        📖 Xem hướng dẫn chi tiết
      </a>
    </div>
    
    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666;">
      <p>Trân trọng,<br>
      <strong>{{companyName}}</strong><br>
      {{contactEmail}} | {{contactPhone}}</p>
    </div>
  </div>',
  '[
    {"name": "candidateName", "description": "Tên ứng viên"},
    {"name": "fileName", "description": "Tên file CV"},
    {"name": "issues", "description": "Danh sách các vấn đề"},
    {"name": "suggestions", "description": "Danh sách đề xuất"},
    {"name": "guidanceUrl", "description": "Link hướng dẫn viết CV"},
    {"name": "companyName", "description": "Tên công ty"},
    {"name": "contactEmail", "description": "Email liên hệ"},
    {"name": "contactPhone", "description": "Số điện thoại liên hệ"}
  ]'::jsonb,
  true,
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  body_template_html = EXCLUDED.body_template_html,
  available_variables = EXCLUDED.available_variables,
  updated_at = NOW();

-- Template for CV quality improvement suggestion
INSERT INTO email_templates (
  template_name,
  template_code,
  category,
  subject_template,
  body_template,
  body_template_html,
  available_variables,
  is_active,
  created_at,
  updated_at
) VALUES (
  'CV Quality Improvement',
  'TEMPLATE_CV_QUALITY_IMPROVEMENT',
  'system',
  '📈 Gợi ý cải thiện CV - {{candidateName}}',
  'Kính gửi {{candidateName}},

Cảm ơn bạn đã gửi CV ứng tuyển vị trí {{position}} tại {{companyName}}.

Chúng tôi đã xử lý thành công CV của bạn với điểm chất lượng: {{qualityScore}}/100

✅ Điểm mạnh:
{{#each strengths}}
- {{this}}
{{/each}}

⚠️ Có thể cải thiện:
{{#each improvements}}
- {{this}}
{{/each}}

💡 Đề xuất nâng cao:
{{#each recommendations}}
- {{this}}
{{/each}}

Để nâng cao cơ hội được tuyển dụng, bạn có thể:

1. Cập nhật CV theo những gợi ý trên
2. Tham khảo hướng dẫn viết CV chuyên nghiệp: {{guidanceUrl}}
3. Nộp lại CV đã cải thiện (tùy chọn)

Hồ sơ của bạn vẫn đang được xem xét bình thường. Chúng tôi sẽ liên hệ lại trong {{responseTime}}.

Trân trọng,
{{companyName}}
{{contactEmail}} | {{contactPhone}}',
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="text-align: center; margin-bottom: 30px;">
      <h2 style="color: #28a745;">📈 Gợi ý cải thiện CV</h2>
      <p style="color: #666;">Ứng viên: <strong>{{candidateName}}</strong></p>
      <p style="color: #666;">Vị trí: <strong>{{position}}</strong></p>
    </div>
    
    <div style="text-align: center; margin-bottom: 30px;">
      <div style="display: inline-block; background: {{#if qualityBadge.good}}#d4edda{{else}}{{#if qualityBadge.fair}}#fff3cd{{else}}#f8d7da{{/if}}{{/if}}; 
                  border: 1px solid {{#if qualityBadge.good}}#c3e6cb{{else}}{{#if qualityBadge.fair}}#ffeaa7{{else}}#f5c6cb{{/if}}{{/if}}; 
                  border-radius: 20px; padding: 10px 20px;">
        <span style="font-size: 24px; font-weight: bold; 
                     color: {{#if qualityBadge.good}}#155724{{else}}{{#if qualityBadge.fair}}#856404{{else}}#721c24{{/if}}{{/if}};">
          {{qualityScore}}/100
        </span>
      </div>
    </div>
    
    <div style="background: #d4edda; border: 1px solid #c3e6cb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #155724; margin-top: 0;">✅ Điểm mạnh:</h3>
      <ul style="color: #155724;">
        {{#each strengths}}
        <li>{{this}}</li>
        {{/each}}
      </ul>
    </div>
    
    <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #856404; margin-top: 0;">⚠️ Có thể cải thiện:</h3>
      <ul style="color: #856404;">
        {{#each improvements}}
        <li>{{this}}</li>
        {{/each}}
      </ul>
    </div>
    
    <div style="background: #d1ecf1; border: 1px solid #bee5eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #0c5460; margin-top: 0;">💡 Đề xuất nâng cao:</h3>
      <ul style="color: #0c5460;">
        {{#each recommendations}}
        <li>{{this}}</li>
        {{/each}}
      </ul>
    </div>
    
    <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #495057;">🚀 Hành động tiếp theo:</h3>
      <ol style="color: #495057;">
        <li>Cập nhật CV theo những gợi ý trên</li>
        <li>Tham khảo hướng dẫn viết CV chuyên nghiệp</li>
        <li>Nộp lại CV đã cải thiện (tùy chọn)</li>
      </ol>
    </div>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{guidanceUrl}}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin-right: 10px;">
        📖 Hướng dẫn CV
      </a>
      <a href="{{resubmitUrl}}" style="background: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
        📤 Nộp lại CV
      </a>
    </div>
    
    <div style="background: #e9ecef; border-radius: 8px; padding: 15px; margin-bottom: 20px; text-align: center;">
      <p style="margin: 0; color: #495057;">
        <strong>✅ Hồ sơ đang được xem xét</strong><br>
        Chúng tôi sẽ liên hệ lại trong <strong>{{responseTime}}</strong>
      </p>
    </div>
    
    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666;">
      <p>Trân trọng,<br>
      <strong>{{companyName}}</strong><br>
      {{contactEmail}} | {{contactPhone}}</p>
    </div>
  </div>',
  '[
    {"name": "candidateName", "description": "Tên ứng viên"},
    {"name": "position", "description": "Vị trí ứng tuyển"},
    {"name": "qualityScore", "description": "Điểm chất lượng CV"},
    {"name": "qualityBadge", "description": "Thông tin badge chất lượng"},
    {"name": "strengths", "description": "Danh sách điểm mạnh"},
    {"name": "improvements", "description": "Danh sách cần cải thiện"},
    {"name": "recommendations", "description": "Danh sách đề xuất"},
    {"name": "guidanceUrl", "description": "Link hướng dẫn viết CV"},
    {"name": "resubmitUrl", "description": "Link nộp lại CV"},
    {"name": "responseTime", "description": "Thời gian phản hồi dự kiến"},
    {"name": "companyName", "description": "Tên công ty"},
    {"name": "contactEmail", "description": "Email liên hệ"},
    {"name": "contactPhone", "description": "Số điện thoại liên hệ"}
  ]'::jsonb,
  true,
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  body_template_html = EXCLUDED.body_template_html,
  available_variables = EXCLUDED.available_variables,
  updated_at = NOW();

-- Template for successful import with suggestions
INSERT INTO email_templates (
  template_name,
  template_code,
  category,
  subject_template,
  body_template,
  body_template_html,
  available_variables,
  is_active,
  created_at,
  updated_at
) VALUES (
  'CV Import Success',
  'TEMPLATE_CV_IMPORT_SUCCESS',
  'system',
  '✅ CV đã được xử lý thành công - {{candidateName}}',
  'Kính gửi {{candidateName}},

Cảm ơn bạn đã nộp hồ sơ ứng tuyển vị trí {{position}} tại {{companyName}}.

✅ CV của bạn đã được xử lý thành công với điểm chất lượng: {{qualityScore}}/100

📋 Thông tin đã trích xuất:
- Họ tên: {{extractedName}}
- Email: {{extractedEmail}}
- Số điện thoại: {{extractedPhone}}
- Kinh nghiệm: {{extractedExperience}}

{{#if hasWarnings}}
⚠️ Một số lưu ý:
{{#each warnings}}
- {{this}}
{{/each}}
{{/if}}

🔄 Quy trình tiếp theo:
1. Hồ sơ sẽ được chuyển đến bộ phận tuyển dụng
2. Chúng tôi sẽ liên hệ lại trong {{responseTime}}
3. Vui lòng kiểm tra email thường xuyên

Nếu có bất kỳ thay đổi thông tin nào, vui lòng liên hệ ngay với chúng tôi.

Chúc bạn may mắn!

Trân trọng,
{{companyName}}
{{contactEmail}} | {{contactPhone}}',
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="text-align: center; margin-bottom: 30px;">
      <div style="background: #28a745; color: white; border-radius: 50%; width: 80px; height: 80px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 20px;">
        <span style="font-size: 40px;">✅</span>
      </div>
      <h2 style="color: #28a745; margin: 0;">CV đã được xử lý thành công!</h2>
      <p style="color: #666; margin: 10px 0 0 0;">Ứng viên: <strong>{{candidateName}}</strong></p>
    </div>
    
    <div style="background: #d4edda; border: 1px solid #c3e6cb; border-radius: 8px; padding: 20px; margin-bottom: 20px; text-align: center;">
      <h3 style="color: #155724; margin-top: 0;">Điểm chất lượng CV</h3>
      <div style="font-size: 36px; font-weight: bold; color: #155724;">{{qualityScore}}/100</div>
    </div>
    
    <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #495057; margin-top: 0;">📋 Thông tin đã trích xuất:</h3>
      <table style="width: 100%; color: #495057;">
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Họ tên:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #ddd;">{{extractedName}}</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Email:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #ddd;">{{extractedEmail}}</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>Điện thoại:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #ddd;">{{extractedPhone}}</td></tr>
        <tr><td style="padding: 8px 0;"><strong>Kinh nghiệm:</strong></td><td style="padding: 8px 0;">{{extractedExperience}}</td></tr>
      </table>
    </div>
    
    {{#if hasWarnings}}
    <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #856404; margin-top: 0;">⚠️ Một số lưu ý:</h3>
      <ul style="color: #856404;">
        {{#each warnings}}
        <li>{{this}}</li>
        {{/each}}
      </ul>
    </div>
    {{/if}}
    
    <div style="background: #d1ecf1; border: 1px solid #bee5eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #0c5460; margin-top: 0;">🔄 Quy trình tiếp theo:</h3>
      <ol style="color: #0c5460;">
        <li>Hồ sơ sẽ được chuyển đến bộ phận tuyển dụng</li>
        <li>Chúng tôi sẽ liên hệ lại trong <strong>{{responseTime}}</strong></li>
        <li>Vui lòng kiểm tra email thường xuyên</li>
      </ol>
    </div>
    
    <div style="background: #e9ecef; border-radius: 8px; padding: 20px; text-align: center; margin-bottom: 20px;">
      <p style="margin: 0; color: #495057; font-size: 18px;">
        <strong>🍀 Chúc bạn may mắn!</strong>
      </p>
    </div>
    
    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666;">
      <p>Trân trọng,<br>
      <strong>{{companyName}}</strong><br>
      {{contactEmail}} | {{contactPhone}}</p>
    </div>
  </div>',
  '[
    {"name": "candidateName", "description": "Tên ứng viên"},
    {"name": "position", "description": "Vị trí ứng tuyển"},
    {"name": "qualityScore", "description": "Điểm chất lượng CV"},
    {"name": "extractedName", "description": "Tên được trích xuất"},
    {"name": "extractedEmail", "description": "Email được trích xuất"},
    {"name": "extractedPhone", "description": "Điện thoại được trích xuất"},
    {"name": "extractedExperience", "description": "Kinh nghiệm được trích xuất"},
    {"name": "hasWarnings", "description": "Có cảnh báo hay không"},
    {"name": "warnings", "description": "Danh sách cảnh báo"},
    {"name": "responseTime", "description": "Thời gian phản hồi dự kiến"},
    {"name": "companyName", "description": "Tên công ty"},
    {"name": "contactEmail", "description": "Email liên hệ"},
    {"name": "contactPhone", "description": "Số điện thoại liên hệ"}
  ]'::jsonb,
  true,
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  body_template_html = EXCLUDED.body_template_html,
  available_variables = EXCLUDED.available_variables,
  updated_at = NOW();

-- Add comment
COMMENT ON TABLE email_templates IS 'Email templates including CV import notifications';