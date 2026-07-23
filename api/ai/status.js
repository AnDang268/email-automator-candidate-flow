// Vercel Serverless Function for AI Status Check
// Production endpoint for /api/ai/status

export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed",
    });
  }

  try {
    const status = {
      service: "AI Universal Provider",
      version: "2.0.0",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "production",
      providers: {
        gemini: {
          configured: !!process.env.GEMINI_API_KEY,
          status: process.env.GEMINI_API_KEY ? "ready" : "not_configured",
        },
        openai: {
          configured: !!process.env.OPENAI_API_KEY,
          status: process.env.OPENAI_API_KEY ? "ready" : "not_configured",
        },
        claude: {
          configured: !!process.env.CLAUDE_API_KEY,
          status: process.env.CLAUDE_API_KEY ? "ready" : "not_configured",
        },
      },
      serverless: true,
      platform: "vercel",
    };

    return res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error("❌ Status endpoint error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Internal server error",
    });
  }
}
