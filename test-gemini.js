// Test Gemini API Connection
// Run: node test-gemini.js

const API_KEY = 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg';
const MODEL = 'gemini-2.5-flash'; // Stable version

async function testGemini() {
  console.log('🔍 Testing Gemini API...\n');
  console.log(`Model: ${MODEL}`);
  console.log(`API Key: ${API_KEY.substring(0, 10)}...`);
  console.log('\n---\n');

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: 'Hello! Please respond with "OK" if you can read this.'
          }]
        }]
      })
    });

    const data = await response.json();

    if (response.ok) {
      console.log('✅ SUCCESS! Gemini API is working!\n');
      console.log('Response:');
      console.log(JSON.stringify(data, null, 2));
      
      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        console.log('\n📝 Generated Text:');
        console.log(data.candidates[0].content.parts[0].text);
      }
    } else {
      console.log('❌ ERROR! Gemini API returned error:\n');
      console.log('Status:', response.status);
      console.log('Response:');
      console.log(JSON.stringify(data, null, 2));
      
      if (data.error) {
        console.log('\n⚠️  Error Details:');
        console.log('Message:', data.error.message);
        console.log('Status:', data.error.status);
        
        if (data.error.message.includes('API_KEY_INVALID')) {
          console.log('\n💡 Solution: API key không hợp lệ. Tạo key mới tại:');
          console.log('   https://aistudio.google.com/app/apikey');
        } else if (data.error.message.includes('PERMISSION_DENIED')) {
          console.log('\n💡 Solution: API key chưa được enable Gemini API');
        } else if (data.error.message.includes('QUOTA_EXCEEDED')) {
          console.log('\n💡 Solution: Đã vượt quota. Check usage tại:');
          console.log('   https://aistudio.google.com/app/apikey');
        }
      }
    }
  } catch (error) {
    console.log('❌ NETWORK ERROR:\n');
    console.log(error.message);
    console.log('\n💡 Check internet connection or firewall settings');
  }
}

testGemini();
