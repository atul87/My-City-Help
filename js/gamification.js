// ====================================
//  ADVANCED GAMIFICATION SYSTEM
//  Streaks, Challenges, Achievements, Leaderboards
// ====================================

class GamificationSystem {
    constructor() {
        this.userData = this.loadUserData();
        this.challenges = this.loadChallenges();
        this.leaderboards = this.loadLeaderboards();
        this.achievements = this.loadAchievements();
        this.init();
    }

    init() {
        this.checkDailyStreak();
        this.updateChallenges();
        this.calculateMembershipTier();
        this.checkAchievements();
    }

    loadUserData() {
        const defaults = {
            userId: window.app?.currentUser?.phone || 'guest',
            points: 0,
            totalPoints: 0,
            level: 1,
            streak: 0,
            lastLoginDate: null,
            longestStreak: 0,
            completedChallenges: [],
            earnedBadges: [],
            tier: 'Bronze',
            referralCode: this.generateReferralCode(),
            referredUsers: [],
            loginDates: []
        };

        try {
            const saved = localStorage.getItem('gamification_user_data');
            return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
        } catch (e) {
            return defaults;
        }
    }

    saveUserData() {
        try {
            localStorage.setItem('gamification_user_data', JSON.stringify(this.userData));
        } catch (e) {
            console.error('Failed to save gamification data:', e);
        }
    }

    // Daily Login Streak System
    checkDailyStreak() {
        const today = new Date().toDateString();
        const lastLogin = this.userData.lastLoginDate;

        if (lastLogin === today) {
            // Already logged in today
            return;
        }

        if (lastLogin) {
            const lastDate = new Date(lastLogin);
            const currentDate = new Date(today);
            const diffDays = Math.floor((currentDate - lastDate) / (1000 * 60 * 60 * 24));

            if (diffDays === 1) {
                // Consecutive day - increment streak
                this.userData.streak++;
                this.userData.longestStreak = Math.max(this.userData.longestStreak, this.userData.streak);
                this.awardStreakBonus(this.userData.streak);
            } else if (diffDays > 1) {
                // Streak broken
                this.userData.streak = 1;
            }
        } else {
            // First login
            this.userData.streak = 1;
        }

        this.userData.lastLoginDate = today;
        this.userData.loginDates.push(today);
        this.saveUserData();

        // Show streak notification
        this.showStreakNotification();
    }

    awardStreakBonus(streak) {
        let bonus = 0;
        if (streak % 30 === 0) bonus = 500; // Monthly streak
        else if (streak % 7 === 0) bonus = 100; // Weekly streak
        else if (streak >= 3) bonus = 10 * streak; // Daily bonus

        if (bonus > 0) {
            this.awardPoints(bonus, `${streak}-day streak bonus!`);
        }
    }

    showStreakNotification() {
        const streak = this.userData.streak;
        let message = `🔥 ${streak} day streak!`;

        if (streak === 1) {
            message = '👋 Welcome back!';
        } else if (streak % 30 === 0) {
            message = `🎉 Amazing! ${streak} day streak! +500 bonus points!`;
        } else if (streak % 7 === 0) {
            message = `🔥 ${streak} day streak! +100 bonus points!`;
        }

        if (window.notificationManager) {
            window.notificationManager.addNotification(
                'Daily Streak',
                message,
                'success'
            );
        }
    }

    // Weekly Challenges System
    loadChallenges() {
        const defaultChallenges = [
            {
                id: 'weekly_1',
                title: 'Report Master',
                description: 'Submit 5 reports this week',
                target: 5,
                progress: 0,
                reward: 100,
                type: 'weekly',
                icon: '📢',
                expiresAt: this.getWeekEnd()
            },
            {
                id: 'weekly_2',
                title: 'Community Helper',
                description: 'Comment on 10 reports',
                target: 10,
                progress: 0,
                reward: 75,
                type: 'weekly',
                icon: '💬',
                expiresAt: this.getWeekEnd()
            },
            {
                id: 'weekly_3',
                title: 'Social Butterfly',
                description: 'Share 3 reports on social media',
                target: 3,
                progress: 0,
                reward: 50,
                type: 'weekly',
                icon: '🦋',
                expiresAt: this.getWeekEnd()
            },
            {
                id: 'daily_1',
                title: 'Daily Contributor',
                description: 'Submit 1 report today',
                target: 1,
                progress: 0,
                reward: 25,
                type: 'daily',
                icon: '⭐',
                expiresAt: this.getDayEnd()
            }
        ];

        try {
            const saved = localStorage.getItem('gamification_challenges');
            if (saved) {
                const challenges = JSON.parse(saved);
                // Reset expired challenges
                return challenges.map(c => {
                    if (new Date(c.expiresAt) < new Date()) {
                        c.progress = 0;
                        c.expiresAt = c.type === 'daily' ? this.getDayEnd() : this.getWeekEnd();
                    }
                    return c;
                });
            }
            return defaultChallenges;
        } catch (e) {
            return defaultChallenges;
        }
    }

