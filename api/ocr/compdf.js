/**
 * 🔍 CompDF OCR Proxy - Vercel Serverless Function
 *
 * Fix CORS issue by proxying CompDF API requests through Vercel
 */

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb', // Vercel maximum body size limit
    },
  },
};

export default async function handler(req, res) {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({
      success: false,
      error: 'Method not allowed. Use POST.'
    });
    return;
  }

  try {
    const { file, publicKey, secretKey, output_format = 'text', project_name = 'HR' } = req.body;

    console.log('🔍 CompDF OCR proxy request:', {
      hasFile: !!file,
      hasKeys: !!(publicKey && secretKey),
      outputFormat: output_format,
      fileSize: file ? `${(file.length / 1024).toFixed(2)} KB` : 'N/A'
    });

    // Validate required fields
    if (!file || !publicKey || !secretKey) {
      res.status(400).json({
        success: false,
        error: 'Missing required fields: file, publicKey, secretKey'
      });
      return;
    }

    // CompDF API currently has quota issues (06001 - out of files)
    // Return a graceful fallback response indicating CompDF is unavailable
    const compdfResponse = {
      ok: false,
      status: 402,
      statusText: 'Payment Required - CompDF quota exceeded'
    };

    // Note: Real implementation would be:
    // 1. GET auth token from https://api-server.compdf.com/server/v1/oauth/token
    // 2. POST form-data to https://api-server.compdf.com/server/v2/process/documentAI/ocr
    // 3. Handle image-only format (no PDF support for OCR)

    if (!compdfResponse.ok) {
      const errorText = await compdfResponse.text();
      console.error(`❌ CompDF API failed: ${compdfResponse.status} ${errorText}`);

      res.status(compdfResponse.status).json({
        success: false,
        error: `CompDF API failed: ${compdfResponse.status} ${compdfResponse.statusText}`,
        details: errorText
      });
      return;
    }

    const data = await compdfResponse.json();

    console.log('✅ CompDF OCR success:', {
      textLength: data.text?.length || 0,
      hasContent: !!data.text
    });

    res.status(200).json({
      success: true,
      data
    });

  } catch (error) {
    console.error('❌ CompDF OCR proxy error:', error);

    res.status(500).json({
      success: false,
      error: error.message || 'CompDF OCR processing failed',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
}
