// ====================================
//  VOLUNTEER SYSTEM
//  Registration, Assignments, Hour Tracking
// ====================================

class VolunteerSystem {
    constructor() {
        this.volunteers = this.loadVolunteers();
        this.assignments = this.loadAssignments();
        this.hours = this.loadHours();
        this.init();
    }

    init() {
        this.checkCurrentUser();
    }

    loadVolunteers() {
        try {
            return JSON.parse(localStorage.getItem('volunteer_profiles')) || {};
        } catch (e) {
            return {};
        }
    }

    saveVolunteers() {
        try {
            localStorage.setItem('volunteer_profiles', JSON.stringify(this.volunteers));
        } catch (e) {
            console.error('Failed to save volunteers:', e);
        }
    }

    loadAssignments() {
        try {
            return JSON.parse(localStorage.getItem('volunteer_assignments')) || {};
        } catch (e) {
            return {};
        }
    }

    saveAssignments() {
        try {
            localStorage.setItem('volunteer_assignments', JSON.stringify(this.assignments));
        } catch (e) {
            console.error('Failed to save assignments:', e);
        }
    }

    loadHours() {
        try {
            return JSON.parse(localStorage.getItem('volunteer_hours')) || {};
        } catch (e) {
            return {};
        }
    }

    saveHours() {
        try {
            localStorage.setItem('volunteer_hours', JSON.stringify(this.hours));
        } catch (e) {
            console.error('Failed to save hours:', e);
        }
    }

    checkCurrentUser() {
        const userId = this.getUserId();
        if (userId && !this.volunteers[userId]) {
            // User exists but not registered as volunteer
        }
    }

    // Register as volunteer
    registerVolunteer(volunteerData) {
        const userId = this.getUserId();
        if (!userId) {
            return { success: false, error: 'Please login first' };
        }

        if (this.volunteers[userId]) {
            return { success: false, error: 'Already registered as volunteer' };
        }

        const volunteer = {
            userId,
            name: volunteerData.name || window.app?.currentUser?.name,
            email: volunteerData.email,
            phone: volunteerData.phone || userId,
            address: volunteerData.address,
            areas: volunteerData.areas || [], // Areas of expertise
            availability: volunteerData.availability || 'weekends',
            registeredAt: new Date().toISOString(),
            status: 'active',
            totalHours: 0,
            completedTasks: 0,
            rating: 5.0,
            badges: []
        };

        this.volunteers[userId] = volunteer;
        this.hours[userId] = [];
        this.saveVolunteers();
        this.saveHours();

        // Award points
        if (window.gamificationSystem) {
            window.gamificationSystem.awardPoints(50, 'Registered as volunteer!');
            window.gamificationSystem.unlockAchievement('volunteer_registered');
        }

        if (window.notificationManager) {
            window.notificationManager.addNotification(
                'Welcome, Volunteer!',
                'Thank you for joining our community volunteer program!',
                'success'
            );
        }

        return { success: true, volunteer };
    }

    // Check if user is registered volunteer
    isVolunteer(userId = null) {
        userId = userId || this.getUserId();
        return !!this.volunteers[userId];
    }

    // Get volunteer profile
    getVolunteerProfile(userId = null) {
        userId = userId || this.getUserId();
        return this.volunteers[userId] || null;
    }

    // Assign issue to volunteer
    assignIssue(reportId, volunteerId = null) {
        volunteerId = volunteerId || this.getUserId();

        if (!this.isVolunteer(volunteerId)) {
            return { success: false, error: 'Not a registered volunteer' };
        }

        const assignment = {
            id: `assignment-${Date.now()}`,
            reportId,
            volunteerId,
            assignedAt: new Date().toISOString(),
            status: 'assigned', // assigned, in-progress, completed, cancelled
            startTime: null,
            endTime: null,
            notes: '',
            photos: []
        };

        if (!this.assignments[volunteerId]) {
            this.assignments[volunteerId] = [];
        }

        this.assignments[volunteerId].push(assignment);
        this.saveAssignments();

        if (window.notificationManager) {
            window.notificationManager.addNotification(
                'New Assignment',
                `You've been assigned to report ${reportId}`,
                'info',
                { reportId }
            );
        }

        return { success: true, assignment };
    }

    // Auto-assign nearby issues
    findNearbyIssues(maxDistance = 5) {
        const userId = this.getUserId();
        const volunteer = this.volunteers[userId];

        if (!volunteer) {
            return { success: false, error: 'Not a volunteer' };
        }

        // In production, this would use actual geolocation
        const nearbyIssues = window.app?.reports?.filter(report => {
            return report.status !== 'Resolved' &&
                !this.isAssigned(report.id);
        }).slice(0, 5) || [];

        return { success: true, issues: nearbyIssues };
    }

    isAssigned(reportId) {
        return Object.values(this.assignments).some(assignments =>
            assignments.some(a => a.reportId === reportId && a.status !== 'cancelled')
        );
    }