    saveChallenges() {
        try {
            localStorage.setItem('gamification_challenges', JSON.stringify(this.challenges));
        } catch (e) {
            console.error('Failed to save challenges:', e);
        }
    }

    updateChallenges() {
        // This will be called when user performs actions
        this.saveChallenges();
    }

    updateChallengeProgress(challengeId, increment = 1) {
        const challenge = this.challenges.find(c => c.id === challengeId);
        if (!challenge) return;

        challenge.progress += increment;

        if (challenge.progress >= challenge.target && !this.userData.completedChallenges.includes(challengeId)) {
            this.completeChallenge(challengeId);
        }

        this.saveChallenges();
    }

    completeChallenge(challengeId) {
        const challenge = this.challenges.find(c => c.id === challengeId);
        if (!challenge) return;

        this.userData.completedChallenges.push(challengeId);
        this.awardPoints(challenge.reward, `Challenge completed: ${challenge.title}!`);

        if (window.notificationManager) {
            window.notificationManager.addNotification(
                `${challenge.icon} Challenge Complete!`,
                `${challenge.title} - Earned ${challenge.reward} points!`,
                'success'
            );
        }

        this.saveUserData();
    }

    getWeekEnd() {
        const now = new Date();
        const dayOfWeek = now.getDay();
        const daysUntilSunday = 7 - dayOfWeek;
        const weekEnd = new Date(now);
        weekEnd.setDate(now.getDate() + daysUntilSunday);
        weekEnd.setHours(23, 59, 59, 999);
        return weekEnd.toISOString();
    }

    getDayEnd() {
        const dayEnd = new Date();
        dayEnd.setHours(23, 59, 59, 999);
        return dayEnd.toISOString();
    }

    // Tiered Membership System
    calculateMembershipTier() {
        const points = this.userData.totalPoints;

        if (points >= 5000) {
            this.userData.tier = 'Platinum';
        } else if (points >= 2000) {
            this.userData.tier = 'Gold';
        } else if (points >= 500) {
            this.userData.tier = 'Silver';
        } else {
            this.userData.tier = 'Bronze';
        }

        this.saveUserData();
    }

    getTierBenefits(tier) {
        const benefits = {
            Bronze: {
                multiplier: 1.0,
                perks: ['Basic rewards access', 'Standard support'],
                color: '#CD7F32'
            },
            Silver: {
                multiplier: 1.2,
                perks: ['20% bonus points', 'Priority support', 'Exclusive badges'],
                color: '#C0C0C0'
            },
            Gold: {
                multiplier: 1.5,
                perks: ['50% bonus points', 'VIP support', 'Premium rewards', 'Custom profile'],
                color: '#FFD700'
            },
            Platinum: {
                multiplier: 2.0,
                perks: ['Double points', '24/7 support', 'All rewards unlocked', 'Special recognition', 'Early access'],
                color: '#E5E4E2'
            }
        };

        return benefits[tier] || benefits.Bronze;
    }

    // Points System
    awardPoints(points, reason = 'Activity completed') {
        const tierMultiplier = this.getTierBenefits(this.userData.tier).multiplier;
        const actualPoints = Math.floor(points * tierMultiplier);

        this.userData.points += actualPoints;
        this.userData.totalPoints += actualPoints;

        // Check for level up
        this.checkLevelUp();
        this.calculateMembershipTier();
        this.saveUserData();

        // Show toast
        if (window.app && typeof window.app.showToast === 'function') {
            window.app.showToast(`+${actualPoints} points! ${reason}`, 'success');
        }

        return actualPoints;
    }

