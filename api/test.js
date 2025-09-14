// Vercel API Route
export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    res.status(200).json({
      success: true,
      message: 'Production API is working!',
      timestamp: new Date().toISOString(),
      version: 'v2024-production-fix',
      environment: 'production',
      vercel_deployed: true
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}