    // Start working on assignment
    startWork(assignmentId) {
        const userId = this.getUserId();
        const assignment = this.findAssignment(userId, assignmentId);

        if (!assignment) {
            return { success: false, error: 'Assignment not found' };
        }

        if (assignment.status !== 'assigned') {
            return { success: false, error: 'Assignment already started' };
        }

        assignment.status = 'in-progress';
        assignment.startTime = new Date().toISOString();

        this.saveAssignments();

        return { success: true };
    }

    // Complete assignment and log hours
    completeWork(assignmentId, notes = '', photos = []) {
        const userId = this.getUserId();
        const assignment = this.findAssignment(userId, assignmentId);

        if (!assignment) {
            return { success: false, error: 'Assignment not found' };
        }

        if (assignment.status !== 'in-progress') {
            return { success: false, error: 'Work not started' };
        }

        assignment.status = 'completed';
        assignment.endTime = new Date().toISOString();
        assignment.notes = notes;
        assignment.photos = photos;

        // Calculate hours
        const startTime = new Date(assignment.startTime);
        const endTime = new Date(assignment.endTime);
        const hoursWorked = (endTime - startTime) / (1000 * 60 * 60);

        // Log hours
        this.logHours(userId, {
            assignmentId,
            reportId: assignment.reportId,
            hours: hoursWorked,
            date: endTime.toISOString(),
            activity: 'Field work',
            notes
        });

        // Update volunteer stats
        const volunteer = this.volunteers[userId];
        volunteer.completedTasks++;
        volunteer.totalHours += hoursWorked;

        // Check for badges
        this.checkVolunteerBadges(userId);

        this.saveAssignments();
        this.saveVolunteers();

        // Award points
        if (window.gamificationSystem) {
            const points = Math.floor(hoursWorked * 20);
            window.gamificationSystem.awardPoints(points, `Completed volunteer work: ${hoursWorked.toFixed(1)}h`);
        }

        return { success: true, hoursWorked };
    }

    findAssignment(userId, assignmentId) {
        const userAssignments = this.assignments[userId] || [];
        return userAssignments.find(a => a.id === assignmentId);
    }

    // Log volunteer hours
    logHours(userId, hourData) {
        if (!this.hours[userId]) {
            this.hours[userId] = [];
        }

        const entry = {
            id: `hours-${Date.now()}`,
            ...hourData,
            loggedAt: new Date().toISOString()
        };

        this.hours[userId].push(entry);
        this.saveHours();
    }

    // Get volunteer statistics
    getVolunteerStats(userId = null) {
        userId = userId || this.getUserId();
        const volunteer = this.volunteers[userId];

        if (!volunteer) {
            return null;
        }

        const assignments = this.assignments[userId] || [];
        const hourEntries = this.hours[userId] || [];

        return {
            totalHours: volunteer.totalHours,
            completedTasks: volunteer.completedTasks,
            activeAssignments: assignments.filter(a => a.status === 'in-progress').length,
            badges: volunteer.badges,
            rating: volunteer.rating,
            rank: this.getVolunteerRank(userId),
            recentHours: hourEntries.slice(-5)
        };
    }

    // Get volunteer leaderboard
    getVolunteerLeaderboard(limit = 10) {
        const leaderboard = Object.entries(this.volunteers)
            .map(([userId, volunteer]) => ({
                userId,
                name: volunteer.name,
                totalHours: volunteer.totalHours,
                completedTasks: volunteer.completedTasks,
                rating: volunteer.rating,
                badges: volunteer.badges
            }))
            .sort((a, b) => b.totalHours - a.totalHours);

        return leaderboard.slice(0, limit);
    }

    getVolunteerRank(userId) {
        const leaderboard = this.getVolunteerLeaderboard(1000);
        const index = leaderboard.findIndex(v => v.userId === userId);
        return index >= 0 ? index + 1 : null;
    }

    // Check and award volunteer badges
    checkVolunteerBadges(userId) {
        const volunteer = this.volunteers[userId];
        const badges = [];

        // Hours-based badges
        if (volunteer.totalHours >= 100 && !volunteer.badges.includes('century_volunteer')) {
            badges.push({ id: 'century_volunteer', name: '🏅 Century Volunteer', description: '100+ hours' });
        }
        if (volunteer.totalHours >= 50 && !volunteer.badges.includes('dedicated_helper')) {
            badges.push({ id: 'dedicated_helper', name: '⭐ Dedicated Helper', description: '50+ hours' });
        }
        if (volunteer.totalHours >= 10 && !volunteer.badges.includes('helping_hand')) {
            badges.push({ id: 'helping_hand', name: '👋 Helping Hand', description: '10+ hours' });
        }

        // Task-based badges
        if (volunteer.completedTasks >= 50 && !volunteer.badges.includes('task_master')) {
            badges.push({ id: 'task_master', name: '🎯 Task Master', description: '50+ tasks' });
        }
        if (volunteer.completedTasks >= 10 && !volunteer.badges.includes('active_volunteer')) {
            badges.push({ id: 'active_volunteer', name: '✅ Active Volunteer', description: '10+ tasks' });
        }

        // Award new badges
        badges.forEach(badge => {
            volunteer.badges.push(badge.id);

            if (window.notificationManager) {
                window.notificationManager.addNotification(
                    `${badge.name} Earned!`,
                    badge.description,
                    'success'
                );
            }

            if (window.gamificationSystem) {
                window.gamificationSystem.awardPoints(100, `Earned badge: ${badge.name}`);
            }
        });

        this.saveVolunteers();
    }

