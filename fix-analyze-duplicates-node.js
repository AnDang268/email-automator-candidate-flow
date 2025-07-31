// FIXED: Analyze Duplicates Node - Handle node references safely
// Replace the code in "Analyze Duplicates" node with this

const items = $input.all();
const results = [];

for (const item of items) {
  try {
    // SAFE: Get data from current item instead of referencing other nodes
    const emailData = item.json;
    const phoneData = item.json;
    
    // Extract candidate info safely
    const candidateInfo = {
      email: emailData.email || emailData.extractedEmail || null,
      phone: phoneData.phone || phoneData.extractedPhone || null,
      full_name: emailData.full_name || emailData.name || null,
      file_id: emailData.file_id || emailData.fileId || emailData.id || null
    };
    
    // Determine duplicate status
    let duplicateStatus = 'new_candidate';
    let action = 'create_new';
    
    // Check for email duplicate
    const hasEmailDuplicate = emailData.emailDuplicateCount > 0 || emailData.email_exists;
    
    // Check for phone duplicate  
    const hasPhoneDuplicate = phoneData.phoneDuplicateCount > 0 || phoneData.phone_exists;
    
    // Analyze duplicate scenario
    if (hasEmailDuplicate && hasPhoneDuplicate) {
      duplicateStatus = 'complete_duplicate';
      action = 'skip_processing';
    } else if (hasEmailDuplicate || hasPhoneDuplicate) {
      duplicateStatus = 'partial_duplicate';
      action = 'check_profile_exists';
    } else {
      duplicateStatus = 'new_candidate';
      action = 'create_new';
    }
    
    // Build result safely
    const result = {
      json: {
        ...item.json,
        // Analysis results
        duplicateAnalysis: {
          status: duplicateStatus,
          action: action,
          hasEmailDuplicate: hasEmailDuplicate,
          hasPhoneDuplicate: hasPhoneDuplicate,
          candidateInfo: candidateInfo
        },
        // Route decision
        routeDecision: action,
        processingAction: action
      }
    };
    
    // Add binary data if exists
    if (item.binary) {
      result.binary = item.binary;
    }
    
    results.push(result);
    
    console.log(`Analyzed duplicates for: ${candidateInfo.email || candidateInfo.phone || 'unknown'} - Status: ${duplicateStatus}`);
    
  } catch (error) {
    console.error('Duplicate analysis error:', error);
    
    // Safe error handling
    results.push({
      json: {
        ...item.json,
        duplicateAnalysis: {
          status: 'analysis_error',
          action: 'manual_review',
          error: error.message
        },
        routeDecision: 'manual_review',
        processingAction: 'manual_review'
      },
      binary: item.binary || null
    });
  }
}

console.log(`Processed ${results.length} items for duplicate analysis`);
return results; 