// Security Manager
class SecurityManager {
    constructor() {
        this.rateLimits = new Map();
        this.csrfToken = this.generateCSRFToken();
        this.init();
    }

    init() {
        this.setupCSRFProtection();
        this.preventClickjacking();
    }

    // Generate CSRF Token
    generateCSRFToken() {
        const token = 'csrf_' + Math.random().toString(36).substr(2, 16) + Date.now().toString(36);
        sessionStorage.setItem('csrf_token', token);
        return token;
    }

    // Validate CSRF Token
    validateCSRFToken(token) {
        return token === sessionStorage.getItem('csrf_token');
    }

    // Setup CSRF Protection
    setupCSRFProtection() {
        document.addEventListener('submit', (e) => {
            const form = e.target;
            if (form.tagName === 'FORM') {
                let csrfInput = form.querySelector('input[name="csrf_token"]');
                if (!csrfInput) {
                    csrfInput = document.createElement('input');
                    csrfInput.type = 'hidden';
                    csrfInput.name = 'csrf_token';
                    csrfInput.value = this.csrfToken;
                    form.appendChild(csrfInput);
                }
            }
        });
    }

    // Rate Limiting
    checkRateLimit(key, maxAttempts = 5, windowMs = 60000) {
        const now = Date.now();
        const attempts = this.rateLimits.get(key) || [];
        
        const recentAttempts = attempts.filter(time => now - time < windowMs);
        
        if (recentAttempts.length >= maxAttempts) {
            const oldestAttempt = Math.min(...recentAttempts);
            const waitTime = Math.ceil((windowMs - (now - oldestAttempt)) / 1000);
            return {
                allowed: false,
                waitTime,
                message: `Too many attempts. Please wait ${waitTime} seconds.`
            };
        }
        
        recentAttempts.push(now);
        this.rateLimits.set(key, recentAttempts);
        
        return {
            allowed: true,
            remaining: maxAttempts - recentAttempts.length
        };
    }

    // Sanitize HTML
    sanitizeHTML(str) {
        const temp = document.createElement('div');
        temp.textContent = str;
        return temp.innerHTML;
    }

    // Validate input
    validateInput(input, type) {
        const patterns = {
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            phone: /^[6-9]\d{9}$/,
            alphanumeric: /^[a-zA-Z0-9\s]+$/,
            url: /^https?:\/\/.+/
        };
        
        return patterns[type] ? patterns[type].test(input) : true;
    }

    // Prevent Clickjacking
    preventClickjacking() {
        if (window.self !== window.top) {
            window.top.location = window.self.location;
        }
    }

    // Secure localStorage
    secureSetItem(key, value) {
        try {
            const encrypted = btoa(JSON.stringify(value));
            localStorage.setItem(key, encrypted);
        } catch (e) {
            console.error('Failed to save securely:', e);
        }
    }

    secureGetItem(key) {
        try {
            const encrypted = localStorage.getItem(key);
            return encrypted ? JSON.parse(atob(encrypted)) : null;
        } catch (e) {
            console.error('Failed to retrieve securely:', e);
            return null;
        }
    }
}

window.securityManager = new SecurityManager();
