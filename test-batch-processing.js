// ============================================================================
// 🧪 TEST BATCH PROCESSING - API Call Examples
// ============================================================================

// Test 1: Basic batch processing trigger
async function testBatchProcessing() {
  try {
    console.log('🚀 Starting batch processing test...');
    
    const response = await fetch('https://your-n8n-domain.com/webhook/batch-process-files', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        trigger: 'manual_batch',
        timestamp: new Date().toISOString()
      })
    });
    
    const result = await response.json();
    console.log('✅ Batch processing result:', result);
    
    return result;
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    return { error: error.message };
  }
}

// Test 2: Check if files are being filtered correctly
async function checkFileFiltering() {
  console.log('🔍 Testing file filtering logic...');
  
  // This would be integrated in your N8N workflow
  const testFilterLogic = (googleFiles, processedFiles) => {
    const processedFileIds = new Set(processedFiles.map(f => f.file_id));
    
    const results = {
      total: googleFiles.length,
      processed: 0,
      new: 0,
      newFiles: []
    };
    
    googleFiles.forEach(file => {
      if (processedFileIds.has(file.id)) {
        results.processed++;
        console.log('⏭️ SKIP:', file.name);
      } else {
        results.new++;
        results.newFiles.push(file.name);
        console.log('✅ NEW:', file.name);
      }
    });
    
    return results;
  };
  
  // Example data
  const mockGoogleFiles = [
    { id: 'file1', name: 'CV_john_doe.pdf' },
    { id: 'file2', name: 'CV_jane_smith.pdf' },
    { id: 'file3', name: 'CV_new_candidate.pdf' }
  ];
  
  const mockProcessedFiles = [
    { file_id: 'file1' },
    { file_id: 'file2' }
  ];
  
  const result = testFilterLogic(mockGoogleFiles, mockProcessedFiles);
  console.log('📊 Filter test result:', result);
  
  return result;
}

// Test 3: Manual trigger for single file (for debugging)
async function testSingleFile(fileId, fileName) {
  try {
    console.log(`🎯 Testing single file: ${fileName}`);
    
    const response = await fetch('https://your-n8n-domain.com/webhook/test-single-file', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fileId: fileId,
        fileName: fileName,
        testMode: true
      })
    });
    
    const result = await response.json();
    console.log('✅ Single file test result:', result);
    
    return result;
    
  } catch (error) {
    console.error('❌ Single file test failed:', error);
    return { error: error.message };
  }
}

// Test 4: Database connection test
async function testDatabaseConnection() {
  console.log('🗄️ Testing database connection...');
  
  try {
    // This would be your Supabase connection test
    const testQuery = `
      SELECT 
        COUNT(*) as total_documents,
        COUNT(CASE WHEN file_id IS NOT NULL THEN 1 END) as with_file_id,
        MAX(imported_at) as latest_import
      FROM documents;
    `;
    
    console.log('📝 Test query:', testQuery);
    console.log('✅ Database connection test ready');
    
    return {
      status: 'ready',
      query: testQuery,
      message: 'Run this query in your Supabase SQL editor'
    };
    
  } catch (error) {
    console.error('❌ Database test failed:', error);
    return { error: error.message };
  }
}

// Run all tests
async function runAllTests() {
  console.log('🧪 Running comprehensive batch processing tests...\n');
  
  // Test 1: File filtering logic
  console.log('--- Test 1: File Filtering ---');
  await checkFileFiltering();
  
  // Test 2: Database connection
  console.log('\n--- Test 2: Database Connection ---');
  await testDatabaseConnection();
  
  // Test 3: Batch processing (comment out if not ready)
  // console.log('\n--- Test 3: Batch Processing ---');
  // await testBatchProcessing();
  
  console.log('\n✅ All tests completed!');
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    testBatchProcessing,
    checkFileFiltering,
    testSingleFile,
    testDatabaseConnection,
    runAllTests
  };
}

// Auto-run if called directly
if (typeof window === 'undefined' && require.main === module) {
  runAllTests();
}

// ============================================================================
// 📋 CURL COMMANDS FOR TESTING
// ============================================================================

/*
# Test batch processing via curl
curl -X POST https://your-n8n-domain.com/webhook/batch-process-files \
  -H "Content-Type: application/json" \
  -d '{"trigger": "manual_batch", "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)'"}'

# Test single file processing  
curl -X POST https://your-n8n-domain.com/webhook/test-single-file \
  -H "Content-Type: application/json" \
  -d '{"fileId": "your-file-id", "fileName": "test.pdf", "testMode": true}'

# Check workflow status
curl -X GET https://your-n8n-domain.com/api/v1/workflows/YOUR_WORKFLOW_ID \
  -H "Authorization: Bearer YOUR_API_KEY"
*/ 