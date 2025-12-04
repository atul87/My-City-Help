// ====================================
//  AI ANALYTICS & PREDICTIONS
//  Sentiment Analysis, Predictive Analytics, Image Recognition
// ====================================

class AIAnalytics {
    constructor() {
        this.reports = [];
        this.predictions = {};
        this.hotspots = [];
        this.init();
    }

    init() {
        this.loadReports();
        this.analyzeTrends();
    }

    loadReports() {
        this.reports = window.app?.reports || [];
    }

    // ==============================
    // SENTIMENT ANALYSIS
    // ==============================

    analyzeSentiment(text) {
        if (!text) return { score: 0, urgency: 'low', confidence: 0 };

        const lowerText = text.toLowerCase();

        // Urgency keywords with weights
        const urgentKeywords = {
            'urgent': 3,
            'emergency': 4,
            'immediate': 3,
            'asap': 3,
            'critical': 4,
            'serious': 3,
            'dangerous': 4,
            'life-threatening': 5,
            'severe': 3,
            'major': 2,
            'broken': 2,
            'flooding': 4,
            'fire': 5,
            'accident': 4,
            'injured': 5,
            'blocked': 2,
            'overflow': 3,
            'leaking': 2,
            'smell': 2,
            'stink': 2
        };

        const frustrationKeywords = {
            'frustrated': 2,
            'angry': 2,
            'disappointed': 2,
            'again': 2,
            'still': 2,
            'months': 2,
            'weeks': 1,
            'ignored': 3,
            'neglected': 3,
            'nobody': 2,
            'never': 2,
            'always': 1,
            'terrible': 2,
            'awful': 2,
            'horrible': 2
        };

        let urgencyScore = 0;
        let frustrationScore = 0;
        let wordCount = 0;

        // Analyze urgency
        Object.entries(urgentKeywords).forEach(([word, weight]) => {
            const matches = (lowerText.match(new RegExp(word, 'g')) || []).length;
            urgencyScore += matches * weight;
            wordCount += matches;
        });

        // Analyze frustration
        Object.entries(frustrationKeywords).forEach(([word, weight]) => {
            const matches = (lowerText.match(new RegExp(word, 'g')) || []).length;
            frustrationScore += matches * weight;
            wordCount += matches;
        });

        // Check for exclamation marks and caps
        const exclamations = (text.match(/!/g) || []).length;
        const capsWords = (text.match(/\b[A-Z]{2,}\b/g) || []).length;

        urgencyScore += exclamations * 0.5;
        urgencyScore += capsWords * 0.3;

        // Normalize scores
        const textLength = text.split(' ').length;
        const normalizedUrgency = Math.min(10, (urgencyScore / Math.max(textLength / 10, 1)));
        const normalizedFrustration = Math.min(10, (frustrationScore / Math.max(textLength / 10, 1)));

        // Determine urgency level
        let urgencyLevel = 'low';
        const combinedScore = normalizedUrgency + (normalizedFrustration * 0.5);

        if (combinedScore >= 5) urgencyLevel = 'high';
        else if (combinedScore >= 2.5) urgencyLevel = 'medium';

        return {
            score: Math.round(combinedScore * 10) / 10,
            urgency: urgencyLevel,
            frustration: Math.round(normalizedFrustration * 10) / 10,
            confidence: Math.min(0.9, 0.4 + (wordCount * 0.05)),
            details: {
                urgentWords: urgencyScore,
                frustrationWords: frustrationScore,
                emphasizers: exclamations + capsWords
            }
        };
    }

    // Auto-categorize based on description
    suggestCategory(description, keywords = []) {
        if (!description) return null;

        const text = description.toLowerCase();
        const categories = CONFIG.CATEGORIES || [];

        // Category keyword mapping
        const categoryKeywords = {
            'road-maintenance': ['road', 'pothole', 'crack', 'asphalt', 'pavement', 'street', 'highway'],
            'street-light': ['light', 'lamp', 'dark', 'bulb', 'electricity', 'illumination'],
            'waste-management': ['garbage', 'trash', 'waste', 'dump', 'smell', 'cleanliness', 'sweeping'],
            'water-supply': ['water', 'pipe', 'leak', 'tap', 'supply', 'shortage', 'dripping'],
            'drainage': ['drain', 'overflow', 'flood', 'rainwater', 'sewer', 'clog', 'blocked'],
            'public-safety': ['dangerous', 'unsafe', 'security', 'crime', 'police', 'safety'],
            'parks': ['park', 'garden', 'playground', 'tree', 'bench', 'grass'],
            'noise': ['noise', 'loud', 'sound', 'disturbance', 'music', 'construction']
        };

        let bestMatch = { category: null, score: 0 };

        Object.entries(categoryKeywords).forEach(([catId, words]) => {
            let score = 0;
            words.forEach(word => {
                if (text.includes(word)) score++;
            });
            keywords.forEach(word => {
                if (words.includes(word.toLowerCase())) score += 2;
            });

            if (score > bestMatch.score) {
                bestMatch = { category: catId, score };
            }
        });

        if (bestMatch.score > 0) {
            const category = categories.find(c => c.id == bestMatch.category);
            return {
                categoryId: bestMatch.category,
                category: category,
                confidence: Math.min(0.9, bestMatch.score * 0.15)
            };
        }

        return null;
    }