    spendPoints(points, item) {
        if (this.userData.points < points) {
            return { success: false, error: 'Insufficient points' };
        }

        this.userData.points -= points;
        this.saveUserData();

        if (window.notificationManager) {
            window.notificationManager.addNotification(
                'Points Spent',
                `Redeemed ${item} for ${points} points`,
                'info'
            );
        }

        return { success: true };
    }

    checkLevelUp() {
        const pointsPerLevel = 100;
        const newLevel = Math.floor(this.userData.totalPoints / pointsPerLevel) + 1;

        if (newLevel > this.userData.level) {
            this.userData.level = newLevel;

            if (window.notificationManager) {
                window.notificationManager.addNotification(
                    `🎉 Level Up!`,
                    `You've reached level ${newLevel}!`,
                    'success'
                );
            }
        }
    }

    // Advanced Leaderboard System
    loadLeaderboards() {
        try {
            const saved = localStorage.getItem('gamification_leaderboards');
            return saved ? JSON.parse(saved) : { global: [], city: [], neighborhood: [] };
        } catch (e) {
            return { global: [], city: [], neighborhood: [] };
        }
    }

    saveLeaderboards() {
        try {
            localStorage.setItem('gamification_leaderboards', JSON.stringify(this.leaderboards));
        } catch (e) {
            console.error('Failed to save leaderboards:', e);
        }
    }

    updateLeaderboard(type = 'global') {
        const entry = {
            userId: this.userData.userId,
            name: window.app?.currentUser?.name || 'Anonymous',
            points: this.userData.totalPoints,
            level: this.userData.level,
            tier: this.userData.tier,
            streak: this.userData.streak,
            badges: this.userData.earnedBadges.length,
            timestamp: new Date().toISOString()
        };

        if (!this.leaderboards[type]) {
            this.leaderboards[type] = [];
        }

        // Update or add entry
        const existingIndex = this.leaderboards[type].findIndex(e => e.userId === entry.userId);
        if (existingIndex >= 0) {
            this.leaderboards[type][existingIndex] = entry;
        } else {
            this.leaderboards[type].push(entry);
        }

        // Sort by points
        this.leaderboards[type].sort((a, b) => b.points - a.points);

        // Keep top 100
        this.leaderboards[type] = this.leaderboards[type].slice(0, 100);

        this.saveLeaderboards();
    }

    getLeaderboard(type = 'global', limit = 10) {
        return (this.leaderboards[type] || []).slice(0, limit);
    }

    getUserRank(type = 'global') {
        const leaderboard = this.leaderboards[type] || [];
        const index = leaderboard.findIndex(e => e.userId === this.userData.userId);
        return index >= 0 ? index + 1 : null;
    }

    // Achievement System
    loadAchievements() {
        const achievements = [
            { id: 'first_report', name: 'First Steps', description: 'Submit your first report', icon: '🌟', unlocked: false, progress: 0, target: 1 },
            { id: 'reporter_5', name: 'Reporter', description: 'Submit 5 reports', icon: '📝', unlocked: false, progress: 0, target: 5 },
            { id: 'reporter_25', name: 'Active Reporter', description: 'Submit 25 reports', icon: '📰', unlocked: false, progress: 0, target: 25 },
            { id: 'reporter_100', name: 'Report Master', description: 'Submit 100 reports', icon: '🏆', unlocked: false, progress: 0, target: 100, rare: true },
            { id: 'streak_7', name: 'Week Warrior', description: '7-day login streak', icon: '🔥', unlocked: false, progress: 0, target: 7 },
            { id: 'streak_30', name: 'Month Master', description: '30-day login streak', icon: '🎯', unlocked: false, progress: 0, target: 30, rare: true },
            { id: 'commenter_10', name: 'Conversationalist', description: 'Comment 10 times', icon: '💬', unlocked: false, progress: 0, target: 10 },
            { id: 'sharer_5', name: 'Social Star', description: 'Share 5 reports', icon: '⭐', unlocked: false, progress: 0, target: 5 },
            { id: 'points_1000', name: 'Points Pro', description: 'Earn 1000 points', icon: '💰', unlocked: false, progress: 0, target: 1000 },
            { id: 'points_5000', name: 'Points Legend', description: 'Earn 5000 points', icon: '👑', unlocked: false, progress: 0, target: 5000, rare: true },
            { id: 'helper_resolved', name: 'Problem Solver', description: 'Have 10 reports resolved', icon: '✅', unlocked: false, progress: 0, target: 10 },
            { id: 'platinum_tier', name: 'Platinum Member', description: 'Reach Platinum tier', icon: '💎', unlocked: false, progress: 0, target: 1, rare: true }
        ];

        try {
            const saved = localStorage.getItem('gamification_achievements');
            if (saved) {
                const savedAchievements = JSON.parse(saved);
                // Merge with defaults
                return achievements.map(a => {
                    const saved = savedAchievements.find(s => s.id === a.id);
                    return saved || a;
                });
            }
            return achievements;
        } catch (e) {
            return achievements;
        }
    }

