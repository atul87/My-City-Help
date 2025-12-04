// ====================================
//  COMMENTS & UPDATES SYSTEM
//  Complete comment threading with reactions
// ====================================

class CommentsSystem {
    constructor() {
        this.comments = this.loadComments();
        this.subscriptions = this.loadSubscriptions();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadCommentsFromStorage();
    }

    loadComments() {
        try {
            return JSON.parse(localStorage.getItem('report_comments')) || {};
        } catch (e) {
            return {};
        }
    }

    saveComments() {
        try {
            localStorage.setItem('report_comments', JSON.stringify(this.comments));
        } catch (e) {
            console.error('Failed to save comments:', e);
        }
    }

    loadSubscriptions() {
        try {
            return JSON.parse(localStorage.getItem('report_subscriptions')) || {};
        } catch (e) {
            return {};
        }
    }

    saveSubscriptions() {
        try {
            localStorage.setItem('report_subscriptions', JSON.stringify(this.subscriptions));
        } catch (e) {
            console.error('Failed to save subscriptions:', e);
        }
    }

    setupEventListeners() {
        // Will be called when report details modal is opened
        document.addEventListener('reportDetailsOpened', (e) => {
            this.renderComments(e.detail.reportId);
        });
    }

    loadCommentsFromStorage() {
        // Initialize comments structure for existing reports if not present
        if (window.app && window.app.reports) {
            window.app.reports.forEach(report => {
                if (!this.comments[report.id]) {
                    this.comments[report.id] = [];
                }
            });
        }
    }

    // Add comment to a report
    addComment(reportId, commentText, parentId = null) {
        if (!commentText || !commentText.trim()) {
            return { success: false, error: 'Comment cannot be empty' };
        }

        const comment = {
            id: `comment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            reportId,
            parentId,
            text: Validator.sanitize(commentText.trim()),
            author: window.app?.currentUser?.name || 'Anonymous',
            authorId: window.app?.currentUser?.phone || 'guest',
            timestamp: new Date().toISOString(),
            reactions: {
                thumbsUp: 0,
                thumbsDown: 0,
                heart: 0
            },
            userReactions: {} // userId: reactionType
        };

        if (!this.comments[reportId]) {
            this.comments[reportId] = [];
        }

        this.comments[reportId].push(comment);
        this.saveComments();

        // Notify subscribers
        this.notifySubscribers(reportId, 'new_comment', comment);

        // Add notification for report author
        if (window.notificationManager) {
            window.notificationManager.addNotification(
                'New Comment',
                `${comment.author} commented on report ${reportId}`,
                'info',
                { reportId, commentId: comment.id }
            );
        }

        return { success: true, comment };
    }

    // Get all comments for a report
    getComments(reportId) {
        return this.comments[reportId] || [];
    }

    // Get threaded comments (organized by parent/child)
    getThreadedComments(reportId) {
        const allComments = this.getComments(reportId);
        const topLevel = allComments.filter(c => !c.parentId);

        const buildThread = (parent) => {
            const replies = allComments.filter(c => c.parentId === parent.id);
            return {
                ...parent,
                replies: replies.map(buildThread)
            };
        };

        return topLevel.map(buildThread);
    }

    // Add reaction to a comment
    addReaction(reportId, commentId, reactionType) {
        const comments = this.comments[reportId];
        if (!comments) return false;

        const comment = comments.find(c => c.id === commentId);
        if (!comment) return false;

        const userId = window.app?.currentUser?.phone || 'guest';

        // Remove previous reaction if exists
        if (comment.userReactions[userId]) {
            const prevReaction = comment.userReactions[userId];
            comment.reactions[prevReaction]--;
        }

        // Add new reaction
        comment.userReactions[userId] = reactionType;
        comment.reactions[reactionType]++;

        this.saveComments();
        return true;
    }

    // Subscribe to report updates
    subscribe(reportId) {
        const userId = window.app?.currentUser?.phone;
        if (!userId) {
            return { success: false, error: 'Please login to subscribe' };
        }

        if (!this.subscriptions[reportId]) {
            this.subscriptions[reportId] = [];
        }

        if (!this.subscriptions[reportId].includes(userId)) {
            this.subscriptions[reportId].push(userId);
            this.saveSubscriptions();

            if (window.notificationManager) {
                window.notificationManager.addNotification(
                    'Subscribed',
                    `You'll receive updates for report ${reportId}`,
                    'success'
                );
            }