    // Show volunteer dashboard
    showDashboard() {
        const userId = this.getUserId();
        const volunteer = this.volunteers[userId];

        if (!volunteer) {
            this.showRegistrationForm();
            return;
        }

        const stats = this.getVolunteerStats();
        const assignments = this.assignments[userId] || [];

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'volunteer-dashboard';
        modal.innerHTML = `
            <div class="modal-content volunteer-modal" role="dialog" aria-labelledby="volunteer-title">
                <div class="modal-header">
                    <h3 id="volunteer-title">🌟 Volunteer Dashboard</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()" aria-label="Close">&times;</button>
                </div>
                <div class="volunteer-dashboard-body">
                    <div class="volunteer-stats-grid">
                        <div class="stat-card">
                            <div class="stat-icon">⏱️</div>
                            <div class="stat-value">${stats.totalHours.toFixed(1)}</div>
                            <div class="stat-label">Hours Volunteered</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">✅</div>
                            <div class="stat-value">${stats.completedTasks}</div>
                            <div class="stat-label">Tasks Completed</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">🏆</div>
                            <div class="stat-value">#${stats.rank || 'N/A'}</div>
                            <div class="stat-label">Leaderboard Rank</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">⭐</div>
                            <div class="stat-value">${stats.rating.toFixed(1)}</div>
                            <div class="stat-label">Rating</div>
                        </div>
                    </div>

                    ${stats.badges.length > 0 ? `
                        <div class="volunteer-badges">
                            <h4>Your Badges (${stats.badges.length})</h4>
                            <div class="badge-list">
                                ${stats.badges.map(badgeId => {
            const badge = this.getBadgeInfo(badgeId);
            return `<div class="volunteer-badge" title="${badge.description}">${badge.icon}</div>`;
        }).join('')}
                            </div>
                        </div>
                    ` : ''}

                    <div class="volunteer-actions">
                        <button class="btn btn-primary" onclick="volunteerSystem.findNearbyTasks()">
                            📍 Find Nearby Tasks
                        </button>
                        <button class="btn btn-outline" onclick="volunteerSystem.showLeaderboard()">
                            🏆 View Leaderboard
                        </button>
                    </div>

                    <div class="assignments-section">
                        <h4>Your Assignments (${assignments.length})</h4>
                        ${assignments.length > 0 ? `
                            <div class="assignments-list">
                                ${assignments.map(a => `
                                    <div class="assignment-item status-${a.status}">
                                        <div class="assignment-header">
                                            <span class="assignment-id">${a.reportId}</span>
                                            <span class="assignment-status">${a.status}</span>
                                        </div>
                                        <div class="assignment-actions">
                                            ${a.status === 'assigned' ? `
                                                <button class="btn btn-sm" onclick="volunteerSystem.startWork('${a.id}')">
                                                    Start Work
                                                </button>
                                            ` : ''}
                                            ${a.status === 'in-progress' ? `
                                                <button class="btn btn-sm btn-primary" onclick="volunteerSystem.completeWork('${a.id}')">
                                                    Complete
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : '<p class="no-assignments">No active assignments. Find tasks nearby!</p>'}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    showRegistrationForm() {
        alert('Volunteer registration form would open here. Implement with proper UI form.');
    }

    findNearbyTasks() {
        const result = this.findNearbyIssues();
        if (result.success) {
            alert(`Found ${result.issues.length} nearby issues!`);
            // Show issues list
        }
    }

    showLeaderboard() {
        const leaderboard = this.getVolunteerLeaderboard();
        alert(`Top Volunteers:\n${leaderboard.map((v, i) => `${i + 1}. ${v.name} - ${v.totalHours}h`).join('\n')}`);
    }

    getBadgeInfo(badgeId) {
        const badges = {
            helping_hand: { icon: '👋', description: '10+ hours' },
            dedicated_helper: { icon: '⭐', description: '50+ hours' },
            century_volunteer: { icon: '🏅', description: '100+ hours' },
            active_volunteer: { icon: '✅', description: '10+ tasks' },
            task_master: { icon: '🎯', description: '50+ tasks' }
        };
        return badges[badgeId] || { icon: '🌟', description: badgeId };
    }

    getUserId() {
        return window.app?.currentUser?.phone || localStorage.getItem('tempUserId') || null;
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.volunteerSystem = new VolunteerSystem();
    });
} else {
    window.volunteerSystem = new VolunteerSystem();
}
