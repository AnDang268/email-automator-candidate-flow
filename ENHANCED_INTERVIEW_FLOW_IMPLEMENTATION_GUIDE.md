# 🎯 ENHANCED INTERVIEW FLOW SYSTEM - IMPLEMENTATION GUIDE

## 📋 OVERVIEW

Hệ thống phỏng vấn nhiều vòng đã được nâng cấp toàn diện với những tính năng sau:

### ✅ **FEATURES IMPLEMENTED:**
1. **Multi-round Interview Flow** - Hỗ trợ 3 vòng phỏng vấn
2. **Department-based Interviewers** - Người phỏng vấn theo từng phòng ban
3. **Template Reuse Strategy** - Tận dụng template hiện tại cho vòng 1
4. **Enhanced Flow Management** - Màn hình quản lý flow chuyên nghiệp
5. **Auto-progression** - Tự động chuyển vòng khi đánh dấu "PASSED"
6. **Backward Compatibility** - 100% tương thích với luồng hiện tại

### ✅ **ZERO BREAKING CHANGES:**
- Luồng cũ vẫn hoạt động bình thường
- Status INTERVIEW hiện tại được giữ nguyên
- Template INTERVIEW_INVITATION được tái sử dụng cho vòng 1
- UI hiện tại không bị ảnh hưởng

---

## 🗄️ DATABASE SCHEMA UPDATES

### **1. Enhanced Database Schema**
File: `database_schema_department_based_interviews_enhanced.sql`

#### **New Tables:**
```sql
-- Department-based interviewers configuration
department_interviewers (
    id UUID PRIMARY KEY,
    department VARCHAR(100),
    round_number INTEGER (1-3),
    interviewer_name VARCHAR(255),
    interviewer_title VARCHAR(100),
    interviewer_email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0
)

-- Enhanced interview flow tracking
interview_flow_tracking (
    id UUID PRIMARY KEY,
    application_id UUID REFERENCES applications(id),
    current_round INTEGER DEFAULT 1,
    total_rounds INTEGER DEFAULT 3,
    
    -- Round 1 details
    round1_interviewer VARCHAR(255),
    round1_status VARCHAR(20) DEFAULT 'PENDING',
    round1_scheduled_date TIMESTAMPTZ,
    round1_completed_date TIMESTAMPTZ,
    round1_notes TEXT,
    round1_email_sent BOOLEAN DEFAULT false,
    
    -- Round 2 details
    round2_interviewer VARCHAR(255),
    round2_status VARCHAR(20) DEFAULT 'PENDING',
    -- ... similar structure
    
    -- Round 3 details
    round3_interviewer VARCHAR(255),
    round3_status VARCHAR(20) DEFAULT 'PENDING',
    -- ... similar structure
    
    -- Flow metadata
    flow_status VARCHAR(20) DEFAULT 'ACTIVE',
    rounds_passed INTEGER DEFAULT 0,
    department VARCHAR(100),
    position VARCHAR(255),
    candidate_name VARCHAR(255),
    candidate_email VARCHAR(255)
)
```

#### **Enhanced Existing Tables:**
```sql
-- Add metadata support to candidates
ALTER TABLE candidates 
ADD COLUMN interview_flow_metadata JSONB DEFAULT '{}';
```

#### **Key Functions:**
```sql
-- Auto-create flow when status = INTERVIEW
auto_create_interview_flow()

-- Advance to next round with auto email trigger
advance_interview_to_next_round(p_application_id UUID, p_round_notes TEXT)

-- Enhanced template selection based on round
get_interview_template_code_enhanced(p_application_id UUID)

-- Get interviewer by department and round
get_interviewer_for_department_round(dept_name VARCHAR, round_num INTEGER)
```

#### **Enhanced Views:**
```sql
-- Comprehensive flow summary for management screen
interview_flow_summary
```

---

## 📧 EMAIL TEMPLATES ENHANCEMENT

### **Template Strategy:**
- **Round 1**: `TEMPLATE_INTERVIEW_INVITATION` (✅ **Reuse existing**)
- **Round 2**: `TEMPLATE_INTERVIEW_ROUND_2` (🆕 New - congratulatory + technical)
- **Round 3**: `TEMPLATE_INTERVIEW_ROUND_3` (🆕 New - final round with director)

