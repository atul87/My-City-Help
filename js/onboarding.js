// ====================================
//  INTERACTIVE ONBOARDING TUTORIAL
//  First-time user guide with tooltips
// ====================================

class OnboardingTutorial {
    constructor() {
        this.currentStep = 0;
        this.isCompleted = this.checkCompletion();
        this.steps = this.defineSteps();
        this.init();
    }

    init() {
        // Check if user has completed onboarding
        if (!this.isCompleted && this.shouldShowOnboarding()) {
            setTimeout(() => this.start(), 1000);
        }
    }

    shouldShowOnboarding() {
        // Show to new users or if manually triggered
        const visitCount = parseInt(localStorage.getItem('visitCount') || '0');
        return visitCount <= 1;
    }

    checkCompletion() {
        return localStorage.getItem('onboarding_completed') === 'true';
    }

    markCompleted() {
        localStorage.setItem('onboarding_completed', 'true');
        this.isCompleted = true;
    }

    defineSteps() {
        return [
            {
                title: '👋 Welcome to Kanpur Civic Portal!',
                description: 'Let\'s take a quick tour to help you get started. This will only take a minute!',
                target: null,
                action: 'intro'
            },
            {
                title: '📢 Report Issues',
                description: 'Click here to report any civic issue in your area. It\'s easy and takes just a few minutes!',
                target: '[data-section="report"]',
                highlight: true,
                action: 'highlight'
            },
            {
                title: '🔍 Track Your Reports',
                description: 'Keep track of all your submitted reports and their current status.',
                target: '[data-section="track"]',
                highlight: true,
                action: 'highlight'
            },
            {
                title: '🗺️ View on Map',
                description: 'See all reported issues on an interactive map. Find problems in your neighborhood!',
                target: '[data-section="map"]',
                highlight: true,
                action: 'highlight'
            },
            {
                title: '🎁 Earn Rewards',
                description: 'Active participation earns you points, badges, and rewards. Check your progress here!',
                target: '[data-section="rewards"]',
                highlight: true,
                action: 'highlight'
            },
            {
                title: '🎮 Daily Streaks & Challenges',
                description: 'Login daily to maintain your streak and complete challenges for bonus points!',
                target: '.streak-indicator',
                highlight: true,
                action: 'highlight',
                optional: true
            },
            {
                title: '🔔 Notifications',
                description: 'Stay updated with notifications about your reports and community activity.',
                target: '#notification-btn',
                highlight: true,
                action: 'highlight',
                optional: true
            },
            {
                title: '⌨️ Keyboard Shortcuts',
                description: 'Use Alt+H (Home), Alt+R (Report), Alt+K (Shortcuts) for quick navigation!',
                target: '#keyboard-help-btn',
                highlight: true,
                action: 'highlight',
                optional: true
            },
            {
                title: '✅ You\'re All Set!',
                description: 'You\'re ready to make your community better! Start by reporting your first issue.',
                target: null,
                action: 'complete'
            }
        ];
    }

    start() {
        this.currentStep = 0;
        this.showStep(this.currentStep);
    }

    showStep(stepIndex) {
        // Remove previous overlays
        this.removeOverlays();

        const step = this.steps[stepIndex];
        if (!step) return;

        // Skip optional steps if element doesn't exist
        if (step.optional && step.target && !document.querySelector(step.target)) {
            this.next();
            return;
        }

        // Create overlay
        this.createOverlay(step);

        // Highlight target if exists
        if (step.target && step.highlight) {
            this.highlightElement(step.target);
        }
    }

