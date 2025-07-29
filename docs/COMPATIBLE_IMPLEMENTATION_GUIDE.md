# 📋 HƯỚNG DẪN TRIỂN KHAI TƯƠNG THÍCH - PHỎNG VẤN NHIỀU VÒNG

## 🎯 TỔNG QUAN

Thiết kế này **TƯƠNG THÍCH HOÀN TOÀN** với luồng hiện tại:
- ✅ **GIỮ NGUYÊN** 4 status chính: `PENDING`, `INTERVIEW`, `ACCEPT`, `REJECT`
- ✅ **KHÔNG thay đổi** UI hiện tại 
- ✅ **KHÔNG thay đổi** `CandidateService` logic
- ✅ **KHÔNG thay đổi** `StatusUpdateDialog` component
- ✅ **CHỈ bổ sung** tính năng phỏng vấn nhiều vòng "ở phía sau"

## 🏗️ KIẾN TRÚC TƯƠNG THÍCH

### 📊 Database Schema
```
candidates (existing)
├── interview_metadata: JSONB (NEW) - track round info
└── (tất cả fields khác giữ nguyên)

applications (existing - KHÔNG thay đổi)
├── status: VARCHAR ('PENDING', 'INTERVIEW', 'ACCEPT', 'REJECT')
└── (tất cả fields khác giữ nguyên)

interview_rounds (NEW TABLE - bổ sung)
├── application_id: UUID
├── round_number: INTEGER (1-3) 
├── round_type: VARCHAR ('SCREENING', 'TECHNICAL', 'FINAL')
├── status: VARCHAR ('PENDING', 'SCHEDULED', 'COMPLETED', 'PASSED', 'FAILED')
└── (chi tiết từng vòng phỏng vấn)
```

### 🔄 Luồng Hoạt Động

#### Hiện tại (GIỮ NGUYÊN):
```
UI → StatusUpdateDialog → CandidateService → Applications Table → Webhook → N8N
```

#### Sau khi nâng cấp (BỔ SUNG):
```
UI → StatusUpdateDialog → CandidateService → Applications Table → Webhook → N8N
                                         ↓
                                   Trigger (Auto) → Interview Rounds Table
                                                 ↓
                                            Candidate Metadata Update
```

## 📝 TRIỂN KHAI

### 1. Database Schema (Tương thích)
```sql
-- Chạy file: database_schema_compatible_minimal.sql
-- ✅ Chỉ ADD thêm, KHÔNG thay đổi existing tables
```

### 2. N8N Workflow (Backward Compatible)
```json
// Sử dụng: n8n_compatible_workflow.json
// ✅ Giữ nguyên 100% logic cũ
// ✅ Chỉ bổ sung logic chọn template dựa trên round
```

### 3. UI Components (KHÔNG thay đổi)
- `StatusUpdateDialog.tsx` - GIỮ NGUYÊN
- `CandidateCard.tsx` - GIỮ NGUYÊN  
- `Dashboard.tsx` - GIỮ NGUYÊN
- Tất cả components khác - GIỮ NGUYÊN

## 🔧 CÁCH SỬ DỤNG

### Hiện tại (Không thay đổi):
1. HR chọn candidate
2. Click "Update Status" 
3. Chọn status = "INTERVIEW"
4. Điền thông tin phỏng vấn
5. Save → Email tự động gửi

### Sau nâng cấp (Tự động):
1. HR làm y chang như cũ
2. **TỰ ĐỘNG**: Hệ thống tạo `interview_rounds` record
3. **TỰ ĐỘNG**: Chọn template phù hợp dựa trên round
4. **TỰ ĐỘNG**: Gửi email với nội dung theo vòng PV

### Quản lý Round (Tùy chọn):
```sql
-- Xem round hiện tại của candidate
SELECT interview_metadata FROM candidates WHERE id = 'candidate-uuid';

-- Advance candidate to next round
SELECT advance_candidate_to_next_round('candidate-uuid');

-- Xem chi tiết rounds
SELECT * FROM candidates_interview_summary WHERE candidate_id = 'candidate-uuid';
```

## 📧 EMAIL TEMPLATES

### Template Selection Logic:
```javascript
if (status === 'INTERVIEW') {
    // BỔ SUNG: Smart template selection
    switch(candidate.interview_metadata.current_round) {
        case 1: return 'TEMPLATE_INTERVIEW_ROUND_1';  // Vòng sơ tuyển
        case 2: return 'TEMPLATE_INTERVIEW_ROUND_2';  // Vòng chuyên môn  
        case 3: return 'TEMPLATE_INTERVIEW_ROUND_3';  // Vòng cuối
        default: return 'TEMPLATE_INTERVIEW_INVITATION'; // Fallback cũ
    }
} else {
    // GIỮ NGUYÊN: Logic template cũ
    return statusToTemplate[status];
}
```

