import { useState } from 'react';
import { fixInterviewersData, verifyInterviewersData } from '@/utils/fixInterviewersData';
import { insertCompanyContactsData } from '@/utils/insertCompanyContacts';

export default function FixInterviewersTest() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleFixInterviewers = async () => {
    setLoading(true);
    try {
      console.log('🔧 Running fixInterviewersData...');
      const fixResult = await fixInterviewersData();
      console.log('🔧 Fix result:', fixResult);

      console.log('🔍 Running verifyInterviewersData...');
      const verifyResult = await verifyInterviewersData();
      console.log('🔍 Verify result:', verifyResult);

      setResult({
        fix: fixResult,
        verify: verifyResult
      });
    } catch (error) {
      console.error('❌ Test failed:', error);
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOnly = async () => {
    setLoading(true);
    try {
      console.log('🔍 Running verifyInterviewersData only...');
      const verifyResult = await verifyInterviewersData();
      console.log('🔍 Verify result:', verifyResult);

      setResult({
        verify: verifyResult
      });
    } catch (error) {
      console.error('❌ Verify failed:', error);
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleInsertContacts = async () => {
    setLoading(true);
    try {
      console.log('📝 Running insertCompanyContactsData...');
      const insertResult = await insertCompanyContactsData();
      console.log('📝 Insert result:', insertResult);

      console.log('🔍 Running verifyInterviewersData after insert...');
      const verifyResult = await verifyInterviewersData();
      console.log('🔍 Verify result:', verifyResult);

      setResult({
        insert: insertResult,
        verify: verifyResult
      });
    } catch (error) {
      console.error('❌ Insert failed:', error);
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Fix Interviewers Data Test</h1>

      <div style={{ marginBottom: '20px' }}>
        <button
          onClick={handleFixInterviewers}
          disabled={loading}
          style={{ marginRight: '10px', padding: '10px 20px' }}
        >
          {loading ? 'Processing...' : 'Fix + Verify Interviewers'}
        </button>

        <button
          onClick={handleVerifyOnly}
          disabled={loading}
          style={{ marginRight: '10px', padding: '10px 20px' }}
        >
          {loading ? 'Processing...' : 'Verify Only'}
        </button>

        <button
          onClick={handleInsertContacts}
          disabled={loading}
          style={{ padding: '10px 20px', backgroundColor: '#007bff', color: 'white' }}
        >
          {loading ? 'Processing...' : 'Insert User Data + Verify'}
        </button>
      </div>

      <div style={{ marginTop: '20px' }}>
        <h2>Result:</h2>
        <pre style={{
          background: '#f5f5f5',
          padding: '10px',
          fontSize: '12px',
          maxHeight: '400px',
          overflow: 'auto',
          border: '1px solid #ddd'
        }}>
          {result ? JSON.stringify(result, null, 2) : 'Click button to test...'}
        </pre>
      </div>

      <div style={{ marginTop: '20px' }}>
        <h3>Instructions:</h3>
        <ul>
          <li><strong>Fix + Verify:</strong> Creates sample interviewer data in company_contacts table</li>
          <li><strong>Verify Only:</strong> Checks current interviewer data without creating new records</li>
          <li>Check browser console for detailed logs</li>
        </ul>
      </div>
    </div>
  );
}