    // ==============================
    // PREDICTIVE ANALYTICS
    // ==============================

    predictResolutionTime(report) {
        const category = report.category;
        const priority = report.priority;
        const sentiment = this.analyzeSentiment(report.description);

        // Historical data analysis
        const similarReports = this.reports.filter(r =>
            r.category === category &&
            r.status === 'Resolved' &&
            r.resolvedAt
        );

        if (similarReports.length < 3) {
            // Not enough data, use defaults
            return this.getDefaultResolutionTime(category, priority);
        }

        // Calculate average resolution time
        const resolutionTimes = similarReports.map(r => {
            const created = new Date(r.createdAt);
            const resolved = new Date(r.resolvedAt);
            return (resolved - created) / (1000 * 60 * 60 * 24); // days
        });

        const avgDays = resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length;
        const medianDays = this.getMedian(resolutionTimes);

        // Adjust based on priority and urgency
        let estimatedDays = medianDays;

        if (priority === 'High') estimatedDays *= 0.6;
        else if (priority === 'Low') estimatedDays *= 1.4;

        if (sentiment.urgency === 'high') estimatedDays *= 0.7;

        // Add seasonal factors
        const month = new Date().getMonth();
        if ([5, 6, 7].includes(month)) estimatedDays *= 1.2; // Monsoon delay

        return {
            estimatedDays: Math.max(1, Math.round(estimatedDays)),
            confidence: Math.min(0.85, similarReports.length * 0.1),
            basedOn: similarReports.length,
            range: {
                min: Math.max(1, Math.floor(estimatedDays * 0.7)),
                max: Math.ceil(estimatedDays * 1.3)
            }
        };
    }

    getDefaultResolutionTime(category, priority) {
        const defaults = {
            'road-maintenance': 14,
            'street-light': 7,
            'waste-management': 3,
            'water-supply': 5,
            'drainage': 10,
            'public-safety': 2,
            'parks': 21,
            'noise': 7
        };

        let days = defaults[category] || 10;

        if (priority === 'High') days = Math.ceil(days * 0.6);
        else if (priority === 'Low') days = Math.ceil(days * 1.4);

        return {
            estimatedDays: days,
            confidence: 0.3,
            basedOn: 0,
            range: { min: Math.ceil(days * 0.7), max: Math.ceil(days * 1.5) }
        };
    }

    // Identify hotspot areas
    identifyHotspots() {
        const locationGroups = {};

        this.reports.forEach(report => {
            if (!report.location?.address) return;

            // Group by area (simplified - in production, use actual coordinates)
            const area = this.extractArea(report.location.address);

            if (!locationGroups[area]) {
                locationGroups[area] = {
                    area,
                    count: 0,
                    unresolved: 0,
                    categories: {},
                    reports: []
                };
            }

            locationGroups[area].count++;
            if (report.status !== 'Resolved') {
                locationGroups[area].unresolved++;
            }

            const cat = report.category;
            locationGroups[area].categories[cat] = (locationGroups[area].categories[cat] || 0) + 1;
            locationGroups[area].reports.push(report.id);
        });

        // Sort by issue count
        this.hotspots = Object.values(locationGroups)
            .filter(g => g.count >= 3)
            .sort((a, b) => b.unresolved - a.unresolved)
            .slice(0, 10);

        return this.hotspots;
    }

    extractArea(address) {
        // Simple area extraction (in production, use geocoding)
        const parts = address.split(',');
        return parts[parts.length - 2]?.trim() || 'Unknown';
    }

    // Forecast seasonal issues
    forecastSeasonalIssues() {
        const month = new Date().getMonth();
        const forecasts = [];

        // Monsoon season (June-September)
        if ([5, 6, 7, 8].includes(month)) {
            forecasts.push({
                issue: 'Drainage & Flooding',
                likelihood: 'high',
                icon: '🌊',
                recommendation: 'Expect increased drainage complaints. Check flood-prone areas.'
            });
            forecasts.push({
                issue: 'Road Damage',
                likelihood: 'high',
                icon: '🚧',
                recommendation: 'Heavy rains cause potholes. Increase road maintenance monitoring.'
            });
        }

        // Summer (March-May)
        if ([2, 3, 4].includes(month)) {
            forecasts.push({
                issue: 'Water Shortage',
                likelihood: 'high',
                icon: '💧',
                recommendation: 'Peak water demand. Monitor supply complaints closely.'
            });
        }

        // Winter (November-February)
        if ([10, 11, 0, 1].includes(month)) {
            forecasts.push({
                issue: 'Fog & Visibility',
                likelihood: 'medium',
                icon: '🌫️',
                recommendation: 'Street light issues become more critical.'
            });
        }

        // Festival seasons
        const festivals = this.getUpcomingFestivals();
        if (festivals.length > 0) {
            forecasts.push({
                issue: 'Waste Management',
                likelihood: 'high',
                icon: '🗑️',
                recommendation: `${festivals[0]} approaching. Expect surge in waste management needs.`
            });
        }

        return forecasts;
    }

