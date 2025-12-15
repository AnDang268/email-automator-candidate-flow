# Employee Import Fix - Command Line Instructions

## Prerequisites
Make sure you have Supabase CLI installed and logged in.

## Step 1: Set your Supabase access token
You need to get your access token from: https://supabase.com/dashboard/account/tokens

Then run:
```powershell
$env:SUPABASE_ACCESS_TOKEN="your-token-here"
```

## Step 2: Link to your project
```powershell
cd 'c:\Users\ancld\.claude-worktrees\email-automator-candidate-flow\quizzical-sutherland'
npx supabase link --project-ref gfsokdunlgahmjdarwaf
```

## Step 3: Push the migration
```powershell
npx supabase db push
```

## Verify
After running, check that the columns were added:
```powershell
npx supabase db diff
```

## Test
Go to https://hrflow.kienthanhtin.com/employees and try importing employees again.