    saveAchievements() {
        try {
            localStorage.setItem('gamification_achievements', JSON.stringify(this.achievements));
        } catch (e) {
            console.error('Failed to save achievements:', e);
        }
    }

    checkAchievements() {
        // Update achievement progress based on user data
        this.achievements.forEach(achievement => {
            if (achievement.unlocked) return;

            let progress = 0;

            // Calculate progress based on achievement type
            if (achievement.id.startsWith('reporter_')) {
                const reports = window.app?.reports?.filter(r => r.reporterId === this.userData.userId) || [];
                progress = reports.length;
            } else if (achievement.id.startsWith('streak_')) {
                progress = this.userData.streak;
            } else if (achievement.id.startsWith('points_')) {
                progress = this.userData.totalPoints;
            } else if (achievement.id === 'platinum_tier') {
                progress = this.userData.tier === 'Platinum' ? 1 : 0;
            }

            achievement.progress = progress;

            if (progress >= achievement.target && !achievement.unlocked) {
                this.unlockAchievement(achievement.id);
            }
        });

        this.saveAchievements();
    }

    unlockAchievement(achievementId) {
        const achievement = this.achievements.find(a => a.id === achievementId);
        if (!achievement || achievement.unlocked) return;

        achievement.unlocked = true;
        this.userData.earnedBadges.push(achievementId);

        const bonusPoints = achievement.rare ? 200 : 50;
        this.awardPoints(bonusPoints, `Achievement unlocked: ${achievement.name}!`);

        if (window.notificationManager) {
            window.notificationManager.addNotification(
                `${achievement.icon} Achievement Unlocked!`,
                `${achievement.name} - ${achievement.description}`,
                'success'
            );
        }

        this.saveUserData();
        this.saveAchievements();
    }

    getAchievementProgress(achievementId) {
        const achievement = this.achievements.find(a => a.id === achievementId);
        if (!achievement) return 0;
        return Math.min(100, (achievement.progress / achievement.target) * 100);
    }

    // Referral System
    generateReferralCode() {
        return 'REF' + Math.random().toString(36).substr(2, 8).toUpperCase();
    }

    applyReferralCode(code) {
        if (code === this.userData.referralCode) {
            return { success: false, error: 'Cannot use your own referral code' };
        }

        // In a real app, this would verify with backend
        const bonus = 100;
        this.awardPoints(bonus, 'Referral bonus!');

        return { success: true, bonus };
    }

    getReferralStats() {
        return {
            code: this.userData.referralCode,
            referred: this.userData.referredUsers.length,
            earned: this.userData.referredUsers.length * 50
        };
    }

    // Seasonal Events
    getCurrentEvent() {
        const now = new Date();
        const month = now.getMonth();

        const events = {
            0: { name: 'New Year Bonus', multiplier: 1.5, icon: '🎉' },
            7: { name: 'Independence Day Special', multiplier: 2.0, icon: '🇮🇳' },
            10: { name: 'Diwali Celebration', multiplier: 2.5, icon: '🪔' }
        };

        return events[month] || null;
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.gamificationSystem = new GamificationSystem();
    });
} else {
    window.gamificationSystem = new GamificationSystem();
}
