# 🔧 N8N Workflow Error Troubleshooting Guide

## 🚨 **Step 1: Check Credentials**

### **🔑 Google Drive Credentials:**
```bash
1. 📱 Click vào Google Drive node (🔔 hoặc 📥)
2. 🔧 Check credentials section
3. ❌ Nếu hiện "Select Credential" → Need to configure
4. ➕ Add new credential:
   - Type: Google Drive OAuth2 API
   - Authorization URL: https://accounts.google.com/oauth2/authorize
   - Access Token URL: https://oauth2.googleapis.com/token
   - Scope: https://www.googleapis.com/auth/drive
```

### **🗃️ Supabase Credentials:**
```bash
1. 📱 Click vào Supabase node (🔍, 💾, hoặc database nodes)
2. 🔧 Check credentials section  
3. ❌ Nếu hiện "Select Credential" → Need to configure
4. ➕ Add new credential:
   - Host: YOUR_SUPABASE_URL (without https://)
   - Database: postgres
   - User: postgres
   - Password: YOUR_SUPABASE_PASSWORD
   - API Key: YOUR_SUPABASE_ANON_KEY
```

---

## 🚨 **Step 2: Check Node Configurations**

### **📁 Google Drive Folder ID:**
```bash
Current folder ID in workflow: "1492MrYM3p5qe5AJA2vXjJYj129i6WU9"
🔧 Update if different:
1. Go to your Google Drive folder
2. Copy folder ID from URL
3. Update in Google Drive nodes
```

### **🤖 Gemini AI API Key:**
```bash
Current API key in workflow: "AIzaSyDi9U4wdkKP5_eCMDNT_ug-TdmbqgNzxo4"
🔧 Update với your API key:
1. Click vào "🤖 Gemini AI" node
2. Update URL với your Gemini API key
3. URL format: https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=YOUR_API_KEY
```

---

## 🚨 **Step 3: Check Database Tables**

### **🗃️ Verify Tables Exist:**
```sql
-- Check if required tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('documents', 'candidates', 'candidate_profiles');
```

### **📊 Required Tables:**
```sql
-- documents table (required for file deduplication)
CREATE TABLE IF NOT EXISTS documents (
    id SERIAL PRIMARY KEY,
    file_id VARCHAR UNIQUE,
    file_name VARCHAR,
    content TEXT,
    processing_status VARCHAR DEFAULT 'pending',
    candidate_id INTEGER,
    metadata JSONB,
    imported_at TIMESTAMP DEFAULT NOW()
);

-- candidates table  
CREATE TABLE IF NOT EXISTS candidates (
    id SERIAL PRIMARY KEY,
    email VARCHAR UNIQUE,
    full_name VARCHAR,
    phone VARCHAR,
    linkedin_url VARCHAR,
    gender VARCHAR,
    address TEXT,
    status VARCHAR DEFAULT 'pending',
    start_date DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- candidate_profiles table
CREATE TABLE IF NOT EXISTS candidate_profiles (
    id SERIAL PRIMARY KEY,
    candidate_id INTEGER REFERENCES candidates(id),
    birthday DATE,
    marital_status VARCHAR,
    nationality VARCHAR,
    salary_expectation_low INTEGER,
    salary_expectation_high INTEGER,
    experience_years INTEGER DEFAULT 0,
    career_level VARCHAR DEFAULT 'entry_level',
    job_type VARCHAR DEFAULT 'full_time',
    preferred_location VARCHAR,
    preferred_industries VARCHAR,
    career_objectives TEXT,
    language_skills JSONB DEFAULT '{}',
    certs JSONB DEFAULT '[]',
    education JSONB DEFAULT '[]',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🚨 **Step 4: Quick Fixes**

### **🔧 Fix Missing Credentials:**
```bash
1. 📱 Click on any red node
2. 🔍 Look for "Credential" dropdown
3. ➕ Click "Add new credential"  
4. 📝 Fill in correct credentials
5. ✅ Test connection
6. 💾 Save workflow
```

### **🔧 Fix Node References:**
```bash
1. 📱 Click nodes showing errors
2. 🔍 Check "Expression" fields
3. 🔧 Common fixes:
   - $('Node Name').first().json → Use exact node name
   - Missing quotes around strings
   - Incorrect JSON access patterns
```

### **🔧 Fix Missing Connections:**
```bash
1. 📊 Visually inspect workflow
2. 🔗 Look for disconnected nodes
3. ➕ Drag connections between nodes
4. ✅ Ensure proper flow sequence
```

---

## 🚨 **Step 5: Test Individual Nodes**

### **🎯 Test Sequence:**
```bash
1. 🔧 Configure credentials first
2. 📱 Click "📂 List All PDF Files" node
3. ▶️ Click "Execute Node" 
4. ✅ Should return list of files
5. 📱 Continue với next node
6. 🔍 Check each node individually
```

### **📊 Debug Mode:**
```bash
1. 🔧 Settings → Enable "Save Execution Progress"
2. ▶️ Execute workflow
3. 📊 Check execution logs
4. 🔍 Find specific error messages
5. 🛠️ Fix issues one by one
```

---

## 🚨 **Step 6: Common Error Messages & Fixes**

### **❌ "Credential not found"**
```bash
FIX: Reconfigure credentials for that node type
```

### **❌ "Table does not exist"**  
```bash
FIX: Run database migration or create missing tables
```

### **❌ "Invalid expression"**
```bash
FIX: Check node references và JSON access patterns
```

### **❌ "Network error"**
```bash
FIX: Check API endpoints, credentials, và internet connection
```

### **❌ "File not found"**
```bash
FIX: Check Google Drive folder ID và permissions
```

---

## 🎯 **Quick Test Commands:**

### **🔍 Test Google Drive Connection:**
```bash
1. Create simple workflow: Google Drive → List Files
2. Test với your folder ID
3. Should return file list
```

### **🔍 Test Supabase Connection:**
```bash
1. Create simple workflow: Supabase → Execute Query
2. Query: SELECT NOW();
3. Should return current timestamp
```

### **🔍 Test Gemini AI:**
```bash
1. Create simple HTTP request node
2. POST to Gemini API với simple prompt
3. Should return AI response
``` 