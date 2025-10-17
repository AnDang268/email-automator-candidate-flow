# 🔐 Authentication Email Service - Hướng dẫn sử dụng

Hệ thống email authentication đã được nâng cấp với template system mới và bảo mật cao.

## 📋 Tổng quan

Authentication Email Service hỗ trợ:

- ✅ **Kích hoạt tài khoản** - Email xác thực tài khoản mới
- 🔒 **Đặt lại mật khẩu** - Email reset password với bảo mật cao
- 🔍 **Quên mật khẩu** - Email hướng dẫn khôi phục chi tiết
- 🔐 **Xác thực 2FA** - Email mã xác thực hai yếu tố

### 🗄️ **Template Database Requirement**

**QUAN TRỌNG**: Service này bắt buộc sử dụng template từ bảng `email_templates` trong database. Không sử dụng template hardcode!

Templates được lưu trữ với các code:
- `TEMPLATE_ACCOUNT_ACTIVATION` - Kích hoạt tài khoản
- `TEMPLATE_PASSWORD_RESET` - Đặt lại mật khẩu
- `TEMPLATE_FORGOT_PASSWORD` - Quên mật khẩu
- `TEMPLATE_TWO_FACTOR_AUTH` - Xác thực 2FA

## 🚀 Cách sử dụng

### 1. Import Service

```typescript
import { authEmailService, AuthEmailRequest } from '@/services/authEmailService';
```

### 2. Gửi Email Kích Hoạt Tài Khoản

```typescript
// Cách sử dụng mới (với template)
const activationRequest: AuthEmailRequest = {
  user: {
    id: 'user-uuid',
    email: 'user@example.com',
    name: 'Nguyễn Văn A'
  },
  type: 'activation',
  metadata: {
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0...',
    deviceInfo: 'Chrome on Windows'
  },
  expirationMinutes: 1440 // 24 giờ
};

const result = await authEmailService.sendAccountActivationEmail(activationRequest);

if (result.success) {
  console.log('✅ Email kích hoạt đã gửi:', result.data?.messageId);
  console.log('🔑 Token:', result.data?.token);
  console.log('⏰ Hết hạn:', result.data?.expiresAt);
}
```

```typescript
// Cách sử dụng cũ (backward compatibility)
const success = await AuthEmailService.sendActivationEmail(
  'user@example.com',
  'Nguyễn Văn A',
  'optional-token'
);
```

### 3. Gửi Email Đặt Lại Mật Khẩu

```typescript
const resetRequest: AuthEmailRequest = {
  user: {
    id: 'user-uuid',
    email: 'user@example.com',
    name: 'Nguyễn Văn A'
  },
  type: 'password_reset',
  metadata: {
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0...',
    location: 'Ho Chi Minh City, Vietnam'
  },
  expirationMinutes: 60, // 1 giờ
  customVariables: {
    // Có thể override các biến template
    supportEmail: 'custom-support@company.com'
  }
};

const result = await authEmailService.sendPasswordResetEmail(resetRequest);
```

### 4. Gửi Email Quên Mật Khẩu

```typescript
const forgotRequest: AuthEmailRequest = {
  user: {
    id: 'user-uuid',
    email: 'user@example.com',
    name: 'Nguyễn Văn A'
  },
  type: 'forgot_password',
  expirationMinutes: 120 // 2 giờ
};

const result = await authEmailService.sendForgotPasswordEmail(forgotRequest);
```

### 5. Gửi Email Xác Thực 2FA

```typescript
// Tạo mã 2FA
const authCode = AuthEmailService.generateTwoFactorCode(); // "123456"

const twoFARequest: AuthEmailRequest & { authCode: string } = {
  user: {
    id: 'user-uuid',
    email: 'user@example.com',
    name: 'Nguyễn Văn A'
  },
  type: '2fa',
  authCode: authCode,
  metadata: {
    ipAddress: '192.168.1.100',
    deviceInfo: 'iPhone 15 Pro',
    location: 'Ho Chi Minh City'
  },
  expirationMinutes: 10 // 10 phút
};

const result = await authEmailService.sendTwoFactorAuthEmail(twoFARequest);
```

## 🛠️ Quản Lý Token

### Xác Minh Token

```typescript
// Xác minh token bất kỳ
const tokenResult = await authEmailService.verifyAuthToken('token-string');

if (tokenResult.success && tokenResult.data) {
  const token = tokenResult.data;
  console.log('✅ Token hợp lệ:', token.token_type);
  console.log('👤 User ID:', token.user_id);
  console.log('⏰ Hết hạn:', token.expires_at);
} else {
  console.log('❌ Token không hợp lệ hoặc đã hết hạn');
}

// Xác minh token cho loại cụ thể
const activationTokenResult = await authEmailService.verifyAuthToken(
  'token-string',
  'activation'
);
```

### Đánh Dấu Token Đã Sử Dụng

```typescript
await authEmailService.markTokenAsUsed('token-string');
```

### Hủy Tất Cả Token Của User

```typescript
// Hủy tất cả token
await authEmailService.revokeUserTokens('user-uuid');

// Hủy token loại cụ thể
await authEmailService.revokeUserTokens('user-uuid', 'password_reset');
```

### Dọn Dẹp Token Hết Hạn

