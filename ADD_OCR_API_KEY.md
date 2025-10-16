# 🔑 ADD OCR.SPACE API KEY

## ✅ **API Key Provided:**
```
K87989264488957
```

## 🎯 **OPTION 1: Via Browser Console** ⭐ FASTEST

### **Steps:**

1. **Go to application:**
   ```
   http://localhost:8080
   ```

2. **Open Console:**
   ```
   F12 → Console tab
   ```

3. **Copy & Paste this script:**
   ```javascript
   // Import Supabase client
   const { supabase } = await import('./src/integrations/supabase/client');
   
   // Get current config
   const { data: config } = await supabase
     .from('app_config')
     .select('value')
     .eq('key', 'ocr_providers_list')
     .single();
   
   // Update OCR.space provider with API key
   const updatedProviders = config.value.providers.map(p => {
     if (p.id === 'ocr_space' || p.id === 'ocrspace') {
       return {
         ...p,
         enabled: true,
         config: { ...p.config, apiKey: 'K87989264488957' }
       };
     }
     return p;
   });
   
   // Save to database
   await supabase
     .from('app_config')
     .update({ value: { providers: updatedProviders } })
     .eq('key', 'ocr_providers_list');
   
   console.log('✅ OCR.space API key added!');
   ```

4. **Press Enter**

5. **Upload PDF again**

---

## 🎯 **OPTION 2: Via Supabase SQL Editor**

### **Steps:**

1. **Go to Supabase Dashboard:**
   ```
   https://supabase.com/dashboard/project/YOUR_PROJECT_ID
   ```

2. **SQL Editor → New Query**

3. **Copy & Paste:**
   ```sql
   UPDATE app_config
   SET value = jsonb_set(
     value,
     '{providers}',
     (
       SELECT jsonb_agg(
         CASE 
           WHEN provider->>'id' IN ('ocr_space', 'ocrspace') THEN
             jsonb_set(
               jsonb_set(
                 provider, 
                 '{config,apiKey}', 
                 '"K87989264488957"'
               ),
               '{enabled}', 
               'true'
             )
           ELSE provider
         END
       )
       FROM jsonb_array_elements(value->'providers') AS provider
     )
   )
   WHERE key = 'ocr_providers_list';
   ```

4. **Click "Run"**

5. **Verify:**
   ```sql
   SELECT 
     provider->>'display_name' as name,
     provider->>'enabled' as enabled,
     provider->'config'->>'apiKey' as api_key
   FROM app_config, 
        jsonb_array_elements(value->'providers') as provider
   WHERE key = 'ocr_providers_list';
   ```

---

## 🎯 **OPTION 3: Via System Admin UI** ⭐ RECOMMENDED

### **Steps:**

1. **Go to application:**
   ```
   http://localhost:8080
   ```

2. **Navigate:**
   ```
   System Admin → OCR tab
   ```

3. **Find OCR.space in table**

4. **Click "Edit" button**

5. **Enter API Key:**
   ```
   K87989264488957
   ```

6. **Toggle "Enabled" → ON**

7. **Click "Save"**

8. **Upload PDF again**

---

## 📊 **EXPECTED RESULT:**

After adding API key, providers should be:

| Provider | Status | Default | API Key |
|----------|--------|---------|---------|
| Tesseract.js | ✅ Enabled | ⭐ Yes | (none needed) |
| OCR.space API | ✅ Enabled | No | K87989264488957 |
| Google Cloud Vision | ❌ Disabled | No | (not configured) |

---

## 🔄 **PROCESSING FLOW:**

```
1. Upload PDF
   ↓
2. Try Tesseract.js (default, free)
   ↓
3. If result not acceptable (< 50% confidence)
   → Try OCR.space API (with your key)
   ↓
4. If OCR.space succeeds → Use that result ✅
5. If OCR.space fails → Fallback to Tesseract anyway
```

---

## 📝 **CONSOLE LOGS YOU'LL SEE:**

### **With API Key:**
```javascript
🔄 Starting Dynamic OCR processing...
✅ Found 2 enabled OCR provider(s): Tesseract.js, OCR.space API

🔍 Trying provider 1/2: Tesseract.js...
⚠️ Tesseract.js result not acceptable: 45% confidence

🔍 Trying provider 2/2: OCR.space API...
🔍 Using OCR.space API...
✅ OCR.space API succeeded! Using this result.
📝 Normalizing Vietnamese text...
✅ Text normalized
✅ Name: CHÂU VĂN LÊN
✅ Email: lenac@gmail.com
✅ Import successful! 🎉
```

### **Without API Key:**
```javascript
🔄 Starting Dynamic OCR processing...
✅ Found 1 enabled OCR provider(s): Tesseract.js

🔍 Trying provider 1/1: Tesseract.js...
✅ Tesseract.js succeeded!
```

---

## 🚀 **QUICK START:**

**Fastest way to add API key:**

1. **Open Console (F12)**
2. **Paste:**
   ```javascript
   const { supabase } = await import('./src/integrations/supabase/client');
   const { data: config } = await supabase.from('app_config').select('value').eq('key', 'ocr_providers_list').single();
   const updated = config.value.providers.map(p => p.id === 'ocr_space' ? { ...p, enabled: true, config: { ...p.config, apiKey: 'K87989264488957' } } : p);
   await supabase.from('app_config').update({ value: { providers: updated } }).eq('key', 'ocr_providers_list');
   console.log('✅ Done!');
   ```
3. **Upload PDF**

---

## ⚠️ **API KEY LIMITS:**

OCR.space Free Plan:
- ✅ **25,000 requests/month**
- ✅ **Excellent Vietnamese support**
- ✅ **Better quality than Tesseract for scanned PDFs**
- ⚠️ **1 request per PDF uploaded**

Your usage: 25,000 PDFs/month = ~833 PDFs/day 🎉

---

## 📁 **FILES CREATED:**

1. **`add-ocrspace-apikey.sql`** - SQL script for Supabase
2. **`add-apikey-console.js`** - Full browser console script
3. **`ADD_OCR_API_KEY.md`** - This documentation

---

**CHOOSE YOUR PREFERRED METHOD AND ADD THE API KEY NOW!** 🚀
