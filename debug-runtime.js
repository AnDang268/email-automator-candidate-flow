/**
 * Runtime Debug Script
 * Dùng để kiểm tra lỗi runtime trong browser console
 */

// 1. Global Error Handler
window.addEventListener('error', (event) => {
  console.error('🚨 RUNTIME ERROR:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    error: event.error,
    stack: event.error?.stack
  });
});

// 2. Unhandled Promise Rejection Handler  
window.addEventListener('unhandledrejection', (event) => {
  console.error('🚨 UNHANDLED PROMISE REJECTION:', {
    reason: event.reason,
    promise: event.promise
  });
});

// 3. React Error Boundary Detection
window.__REACT_ERROR_OVERLAY_GLOBAL_HOOK__ = {
  onBuildError: (error) => {
    console.error('🚨 REACT BUILD ERROR:', error);
  },
  onRuntimeError: (error) => {
    console.error('🚨 REACT RUNTIME ERROR:', error);
  }
};

// 4. Check for common issues
console.log('🔍 RUNTIME DEBUG ACTIVATED');
console.log('📋 Checking common issues...');

// Check Supabase
if (window.location.hostname === 'localhost') {
  console.log('✅ Running on localhost');
} else {
  console.log('⚠️ Running on production domain');
}

// Check environment variables
setTimeout(() => {
  console.log('🔧 Environment check:', {
    supabaseUrl: import.meta?.env?.VITE_SUPABASE_URL ? '✅ Set' : '❌ Missing',
    supabaseKey: import.meta?.env?.VITE_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing'
  });
}, 1000);

// Check React state
setTimeout(() => {
  const reactRoot = document.getElementById('root');
  if (reactRoot && reactRoot.children.length > 0) {
    console.log('✅ React app mounted successfully');
  } else {
    console.error('❌ React app not mounted or empty');
  }
}, 2000);

console.log('🎯 Debug script loaded. Open console to see errors.');