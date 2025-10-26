// 🧪 CONFIG-DRIVEN IMPORT TEST SCRIPT
// Test the new unified config system in ImportCandidatesDialog.tsx

import { ImportConfigChecker } from '../src/services/importConfigChecker.ts';

// Test scenarios for different text types and config states
const testScenarios = [
  {
    name: 'Valid CV - Medium Length',
    text: `
    Họ và tên: Nguyễn Văn An
    Email: an.nguyen@gmail.com  
    Điện thoại: 0912345678
    Địa chỉ: Hà Nội
    
    Kinh nghiệm: 3 năm làm việc tại công ty ABC
    Học vấn: Đại học Bách Khoa Hà Nội, chuyên ngành CNTT
    Kỹ năng: JavaScript, React, Node.js
    Mục tiêu: Trở thành Senior Developer
    `,
    options: { ocrConfidence: 85, fileName: 'nguyen_van_an_cv.pdf' }
  },
  
  {
    name: 'Low OCR Confidence',
    text: `
    Nguyê Va An
    Emai: an.nguye@gmai.co
    Phon: 091234567
    Kinn nghiem: 3 nam
    `,
    options: { ocrConfidence: 45, fileName: 'poor_quality.pdf' }
  },
  
  {
    name: 'Very Long Text - Cost Control Test',
    text: 'Very long text '.repeat(2000), // 30k chars
    options: { ocrConfidence: 90, fileName: 'huge_document.pdf' }
  },
  
  {
    name: 'Very Short Text - Quality Control Test',
    text: 'John Doe',
    options: { ocrConfidence: 95, fileName: 'business_card.pdf' }
  },
  
  {
    name: 'Non-CV Content',
    text: `
    Invoice #12345
    Date: 2025-10-26
    Amount: $500.00
    123456789 987654321 1122334455
    `,
    options: { ocrConfidence: 98, fileName: 'invoice.pdf' }
  }
];

/**
 * 🧪 TEST UNIFIED CONFIG SYSTEM
 * 
 * Run this in browser console to test the new config-driven logic:
 * 
 * ```javascript
 * // Test all scenarios
 * testAllScenarios();
 * 
 * // Test specific scenario
 * testSingleScenario('Valid CV - Medium Length');
 * 
 * // Check system status
 * checkSystemStatus();
 * ```
 */

async function testAllScenarios() {
  console.log('🧪 TESTING UNIFIED CONFIG SYSTEM - All Scenarios');
  console.log('================================================');
  
  for (const scenario of testScenarios) {
    await testSingleScenario(scenario.name);
    console.log(''); // Empty line for separation
  }
}

async function testSingleScenario(scenarioName) {
  const scenario = testScenarios.find(s => s.name === scenarioName);
  if (!scenario) {
    console.error(`❌ Scenario "${scenarioName}" not found`);
    return;
  }
  
  console.log(`🔍 Testing: ${scenario.name}`);
  console.log(`📄 Text length: ${scenario.text.length} chars`);
  console.log(`🔍 OCR confidence: ${scenario.options.ocrConfidence}%`);
  
  try {
    const configCheck = await ImportConfigChecker.shouldUseAI(
      scenario.text,
      scenario.options
    );
    
    console.log(`📊 Decision: ${configCheck.shouldUse ? '✅ Use AI' : '❌ Use Fallback'}`);
    console.log(`💭 Reason: ${configCheck.reason}`);
    console.log(`🔄 Fallback strategy: ${configCheck.fallback_strategy || 'N/A'}`);
    
    if (configCheck.config) {
      console.log(`⚙️  Config used: ${configCheck.config.config_name || 'default'}`);
    }
  } catch (error) {
    console.error(`❌ Test failed: ${error.message}`);
  }
}

