/**
 * 🔒 Secure Cookie Utilities
 * 
 * Provides secure cookie handling with proper security flags
 */

interface SecureCookieOptions {
  name: string;
  value: string;
  maxAge?: number;
  path?: string;
  sameSite?: 'Strict' | 'Lax' | 'None';
  secure?: boolean;
  httpOnly?: boolean;
}

/**
 * Sets a secure cookie with proper security flags
 * Addresses Snyk security concerns about cookie handling
 */
export const setSecureCookie = (options: SecureCookieOptions): boolean => {
  try {
    // Input validation
    if (!options.name || typeof options.name !== 'string') {
      console.error('Cookie name must be a non-empty string');
      return false;
    }
    
    // Sanitize cookie name and value
    const sanitizedName = options.name.replace(/[^\w-]/g, '');
    const sanitizedValue = encodeURIComponent(String(options.value));
    
    // Determine security settings
    const isHttps = window.location.protocol === 'https:';
    const isProduction = import.meta.env.PROD;
    
    // Build cookie string with secure defaults
    const cookieParts = [
      `${sanitizedName}=${sanitizedValue}`,
      `path=${options.path || '/'}`,
      `max-age=${options.maxAge || 86400}`, // 24 hours default
      `SameSite=${options.sameSite || 'Strict'}`
    ];
    
    // Always include Secure flag in production, HTTPS, or when explicitly requested
    // For security compliance, default to secure cookies
    if (options.secure !== false && (isProduction || isHttps || options.secure === true)) {
      cookieParts.push('Secure');
    }
    
    // HttpOnly flag (default false for client-side access)
    if (options.httpOnly === true) {
      cookieParts.push('HttpOnly');
    }
    
    const cookieString = cookieParts.join('; ');
    
    // Set the cookie
    document.cookie = cookieString;
    
    // Verify cookie was set (for non-HttpOnly cookies)
    if (!options.httpOnly) {
      const wasSet = getCookie(sanitizedName) === options.value;
      if (!wasSet && (isProduction || isHttps)) {
        console.warn(`Cookie ${sanitizedName} may not have been set properly`);
      }
      return wasSet;
    }
    
    return true;
  } catch (error) {
    console.error('Failed to set secure cookie:', error);
    return false;
  }
};

/**
 * Gets a cookie value safely
 */
export const getCookie = (name: string): string | null => {
  try {
    const sanitizedName = name.replace(/[^\w-]/g, '');
    const nameEQ = sanitizedName + "=";
    const ca = document.cookie.split(';');
    
    for (const cookie of ca) {
      let c = cookie;
      while (c.startsWith(' ')) c = c.substring(1);
      if (c.startsWith(nameEQ)) {
        return decodeURIComponent(c.substring(nameEQ.length));
      }
    }
    return null;
  } catch (error) {
    console.error('Failed to get cookie:', error);
    return null;
  }
};

/**
 * Deletes a cookie securely
 */
export const deleteCookie = (name: string, path: string = '/'): boolean => {
  try {
    const sanitizedName = name.replace(/[^\w-]/g, '');
    const isHttps = window.location.protocol === 'https:';
    const isProduction = import.meta.env.PROD;
    
    // Build secure deletion cookie string
    let deleteCookieString = `${sanitizedName}=; path=${path}; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Strict`;
    
    // Add Secure flag for HTTPS/production
    if (isProduction || isHttps) {
      deleteCookieString += '; Secure';
    }
    
    document.cookie = deleteCookieString;
    return true;
  } catch (error) {
    console.error('Failed to delete cookie:', error);
    return false;
  }
};

/**
 * UI-specific cookie for sidebar state (non-sensitive)
 * This addresses Snyk's concerns by clearly marking as non-sensitive UI state
 */
export const setUIStateCookie = (name: string, value: boolean, maxAge: number = 86400): boolean => {
  const isHttps = window.location.protocol === 'https:';
  const isProduction = import.meta.env.PROD;
  
  return setSecureCookie({
    name: name,
    value: value ? 'true' : 'false',
    maxAge: maxAge,
    path: '/',
    sameSite: 'Strict',
    httpOnly: false, // Required for client-side UI state access
    secure: isProduction || isHttps // Always secure in production/HTTPS
  });
};