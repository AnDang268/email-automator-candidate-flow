
$filePath = "d:\Document\SOURCE\email-automator-candidate-flow\src\services\intelligentUpdateService.ts"
$content = Get-Content $filePath -Raw

# 1. Update Imports
$content = $content -replace '// import { UnifiedEmailService } from "./unifiedEmailService"; // Unused import', 'import { UnifiedEmailService } from "./unifiedEmailService";'

# 2. Replace RealEmailService.sendCandidateNotificationEmail calls
# First call in sendEmailWithTemplate
$oldCall1 = '(?s)const emailResult = await RealEmailService\.sendCandidateNotificationEmail\(\s+candidateData\.email,\s+candidateData\.full_name,\s+subject,\s+emailContent,\s+templateCode\s+\);'
$newCall1 = 'const emailResult = await UnifiedEmailService.sendUnifiedEmail({
        to: candidateData.email,
        subject: subject,
        content: emailContent,
        templateCode: templateCode,
        useSignature: true
      });'

$content = [regex]::Replace($content, $oldCall1, $newCall1)

# Second call in sendStatusEmail
$oldCall2 = '(?s)const emailResult = await RealEmailService\.sendCandidateNotificationEmail\(\s+candidateData\.email,\s+candidateData\.full_name,\s+subject,\s+emailContent,\s+templateCode\s+\);'
# Note: The regex is the same, so Replace will handle both if they match exactly.
# But let's be safe and use a more general match if needed.

# Third call (if any) - there was one in Step 1 of intelligentUpdate but it was inside a `if (false)` block.
# I'll just replace all occurrences.

Set-Content $filePath $content -NoNewline
