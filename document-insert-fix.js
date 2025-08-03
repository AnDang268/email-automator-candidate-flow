// ============================================================================
// 🔧 FIX: "Insert to Supabase: documents" Node Settings
// ============================================================================

// Step 1: Update Node Settings
// In "Insert to Supabase: documents" node settings:
// ✅ Continue On Fail: ON
// ✅ Always Output Data: ON
// ✅ On Error: "Continue Regular Output"

// Step 2: Replace existing code in "Insert to Supabase: documents" node
// Or add a new "Handle Document Result" node after it with this code:

const documentInsert = $input.first();
const extractData = $("Extract PDF Text").first().json;

console.log("📄 Checking document insert result...");

// Check if insert failed due to duplicate
if (documentInsert.json && documentInsert.json.error) {
  // Check if it's a duplicate key error
  const isDuplicateError =
    documentInsert.json.error.message &&
    documentInsert.json.error.message.includes(
      "duplicate key value violates unique constraint",
    );

  if (isDuplicateError) {
    console.log(
      "📄 Document already exists (duplicate file_id), continuing...",
    );

    return [
      {
        json: {
          ...extractData,
          documentStatus: "already_exists",
          documentId: null, // Existing document, don't know ID
          continueProcessing: true,
          message:
            "Document exists in DB, proceeding to candidate/profile processing",
          skipReason: "duplicate_file_id",
        },
      },
    ];
  } else {
    // Other error - might want to handle differently
    console.log(
      "❌ Document insert failed with error:",
      documentInsert.json.error,
    );

    return [
      {
        json: {
          ...extractData,
          documentStatus: "insert_failed",
          documentId: null,
          continueProcessing: true, // Still continue to candidate processing
          message: "Document insert failed but continuing processing",
          error: documentInsert.json.error,
        },
      },
    ];
  }
} else if (documentInsert.json && documentInsert.json.id) {
  // Success - new document inserted
  console.log("✅ New document inserted successfully:", documentInsert.json.id);

  return [
    {
      json: {
        ...extractData,
        documentStatus: "newly_inserted",
        documentId: documentInsert.json.id,
        continueProcessing: true,
        message:
          "New document created, proceeding to candidate/profile processing",
      },
    },
  ];
} else {
  // Unexpected result
  console.log("⚠️ Unexpected document insert result:", documentInsert);

  return [
    {
      json: {
        ...extractData,
        documentStatus: "unknown_result",
        documentId: null,
        continueProcessing: true, // Still continue
        message: "Unexpected document result, but continuing processing",
      },
    },
  ];
}
