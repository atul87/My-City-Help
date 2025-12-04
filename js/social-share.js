// ====================================
//  SOCIAL SHARING MODULE
//  WhatsApp, Twitter, Facebook, Link, QR Code
// ====================================

class SocialShare {
    constructor() {
        this.baseUrl = window.location.origin;
        this.init();
    }

    init() {
        // Initialize sharing functionality
        this.setupNativeShare();
    }

    setupNativeShare() {
        // Check if Web Share API is supported
        if (navigator.share) {
            this.nativeShareSupported = true;
        }
    }

    // Generate shareable link for a report
    generateShareLink(reportId) {
        return `${this.baseUrl}?report=${reportId}`;
    }

    // Generate preview card metadata
    generatePreviewCard(report) {
        const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
        const title = typeof report.title === 'object' ? report.title.en : report.title;

        return {
            title: `${category.icon} ${title}`,
            description: `Report #${reportId} - ${report.status} | Kanpur Civic Portal`,
            image: report.photo || '',
            url: this.generateShareLink(report.id)
        };
    }

    // Share via WhatsApp
    shareWhatsApp(reportId) {
        const report = this.getReportById(reportId);
        if (!report) return;

        const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
        const title = typeof report.title === 'object' ? report.title.en : report.title;
        const link = this.generateShareLink(reportId);

        const text = encodeURIComponent(
            `🏛️ Kanpur Civic Report\n\n${category.icon} ${title}\n\n` +
            `Status: ${report.status}\n` +
            `Priority: ${report.priority}\n` +
            `Location: ${report.location?.address || 'N/A'}\n\n` +
            `Track & Support: ${link}`
        );

        const whatsappUrl = `https://wa.me/?text=${text}`;
        window.open(whatsappUrl, '_blank');

        this.trackShare(reportId, 'whatsapp');
    }

    // Share via Twitter/X
    shareTwitter(reportId) {
        const report = this.getReportById(reportId);
        if (!report) return;

        const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
        const title = typeof report.title === 'object' ? report.title.en : report.title;
        const link = this.generateShareLink(reportId);

        const text = encodeURIComponent(
            `${category.icon} ${title}\n` +
            `#KanpurCivic #SmartCity #${report.status.replace(/\s/g, '')}`
        );

        const url = encodeURIComponent(link);
        const twitterUrl = `https://twitter.com/intent/tweet?text=${text}&url=${url}`;

        window.open(twitterUrl, '_blank', 'width=550,height=420');

        this.trackShare(reportId, 'twitter');
    }

    // Share via Facebook
    shareFacebook(reportId) {
        const link = this.generateShareLink(reportId);
        const url = encodeURIComponent(link);

        const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;

        window.open(facebookUrl, '_blank', 'width=550,height=420');

        this.trackShare(reportId, 'facebook');
    }

    // Copy link to clipboard
    async copyLink(reportId) {
        const link = this.generateShareLink(reportId);

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(link);
                this.showCopySuccess('Link copied to clipboard!');
            } else {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = link;
                textArea.style.position = 'fixed';
                textArea.style.left = '-999999px';
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                this.showCopySuccess('Link copied to clipboard!');
            }

