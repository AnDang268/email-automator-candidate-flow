# 🔧 Fix Google Drive "List" Operation Issue

## 🚨 **Issue: Operation "list" không có trong Google Drive node**

### **🔧 Method 1: Use Correct Operation Name**
```bash
1. 📱 Click vào "Operation" dropdown
2. 🔍 Look for these alternatives:
   - "Get All" (most likely)
   - "Search" 
   - "List Files"
   - "Get Many"
```

### **🔧 Method 2: Check Google Drive Node Version**
```bash
1. 📱 Right-click on Google Drive node
2. 🔧 Select "Change Version" hoặc check current version
3. 📊 Try different versions:
   - Version 3 (recommended)
   - Version 2 
   - Version 1
```

### **🔧 Method 3: Reconfigure Node from Scratch**
```bash
1. ❌ Delete current Google Drive node
2. ➕ Add new Google Drive node
3. 🔧 Configure from beginning:
   - Credential: Your Google Drive account
   - Resource: File
   - Operation: Get All / Search / List Files
```

---

## 🎯 **CORRECT CONFIGURATION:**

### **📊 For Google Drive v3 (Latest):**
```bash
🔧 Configuration:
├── Credential: Google Drive OAuth2 API
├── Resource: File
├── Operation: "Get All" (not "list")
├── Options:
│   ├── Fields: files(id,name,size,mimeType,createdTime,modifiedTime)
│   ├── Query Filter: mimeType='application/pdf'
│   └── Max Results: 50
└── Folder ID: Your folder ID
```

### **📊 For Google Drive v2:**
```bash
🔧 Configuration:
├── Credential: Google Drive OAuth2 API
├── Resource: File
├── Operation: "List" (available in v2)
├── Options:
│   ├── Fields: files(id,name,size,mimeType,createdTime,modifiedTime)
│   ├── Query: mimeType='application/pdf'
│   └── Max Results: 50
└── Folder ID: Your folder ID
```

---

## 🚀 **STEP-BY-STEP FIX:**

### **🔧 Quick Fix Steps:**
```bash
1. 📱 Click "Operation" dropdown again
2. 🔍 Look for "Get All" instead of "list"
3. ✅ Select "Get All"
4. 📁 Add Folder ID field:
   - Click "Add Field" 
   - Select "Folder ID"
   - Enter: 1492MrYM3p5qe5AJA2vXjJYj129i6WU9
5. 🔧 Add Query Filter:
   - Click "Add Field"
   - Select "Query" hoặc "Query Filter"  
   - Enter: mimeType='application/pdf'
6. 💾 Save configuration
```

### **🔧 If Still No "Get All" Option:**
```bash
1. ❌ Delete this Google Drive node
2. ➕ Drag new Google Drive node from left panel
3. 🔧 Configure fresh:
   - Type: n8n-nodes-base.googleDrive
   - Version: 3
   - Credential: Your Google Drive OAuth2
   - Resource: File
   - Operation: Get All
```

---

## 🎯 **ALTERNATIVE: Manual Node Configuration**

### **🔧 If GUI doesn't work, update JSON directly:**
```json
{
  "parameters": {
    "operation": "getAll",
    "folderId": "1492MrYM3p5qe5AJA2vXjJYj129i6WU9",
    "options": {
      "fields": "files(id,name,size,mimeType,createdTime,modifiedTime)",
      "queryFilter": "mimeType='application/pdf'",
      "maxResults": 50
    }
  },
  "name": "📂 List All PDF Files",
  "type": "n8n-nodes-base.googleDrive",
  "typeVersion": 3
}
```

---

## 🔍 **CHECK AFTER FIX:**

### **✅ Should look like this:**
```bash
📂 List All PDF Files node:
├── ✅ Credential: Google Drive account (green checkmark)
├── ✅ Resource: File
├── ✅ Operation: Get All (no warning triangle)
├── ✅ Folder ID: Your folder ID
└── ✅ Query Filter: mimeType='application/pdf'
```

### **🎯 Test the node:**
```bash
1. ▶️ Click "Execute Node" 
2. ✅ Should return list of PDF files from your folder
3. 📊 Check output shows file IDs, names, etc.
```

---

## 🚨 **If Still Having Issues:**

### **🔧 Check These:**
```bash
1. 🔑 Credential Authentication:
   - Re-authenticate Google Drive
   - Check OAuth2 scopes include Drive access

2. 📁 Folder Permissions:
   - Make sure folder is accessible
   - Check folder ID is correct

3. 🔧 Node Version Compatibility:
   - Try Google Drive node v2 instead of v3
   - Some operations have different names
``` 