    getUpcomingFestivals() {
        const month = new Date().getMonth();
        const festivals = [];

        if (month === 9) festivals.push('Diwali');
        if ([2, 3].includes(month)) festivals.push('Holi');
        if (month === 7) festivals.push('Independence Day');

        return festivals;
    }

    // Suggest preventive maintenance
    suggestPreventiveMaintenance() {
        const suggestions = [];

        // Analyze trends
        const recentReports = this.reports
            .filter(r => {
                const age = (Date.now() - new Date(r.createdAt)) / (1000 * 60 * 60 * 24);
                return age <= 90; // Last 90 days
            });

        // Category frequency
        const categoryCount = {};
        recentReports.forEach(r => {
            categoryCount[r.category] = (categoryCount[r.category] || 0) + 1;
        });

        // Top categories
        Object.entries(categoryCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .forEach(([category, count]) => {
                const cat = CONFIG.CATEGORIES?.find(c => c.id == category);
                suggestions.push({
                    category: cat?.name.en || category,
                    icon: cat?.icon || '📋',
                    frequency: count,
                    recommendation: this.getMaintenanceRecommendation(category)
                });
            });

        return suggestions;
    }

    getMaintenanceRecommendation(category) {
        const recommendations = {
            'road-maintenance': 'Schedule quarterly road inspection in high-traffic areas',
            'street-light': 'Conduct monthly street light audits before monsoon',
            'waste-management': 'Increase collection frequency in high-density zones',
            'drainage': 'Clean drainage systems before monsoon season',
            'water-supply': 'Check pipe infrastructure in areas with frequent complaints'
        };

        return recommendations[category] || 'Monitor and schedule regular inspections';
    }

    // ==============================
    // IMAGE ANALYSIS (Client-side)
    // ==============================

    async analyzeImage(imageFile) {
        return new Promise((resolve) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const analysis = {
                        width: img.width,
                        height: img.height,
                        aspectRatio: (img.width / img.height).toFixed(2),
                        quality: this.assessImageQuality(img),
                        suggestions: []
                    };

                    // Basic quality checks
                    if (img.width < 640 || img.height < 480) {
                        analysis.suggestions.push('⚠️ Image resolution is low. Consider using a higher quality photo.');
                    }

                    if (analysis.quality < 0.5) {
                        analysis.suggestions.push('💡 Photo appears blurry. Try taking another shot with better focus.');
                    }

                    resolve(analysis);
                };
                img.src = e.target.result;
            };

            reader.readAsDataURL(imageFile);
        });
    }

    assessImageQuality(img) {
        // Simple quality assessment based on size and aspect ratio
        const sizeScore = Math.min(1, (img.width * img.height) / (1920 * 1080));
        const ratioScore = Math.abs(img.width / img.height - 1.33) < 0.5 ? 1 : 0.7;

        return (sizeScore + ratioScore) / 2;
    }

    // ==============================
    // INSIGHTS DASHBOARD
    // ==============================

    generateInsights() {
        return {
            sentiment: this.getOverallSentiment(),
            hotspots: this.identifyHotspots(),
            forecasts: this.forecastSeasonalIssues(),
            preventive: this.suggestPreventiveMaintenance(),
            trends: this.analyzeTrends()
        };
    }

    getOverallSentiment() {
        const recent = this.reports.slice(-50);
        const sentiments = recent.map(r => this.analyzeSentiment(r.description));

        const avgUrgency = sentiments.reduce((sum, s) => sum + s.score, 0) / sentiments.length;
        const highUrgency = sentiments.filter(s => s.urgency === 'high').length;

        return {
            averageScore: Math.round(avgUrgency * 10) / 10,
            highUrgencyCount: highUrgency,
            percentage: Math.round((highUrgency / recent.length) * 100)
        };
    }

    analyzeTrends() {
        // 30-day trend analysis
        const days = 30;
        const millisecondsPerDay = 1000 * 60 * 60 * 24;
        const now = Date.now();

        const trendData = [];
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(now - (i * millisecondsPerDay));
            const dayStart = new Date(date.setHours(0, 0, 0, 0)).getTime();
            const dayEnd = dayStart + millisecondsPerDay;

            const count = this.reports.filter(r => {
                const created = new Date(r.createdAt).getTime();
                return created >= dayStart && created < dayEnd;
            }).length;

            trendData.push({ date: new Date(dayStart), count });
        }

        // Calculate trend direction
        const firstHalf = trendData.slice(0, 15).reduce((sum, d) => sum + d.count, 0);
        const secondHalf = trendData.slice(15).reduce((sum, d) => sum + d.count, 0);

        const direction = secondHalf > firstHalf ? 'increasing' :
            secondHalf < firstHalf ? 'decreasing' : 'stable';

        return {
            direction,
            data: trendData,
            change: Math.abs(secondHalf - firstHalf)
        };
    }

    // Utility
    getMedian(arr) {
        const sorted = arr.slice().sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.aiAnalytics = new AIAnalytics();
    });
} else {
    window.aiAnalytics = new AIAnalytics();
}
