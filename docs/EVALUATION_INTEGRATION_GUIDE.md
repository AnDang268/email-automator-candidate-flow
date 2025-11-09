# 📊 Evaluation System - Integration Guide

## ✅ Phase 1 Complete: UI Component Created

File: `src/components/CandidateEvaluationDialog.tsx`

---

## 🚀 Phase 2: Integration into Dashboard

### Step 1: Import the Dialog

Add to `src/pages/Dashboard.tsx`:

```typescript
import { CandidateEvaluationDialog } from "@/components/CandidateEvaluationDialog";
import { Award } from "lucide-react"; // Add Award icon for evaluation button
```

### Step 2: Add State for Evaluation Dialog

Add after other dialog states (around line 60):

```typescript
// Evaluation dialog state
const [evaluationCandidate, setEvaluationCandidate] = useState<CandidateWithApplication | null>(null);
const [showEvaluationDialog, setShowEvaluationDialog] = useState(false);
```

### Step 3: Add Evaluation Button to Actions

In `renderCandidateItem` function, add evaluation button after the "Email" button (around line 394):

```typescript
<Button
  size="sm"
  variant="outline"
  onClick={() => {
    setEvaluationCandidate(candidate);
    setShowEvaluationDialog(true);
  }}
  title="Đánh giá ứng viên"
  className="text-purple-600 hover:text-purple-800"
>
  <Award className="h-4 w-4 mr-1" />
  Đánh giá
</Button>
```

### Step 4: Add Dialog Component

Add before closing tag of Dashboard component (around line 800):

```typescript
{/* Evaluation Dialog */}
{evaluationCandidate && (
  <CandidateEvaluationDialog
    open={showEvaluationDialog}
    onOpenChange={setShowEvaluationDialog}
    candidateId={evaluationCandidate.id}
    candidateName={evaluationCandidate.full_name}
    applicationId={evaluationCandidate.application?.id || null}
    defaultStage={
      evaluationCandidate.application?.status === 'INTERVIEW'
        ? 'interview_r1'
        : 'screening'
    }
  />
)}
```

---

## 🧪 Testing Checklist

After integration, test:

- [ ] Button "Đánh giá" appears on each candidate card
- [ ] Clicking button opens evaluation dialog
- [ ] All form fields work correctly
- [ ] Star ratings can be changed
- [ ] Form submits successfully
- [ ] Toast notification shows "Đánh giá đã lưu"
- [ ] Data saved to `candidate_evaluations` table
- [ ] RLS policies work (only evaluator can create)
- [ ] Dialog closes after successful save

---

## 🔒 Security Verification

Check in Supabase:

```sql
-- Verify RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename = 'candidate_evaluations';

-- Check evaluations are saving correctly
SELECT
  id,
  candidate_id,
  evaluation_stage,
  evaluation_type,
  overall_rating,
  evaluator_name,
  created_at
FROM candidate_evaluations
ORDER BY created_at DESC
LIMIT 10;

-- Verify RLS policies exist
SELECT *
FROM pg_policies
WHERE tablename = 'candidate_evaluations';
```

---

## 📊 Feature Flag (Optional)

To enable/disable evaluation feature:

```typescript
// Add to src/config/features.ts
export const FEATURES = {
  EVALUATION_SYSTEM: true, // Set to false to disable
};

// In Dashboard.tsx, conditionally show button:
{FEATURES.EVALUATION_SYSTEM && (
  <Button ...>Đánh giá</Button>
)}
```

---

## 🎯 Success Metrics

After deployment, monitor:

1. **Adoption Rate**: % of candidates with evaluations
2. **Usage Frequency**: Evaluations per user per day
3. **Completion Rate**: % of evaluations with all fields filled
4. **Data Quality**: Average rating distribution

Query for metrics:

```sql
-- Adoption rate
SELECT
  COUNT(DISTINCT candidate_id) * 100.0 / (SELECT COUNT(*) FROM candidates) as adoption_rate
FROM candidate_evaluations;

-- Usage by evaluator
SELECT
  evaluator_name,
  COUNT(*) as total_evaluations,
  AVG(overall_rating) as avg_rating
FROM candidate_evaluations
GROUP BY evaluator_name
ORDER BY total_evaluations DESC;
```

---

## 🐛 Troubleshooting

### Issue: Button not appearing

**Check:**
1. Import statement correct?
2. State variables added?
3. Component rendered in JSX?

### Issue: Save fails

**Check:**
1. User is authenticated? (`supabase.auth.getUser()`)
2. RLS policies enabled?
3. Migration ran on database?

### Issue: Permission denied

**Check:**
```sql
-- Grant necessary permissions
GRANT ALL ON candidate_evaluations TO authenticated;
```

---

## 📚 Related Documentation

- [EVALUATION_SYSTEM_DESIGN.md](./EVALUATION_SYSTEM_DESIGN.md) - Full system design
- Migration: `supabase/migrations/20251109000001_create_candidate_evaluations_table.sql`
- Component: `src/components/CandidateEvaluationDialog.tsx`

---

Last Updated: 2025-11-09
Status: Ready for Integration
Next Phase: Analytics Dashboard