```typescript
const deletedCount = await authEmailService.cleanupExpiredTokens();
console.log(`🗑️ Đã xóa ${deletedCount.data} token hết hạn`);
```

## 📊 Thống Kê & Báo Cáo

### Thống Kê Token Của User

```typescript
const stats = await authEmailService.getUserAuthStats('user-uuid');

if (stats.success) {
  console.log('📊 Thống kê token:', {
    totalTokens: stats.data?.totalTokens,
    activeTokens: stats.data?.activeTokens,
    lastActivity: stats.data?.lastActivity,
    tokensByType: stats.data?.tokensByType
  });
}
```

### Lịch Sử Email Authentication

```typescript
const history = await authEmailService.getUserEmailHistory('user-uuid', 20);

if (history.success) {
  history.data?.forEach(email => {
    console.log(`📧 ${email.template_code}: ${email.status} (${email.sent_at})`);
  });
}
```

## 🎨 Customization

### Override Variables Trong Template

```typescript
const customRequest: AuthEmailRequest = {
  user: { /* ... */ },
  type: 'activation',
  customVariables: {
    companyName: 'CÔNG TY ABC',
    supportEmail: 'hotro@abc.com',
    supportPhone: '1900-1234',
    companyAddress: 'Địa chỉ tùy chỉnh',
    // Thêm variables tùy chỉnh
    specialMessage: 'Chào mừng bạn đến với hệ thống mới!'
  }
};
```

### Validate Template Tồn Tại

```typescript
// Validate từng template
const isValid = await authEmailService.validateTemplate('TEMPLATE_ACCOUNT_ACTIVATION');
console.log('Template hợp lệ:', isValid.data);

// Validate tất cả authentication templates
const allValid = await authEmailService.validateAllAuthTemplates();
if (allValid.success) {
  console.log('All templates valid:', allValid.data?.valid);
  console.log('Available:', allValid.data?.availableTemplates);
  console.log('Missing:', allValid.data?.missingTemplates);
}
```

### Đảm Bảo Templates Trong Database

Trước khi sử dụng, hãy chắc chắn templates đã được migrate:

```bash
# Run migration để thêm authentication templates
npx supabase db push

# Hoặc kiểm tra bằng code
const validation = await authEmailService.validateAllAuthTemplates();
if (!validation.data?.valid) {
  console.error('Missing templates:', validation.data?.missingTemplates);
  // Templates cần được thêm vào database
}
```

## 🔒 Bảo Mật

### Token Security Features

- **SHA-256 Hashing**: Token được hash trước khi lưu database
- **Single Use**: Mỗi token chỉ sử dụng được 1 lần
- **Time-based Expiration**: Token tự động hết hạn
- **Type-specific**: Token chỉ hoạt động cho mục đích cụ thể
- **User Isolation**: Token chỉ thuộc về 1 user

### Best Practices

1. **Luôn đặt thời gian hết hạn phù hợp**:
   - Activation: 24 giờ
   - Password Reset: 1 giờ
   - Forgot Password: 2 giờ
   - 2FA: 10 phút

2. **Log metadata quan trọng**:
   - IP address
   - User agent
   - Device info
   - Location

3. **Dọn dẹp token định kỳ**:
   ```typescript
   // Chạy hàng ngày
   await authEmailService.cleanupExpiredTokens();
   ```

## 🧪 Testing

### Test Template Sending

```typescript
// Test trong môi trường development
const testRequest: AuthEmailRequest = {
  user: {
    id: 'test-user',
    email: 'test@example.com',
    name: 'Test User'
  },
  type: 'activation',
  metadata: {
    ipAddress: '127.0.0.1',
    deviceInfo: 'Test Environment'
  }
};

const result = await authEmailService.sendAccountActivationEmail(testRequest);
console.log('Test result:', result);
```

## ⚡ Performance Tips

1. **Batch Operations**: Dọn dẹp token hàng loạt
2. **Index Optimization**: Database đã được tối ưu với indexes
3. **Caching**: Template service có cache tự động
4. **Connection Pooling**: Sử dụng connection pool cho database

## 🚨 Error Handling

```typescript
try {
  const result = await authEmailService.sendAccountActivationEmail(request);

  if (!result.success) {
    console.error('❌ Lỗi gửi email:', result.error);
    // Handle error appropriately
  }
} catch (error) {
  console.error('💥 Exception:', error);
  // Handle exception
}
```

## 📚 Template Variables Reference

### Account Activation Variables
- `userName`, `userEmail`, `activationLink`
- `expirationTime`, `companyName`
- `supportEmail`, `supportPhone`, `companyAddress`

### Password Reset Variables
- `userName`, `userEmail`, `resetLink`
- `expirationTime`, `requestTime`, `requestIP`
- `companyName`, `supportEmail`, `supportPhone`

### Forgot Password Variables
- `userName`, `userEmail`, `recoveryLink`
- `expirationTime`, `companyName`
- `supportEmail`, `supportPhone`

### 2FA Variables
- `userName`, `userEmail`, `authCode`
- `expirationMinutes`, `generationTime`
- `deviceInfo`, `loginIP`, `loginTime`, `location`
- `companyName`, `supportEmail`, `supportPhone`

---

✨ **Hệ thống authentication email hiện đã hoàn chỉnh với template đẹp và bảo mật cao!**