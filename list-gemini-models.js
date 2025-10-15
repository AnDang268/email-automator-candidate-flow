// List Available Gemini Models
// Run: node list-gemini-models.js

const API_KEY = 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg';

async function listModels() {
  console.log('🔍 Fetching available Gemini models...\n');

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (response.ok) {
      console.log('✅ Available Models:\n');
      
      if (data.models) {
        data.models.forEach(model => {
          console.log(`📦 ${model.name}`);
          console.log(`   Display Name: ${model.displayName || 'N/A'}`);
          console.log(`   Description: ${model.description || 'N/A'}`);
          console.log(`   Supported Methods: ${model.supportedGenerationMethods?.join(', ') || 'N/A'}`);
          console.log('');
        });
        
        console.log('\n💡 To use a model, extract the name after "models/"');
        console.log('   Example: models/gemini-1.5-flash → use "gemini-1.5-flash"');
      } else {
        console.log('No models found in response');
      }
    } else {
      console.log('❌ ERROR:\n');
      console.log('Status:', response.status);
      console.log('Response:', JSON.stringify(data, null, 2));
      
      if (data.error?.message.includes('API_KEY_INVALID')) {
        console.log('\n⚠️  API Key không hợp lệ!');
        console.log('💡 Tạo key mới tại: https://aistudio.google.com/app/apikey');
      }
    }
  } catch (error) {
    console.log('❌ ERROR:', error.message);
  }
}

listModels();
