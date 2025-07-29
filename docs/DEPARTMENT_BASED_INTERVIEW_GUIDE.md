# 🎯 HƯỚNG DẪN HỆ THỐNG PHỎNG VẤN THEO DEPARTMENT

## 📋 TỔNG QUAN

Hệ thống phỏng vấn nhiều vòng theo department với những đặc điểm:

### ✅ **TẬN DỤNG HOÀN TOÀN:**
- **Template INTERVIEW hiện tại** làm template cho vòng 1
- **Status INTERVIEW hiện tại** - không thay đổi luồng
- **Bảng candidates** - thêm metadata JSONB
- **Code hiện tại** - zero breaking changes

### ✅ **BỔ SUNG THÔNG MINH:**
- Template riêng cho vòng 2, 3 với người PV khác nhau
- Màn hình flow quản lý và chuyển vòng
- Cấu hình người PV theo department
- Tự động gửi email phù hợp với vòng

## 🏗️ KIẾN TRÚC HỆ THỐNG

### 📊 Database Design

```sql
-- Tận dụng existing tables
applications (existing) ─── candidates (existing + interview_flow_metadata JSONB)
                      ↓
-- Bổ sung new tables      
interview_flow_tracking ─── department_interviewers
```

### 🔄 Luồng Hoạt Động

#### **Hiện tại (Không đổi):**
```
HR → StatusUpdateDialog → CandidateService → Applications → N8N → Email
```

#### **Sau khi nâng cấp (Tự động):**
```
HR → StatusUpdateDialog → CandidateService → Applications → N8N → Email
                                        ↓
                               Trigger Auto Flow
                                        ↓
                        interview_flow_tracking + candidate metadata
                                        ↓
                          Smart Template Selection by Round
```

## 📧 EMAIL TEMPLATES

### Template Strategy:
- **Vòng 1**: `TEMPLATE_INTERVIEW_INVITATION` (✅ **TẬN DỤNG** template hiện tại)
- **Vòng 2**: `TEMPLATE_INTERVIEW_ROUND_2` (🆕 Template mới - chúc mừng + chuyên môn)
- **Vòng 3**: `TEMPLATE_INTERVIEW_ROUND_3` (🆕 Template mới - BGĐ + cuối cùng)

### Variables Enhancement:
```javascript
// Existing variables (giữ nguyên)
candidateName, candidateTitle, position, interviewDate, interviewLocation...

// New variables (department-based)
interviewer: "Tự động từ department_interviewers table"
interviewerTitle: "Dựa trên round + department"
department: "IT, Sales, Marketing, Finance..."
currentRound: 1, 2, 3
```

### Department-based Interviewer Mapping:
```
IT Department:
- Round 1: HR Manager
- Round 2: Technical Lead  
- Round 3: IT Director

Sales Department:
- Round 1: HR Manager
- Round 2: Sales Manager
- Round 3: Sales Director

Marketing Department:
- Round 1: HR Manager  
- Round 2: Marketing Manager
- Round 3: Marketing Director

Finance Department:
- Round 1: HR Manager
- Round 2: Finance Manager  
- Round 3: Finance Director
```

## 🎛️ MÀNG HÌNH FLOW MANAGER

### Features:
- **Visual Progress**: Progress bar cho từng candidate
- **Round Details**: Hiển thị 3 vòng với status, người PV, ngày PV
- **Quick Actions**: 
  - Gửi email cho vòng hiện tại
  - Chuyển sang vòng tiếp theo
  - Cấu hình người PV tiếp theo
- **Department Filter**: Lọc theo phòng ban
- **Real-time Status**: Cập nhật tức thì

### UI Components:
```typescript
// Main component
<InterviewFlowManager />

// Key features
- Card layout cho từng candidate
- Progress bar visual
- Badge status với màu sắc
- Dialog chuyển vòng  
- Select người PV tiếp theo
- Textarea ghi chú
```

## 📝 TRIỂN KHAI

### 1. Database Schema
```bash
# Chạy file SQL
psql -d your_database -f database_schema_department_based_interviews.sql
```

**Tạo tables:**
- `department_interviewers` - Cấu hình người PV theo department
- `interview_flow_tracking` - Track chi tiết từng vòng
- `candidates.interview_flow_metadata` - JSONB metadata

