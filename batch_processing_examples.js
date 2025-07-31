// ============================================================================
// BATCH PROCESSING API EXAMPLES
// ============================================================================
// Examples of how to use the new batch processing functionality

// Example 1: Simple batch processing call
async function runBatchProcessing() {
    try {
        const response = await fetch('https://your-n8n-instance.com/webhook/batch-process-files', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                trigger: 'manual_batch',
                timestamp: new Date().toISOString()
            })
        });

        const result = await response.json();
        console.log('Batch processing result:', result);
        
        if (result.action === 'NO_NEW_FILES') {
            console.log('✅ All files already processed');
        } else {
            console.log(`✅ Processed ${result.batch_info?.files_processed || 0} files`);
        }
        
        return result;
    } catch (error) {
        console.error('❌ Batch processing failed:', error);
        throw error;
    }
}

// Example 2: Scheduled batch processing with cron
async function scheduledBatchProcessing() {
    // This could be run via cron job every hour
    console.log('🕒 Starting scheduled batch processing...');
    
    try {
        const result = await runBatchProcessing();
        
        // Log results for monitoring
        console.log(`📊 Batch Summary:
            - Action: ${result.action || 'PROCESSING'}
            - Files processed: ${result.batch_info?.files_processed || 0}
            - Total in drive: ${result.statistics?.total_files_in_drive || 'N/A'}
            - Already processed: ${result.statistics?.already_processed || 'N/A'}
        `);
        
        return result;
    } catch (error) {
        console.error('❌ Scheduled batch failed:', error);
        // Could send notification here
        return { success: false, error: error.message };
    }
}

// Example 3: Batch processing with retry logic
async function batchProcessingWithRetry(maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            console.log(`🔄 Batch processing attempt ${attempt}/${maxRetries}`);
            
            const result = await runBatchProcessing();
            
            if (result.success) {
                console.log('✅ Batch processing successful');
                return result;
            } else {
                throw new Error(result.message || 'Batch processing failed');
            }
        } catch (error) {
            console.log(`❌ Attempt ${attempt} failed:`, error.message);
            
            if (attempt === maxRetries) {
                console.log('❌ All retry attempts exhausted');
                throw error;
            }
            
            // Wait before retry (exponential backoff)
            const delay = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
            console.log(`⏳ Waiting ${delay}ms before retry...`);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}

// Example 4: Monitor batch processing progress
async function monitorBatchProgress(intervalSeconds = 30) {
    console.log('📊 Starting batch monitoring...');
    
    const startTime = Date.now();
    let lastFileCount = 0;
    
    const monitor = setInterval(async () => {
        try {
            // Get current stats from database (you'd need to implement this endpoint)
            const stats = await fetch('https://your-n8n-instance.com/webhook/get-batch-stats')
                .then(r => r.json());
            
            const currentFileCount = stats.today_processed || 0;
            const newFiles = currentFileCount - lastFileCount;
            
            console.log(`📈 Progress Update:
                - Files processed today: ${currentFileCount}
                - New since last check: ${newFiles}
                - Runtime: ${Math.round((Date.now() - startTime) / 1000)}s
            `);
            
            lastFileCount = currentFileCount;
            
            // Stop monitoring if no progress for 5 minutes
            if (newFiles === 0 && Date.now() - startTime > 5 * 60 * 1000) {
                console.log('⏹️ No progress detected, stopping monitor');
                clearInterval(monitor);
            }
        } catch (error) {
            console.error('❌ Monitor error:', error);
        }
    }, intervalSeconds * 1000);
    
    // Stop monitoring after 30 minutes max
    setTimeout(() => {
        clearInterval(monitor);
        console.log('⏹️ Monitor timeout reached');
    }, 30 * 60 * 1000);
}

// Example 5: Batch processing with file filtering
async function batchProcessingWithFilters(options = {}) {
    const {
        maxFiles = 10,
        filePattern = '*.pdf',
        minFileSize = 1024, // 1KB
        maxFileSize = 50 * 1024 * 1024 // 50MB
    } = options;
    
    try {
        const response = await fetch('https://your-n8n-instance.com/webhook/batch-process-files', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                trigger: 'filtered_batch',
                filters: {
                    maxFiles,
                    filePattern,
                    minFileSize,
                    maxFileSize
                },
                timestamp: new Date().toISOString()
            })
        });

        const result = await response.json();
        console.log('Filtered batch result:', result);
        return result;
    } catch (error) {
        console.error('❌ Filtered batch failed:', error);
        throw error;
    }
}

// Example 6: Node.js script for batch processing
#!/usr/bin/env node
async function main() {
    const args = process.argv.slice(2);
    const command = args[0] || 'run';
    
    console.log('🚀 Batch Processing CLI');
    console.log('Command:', command);
    
    switch (command) {
        case 'run':
            await runBatchProcessing();
            break;
            
        case 'schedule':
            await scheduledBatchProcessing();
            break;
            
        case 'retry':
            await batchProcessingWithRetry();
            break;
            
        case 'monitor':
            await monitorBatchProgress();
            break;
            
        case 'filter':
            await batchProcessingWithFilters({
                maxFiles: parseInt(args[1]) || 10
            });
            break;
            
        default:
            console.log(`
Usage: node batch_processing_examples.js <command>

Commands:
  run      - Run batch processing once
  schedule - Run with logging for scheduled execution  
  retry    - Run with retry logic
  monitor  - Monitor batch processing progress
  filter   - Run with file filtering
            `);
    }
}

// Run if called directly
if (require.main === module) {
    main().catch(console.error);
}

// Example 7: React component for batch processing UI
const BatchProcessingComponent = () => {
    const [isProcessing, setIsProcessing] = React.useState(false);
    const [results, setResults] = React.useState(null);
    const [logs, setLogs] = React.useState([]);
    
    const runBatch = async () => {
        setIsProcessing(true);
        setLogs([]);
        
        try {
            addLog('🚀 Starting batch processing...');
            const result = await runBatchProcessing();
            
            setResults(result);
            addLog(`✅ Completed: ${result.message}`);
        } catch (error) {
            addLog(`❌ Error: ${error.message}`);
        } finally {
            setIsProcessing(false);
        }
    };
    
    const addLog = (message) => {
        setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
    };
    
    return (
        <div className="batch-processing">
            <h2>Batch File Processing</h2>
            
            <button 
                onClick={runBatch} 
                disabled={isProcessing}
                className="btn btn-primary"
            >
                {isProcessing ? 'Processing...' : 'Start Batch Processing'}
            </button>
            
            {results && (
                <div className="results">
                    <h3>Results</h3>
                    <pre>{JSON.stringify(results, null, 2)}</pre>
                </div>
            )}
            
            {logs.length > 0 && (
                <div className="logs">
                    <h3>Logs</h3>
                    {logs.map((log, index) => (
                        <div key={index}>{log}</div>
                    ))}
                </div>
            )}
        </div>
    );
};

module.exports = {
    runBatchProcessing,
    scheduledBatchProcessing,
    batchProcessingWithRetry,
    monitorBatchProgress,
    batchProcessingWithFilters,
    BatchProcessingComponent
}; 