/**
 * 🧪 Authentication Email Service Test
 *
 * Test tất cả chức năng email authentication
 */

import { authEmailService, AuthEmailRequest } from '../services/authEmailService';

// Test configuration
const TEST_USER = {
  id: 'test-user-123',
  email: 'test@kienthanhtin.com',
  name: 'Nguyễn Test User'
};

const TEST_METADATA = {
  ipAddress: '192.168.1.100',
  userAgent: 'Mozilla/5.0 (Test Browser)',
  deviceInfo: 'Test Device - Chrome',
  location: 'Ho Chi Minh City, Vietnam'
};

/**
 * Test Account Activation Email
 */
export async function testAccountActivationEmail() {
  console.log('🧪 Testing Account Activation Email...');

  const request: AuthEmailRequest = {
    user: TEST_USER,
    type: 'activation',
    metadata: TEST_METADATA,
    expirationMinutes: 1440, // 24 hours
    customVariables: {
      companyName: 'CÔNG TY TEST',
      supportEmail: 'test-support@kienthanhtin.com'
    }
  };

  try {
    const result = await authEmailService.sendAccountActivationEmail(request);

    if (result.success) {
      console.log('✅ Account activation email sent successfully!');
      console.log('   📧 Message ID:', result.data?.messageId);
      console.log('   🔑 Token:', result.data?.token?.substring(0, 10) + '...');
      console.log('   ⏰ Expires at:', result.data?.expiresAt);

      // Test token verification
      if (result.data?.token) {
        await testTokenVerification(result.data.token, 'activation');
      }

      return result.data?.token;
    } else {
      console.error('❌ Failed to send activation email:', result.error);
      return null;
    }
  } catch (error) {
    console.error('💥 Exception in activation email test:', error);
    return null;
  }
}

/**
 * Test Password Reset Email
 */
export async function testPasswordResetEmail() {
  console.log('🧪 Testing Password Reset Email...');

  const request: AuthEmailRequest = {
    user: TEST_USER,
    type: 'password_reset',
    metadata: TEST_METADATA,
    expirationMinutes: 60, // 1 hour
  };

  try {
    const result = await authEmailService.sendPasswordResetEmail(request);

    if (result.success) {
      console.log('✅ Password reset email sent successfully!');
      console.log('   📧 Message ID:', result.data?.messageId);
      console.log('   🔑 Token:', result.data?.token?.substring(0, 10) + '...');
      console.log('   ⏰ Expires at:', result.data?.expiresAt);

      return result.data?.token;
    } else {
      console.error('❌ Failed to send password reset email:', result.error);
      return null;
    }
  } catch (error) {
    console.error('💥 Exception in password reset email test:', error);
    return null;
  }
}

/**
 * Test Forgot Password Email
 */
export async function testForgotPasswordEmail() {
  console.log('🧪 Testing Forgot Password Email...');

  const request: AuthEmailRequest = {
    user: TEST_USER,
    type: 'forgot_password',
    metadata: TEST_METADATA,
    expirationMinutes: 120, // 2 hours
  };

  try {
    const result = await authEmailService.sendForgotPasswordEmail(request);

    if (result.success) {
      console.log('✅ Forgot password email sent successfully!');
      console.log('   📧 Message ID:', result.data?.messageId);
      console.log('   🔑 Token:', result.data?.token?.substring(0, 10) + '...');
      console.log('   ⏰ Expires at:', result.data?.expiresAt);

      return result.data?.token;
    } else {
      console.error('❌ Failed to send forgot password email:', result.error);
      return null;
    }
  } catch (error) {
    console.error('💥 Exception in forgot password email test:', error);
    return null;
  }
}

/**
 * Test Two-Factor Authentication Email
 */
