# 📊 Evaluation System Design

## 🎯 Design Principles

### 1. **Non-Intrusive Architecture**
```
Main Workflow (Existing)          Evaluation System (Optional)
─────────────────────              ────────────────────────────
Import CV                          ║
  ↓                               ║ [Optional] HR Screening
Create Candidate                   ║    Evaluation
  ↓                               ║
Create Application                 ║ [Optional] Interviewer
  ↓                               ║    Evaluation
Status Change → Email              ║
                                  ║
                           Analytics Layer
```

**Key Characteristics:**
- ✅ **Zero dependency** - Main workflow NEVER checks evaluation data
- ✅ **Parallel execution** - Evaluations run independently
- ✅ **Backward compatible** - Works with or without evaluations
- ✅ **Additive only** - No modifications to existing tables

---

## 📊 Data Model

### **Database Schema**

```sql
candidate_evaluations
├── id (UUID)
├── candidate_id (FK → candidates.id) CASCADE DELETE
├── application_id (FK → applications.id) NULLABLE
│
├── evaluation_stage (enum)
│   ├── screening         -- HR reviews CV
│   ├── interview_r1      -- First interview
│   ├── interview_r2      -- Technical/Manager interview
│   └── final_decision    -- Hire/Reject decision
│
├── evaluation_type (enum)
│   ├── accept   -- Move forward
│   ├── reject   -- Reject candidate
│   ├── hold     -- Put on hold
│   └── forward  -- Forward to another
│
├── Ratings (1-5 scale)
│   ├── overall_rating
│   ├── technical_rating
│   ├── cultural_fit_rating
│   └── communication_rating
│
├── Feedback
│   ├── strengths[] (TEXT array)
│   ├── weaknesses[] (TEXT array)
│   ├── notes (TEXT)
│   └── decision_reason (TEXT)
│
├── Evaluator Info
│   ├── evaluator_id (FK → auth.users)
│   ├── evaluator_name (cached)
│   ├── evaluator_role (hr/interviewer/manager/director)
│   └── evaluator_department (for analytics)
│
├── Offer Details (for final decision)
│   ├── salary_offered
│   └── offer_details (JSONB)
│
└── Metadata
    ├── evaluated_at
    ├── can_reconsider (boolean)
    ├── is_final (boolean)
    ├── created_at
    └── updated_at
```

---

## 🔄 Evaluation Workflow

### **Scenario 1: HR Screening (Optional)**
```
Import CV → View in Talent Pool
              ↓
         [Optional] Click "Đánh giá"
              ↓
         HR Evaluation Dialog
         ├── Rating: ⭐⭐⭐⭐
         ├── Strengths: ["Strong technical", "Good experience"]
         ├── Weaknesses: ["Limited leadership"]
         └── Decision: Accept/Reject
              ↓
         Evaluation saved (parallel to main flow)
              ↓
         HR can still create Application (main flow continues)
```

**Important:**
- ❌ Evaluation does NOT auto-create application
- ❌ Main workflow does NOT require evaluation
- ✅ Evaluation is purely for analytics

### **Scenario 2: Interviewer Evaluation (Optional)**
```
Application Created → Interviewer assigned
                          ↓
                   [Optional] Click "Đánh giá"
                          ↓
                   Interview Evaluation
                   ├── Technical: ⭐⭐⭐⭐⭐
                   ├── Communication: ⭐⭐⭐⭐
                   └── Notes: "Excellent problem-solving..."
                          ↓
                   Evaluation saved (parallel)
                          ↓
                   Status can still be updated independently
```

**Important:**
- ❌ Evaluation does NOT change application status
- ❌ Email automation does NOT depend on evaluation
- ✅ Interviewer can evaluate without affecting workflow

---

## 🛡️ Safety Guarantees

### **1. No Breaking Changes**
```typescript
// Main workflow BEFORE evaluation system
createApplication() {
  // Create application
  // Update status
  // Trigger email
}

// Main workflow AFTER evaluation system (SAME)
createApplication() {
  // Create application
  // Update status
  // Trigger email
  // [Evaluation happens separately, no dependency]
}
```

### **2. Email Automation - Unchanged**
```sql
-- Email trigger logic (UNCHANGED)
CREATE TRIGGER send_email_on_status_change
  AFTER UPDATE OF status ON applications
  FOR EACH ROW
  EXECUTE FUNCTION trigger_email_template();

-- Does NOT check candidate_evaluations table
-- Works with or without evaluations
```

