// Test script to verify pdf-parse installation
// Run this in N8N Code node to test

try {
  // Test 1: Can we require pdf-parse?
  const pdfParse = require('pdf-parse');
  console.log('✅ pdf-parse module found');
  console.log('📦 Version:', pdfParse.version || 'unknown');
  
  // Test 2: Check module path
  console.log('📁 Module path:', require.resolve('pdf-parse'));
  
  // Test 3: Check if it's a function
  console.log('🔧 Is function:', typeof pdfParse === 'function');
  
  return [{
    json: {
      success: true,
      message: 'pdf-parse is working correctly',
      modulePath: require.resolve('pdf-parse'),
      type: typeof pdfParse
    }
  }];
  
} catch (error) {
  console.error('❌ pdf-parse error:', error.message);
  console.error('📍 Error details:', error);
  
  // Show available modules
  try {
    const fs = require('fs');
    const nodeModulesPath = '/home/node/.n8n/node_modules';
    const modules = fs.readdirSync(nodeModulesPath);
    console.log('📦 Available modules:', modules.slice(0, 10));
  } catch (fsError) {
    console.log('❌ Could not read node_modules directory');
  }
  
  return [{
    json: {
      success: false,
      error: error.message,
      errorCode: error.code,
      suggestion: 'Install pdf-parse in the container using: docker exec -it CONTAINER_ID npm install pdf-parse'
    }
  }];
} 