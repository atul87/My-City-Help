// ====================================
//  COMMUNITY VALIDATION SYSTEM
//  Upvote, Downvote, Verification, Duplicates
// ====================================

class CommunityValidation {
    constructor() {
        this.validations = this.loadValidations();
        this.duplicates = this.loadDuplicates();
        this.init();
    }

    init() {
        this.loadFromStorage();
    }

    loadValidations() {
        try {
            return JSON.parse(localStorage.getItem('community_validations')) || {};
        } catch (e) {
            return {};
        }
    }

    saveValidations() {
        try {
            localStorage.setItem('community_validations', JSON.stringify(this.validations));
        } catch (e) {
            console.error('Failed to save validations:', e);
        }
    }

    loadDuplicates() {
        try {
            return JSON.parse(localStorage.getItem('duplicate_reports')) || {};
        } catch (e) {
            return {};
        }
    }

    saveDuplicates() {
        try {
            localStorage.setItem('duplicate_reports', JSON.stringify(this.duplicates));
        } catch (e) {
            console.error('Failed to save duplicates:', e);
        }
    }

    loadFromStorage() {
        // Initialize validation data for existing reports
        if (window.app && window.app.reports) {
            window.app.reports.forEach(report => {
                if (!this.validations[report.id]) {
                    this.validations[report.id] = {
                        upvotes: [],
                        downvotes: [],
                        verifications: [],
                        reasons: {},
                        additionalPhotos: [],
                        flags: []
                    };
                }
            });
        }
    }

    // Upvote a report with optional reason
    upvote(reportId, reason = null) {
        const userId = this.getUserId();
        if (!userId) {
            return { success: false, error: 'Please login to vote' };
        }

        if (!this.validations[reportId]) {
            this.validations[reportId] = {
                upvotes: [],
                downvotes: [],
                verifications: [],
                reasons: {},
                additionalPhotos: [],
                flags: []
            };
        }

        const validation = this.validations[reportId];

        // Remove from downvotes if exists
        validation.downvotes = validation.downvotes.filter(id => id !== userId);

        // Add to upvotes if not already there
        if (!validation.upvotes.includes(userId)) {
            validation.upvotes.push(userId);

            if (reason) {
                validation.reasons[userId] = {
                    type: 'upvote',
                    reason: reason,
                    timestamp: new Date().toISOString()
                };
            }

            this.saveValidations();
            this.updateReportScore(reportId);

            // Award points
            if (window.gamificationSystem) {
                window.gamificationSystem.awardPoints(5, 'Upvoted a report');
            }

            return { success: true, upvotes: validation.upvotes.length };
        }

        return { success: false, error: 'Already upvoted' };
    }

    // Downvote a report with reason (required)
    downvote(reportId, reason) {
        const userId = this.getUserId();
        if (!userId) {
            return { success: false, error: 'Please login to vote' };
        }

        if (!reason || reason.trim().length === 0) {
            return { success: false, error: 'Reason required for downvote' };
        }

        if (!this.validations[reportId]) {
            this.validations[reportId] = {
                upvotes: [],
                downvotes: [],
                verifications: [],
                reasons: {},
                additionalPhotos: [],
                flags: []
            };
        }

        const validation = this.validations[reportId];

        // Remove from upvotes if exists
        validation.upvotes = validation.upvotes.filter(id => id !== userId);

        // Add to downvotes if not already there
        if (!validation.downvotes.includes(userId)) {
            validation.downvotes.push(userId);

            validation.reasons[userId] = {
                type: 'downvote',
                reason: Validator.sanitize(reason.trim()),
                timestamp: new Date().toISOString()
            };

            this.saveValidations();
            this.updateReportScore(reportId);

            return { success: true, downvotes: validation.downvotes.length };
        }

        return { success: false, error: 'Already downvoted' };
    }

    // Verify report (for nearby users)
    verifyReport(reportId, verificationData) {
        const userId = this.getUserId();
        if (!userId) {
            return { success: false, error: 'Please login to verify' };
        }

        const validation = this.validations[reportId];
        if (!validation) {
            return { success: false, error: 'Report not found' };
        }

        // Check if already verified
        if (validation.verifications.some(v => v.userId === userId)) {
            return { success: false, error: 'Already verified' };
        }

        const verification = {
            userId: userId,
            userName: window.app?.currentUser?.name || 'Anonymous',
            status: verificationData.status, // 'confirmed' or 'not_found'
            notes: Validator.sanitize(verificationData.notes || ''),
            timestamp: new Date().toISOString(),
            location: verificationData.location || null
        };

        validation.verifications.push(verification);
        this.saveValidations();

        // Award points
        if (window.gamificationSystem) {
            window.gamificationSystem.awardPoints(15, 'Verified a report');
        }

        // Notify report author
        if (window.notificationManager) {
            window.notificationManager.addNotification(
                'Report Verified',
                `${verification.userName} verified your report`,
                'info',
                { reportId }
            );
        }

        return { success: true, verification };
    }