export async function testTwoFactorAuthEmail() {
  console.log('🧪 Testing Two-Factor Authentication Email...');

  const authCode = authEmailService.generateTwoFactorCode();
  console.log('   📱 Generated 2FA code:', authCode);

  const request = {
    user: TEST_USER,
    type: 'activation' as const,
    authCode: authCode,
    metadata: TEST_METADATA,
    expirationMinutes: 10, // 10 minutes
  };

  try {
    const result = await authEmailService.sendTwoFactorAuthEmail(request);

    if (result.success) {
      console.log('✅ 2FA email sent successfully!');
      console.log('   📧 Message ID:', result.data?.messageId);
      console.log('   🔑 Token:', result.data?.token?.substring(0, 10) + '...');
      console.log('   ⏰ Expires at:', result.data?.expiresAt);

      return result.data?.token;
    } else {
      console.error('❌ Failed to send 2FA email:', result.error);
      return null;
    }
  } catch (error) {
    console.error('💥 Exception in 2FA email test:', error);
    return null;
  }
}

/**
 * Test Token Verification
 */
export async function testTokenVerification(token: string, expectedType?: string) {
  console.log('🧪 Testing Token Verification...');

  try {
    const result = await authEmailService.verifyAuthToken(token, expectedType);

    if (result.success && result.data) {
      console.log('✅ Token verified successfully!');
      console.log('   🔑 Token type:', result.data.token_type);
      console.log('   👤 User ID:', result.data.user_id);
      console.log('   ⏰ Expires at:', result.data.expires_at);
      console.log('   📊 Metadata:', result.data.metadata);

      return result.data;
    } else {
      console.log('❌ Token verification failed or token invalid');
      return null;
    }
  } catch (error) {
    console.error('💥 Exception in token verification test:', error);
    return null;
  }
}

/**
 * Test Token Usage and Revocation
 */
export async function testTokenManagement(token: string) {
  console.log('🧪 Testing Token Management...');

  try {
    // Mark token as used
    console.log('   📝 Marking token as used...');
    const markResult = await authEmailService.markTokenAsUsed(token);

    if (markResult.success) {
      console.log('   ✅ Token marked as used successfully');

      // Try to verify used token (should fail)
      console.log('   🔍 Verifying used token (should fail)...');
      const verifyResult = await authEmailService.verifyAuthToken(token);

      if (!verifyResult.data) {
        console.log('   ✅ Used token correctly rejected');
      } else {
        console.log('   ❌ Used token was still valid (unexpected)');
      }
    } else {
      console.error('   ❌ Failed to mark token as used:', markResult.error);
    }
  } catch (error) {
    console.error('💥 Exception in token management test:', error);
  }
}

/**
 * Test User Statistics
 */
export async function testUserStats() {
  console.log('🧪 Testing User Statistics...');

  try {
    const statsResult = await authEmailService.getUserAuthStats(TEST_USER.id);

    if (statsResult.success) {
      console.log('✅ User statistics retrieved successfully!');
      console.log('   📊 Total tokens:', statsResult.data?.totalTokens);
      console.log('   🔄 Active tokens:', statsResult.data?.activeTokens);
      console.log('   ⏰ Last activity:', statsResult.data?.lastActivity);
      console.log('   📈 Tokens by type:', statsResult.data?.tokensByType);
    } else {
      console.error('❌ Failed to get user statistics:', statsResult.error);
    }
  } catch (error) {
    console.error('💥 Exception in user stats test:', error);
  }
}

/**
 * Test Email History
 */
export async function testEmailHistory() {
  console.log('🧪 Testing Email History...');

  try {
    const historyResult = await authEmailService.getUserEmailHistory(TEST_USER.id, 5);

    if (historyResult.success) {
      console.log('✅ Email history retrieved successfully!');
      console.log(`   📧 Found ${historyResult.data?.length} email records`);

      historyResult.data?.forEach((email, index) => {
        console.log(`   ${index + 1}. ${email.template_code}: ${email.status} (${email.sent_at})`);
      });
    } else {
      console.error('❌ Failed to get email history:', historyResult.error);
    }
  } catch (error) {
    console.error('💥 Exception in email history test:', error);
  }
}

/**
 * Test Cleanup Operations
 */
