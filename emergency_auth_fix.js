// Emergency Auth Fix - Run in Browser Console
// Purpose: Clear all auth state and force fresh login

console.log('🔧 Clearing all auth state...');

// Clear all localStorage
Object.keys(localStorage).forEach(key => {
  if (key.includes('supabase') || key.includes('auth') || key.includes('sb-')) {
    console.log('Removing:', key);
    localStorage.removeItem(key);
  }
});

// Clear all sessionStorage
Object.keys(sessionStorage).forEach(key => {
  if (key.includes('supabase') || key.includes('auth') || key.includes('sb-')) {
    console.log('Removing:', key);
    sessionStorage.removeItem(key);
  }
});

// Clear all cookies related to auth
document.cookie.split(";").forEach(c => {
  const [name] = c.split("=");
  if (name.trim().includes('supabase') || name.trim().includes('auth')) {
    document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
  }
});

console.log('✅ Auth state cleared');
console.log('🔄 Reloading page...');

// Force reload
window.location.href = window.location.origin + window.location.pathname;