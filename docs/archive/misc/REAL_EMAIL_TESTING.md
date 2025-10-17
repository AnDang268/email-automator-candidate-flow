# 📧 Real Email System Testing Guide

## 🚀 Complete Nodemailer Backend Implementation

The system now includes a fully functional **Real Email Sending** capability using **Nodemailer** with **Gmail SMTP** integration.

## 📋 System Architecture

```
Frontend (localhost:5173)
    ↓ API Calls
Backend Email Server (localhost:3001) 
    ↓ SMTP Connection
Gmail SMTP (smtp.gmail.com:587)
    ↓ Real Email Delivery
Recipient Inbox ✉️
```

## 🔧 Setup Steps

### 1. Gmail App Password Setup

1. **Enable 2FA** on your Gmail account (required for App Passwords)
2. Go to [Google Account App Passwords](https://myaccount.google.com/apppasswords)
3. Create a new App Password:
   - Select "Mail" as the app
   - Copy the 16-character password (e.g., `zkic fsfr hpwi osrg`)
4. Update `.env` file in root directory:
   ```env
   GMAIL_APP_PASSWORD=your-16-character-app-password
   GMAIL_USERNAME=your-gmail@gmail.com
   ```

### 2. Start Both Servers

```bash
# Terminal 1: Frontend Development Server
npm run dev
# Runs on http://localhost:5173

# Terminal 2: Backend Email Server  
cd server
npm run dev
# Runs on http://localhost:3001
```

### 3. System Components

#### 🎯 Frontend Components
- **`UnifiedEmailService`**: Central email routing service
- **`RealSMTPService`**: Direct backend API communication
- **`NodemailerEmailDemo`**: Complete testing interface
- **`EmailMethodSwitcher`**: Configuration management

#### 🖥️ Backend Server (`server/index.js`)
- **Express.js** server with CORS enabled
- **Nodemailer** with Gmail SMTP transport
- **Rate limiting** (100 requests/15 minutes)
- **Email templates** system with variables
- **AI content generation** capability
- **HTML/Plaintext** dual format support

## 🧪 Testing Features

### 1. Simple HTML/Plaintext Emails
- Custom HTML content with inline styles
- Corresponding plaintext version
- Custom subject and recipient

### 2. AI-Generated Emails
- **Prompt-based content creation**
- Automatic HTML formatting
- Context-aware email generation
- Multiple email types (welcome, interview, general)

### 3. Professional Templates
- **Welcome Email**: Employee onboarding with company details
- **Interview Invitation**: Candidate scheduling with meeting details
- **Job Offer**: Official offer with salary, start date, location

## 🔍 Testing Workflow

### Access Testing Interface
Navigate to `/email-demo` in your browser while both servers are running.

### Email Method Configuration
1. Go to "Email Settings" in main app
2. Select **DIRECT** method (not N8N)
3. Configure SMTP settings:
   - Host: `smtp.gmail.com`
   - Port: `587`
   - Username: Your Gmail address
   - Password: Your App Password

### Test Real Email Sending
1. **Simple Email Tab**: 
   - Enter recipient email
   - Add HTML content: `<h1>Test Email</h1><p>This is a <strong>real</strong> email!</p>`
   - Add plaintext: `Test Email\n\nThis is a real email!`
   - Click "Send Email"

2. **AI Email Tab**:
   - Enter recipient email
   - Enter prompt: `"Write a welcome email for new employee John Smith joining as Software Developer"`
   - Select email type
   - Click "Generate & Send Email"

3. **Template Tab**:
   - Select template (Welcome/Interview/Job Offer)
   - Fill template variables (name, company, position, etc.)
   - Click "Send Template Email"

## 📊 Expected Results

### ✅ Success Indicators
- **Frontend**: Green toast notification with success message
- **Backend Console**: `Email sent successfully` log with Message ID
- **Email Logs**: Database records with `SENT_REAL` status
- **Recipient Inbox**: Real email received with proper formatting

### ❌ Common Issues & Solutions

#### Gmail Authentication Error
```
Error: Invalid login: 535-5.7.8 Username and Password not accepted
```
**Solution**: 
- Verify 2FA is enabled
- Generate new App Password
- Use Gmail address as username
- Use App Password (not regular password)

#### Backend Server Not Running
```
Failed to fetch - network error
```
**Solution**:
- Start backend server: `cd server && npm run dev`
- Verify server is running on port 3001
- Check for port conflicts

#### CORS Issues
```
Access to fetch blocked by CORS policy
```
**Solution**: Backend already has CORS configured for `http://localhost:5173`

## 🔐 Security Features

- **Rate Limiting**: 100 requests per 15 minutes
- **Input Validation**: Email format validation
- **Error Handling**: Comprehensive error logging
- **Secure Headers**: CORS properly configured
- **Password Security**: Uses Gmail App Password (more secure than regular password)

## 📈 Monitoring & Logs

### Backend Logs
```bash
# Watch backend logs in real-time
cd server && npm run dev

# Look for:
✓ Email server running on http://localhost:3001
✓ Email sent successfully: 250 2.0.0 OK
✓ Message ID: <unique-id@gmail.com>
```

### Database Logs
Check `email_logs` table in Supabase for:
- Status: `SENT_REAL` (success) or `FAILED` (error)
- Error messages with detailed information
- Recipient email and timestamp

## 🎯 Integration Points

### Frontend Integration
```typescript
// Real email sending via UnifiedEmailService
const result = await UnifiedEmailService.sendEmail({
  to: "recipient@example.com",
  subject: "Test Email",
  htmlContent: "<h1>Hello!</h1>",
  textContent: "Hello!"
});
```

### Direct Backend API
```typescript
// Direct backend call
const response = await fetch('http://localhost:3001/send-email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    to: "recipient@example.com",
    subject: "Test",
    htmlContent: "<h1>Hello</h1>",
    aiGenerate: false
  })
});
```

## 🚀 Production Considerations

For production deployment:
1. **Environment Variables**: Move Gmail credentials to secure environment
2. **Backend Hosting**: Deploy Express server (Vercel Functions, Railway, Heroku)
3. **Domain Email**: Consider using custom domain with SMTP
4. **Rate Limiting**: Adjust limits based on usage patterns
5. **Monitoring**: Add email delivery tracking and analytics

---

**🎉 System is now ready for real email testing with full nodemailer integration!**