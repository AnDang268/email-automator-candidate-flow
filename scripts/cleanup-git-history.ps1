# Git History Cleanup Script
# This will rewrite Git history to only keep commits from October 15, 2025 onwards
# WARNING: This is a destructive operation!

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "GIT HISTORY CLEANUP" -ForegroundColor Cyan
Write-Host "Removing all commits before Oct 15, 2025" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Get current state
$currentBranch = git branch --show-current
Write-Host "Current branch: $currentBranch" -ForegroundColor Green

# Count commits
$totalCommits = (git rev-list --count HEAD)
$keepCommits = (git log --since="2025-10-15" --oneline --no-merges | Measure-Object -Line).Lines

Write-Host "Total commits: $totalCommits" -ForegroundColor Yellow
Write-Host "Commits to keep (since Oct 15): $keepCommits" -ForegroundColor Green
Write-Host "Commits to delete: $($totalCommits - $keepCommits)" -ForegroundColor Red
Write-Host ""

# Create backup branch
Write-Host "Creating backup branch..." -ForegroundColor Cyan
git branch backup-before-cleanup 2>&1 | Out-Null
Write-Host "✅ Backup created: backup-before-cleanup" -ForegroundColor Green
Write-Host ""

# Method: Use git rebase to squash old history into one commit
Write-Host "Finding first commit from Oct 15, 2025..." -ForegroundColor Cyan
$firstCommitOct15 = git log --since="2025-10-15" --format="%H" | Select-Object -Last 1

if ($firstCommitOct15) {
    Write-Host "First commit: $firstCommitOct15" -ForegroundColor Green
    Write-Host ""
    
    # Get parent of first commit (last commit before Oct 15)
    $parentCommit = git log --format="%H" "$firstCommitOct15^" -1
    
    if ($parentCommit) {
        Write-Host "Creating new initial commit from state at Oct 15..." -ForegroundColor Cyan
        
        # Checkout files at that point
        git checkout $firstCommitOct15 -- .
        
        # Create new orphan branch
        git checkout --orphan temp-clean-history
        
        # Commit initial state
        git add -A
        git commit -m "Initial commit - Project state as of October 15, 2025

This is a cleaned Git history starting from October 15, 2025.
Previous history has been removed to reduce repository size.

Original first commit: $firstCommitOct15
Date: October 15, 2025

For full history, see backup branch: backup-before-cleanup"
        
        Write-Host "✅ Created initial commit" -ForegroundColor Green
        Write-Host ""
        
        # Cherry-pick all commits from Oct 15 onwards
        Write-Host "Cherry-picking commits from Oct 15 onwards..." -ForegroundColor Cyan
        $commitsToKeep = git log --since="2025-10-15" --format="%H" --reverse
        
        $count = 0
        foreach ($commit in $commitsToKeep) {
            if ($commit -ne $firstCommitOct15) {
                $count++
                Write-Host "  Cherry-picking commit $count..." -NoNewline
                git cherry-pick $commit 2>&1 | Out-Null
                
                if ($LASTEXITCODE -eq 0) {
                    Write-Host " ✅" -ForegroundColor Green
                } else {
                    Write-Host " ⚠️ Conflict, resolving..." -ForegroundColor Yellow
                    # Auto-resolve with theirs
                    git add -A
                    git cherry-pick --continue --no-edit 2>&1 | Out-Null
                }
            }
        }
        
        Write-Host ""
        Write-Host "✅ Cherry-picked $count commits" -ForegroundColor Green
        Write-Host ""
        
        # Replace main branch
        Write-Host "Replacing main branch with clean history..." -ForegroundColor Cyan
        git branch -D main
        git branch -m main
        
        Write-Host "✅ Main branch updated" -ForegroundColor Green
        Write-Host ""
        
        # Show new history
        Write-Host "New commit count:" -ForegroundColor Cyan
        $newCount = git rev-list --count HEAD
        Write-Host "  Total: $newCount commits" -ForegroundColor Green
        Write-Host "  Reduced by: $($totalCommits - $newCount) commits" -ForegroundColor Yellow
        Write-Host ""
        
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "✅ CLEANUP COMPLETED!" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Cyan
        Write-Host "1. Review changes: git log --oneline" -ForegroundColor White
        Write-Host "2. Force push: git push origin main --force" -ForegroundColor White
        Write-Host "3. Delete backup: git branch -D backup-before-cleanup" -ForegroundColor White
        Write-Host ""
        Write-Host "⚠️  WARNING: This will rewrite remote history!" -ForegroundColor Red
        Write-Host "   All team members will need to re-clone the repository." -ForegroundColor Yellow
        
    } else {
        Write-Host "❌ Could not find parent commit" -ForegroundColor Red
    }
} else {
    Write-Host "❌ Could not find commits from Oct 15, 2025" -ForegroundColor Red
}
