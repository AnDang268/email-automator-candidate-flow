import { useState } from "react";
import {
  createCompanyInfoTable,
  migrateInterviewersToCompanyContacts,
  fullMigration,
} from "@/utils/createCompanyInfoAndInterviewers";

export default function CompanyInfoMigration() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleCreateCompanyInfo = async () => {
    setLoading(true);
    try {
      console.log("🏢 Creating company_info table...");
      const result = await createCompanyInfoTable();
      console.log("🏢 Result:", result);
      setResult({ company: result });
    } catch (error) {
      console.error("❌ Failed:", error);
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleMigrateInterviewers = async () => {
    setLoading(true);
    try {
      console.log("👥 Migrating interviewers...");
      const result = await migrateInterviewersToCompanyContacts();
      console.log("👥 Result:", result);
      setResult({ interviewers: result });
    } catch (error) {
      console.error("❌ Failed:", error);
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleFullMigration = async () => {
    setLoading(true);
    try {
      console.log("🚀 Running full migration...");
      const result = await fullMigration();
      console.log("🚀 Result:", result);
      setResult({ full: result });
    } catch (error) {
      console.error("❌ Failed:", error);
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Company Info & Interviewers Migration</h1>

      <div style={{ marginBottom: "20px" }}>
        <h3>Migration Steps:</h3>
        <ol>
          <li>
            <strong>Create Company Info Table:</strong> Creates separate table
            for company data
          </li>
          <li>
            <strong>Migrate Interviewers:</strong> Converts interviewer data to
            company_contacts
          </li>
          <li>
            <strong>Full Migration:</strong> Runs both steps in sequence
          </li>
        </ol>
      </div>

      <div
        style={{
          marginBottom: "20px",
          display: "flex",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={handleCreateCompanyInfo}
          disabled={loading}
          style={{
            padding: "10px 20px",
            backgroundColor: "#28a745",
            color: "white",
          }}
        >
          {loading ? "Processing..." : "1. Create Company Info Table"}
        </button>

        <button
          onClick={handleMigrateInterviewers}
          disabled={loading}
          style={{
            padding: "10px 20px",
            backgroundColor: "#ffc107",
            color: "black",
          }}
        >
          {loading ? "Processing..." : "2. Migrate Interviewers"}
        </button>

        <button
          onClick={handleFullMigration}
          disabled={loading}
          style={{
            padding: "10px 20px",
            backgroundColor: "#007bff",
            color: "white",
          }}
        >
          {loading ? "Processing..." : "🚀 Full Migration"}
        </button>
      </div>

      <div style={{ marginTop: "20px" }}>
        <h2>Result:</h2>
        <pre
          style={{
            background: "#f5f5f5",
            padding: "10px",
            fontSize: "12px",
            maxHeight: "400px",
            overflow: "auto",
            border: "1px solid #ddd",
          }}
        >
          {result
            ? JSON.stringify(result, null, 2)
            : "Click a button to start migration..."}
        </pre>
      </div>

      <div style={{ marginTop: "20px" }}>
        <h3>What this migration does:</h3>
        <ul>
          <li>
            <strong>Company Info Table:</strong> Separates company-wide info
            from employee data
          </li>
          <li>
            <strong>Interviewers Migration:</strong> Converts 5 interviewer
            records to company_contacts with can_be_interviewer=true
          </li>
          <li>
            <strong>Clean Architecture:</strong> Removes confusion between
            company info and employee data
          </li>
          <li>
            <strong>Dropdown Fix:</strong> Provides data for interviewer
            dropdown in Position form
          </li>
        </ul>
      </div>
    </div>
  );
}