### **Enhanced Variables:**
```javascript
// Original variables (unchanged)
candidateName, candidateTitle, position, interviewDate, interviewLocation...

// Enhanced variables (new)
department: "IT, Sales, Marketing, Finance..."
currentRound: 1, 2, 3
interviewer: "Auto from department_interviewers table"
interviewerTitle: "Based on round + department"
roundType: "Sơ tuyển, Chuyên môn, Cuối cùng"
```

### **Sample Templates:**

#### **Round 2 Template (TEMPLATE_INTERVIEW_ROUND_2):**
```text
Subject: 🎉 Chúc mừng! Mời phỏng vấn vòng 2 - {{position}}

Body: 
🎉 Chúc mừng! {{candidateTitle}} đã vượt qua vòng phỏng vấn đầu tiên xuất sắc.

📅 THÔNG TIN PHỎNG VẤN VÒNG 2:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Người phỏng vấn: {{interviewer}} - {{interviewerTitle}}
• Nội dung: Đánh giá kỹ năng chuyên môn
```

#### **Round 3 Template (TEMPLATE_INTERVIEW_ROUND_3):**
```text
Subject: 🌟 Xuất sắc! Mời phỏng vấn vòng cuối - {{position}}

Body:
🌟 Xuất sắc! {{candidateTitle}} đã vượt qua 2 vòng phỏng vấn ấn tượng.

📅 THÔNG TIN PHỎNG VẤN VÒNG CUỐI:
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Người phỏng vấn: {{interviewer}} - {{interviewerTitle}}
• Nội dung: Phỏng vấn với Ban Lãnh đạo
```

---

## 🖥️ FRONTEND ENHANCEMENTS

### **1. Enhanced InterviewFlowManager Component**
Location: `src/components/InterviewFlowManager.tsx`

#### **Key Features:**
- **Department filtering** - Lọc theo phòng ban
- **Visual progress bars** - Hiển thị tiến độ 3 vòng
- **Round status management** - Click để cập nhật trạng thái từng vòng
- **Auto-advance functionality** - Nút chuyển vòng với auto email
- **Real-time email triggering** - Gửi lại email cho vòng hiện tại

#### **UI Components:**
```typescript
// Main features
- Card layout cho từng candidate
- Progress bar visual (0-100%)
- Badge status với màu sắc (PENDING, SCHEDULED, PASSED, etc.)
- Dialog chuyển vòng với notes
- Status update dialog cho từng vòng
- Department filter dropdown
```

#### **Actions Available:**
```typescript
// Send email for current round
sendEmailForCurrentRound(flow)

// Advance to next round
advanceToNextRound(flow) // Opens dialog with interviewer selection

// Update round status
updateRoundStatus(flow, round, newStatus) // PENDING, SCHEDULED, COMPLETED, PASSED, FAILED

// Filter by department
filterDepartment // Dropdown with all available departments
```

### **2. Navigation Updates**
Location: `src/components/AppSidebar.tsx`

**Added:**
```typescript
{
  title: "Flow Phỏng vấn",
  url: "/interview-flow",
  icon: GitFlow,
  adminOnly: false,
}
```

### **3. Routing Updates**
Location: `src/App.tsx`

**Added:**
```typescript
<Route path="/interview-flow" element={
  <ProtectedRoute>
    <AppLayout>
      <InterviewFlowManager />
    </AppLayout>
  </ProtectedRoute>
} />
```

---

## 🔧 N8N WORKFLOW ENHANCEMENT

### **Enhanced Workflow:**
File: `n8n_department_based_workflow_enhanced.json`

#### **Key Improvements:**
1. **Enhanced Payload Normalization** - Support for round tracking
2. **Department-based Template Selection** - Auto-select template by round
3. **Interviewer Auto-assignment** - Get interviewer from department config
4. **Enhanced Email Generation** - Department + round specific variables
5. **Comprehensive Logging** - Track template usage and rounds

#### **Workflow Nodes:**
```javascript
// Core processing flow
Webhook Trigger Enhanced
→ Normalize Payload Enhanced (supports rounds)
→ Validate Status Enhanced (round validation)
→ Get Application Enhanced
→ Validate Application Enhanced (department handling)
→ Get Candidate Enhanced (flow metadata extraction)
→ [Parallel processing]
   ├── Get Template Code Enhanced (round-based selection)
   ├── Get Interview Flow (flow tracking data)
   └── Get Department Interviewer (auto-assignment)
→ Generate Enhanced Email Data (department + round variables)
→ Process Enhanced Template
→ Send Enhanced Email
→ Log Enhanced Email
→ Update Application Enhanced
→ Enhanced Success Response
```

