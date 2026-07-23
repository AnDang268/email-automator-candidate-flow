/**
 * 🎭 Mock Email API - For testing when Gmail is not available
 * This simulates email sending without actually sending emails
 */

export default async function handler(req, res) {
  // Enhanced CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ success: false, message: "Method not allowed" });
  }

  try {
    console.log("🎭 Processing MOCK email request...");
    console.log("Request body:", JSON.stringify(req.body, null, 2));

    const {
      to,
      subject = "Email từ HR System",
      htmlContent,
      textContent,
    } = req.body;

    // Validation
    if (!to) {
      console.error("❌ No recipient email provided");
      return res
        .status(400)
        .json({ success: false, message: "Email recipient required" });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      console.error("❌ Invalid email format:", to);
      return res
        .status(400)
        .json({ success: false, message: "Invalid email format" });
    }

    console.log("✅ Email validation passed");

    // Simulate email sending delay
    console.log("📤 Simulating email sending...");
    await new Promise((resolve) =>
      setTimeout(resolve, 1000 + Math.random() * 2000),
    );

    // Generate mock message ID
    const mockMessageId = `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}@hr-system.local`;

    console.log("✅ MOCK Email sent successfully!");
    console.log("📬 Mock Message ID:", mockMessageId);
    console.log("📧 To:", to);
    console.log("📝 Subject:", subject);

    // Log mock email content (for development)
    console.log("📄 Mock Email Content Preview:");
    console.log("---TEXT---");
    console.log(textContent || "Default text content");
    console.log("---HTML---");
    console.log(htmlContent?.substring(0, 200) || "Default HTML content");
    console.log("----------");

    return res.status(200).json({
      success: true,
      message: `MOCK email sent successfully to ${to}`,
      messageId: mockMessageId,
      timestamp: new Date().toISOString(),
      mode: "MOCK_DEVELOPMENT",
      note: "This is a mock email for development. No real email was sent.",
    });
  } catch (error) {
    console.error("❌ Mock email simulation failed:", error);

    return res.status(500).json({
      success: false,
      message: `Mock email failed: ${error.message}`,
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Internal server error",
      timestamp: new Date().toISOString(),
      mode: "MOCK_DEVELOPMENT",
    });
  }
}
