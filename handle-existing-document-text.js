// HANDLE EXISTING DOCUMENT: Get content from existing record
// Add this as a new node AFTER "🚀 Route: Process New File" but BEFORE "🤖 Prepare Gemini AI Request"

const routeData = $input.first().json;

console.log("📄 Processing document content...");
console.log("🔍 Action:", routeData.action);

// If file already exists, get content from existing record
if (
  routeData.action === "CONTINUE_TO_CANDIDATE_CHECK" &&
  routeData.existing_record
) {
  const existingDoc = routeData.existing_record;

  console.log("📋 Using existing document content");
  console.log("📄 Document ID:", existingDoc.id);
  console.log("📊 Content length:", existingDoc.content?.length || 0);

  return [
    {
      json: {
        fileName: existingDoc.file_name || routeData.fileName,
        extractedText: existingDoc.content || "",
        documentId: existingDoc.id,
        documentSaved: true,
        workflow_step: "existing_content_retrieved",
        skipFileProcessing: true,
        textLength: existingDoc.content?.length || 0,
        extractedAt: existingDoc.imported_at,
      },
    },
  ];
} else {
  // For new files, pass through the extracted text from PDF processing
  const extractData = $("📄 Extract PDF Text").first().json;
  const documentRecord = $("💾 Save Document Record").first().json;

  console.log("📋 Using newly extracted content");
  console.log("📄 New document ID:", documentRecord.id);

  return [
    {
      json: {
        fileName: extractData.fileName,
        extractedText: extractData.extractedText,
        documentId: documentRecord.id,
        documentSaved: true,
        workflow_step: "new_content_extracted",
        skipFileProcessing: false,
        textLength: extractData.textLength,
        extractedAt: extractData.extractedAt,
      },
    },
  ];
}
