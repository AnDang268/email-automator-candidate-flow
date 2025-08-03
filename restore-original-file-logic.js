// RESTORED: Original correct file deduplication logic
// Replace "🎯 File Deduplication Logic" node with this

const triggerData = $("📋 Process File Trigger").first().json;
const existingFiles = $input
  .all()
  .filter((item) => item.json && Object.keys(item.json).length > 0);

console.log("🔍 File deduplication check...");
console.log("📄 File ID:", triggerData.fileId);
console.log("📊 Existing records found:", existingFiles.length);

// CORRECT LOGIC: Always continue to candidate processing
if (existingFiles.length > 0) {
  const existingRecord = existingFiles[0].json;
  console.log(
    "⚠️ File exists in documents, but continuing to candidate check...",
  );

  return [
    {
      json: {
        ...triggerData,
        action: "CONTINUE_TO_CANDIDATE_CHECK", // ← FIX: Continue instead of skip
        message: "File exists in documents, checking candidate duplicates",
        existing_record: existingRecord,
        workflow_step: "file_exists_continue_processing",
        skip_file_processing: true, // Skip file download/extraction
        continue_ai_processing: true, // Continue AI and candidate logic
        existing_processing_status: existingRecord.processing_status,
        documentId: existingRecord.id, // Use existing document ID
      },
    },
  ];
} else {
  console.log("✅ New file detected, proceeding with full processing...");

  return [
    {
      json: {
        ...triggerData,
        action: "PROCESS_NEW_FILE",
        message: "New file ready for processing",
        workflow_step: "new_file_ready",
        skip_file_processing: false, // Process file normally
        continue_ai_processing: true, // Continue AI and candidate logic
      },
    },
  ];
}
