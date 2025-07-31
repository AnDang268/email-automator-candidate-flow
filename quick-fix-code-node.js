// QUICK FIX: Replace pdf-parse code with this
// Copy this code into your existing Code node

const items = $input.all();
const results = [];

for (const item of items) {
  try {
    const fileName = item.json.name || 'unknown.pdf';
    const fileId = item.json.id;
    
    // Get binary data from Google Drive download
    const binaryData = item.binary?.data;
    
    if (!binaryData) {
      throw new Error('No binary data found');
    }
    
    let extractedText = '';
    
    // Basic PDF text extraction without pdf-parse
    if (fileName.toLowerCase().endsWith('.pdf')) {
      try {
        // Convert base64 to buffer
        const buffer = Buffer.from(binaryData.data, 'base64');
        
        // Extract readable text using regex patterns
        const content = buffer.toString('binary');
        
        // Look for text patterns in PDF structure
        const textPattern = /\(([^)]+)\)/g;
        const matches = [];
        let match;
        
        while ((match = textPattern.exec(content)) !== null) {
          const text = match[1];
          if (text && text.length > 2 && /[a-zA-Z]/.test(text)) {
            matches.push(text);
          }
        }
        
        // Alternative: Look for readable ASCII text
        if (matches.length === 0) {
          const asciiText = content.replace(/[^\x20-\x7E\n\r]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          
          const lines = asciiText.split(/\s+/)
            .filter(line => line.length > 2 && /[a-zA-Z]/.test(line));
          
          extractedText = lines.slice(0, 200).join(' ');
        } else {
          extractedText = matches.join(' ');
        }
        
        // Fallback if still no text
        if (!extractedText || extractedText.length < 10) {
          extractedText = `[PDF_NEEDS_MANUAL_PROCESSING] File: ${fileName}`;
          console.log('PDF extraction produced minimal text, flagging for manual review');
        }
        
      } catch (error) {
        console.log('PDF extraction failed:', error.message);
        extractedText = `[PDF_EXTRACTION_ERROR] ${error.message}`;
      }
    } else {
      extractedText = `[NON_PDF_FILE] File type not supported: ${fileName}`;
    }
    
    // Return processed item
    results.push({
      json: {
        ...item.json,
        extractedText: extractedText,
        processingStatus: extractedText.includes('[PDF_') ? 'needs_review' : 'success',
        extractionMethod: 'n8n_builtin'
      },
      binary: item.binary
    });
    
  } catch (error) {
    console.error('Processing error:', error);
    results.push({
      json: {
        ...item.json,
        extractedText: `[ERROR] ${error.message}`,
        processingStatus: 'error',
        extractionMethod: 'failed'
      },
      binary: item.binary
    });
  }
}

return results; 