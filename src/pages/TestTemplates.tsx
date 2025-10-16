import { useState, useEffect } from 'react';
import { enhancedEmailTemplateService } from '@/services/enhancedEmailTemplateService';

export default function TestTemplates() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testService = async () => {
    setLoading(true);
    try {
      console.log('🧪 Testing EnhancedEmailTemplateService.getAllTemplates()...');
      const serviceResult = await enhancedEmailTemplateService.getAllTemplates();
      console.log('🧪 Service result:', serviceResult);
      setResult(serviceResult);
    } catch (error) {
      console.error('🧪 Service test failed:', error);
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    testService();
  }, []);

  return (
    <div style={{ padding: '20px' }}>
      <h1>Email Templates Service Test</h1>
      <button onClick={testService} disabled={loading}>
        {loading ? 'Testing...' : 'Test Service'}
      </button>

      <div style={{ marginTop: '20px' }}>
        <h2>Result:</h2>
        <pre style={{ background: '#f5f5f5', padding: '10px', fontSize: '12px' }}>
          {JSON.stringify(result, null, 2)}
        </pre>
      </div>
    </div>
  );
}