**Sample data có sẵn:**
- 4 departments: IT, Sales, Marketing, Finance  
- 3 rounds mỗi department với người PV khác nhau

### 2. N8N Workflow
```bash
# Import workflow
n8n import:workflow n8n_department_based_workflow.json
```

**Key features:**
- ✅ **100% backward compatible** với logic cũ
- ✅ **Enhanced template selection** dựa trên round
- ✅ **Department-aware** processing
- ✅ **Smart interviewer assignment**

### 3. Frontend Component
```typescript
// Add to your React app
import InterviewFlowManager from '@/components/InterviewFlowManager';

// Add route
<Route path="/interview-flow" component={InterviewFlowManager} />
```

## 🔧 CÁCH SỬ DỤNG

### **HR Workflow (Không thay đổi):**

#### Lần đầu:
1. HR tạo candidate như bình thường
2. Update status = `INTERVIEW` 
3. Điền thông tin phỏng vấn
4. Save → **TỰ ĐỘNG** gửi email vòng 1 với template hiện tại

#### Sau vòng 1 (Sử dụng Flow Manager):
1. Vào màn hình "Quản lý Flow Phỏng vấn"
2. Thấy candidate với progress bar, status 3 vòng
3. Click "Chuyển vòng 2":
   - Chọn người PV tiếp theo (tự động suggest)
   - Nhập ghi chú vòng 1
   - Xác nhận
4. **TỰ ĐỘNG** gửi email vòng 2 với template mới

#### Sau vòng 2:
1. Click "Chuyển vòng 3"
2. **TỰ ĐỘNG** gửi email vòng 3 với BGĐ

### **API Usage:**

#### Chuyển vòng thủ công:
```sql
SELECT advance_interview_to_next_round(
    'application-uuid',
    'Candidate performed excellently in round 1'
);
```

#### Gửi email lại:
```sql
-- Reset email flags để trigger lại
UPDATE applications 
SET email_sent = false, auto_processed = false
WHERE id = 'application-uuid';
```

#### Cấu hình người PV:
```sql
INSERT INTO department_interviewers 
(department, round_number, interviewer_name, interviewer_title)
VALUES ('IT', 2, 'New Tech Lead', 'Senior Technical Lead');
```

## 📊 MONITORING & ANALYTICS

### 1. Flow Progress Tracking:
```sql
-- Xem tổng quan flow
SELECT * FROM interview_flow_summary;

-- Stats theo department
SELECT 
    department,
    COUNT(*) as total_candidates,
    AVG(rounds_passed) as avg_rounds_passed,
    COUNT(*) FILTER (WHERE current_round = 3) as final_round_count
FROM interview_flow_summary 
GROUP BY department;
```

### 2. Email Template Usage:
```sql
-- Templates được sử dụng nhiều nhất
SELECT 
    template_used,
    COUNT(*) as usage_count,
    metadata->>'department' as department
FROM email_logs 
WHERE sent_at >= NOW() - INTERVAL '30 days'
GROUP BY template_used, metadata->>'department'
ORDER BY usage_count DESC;
```

### 3. Department Performance:
```sql
-- Thời gian trung bình hoàn thành flow theo department
SELECT 
    department,
    AVG(
        EXTRACT(EPOCH FROM (flow_updated_at - flow_created_at)) / 86400
    ) as avg_days_to_complete
FROM interview_flow_summary 
WHERE flow_status = 'COMPLETED'
GROUP BY department;
```

## 🧪 TESTING

### Test Case 1: Luồng cũ vẫn hoạt động
```bash
# 1. Tạo candidate mới với department = 'IT'
# 2. Update status = 'INTERVIEW' (như cũ)
# 3. Verify: 
#    - Email gửi với TEMPLATE_INTERVIEW_INVITATION
#    - Flow tracking record được tạo
#    - Candidate metadata được cập nhật
```

### Test Case 2: Chuyển vòng tự động
```sql
-- 1. Setup candidate ở vòng 1
INSERT INTO interview_flow_tracking (...);

-- 2. Advance to round 2
SELECT advance_interview_to_next_round('app-uuid', 'Great performance');

-- 3. Verify:
#    - Round 2 record tạo với interviewer đúng department
#    - Email trigger với TEMPLATE_INTERVIEW_ROUND_2
#    - Candidate metadata updated
```