### Templates Available:
- `TEMPLATE_INTERVIEW_ROUND_1` - Thư mời PV vòng 1 (sơ tuyển)
- `TEMPLATE_INTERVIEW_ROUND_2` - Thư mời PV vòng 2 (chuyên môn)
- `TEMPLATE_INTERVIEW_ROUND_3` - Thư mời PV vòng 3 (cuối cùng)
- `TEMPLATE_INTERVIEW_INVITATION` - Template cũ (fallback)
- `TEMPLATE_JOB_OFFER` - Thư mời làm việc (giữ nguyên)
- `TEMPLATE_POLITE_REJECTION` - Thư từ chối (giữ nguyên)

## 🧪 TESTING

### Test Case 1: Luồng cũ vẫn hoạt động
```bash
# 1. Tạo candidate mới qua UI (như cũ)
# 2. Update status = INTERVIEW (như cũ)  
# 3. Verify: Email gửi TEMPLATE_INTERVIEW_ROUND_1 (mới)
```

### Test Case 2: Multi-round progression
```sql
-- 1. Set candidate ở round 2
UPDATE candidates 
SET interview_metadata = '{"current_round": 2}'
WHERE id = 'test-candidate-uuid';

-- 2. Update application status = INTERVIEW
-- 3. Verify: Email gửi TEMPLATE_INTERVIEW_ROUND_2
```

### Test Case 3: Fallback compatibility
```sql
-- 1. Candidate không có interview_metadata
-- 2. Update status = INTERVIEW  
-- 3. Verify: Email gửi TEMPLATE_INTERVIEW_ROUND_1 (default)
```

## 📊 MONITORING

### 1. Kiểm tra Templates được sử dụng:
```sql
SELECT 
    template_used,
    COUNT(*) as usage_count
FROM email_logs 
WHERE template_used LIKE '%ROUND%'
GROUP BY template_used
ORDER BY usage_count DESC;
```

### 2. Track Round Progression:
```sql
SELECT 
    candidate_id,
    current_round,
    completed_rounds,
    all_rounds_completed
FROM candidates_interview_summary
WHERE current_round > 1;
```

### 3. N8N Execution Logs:
- Kiểm tra "Enhanced email generation" logs
- Verify template selection logic
- Monitor round detection accuracy

## 🚀 ROLLOUT STRATEGY

### Phase 1: Database (Zero Downtime)
```sql
-- 1. Chạy schema migration (chỉ ADD columns/tables)
-- 2. Verify triggers hoạt động
-- 3. Test với 1-2 candidates
```

### Phase 2: N8N (Backward Compatible)
```json
// 1. Import workflow mới với tên khác
// 2. Test với webhook riêng
// 3. Switch webhook URL khi confirmed
```

### Phase 3: Production (Seamless)
```
// 1. Deploy N8N workflow
// 2. Update webhook endpoint  
// 3. Monitor execution logs
// 4. Rollback plan: switch back webhook URL
```

## 🔧 TROUBLESHOOTING

### Issue: Template không được chọn đúng
```sql
-- Debug candidate metadata
SELECT id, full_name, interview_metadata FROM candidates WHERE id = 'candidate-uuid';

-- Check template selection function  
SELECT get_interview_template_for_candidate('candidate-uuid');
```

### Issue: Email vẫn dùng template cũ
```javascript
// Check N8N logs: "Enhanced email generation"
// Verify currentRound variable
// Check template_code output
```

### Issue: Interview rounds không tự tạo
```sql
-- Check trigger function
SELECT * FROM pg_trigger WHERE tgname = 'trigger_auto_create_interview_round';

-- Manual trigger
SELECT auto_create_interview_round();
```

## 📋 CHECKLIST TRIỂN KHAI

### ✅ Pre-deployment:
- [ ] Backup database
- [ ] Test schema on staging
- [ ] Verify N8N workflow
- [ ] Test email templates

### ✅ Deployment:
- [ ] Run `database_schema_compatible_minimal.sql`
- [ ] Import `n8n_compatible_workflow.json`
- [ ] Update webhook URL
- [ ] Test với 1 candidate

### ✅ Post-deployment:
- [ ] Monitor email logs
- [ ] Check template usage
- [ ] Verify round progression
- [ ] Document any issues

## 🎯 KẾT QUẢ MONG MUỐN

### Cho HR (Transparent):
- ✅ Không thay đổi cách làm việc
- ✅ UI/UX giống y chang
- ✅ Email content phong phú hơn

### Cho Candidates (Better Experience):
- ✅ Email phù hợp với từng vòng PV
- ✅ Thông tin rõ ràng hơn
- ✅ Cảm giác professional hơn

### Cho System (Enhanced):
- ✅ Backward compatibility 100%
- ✅ Round tracking automatic
- ✅ Easy to extend later
- ✅ Zero breaking changes

---

*Thiết kế này đảm bảo **ZERO RISK** cho luồng hiện tại while adding powerful multi-round interview capabilities.*