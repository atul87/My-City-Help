// Global Error Handler
class ErrorHandler {
    static init() {
        window.addEventListener('error', (e) => {
            console.error('Global error:', e.error);
            this.logError(e.error);
            this.showUserFriendlyError(e.error);
        });
        
        window.addEventListener('unhandledrejection', (e) => {
            console.error('Unhandled promise rejection:', e.reason);
            this.logError(e.reason);
            this.showUserFriendlyError(e.reason);
        });
        
        // Network error handling
        window.addEventListener('offline', () => {
            this.showNetworkError('offline');
        });
        
        window.addEventListener('online', () => {
            this.showNetworkError('online');
        });
    }
    
    static logError(error) {
        try {
            const errorLog = JSON.parse(localStorage.getItem('error_log') || '[]');
            errorLog.push({
                message: error?.message || 'Unknown error',
                stack: error?.stack || '',
                timestamp: new Date().toISOString()
            });
            localStorage.setItem('error_log', JSON.stringify(errorLog.slice(-50)));
        } catch (e) {
            console.error('Failed to log error:', e);
        }
    }
    
    static showUserFriendlyError(error) {
        if (window.app && typeof window.app.showToast === 'function') {
            const message = this.getUserFriendlyMessage(error);
            window.app.showToast(message, 'error');
        }
    }
    
    static getUserFriendlyMessage(error) {
        const errorMessages = {
            'NetworkError': 'Network connection issue. Please check your internet.',
            'TypeError': 'An unexpected error occurred. Please refresh the page.',
            'ReferenceError': 'A required resource is missing. Please refresh.',
            'SyntaxError': 'Data format error. Please try again.'
        };
        
        const errorType = error?.constructor?.name || 'Error';
        return errorMessages[errorType] || 'Something went wrong. Please try again.';
    }
    
    static showNetworkError(status) {
        if (window.app && typeof window.app.showToast === 'function') {
            if (status === 'offline') {
                window.app.showToast('You are offline. Some features may not work.', 'warning');
            } else {
                window.app.showToast('Back online!', 'success');
            }
        }
    }
    
    static async reportError(error) {
        // In production, send to error tracking service
        const errorReport = {
            message: error?.message || 'Unknown error',
            stack: error?.stack || '',
            userAgent: navigator.userAgent,
            url: window.location.href,
            timestamp: new Date().toISOString()
        };
        
        console.log('Error Report:', errorReport);
        // await fetch('/api/errors', { method: 'POST', body: JSON.stringify(errorReport) });
    }
}

ErrorHandler.init();
