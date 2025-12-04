// ====================================
//  KANPUR CIVIC PORTAL - MAIN APPLICATION
//  Complete Frontend with All Features
// ====================================

class CivicPortalApp {
    constructor() {
        this.currentLang = 'en';
        this.currentUser = null;
        this.currentSection = 'home';
        this.currentStep = 1;
        this.maxSteps = 4;
        this.reports = [];
        this.selectedCategory = null;
        this.selectedLocation = null;
        this.uploadedPhoto = null;
        this.recognition = null;
        this.currentRecordingField = null;
        this.map = null;
        this.charts = {};
        this.isAdmin = false;

        this.init();
    }

    // ====================================
    // INITIALIZATION
    // ====================================

    async init() {
        try {
            // Load saved theme
            const savedTheme = localStorage.getItem('theme');
            if (savedTheme) {
                document.documentElement.dataset.theme = savedTheme;
                const icon = document.querySelector('.theme-icon');
                if (icon) {
                    icon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
                }
            }

            // Check for existing session
            const token = localStorage.getItem('token');
            if (token) {
                this.currentUser = JSON.parse(localStorage.getItem('user'));
                this.updateUserUI();
            }

            // Load initial data
            await this.loadInitialData();

            // Setup event listeners
            this.setupEventListeners();

            // Initialize components
            this.initializeComponents();

            // Setup speech recognition
            this.setupSpeechRecognition();

            // Hide loading screen
            setTimeout(() => {
                document.getElementById('loading-screen').classList.add('hidden');
            }, 1000);

            console.log('✅ Civic Portal initialized successfully');
        } catch (error) {
            console.error('Initialization error:', error);
            this.showToast('Failed to connect to server', 'error');
            document.getElementById('loading-screen').classList.add('hidden');
        }
    }

    async loadInitialData() {
        try {
            // Fetch categories
            const catResponse = await this.fetchAPI('/categories');
            if (catResponse && catResponse.categories) {
                // Update global categories if needed, or just use them
                // For now we use the static ones in config.js as fallback/base
            }

            // Fetch recent reports
            await this.fetchReports();

            // Update statistics
            this.updateStatistics();

            // Fetch rewards if logged in
            if (this.currentUser) {
                this.fetchUserPoints();
            }
        } catch (error) {
            console.error('Failed to load initial data:', error);
            // Fallback to empty state or cached data
        }
    }

    async fetchReports() {
        try {
            const response = await this.fetchAPI('/reports?limit=10');
            if (response && response.reports) {
                this.reports = response.reports.map(r => ({
                    ...r,
                    id: r.tracking_id,
                    createdAt: new Date(r.created_at),
                    title: typeof r.title === 'string' ? r.title : r.title,
                    description: r.description || '',
                    category: r.category_id || r.category,
                    upvotes: r.upvotes || 0
                }));
                this.renderRecentReports();
                this.updateStatistics();
            }
        } catch (error) {
            console.error('Error fetching reports:', error);
        }
    }

    // ====================================
    // API HELPER
    // ====================================

    // ====================================
    // API HELPER (MOCKED FOR FRONTEND-ONLY)
    // ====================================

    async fetchAPI(endpoint, options = {}) {
        const url = `${CONFIG.API_BASE_URL}${endpoint}`;

        // Add JWT token if available
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Request failed');
            }

