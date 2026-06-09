// Accessibility Manager
class AccessibilityManager {
    constructor() {
        this.fontSize = 'medium';
        this.highContrast = false;
        this.focusTrapStack = [];
        this.init();
    }

    init() {
        this.loadSettings();
        this.createControls();
        this.setupKeyboardNav();
        this.setupFocusManagement();
    }

    loadSettings() {
        this.fontSize = localStorage.getItem('fontSize') || 'medium';
        this.highContrast = localStorage.getItem('highContrast') === 'true';
        this.applySettings();
    }

    createControls() {
        const controls = document.createElement('div');
        controls.className = 'a11y-controls';
        controls.innerHTML = `
            <button onclick="a11yManager.changeFontSize('small')" title="Decrease font size">A-</button>
            <button onclick="a11yManager.changeFontSize('medium')" title="Normal font size">A</button>
            <button onclick="a11yManager.changeFontSize('large')" title="Increase font size">A+</button>
            <button onclick="a11yManager.toggleContrast()" title="Toggle high contrast">◐</button>
        `;
        document.querySelector('.top-controls')?.appendChild(controls);
        controls.querySelector('[title="Decrease font size"]')?.addEventListener('click', () => this.changeFontSize('small'));
        controls.querySelector('[title="Normal font size"]')?.addEventListener('click', () => this.changeFontSize('medium'));
        controls.querySelector('[title="Increase font size"]')?.addEventListener('click', () => this.changeFontSize('large'));
        controls.querySelector('[title="Toggle high contrast"]')?.addEventListener('click', () => this.toggleContrast());
    }

    changeFontSize(size) {
        this.fontSize = size;
        localStorage.setItem('fontSize', size);
        this.applySettings();
    }

    toggleContrast() {
        this.highContrast = !this.highContrast;
        localStorage.setItem('highContrast', this.highContrast);
        this.applySettings();
    }

    applySettings() {
        document.documentElement.setAttribute('data-font-size', this.fontSize);
        document.documentElement.setAttribute('data-high-contrast', this.highContrast);
    }

    announce(message) {
        const announcer = document.getElementById('aria-announcer') || this.createAnnouncer();
        announcer.textContent = message;
    }

    createAnnouncer() {
        const announcer = document.createElement('div');
        announcer.id = 'aria-announcer';
        announcer.setAttribute('role', 'status');
        announcer.setAttribute('aria-live', 'polite');
        announcer.style.cssText = 'position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden;';
        document.body.appendChild(announcer);
        return announcer;
    }

    setupKeyboardNav() {
        const shortcuts = {
            'h': () => window.app?.switchSection('home'),
            'r': () => window.app?.switchSection('report'),
            't': () => window.app?.switchSection('track'),
            'm': () => window.app?.switchSection('map')
        };

        document.addEventListener('keydown', (e) => {
            if (e.altKey && shortcuts[e.key]) {
                e.preventDefault();
                shortcuts[e.key]();
                this.announce(`Navigated to ${e.key} section`);
            }
            
            if (e.key === 'Escape') {
                this.closeModals();
            }
        });
    }

    setupFocusManagement() {
        document.addEventListener('click', (e) => {
            if (e.target.matches('.modal')) {
                this.trapFocus(e.target);
            }
        });
    }

    trapFocus(element) {
        const focusableElements = element.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        
        if (focusableElements.length === 0) return;
        
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        
        firstElement.focus();
        
        element.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                if (e.shiftKey && document.activeElement === firstElement) {
                    e.preventDefault();
                    lastElement.focus();
                } else if (!e.shiftKey && document.activeElement === lastElement) {
                    e.preventDefault();
                    firstElement.focus();
                }
            }
        });
    }

    closeModals() {
        document.querySelectorAll('.modal.show').forEach(modal => {
            modal.remove();
        });
        this.announce('Modal closed');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.a11yManager = new AccessibilityManager();
    });
} else {
    window.a11yManager = new AccessibilityManager();
}