#### **Enhanced Template Selection Logic:**
```javascript
if (applicationStatus === 'INTERVIEW') {
    switch (currentRound) {
        case 1: templateCode = 'TEMPLATE_INTERVIEW_INVITATION'; // Reuse existing
        case 2: templateCode = 'TEMPLATE_INTERVIEW_ROUND_2';     // New
        case 3: templateCode = 'TEMPLATE_INTERVIEW_ROUND_3';     // New
    }
} else if (applicationStatus === 'ACCEPT') {
    templateCode = 'TEMPLATE_JOB_OFFER';
} else if (applicationStatus === 'REJECT') {
    templateCode = 'TEMPLATE_POLITE_REJECTION';
}
```

---

## 🚀 DEPLOYMENT STEPS

### **Phase 1: Database Setup (ZERO RISK)**
```bash
# 1. Run enhanced schema (only adds new tables/functions)
psql -d your_database -f database_schema_department_based_interviews_enhanced.sql

# 2. Verify triggers and functions
\df+ auto_create_interview_flow
\df+ advance_interview_to_next_round
\df+ get_interview_template_code_enhanced

# 3. Check sample data
SELECT * FROM department_interviewers ORDER BY department, round_number;
```

### **Phase 2: N8N Workflow Deployment (BACKWARD COMPATIBLE)**
```bash
# 1. Import enhanced workflow with new webhook endpoint
n8n import:workflow n8n_department_based_workflow_enhanced.json

# 2. Configure Supabase credentials in N8N
# 3. Configure SMTP settings
# 4. Test with sample webhook payload
```

### **Phase 3: Frontend Deployment**
```bash
# 1. Deploy updated React components
npm run build
npm run deploy

# 2. Verify new route is accessible
# Navigate to /interview-flow

# 3. Test flow management functionality
```

### **Phase 4: Production Switch**
```bash
# 1. Update Supabase webhook URL to point to enhanced endpoint
# 2. Monitor email logs for enhanced template usage
# 3. Test complete flow with test candidate
```

---

## 🧪 TESTING SCENARIOS

### **Test Case 1: Backward Compatibility**
```sql
-- 1. Create candidate with department = 'IT'
-- 2. Update application status = 'INTERVIEW' (existing process)
-- 3. Verify:
--    ✅ Email sent with TEMPLATE_INTERVIEW_INVITATION
--    ✅ Flow tracking record created automatically
--    ✅ Round 1 interviewer assigned from IT department
--    ✅ Candidate metadata updated
```

### **Test Case 2: Multi-round Progression**
```sql
-- 1. Start with candidate in Round 1
-- 2. Use InterviewFlowManager to advance to Round 2
-- 3. Verify:
--    ✅ Round 1 status = 'PASSED'
--    ✅ Round 2 status = 'SCHEDULED' 
--    ✅ Round 2 interviewer auto-assigned
--    ✅ Email triggered with TEMPLATE_INTERVIEW_ROUND_2
--    ✅ Application email flags reset
```

### **Test Case 3: Department-specific Interviewers**
```sql
-- 1. Configure different interviewers for IT vs Sales
-- 2. Create candidates in both departments
-- 3. Advance both to Round 2
-- 4. Verify each gets correct interviewer from their department
```

### **Test Case 4: Final Round Completion**
```sql
-- 1. Advance candidate to Round 3
-- 2. Mark Round 3 as 'PASSED'
-- 3. Verify:
--    ✅ Application status automatically updates to 'ACCEPT'
--    ✅ Flow status updates to 'COMPLETED'
--    ✅ Job offer email triggered
```

---

## 📊 MONITORING & ANALYTICS

### **1. Flow Progress Monitoring**
```sql
-- View all active flows
SELECT * FROM interview_flow_summary 
WHERE flow_status = 'ACTIVE' 
ORDER BY flow_updated_at DESC;

-- Department performance stats
SELECT 
    department,
    COUNT(*) as total_candidates,
    AVG(rounds_passed) as avg_rounds_passed,
    COUNT(*) FILTER (WHERE current_round = 3) as final_round_count
FROM interview_flow_summary 
GROUP BY department;
```

