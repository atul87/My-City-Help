// ====================================
//  ENHANCED FORM VALIDATION MODULE
//  With security, password strength, and comprehensive validation
// ====================================

const Validator = {
    rules: {
        required: (value) => value.trim() !== '',

        // Enhanced email validation
        email: (value) => {
            const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
            return emailRegex.test(value);
        },

        // Indian phone number validation
        phone: (value) => {
            // Supports: +91-9876543210, 09876543210, 9876543210, +919876543210
            const phoneRegex = /^(?:(?:\+|0{0,2})91(\s*[-]\s*)?|[0]?)?[6789]\d{9}$/;
            return phoneRegex.test(value.replace(/\s/g, ''));
        },

        // Password validation
        password: (value) => {
            // At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special char
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            return passwordRegex.test(value);
        },

        minLength: (value, min) => value.length >= min,
        maxLength: (value, max) => value.length <= max,

        // Number validation
        number: (value) => !isNaN(value) && value.trim() !== '',

        // URL validation
        url: (value) => {
            try {
                new URL(value);
                return true;
            } catch {
                return false;
            }
        },

        // PAN card validation (Indian)
        pan: (value) => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value),

        // Aadhaar validation (Indian)
        aadhaar: (value) => /^\d{12}$/.test(value.replace(/\s/g, '')),

        // Pincode validation (Indian)
        pincode: (value) => /^[1-9][0-9]{5}$/.test(value),

        // Match another field
        matches: (value, fieldId) => {
            const otherField = document.getElementById(fieldId);
            return otherField && value === otherField.value;
        }
    },

    messages: {
        required: 'This field is required',
        email: 'Please enter a valid email address',
        phone: 'Please enter a valid Indian mobile number (10 digits)',
        password: 'Password must be 8+ characters with uppercase, lowercase, number & special character',
        minLength: (min) => `Minimum ${min} characters required`,
        maxLength: (max) => `Maximum ${max} characters allowed`,
        number: 'Please enter a valid number',
        url: 'Please enter a valid URL',
        pan: 'Please enter a valid PAN card number',
        aadhaar: 'Please enter a valid Aadhaar number (12 digits)',
        pincode: 'Please enter a valid pincode',
        matches: 'Values do not match'
    },

    // XSS Sanitization
    sanitize(input) {
        if (typeof input !== 'string') return input;

        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#x27;',
            '/': '&#x2F;'
        };

        return input.replace(/[&<>"'/]/g, (char) => map[char]);
    },

    // Validate input
    validate(input, rules) {
        const errors = [];
        let value = input.value;

        // Sanitize value for security
        if (input.type !== 'password') {
            value = this.sanitize(value);
        }

        rules.forEach(rule => {
            if (typeof rule === 'string') {
                if (!this.rules[rule](value)) {
                    errors.push(this.messages[rule]);
                }
            } else if (typeof rule === 'object') {
                const [ruleName, param] = Object.entries(rule)[0];
                if (this.rules[ruleName]) {
                    if (!this.rules[ruleName](value, param)) {
                        const message = typeof this.messages[ruleName] === 'function'
                            ? this.messages[ruleName](param)
                            : this.messages[ruleName];
                        errors.push(message);
                    }
                }
            }
        });

        return errors;
    },

    // Show error message
    showError(input, errors) {
        const parent = input.parentElement;
        let errorDiv = parent.querySelector('.error-message');

        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.className = 'error-message';
            errorDiv.setAttribute('role', 'alert');
            parent.appendChild(errorDiv);
        }

        if (errors.length > 0) {
            errorDiv.textContent = errors[0];
            errorDiv.style.display = 'block';
            input.classList.add('error');
            input.classList.remove('success');
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-describedby', errorDiv.id || 'error-' + input.id);
        } else {
            errorDiv.style.display = 'none';
            input.classList.remove('error');
            input.classList.add('success');
            input.setAttribute('aria-invalid', 'false');
        }
    },

    // Clear error
    clearError(input) {
        const parent = input.parentElement;
        const errorDiv = parent.querySelector('.error-message');
        if (errorDiv) errorDiv.style.display = 'none';
        input.classList.remove('error');
        input.classList.remove('success');
        input.removeAttribute('aria-invalid');
    },

    // Password strength meter
    getPasswordStrength(password) {
        let strength = 0;

        if (password.length >= 8) strength++;
        if (password.length >= 12) strength++;
        if (/[a-z]/.test(password)) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[^a-zA-Z0-9]/.test(password)) strength++;

        if (strength <= 2) return { level: 'weak', score: strength, color: '#ff4444' };
        if (strength <= 4) return { level: 'medium', score: strength, color: '#ffaa00' };
        return { level: 'strong', score: strength, color: '#00C851' };
    },

    // Show password strength
    showPasswordStrength(input) {
        const parent = input.parentElement;
        let strengthDiv = parent.querySelector('.password-strength');

        if (!strengthDiv) {
            strengthDiv = document.createElement('div');
            strengthDiv.className = 'password-strength';
            strengthDiv.innerHTML = `
                <div class="strength-bar">
                    <div class="strength-fill"></div>
                </div>
                <span class="strength-text"></span>
            `;
            parent.appendChild(strengthDiv);
        }

        const password = input.value;
        if (password.length === 0) {
            strengthDiv.style.display = 'none';
            return;
        }

        const strength = this.getPasswordStrength(password);
        const fill = strengthDiv.querySelector('.strength-fill');
        const text = strengthDiv.querySelector('.strength-text');

        strengthDiv.style.display = 'block';
        fill.style.width = `${(strength.score / 6) * 100}%`;
        fill.style.backgroundColor = strength.color;
        text.textContent = `Password strength: ${strength.level}`;
        text.style.color = strength.color;
    },

    // Prevent form double submission
    preventDoubleSubmit(form) {
        let isSubmitting = false;

        form.addEventListener('submit', (e) => {
            if (isSubmitting) {
                e.preventDefault();
                return false;
            }
            isSubmitting = true;

            // Re-enable after 3 seconds as a safety measure
            setTimeout(() => {
                isSubmitting = false;
            }, 3000);
        });
    },

    // Rate limiting
    createRateLimiter(maxAttempts = 5, windowMs = 60000) {
        const attempts = new Map();

        return (key) => {
            const now = Date.now();
            const userAttempts = attempts.get(key) || [];

            // Remove old attempts outside the window
            const recentAttempts = userAttempts.filter(time => now - time < windowMs);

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
            attempts.set(key, recentAttempts);

            return {
                allowed: true,
                remaining: maxAttempts - recentAttempts.length
            };
        };
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Validator;
}

