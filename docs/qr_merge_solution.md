# Giải pháp gộp dữ liệu QR1 và QR2 khi lưu

## 📋 Tổng quan vấn đề

### Hiện trạng
- ✅ Đã có logic scan QR1 (ItemCode|LotNo)
- ✅ Đã có logic scan QR2 (Name - Quantity[Invoice])
- ❌ **Bước cuối cùng KHÔNG gộp đủ thông tin để lưu**

### Yêu cầu
Khi lưu vào database cần đầy đủ **4 field bắt buộc**:
1. **ItemCode** (từ QR1)
2. **Name** (từ QR2)
3. **LotNo** (từ QR1)
4. **Quantity** (từ QR2)

---

## 🔍 Phân tích nguyên nhân

### Nguyên nhân 1: State bị ghi đè
```javascript
// ❌ SAI
const handleScan = (qrData) => {
  setState(parsed); // GHI ĐÈ toàn bộ, mất data cũ
}

// Kết quả:
// QR1 → state = {itemCode, lotNo}
// QR2 → state = {name, qty} ← MẤT itemCode và lotNo
```

### Nguyên nhân 2: Không merge state đúng
```javascript
// ❌ SAI
setState({...parsed}); // Ghi đè

// ✅ ĐÚNG
setState(prev => ({...prev, ...parsed})); // Merge
```

### Nguyên nhân 3: Lưu sai thời điểm
```javascript
// ❌ SAI - Lưu ngay sau QR2
handleScanQR2 = () => {
  saveToDatabase(qr2Data); // Chỉ có data QR2
}
```

### Nguyên nhân 4: State phân tán
```javascript
// ❌ SAI
const [qr1State, setQr1State] = useState(null);
const [qr2State, setQr2State] = useState(null);
// Không biết merge thế nào khi lưu
```

### Nguyên nhân 5: Async timing issue
```javascript
// ❌ SAI
setState(newData);
saveToDatabase(state); // state chưa update (closure)
```

---

## ✅ Giải pháp: Unified State Pattern (Khuyến nghị)

### 1. Cấu trúc State

```javascript
const [scanData, setScanData] = useState({
  // Từ QR1
  itemCode: null,
  lotNo: null,
  qr1ScannedAt: null,
  
  // Từ QR2
  name: null,
  quantity: null,
  invoice: null,
  qr2ScannedAt: null,
  
  // Status tracking
  isQr1Scanned: false,
  isQr2Scanned: false,
  isComplete: false
});

const [showModal, setShowModal] = useState(false);
```

---

### 2. Handler Scan QR1

```javascript
const handleScanQR1 = (qrString) => {
  // Parse: "ABC123|LOT-2024-001"
  const parts = qrString.split('|');
  
  if (parts.length !== 2) {
    alert('QR1 không đúng định dạng! Cần: ItemCode|LotNo');
    return;
  }
  
  const [itemCode, lotNo] = parts;
  
  // Validate
  if (!itemCode?.trim() || !lotNo?.trim()) {
    alert('ItemCode hoặc LotNo không được rỗng!');
    return;
  }
  
  // ✅ MERGE vào state (GIỮ LẠI data cũ)
  setScanData(prev => ({
    ...prev,  // ← Quan trọng: giữ lại dữ liệu QR2 nếu đã scan
    itemCode: itemCode.trim(),
    lotNo: lotNo.trim(),
    qr1ScannedAt: new Date().toISOString(),
    isQr1Scanned: true,
    isComplete: prev.isQr2Scanned // Nếu QR2 đã scan → complete
  }));
  
  // UI feedback
  console.log(`✓ QR1 scanned: ${itemCode} | ${lotNo}`);
  // toast.success(`✓ QR1: ${itemCode} | ${lotNo}`);
};
```

---

### 3. Handler Scan QR2

```javascript
const handleScanQR2 = (qrString) => {
  // Parse: "Coca Cola - 100" hoặc "Coca Cola - 100[INV001]"
  const regex = /^(.+?)\s*-\s*([\d.]+)(?:\[(.*?)\])?$/;
  const match = qrString.match(regex);
  
  if (!match) {
    alert('QR2 không đúng định dạng! Cần: Name - Quantity hoặc Name - Quantity[Invoice]');
    return;
  }
  
  const [, name, quantityStr, invoice] = match;
  const quantity = parseFloat(quantityStr);
  
  // Validate
  if (!name?.trim()) {
    alert('Name không được rỗng!');
    return;
  }
  
  if (isNaN(quantity) || quantity <= 0) {
    alert('Quantity phải là số dương!');
    return;
  }
  
  // ✅ MERGE vào state (GIỮ LẠI data cũ)
  setScanData(prev => ({
    ...prev,  // ← Quan trọng: giữ lại dữ liệu QR1
    name: name.trim(),
    quantity: quantity,
    invoice: invoice?.trim() || null,
    qr2ScannedAt: new Date().toISOString(),
    isQr2Scanned: true,
    isComplete: prev.isQr1Scanned // Nếu QR1 đã scan → complete
  }));
  
  // UI feedback
  console.log(`✓ QR2 scanned: ${name} - ${quantity}`);
  // toast.success(`✓ QR2: ${name} - ${quantity}`);
};
```

