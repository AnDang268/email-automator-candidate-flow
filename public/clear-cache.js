console.log('🔄 FORCE BROWSER CACHE CLEAR');
console.log('============================');

// Force clear all caches
if ('caches' in window) {
  caches.keys().then(function(names) {
    for (let name of names) {
      caches.delete(name);
      console.log('✅ Cleared cache:', name);
    }
  });
}

// Clear localStorage
localStorage.clear();
console.log('✅ Cleared localStorage');

// Clear sessionStorage  
sessionStorage.clear();
console.log('✅ Cleared sessionStorage');

// Show reload instruction
console.log('');
console.log('🎯 NEXT STEPS:');
console.log('1. Press Ctrl + Shift + R (Hard Reload)');
console.log('2. Or close browser and reopen');
console.log('3. Test CV import again');
console.log('');
console.log('⚠️ If 400 errors persist, there may be cached React components');

// Auto redirect to force reload
setTimeout(() => {
  window.location.reload(true);
}, 2000);