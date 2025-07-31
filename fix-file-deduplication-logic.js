// FIXED: File Deduplication Logic - Proper 2-layer checking
// Replace the "File Deduplication Logic" node code with this

const items = $input.all();
const results = [];

for (const item of items) {
  try {
    const fileInfo = item.json;
    const hasExistingRecord = fileInfo.existing_record || fileInfo.length > 0;
    
    let processingDecision = {
      fileExists: hasExistingRecord,
      shouldProcessFile: !hasExistingRecord,
      shouldCheckCandidate: true, // ALWAYS check candidate even if file exists
      action: 'PROCEED_TO_CANDIDATE_CHECK'
    };
    
    // If file exists in documents table
    if (hasExistingRecord) {
      console.log(`File already in documents table: ${fileInfo.file_name || fileInfo.fileName}`);
      
      // But we still need to check if CANDIDATE exists
      processingDecision = {
        fileExists: true,
        shouldProcessFile: false, // Skip file processing
        shouldCheckCandidate: true, // BUT check candidate
        action: 'CHECK_CANDIDATE_EXISTS',
        message: 'File exists in documents, checking if candidate exists',
        existingFileRecord: fileInfo.existing_record || fileInfo[0]
      };
    } else {
      // File is new - process everything
      console.log(`New file detected: ${fileInfo.file_name || fileInfo.fileName}`);
      
      processingDecision = {
        fileExists: false,
        shouldProcessFile: true,
        shouldCheckCandidate: true,
        action: 'PROCESS_NEW_FILE',
        message: 'New file - will process file and check candidate'
      };
    }
    
    results.push({
      json: {
        ...item.json,
        deduplicationResult: processingDecision,
        // Route decision
        routeAction: processingDecision.action,
        shouldContinue: true, // ALWAYS continue to candidate checking
        fileProcessingComplete: hasExistingRecord
      },
      binary: item.binary
    });
    
    console.log(`File deduplication result: ${processingDecision.action}`);
    
  } catch (error) {
    console.error('File deduplication error:', error);
    
    results.push({
      json: {
        ...item.json,
        deduplicationResult: {
          fileExists: false,
          shouldProcessFile: true,
          shouldCheckCandidate: true,
          action: 'PROCESS_AS_NEW',
          error: error.message
        },
        routeAction: 'PROCESS_AS_NEW',
        shouldContinue: true
      },
      binary: item.binary
    });
  }
}

console.log(`Processed ${results.length} items for file deduplication`);
return results; 