---

### 4. Auto-trigger Modal khi đủ data

```javascript
useEffect(() => {
  // Kiểm tra đã scan đủ cả 2 QR
  if (scanData.isComplete && scanData.isQr1Scanned && scanData.isQr2Scanned) {
    
    // Validate đầy đủ 4 field bắt buộc
    const isValid = 
      scanData.itemCode?.trim() && 
      scanData.lotNo?.trim() && 
      scanData.name?.trim() && 
      scanData.quantity > 0;
    
    if (isValid) {
      console.log('✓ Data complete, opening modal:', scanData);
      setShowModal(true);
    } else {
      console.error('❌ Data incomplete:', scanData);
      alert('Dữ liệu không đầy đủ! Vui lòng scan lại.');
      resetScanData();
    }
  }
}, [scanData]); // Trigger khi scanData thay đổi
```

---

### 5. Lưu vào Database

```javascript
const handleSaveToDatabase = async () => {
  try {
    // Validate lần cuối trước khi lưu
    if (!validateData(scanData)) {
      alert('Dữ liệu không hợp lệ!');
      return;
    }
    
    // ✅ Lấy TOÀN BỘ data đã merge
    const dataToSave = {
      session_id: sessionId, // UUID của session hiện tại
      
      // Từ QR1
      item_code: scanData.itemCode,
      lot_no: scanData.lotNo,
      
      // Từ QR2
      name: scanData.name,
      quantity: scanData.quantity,
      invoice_no: scanData.invoice,
      
      // Metadata
      qr1_scanned_at: scanData.qr1ScannedAt,
      qr2_scanned_at: scanData.qr2ScannedAt,
      saved_at: new Date().toISOString(),
      data_source: 'QR_MAPPING'
    };
    
    console.log('💾 Saving to database:', dataToSave);
    
    // Insert vào Supabase
    const { data, error } = await supabase
      .from('scan_history')
      .insert([dataToSave])
      .select();
    
    if (error) throw error;
    
    console.log('✓ Saved successfully:', data);
    
    // Success - Show feedback
    // toast.success('✓ Đã lưu thành công!');
    alert('✓ Đã lưu thành công!');
    
    // Đóng modal
    setShowModal(false);
    
    // ✅ Reset state ĐỂ scan cặp mới
    resetScanData();
    
  } catch (error) {
    console.error('❌ Error saving to database:', error);
    alert(`Lỗi lưu dữ liệu: ${error.message}`);
  }
};

// Validate helper
const validateData = (data) => {
  const errors = [];
  
  if (!data.itemCode?.trim()) errors.push('Thiếu ItemCode (QR1)');
  if (!data.lotNo?.trim()) errors.push('Thiếu LotNo (QR1)');
  if (!data.name?.trim()) errors.push('Thiếu Name (QR2)');
  if (!data.quantity || data.quantity <= 0) errors.push('Thiếu Quantity (QR2)');
  
  if (errors.length > 0) {
    console.error('Validation errors:', errors);
    return false;
  }
  
  return true;
};

// Reset helper
const resetScanData = () => {
  setScanData({
    itemCode: null,
    lotNo: null,
    qr1ScannedAt: null,
    name: null,
    quantity: null,
    invoice: null,
    qr2ScannedAt: null,
    isQr1Scanned: false,
    isQr2Scanned: false,
    isComplete: false
  });
};
```

---

### 6. Modal Confirmation Component

```javascript
const ConfirmationModal = ({ show, onClose, onConfirm, data }) => {
  if (!show) return null;
  
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Xác nhận thông tin sản phẩm</h2>
        
        <div className="data-review">
          <div className="field">
            <label>ItemCode:</label>
            <span>{data.itemCode}</span>
            <small className="source">✓ QR1</small>
          </div>
          
          <div className="field">
            <label>Name:</label>
            <span>{data.name}</span>
            <small className="source">QR2</small>
          </div>
          
          <div className="field">
            <label>LotNo:</label>
            <span>{data.lotNo}</span>
            <small className="source">✓ QR1</small>
          </div>
          
          <div className="field">
            <label>Quantity:</label>
            <span>{data.quantity}</span>
            <small className="source">QR2</small>
          </div>
          
          {data.invoice && (
            <div className="field">
              <label>Invoice:</label>
              <span>{data.invoice}</span>
              <small className="source">QR2</small>
            </div>
          )}
        </div>
        
        <div className="modal-actions">
          <button onClick={onClose} className="btn-cancel">
            Hủy
          </button>
          <button onClick={onConfirm} className="btn-confirm">
            Lưu và tiếp tục
          </button>
        </div>
      </div>
    </div>
  );
};

// Usage
<ConfirmationModal
  show={showModal}
  onClose={() => setShowModal(false)}
  onConfirm={handleSaveToDatabase}
  data={scanData}
/>
```

