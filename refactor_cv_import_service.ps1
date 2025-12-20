
$filePath = "d:\Document\SOURCE\email-automator-candidate-flow\src\services\cvImportEmailNotificationService.ts"
$content = Get-Content $filePath -Raw

# 1. Update Imports
$content = $content -replace "import { realEmailService } from './realEmailService';", "import { UnifiedEmailService } from './unifiedEmailService';"
$content = $content -replace "import { enhancedEmailTemplateService } from './enhancedEmailTemplateService';", ""

# 2. Replace realEmailService.sendEmailWithTemplate calls
$oldCall = '(?s)await realEmailService\.sendEmailWithTemplate\(\{\s+to: data\.candidateEmail,\s+templateCode: (''TEMPLATE_[^'']+''),\s+templateData,\s+metadata: \{(.*?)\}\s+\}\);'
$newCall = 'await UnifiedEmailService.sendUnifiedEmail({
      to: data.candidateEmail,
      templateCode: $1,
      templateData,
      metadata: {$2},
      useSignature: true
    });'

$content = [regex]::Replace($content, $oldCall, $newCall)

Set-Content $filePath $content -NoNewline
