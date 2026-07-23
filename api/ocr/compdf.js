/**
 * 🔍 CompDF OCR Proxy - Vercel Serverless Function
 *
 * Fix CORS issue by proxying CompDF API requests through Vercel
 */

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb", // Vercel maximum body size limit
    },
  },
};

export default async function handler(req, res) {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({
      success: false,
      error: "Method not allowed. Use POST.",
    });
    return;
  }

  try {
    const {
      file,
      publicKey,
      secretKey,
      output_format = "text",
      project_name = "HR",
    } = req.body;

    console.log("🔍 CompDF OCR proxy request:", {
      hasFile: !!file,
      hasKeys: !!(publicKey && secretKey),
      outputFormat: output_format,
      fileSize: file ? `${(file.length / 1024).toFixed(2)} KB` : "N/A",
    });

    // Validate required fields
    if (!file || !publicKey || !secretKey) {
      res.status(400).json({
        success: false,
        error: "Missing required fields: file, publicKey, secretKey",
      });
      return;
    }

    // Step 1: Get CompDF authentication token
    console.log("🔐 Getting CompDF auth token...");
    const authResponse = await fetch(
      "https://api-server.compdf.com/server/v1/oauth/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          publicKey,
          secretKey,
        }),
      },
    );

    if (!authResponse.ok) {
      throw new Error(
        `CompDF auth failed: ${authResponse.status} ${authResponse.statusText}`,
      );
    }

    const authData = await authResponse.json();
    console.log("🔐 CompDF auth response:", {
      code: authData.code,
      msg: authData.msg,
    });

    if (authData.code !== "200") {
      throw new Error(`CompDF auth error: ${authData.msg}`);
    }

    const accessToken = authData.data.accessToken;

    // Step 2: Determine file type and endpoint
    const isPDF =
      file.startsWith("data:application/pdf") || file.includes("pdf");
    const isImage = file.startsWith("data:image/");

    let endpoint, filename, contentType;

    if (isPDF) {
      // Use PDF to Editable PDF (with OCR) for PDF files
      endpoint = "pdf/editable";
      filename = "document.pdf";
      contentType = "application/pdf";
      console.log("📄 Processing PDF with OCR to make it editable...");
    } else if (isImage) {
      // Use documentAI/ocr for image files
      endpoint = "documentAI/ocr";
      filename = "image.png";
      contentType = "image/png";
      console.log("🖼️ Processing image with OCR...");
    } else {
      throw new Error("CompDF supports PDF and image files only");
    }

    // Step 3: Convert base64 to buffer for form-data
    const base64Data = file.includes(",") ? file.split(",")[1] : file;
    const fileBuffer = Buffer.from(base64Data, "base64");

    // Step 4: Create form-data manually (Node.js FormData)
    const boundary = `----formdata-${Date.now()}`;
    const formData = [
      `--${boundary}`,
      `Content-Disposition: form-data; name="file"; filename="${filename}"`,
      `Content-Type: ${contentType}`,
      "",
      fileBuffer.toString("binary"),
      `--${boundary}`,
      'Content-Disposition: form-data; name="language"',
      "",
      "1",
      `--${boundary}--`,
    ].join("\r\n");

    // Step 5: Call CompDF API with correct endpoint
    console.log(`🔍 Calling CompDF ${endpoint} API...`);
    const compdfResponse = await fetch(
      `https://api-server.compdf.com/server/v2/process/${endpoint}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
          "Content-Length": Buffer.byteLength(formData),
        },
        body: formData,
      },
    );

    if (!compdfResponse.ok) {
      const errorText = await compdfResponse.text();
      console.error(
        `❌ CompDF API failed: ${compdfResponse.status} ${errorText}`,
      );

      res.status(compdfResponse.status).json({
        success: false,
        error: `CompDF API failed: ${compdfResponse.status} ${compdfResponse.statusText}`,
        details: errorText,
      });
      return;
    }

    const data = await compdfResponse.json();

    console.log("✅ CompDF OCR success:", {
      textLength: data.text?.length || 0,
      hasContent: !!data.text,
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("❌ CompDF OCR proxy error:", error);

    res.status(500).json({
      success: false,
      error: error.message || "CompDF OCR processing failed",
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
}
