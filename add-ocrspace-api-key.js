// Script để thêm OCR.space API key vào database
// Chạy trong Browser Console (F12)

(async () => {
  console.log('🔍 Đang kiểm tra cấu hình hiện tại...');
  
  // Import Supabase client
  const { supabase } = await import('./src/integrations/supabase/client.js');
  
  // Lấy cấu hình hiện tại
  const { data: currentData, error: fetchError } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', 'ocr_providers_list')
    .single();
  
  if (fetchError) {
    console.error('❌ Lỗi khi lấy cấu hình:', fetchError);
    return;
  }
  
  console.log('📋 Cấu hình hiện tại:');
  console.table(currentData.value.providers.map(p => ({
    Provider: p.id,
    Enabled: p.enabled,
    'Has API Key': p.config?.apiKey ? '✅ Có' : '❌ Không'
  })));
  
  // Cập nhật OCR.space với API key
  const updatedProviders = currentData.value.providers.map(provider => {
    if (provider.id === 'ocr_space' || provider.id === 'ocrspace') {
      return {
        ...provider,
        enabled: true, // Bật provider
        config: {
          ...provider.config,
          apiKey: 'K87989264488957' // API key bạn đã cung cấp
        }
      };
    }
    return provider;
  });
  
  // Lưu vào database
  const { error: updateError } = await supabase
    .from('app_config')
    .update({ 
      value: { providers: updatedProviders }
    })
    .eq('key', 'ocr_providers_list');
  
  if (updateError) {
    console.error('❌ Lỗi khi cập nhật:', updateError);
    return;
  }
  
  console.log('✅ ĐÃ THÊM API KEY THÀNH CÔNG!');
  console.log('');
  console.log('📋 Cấu hình mới:');
  console.table(updatedProviders.map(p => ({
    Provider: p.id,
    Enabled: p.enabled ? '✅' : '❌',
    'API Key': p.config?.apiKey ? p.config.apiKey.substring(0, 10) + '...' : 'Không có'
  })));
  
  console.log('');
  console.log('🔄 REFRESH TRANG (Ctrl+R) để áp dụng thay đổi!');
})();