async function checkSystemStatus() {
  console.log('📊 SYSTEM STATUS CHECK');
  console.log('======================');
  
  try {
    // Check overall status
    const status = await ImportConfigChecker.getImportConfigStatus();
    console.log('🤖 AI System:', status.ai.enabled ? '✅ Enabled' : '❌ Disabled');
    console.log('   Provider:', status.ai.provider || 'None');
    console.log('   API Key:', status.ai.has_api_key ? '✅ Yes' : '❌ No');
    console.log('   Prompts:', `${status.ai.prompts_count}/8 configured`);
    
    console.log('👁️  OCR System:', status.ocr.enabled ? '✅ Enabled' : '❌ Disabled');
    console.log('   Provider:', status.ocr.provider || 'None');
    
    console.log('⚙️  Mapping Config:', status.mapping.configured ? '✅ Advanced' : 'ℹ️  Default');
    console.log('   Auto-trigger:', status.mapping.auto_trigger ? '✅ Yes' : '❌ No');
    console.log('   Text limits:', `${status.mapping.min_text_length}-${status.mapping.max_text_length} chars`);
    console.log('   OCR threshold:', `${status.mapping.min_ocr_confidence}%`);
    
    // Check status message
    const statusMessage = await ImportConfigChecker.getStatusMessage();
    console.log('📝 Status Message:', statusMessage);
    
    // Run validation
    const validation = await ImportConfigChecker.validateImportSystem();
    console.log('✅ System Valid:', validation.isValid ? 'Yes' : 'No');
    console.log('⚠️  Warnings:', validation.warnings.length);
    console.log('❌ Errors:', validation.errors.length);
    console.log('💡 Recommendations:', validation.recommendations.length);
    
    if (validation.warnings.length > 0) {
      console.log('\n⚠️  WARNINGS:');
      validation.warnings.forEach(w => console.log(`   • ${w}`));
    }
    
    if (validation.errors.length > 0) {
      console.log('\n❌ ERRORS:');
      validation.errors.forEach(e => console.log(`   • ${e}`));
    }
    
    if (validation.recommendations.length > 0) {
      console.log('\n💡 RECOMMENDATIONS:');
      validation.recommendations.forEach(r => console.log(`   • ${r}`));
    }
  } catch (error) {
    console.error('❌ System status check failed:', error);
  }
}

async function testSpecificConditions() {
  console.log('🎯 TESTING SPECIFIC TRIGGER CONDITIONS');
  console.log('=====================================');
  
  // Test with different OCR confidence levels
  const confidenceLevels = [30, 50, 70, 85, 95];
  const testText = testScenarios[0].text; // Use valid CV text
  
  for (const confidence of confidenceLevels) {
    console.log(`\n🔍 Testing OCR Confidence: ${confidence}%`);
    const result = await ImportConfigChecker.shouldUseAI(testText, {
      ocrConfidence: confidence,
      fileName: 'test.pdf'
    });
    console.log(`   Result: ${result.shouldUse ? '✅ AI' : '❌ Fallback'} - ${result.reason}`);
  }
  
  // Test with different text lengths
  const textLengths = [50, 150, 1000, 10000, 20000];
  
  console.log('\n📏 Testing Text Length Limits:');
  for (const length of textLengths) {
    const longText = 'Sample CV content '.repeat(Math.ceil(length / 18));
    console.log(`\n📄 Testing Text Length: ${longText.length} chars`);
    const result = await ImportConfigChecker.shouldUseAI(longText, {
      ocrConfidence: 85,
      fileName: 'test.pdf'
    });
    console.log(`   Result: ${result.shouldUse ? '✅ AI' : '❌ Fallback'} - ${result.reason}`);
  }
}

// Export functions for browser console usage
if (typeof window !== 'undefined') {
  window.testAllScenarios = testAllScenarios;
  window.testSingleScenario = testSingleScenario;
  window.checkSystemStatus = checkSystemStatus;
  window.testSpecificConditions = testSpecificConditions;
  
  console.log('🧪 CONFIG-DRIVEN IMPORT TESTS LOADED');
  console.log('Usage:');
  console.log('  testAllScenarios() - Test all scenarios');
  console.log('  testSingleScenario("Valid CV - Medium Length") - Test specific scenario');
  console.log('  checkSystemStatus() - Check system configuration');
  console.log('  testSpecificConditions() - Test trigger conditions');
}

export {
  testAllScenarios,
  testSingleScenario,
  checkSystemStatus,
  testSpecificConditions
};