### **3. Import Flow - Unchanged**
```typescript
// CV Import (UNCHANGED)
importCV(file) {
  validatePDF()
  extractData()
  createCandidate()
  uploadToStorage()
  // [Evaluation can be added later, optional]
}
```

---

## 📊 Analytics Functions (Pre-built)

### **1. Recruitment Funnel Analytics**
```sql
SELECT * FROM get_recruitment_funnel_analytics('2025-01-01', '2025-12-31');
```

Returns:
```json
{
  "total_candidates": 150,
  "screening_pass_rate": 62.5,
  "interview_r1_pass_rate": 45.2,
  "interview_r2_pass_rate": 78.3,
  "final_hire_rate": 12.5,
  "avg_time_to_hire_days": 18.5
}
```

**Use Cases:**
- Identify bottlenecks in hiring process
- Optimize interview stages
- Forecast hiring timelines

---

### **2. HR vs Interviewer Performance Comparison**
```sql
SELECT * FROM compare_evaluator_performance(30);
```

Returns:
| evaluator_role | total_evaluations | avg_rating | accept_rate | reject_rate |
|----------------|-------------------|------------|-------------|-------------|
| hr             | 45                | 3.8        | 62.2%       | 25.5%       |
| interviewer    | 28                | 4.1        | 78.5%       | 15.2%       |
| manager        | 15                | 4.3        | 85.0%       | 10.0%       |

**Use Cases:**
- Identify which evaluators are too strict/lenient
- Balance hiring criteria across team
- Training opportunities for HR/interviewers

---

### **3. Rejection Analysis (Why candidates fail)**
```sql
SELECT * FROM get_rejection_analysis(30);
```

Returns:
| rejection_stage | total_rejections | top_weaknesses | avg_rating |
|-----------------|------------------|----------------|------------|
| screening       | 25               | ["Limited experience", "Salary too high"] | 2.8 |
| interview_r1    | 12               | ["Technical gaps", "Communication issues"] | 3.2 |
| interview_r2    | 5                | ["Cultural misfit"] | 3.8 |

**Use Cases:**
- Understand common rejection reasons
- Improve job descriptions to filter earlier
- Identify skill gaps in candidate pool

---

### **4. Candidate Quality by Source**
```sql
SELECT * FROM get_candidate_quality_by_source(90);
```

Returns:
| source     | total_candidates | avg_screening_rating | pass_rate | hire_rate |
|------------|------------------|----------------------|-----------|-----------|
| LinkedIn   | 80               | 3.5                  | 55%       | 8.5%      |
| Indeed     | 45               | 2.9                  | 35%       | 4.2%      |
| Referral   | 25               | 4.2                  | 85%       | 18.0%     |

**Use Cases:**
- Optimize recruitment budget (focus on high-quality sources)
- Identify best-performing channels
- ROI analysis for job boards

---

## 🎨 UI Integration Strategy

### **Phase 1: Minimal UI (Current)**
```
Candidate Card
└── [📊 Đánh giá] button (shows evaluation dialog)
```

**Features:**
- ✅ Button only appears if feature is enabled
- ✅ Feature flag: `ENABLE_EVALUATION_FEATURE = true/false`
- ✅ Easy to disable if issues occur

### **Phase 2: Enhanced UI (Future)**
```
Candidate Card
├── Rating badge: ⭐⭐⭐⭐ (4.0)
├── Latest stage: "Interview R2"
└── [📊 Đánh giá] button

Candidate Detail Modal
├── [Tab: Thông tin]
├── [Tab: 📊 Đánh giá] ← NEW
│   ├── Timeline view of all evaluations
│   ├── HR evaluations
│   ├── Interviewer evaluations
│   └── Summary statistics
└── [Tab: Lịch sử]
```

### **Phase 3: Analytics Dashboard (Future)**
```
HR Dashboard
├── Recruitment Funnel Chart
├── HR Performance Metrics
├── Rejection Analysis
└── Source Quality Comparison
```

---

## 🔒 Security & Access Control

### **RLS Policies**

```sql
-- View all evaluations (for analytics)
POLICY "Users can view all evaluations"
  FOR SELECT TO authenticated USING (true);

-- Create own evaluations
POLICY "Users can create evaluations"
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = evaluator_id);

-- Update own recent evaluations (within 24h, not final)
POLICY "Users can update own evaluations"
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = evaluator_id
    AND evaluated_at > NOW() - INTERVAL '24 hours'
    AND is_final = false
  );

-- No DELETE - evaluations are permanent (audit trail)
```

