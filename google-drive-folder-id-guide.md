# 🔧 Google Drive Folder ID Configuration Guide

## 📋 Current Folder URL Analysis
Your Google Drive URL: `drive.google.com/drive/u/2/folders/1492MrYM3p5qe5AJA2vXjYj129i6WU9`

**EXTRACT FOLDER ID:**
```
URL: drive.google.com/drive/u/2/folders/1492MrYM3p5qe5AJA2vXjYj129i6WU9
                                      ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
                                      THIS IS YOUR FOLDER ID
```

## ✅ Your Correct Folder ID: 
```
1492MrYM3p5qe5AJA2vXjYj129i6WU9
```

## 🔧 How to Configure in N8N:

### 1. Open N8N workflow editor
### 2. Click on "🔄 Google Drive Monitor" node  
### 3. In "Folder to Watch" field:
   - Mode: "By ID"
   - Folder ID: `1492MrYM3p5qe5AJA2vXjYj129i6WU9`

### 4. Event trigger: "File Created" 
### 5. Save the workflow

## 🧪 Test Configuration:
```javascript
// In N8N node, test this expression:
{{ $json.folderToWatch }}
// Should return: "1492MrYM3p5qe5AJA2vXjYj129i6WU9"
``` 