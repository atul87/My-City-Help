// Notification System
class NotificationManager {
    constructor() {
        this.notifications = [];
        this.unreadCount = 0;
        this.init();
    }

    init() {
        this.createNotificationUI();
        this.requestPermission();
        this.loadNotifications();
    }

    createNotificationUI() {
        const notifHTML = `
            <div class="notification-center">
                <button id="notif-bell" class="control-btn" style="position: relative;">
                    <span style="font-size: 1.25rem;">🔔</span>
                    <span id="notif-badge" class="notif-badge hidden">0</span>
                </button>
                <div id="notif-dropdown" class="notif-dropdown hidden">
                    <div class="notif-header">
                        <h4>Notifications</h4>
                        <button id="mark-all-read" class="btn-link">Mark all read</button>
                    </div>
                    <div id="notif-list" class="notif-list"></div>
                </div>
            </div>
        `;

        const topControls = document.querySelector('.top-controls');
        if (topControls) {
            topControls.insertAdjacentHTML('afterbegin', notifHTML);
            this.setupEventListeners();
        }
    }

    setupEventListeners() {
        const bell = document.getElementById('notif-bell');
        const dropdown = document.getElementById('notif-dropdown');
        const markAllRead = document.getElementById('mark-all-read');

        if (bell) {
            bell.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.toggle('hidden');
            });
        }

        if (markAllRead) {
            markAllRead.addEventListener('click', () => this.markAllAsRead());
        }

        document.addEventListener('click', () => {
            if (dropdown) dropdown.classList.add('hidden');
        });
    }

    async requestPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            await Notification.requestPermission();
        }
    }

    addNotification(title, message, type = 'info', data = {}) {
        const notif = {
            id: Date.now(),
            title,
            message,
            type,
            data,
            read: false,
            timestamp: new Date()
        };

        this.notifications.unshift(notif);
        this.unreadCount++;
        this.updateUI();
        this.saveNotifications();

        // Browser notification
        if (Notification.permission === 'granted') {
            new Notification(title, {
                body: message,
                icon: '🏛️',
                badge: '🔔'
            });
        }
    }

    updateUI() {
        const badge = document.getElementById('notif-badge');
        const list = document.getElementById('notif-list');

        if (badge) {
            badge.textContent = this.unreadCount;
            badge.classList.toggle('hidden', this.unreadCount === 0);
        }

        if (list) {
            if (this.notifications.length === 0) {
                list.innerHTML = '<div style="padding: 2rem; text-align: center; color: var(--text-secondary);">No notifications</div>';
            } else {
                list.innerHTML = this.notifications.slice(0, 10).map(n => `
                    <div class="notif-item ${n.read ? 'read' : 'unread'}" onclick="notificationManager.markAsRead(${n.id})">
                        <div class="notif-icon">${this.getIcon(n.type)}</div>
                        <div class="notif-content">
                            <div class="notif-title">${n.title}</div>
                            <div class="notif-message">${n.message}</div>
                            <div class="notif-time">${this.formatTime(n.timestamp)}</div>
                        </div>
                    </div>
                `).join('');
            }
        }
    }

    getIcon(type) {
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️',
            update: '🔄'
        };
        return icons[type] || icons.info;
    }

    formatTime(date) {
        const now = new Date();
        const diff = now - new Date(date);
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        return `${days}d ago`;
    }

    markAsRead(id) {
        const notif = this.notifications.find(n => n.id === id);
        if (notif && !notif.read) {
            notif.read = true;
            this.unreadCount--;
            this.updateUI();
            this.saveNotifications();
        }
    }

    markAllAsRead() {
        this.notifications.forEach(n => n.read = true);
        this.unreadCount = 0;
        this.updateUI();
        this.saveNotifications();
    }

    saveNotifications() {
        localStorage.setItem('notifications', JSON.stringify(this.notifications));
    }

    loadNotifications() {
        const saved = localStorage.getItem('notifications');
        if (saved) {
            this.notifications = JSON.parse(saved);
            this.unreadCount = this.notifications.filter(n => !n.read).length;
            this.updateUI();
        }
    }
}

// Initialize
let notificationManager;
document.addEventListener('DOMContentLoaded', () => {
    notificationManager = new NotificationManager();
    window.notificationManager = notificationManager;
});
