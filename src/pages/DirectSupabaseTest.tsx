import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export default function DirectSupabaseTest() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testDirectSupabase = async () => {
    setLoading(true);
    try {
      console.log('🧪 Testing direct Supabase client...');
      console.log('Supabase client:', supabase);

      // Test 1: Simple query
      console.log('🧪 Test 1: Simple query for all templates...');
      const { data: allData, error: allError } = await supabase
        .from('email_templates')
        .select('template_code, template_name, is_active')
        .order('template_name');

      console.log('🧪 Test 1 result:');
      console.log('Error:', allError);
      console.log('Data:', allData);

      if (allError) {
        setResult({ test1: { error: allError } });
        return;
      }

      // Test 2: Filter query
      console.log('🧪 Test 2: Filter query for candidate templates...');
      const candidateTemplateCodes = [
        'TEMPLATE_POLITE_REJECTION',
        'TEMPLATE_INTERVIEW_INVITATION',
        'TEMPLATE_JOB_OFFER',
        'TEMPLATE_WELCOME',
        'TEMPLATE_THANKS_AFTER_INTERVIEW',
        'TEMPLATE_THANKS_INTERN_APPLICANT',
        'TEMPLATE_THANKS_APPLICATION'
      ];

      const { data: filteredData, error: filteredError } = await supabase
        .from('email_templates')
        .select('*')
        .in('template_code', candidateTemplateCodes)
        .eq('is_active', true);

      console.log('🧪 Test 2 result:');
      console.log('Error:', filteredError);
      console.log('Data:', filteredData);
      console.log('Count:', filteredData?.length || 0);

      setResult({
        test1: {
          error: allError,
          data: allData,
          count: allData?.length || 0
        },
        test2: {
          error: filteredError,
          data: filteredData,
          count: filteredData?.length || 0
        }
      });

    } catch (error) {
      console.error('🧪 Direct test failed:', error);
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    testDirectSupabase();
  }, []);

  return (
    <div style={{ padding: '20px' }}>
      <h1>Direct Supabase Client Test</h1>
      <button onClick={testDirectSupabase} disabled={loading}>
        {loading ? 'Testing...' : 'Test Direct Supabase'}
      </button>

      <div style={{ marginTop: '20px' }}>
        <h2>Result:</h2>
        <pre style={{
          background: '#f5f5f5',
          padding: '10px',
          fontSize: '12px',
          maxHeight: '400px',
          overflow: 'auto'
        }}>
          {JSON.stringify(result, null, 2)}
        </pre>
      </div>
    </div>
  );
}