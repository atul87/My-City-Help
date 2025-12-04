// ====================================
//  PERFORMANCE OPTIMIZATION MODULE
//  Image lazy loading, compression, virtual scrolling
// ====================================

class PerformanceManager {
    constructor() {
        this.init();
    }

    init() {
        this.setupLazyLoading();
        this.setupImageCompression();
        this.setupVirtualScrolling();
        this.monitorPerformance();
    }

    // Lazy Loading for Images
    setupLazyLoading() {
        // Use Intersection Observer for lazy loading
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;

                    if (img.dataset.src) {
                        img.src = img.dataset.src;
                        img.removeAttribute('data-src');
                    }

                    if (img.dataset.srcset) {
                        img.srcset = img.dataset.srcset;
                        img.removeAttribute('data-srcset');
                    }

                    img.classList.add('loaded');
                    observer.unobserve(img);
                }
            });
        }, {
            rootMargin: '50px 0px',
            threshold: 0.01
        });

        // Observe all images with data-src attribute
        this.observeImages = () => {
            document.querySelectorAll('img[data-src]').forEach(img => {
                imageObserver.observe(img);
            });
        };

        this.observeImages();

        // Re-observe when new images are added
        const mutationObserver = new MutationObserver(() => {
            this.observeImages();
        });

        mutationObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // Image Compression
    setupImageCompression() {
        window.compressImage = async (file, options = {}) => {
            const {
                maxWidth = 1920,
                maxHeight = 1080,
                quality = 0.8,
                maxSizeMB = 2
            } = options;

            return new Promise((resolve, reject) => {
                const reader = new FileReader();

                reader.onload = (e) => {
                    const img = new Image();

                    img.onload = () => {
                        // Calculate new dimensions
                        let width = img.width;
                        let height = img.height;

                        if (width > maxWidth) {
                            height = (height * maxWidth) / width;
                            width = maxWidth;
                        }

                        if (height > maxHeight) {
                            width = (width * maxHeight) / height;
                            height = maxHeight;
                        }

                        // Create canvas for compression
                        const canvas = document.createElement('canvas');
                        canvas.width = width;
                        canvas.height = height;

                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);

                        // Convert to blob
                        canvas.toBlob((blob) => {
                            if (blob) {
                                // Check if size is acceptable
                                if (blob.size <= maxSizeMB * 1024 * 1024) {
                                    const compressedFile = new File(
                                        [blob],
                                        file.name,
                                        { type: file.type, lastModified: Date.now() }
                                    );

                                    resolve({
                                        file: compressedFile,
                                        originalSize: file.size,
                                        compressedSize: blob.size,
                                        compressionRatio: (1 - blob.size / file.size) * 100
                                    });
                                } else {
                                    // Try again with lower quality
                                    if (quality > 0.3) {
                                        resolve(window.compressImage(file, {
                                            ...options,
                                            quality: quality - 0.1
                                        }));
                                    } else {
                                        reject(new Error('Could not compress image to target size'));
                                    }
                                }
                            } else {
                                reject(new Error('Failed to create blob'));
                            }
                        }, file.type, quality);
                    };

                    img.onerror = () => reject(new Error('Failed to load image'));
                    img.src = e.target.result;
                };

                reader.onerror = () => reject(new Error('Failed to read file'));
                reader.readAsDataURL(file);
            });
        };
    }

    // Virtual Scrolling for Long Lists
    setupVirtualScrolling() {
        window.VirtualScroll = class {
            constructor(container, items, renderItem, itemHeight = 100) {
                this.container = container;
                this.allItems = items;
                this.renderItem = renderItem;
                this.itemHeight = itemHeight;
                this.visibleItems = 10;
                this.buffer = 3;
                this.scrollTop = 0;
                this.init();
            }

            init() {
                this.container.style.overflowY = 'auto';
                this.container.style.position = 'relative';

                // Create viewport
                this.viewport = document.createElement('div');
                this.viewport.style.position = 'absolute';
                this.viewport.style.top = '0';
                this.viewport.style.left = '0';
                this.viewport.style.right = '0';

                // Create spacer for scroll height
                this.spacer = document.createElement('div');
                this.spacer.style.height = `${this.allItems.length * this.itemHeight}px`;

                this.container.innerHTML = '';
                this.container.appendChild(this.spacer);
                this.container.appendChild(this.viewport);

                this.container.addEventListener('scroll', () => this.onScroll());
                this.render();
            }

            onScroll() {
                this.scrollTop = this.container.scrollTop;
                this.render();
            }

            render() {
                const startIndex = Math.max(0, Math.floor(this.scrollTop / this.itemHeight) - this.buffer);
                const endIndex = Math.min(
                    this.allItems.length,
                    startIndex + this.visibleItems + this.buffer * 2
                );

                this.viewport.style.transform = `translateY(${startIndex * this.itemHeight}px)`;
                this.viewport.innerHTML = '';

                for (let i = startIndex; i < endIndex; i++) {
                    const itemElement = this.renderItem(this.allItems[i], i);
                    itemElement.style.height = `${this.itemHeight}px`;
                    this.viewport.appendChild(itemElement);
                }
            }

            update(newItems) {
                this.allItems = newItems;
                this.spacer.style.height = `${this.allItems.length * this.itemHeight}px`;
                this.render();
            }
        };
    }

    // Performance Monitoring
    monitorPerformance() {
        // Measure Core Web Vitals
        if ('PerformanceObserver' in window) {
            // Largest Contentful Paint (LCP)
            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const lastEntry = entries[entries.length - 1];
                console.log('LCP:', lastEntry.renderTime || lastEntry.loadTime);
            });

            try {
                lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
            } catch (e) {
                // Not supported
            }

            // First Input Delay (FID)
            const fidObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry) => {
                    console.log('FID:', entry.processingStart - entry.startTime);
                });
            });

            try {
                fidObserver.observe({ entryTypes: ['first-input'] });
            } catch (e) {
                // Not supported
            }

            // Cumulative Layout Shift (CLS)
            let clsScore = 0;
            const clsObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (!entry.hadRecentInput) {
                        clsScore += entry.value;
                    }
                }
                console.log('CLS:', clsScore);
            });

            try {
                clsObserver.observe({ entryTypes: ['layout-shift'] });
            } catch (e) {
                // Not supported
            }
        }

        // Log page load metrics
        window.addEventListener('load', () => {
            setTimeout(() => {
                const perfData = performance.getEntriesByType('navigation')[0];
                console.log('Performance Metrics:', {
                    DNS: perfData.domainLookupEnd - perfData.domainLookupStart,
                    TCP: perfData.connectEnd - perfData.connectStart,
                    TTFB: perfData.responseStart - perfData.requestStart,
                    Download: perfData.responseEnd - perfData.responseStart,
                    DOMParse: perfData.domInteractive - perfData.responseEnd,
                    DOMReady: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
                    OnLoad: perfData.loadEventEnd - perfData.loadEventStart,
                    Total: perfData.loadEventEnd - perfData.fetchStart
                });
            }, 0);
        });
    }

    // Debounce utility
    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Throttle utility
    static throttle(func, limit) {
        let inThrottle;
        return function (...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.perfManager = new PerformanceManager();
    });
} else {
    window.perfManager = new PerformanceManager();
}