### Test Case 3: Department-based interviewer
```sql
-- 1. Cấu hình interviewer cho IT department
INSERT INTO department_interviewers VALUES 
('IT', 2, 'Custom Tech Lead', 'Custom Title', 'tech@company.com');

-- 2. Advance IT candidate to round 2
-- 3. Verify: Email có interviewer = 'Custom Tech Lead'
```

## 🚀 ROLLOUT PLAN

### Phase 1: Database (Zero Risk)
- ✅ Run schema migration (chỉ ADD, không ALTER)
- ✅ Verify triggers hoạt động
- ✅ Test với 1-2 candidates

### Phase 2: N8N (Backward Compatible)  
- ✅ Import workflow với tên mới
- ✅ Test thoroughly với webhook riêng
- ✅ Switch webhook URL khi confident

### Phase 3: Frontend (Optional)
- ✅ Deploy InterviewFlowManager component
- ✅ Add navigation menu item
- ✅ Train HR team sử dụng

### Phase 4: Full Production
- ✅ Monitor email logs  
- ✅ Check template usage statistics
- ✅ Gather HR feedback

## 🔧 CONFIGURATION

### 1. Thêm Department mới:
```sql
INSERT INTO department_interviewers VALUES 
('NewDept', 1, 'HR Manager', 'HR Manager', 'hr@company.com'),
('NewDept', 2, 'Dept Manager', 'Department Manager', 'manager@company.com'),
('NewDept', 3, 'Director', 'Department Director', 'director@company.com');
```

### 2. Cập nhật người PV:
```sql
UPDATE department_interviewers 
SET interviewer_name = 'New Name', interviewer_title = 'New Title'
WHERE department = 'IT' AND round_number = 2;
```

### 3. Tạo template mới:
```sql
INSERT INTO email_templates (template_code, template_name, subject_template, body_template, variables) 
VALUES ('CUSTOM_TEMPLATE', 'Custom Template', 'Subject...', 'Body...', '{}');
```

## ⚠️ TROUBLESHOOTING

### Issue: Email vẫn dùng template cũ
```sql
-- Debug current round
SELECT interview_flow_metadata FROM candidates WHERE id = 'candidate-uuid';

-- Check template selection
SELECT get_interview_template_code_enhanced('application-uuid');
```

### Issue: Flow tracking không tạo
```sql
-- Verify trigger exists
SELECT * FROM pg_trigger WHERE tgname LIKE '%interview_flow%';

-- Manual flow creation
SELECT auto_create_interview_flow();
```

### Issue: Advance round không hoạt động  
```sql
-- Check flow record
SELECT * FROM interview_flow_tracking WHERE application_id = 'app-uuid';

-- Check department interviewer config
SELECT * FROM department_interviewers WHERE department = 'IT';
```

## 📈 PERFORMANCE

### Indexes đã tạo:
- `idx_candidates_interview_flow_metadata` (GIN on JSONB)
- `idx_interview_flow_app_id` 
- `idx_dept_interviewers_dept`
- `idx_dept_interviewers_unique`

### Query Performance:
- View `interview_flow_summary` đã optimize với proper JOINs
- Functions sử dụng proper indexing
- JSONB queries efficient với GIN index

## 🎯 KẾT QUẢ MONG MUỐN

### ✅ **Cho HR (Seamless Experience):**
- Không thay đổi cách làm việc hiện tại
- Thêm màn hình flow manager chuyên nghiệp
- Tự động hóa việc chuyển vòng và gửi email

### ✅ **Cho Candidates (Better Experience):**
- Email phù hợp với từng vòng phỏng vấn
- Thông tin người phỏng vấn rõ ràng theo chức danh
- Cảm giác được quan tâm và chuyên nghiệp

### ✅ **Cho System (Future-Ready):**
- **100% backward compatible**
- Easy to extend thêm rounds/departments
- Comprehensive tracking và analytics
- **Zero risk deployment**

---

## 📞 SUPPORT

Nếu có vấn đề trong quá trình triển khai:

1. **Check logs:** N8N execution logs + Supabase logs
2. **Verify data:** Database queries trong troubleshooting section
3. **Rollback plan:** Switch back webhook URL hoặc disable triggers
4. **Documentation:** Tất cả functions/views đều có comments

*Hệ thống này đảm bảo **ZERO RISK** cho production hiện tại while providing powerful multi-round interview capabilities theo department.*