---

## 🗄️ Database Schema

```sql
CREATE TABLE scan_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL,
    
    -- Dữ liệu từ QR1
    item_code VARCHAR(100) NOT NULL,
    lot_no VARCHAR(100) NOT NULL,
    
    -- Dữ liệu từ QR2
    name VARCHAR(255) NOT NULL,
    quantity DECIMAL(18,2) NOT NULL,
    invoice_no VARCHAR(100),
    
    -- Metadata
    qr1_scanned_at TIMESTAMP,
    qr2_scanned_at TIMESTAMP,
    saved_at TIMESTAMP DEFAULT NOW(),
    data_source VARCHAR(20) DEFAULT 'QR_MAPPING',
    
    -- Cho stage 2
    is_validated BOOLEAN DEFAULT FALSE,
    master_item_code VARCHAR(100),
    validation_errors TEXT,
    
    -- Indexes
    CONSTRAINT chk_quantity_positive CHECK (quantity > 0)
);

-- Indexes
CREATE INDEX idx_scan_history_session ON scan_history(session_id);
CREATE INDEX idx_scan_history_saved_at ON scan_history(saved_at DESC);
CREATE INDEX idx_scan_history_item_code ON scan_history(item_code);
```

---

## 🐛 Debug Checklist

### 1. Log sau mỗi lần scan

```javascript
const handleScanQR1 = (qrString) => {
  // ... parse logic ...
  
  setScanData(prev => {
    const updated = { ...prev, itemCode, lotNo, ... };
    
    console.log('🔍 State after QR1 scan:');
    console.log('  - itemCode:', updated.itemCode);
    console.log('  - lotNo:', updated.lotNo);
    console.log('  - name:', updated.name);
    console.log('  - quantity:', updated.quantity);
    console.log('  - isComplete:', updated.isComplete);
    
    return updated;
  });
};
```

### 2. Kiểm tra trước khi lưu

```javascript
const handleSaveToDatabase = async () => {
  console.log('🔍 Data being saved to database:');
  console.table({
    itemCode: scanData.itemCode,
    lotNo: scanData.lotNo,
    name: scanData.name,
    quantity: scanData.quantity,
    invoice: scanData.invoice
  });
  
  // Expected output:
  // ┌──────────┬────────────────┐
  // │ itemCode │ "ABC123"       │
  // │ lotNo    │ "LOT-2024-001" │
  // │ name     │ "Coca Cola"    │
  // │ quantity │ 100            │
  // │ invoice  │ "INV001"       │
  // └──────────┴────────────────┘
  
  // ... save logic ...
};
```

### 3. Kiểm tra state merge

```javascript
// Thêm vào useEffect để monitor
useEffect(() => {
  console.log('📊 State changed:', {
    hasQR1: scanData.isQr1Scanned,
    hasQR2: scanData.isQr2Scanned,
    isComplete: scanData.isComplete,
    data: scanData
  });
}, [scanData]);
```

---

## ⚠️ Common Mistakes và Fixes

### Mistake 1: Không dùng callback form

```javascript
// ❌ SAI - Race condition
setScanData(newValue);
setScanData(anotherValue); // Có thể ghi đè

// ✅ ĐÚNG - Sử dụng previous state
setScanData(prev => ({ ...prev, ...newValue }));
setScanData(prev => ({ ...prev, ...anotherValue }));
```

### Mistake 2: Lưu state cũ

```javascript
// ❌ SAI - Closure issue
const handleSave = () => {
  setScanData(newData);
  saveToDatabase(scanData); // scanData chưa update
};

// ✅ ĐÚNG - Dùng biến tạm
const handleSave = () => {
  const dataToSave = { ...scanData, ...newData };
  setScanData(dataToSave);
  saveToDatabase(dataToSave);
};
```

### Mistake 3: Reset quá sớm

```javascript
// ❌ SAI
const handleSave = async () => {
  resetState(); // Reset trước
  await saveToDatabase(scanData); // scanData = null
};

// ✅ ĐÚNG
const handleSave = async () => {
  await saveToDatabase(scanData); // Lưu trước
  resetState(); // Reset sau
};
```

---

## 📊 Flow Diagram

```
┌─────────────────────────────────────────────┐
│           START SESSION                     │
│  - Init sessionId                           │
│  - Reset scanData                           │
│  - State = WAITING_QR1                      │
└──────────────┬──────────────────────────────┘
        