/**
 * 🧪 Test Script for ChatGPT Share Link Processing
 * 
 * Script để test xử lý link ChatGPT cụ thể
 */

const CHATGPT_LINK = 'https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea';
const SUPABASE_FUNCTION_URL = 'http://localhost:54321/functions/v1/fetch-sharelink';

async function testChatGPTLink() {
  console.log('🧪 Testing ChatGPT Share Link Processing...');
  console.log('🔗 Link:', CHATGPT_LINK);
  console.log('');

  try {
    // Test 1: Direct fetch to see what we get
    console.log('📡 Test 1: Direct fetch to ChatGPT link...');
    const directResponse = await fetch(CHATGPT_LINK, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });

    console.log('📊 Direct Response Status:', directResponse.status);
    console.log('📊 Direct Response Headers:', Object.fromEntries(directResponse.headers.entries()));
    
    if (directResponse.ok) {
      const htmlContent = await directResponse.text();
      console.log('📄 HTML Content Length:', htmlContent.length);
      console.log('📄 HTML Preview (first 500 chars):', htmlContent.substring(0, 500));
      
      // Check for key patterns
      const patterns = {
        '__NEXT_DATA__': htmlContent.includes('__NEXT_DATA__'),
        'conversation': htmlContent.includes('conversation'),
        'mapping': htmlContent.includes('mapping'),
        'messages': htmlContent.includes('messages'),
        'serverResponse': htmlContent.includes('serverResponse')
      };
      
      console.log('🔍 Pattern Analysis:', patterns);
    }
    
    console.log('');

    // Test 2: Using our Supabase function
    console.log('📡 Test 2: Using Supabase function...');
    const functionResponse = await fetch(SUPABASE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_ANON_KEY' // Replace with actual key if needed
      },
      body: JSON.stringify({ url: CHATGPT_LINK })
    });

    console.log('📊 Function Response Status:', functionResponse.status);
    
    if (functionResponse.ok) {
      const result = await functionResponse.json();
      console.log('📊 Function Result:', {
        contentLength: result.contentLength,
        isChatGPT: result.isChatGPT,
        extractionSuccess: result.extractionSuccess,
        extractedData: result.extractedData ? {
          title: result.extractedData.title,
          messagesCount: result.extractedData.messages?.length || 0
        } : null
      });
      
      if (result.extractedData?.messages) {
        console.log('');
        console.log('💬 Extracted Messages:');
        result.extractedData.messages.forEach((msg, index) => {
          console.log(`${index + 1}. [${msg.role}] ${msg.content.substring(0, 100)}...`);
        });
      }
    } else {
      const error = await functionResponse.text();
      console.log('❌ Function Error:', error);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testChatGPTLink().then(() => {
  console.log('');
  console.log('🏁 Test completed!');
}).catch(console.error);