            this.trackShare(reportId, 'link');
        } catch (err) {
            console.error('Failed to copy link:', err);
            alert('Failed to copy link. Please manually copy: ' + link);
        }
    }

    // Native share (for mobile devices)
    async nativeShare(reportId) {
        if (!this.nativeShareSupported) {
            // Fallback to copy link
            await this.copyLink(reportId);
            return;
        }

        const report = this.getReportById(reportId);
        if (!report) return;

        const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
        const title = typeof report.title === 'object' ? report.title.en : report.title;
        const link = this.generateShareLink(reportId);

        try {
            await navigator.share({
                title: `${category.icon} ${title}`,
                text: `Check out this civic report on Kanpur Portal`,
                url: link
            });

            this.trackShare(reportId, 'native');
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('Share failed:', err);
            }
        }
    }

    // Generate QR Code for report
    generateQRCode(reportId) {
        const link = this.generateShareLink(reportId);

        // Using a free QR code API
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(link)}`;

        // Show QR code in modal
        this.showQRModal(reportId, qrUrl);

        this.trackShare(reportId, 'qr');
    }

    // Show QR code modal
    showQRModal(reportId, qrUrl) {
        const report = this.getReportById(reportId);
        if (!report) return;

        const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
        const title = typeof report.title === 'object' ? report.title.en : report.title;

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'qr-modal';
        modal.innerHTML = `
            <div class="modal-content qr-modal-content" role="dialog" aria-labelledby="qr-title">
                <div class="modal-header">
                    <h3 id="qr-title">Share via QR Code</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()" aria-label="Close">&times;</button>
                </div>
                <div class="qr-body">
                    <div class="qr-info">
                        <p><strong>${category.icon} ${title}</strong></p>
                        <p class="report-id">Report ID: ${reportId}</p>
                    </div>
                    <div class="qr-code-container">
                        <img src="${qrUrl}" alt="QR Code for report ${reportId}" class="qr-code-image">
                    </div>
                    <p class="qr-instructions">Scan this QR code with your phone to view the report</p>
                    <div class="qr-actions">
                        <button class="btn btn-outline" onclick="socialShare.downloadQR('${qrUrl}', '${reportId}')">
                            ⬇️ Download QR Code
                        </button>
                        <button class="btn btn-primary" onclick="this.closest('.modal').remove()">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Focus on close button for accessibility
        modal.querySelector('.modal-close').focus();
    }

    // Download QR code image
    async downloadQR(qrUrl, reportId) {
        try {
            const response = await fetch(qrUrl);
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = `civic-report-${reportId}-qr.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showCopySuccess('QR Code downloaded!');
        } catch (err) {
            console.error('Failed to download QR:', err);
            alert('Failed to download QR code');
        }
    }

    // Show share options modal
    showShareModal(reportId) {
        const report = this.getReportById(reportId);
        if (!report) return;

        const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
        const title = typeof report.title === 'object' ? report.title.en : report.title;

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'share-modal';
        modal.innerHTML = `
            <div class="modal-content share-modal-content" role="dialog" aria-labelledby="share-title">
                <div class="modal-header">
                    <h3 id="share-title">Share Report</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()" aria-label="Close">&times;</button>
                </div>
                <div class="share-body">
                    <div class="share-report-info">
                        <p><strong>${category.icon} ${title}</strong></p>
                        <p class="report-id">Report ID: ${reportId}</p>
                    </div>
                    <div class="share-options">
                        <button class="share-option whatsapp" onclick="socialShare.shareWhatsApp('${reportId}')">
                            <div class="share-icon">💬</div>
                            <div class="share-label">WhatsApp</div>
                        </button>
                        <button class="share-option twitter" onclick="socialShare.shareTwitter('${reportId}')">
                            <div class="share-icon">🐦</div>
                            <div class="share-label">Twitter</div>
                        </button>
                        <button class="share-option facebook" onclick="socialShare.shareFacebook('${reportId}')">
                            <div class="share-icon">📘</div>
                            <div class="share-label">Facebook</div>
                        </button>
                        <button class="share-option link" onclick="socialShare.copyLink('${reportId}')">
                            <div class="share-icon">🔗</div>
                            <div class="share-label">Copy Link</div>
                        </button>
                        <button class="share-option qr" onclick="socialShare.generateQRCode('${reportId}'); this.closest('.modal').remove();">
                            <div class="share-icon">📱</div>
                            <div class="share-label">QR Code</div>
                        </button>
                        ${this.nativeShareSupported ? `
                            <button class="share-option more" onclick="socialShare.nativeShare('${reportId}')">
                                <div class="share-icon">➕</div>
                                <div class="share-label">More...</div>
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        modal.querySelector('.modal-close').focus();
    }

    // Show success message
    showCopySuccess(message) {
        if (window.app && typeof window.app.showToast === 'function') {
            window.app.showToast(message, 'success');
        } else {
            alert(message);
        }
    }

    // Track share events (for analytics)
    trackShare(reportId, platform) {
        // In a real app, this would send analytics data
        console.log(`Shared report ${reportId} on ${platform}`);

        // Add to local analytics
        const analytics = JSON.parse(localStorage.getItem('share_analytics') || '{}');
        if (!analytics[reportId]) {
            analytics[reportId] = {};
        }
        if (!analytics[reportId][platform]) {
            analytics[reportId][platform] = 0;
        }
        analytics[reportId][platform]++;
        localStorage.setItem('share_analytics', JSON.stringify(analytics));
    }

    // Get report by ID
    getReportById(reportId) {
        if (window.app && window.app.reports) {
            return window.app.reports.find(r => r.id === reportId);
        }
        return null;
    }

    // Get share statistics
    getShareStats(reportId) {
        const analytics = JSON.parse(localStorage.getItem('share_analytics') || '{}');
        return analytics[reportId] || {};
    }

    // Get total shares
    getTotalShares(reportId) {
        const stats = this.getShareStats(reportId);
        return Object.values(stats).reduce((sum, count) => sum + count, 0);
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.socialShare = new SocialShare();
    });
} else {
    window.socialShare = new SocialShare();
}