    createOverlay(step) {
        // Create backdrop
        const backdrop = document.createElement('div');
        backdrop.className = 'onboarding-backdrop';
        backdrop.id = 'onboarding-backdrop';

        // Create tooltip
        const tooltip = document.createElement('div');
        tooltip.className = 'onboarding-tooltip';
        tooltip.id = 'onboarding-tooltip';

        tooltip.innerHTML = `
            <div class="onboarding-content">
                <h3>${step.title}</h3>
                <p>${step.description}</p>
                <div class="onboarding-progress">
                    <div class="progress-dots">
                        ${this.steps.map((_, i) =>
            `<span class="dot ${i === this.currentStep ? 'active' : ''}"></span>`
        ).join('')}
                    </div>
                    <div class="progress-text">
                        ${this.currentStep + 1} / ${this.steps.length}
                    </div>
                </div>
                <div class="onboarding-actions">
                    ${this.currentStep > 0 ? '<button class="btn btn-outline btn-sm" onclick="onboardingTutorial.previous()">Back</button>' : ''}
                    ${this.currentStep < this.steps.length - 1 ?
                '<button class="btn btn-primary btn-sm" onclick="onboardingTutorial.next()">Next</button>' :
                '<button class="btn btn-primary btn-sm" onclick="onboardingTutorial.complete()">Get Started!</button>'
            }
                    <button class="btn-text" onclick="onboardingTutorial.skip()">Skip Tutorial</button>
                </div>
            </div>
        `;

        document.body.appendChild(backdrop);
        document.body.appendChild(tooltip);

        // Position tooltip
        this.positionTooltip(tooltip, step.target);

        // Announce for screen readers
        if (window.a11yManager) {
            window.a11yManager.announce(`${step.title}. ${step.description}`);
        }
    }

    positionTooltip(tooltip, targetSelector) {
        if (!targetSelector) {
            // Center tooltip
            tooltip.style.position = 'fixed';
            tooltip.style.top = '50%';
            tooltip.style.left = '50%';
            tooltip.style.transform = 'translate(-50%, -50%)';
            return;
        }

        const target = document.querySelector(targetSelector);
        if (!target) {
            this.positionTooltip(tooltip, null);
            return;
        }

        const rect = target.getBoundingClientRect();

        // Position below target
        tooltip.style.position = 'fixed';
        tooltip.style.top = `${rect.bottom + 20}px`;
        tooltip.style.left = `${rect.left + rect.width / 2}px`;
        tooltip.style.transform = 'translateX(-50%)';

        // Adjust if off-screen
        const tooltipRect = tooltip.getBoundingClientRect();
        if (tooltipRect.right > window.innerWidth) {
            tooltip.style.left = `${window.innerWidth - tooltipRect.width - 20}px`;
            tooltip.style.transform = 'none';
        }
        if (tooltipRect.bottom > window.innerHeight) {
            tooltip.style.top = `${rect.top - tooltipRect.height - 20}px`;
        }
    }