### **2. Email Template Usage**
```sql
-- Template usage statistics
SELECT 
    template_used,
    COUNT(*) as usage_count,
    metadata->>'department' as department,
    metadata->>'current_round' as round
FROM email_logs 
WHERE sent_at >= NOW() - INTERVAL '30 days'
GROUP BY template_used, metadata->>'department', metadata->>'current_round'
ORDER BY usage_count DESC;
```

### **3. Round Conversion Rates**
```sql
-- Conversion rates by round
SELECT 
    department,
    COUNT(*) FILTER (WHERE rounds_passed >= 1) * 100.0 / COUNT(*) as round1_pass_rate,
    COUNT(*) FILTER (WHERE rounds_passed >= 2) * 100.0 / COUNT(*) as round2_pass_rate,
    COUNT(*) FILTER (WHERE rounds_passed >= 3) * 100.0 / COUNT(*) as round3_pass_rate
FROM interview_flow_summary 
GROUP BY department;
```

---

## 🎯 USAGE WORKFLOWS

### **For HR Staff (No Change in Primary Workflow):**

#### **Initial Setup (Same as before):**
1. Create candidate in system
2. Update status to `INTERVIEW`
3. Fill interview details (date, location, etc.)
4. Save → **AUTO** email sent for Round 1 with existing template

#### **Using Enhanced Flow Manager:**
1. Navigate to "Flow Phỏng vấn" in sidebar
2. View all candidates with visual progress bars
3. See 3 rounds with status, interviewers, dates
4. **Actions available:**
   - Click round badges to update status
   - Use "Gửi email vòng X" to resend emails
   - Use "Chuyển vòng X" to advance with notes
   - Filter by department

#### **Round Progression:**
1. After Round 1 interview completed:
   - Click Round 1 badge → Select "PASSED"
   - **AUTO** advances to Round 2
   - **AUTO** assigns Round 2 interviewer from department
   - **AUTO** triggers Round 2 email with new template

2. After Round 2 interview completed:
   - Click Round 2 badge → Select "PASSED"  
   - **AUTO** advances to Round 3
   - **AUTO** triggers Round 3 email with director

3. After Round 3 interview completed:
   - Click Round 3 badge → Select "PASSED"
   - **AUTO** updates application status to "ACCEPT"
   - **AUTO** triggers job offer email

### **For Candidates (Enhanced Experience):**
1. **Round 1**: Receive familiar interview invitation email
2. **Round 2**: Receive congratulatory email with technical focus
3. **Round 3**: Receive final round email with director meeting
4. Each email has appropriate tone and interviewer information

---

## 🔧 CONFIGURATION & CUSTOMIZATION

### **1. Adding New Department:**
```sql
INSERT INTO department_interviewers VALUES 
('NewDept', 1, 'HR Manager', 'HR Manager', 'hr@company.com', 1),
('NewDept', 2, 'Dept Manager', 'Department Manager', 'manager@company.com', 1),
('NewDept', 3, 'Director', 'Department Director', 'director@company.com', 1);
```

### **2. Updating Interviewer:**
```sql
UPDATE department_interviewers 
SET interviewer_name = 'New Name', 
    interviewer_title = 'New Title',
    interviewer_email = 'new@company.com'
WHERE department = 'IT' AND round_number = 2;
```

### **3. Creating Custom Template:**
```sql
INSERT INTO email_templates (
    template_code, 
    template_name, 
    subject_template, 
    body_template, 
    variables
) VALUES (
    'CUSTOM_ROUND_TEMPLATE',
    'Custom Round Template',
    'Custom Subject: {{position}}',
    'Custom body with {{candidateName}} variables...',
    '{"candidateName": "Name", "position": "Position"}'
);
```

### **4. Manual Flow Operations:**
```sql
-- Manually advance round
SELECT advance_interview_to_next_round(
    'application-uuid', 
    'Excellent performance notes'
);

-- Reset email flags to trigger resend
UPDATE applications 
SET email_sent = false, auto_processed = false
WHERE id = 'application-uuid';

-- Check current template selection
SELECT get_interview_template_code_enhanced('application-uuid');
```

---

## ⚠️ TROUBLESHOOTING