export async function testCleanupOperations() {
  console.log('🧪 Testing Cleanup Operations...');

  try {
    // Test expired token cleanup
    console.log('   🗑️ Testing expired token cleanup...');
    const cleanupResult = await authEmailService.cleanupExpiredTokens();

    if (cleanupResult.success) {
      console.log(`   ✅ Cleaned up ${cleanupResult.data} expired tokens`);
    } else {
      console.error('   ❌ Failed to cleanup expired tokens:', cleanupResult.error);
    }

    // Test user token revocation
    console.log('   🚫 Testing user token revocation...');
    const revokeResult = await authEmailService.revokeUserTokens(TEST_USER.id);

    if (revokeResult.success) {
      console.log(`   ✅ Revoked ${revokeResult.data} user tokens`);
    } else {
      console.error('   ❌ Failed to revoke user tokens:', revokeResult.error);
    }
  } catch (error) {
    console.error('💥 Exception in cleanup operations test:', error);
  }
}

/**
 * Test Template Validation
 */
export async function testTemplateValidation() {
  console.log('🧪 Testing Template Validation...');

  // Test individual template validation
  const templates = [
    'TEMPLATE_ACCOUNT_ACTIVATION',
    'TEMPLATE_PASSWORD_RESET',
    'TEMPLATE_FORGOT_PASSWORD',
    'TEMPLATE_TWO_FACTOR_AUTH',
    'TEMPLATE_NONEXISTENT'
  ];

  console.log('   📝 Individual template validation:');
  for (const templateCode of templates) {
    try {
      const isValid = await authEmailService.validateTemplate(templateCode);
      console.log(`   ${isValid.data ? '✅' : '❌'} ${templateCode}: ${isValid.data ? 'Valid' : 'Invalid'}`);
    } catch (error) {
      console.error(`   💥 Error validating ${templateCode}:`, error);
    }
  }

  // Test all authentication templates validation
  console.log('\n   📋 All authentication templates validation:');
  try {
    const validationResult = await authEmailService.validateAllAuthTemplates();

    if (validationResult.success) {
      const data = validationResult.data!;
      console.log(`   ${data.valid ? '✅' : '❌'} All authentication templates: ${data.valid ? 'Valid' : 'Missing templates'}`);

      if (data.availableTemplates.length > 0) {
        console.log(`   ✅ Available templates (${data.availableTemplates.length}):`, data.availableTemplates.join(', '));
      }

      if (data.missingTemplates.length > 0) {
        console.log(`   ❌ Missing templates (${data.missingTemplates.length}):`, data.missingTemplates.join(', '));
        console.log('      💡 Run migration: npx supabase db push to add missing templates');
      }
    } else {
      console.error('   ❌ Failed to validate authentication templates:', validationResult.error);
    }
  } catch (error) {
    console.error('   💥 Error in all templates validation:', error);
  }
}

/**
 * Run All Tests
 */
export async function runAllAuthEmailTests() {
  console.log('🚀 Starting Authentication Email Service Tests...\n');

  const tokens: string[] = [];

  // Test email sending
  console.log('='.repeat(60));
  console.log('📧 EMAIL SENDING TESTS');
  console.log('='.repeat(60));

  const activationToken = await testAccountActivationEmail();
  if (activationToken) tokens.push(activationToken);

  console.log('');
  const resetToken = await testPasswordResetEmail();
  if (resetToken) tokens.push(resetToken);

  console.log('');
  const forgotToken = await testForgotPasswordEmail();
  if (forgotToken) tokens.push(forgotToken);

  console.log('');
  const twoFAToken = await testTwoFactorAuthEmail();
  if (twoFAToken) tokens.push(twoFAToken);

  // Test token management
  console.log('\n' + '='.repeat(60));
  console.log('🔑 TOKEN MANAGEMENT TESTS');
  console.log('='.repeat(60));

  if (tokens.length > 0) {
    await testTokenManagement(tokens[0]);
  }

  // Test statistics and history
  console.log('\n' + '='.repeat(60));
  console.log('📊 STATISTICS & HISTORY TESTS');
  console.log('='.repeat(60));

  await testUserStats();
  console.log('');
  await testEmailHistory();

  // Test validation and cleanup
  console.log('\n' + '='.repeat(60));
  console.log('🔧 VALIDATION & CLEANUP TESTS');
  console.log('='.repeat(60));

  await testTemplateValidation();
  console.log('');
  await testCleanupOperations();

  console.log('\n🎉 All Authentication Email Service Tests Completed!');
}

// Export for direct execution
if (require.main === module) {
  runAllAuthEmailTests().catch(console.error);
}