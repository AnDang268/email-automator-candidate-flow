// SELF-HOSTED N8N: PDF extraction without pdf-parse dependency
// Replace your PDF extraction node code with this

const items = $input.all();
const results = [];

for (const item of items) {
  try {
    const fileName = item.json.name || 'unknown.pdf';
    const fileId = item.json.id;
    const binaryData = item.binary?.data;
    
    if (!binaryData) {
      throw new Error('No binary data found');
    }
    
    console.log(`Processing file: ${fileName}`);
    const startTime = Date.now();
    
    let extractedText = '';
    
    // SELF-HOSTED OPTIMIZED: Process PDF buffer efficiently
    try {
      const buffer = Buffer.from(binaryData.data, 'base64');
      console.log(`File size: ${buffer.length} bytes`);
      
      // Limit processing to first 50KB for speed
      const maxSize = Math.min(50000, buffer.length);
      const content = buffer.toString('utf8', 0, maxSize);
      
      // Extract key information patterns
      const patterns = {
        email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        phone: /[\+]?[0-9]{1,4}[\s\-\.]?[0-9]{3,4}[\s\-\.]?[0-9]{3,4}[\s\-\.]?[0-9]{3,4}/g,
        name: /[A-Z][a-z]+ [A-Z][a-z]+/g,
        text: /[a-zA-Z\s]{4,}/g
      };
      
      // Quick extraction
      const emails = content.match(patterns.email) || [];
      const phones = content.match(patterns.phone) || [];
      const names = content.match(patterns.name) || [];
      const textParts = content.match(patterns.text) || [];
      
      // Build extracted text
      extractedText = textParts
        .filter(text => text.length > 5)
        .slice(0, 100) // First 100 text parts
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 2000); // Limit to 2000 chars
      
      // Add extracted contact info to text
      if (emails.length > 0) {
        extractedText += ` Email: ${emails[0]}`;
      }
      if (phones.length > 0) {
        extractedText += ` Phone: ${phones[0]}`;
      }
      if (names.length > 0) {
        extractedText += ` Name: ${names[0]}`;
      }
      
      // Fallback if no text extracted
      if (!extractedText || extractedText.length < 20) {
        extractedText = `Document processed: ${fileName}. Manual review required.`;
      }
      
    } catch (parseError) {
      console.log('PDF parsing error:', parseError.message);
      extractedText = `[PARSE_ERROR] ${fileName} - ${parseError.message}`;
    }
    
    const processingTime = Date.now() - startTime;
    console.log(`Processed ${fileName} in ${processingTime}ms`);
    
    results.push({
      json: {
        ...item.json,
        extractedText: extractedText,
        processingTime: processingTime,
        extractionMethod: 'self_hosted_optimized',
        extractionStatus: extractedText.includes('[') ? 'needs_review' : 'success'
      },
      binary: item.binary
    });
    
  } catch (error) {
    console.error('File processing error:', error);
    results.push({
      json: {
        ...item.json,
        extractedText: `[ERROR] ${error.message}`,
        processingTime: 0,
        extractionMethod: 'failed',
        extractionStatus: 'error'
      },
      binary: item.binary
    });
  }
}

console.log(`Processed ${results.length} files`);
return results; 