### **Issue: Email still using old template**
```sql
-- Debug current round
SELECT interview_flow_metadata FROM candidates WHERE id = 'candidate-uuid';

-- Check flow tracking
SELECT * FROM interview_flow_tracking WHERE application_id = 'app-uuid';

-- Verify template selection
SELECT get_interview_template_code_enhanced('app-uuid');
```

### **Issue: Flow not auto-created**
```sql
-- Check if trigger exists
SELECT * FROM pg_trigger WHERE tgname LIKE '%interview_flow%';

-- Manual flow creation for existing INTERVIEW applications
INSERT INTO interview_flow_tracking (
    application_id, department, position, candidate_name, candidate_email, round1_interviewer
)
SELECT a.id, a.department, a.position, c.full_name, c.email, a.interviewer
FROM applications a
JOIN candidates c ON c.id = a.candidate_id  
WHERE a.status = 'INTERVIEW' 
AND NOT EXISTS (SELECT 1 FROM interview_flow_tracking WHERE application_id = a.id);
```

### **Issue: Advance round not working**
```sql
-- Check department interviewer config
SELECT * FROM department_interviewers WHERE department = 'IT' ORDER BY round_number;

-- Verify function works
SELECT * FROM advance_interview_to_next_round(
    'app-uuid'::uuid, 
    'Test advancement'
);
```

---

## 📈 PERFORMANCE OPTIMIZATIONS

### **Database Indexes (Already Created):**
```sql
-- Core indexes for performance
idx_interview_flow_app_id          -- Fast application lookups
idx_interview_flow_current_round   -- Round filtering
idx_interview_flow_dept           -- Department filtering
idx_dept_interviewers_dept        -- Interviewer lookups
idx_candidates_interview_flow_metadata -- JSONB searches
```

### **Query Performance Tips:**
```sql
-- Use indexes properly
SELECT * FROM interview_flow_summary 
WHERE department = 'IT'           -- Uses department index
AND current_round = 2;            -- Uses round index

-- JSONB queries with GIN index
SELECT * FROM candidates 
WHERE interview_flow_metadata->>'current_round' = '2';
```

---

## 🎉 SUCCESS METRICS

### **✅ For HR Team:**
- **Seamless Experience**: No change to primary workflow
- **Enhanced Control**: Visual flow management with 1-click actions
- **Time Savings**: Auto-progression and email generation
- **Better Tracking**: Comprehensive visibility into all interview stages

### **✅ For Candidates:**
- **Professional Experience**: Appropriate emails for each round
- **Clear Expectations**: Different tone and content per round
- **Proper Recognition**: Congratulatory messages for advancement

### **✅ For System:**
- **100% Backward Compatibility**: Zero risk deployment
- **Extensible Design**: Easy to add more rounds/departments
- **Comprehensive Logging**: Full audit trail and analytics
- **Performance Optimized**: Proper indexing and efficient queries

---

## 📞 SUPPORT & MAINTENANCE

### **Key Files to Monitor:**
- `database_schema_department_based_interviews_enhanced.sql` - Database structure
- `src/components/InterviewFlowManager.tsx` - Flow management UI
- `n8n_department_based_workflow_enhanced.json` - Email automation
- `src/App.tsx` - Routing configuration

### **Regular Maintenance:**
1. **Weekly**: Check email_logs for template usage patterns
2. **Monthly**: Review department interviewer configurations
3. **Quarterly**: Analyze conversion rates and optimize templates

### **Emergency Rollback Plan:**
1. **Database**: All changes are additive - old system still works
2. **N8N**: Switch webhook URL back to original endpoint
3. **Frontend**: Remove `/interview-flow` route, navigation reverts

---

## 🔮 FUTURE ENHANCEMENTS

### **Potential Additions:**
1. **Configurable Round Numbers** - Allow 2-5 rounds per department
2. **Interview Scheduling Integration** - Calendar booking system
3. **Automated Scoring** - Interview feedback and scoring system
4. **Interview Reminder Emails** - Auto reminders before interviews
5. **Candidate Self-Service** - Portal for candidates to track progress
6. **Advanced Analytics** - Dashboards with conversion funnels
7. **Integration with HR Systems** - Sync with external HRMS
8. **Mobile Responsive Flow Manager** - Optimized for tablets/phones

This enhanced system provides a **solid foundation** for future growth while maintaining **complete backward compatibility** with existing workflows. The modular design ensures easy extension and customization based on evolving business needs.