    highlightElement(selector) {
        const element = document.querySelector(selector);
        if (!element) return;

        element.classList.add('onboarding-highlight');
        element.style.position = 'relative';
        element.style.zIndex = '10000';

        // Smooth scroll to element
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    removeOverlays() {
        // Remove backdrop
        const backdrop = document.getElementById('onboarding-backdrop');
        if (backdrop) backdrop.remove();

        // Remove tooltip
        const tooltip = document.getElementById('onboarding-tooltip');
        if (tooltip) tooltip.remove();

        // Remove highlights
        document.querySelectorAll('.onboarding-highlight').forEach(el => {
            el.classList.remove('onboarding-highlight');
            el.style.position = '';
            el.style.zIndex = '';
        });
    }

    next() {
        if (this.currentStep < this.steps.length - 1) {
            this.currentStep++;
            this.showStep(this.currentStep);
        }
    }

    previous() {
        if (this.currentStep > 0) {
            this.currentStep--;
            this.showStep(this.currentStep);
        }
    }

    skip() {
        this.removeOverlays();
        this.markCompleted();

        if (window.app?.showToast) {
            window.app.showToast('You can restart the tutorial anytime from settings!', 'info');
        }
    }

    complete() {
        this.removeOverlays();
        this.markCompleted();

        if (window.app?.showToast) {
            window.app.showToast('🎉 Tutorial complete! Happy reporting!', 'success');
        }

        // Maybe show a celebratory animation
        this.showCompletionAnimation();
    }

    showCompletionAnimation() {
        const confetti = document.createElement('div');
        confetti.className = 'confetti-container';
        confetti.innerHTML = '🎉'.repeat(20);
        document.body.appendChild(confetti);

        setTimeout(() => confetti.remove(), 3000);
    }

    // Manual restart
    restart() {
        localStorage.removeItem('onboarding_completed');
        this.isCompleted = false;
        this.start();
    }
}

// Add CSS for onboarding
const onboardingCSS = `
<style>
.onboarding-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.7);
    z-index: 9998;
    animation: fadeIn 0.3s;
}

.onboarding-tooltip {
    position: fixed;
    background: white;
    border-radius: 12px;
    padding: 0;
    box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    z-index: 9999;
    max-width: 400px;
    animation: slideUp 0.3s;
}

[data-theme="dark"] .onboarding-tooltip {
    background: #2D3748;
    color: #F7FAFC;
}

.onboarding-content {
    padding: 1.5rem;
}

.onboarding-content h3 {
    margin: 0 0 1rem 0;
    font-size: 1.25rem;
    color: var(--primary-color);
}

.onboarding-content p {
    margin: 0 0 1.5rem 0;
    color: var(--text-secondary);
    line-height: 1.6;
}

.onboarding-progress {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
    padding-top: 1rem;
    border-top: 1px solid var(--border-color);
}

.progress-dots {
    display: flex;
    gap: 0.5rem;
}

.progress-dots .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--border-color);
    transition: all 0.3s;
}

.progress-dots .dot.active {
    background: var(--primary-color);
    transform: scale(1.5);
}

.progress-text {
    font-size: 0.875rem;
    color: var(--text-muted);
}

.onboarding-actions {
    display: flex;
    gap: 0.75rem;
    align-items: center;
}

.btn-text {
    background: none;
    border: none;
    color: var(--text-muted);
    font-size: 0.875rem;
    cursor: pointer;
    padding: 0.5rem;
    margin-left: auto;
}

.btn-text:hover {
    color: var(--text-primary);
    text-decoration: underline;
}

.onboarding-highlight {
    box-shadow: 0 0 0 4px var(--primary-color), 0 0 20px rgba(31, 184, 205, 0.5) !important;
    border-radius: 8px;
    animation: highlight-pulse 1.5s ease-in-out infinite;
}

@keyframes highlight-pulse {
    0%, 100% { box-shadow: 0 0 0 4px var(--primary-color), 0 0 20px rgba(31, 184, 205, 0.5); }
    50% { box-shadow: 0 0 0 8px var(--primary-color), 0 0 30px rgba(31, 184, 205, 0.8); }
}

@keyframes slideUp {
    from {
        opacity: 0;
        transform: translateY(20px) translateX(-50%);
    }
    to {
        opacity: 1;
        transform: translateY(0) translateX(-50%);
    }
}

@keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

.confetti-container {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    z-index: 10000;
    font-size: 3rem;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-around;
    align-items: center;
    animation: confetti-fall 3s ease-out;
}

@keyframes confetti-fall {
    from {
        transform: translateY(-100%) rotate(0deg);
        opacity: 1;
    }
    to {
        transform: translateY(100vh) rotate(720deg);
        opacity: 0;
    }
}
</style>
`;

// Inject CSS
if (!document.getElementById('onboarding-styles')) {
    const styleEl = document.createElement('div');
    styleEl.id = 'onboarding-styles';
    styleEl.innerHTML = onboardingCSS;
    document.head.appendChild(styleEl);
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.onboardingTutorial = new OnboardingTutorial();
    });
} else {
    window.onboardingTutorial = new OnboardingTutorial();
}