    // Mark as duplicate
    markDuplicate(reportId, originalReportId, reason) {
        const userId = this.getUserId();
        if (!userId) {
            return { success: false, error: 'Please login to mark duplicates' };
        }

        if (!this.duplicates[reportId]) {
            this.duplicates[reportId] = [];
        }

        const duplicate = {
            originalReportId,
            markedBy: userId,
            markedByName: window.app?.currentUser?.name || 'Anonymous',
            reason: Validator.sanitize(reason || 'Duplicate report'),
            timestamp: new Date().toISOString()
        };

        this.duplicates[reportId].push(duplicate);
        this.saveDuplicates();

        // Award points
        if (window.gamificationSystem) {
            window.gamificationSystem.awardPoints(10, 'Identified duplicate');
        }

        return { success: true, duplicate };
    }

    // Add photos to existing report
    async addPhotos(reportId, photos) {
        const userId = this.getUserId();
        if (!userId) {
            return { success: false, error: 'Please login to add photos' };
        }

        const validation = this.validations[reportId];
        if (!validation) {
            return { success: false, error: 'Report not found' };
        }

        const photoData = await Promise.all(
            photos.map(async (photo) => ({
                url: await this.createPreview(photo),
                uploadedBy: userId,
                uploadedByName: window.app?.currentUser?.name || 'Anonymous',
                timestamp: new Date().toISOString()
            }))
        );

        validation.additionalPhotos.push(...photoData);
        this.saveValidations();

        // Award points
        if (window.gamificationSystem) {
            window.gamificationSystem.awardPoints(10, 'Added photos to report');
        }

        return { success: true, count: photoData.length };
    }