            return await response.json();
        } catch (error) {
            console.error(`API Error (${endpoint}):`, error);
            throw error;
        }
    }

    async handleMockRequest(endpoint, options) {
        const method = options.method || 'GET';
        const body = options.body ? JSON.parse(options.body) : null;

        // Helper to get data
        const getDb = () => {
            const db = localStorage.getItem('civic_portal_db');
            return db ? JSON.parse(db) : this.initializeMockData();
        };

        const saveDb = (data) => {
            localStorage.setItem('civic_portal_db', JSON.stringify(data));
        };

        const db = getDb();

        // --- AUTH ROUTES ---

        if (endpoint === '/auth/login' && method === 'POST') {
            const user = db.users.find(u => u.phone === body.phone && u.password === body.password);
            if (user) {
                return {
                    token: 'mock-jwt-token-' + Date.now(),
                    user: {
                        name: user.name,
                        full_name: user.name,
                        phone: user.phone,
                        role: user.role,
                        points: user.points,
                        level: user.level
                    }
                };
            }
            throw new Error('Invalid credentials');
        }

        // --- REPORT ROUTES ---

        if (endpoint.startsWith('/reports?limit=')) {
            return { reports: db.reports.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10) };
        }

        if (endpoint === '/reports' && method === 'POST') {
            const newReport = {
                id: db.reports.length + 1,
                tracking_id: `KNP-${new Date().getFullYear()}-${String(db.reports.length + 1).padStart(3, '0')}`,
                ...body,
                status: 'Submitted',
                created_at: new Date().toISOString(),
                upvotes: 0,
                reporter_phone: body.reporter_phone,
                reporterId: body.reporter_phone,
                history: [{ status: 'Submitted', changed_at: new Date().toISOString(), notes: 'Report received' }]
            };

            db.reports.unshift(newReport);

            // Add points to user if logged in
            let pointsEarned = 50;
            if (this.currentUser) {
                const userIdx = db.users.findIndex(u => u.phone === this.currentUser.phone);
                if (userIdx >= 0) {
                    db.users[userIdx].points += pointsEarned;
                    this.currentUser.points = db.users[userIdx].points;
                    localStorage.setItem('user', JSON.stringify(this.currentUser));
                }
            }

            saveDb(db);
            return { report: newReport, points_earned: pointsEarned };
        }

        if (endpoint.startsWith('/reports/') && method === 'GET') {
            const id = endpoint.split('/')[2];
            const report = db.reports.find(r => r.tracking_id === id || r.id == id);
            if (report) return { report };
            throw new Error('Report not found');
        }

        if (endpoint.includes('/upvote') && method === 'POST') {
            const id = endpoint.split('/')[2];
            const report = db.reports.find(r => r.id == id || r.tracking_id === id);
            if (report) {
                report.upvotes = (report.upvotes || 0) + 1;
                saveDb(db);

                // Update local reports array
                const localReport = this.reports.find(r => r.id == id || r.tracking_id === id);
                if (localReport) {
                    localReport.upvotes = report.upvotes;
                }

                return { success: true, upvotes: report.upvotes };
            }
            throw new Error('Report not found');
        }

        if (endpoint === '/reports/analyze' && method === 'POST') {
            // Mock AI analysis
            const duplicates = db.reports.filter(r => r.category_id === body.category_id && Math.random() > 0.8);
            return {
                suggested_category: body.category_id ? null : { id: 1, name: 'Pothole' },
                duplicates: duplicates.map(d => ({ ...d, distance: Math.floor(Math.random() * 500) }))
            };
        }

        // --- USER ROUTES ---

        if (endpoint.includes('/points')) {
            const phone = endpoint.split('/')[2];
            const user = db.users.find(u => u.phone === phone);
            if (user) {
                return {
                    points: {
                        total_points: user.points,
                        level_name: user.level
                    }
                };
            }
            return { points: { total_points: 0, level_name: 'New Citizen' } };
        }

        // --- ADMIN ROUTES ---

        if (endpoint === '/analytics/summary') {
            const stats = {
                total_reports: db.reports.length,
                by_status: {
                    'Submitted': db.reports.filter(r => r.status === 'Submitted').length,
                    'In-Progress': db.reports.filter(r => r.status === 'In-Progress').length,
                    'Resolved': db.reports.filter(r => r.status === 'Resolved').length
                },
                monthly_trends: [
                    { month: 'Jan', count: 12 }, { month: 'Feb', count: 19 },
                    { month: 'Mar', count: 3 }, { month: 'Apr', count: 5 },
                    { month: 'May', count: 2 }, { month: 'Jun', count: 3 }
                ],
                by_category: CATEGORIES.map(c => ({
                    name: c.name.en,
                    count: db.reports.filter(r => r.category === c.id).length
                }))
            };
            return stats;
        }

        // --- CHAT ROUTE ---

        if (endpoint === '/chat' && method === 'POST') {
            const msg = body.message.toLowerCase();
            let response = "I'm not sure how to help with that. You can try reporting an issue or tracking an existing one.";

            if (msg.includes('hello') || msg.includes('hi')) {
                response = "Hello! How can I assist you with civic issues today?";
            } else if (msg.includes('report')) {
                response = "You can report an issue by clicking the 'Report Issue' tab. It takes just 4 simple steps!";
            } else if (msg.includes('track') || msg.includes('status')) {
                response = "To track a report, go to the 'Track' tab and enter your Tracking ID.";
            } else if (msg.includes('pothole')) {
                response = "Potholes fall under the Public Works department. Please report it with a photo if possible.";
            } else if (msg.includes('garbage')) {
                response = "Garbage issues are handled by the Sanitation department. We usually resolve these within 24 hours.";
            } else if (msg.includes('reward') || msg.includes('point')) {
                response = "You earn points for every report! 10 points for submission, 25 for resolution. Redeem them in the Rewards tab.";
            }

            return { response };
        }

        // --- ADMIN STATUS UPDATE ---

        if (endpoint.includes('/status') && method === 'PUT') {
            const id = endpoint.split('/')[2];
            const report = db.reports.find(r => r.id == id || r.tracking_id === id);

            if (report) {
                report.status = body.status;
                report.history = report.history || [];
                report.history.push({
                    status: body.status,
                    changed_at: new Date().toISOString(),
                    notes: body.notes || 'Status updated'
                });

                // Update points if resolved
                if (body.status === 'Resolved' && report.reporter_phone) {
                    const userIdx = db.users.findIndex(u => u.phone === report.reporter_phone);
                    if (userIdx >= 0) {
                        db.users[userIdx].points += 25;
                    }
                }

                saveDb(db);
                return { success: true, report };
            }
            throw new Error('Report not found');
        }

        // Default
        return {};
    }

    initializeMockData() {
        const existing = localStorage.getItem('civic_portal_db');
        if (existing) {
            try {
                return JSON.parse(existing);
            } catch (e) {
                console.error('Failed to parse existing data:', e);
            }
        }

        const initialData = {
            users: [
                { name: 'Demo User', phone: '+91-9876543210', password: 'demo123', role: 'user', points: 150, level: 'Active Citizen' },
                { name: 'Admin User', phone: 'admin', password: 'admin123', role: 'admin', points: 0, level: 'Admin' }
            ],
            reports: [
                {
                    id: 1,
                    tracking_id: 'KNP-2025-001',
                    category: 1,
                    title: 'Large Pothole on Main Road',
                    description: 'A very large pothole causing traffic issues near the market.',
                    priority: 'High',
                    address: 'Main Road, Kanpur',
                    latitude: 23.3441,
                    longitude: 85.3096,
                    status: 'In-Progress',
                    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
                    upvotes: 12,
                    history: [
                        { status: 'Submitted', changed_at: new Date(Date.now() - 86400000 * 2).toISOString() },
                        { status: 'In-Progress', changed_at: new Date(Date.now() - 86400000).toISOString(), notes: 'Crew dispatched' }
                    ]
                },
                {
                    id: 2,
                    tracking_id: 'KNP-2025-002',
                    category: 2,
                    title: 'Street Light Not Working',
                    description: 'Street light pole #45 is flickering.',
                    priority: 'Medium',
                    address: 'Circular Road, Lalpur',
                    latitude: 23.3700,
                    longitude: 85.3250,
                    status: 'Submitted',
                    created_at: new Date(Date.now() - 43200000).toISOString(),
                    upvotes: 5,
                    history: [
                        { status: 'Submitted', changed_at: new Date(Date.now() - 43200000).toISOString() }
                    ]
                },
                {
                    id: 3,
                    tracking_id: 'KNP-2025-003',
                    category: 3,
                    title: 'Garbage Pileup',
                    description: 'Garbage has not been collected for 3 days.',
                    priority: 'High',
                    address: 'Harmu Housing Colony',
                    latitude: 23.3550,
                    longitude: 85.2900,
                    status: 'Resolved',
                    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
                    upvotes: 24,
                    history: [
                        { status: 'Submitted', changed_at: new Date(Date.now() - 86400000 * 5).toISOString() },
                        { status: 'Resolved', changed_at: new Date(Date.now() - 86400000).toISOString(), notes: 'Cleaned up' }
                    ]
                }
            ]
        };
        localStorage.setItem('civic_portal_db', JSON.stringify(initialData));
        return initialData;
    }

    // ====================================
    // EVENT LISTENERS
    // ====================================

    setupEventListeners() {
        // Navigation tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const section = e.currentTarget.dataset.section;
                this.switchSection(section);
            });
        });

        // Language toggle
        document.getElementById('lang-toggle')?.addEventListener('click', () => {
            this.toggleLanguage();
        });

        // Theme toggle
        document.getElementById('theme-toggle')?.addEventListener('click', () => {
            this.toggleTheme();
        });

        // Login button
        document.getElementById('login-btn')?.addEventListener('click', () => {
            this.showLogin();
        });

        // Logout button
        document.getElementById('logout-btn')?.addEventListener('click', () => {
            this.logout();
        });

        // Form navigation
        document.getElementById('next-btn')?.addEventListener('click', () => {
            this.nextStep();
        });

        document.getElementById('prev-btn')?.addEventListener('click', () => {
            this.prevStep();
        });

        // Form submission
        document.getElementById('report-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitReport();
        });

        // Track form
        document.getElementById('track-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.trackReport();
        });

        // Admin login
        document.getElementById('admin-login-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.adminLogin();
        });

        // User login
        document.getElementById('login-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Voice buttons
        document.querySelectorAll('.voice-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const field = e.target.dataset.field;
                const input = document.getElementById(field);
                this.toggleVoiceInput(input, btn);
            });
        });

        // Get location button
        document.getElementById('get-location-btn')?.addEventListener('click', () => {
            this.getCurrentLocation();
        });

        // File upload
        document.getElementById('photo')?.addEventListener('change', (e) => {
            this.handleFileUpload(e);
        });

        // Character counters with debounce
        ['title', 'description'].forEach(id => {
            const input = document.getElementById(id);
            if (input) {
                const debouncedUpdate = window.performanceOptimizer?.debounce(
                    () => this.updateCharCount(id),
                    150,
                    `charcount-${id}`
                ) || (() => this.updateCharCount(id));

                input.addEventListener('input', debouncedUpdate);
            }
        });

        // Smart Analysis (Categorization & Duplicates)
        document.getElementById('description')?.addEventListener('blur', () => {
            this.analyzeReportContent();
        });

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').classList.remove('show');
            });
        });

        // FAB buttons
        document.getElementById('ai-chat-fab')?.addEventListener('click', () => {
            this.openAIChat();
        });

        document.getElementById('voice-fab')?.addEventListener('click', () => {
            this.showToast('Voice assistant coming soon!', 'info');
        });

        // Rewards tabs
        document.querySelectorAll('.rewards-tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.target.dataset.tab;
                this.switchRewardsTab(tab);
            });
        });
    }

    // ====================================
    // UI COMPONENTS
    // ====================================

    initializeComponents() {
        // Render categories
        this.renderCategories();

        // Render recent reports
        this.renderRecentReports();

        // Render rewards
        this.renderRewards();

        // Render badges
        this.renderBadges();

        // Initialize map
        this.initializeMap();

        // Initialize search
        this.searchFilter = new SearchFilter(this);
        this.searchFilter.init();

        // Setup form validation
        this.setupFormValidation();
    }

    setupFormValidation() {
        const form = document.getElementById('report-form');
        if (!form) return;

        const inputs = {
            title: ['required', { minLength: 5 }],
            description: ['required', { minLength: 10 }],
            'reporter-name': ['required'],
            'reporter-phone': ['required', 'phone'],
            'reporter-email': ['email']
        };

        Object.entries(inputs).forEach(([id, rules]) => {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('blur', () => {
                    const errors = Validator.validate(input, rules);
                    Validator.showError(input, errors);
                });
                input.addEventListener('input', () => {
                    if (input.classList.contains('error')) {
                        const errors = Validator.validate(input, rules);
                        if (errors.length === 0) {
                            Validator.clearError(input);
                            input.classList.add('success');
                        }
                    }
                });
            }
        });
    }

    viewReportDetails(id) {
        const report = this.reports.find(r => r.id === id || r.tracking_id === id);
        if (!report) return;

        const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.dataset.reportId = id;

        const title = typeof report.title === 'string' ? report.title : (report.title?.[this.currentLang] || 'Untitled');
        const description = report.description || 'No description';

        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h3>${report.id}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div style="padding: var(--spacing-xl);">
                    <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem;">
                        <span style="font-size: 3rem;">${category.icon}</span>
                        <div>
                            <h4>${title}</h4>
                            <span class="report-status status-${report.status.toLowerCase().replace(' ', '-')}">${report.status}</span>
                        </div>
                    </div>
                    <p style="margin: 1rem 0;">${description}</p>
                    <div style="margin: 1rem 0; padding: 1rem; background: var(--bg-secondary); border-radius: 0.5rem;">
                        <strong>Priority:</strong> ${report.priority}<br>
                        <strong>Location:</strong> ${report.address || 'N/A'}<br>
                        <strong>Date:</strong> ${this.formatDate(report.createdAt)}<br>
                        <strong>Upvotes:</strong> ${report.upvotes}
                    </div>
                    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                        <button class="btn btn-primary btn-sm" data-action="upvote">👍 Upvote</button>
                        <button class="btn btn-outline btn-sm" data-action="close">Close</button>
                    </div>
                </div>
            </div>
        `;

        modal.addEventListener('click', (e) => {
            if (e.target.matches('.modal-close') || e.target.matches('[data-action="close"]')) {
                modal.remove();
            } else if (e.target.matches('[data-action="upvote"]')) {
                this.upvoteReport(report.id);
                modal.remove();
            }
        });

        document.body.appendChild(modal);
    }

    renderCategories() {
        const grid = document.getElementById('category-grid');
        if (!grid) return;

        grid.innerHTML = CATEGORIES.map(cat => `
            <div class="category-card" data-id="${cat.id}" onclick="app.selectCategory(${cat.id})">
                <span class="category-icon">${cat.icon}</span>
                <div class="category-name">${cat.name[this.currentLang]}</div>
                <div class="category-dept">${cat.department[this.currentLang]}</div>
            </div>
        `).join('');
    }

    renderRecentReports() {
        const container = document.getElementById('recent-reports-list');
        if (!container) return;

        if (this.reports.length === 0) {
            container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">No reports found</div>';
            return;
        }

        const recent = this.reports.slice(0, 5);

        container.innerHTML = recent.map(report => {
            const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
            const title = typeof report.title === 'string' ? report.title : (report.title?.[this.currentLang] || 'Untitled');

            return `
                <div class="report-item" onclick="app.viewReport('${report.id}')">
                    <div class="report-header">
                        <span class="report-id">${report.id}</span>
                        <span class="report-status status-${report.status.toLowerCase().replace(' ', '-')}">${report.status}</span>
                    </div>
                    <div style="font-weight: 600; margin: 0.5rem 0;">
                        ${category.icon} ${title}
                    </div>
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">
                        ${this.formatDate(report.createdAt)} • ${report.upvotes} upvotes
                    </div>
                </div>
            `;
        }).join('');
    }

    renderRewards() {
        const grid = document.getElementById('rewards-grid');
        if (!grid) return;

        grid.innerHTML = REWARDS.map(reward => `
            <div class="card">
                <div style="text-align: center; font-size: 4rem; margin-bottom: 1rem;">${reward.icon}</div>
                <h4>${reward.title[this.currentLang]}</h4>
                <p style="color: var(--text-secondary); margin: 0.5rem 0;">${reward.description[this.currentLang]}</p>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem;">
                    <span style="font-weight: 700; color: var(--primary-color);">${reward.points} Points</span>
                    <button class="btn btn-primary btn-sm" onclick="app.redeemReward(${reward.id})">Redeem</button>
                </div>
            </div>
        `).join('');
    }

    renderBadges() {
        const grid = document.getElementById('badges-grid');
        if (!grid) return;

        grid.innerHTML = BADGES.map(badge => `
            <div class="card">
                <div style="text-align: center; font-size: 4rem; margin-bottom: 1rem;">${badge.icon}</div>
                <h4>${badge.name[this.currentLang]}</h4>
                <p style="color: var(--text-secondary);">${badge.description[this.currentLang]}</p>
                <div style="text-align: center; margin-top: 1rem; font-weight: 600; color: var(--primary-color);">
                    ${badge.points} Points Required
                </div>
            </div>
        `).join('');
    }

    // ====================================
    // SECTION NAVIGATION
    // ====================================

    switchSection(section) {
        // Update nav active state
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`)?.classList.add('active');

        // Update content sections
        document.querySelectorAll('.content-section').forEach(sec => {
            sec.classList.remove('active');
        });
        document.getElementById(`${section}-section`)?.classList.add('active');

        this.currentSection = section;

        // Special handling for certain sections
        if (section === 'map') {
            setTimeout(() => this.initializeMap(), 100);
        }
    }

    // ====================================
    // REPORT FORM MANAGEMENT
    // ====================================

    selectCategory(id) {
        // Remove previous selection
        document.querySelectorAll('.category-card').forEach(card => {
            card.classList.remove('selected');
        });

        // Add selection
        document.querySelector(`[data-id="${id}"]`)?.classList.add('selected');

        this.selectedCategory = CATEGORIES.find(c => c.id === id);
        document.getElementById('category').value = id;
    }

    nextStep() {
        if (this.currentStep < this.maxSteps) {
            // Hide current step
            document.querySelector(`.form-step[data-step="${this.currentStep}"]`)?.classList.remove('active');
            document.querySelector(`.step[data-step="${this.currentStep}"]`)?.classList.remove('active');

            // Show next step
            this.currentStep++;
            document.querySelector(`.form-step[data-step="${this.currentStep}"]`)?.classList.add('active');
            document.querySelector(`.step[data-step="${this.currentStep}"]`)?.classList.add('active');

            // Update navigation buttons
            document.getElementById('prev-btn').classList.remove('hidden');

            if (this.currentStep === this.maxSteps) {
                document.getElementById('next-btn').classList.add('hidden');
                document.getElementById('submit-btn').classList.remove('hidden');
            }
        }
    }

    prevStep() {
        if (this.currentStep > 1) {
            // Hide current step
            document.querySelector(`.form-step[data-step="${this.currentStep}"]`)?.classList.remove('active');
            document.querySelector(`.step[data-step="${this.currentStep}"]`)?.classList.remove('active');

            // Show previous step
            this.currentStep--;
            document.querySelector(`.form-step[data-step="${this.currentStep}"]`)?.classList.add('active');
            document.querySelector(`.step[data-step="${this.currentStep}"]`)?.classList.add('active');

            // Update navigation buttons
            document.getElementById('next-btn').classList.remove('hidden');
            document.getElementById('submit-btn').classList.add('hidden');

            if (this.currentStep === 1) {
                document.getElementById('prev-btn').classList.add('hidden');
            }
        }
    }

    async analyzeReportContent() {
        const description = document.getElementById('description').value;
        const lat = parseFloat(document.getElementById('latitude').value);
        const lng = parseFloat(document.getElementById('longitude').value);
        const categoryId = this.selectedCategory ? this.selectedCategory.id : null;

        if (!description || description.length < 5) return;

        try {
            const response = await this.fetchAPI('/reports/analyze', {
                method: 'POST',
                body: JSON.stringify({
                    description,
                    latitude: lat || null,
                    longitude: lng || null,
                    category_id: categoryId
                })
            });

            // 1. Handle Smart Categorization
            if (response.suggested_category && !this.selectedCategory) {
                this.selectCategory(response.suggested_category.id);
                this.showToast(`Category auto-detected: ${response.suggested_category.name}`, 'info');
            }

            // 2. Handle Duplicates
            this.renderDuplicateWarning(response.duplicates);

        } catch (error) {
            console.error('Analysis error:', error);
        }
    }

    renderDuplicateWarning(duplicates) {
        const container = document.getElementById('duplicate-warning-container');
        if (duplicates && duplicates.length > 0) {
            const html = `
                <div class="duplicate-warning" style="background: #fff3cd; color: #856404; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem; border: 1px solid #ffeeba;">
                    <strong>⚠️ Possible Duplicate Found</strong>
                    <p>We found a similar report nearby:</p>
                    <div style="margin-top: 0.5rem; font-size: 0.9rem;">
                        <strong>${duplicates[0].title}</strong><br>
                        Distance: ${duplicates[0].distance}m • ${this.formatDate(duplicates[0].created_at)}
                    </div>
                    <button type="button" class="btn btn-sm btn-outline" style="margin-top: 0.5rem; border-color: #856404; color: #856404;" onclick="app.viewReport('${duplicates[0].tracking_id}')">View Report</button>
                </div>
            `;

            if (container) {
                container.innerHTML = html;
                container.classList.remove('hidden');
            } else {
                // Inject if container doesn't exist (fallback)
                const form = document.getElementById('report-form');
                const div = document.createElement('div');
                div.id = 'duplicate-warning-container';
                div.innerHTML = html;
                form.insertBefore(div, form.firstChild);
            }
        } else {
            if (container) {
                container.innerHTML = '';
                container.classList.add('hidden');
            }
        }
    }

    async submitReport() {
        try {
            // Collect form data
            const formData = {
                category: parseInt(document.getElementById('category').value),
                title: document.getElementById('title').value,
                description: document.getElementById('description').value,
                priority: document.getElementById('priority').value,
                address: document.getElementById('address').value,
                latitude: parseFloat(document.getElementById('latitude').value) || 23.3441,
                longitude: parseFloat(document.getElementById('longitude').value) || 85.3096,
                reporter_name: document.getElementById('reporter-name').value,
                reporter_phone: document.getElementById('reporter-phone').value,
                reporter_email: document.getElementById('reporter-email').value
            };

            // Send to API
            const response = await this.fetchAPI('/reports', {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            // Update UI
            this.showToast(`Report submitted! Tracking ID: ${response.report.tracking_id}`, 'success');

            // Add notification
            if (typeof notificationManager !== 'undefined') {
                notificationManager.addNotification(
                    'Report Submitted',
                    `Your report ${response.report.tracking_id} has been submitted successfully`,
                    'success',
                    { reportId: response.report.tracking_id }
                );
            }

            // Refresh reports list
            await this.fetchReports();

            // Update statistics
            this.updateStatistics();

            // Reset form
            document.getElementById('report-form').reset();
            this.currentStep = 1;
            this.selectedCategory = null;

            // Reset form steps
            document.querySelectorAll('.form-step').forEach(step => step.classList.remove('active'));
            document.querySelectorAll('.step').forEach(step => step.classList.remove('active'));
            document.querySelector('.form-step[data-step="1"]')?.classList.add('active');
            document.querySelector('.step[data-step="1"]')?.classList.add('active');

            document.getElementById('prev-btn').classList.add('hidden');
            document.getElementById('next-btn').classList.remove('hidden');
            document.getElementById('submit-btn').classList.add('hidden');

            this.switchSection('track');

            // If points earned, show message
            if (response.points_earned) {
                this.showToast(`You earned ${response.points_earned} points!`, 'success');
                if (this.currentUser) {
                    this.fetchUserPoints();
                }
            }

        } catch (error) {
            console.error('Submit error:', error);
            this.showToast(error.message || 'Failed to submit report', 'error');
        }
    }

    async trackReport() {
        const trackingId = document.getElementById('tracking-id').value.trim();

        try {
            const response = await this.fetchAPI(`/reports/${trackingId}`);
            const report = response.report;
            const category = CATEGORIES.find(c => c.id === report.category_id) || CATEGORIES[0];
            const resultDiv = document.getElementById('tracking-result');

            resultDiv.innerHTML = `
                <div class="card">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                        <h3>${report.tracking_id}</h3>
                        <span class="report-status status-${report.status.toLowerCase().replace(' ', '-')}">${report.status}</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 1rem; margin: 1rem 0;">
                        <span style="font-size: 2rem;">${category.icon}</span>
                        <div>
                            <h4>${report.title}</h4>
                            <p style="color: var(--text-secondary);">${category.name[this.currentLang]}</p>
                        </div>
                    </div>
                    <div style="margin: 1rem 0;">
                        <strong>Priority:</strong> ${report.priority}<br>
                        <strong>Location:</strong> ${report.address || 'N/A'}<br>
                        <strong>Submitted:</strong> ${this.formatDate(new Date(report.created_at))}<br>
                        <strong>Upvotes:</strong> ${report.upvotes}
                    </div>
                    ${report.history ? `
                    <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                        <h5>History</h5>
                        ${report.history.map(h => `
                            <div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.5rem;">
                                ${this.formatDate(new Date(h.changed_at))}: ${h.status} - ${h.notes || ''}
                            </div>
                        `).join('')}
                    </div>
                    ` : ''}
                    <button class="btn btn-primary" onclick="app.upvoteReport('${report.id}')" style="margin-top: 1rem;">👍 Upvote</button>
                </div>
            `;

            resultDiv.classList.remove('hidden');
        } catch (error) {
            this.showToast('Report not found', 'error');
        }
    }

    async upvoteReport(id) {
        try {
            const response = await this.fetchAPI(`/reports/${id}/upvote`, {
                method: 'POST'
            });
            this.showToast(`Upvoted! Total: ${response.upvotes}`, 'success');

            // Refresh views
            this.renderRecentReports();

            const trackingIdInput = document.getElementById('tracking-id');
            if (trackingIdInput && trackingIdInput.value) {
                this.trackReport();
            }
        } catch (error) {
            this.showToast('Failed to upvote', 'error');
        }
    }

    // ====================================
    // AUTHENTICATION
    // ====================================

    showLogin() {
        document.getElementById('login-modal')?.classList.add('show');
    }

    async handleLogin() {
        const phone = document.getElementById('login-phone').value;
        const password = document.getElementById('login-password').value;

        // Rate limiting
        const rateCheck = window.securityManager?.checkRateLimit('login', 5, 300000);
        if (rateCheck && !rateCheck.allowed) {
            this.showToast(rateCheck.message, 'error');
            return;
        }

        try {
            const response = await this.fetchAPI('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ phone, password })
            });

            // Save session
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));

            this.currentUser = response.user;
            this.updateUserUI();

            // Clear login form
            document.getElementById('login-phone').value = '';
            document.getElementById('login-password').value = '';

            document.getElementById('login-modal').classList.remove('show');
            this.showToast(TRANSLATIONS[this.currentLang].login_success, 'success');

            // Fetch user data
            this.fetchUserPoints();

        } catch (error) {
            this.showToast(error.message || 'Login failed', 'error');
        }
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.updateUserUI();
        this.switchSection('home');
        this.showToast(TRANSLATIONS[this.currentLang].logout_success, 'info');
    }

    async fetchUserPoints() {
        if (!this.currentUser) return;

        try {
            const response = await this.fetchAPI(`/user/${this.currentUser.phone}/points`);
            this.currentUser.points = response.points.total_points;
            this.currentUser.level = response.points.level_name;
            this.updateUserUI();
        } catch (error) {
            console.error('Failed to fetch points:', error);
        }
    }

    updateUserUI() {
        const loginBtn = document.getElementById('login-btn');
        const userProfile = document.getElementById('user-profile');

        if (this.currentUser) {
            loginBtn?.classList.add('hidden');
            userProfile?.classList.remove('hidden');
            document.getElementById('user-name').textContent = this.currentUser.full_name || this.currentUser.name;
            document.getElementById('user-points').textContent = this.currentUser.points || 0;

            // Update rewards section
            document.getElementById('rewards-user-name').textContent = this.currentUser.full_name || this.currentUser.name;
            document.getElementById('rewards-level').textContent = this.currentUser.level || 'New Citizen';
            document.getElementById('rewards-points').textContent = this.currentUser.points || 0;
        } else {
            loginBtn?.classList.remove('hidden');
            userProfile?.classList.add('hidden');
        }
    }

    async adminLogin() {
        const phone = document.getElementById('admin-username').value; // Using phone/username field
        const password = document.getElementById('admin-password').value;

        try {
            // Admin login is same as user login but check role
            const response = await this.fetchAPI('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ phone, password })
            });

            if (response.user.role !== 'admin') {
                throw new Error('Access denied. Admin privileges required.');
            }

            // Save admin session
            localStorage.setItem('admin_token', response.token);
            this.isAdmin = true;

            // Clear admin form
            document.getElementById('admin-username').value = '';
            document.getElementById('admin-password').value = '';

            document.getElementById('admin-login').classList.add('hidden');
            document.getElementById('admin-dashboard').classList.remove('hidden');

            this.fetchAdminStats();
            this.fetchAdminReports();
            this.showToast('Admin login successful', 'success');

        } catch (error) {
            this.showToast(error.message || 'Admin login failed', 'error');
        }
    }

    async fetchAdminStats() {
        try {
            const token = localStorage.getItem('admin_token');
            const response = await fetch(`${CONFIG.API_BASE_URL}/analytics/summary`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();

            if (data) {
                document.getElementById('admin-total').textContent = data.total_reports;
                document.getElementById('admin-pending').textContent = data.by_status['Submitted'] || 0;
                document.getElementById('admin-progress').textContent = data.by_status['In-Progress'] || 0;
                document.getElementById('admin-resolved').textContent = data.by_status['Resolved'] || 0;

                // Render charts with real data
                this.renderAdminCharts(data);
            }
        } catch (error) {
            console.error('Failed to fetch admin stats:', error);
        }
    }

    renderAdminCharts(data) {
        if (!data) return;

        // Trends chart
        const trendsCanvas = document.getElementById('admin-trends-chart');
        if (trendsCanvas && typeof Chart !== 'undefined') {
            // Destroy existing chart if any
            const existingChart = Chart.getChart(trendsCanvas);
            if (existingChart) existingChart.destroy();

            new Chart(trendsCanvas, {
                type: 'line',
                data: {
                    labels: data.monthly_trends.map(t => t.month),
                    datasets: [{
                        label: 'Reports',
                        data: data.monthly_trends.map(t => t.count),
                        borderColor: '#1FB8CD',
                        tension: 0.4
                    }]
                }
            });
        }

        // Category chart
        const categoryCanvas = document.getElementById('admin-category-chart');
        if (categoryCanvas && typeof Chart !== 'undefined') {
            // Destroy existing chart if any
            const existingChart = Chart.getChart(categoryCanvas);
            if (existingChart) existingChart.destroy();

            new Chart(categoryCanvas, {
                type: 'doughnut',
                data: {
                    labels: data.by_category.map(c => c.name),
                    datasets: [{
                        data: data.by_category.map(c => c.count),
                        backgroundColor: ['#FF5722', '#FFC107', '#4CAF50', '#2196F3', '#795548', '#8BC34A']
                    }]
                }
            });
        }
    }

    updateStatistics() {
        const total = this.reports.length;
        const resolved = this.reports.filter(r => r.status === 'Resolved').length;
        const reporterIds = new Set(this.reports.map(r => r.reporter_phone || r.reporterId));
        const citizens = reporterIds.size;
        const satisfaction = total > 0 ? Math.round((resolved / total) * 100) : 0;

        const totalEl = document.getElementById('total-reports');
        const resolvedEl = document.getElementById('resolved-reports');
        const citizensEl = document.getElementById('active-citizens');
        const satisfactionEl = document.getElementById('satisfaction-rate');

        if (totalEl) totalEl.textContent = total;
        if (resolvedEl) resolvedEl.textContent = resolved;
        if (citizensEl) citizensEl.textContent = citizens;
        if (satisfactionEl) satisfactionEl.textContent = satisfaction + '%';
    }

    async fetchAdminReports() {
        try {
            const token = localStorage.getItem('admin_token');
            const response = await this.fetchAPI('/reports?limit=100', { // Fetch more for admin
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response && response.reports) {
                this.adminReports = response.reports.map(r => ({
                    ...r,
                    id: r.tracking_id,
                    createdAt: new Date(r.created_at),
                    title: typeof r.title === 'string' ? r.title : r.title,
                    category: r.category_id || r.category
                }));
                this.renderAdminReports();
            }
        } catch (error) {
            console.error('Failed to fetch admin reports:', error);
            this.showToast('Failed to load reports', 'error');
        }
    }

    renderAdminReports() {
        const container = document.getElementById('admin-reports-table-body');
        if (!container) return;

        if (!this.adminReports || this.adminReports.length === 0) {
            container.innerHTML = '<tr><td colspan="6" class="text-center">No reports found</td></tr>';
            return;
        }

        container.innerHTML = this.adminReports.map(report => {
            const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
            const statusClass = `status-${report.status.toLowerCase().replace(' ', '-')}`;

            return `
                <tr>
                    <td>${report.id}</td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <span>${category.icon}</span>
                            <span>${typeof report.title === 'string' ? report.title : (report.title?.[this.currentLang] || 'Untitled')}</span>
                        </div>
                    </td>
                    <td>${this.formatDate(report.createdAt)}</td>
                    <td>${report.address || 'N/A'}</td>
                    <td><span class="report-status ${statusClass}">${report.status}</span></td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn btn-sm btn-outline" onclick="app.viewReport('${report.id}')" title="View Details">👁️</button>
                            <select onchange="app.updateReportStatus('${report.id}', this.value)" class="status-select">
                                <option value="" disabled selected>Update Status</option>
                                <option value="Submitted">Submitted</option>
                                <option value="In-Progress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                                <option value="Rejected">Rejected</option>
                            </select>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async updateReportStatus(reportId, newStatus) {
        if (!confirm(`Are you sure you want to update status to ${newStatus}?`)) return;

        try {
            const token = localStorage.getItem('admin_token');
            await this.fetchAPI(`/reports/${reportId}/status`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ status: newStatus, notes: 'Status updated via Admin Dashboard' })
            });

            this.showToast(`Report ${reportId} updated to ${newStatus}`, 'success');

            // Refresh all data
            await this.fetchReports();
            this.fetchAdminReports();
            this.fetchAdminStats();
            this.updateStatistics();
        } catch (error) {
            console.error('Update status error:', error);
            this.showToast('Failed to update status', 'error');
        }
    }

    // ====================================
    // VOICE RECOGNITION
    // ====================================

    setupSpeechRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = this.currentLang === 'hi' ? 'hi-IN' : 'en-US';

            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                if (this.currentRecordingField) {
                    this.currentRecordingField.value = transcript;
                    this.updateCharCount(this.currentRecordingField.id);
                }
                this.hideVoicePanel();
            };

            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.showToast('Voice recognition error', 'error');
                this.hideVoicePanel();
            };
        } else {
            console.log('Speech recognition not supported');
        }
    }

    toggleVoiceInput(input, button) {
        if (!this.recognition) {
            this.showToast('Voice input not supported', 'error');
            return;
        }

        this.currentRecordingField = input;
        this.recognition.start();
        this.showVoicePanel();
        button.classList.add('recording');

        this.recognition.onend = () => {
            button.classList.remove('recording');
        };
    }

    showVoicePanel() {
        document.getElementById('voice-status-panel')?.classList.remove('hidden');

        document.getElementById('voice-stop-btn')?.addEventListener('click', () => {
            this.recognition?.stop();
            this.hideVoicePanel();
        });
    }

    hideVoicePanel() {
        document.getElementById('voice-status-panel')?.classList.add('hidden');
    }

    // ====================================
    // MAP
    // ====================================

    initializeMap() {
        const mapDiv = document.getElementById('main-map');
        if (!mapDiv || typeof L === 'undefined') return;
        if (!mapDiv.offsetParent) return; // Check if visible

        if (this.map) {
            this.map.invalidateSize();
            return;
        }

        this.map = L.map('main-map').setView(CONFIG.MAP_CENTER, CONFIG.MAP_ZOOM);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        // Add markers for reports
        this.reports.forEach(report => {
            if (report.location) {
                const category = CATEGORIES.find(c => c.id === report.category);
                const marker = L.marker([report.location.lat, report.location.lng])
                    .bindPopup(`
                        <strong>${report.id}</strong><br>
                        ${category.icon} ${report.title[this.currentLang]}<br>
                        <span class="report-status status-${report.status.toLowerCase().replace(' ', '-')}">${report.status}</span>
                    `)
                    .addTo(this.map);
            }
        });
    }

    getCurrentLocation() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    document.getElementById('latitude').value = position.coords.latitude;
                    document.getElementById('longitude').value = position.coords.longitude;
                    document.getElementById('address').value = `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`;
                    document.getElementById('address').value = `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`;
                    this.showToast('Location captured!', 'success');
                    this.analyzeReportContent(); // Check for duplicates with new location
                },
                (error) => {
                    this.showToast('Unable to get location', 'error');
                }
            );
        } else {
            this.showToast('Geolocation not supported', 'error');
        }
    }

    // ====================================
    // UTILITIES
    // ====================================

    toggleLanguage() {
        this.currentLang = this.currentLang === 'en' ? 'hi' : 'en';

        // Update UI
        const btn = document.getElementById('lang-toggle');
        if (btn) {
            btn.querySelector('.lang-flag').textContent = this.currentLang === 'hi' ? '🇮🇳' : '🇺🇸';
            btn.querySelector('.lang-text').textContent = TRANSLATIONS[this.currentLang].language;
        }

        // Update recognition language
        if (this.recognition) {
            this.recognition.lang = this.currentLang === 'hi' ? 'hi-IN' : 'en-US';
        }

        // Re-render components
        this.renderCategories();
        this.renderRecentReports();
        this.renderRewards();
        this.renderBadges();

        this.showToast(`Language changed to ${this.currentLang === 'hi' ? 'Hindi' : 'English'}`, 'success');
    }

    toggleTheme() {
        const html = document.documentElement;
        const currentTheme = html.dataset.theme || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        html.dataset.theme = newTheme;

        localStorage.setItem('theme', newTheme);

        const icon = document.querySelector('.theme-icon');
        if (icon) {
            icon.textContent = newTheme === 'dark' ? '☀️' : '🌙';
        }
    }

    updateStatistics() {
        // This is now handled by fetchAdminStats or fetchReports
        // Keeping empty method if called elsewhere
    }

    updateCharCount(fieldId) {
        const input = document.getElementById(fieldId);
        const counter = document.getElementById(`${fieldId}-count`);
        if (input && counter) {
            counter.textContent = input.value.length;
        }
    }

    async handleFileUpload(event) {
        const file = event.target.files[0];
        if (file) {
            // Validate file size (5MB max)
            if (file.size > 5 * 1024 * 1024) {
                this.showToast('File too large. Maximum 5MB allowed.', 'error');
                return;
            }

            // Compress image if available
            let processedFile = file;
            if (window.performanceOptimizer && file.type.startsWith('image/')) {
                try {
                    processedFile = await window.performanceOptimizer.compressImage(file);
                    this.showToast('Image compressed for faster upload', 'success');
                } catch (e) {
                    console.error('Compression failed:', e);
                }
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                const preview = document.getElementById('photo-preview');
                preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
                preview.classList.remove('hidden');
                this.uploadedPhoto = processedFile;
            };
            reader.readAsDataURL(processedFile);
        }
    }

    formatDate(date) {
        return new Date(date).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    viewReport(id) {
        this.viewReportDetails(id);
    }

    redeemReward(id) {
        if (!this.currentUser) {
            this.showToast('Please login to redeem rewards', 'warning');
            this.showLogin();
            return;
        }

        const reward = REWARDS.find(r => r.id === id);
        if (reward && this.currentUser.points >= reward.points) {
            this.currentUser.points -= reward.points;
            this.updateUserUI();
            this.showToast(`Successfully redeemed ${reward.title[this.currentLang]}!`, 'success');
        } else {
            this.showToast('Insufficient points', 'error');
        }
    }

    switchRewardsTab(tab) {
        // Update tabs
        document.querySelectorAll('.rewards-tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tab}"]`)?.classList.add('active');

        // Update content
        document.querySelectorAll('.rewards-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tab}-content`)?.classList.add('active');
    }

    openAIChat() {
        const modal = document.getElementById('ai-chatbot-modal');
        modal?.classList.add('show');

        // Add welcome message if empty
        const messages = document.getElementById('chatbot-messages');
        if (messages && messages.children.length === 0) {
            messages.innerHTML = `
                <div style="background: var(--bg-secondary); padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                    <strong>AI Assistant:</strong><br>
                    Hello! I'm your AI assistant. How can I help you today?
                </div>
            `;
        }

        // Setup send button
        const sendBtn = document.getElementById('chatbot-send');
        // Remove existing listeners to prevent duplicates if called multiple times
        const newSendBtn = sendBtn.cloneNode(true);
        sendBtn.parentNode.replaceChild(newSendBtn, sendBtn);

        newSendBtn.addEventListener('click', async () => {
            const input = document.getElementById('chatbot-input');
            if (input && input.value.trim()) {
                const message = input.value.trim();

                // Add user message
                messages.innerHTML += `
                    <div style="background: var(--primary-color); color: white; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem; margin-left: 2rem;">
                        ${message}
                    </div>
                `;
                input.value = '';
                messages.scrollTop = messages.scrollHeight;

                // Add loading indicator
                const loadingId = 'bot-loading-' + Date.now();
                messages.innerHTML += `
                    <div id="${loadingId}" style="background: var(--bg-secondary); padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                        <strong>AI Assistant:</strong><br>
                        Typing...
                    </div>
                `;
                messages.scrollTop = messages.scrollHeight;

                try {
                    // Call backend API
                    const response = await this.fetchAPI('/chat', {
                        method: 'POST',
                        body: JSON.stringify({ message })
                    });

                    // Remove loading indicator
                    document.getElementById(loadingId)?.remove();

                    // Add bot response
                    messages.innerHTML += `
                        <div style="background: var(--bg-secondary); padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                            <strong>AI Assistant:</strong><br>
                            ${response.response}
                        </div>
                    `;
                } catch (error) {
                    // Remove loading indicator
                    document.getElementById(loadingId)?.remove();

                    // Add error message
                    messages.innerHTML += `
                        <div style="background: var(--bg-secondary); padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem; color: #dc3545;">
                            <strong>AI Assistant:</strong><br>
                            Sorry, I'm having trouble connecting right now. Please try again later.
                        </div>
                    `;
                }

                messages.scrollTop = messages.scrollHeight;
            }
        });

        // Allow Enter key to send
        const input = document.getElementById('chatbot-input');
        input.onkeypress = (e) => {
            if (e.key === 'Enter') {
                newSendBtn.click();
            }
        };
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        container.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 10);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Initialize app when DOM is ready
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new CivicPortalApp();
});
