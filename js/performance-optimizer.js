// Performance Optimizer
class PerformanceOptimizer {
    constructor() {
        this.debounceTimers = {};
        this.throttleTimers = {};
        this.imageObserver = null;
        this.init();
    }

    init() {
        this.setupLazyLoading();
        this.monitorPerformance();
    }

    // Debounce function
    debounce(func, delay, key) {
        return (...args) => {
            clearTimeout(this.debounceTimers[key]);
            this.debounceTimers[key] = setTimeout(() => func(...args), delay);
        };
    }

    // Throttle function
    throttle(func, limit, key) {
        return (...args) => {
            if (!this.throttleTimers[key]) {
                func(...args);
                this.throttleTimers[key] = true;
                setTimeout(() => {
                    this.throttleTimers[key] = false;
                }, limit);
            }
        };
    }

    // Lazy load images
    setupLazyLoading() {
        if ('IntersectionObserver' in window) {
            this.imageObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        if (img.dataset.src) {
                            img.src = img.dataset.src;
                            img.removeAttribute('data-src');
                            this.imageObserver.unobserve(img);
                        }
                    }
                });
            });
        }
    }

    observeImage(img) {
        if (this.imageObserver) {
            this.imageObserver.observe(img);
        }
    }

    // Compress image before upload
    async compressImage(file, maxWidth = 1200, quality = 0.8) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    // Monitor Core Web Vitals
    monitorPerformance() {
        if ('PerformanceObserver' in window) {
            // Largest Contentful Paint
            try {
                const lcpObserver = new PerformanceObserver((list) => {
                    const entries = list.getEntries();
                    const lastEntry = entries[entries.length - 1];
                    console.log('LCP:', lastEntry.renderTime || lastEntry.loadTime);
                });
                lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
            } catch (e) {}

            // First Input Delay
            try {
                const fidObserver = new PerformanceObserver((list) => {
                    list.getEntries().forEach(entry => {
                        console.log('FID:', entry.processingStart - entry.startTime);
                    });
                });
                fidObserver.observe({ entryTypes: ['first-input'] });
            } catch (e) {}
        }
    }

    // Request Idle Callback wrapper
    requestIdleCallback(callback) {
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(callback);
        } else {
            setTimeout(callback, 1);
        }
    }
}

window.performanceOptimizer = new PerformanceOptimizer();