            return { success: true };
        }

        return { success: false, error: 'Already subscribed' };
    }

    // Unsubscribe from report updates
    unsubscribe(reportId) {
        const userId = window.app?.currentUser?.phone;
        if (!userId) return false;

        if (this.subscriptions[reportId]) {
            this.subscriptions[reportId] = this.subscriptions[reportId].filter(id => id !== userId);
            this.saveSubscriptions();

            if (window.notificationManager) {
                window.notificationManager.addNotification(
                    'Unsubscribed',
                    `You won't receive updates for report ${reportId}`,
                    'info'
                );
            }

            return true;
        }

        return false;
    }

    // Check if user is subscribed
    isSubscribed(reportId) {
        const userId = window.app?.currentUser?.phone;
        return userId && this.subscriptions[reportId]?.includes(userId);
    }

    // Notify subscribers about updates
    notifySubscribers(reportId, eventType, data) {
        const subscribers = this.subscriptions[reportId] || [];
        const currentUserId = window.app?.currentUser?.phone;

        subscribers.forEach(userId => {
            // Don't notify the user who triggered the event
            if (userId === currentUserId) return;

            // In a real app, this would send push/email notifications
            // For now, we'll just add browser notifications
            if (window.notificationManager && 'Notification' in window) {
                let message = '';
                switch (eventType) {
                    case 'new_comment':
                        message = `New comment by ${data.author}`;
                        break;
                    case 'status_change':
                        message = `Status changed to ${data.newStatus}`;
                        break;
                    case 'resolution':
                        message = 'Report has been resolved';
                        break;
                }

                window.notificationManager.addNotification(
                    `Report ${reportId}`,
                    message,
                    'update',
                    { reportId }
                );
            }
        });
    }

    // Render comments UI for a report
    renderComments(reportId) {
        const container = document.getElementById('comments-container');
        if (!container) return;

        const threaded = this.getThreadedComments(reportId);
        const isSubscribed = this.isSubscribed(reportId);

        const html = `
            <div class="comments-section">
                <div class="comments-header">
                    <h3>Comments & Updates <span class="comment-count">(${this.getComments(reportId).length})</span></h3>
                    <button class="btn btn-sm subscribe-btn ${isSubscribed ? 'subscribed' : ''}" 
                            onclick="commentsSystem.toggleSubscription('${reportId}')">
                        ${isSubscribed ? '🔔 Subscribed' : '🔕 Subscribe'}
                    </button>
                </div>

                <div class="comment-form">
                    <textarea id="new-comment-text" 
                              placeholder="Add a comment..." 
                              maxlength="500"
                              rows="3"></textarea>
                    <div class="comment-form-actions">
                        <span class="char-count"><span id="comment-char-count">0</span>/500</span>
                        <button class="btn btn-primary btn-sm" 
                                onclick="commentsSystem.submitComment('${reportId}')">
                            Post Comment
                        </button>
                    </div>
                </div>

                <div class="comments-list">
                    ${threaded.length > 0 ? threaded.map(c => this.renderComment(c, reportId)).join('') :
                '<p class="no-comments">No comments yet. Be the first to comment!</p>'}
                </div>
            </div>
        `;

        container.innerHTML = html;

        // Setup character count
        const textarea = document.getElementById('new-comment-text');
        const charCount = document.getElementById('comment-char-count');
        if (textarea && charCount) {
            textarea.addEventListener('input', () => {
                charCount.textContent = textarea.value.length;
            });
        }
    }

    // Render a single comment with replies
    renderComment(comment, reportId, depth = 0) {
        const currentUserId = window.app?.currentUser?.phone || 'guest';
        const userReaction = comment.userReactions[currentUserId];
        const indent = depth * 40;

        return `
            <div class="comment ${depth > 0 ? 'comment-reply' : ''}" style="margin-left: ${indent}px">
                <div class="comment-header">
                    <div class="comment-author">
                        <span class="author-icon">👤</span>
                        <span class="author-name">${comment.author}</span>
                        <span class="comment-time">${this.formatTime(comment.timestamp)}</span>
                    </div>
                </div>
                <div class="comment-text">${comment.text}</div>
                <div class="comment-actions">
                    <button class="reaction-btn ${userReaction === 'thumbsUp' ? 'active' : ''}" 
                            onclick="commentsSystem.react('${reportId}', '${comment.id}', 'thumbsUp')">
                        👍 ${comment.reactions.thumbsUp || ''}
                    </button>
                    <button class="reaction-btn ${userReaction === 'thumbsDown' ? 'active' : ''}" 
                            onclick="commentsSystem.react('${reportId}', '${comment.id}', 'thumbsDown')">
                        👎 ${comment.reactions.thumbsDown || ''}
                    </button>
                    <button class="reaction-btn ${userReaction === 'heart' ? 'active' : ''}" 
                            onclick="commentsSystem.react('${reportId}', '${comment.id}', 'heart')">
                        ❤️ ${comment.reactions.heart || ''}
                    </button>
                    ${depth < 3 ? `
                        <button class="reply-btn" onclick="commentsSystem.showReplyForm('${comment.id}', '${reportId}')">
                            💬 Reply
                        </button>
                    ` : ''}
                </div>
                <div class="reply-form-container" id="reply-form-${comment.id}"></div>
                ${comment.replies && comment.replies.length > 0 ?
                comment.replies.map(r => this.renderComment(r, reportId, depth + 1)).join('') : ''}
            </div>
        `;
    }

    // Submit a new comment
    submitComment(reportId, parentId = null) {
        const textarea = parentId ?
            document.querySelector(`#reply-form-${parentId} textarea`) :
            document.getElementById('new-comment-text');

        if (!textarea) return;

        const result = this.addComment(reportId, textarea.value, parentId);

        if (result.success) {
            textarea.value = '';
            this.renderComments(reportId);

            if (window.a11yManager) {
                window.a11yManager.announce('Comment posted successfully');
            }
        } else {
            alert(result.error);
        }
    }

    // Show reply form
    showReplyForm(commentId, reportId) {
        const container = document.getElementById(`reply-form-${commentId}`);
        if (!container) return;

        container.innerHTML = `
            <div class="reply-form">
                <textarea placeholder="Write a reply..." 
                          maxlength="500" 
                          rows="2"></textarea>
                <div class="reply-form-actions">
                    <button class="btn btn-sm" onclick="this.closest('.reply-form').remove()">Cancel</button>
                    <button class="btn btn-primary btn-sm" 
                            onclick="commentsSystem.submitComment('${reportId}', '${commentId}')">
                        Reply
                    </button>
                </div>
            </div>
        `;
    }

    // React to a comment
    react(reportId, commentId, reactionType) {
        if (!window.app?.currentUser) {
            alert('Please login to react to comments');
            return;
        }

        this.addReaction(reportId, commentId, reactionType);
        this.renderComments(reportId);
    }

    // Toggle subscription
    toggleSubscription(reportId) {
        if (this.isSubscribed(reportId)) {
            this.unsubscribe(reportId);
        } else {
            const result = this.subscribe(reportId);
            if (!result.success) {
                alert(result.error);
                return;
            }
        }
        this.renderComments(reportId);
    }

    // Format timestamp
    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d ago`;
        if (hours > 0) return `${hours}h ago`;
        if (minutes > 0) return `${minutes}m ago`;
        return 'Just now';
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.commentsSystem = new CommentsSystem();
    });
} else {
    window.commentsSystem = new CommentsSystem();
}
