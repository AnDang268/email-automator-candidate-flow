# 🚀 API EXAMPLES - HR EMAIL AUTOMATION

## 📋 MỤC LỤC
- [1. Email Phỏng Vấn](#1-email-phỏng-vấn)
- [2. Email Tạo Tài Khoản](#2-email-tạo-tài-khoản)
- [3. Email Reset Mật Khẩu](#3-email-reset-mật-khẩu)
- [4. Integration Examples](#4-integration-examples)

## 1. EMAIL PHỎNG VẤN

### 🔹 Phỏng Vấn Vòng 1
```javascript
// JavaScript/Node.js
const payload = {
  email_type: "INTERVIEW",
  body: {
    record: {
      payload: {
        new_record: {
          id: "6c9a3400-0641-43dd-bbc7-30ca95144211",
          status: "INTERVIEW_ROUND_1",
          candidate_id: "8a608879-a1e6-41ed-bcd2-031be5539fac",
          position: "Senior Backend Developer (.NET)",
          department: "IT Department",
          current_interview_round: 1,
          interview_date: "2025-01-20T10:00:00Z",
          interview_location: "66 An Dương Vương, P. An Lạc, TP. HCM",
          interviewer: "Trưởng phòng IT",
          hr_handler: "Chị Ngọc"
        }
      }
    }
  }
};

const response = await fetch('https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(payload)
});

const result = await response.json();
console.log('Email sent:', result);
```

### 🔹 Phỏng Vấn Vòng 2
```python
# Python
import requests

payload = {
    "email_type": "INTERVIEW",
    "body": {
        "record": {
            "payload": {
                "new_record": {
                    "id": "6c9a3400-0641-43dd-bbc7-30ca95144211",
                    "status": "INTERVIEW_ROUND_2",
                    "candidate_id": "8a608879-a1e6-41ed-bcd2-031be5539fac",
                    "position": "Senior Frontend Developer (React)",
                    "department": "IT Department",
                    "current_interview_round": 2,
                    "interview_date": "2025-01-22T14:00:00Z",
                    "interview_location": "Phòng họp tầng 3",
                    "interviewer": "Technical Lead & Team Members"
                }
            }
        }
    }
}

response = requests.post(
    'https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced',
    json=payload
)

print(f"Response: {response.json()}")
```

### 🔹 Phỏng Vấn Vòng 3 (Cuối)
```bash
# cURL
curl -X POST https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced \
  -H "Content-Type: application/json" \
  -d '{
    "email_type": "INTERVIEW",
    "body": {
      "record": {
        "payload": {
          "new_record": {
            "id": "6c9a3400-0641-43dd-bbc7-30ca95144211",
            "status": "INTERVIEW_ROUND_3",
            "candidate_id": "8a608879-a1e6-41ed-bcd2-031be5539fac",
            "position": "Senior Full-Stack Developer",
            "department": "IT Department",
            "current_interview_round": 3,
            "interview_date": "2025-01-25T09:00:00Z",
            "interview_location": "Phòng Giám đốc",
            "interviewer": "Ban Giám đốc"
          }
        }
      }
    }
  }'
```

## 2. EMAIL TẠO TÀI KHOẢN

### 🔹 Nhân Viên Mới
```javascript
// React/Next.js Component
const createEmployeeAccount = async (employeeData) => {
  const payload = {
    email_type: "ACCOUNT_CREATION",
    user_id: employeeData.id,
    email: employeeData.work_email,
    full_name: employeeData.full_name,
    temporary_password: generateSecurePassword(),
    login_url: "https://hrms.kienthanhtin.com",
    department: employeeData.department
  };

  try {
    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        webhook_url: 'https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced',
        payload
      })
    });

    if (response.ok) {
      toast.success('Email tạo tài khoản đã được gửi!');
    }
  } catch (error) {
    toast.error('Có lỗi khi gửi email: ' + error.message);
  }
};

// Usage
await createEmployeeAccount({
  id: "new-emp-uuid",
  work_email: "nguyenvana@kienthanhtin.com",
  full_name: "Nguyễn Văn An",
  department: "IT Department"
});
```

### 🔹 Bulk Account Creation
```python
# Python - Tạo hàng loạt tài khoản
import requests
import uuid
from concurrent.futures import ThreadPoolExecutor

def create_account_email(employee):
    payload = {
        "email_type": "ACCOUNT_CREATION",
        "user_id": str(uuid.uuid4()),
        "email": employee['email'],
        "full_name": employee['name'],
        "temporary_password": f"Temp{employee['employee_id']}!",
        "login_url": "https://hrms.kienthanhtin.com",
        "department": employee['department']
    }
    
    response = requests.post(
        'https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced',
        json=payload
    )
    
    return {"employee": employee['name'], "status": response.status_code}

# Danh sách nhân viên mới
new_employees = [
    {"name": "Nguyễn Văn An", "email": "nva@company.com", "employee_id": "NV001", "department": "IT"},
    {"name": "Trần Thị Bình", "email": "ttb@company.com", "employee_id": "NV002", "department": "HR"},
    {"name": "Lê Văn Cường", "email": "lvc@company.com", "employee_id": "NV003", "department": "Sales"}
]

# Gửi email song song
with ThreadPoolExecutor(max_workers=3) as executor:
    results = list(executor.map(create_account_email, new_employees))

for result in results:
    print(f"Employee {result['employee']}: Status {result['status']}")
```

## 3. EMAIL RESET MẬT KHẨU

### 🔹 Reset Password Request
```php
<?php
// PHP Laravel Example
use Illuminate\Support\Str;
use Carbon\Carbon;

class PasswordResetController extends Controller
{
    public function sendResetEmail(Request $request)
    {
        $user = User::where('email', $request->email)->first();
        
        if (!$user) {
            return response()->json(['error' => 'User not found'], 404);
        }

        // Tạo reset token
        $resetToken = Str::random(64);
        $resetCode = rand(100000, 999999);
        $expiryTime = Carbon::now()->addMinutes(30);

        // Lưu vào database
        DB::table('password_resets')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => $resetToken,
                'code' => $resetCode,
                'expires_at' => $expiryTime,
                'created_at' => now()
            ]
        );

        // Gửi email qua N8N
        $payload = [
            'email_type' => 'PASSWORD_RESET',
            'user_id' => $user->id,
            'email' => $user->email,
            'full_name' => $user->full_name,
            'reset_token' => $resetToken,
            'reset_code' => $resetCode,
            'reset_url' => url("/reset-password?token={$resetToken}"),
            'expiry_time' => $expiryTime->toISOString()
        ];

        $response = Http::post('https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced', $payload);

        if ($response->successful()) {
            return response()->json([
                'message' => 'Email reset mật khẩu đã được gửi',
                'expires_in_minutes' => 30
            ]);
        }

        return response()->json(['error' => 'Không thể gửi email'], 500);
    }
}
?>
```

### 🔹 Reset với Security Code
```javascript
// Node.js Express
const crypto = require('crypto');

app.post('/api/password-reset', async (req, res) => {
  const { email } = req.body;
  
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'Email không tồn tại' });
    }

    // Tạo mã bảo mật
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiryTime = new Date(Date.now() + 30 * 60 * 1000); // 30 phút

    // Lưu vào Redis với TTL
    await redis.setex(`reset:${user.id}`, 1800, JSON.stringify({
      token: resetToken,
      code: resetCode,
      email: user.email
    }));

    // Payload gửi N8N
    const payload = {
      email_type: 'PASSWORD_RESET',
      user_id: user.id,
      email: user.email,
      full_name: user.full_name,
      reset_token: resetToken,
      reset_code: resetCode,
      reset_url: `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`,
      expiry_time: expiryTime.toISOString()
    };

    const response = await fetch('https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      res.json({
        success: true,
        message: 'Email reset mật khẩu đã được gửi',
        expires_at: expiryTime
      });
    } else {
      throw new Error('N8N webhook failed');
    }

  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ error: 'Có lỗi xảy ra khi gửi email' });
  }
});
```

## 4. INTEGRATION EXAMPLES

### 🔹 Supabase Trigger Integration
```sql
-- Supabase Function cho auto email
CREATE OR REPLACE FUNCTION trigger_interview_email()
RETURNS TRIGGER AS $$
DECLARE
    webhook_payload JSONB;
BEGIN
    -- Chỉ gửi email khi status thay đổi thành INTERVIEW_ROUND_*
    IF NEW.status LIKE 'INTERVIEW_ROUND_%' AND (OLD.status IS NULL OR OLD.status != NEW.status) THEN
        
        -- Tạo payload
        webhook_payload := jsonb_build_object(
            'email_type', 'INTERVIEW',
            'body', jsonb_build_object(
                'record', jsonb_build_object(
                    'payload', jsonb_build_object(
                        'new_record', to_jsonb(NEW)
                    )
                )
            )
        );

        -- Gửi webhook qua pg_net (nếu có)
        PERFORM net.http_post(
            url := 'https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced',
            headers := '{"Content-Type": "application/json"}'::jsonb,
            body := webhook_payload
        );
        
        -- Hoặc insert vào webhook_queue để xử lý sau
        INSERT INTO webhook_queue (
            table_name,
            operation,
            payload,
            created_at
        ) VALUES (
            'applications',
            'UPDATE',
            webhook_payload,
            NOW()
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Tạo trigger
CREATE TRIGGER applications_interview_email_trigger
    AFTER UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION trigger_interview_email();
```

### 🔹 React Hook for Email Integration
```typescript
// TypeScript React Hook
import { useState, useCallback } from 'react';

interface EmailPayload {
  email_type: 'INTERVIEW' | 'ACCOUNT_CREATION' | 'PASSWORD_RESET';
  [key: string]: any;
}

interface EmailResponse {
  success: boolean;
  message: string;
  details?: any;
}

export const useEmailAutomation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendEmail = useCallback(async (payload: EmailPayload): Promise<EmailResponse> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: EmailResponse = await response.json();
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  // Convenience methods
  const sendInterviewEmail = useCallback((applicationData: any) => {
    return sendEmail({
      email_type: 'INTERVIEW',
      body: {
        record: {
          payload: {
            new_record: applicationData
          }
        }
      }
    });
  }, [sendEmail]);

  const sendAccountCreationEmail = useCallback((userData: any) => {
    return sendEmail({
      email_type: 'ACCOUNT_CREATION',
      ...userData
    });
  }, [sendEmail]);

  const sendPasswordResetEmail = useCallback((resetData: any) => {
    return sendEmail({
      email_type: 'PASSWORD_RESET',
      ...resetData
    });
  }, [sendEmail]);

  return {
    sendEmail,
    sendInterviewEmail,
    sendAccountCreationEmail,
    sendPasswordResetEmail,
    loading,
    error,
  };
};

// Usage in component
const InterviewManagement = () => {
  const { sendInterviewEmail, loading, error } = useEmailAutomation();

  const handleSendRound1Email = async (application: any) => {
    try {
      const result = await sendInterviewEmail({
        ...application,
        status: 'INTERVIEW_ROUND_1',
        current_interview_round: 1
      });
      
      if (result.success) {
        toast.success('Email phỏng vấn vòng 1 đã được gửi!');
      }
    } catch (error) {
      toast.error('Không thể gửi email: ' + error.message);
    }
  };

  return (
    <div>
      {loading && <p>Đang gửi email...</p>}
      {error && <p className="error">Lỗi: {error}</p>}
      {/* UI components */}
    </div>
  );
};
```

### 🔹 Monitoring & Analytics
```javascript
// Analytics tracking
const trackEmailSent = async (emailData) => {
  // Google Analytics 4
  gtag('event', 'email_sent', {
    event_category: 'hr_automation',
    event_label: emailData.template_used,
    custom_parameters: {
      email_type: emailData.processing_type,
      recipient_domain: emailData.to.split('@')[1],
      round_number: emailData.current_round || null
    }
  });

  // Custom analytics
  await fetch('/api/analytics/email-sent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timestamp: new Date().toISOString(),
      template: emailData.template_used,
      type: emailData.processing_type,
      success: true,
      execution_time_ms: emailData.execution_time
    })
  });
};
```

## 🧪 TESTING UTILITIES

### 🔹 Test Data Generator
```javascript
// Generate test data for different scenarios
const generateTestData = {
  interviewRound1: () => ({
    email_type: "INTERVIEW",
    body: {
      record: {
        payload: {
          new_record: {
            id: "test-" + Date.now(),
            status: "INTERVIEW_ROUND_1",
            candidate_id: "test-candidate-" + Date.now(),
            position: "Test Position",
            current_interview_round: 1,
            interview_date: new Date(Date.now() + 7*24*60*60*1000).toISOString()
          }
        }
      }
    }
  }),

  accountCreation: () => ({
    email_type: "ACCOUNT_CREATION",
    user_id: "test-user-" + Date.now(),
    email: `test${Date.now()}@example.com`,
    full_name: "Test User",
    temporary_password: "TestPass123!",
    login_url: "https://test.hrms.com"
  }),

  passwordReset: () => ({
    email_type: "PASSWORD_RESET",
    user_id: "test-user-" + Date.now(),
    email: `test${Date.now()}@example.com`,
    full_name: "Test User",
    reset_token: "test-token-" + Date.now(),
    reset_code: "123456",
    reset_url: "https://test.hrms.com/reset"
  })
};

// Test runner
const runTests = async () => {
  const tests = [
    { name: 'Interview Round 1', data: generateTestData.interviewRound1() },
    { name: 'Account Creation', data: generateTestData.accountCreation() },
    { name: 'Password Reset', data: generateTestData.passwordReset() }
  ];

  for (const test of tests) {
    console.log(`Testing ${test.name}...`);
    try {
      const response = await fetch('https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(test.data)
      });
      
      const result = await response.json();
      console.log(`✅ ${test.name}: ${result.success ? 'PASSED' : 'FAILED'}`);
    } catch (error) {
      console.log(`❌ ${test.name}: ERROR - ${error.message}`);
    }
  }
};
```

---

*File này chứa các ví dụ thực tế để tích hợp với hệ thống HR Email Automation*
*Cập nhật lần cuối: 2025-01-15*