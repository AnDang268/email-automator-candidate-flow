/**
 * Enhanced Runtime Debug & Error Suppression Script
 * Suppresses Chrome extension errors while logging real application errors
 */

// Store original console methods
const originalError = console.error;
const originalWarn = console.warn;

// Patterns for Chrome extension errors to suppress
const suppressPatterns = [
  'runtime.lastError',
  'message port closed',
  'Extension context invalidated',
  'chrome-extension://',
  'Could not establish connection',
  'Receiving end does not exist'
];

// Check if message should be suppressed
function shouldSuppress(message) {
  return suppressPatterns.some(pattern =>
    message.toLowerCase().includes(pattern.toLowerCase())
  );
}

// Override console.error to filter Chrome extension errors
console.error = function(...args) {
  const message = args.join(' ');

  if (shouldSuppress(message)) {
    // Silently suppress extension errors
    return;
  }

  // Log real application errors
  originalError.apply(console, args);
};

// 1. Global Error Handler - Enhanced
window.addEventListener('error', (event) => {
  const message = event.message || '';

  // Suppress Chrome extension errors
  if (shouldSuppress(message) ||
      (event.filename && event.filename.includes('chrome-extension'))) {
    event.preventDefault();
    return;
  }

  // Log real application errors
  console.error('🚨 APPLICATION ERROR:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error?.stack
  });
});

// 2. Unhandled Promise Rejection Handler - Enhanced
window.addEventListener('unhandledrejection', (event) => {
  const message = event.reason?.message || event.reason?.toString() || '';

  // Suppress Chrome extension promise rejections
  if (shouldSuppress(message)) {
    event.preventDefault();
    return;
  }

  // Log real application promise rejections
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