    async createPreview(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(file);
        });
    }

    // Flag inappropriate content
    flagReport(reportId, flagReason) {
        const userId = this.getUserId();
        if (!userId) {
            return { success: false, error: 'Please login to flag' };
        }

        const validation = this.validations[reportId];
        if (!validation) {
            return { success: false, error: 'Report not found' };
        }

        // Check if already flagged by this user
        if (validation.flags.some(f => f.userId === userId)) {
            return { success: false, error: 'Already flagged' };
        }

        const flag = {
            userId,
            userName: window.app?.currentUser?.name || 'Anonymous',
            reason: flagReason,
            timestamp: new Date().toISOString()
        };

        validation.flags.push(flag);
        this.saveValidations();

        // If multiple flags, notify moderators
        if (validation.flags.length >= 3) {
            this.notifyModerators(reportId);
        }

        return { success: true };
    }

    notifyModerators(reportId) {
        // In production, this would notify actual moderators
        console.log(`Report ${reportId} flagged by multiple users - needs moderation`);

        if (window.notificationManager) {
            window.notificationManager.addNotification(
                'Moderation Alert',
                `Report ${reportId} has been flagged multiple times`,
                'warning'
            );
        }
    }

    // Get validation stats for a report
    getValidationStats(reportId) {
        const validation = this.validations[reportId];
        if (!validation) {
            return {
                upvotes: 0,
                downvotes: 0,
                verifications: 0,
                score: 0,
                additionalPhotos: 0,
                flags: 0
            };
        }

        return {
            upvotes: validation.upvotes.length,
            downvotes: validation.downvotes.length,
            verifications: validation.verifications.length,
            score: validation.upvotes.length - validation.downvotes.length,
            additionalPhotos: validation.additionalPhotos.length,
            flags: validation.flags.length
        };
    }

    // Check if user has voted
    getUserVote(reportId) {
        const userId = this.getUserId();
        const validation = this.validations[reportId];

        if (!validation || !userId) return null;

        if (validation.upvotes.includes(userId)) return 'upvote';
        if (validation.downvotes.includes(userId)) return 'downvote';

        return null;
    }

    // Update report score (used for sorting, ranking)
    updateReportScore(reportId) {
        const stats = this.getValidationStats(reportId);

        // Update in main reports array
        if (window.app && window.app.reports) {
            const report = window.app.reports.find(r => r.id === reportId);
            if (report) {
                report.upvotes = stats.upvotes;
                report.downvotes = stats.downvotes;
                report.communityScore = stats.score;
            }
        }
    }

    // Get trending reports (high community score)
    getTrendingReports(limit = 10) {
        if (!window.app || !window.app.reports) return [];

        return window.app.reports
            .map(report => ({
                ...report,
                stats: this.getValidationStats(report.id)
            }))
            .sort((a, b) => b.stats.score - a.stats.score)
            .slice(0, limit);
    }

    // Show validation UI for a report
    showValidationUI(reportId) {
        const stats = this.getValidationStats(reportId);
        const userVote = this.getUserVote(reportId);
        const validation = this.validations[reportId];

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'validation-modal';
        modal.innerHTML = `
            <div class="modal-content" role="dialog" aria-labelledby="validation-title">
                <div class="modal-header">
                    <h3 id="validation-title">Community Validation</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()" aria-label="Close">&times;</button>
                </div>
                <div class="validation-body">
                    <div class="validation-stats">
                        <div class="stat-item">
                            <div class="stat-icon">👍</div>
                            <div class="stat-value">${stats.upvotes}</div>
                            <div class="stat-label">Upvotes</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-icon">👎</div>
                            <div class="stat-value">${stats.downvotes}</div>
                            <div class="stat-label">Downvotes</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-icon">✓</div>
                            <div class="stat-value">${stats.verifications}</div>
                            <div class="stat-label">Verified</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-icon">📊</div>
                            <div class="stat-value">${stats.score}</div>
                            <div class="stat-label">Score</div>
                        </div>
                    </div>

                    <div class="validation-actions">
                        <h4>Your Vote</h4>
                        <div class="vote-buttons">
                            <button class="vote-btn ${userVote === 'upvote' ? 'active' : ''}" 
                                    onclick="communityValidation.handleUpvote('${reportId}')">
                                👍 Upvote
                            </button>
                            <button class="vote-btn ${userVote === 'downvote' ? 'active' : ''}" 
                                    onclick="communityValidation.showDownvoteForm('${reportId}')">
                                👎 Downvote
                            </button>
                        </div>
                    </div>

                    <div class="other-actions">
                        <button class="btn btn-outline btn-sm" onclick="communityValidation.showVerifyForm('${reportId}')">
                            ✓ Verify Report
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="communityValidation.showDuplicateForm('${reportId}')">
                            🔗 Mark as Duplicate
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="communityValidation.showPhotoUpload('${reportId}')">
                            📷 Add Photos
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="communityValidation.showFlagForm('${reportId}')">
                            🚩 Flag
                        </button>
                    </div>

                    ${validation && validation.verifications.length > 0 ? `
                        <div class="verifications-list">
                            <h4>Verifications (${validation.verifications.length})</h4>
                            ${validation.verifications.map(v => `
                                <div class="verification-item">
                                    <strong>${v.userName}</strong> - ${v.status}
                                    ${v.notes ? `<p>${v.notes}</p>` : ''}
                                    <small>${this.formatDate(v.timestamp)}</small>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    handleUpvote(reportId) {
        const result = this.upvote(reportId);
        if (result.success) {
            document.getElementById('validation-modal')?.remove();
            if (window.app?.showToast) {
                window.app.showToast(`Upvoted! Total: ${result.upvotes}`, 'success');
            }
        } else {
            alert(result.error);
        }
    }

    showDownvoteForm(reportId) {
        const reason = prompt('Please provide a reason for downvoting:');
        if (reason) {
            const result = this.downvote(reportId, reason);
            if (result.success) {
                document.getElementById('validation-modal')?.remove();
                if (window.app?.showToast) {
                    window.app.showToast('Downvoted with reason', 'success');
                }
            } else {
                alert(result.error);
            }
        }
    }

    showVerifyForm(reportId) {
        // Implementation would show a form
        const notes = prompt('Verification notes (optional):');
        const result = this.verifyReport(reportId, {
            status: 'confirmed',
            notes: notes || ''
        });

        if (result.success) {
            document.getElementById('validation-modal')?.remove();
            if (window.app?.showToast) {
                window.app.showToast('Report verified! +15 points', 'success');
            }
        } else {
            alert(result.error);
        }
    }

    showDuplicateForm(reportId) {
        const originalId = prompt('Enter original report ID:');
        if (originalId) {
            const result = this.markDuplicate(reportId, originalId, 'Duplicate');
            if (result.success) {
                if (window.app?.showToast) {
                    window.app.showToast('Marked as duplicate! +10 points', 'success');
                }
            } else {
                alert(result.error);
            }
        }
    }

    showPhotoUpload(reportId) {
        alert('Photo upload UI would open here. Use Multi-Photo Upload component.');
    }

    showFlagForm(reportId) {
        const reasons = ['Spam', 'Inappropriate', 'Fake', 'Duplicate', 'Other'];
        const reason = prompt(`Flag reason:\n${reasons.join(', ')}`);
        if (reason) {
            const result = this.flagReport(reportId, reason);
            if (result.success) {
                if (window.app?.showToast) {
                    window.app.showToast('Report flagged. Thank you!', 'success');
                }
            } else {
                alert(result.error);
            }
        }
    }

    getUserId() {
        return window.app?.currentUser?.phone || localStorage.getItem('tempUserId') || null;
    }

    formatDate(timestamp) {
        return new Date(timestamp).toLocaleDateString();
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.communityValidation = new CommunityValidation();
    });
} else {
    window.communityValidation = new CommunityValidation();
}
