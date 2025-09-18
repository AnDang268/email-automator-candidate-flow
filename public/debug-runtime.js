// Enhanced Runtime Error Suppression for Production
(function() {
  'use strict';

  // Suppress specific console errors that are harmless in production
  const originalError = console.error;
  console.error = function(...args) {
    const message = args.join(' ');

    // List of errors to suppress in production
    const suppressedErrors = [
      'ResizeObserver loop limit exceeded',
      'Non-passive event listener',
      'Failed to execute \'observe\' on \'ResizeObserver\'',
      'Warning: React does not recognize',
      'Warning: Failed prop type',
      'Download the React DevTools',
      'Consider adding an error boundary'
    ];

    // Check if error should be suppressed
    const shouldSuppress = suppressedErrors.some(error =>
      message.toLowerCase().includes(error.toLowerCase())
    );

    if (!shouldSuppress) {
      originalError.apply(console, args);
    }
  };

  // Handle uncaught promise rejections
  window.addEventListener('unhandledrejection', function(event) {
    const error = event.reason;

    // Suppress specific promise rejection errors
    if (error && typeof error.message === 'string') {
      const suppressedPromiseErrors = [
        'Network request failed',
        'fetch is not defined',
        'AbortError',
        'Load timeout'
      ];

      const shouldSuppress = suppressedPromiseErrors.some(errType =>
        error.message.includes(errType)
      );

      if (shouldSuppress) {
        event.preventDefault();
        return;
      }
    }
  });

  // Performance optimization: Remove unused event listeners
  window.addEventListener('load', function() {
    // Clean up any development-specific listeners
    if (typeof window.removeDevListeners === 'function') {
      window.removeDevListeners();
    }
  });

})();