// Suppress ResizeObserver loop errors
// These are benign errors from Radix UI components and don't affect functionality

const suppressResizeObserverError = () => {
  // Store the original error handler
  const originalError = console.error;
  
  // Override console.error to filter out ResizeObserver errors
  console.error = (...args) => {
    const error = args[0];
    
    // Check if it's a ResizeObserver error
    if (
      typeof error === 'string' && 
      error.includes('ResizeObserver loop')
    ) {
      // Suppress the error (don't log it)
      return;
    }
    
    // For all other errors, use the original error handler
    originalError.apply(console, args);
  };

  // Also handle window error events
  const originalWindowError = window.onerror;
  
  window.onerror = (message, source, lineno, colno, error) => {
    // Suppress ResizeObserver errors
    if (
      typeof message === 'string' && 
      message.includes('ResizeObserver loop')
    ) {
      return true; // Prevent default error handling
    }
    
    // For other errors, use original handler
    if (originalWindowError) {
      return originalWindowError(message, source, lineno, colno, error);
    }
    
    return false;
  };

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    if (
      event.reason &&
      typeof event.reason === 'string' &&
      event.reason.includes('ResizeObserver loop')
    ) {
      event.preventDefault();
    }
  });
};

export default suppressResizeObserverError;
