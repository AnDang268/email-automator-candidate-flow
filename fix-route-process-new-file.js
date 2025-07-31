// FIXED: Route Process New File - Always continue to candidate check
// Replace routing condition with this logic

const items = $input.all();
const results = [];

for (const item of items) {
  try {
    const data = item.json;
    
    // CRITICAL FIX: Always proceed to candidate checking
    // Even if file exists, we need to check candidate
    
    let shouldProceed = true; // Default: always proceed
    let routeReason = 'continue_to_candidate_check';
    
    // Check deduplication result
    const dedupResult = data.deduplicationResult;
    
    if (dedupResult) {
      if (dedupResult.action === 'CHECK_CANDIDATE_EXISTS') {
        shouldProceed = true;
        routeReason = 'file_exists_check_candidate';
      } else if (dedupResult.action === 'PROCESS_NEW_FILE') {
        shouldProceed = true;
        routeReason = 'new_file_process_all';
      } else {
        shouldProceed = true; // Default: continue processing
        routeReason = 'default_continue';
      }
    }
    
    // FORCE CONTINUE: Never stop processing for candidate checks
    if (shouldProceed || data.shouldContinue) {
      results.push({
        json: {
          ...data,
          routingDecision: {
            shouldProceed: true,
            reason: routeReason,
            nextStep: 'candidate_processing'
          },
          proceedToCandidate: true
        },
        binary: item.binary
      });
      
      console.log(`Routing decision: PROCEED - ${routeReason}`);
    } else {
      // This should rarely happen now
      results.push({
        json: {
          ...data,
          routingDecision: {
            shouldProceed: false,
            reason: 'stop_processing',
            nextStep: 'end'
          },
          proceedToCandidate: false
        },
        binary: item.binary
      });
      
      console.log(`Routing decision: STOP - unexpected case`);
    }
    
  } catch (error) {
    console.error('Routing error:', error);
    
    // Error case: still proceed to be safe
    results.push({
      json: {
        ...item.json,
        routingDecision: {
          shouldProceed: true,
          reason: 'error_default_continue',
          error: error.message
        },
        proceedToCandidate: true
      },
      binary: item.binary
    });
  }
}

console.log(`Routed ${results.length} items to candidate processing`);
return results; 