**Rationale:**
- ✅ Anyone can view evaluations (for transparency)
- ✅ Only evaluator can edit their own
- ✅ Can't edit after 24h (prevent gaming)
- ✅ Can't delete (compliance & audit)

---

## 📈 Future Analytics Capabilities

### **Pre-built for Future Use:**

1. **Predictive Analytics**
   - Use historical evaluation data to predict hire success
   - ML model: screening_rating + interview_ratings → hire_probability

2. **Team Performance**
   - Compare evaluation quality across departments
   - Identify best interviewers

3. **Candidate Pool Analysis**
   - Quality trends over time
   - Seasonal variations in candidate quality

4. **Process Optimization**
   - Identify unnecessary interview rounds
   - Optimize time-to-hire

5. **Bias Detection**
   - Analyze evaluation patterns by evaluator
   - Flag potential discrimination

---

## 🚀 Rollout Plan

### **Step 1: Infrastructure (Completed)**
- ✅ Database migration created
- ✅ Analytics functions built
- ✅ Service layer implemented
- ✅ TypeScript types defined

### **Step 2: Basic UI (Next)**
- [ ] EvaluationDialog component
- [ ] Feature flag implementation
- [ ] Basic button integration

### **Step 3: Testing (Before Production)**
- [ ] Test with evaluations (new flow)
- [ ] Test without evaluations (old flow still works)
- [ ] Verify email automation unaffected
- [ ] Verify import flow unaffected

### **Step 4: Production Rollout**
- [ ] Deploy with feature flag OFF
- [ ] Run migration on production DB
- [ ] Enable for pilot HR team (5 users)
- [ ] Monitor for 1 week
- [ ] Enable for all users

### **Step 5: Enhanced Features**
- [ ] Evaluation history timeline
- [ ] Analytics dashboard
- [ ] Report builder

---

## 🎯 Success Metrics

Track these to measure adoption and value:

1. **Adoption Rate**
   - % of candidates with at least 1 evaluation
   - Target: 30% in month 1, 60% in month 3

2. **Data Quality**
   - Average evaluations per candidate
   - Target: 2+ evaluations per hired candidate

3. **Time Savings**
   - Time to identify top candidates
   - Reduction in interview rounds

4. **Quality Improvement**
   - Hire success rate (using evaluations)
   - Candidate satisfaction scores

---

## 🛠️ Maintenance & Support

### **Troubleshooting**

**Issue: Evaluation button not showing**
```typescript
// Check feature flag
const ENABLE_EVALUATION_FEATURE = true; // Set in config

// Check migration ran
SELECT COUNT(*) FROM candidate_evaluations; // Should not error
```

**Issue: Evaluation save fails**
```typescript
// Check RLS policies
SELECT * FROM pg_policies WHERE tablename = 'candidate_evaluations';

// Check user is authenticated
const { data: { user } } = await supabase.auth.getUser();
console.log(user); // Should not be null
```

**Issue: Analytics queries slow**
```sql
-- Check indexes exist
SELECT * FROM pg_indexes WHERE tablename = 'candidate_evaluations';

-- Rebuild if needed
REINDEX TABLE candidate_evaluations;
```

---

## 📝 Developer Notes

### **Adding New Analytics**

Template for new analytics function:
```sql
CREATE OR REPLACE FUNCTION get_my_custom_analytics(
  p_param1 TYPE,
  p_param2 TYPE DEFAULT default_value
)
RETURNS TABLE(...) AS $$
BEGIN
  RETURN QUERY
  SELECT ...
  FROM candidate_evaluations
  WHERE ...
  GROUP BY ...;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### **Extending Evaluation Fields**

To add new rating criteria:
```sql
-- 1. Add column
ALTER TABLE candidate_evaluations
ADD COLUMN new_rating INTEGER CHECK (new_rating >= 1 AND new_rating <= 5);

-- 2. Update TypeScript types
interface CandidateEvaluation {
  new_rating?: number;
}

-- 3. Update UI
<StarRating label="New Criteria" value={new_rating} onChange={...} />
```

---

## 📄 License & Compliance

- ✅ **GDPR Compliant** - Personal data in evaluations anonymized for analytics
- ✅ **Audit Trail** - All evaluations immutable (no deletes)
- ✅ **Data Retention** - Evaluations retained for 2 years (configurable)
- ✅ **Right to be Forgotten** - CASCADE DELETE when candidate deleted

---

Last Updated: 2025-11-09
Version: 1.0.0
Status: Ready for UI Implementation
