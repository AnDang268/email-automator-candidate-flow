// Quick fix for Supabase Auth Error
// Run this in browser Console (F12) to clear auth state

// Clear all Supabase auth data
localStorage.removeItem('sb-yrnzbsyoqsoxgjikqzzd-auth-token');
localStorage.clear();

// Refresh page
window.location.reload();

console.log('✅ Auth state cleared, page refreshed');