// Advanced Search & Filter Module
class SearchFilter {
    constructor(app) {
        this.app = app;
        this.filters = {
            keyword: '',
            category: '',
            status: '',
            priority: '',
            dateFrom: '',
            dateTo: ''
        };
    }

    init() {
        this.createSearchUI();
        this.setupEventListeners();
    }

    createSearchUI() {
        const searchHTML = `
            <div class="search-container" style="margin-bottom: 2rem;">
                <div class="search-bar">
                    <input type="text" id="search-keyword" placeholder="🔍 Search reports..." 
                           style="width: 100%; padding: 0.75rem; border: 2px solid var(--border-color); border-radius: 0.5rem;">
                </div>
                <div class="filter-row" style="display: flex; gap: 1rem; margin-top: 1rem; flex-wrap: wrap;">
                    <select id="filter-category" style="flex: 1; min-width: 150px; padding: 0.5rem; border-radius: 0.5rem;">
                        <option value="">All Categories</option>
                        ${CATEGORIES.map(c => `<option value="${c.id}">${c.name.en}</option>`).join('')}
                    </select>
                    <select id="filter-status" style="flex: 1; min-width: 150px; padding: 0.5rem; border-radius: 0.5rem;">
                        <option value="">All Status</option>
                        <option value="Submitted">Submitted</option>
                        <option value="In-Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                    </select>
                    <select id="filter-priority" style="flex: 1; min-width: 150px; padding: 0.5rem; border-radius: 0.5rem;">
                        <option value="">All Priority</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                    </select>
                    <button id="clear-filters" class="btn btn-outline btn-sm">Clear Filters</button>
                </div>
            </div>
        `;

        const homeSection = document.getElementById('home-section');
        if (homeSection) {
            homeSection.insertAdjacentHTML('afterbegin', searchHTML);
        }
    }

    setupEventListeners() {
        const keyword = document.getElementById('search-keyword');
        const category = document.getElementById('filter-category');
        const status = document.getElementById('filter-status');
        const priority = document.getElementById('filter-priority');
        const clearBtn = document.getElementById('clear-filters');

        // Debounced search (300ms delay)
        let searchTimeout;
        if (keyword) {
            keyword.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                this.filters.keyword = e.target.value;

                // Show loading indicator
                const container = document.getElementById('recent-reports-list');
                if (container) {
                    container.classList.add('searching');
                }

                // Debounce search
                searchTimeout = setTimeout(() => {
                    this.applyFilters();
                    if (container) {
                        container.classList.remove('searching');
                    }
                }, 300);
            });

            // Add search suggestions
            keyword.addEventListener('focus', () => {
                this.showSearchSuggestions(keyword);
            });
        }

        [category, status, priority].forEach(select => {
            if (select) {
                select.addEventListener('change', (e) => {
                    this.filters[e.target.id.replace('filter-', '')] = e.target.value;
                    this.applyFilters();

                    // Announce filter change for accessibility
                    if (window.a11yManager) {
                        window.a11yManager.announce(`Filter applied: ${e.target.selectedOptions[0].text}`);
                    }
                });
            }
        });

        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.clearFilters());
        }
    }

    showSearchSuggestions(input) {
        // Get unique keywords from existing reports
        const keywords = new Set();
        this.app.reports.forEach(report => {
            const title = typeof report.title === 'object' ? report.title.en : report.title;
            const words = title.toLowerCase().split(' ');
            words.forEach(word => {
                if (word.length > 3) keywords.add(word);
            });
        });

        // Create datalist for autocomplete
        let datalist = document.getElementById('search-suggestions');
        if (!datalist) {
            datalist = document.createElement('datalist');
            datalist.id = 'search-suggestions';
            document.body.appendChild(datalist);
            input.setAttribute('list', 'search-suggestions');
        }

        datalist.innerHTML = Array.from(keywords).slice(0, 10).map(keyword =>
            `<option value="${keyword}">`
        ).join('');
    }

    applyFilters() {
        let filtered = [...this.app.reports];

        if (this.filters.keyword) {
            const keyword = this.filters.keyword.toLowerCase();
            filtered = filtered.filter(r => {
                const title = typeof r.title === 'string' ? r.title : (r.title?.en || '');
                const desc = r.description || '';
                return title.toLowerCase().includes(keyword) || desc.toLowerCase().includes(keyword);
            });
        }

        if (this.filters.category) {
            filtered = filtered.filter(r => r.category == this.filters.category);
        }

        if (this.filters.status) {
            filtered = filtered.filter(r => r.status === this.filters.status);
        }

        if (this.filters.priority) {
            filtered = filtered.filter(r => r.priority === this.filters.priority);
        }

        this.renderFilteredResults(filtered);
    }

    renderFilteredResults(reports) {
        const container = document.getElementById('recent-reports-list');
        if (!container) return;

        if (reports.length === 0) {
            container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">No reports found matching your filters</div>';
            return;
        }

        container.innerHTML = reports.map(report => {
            const category = CATEGORIES.find(c => c.id === report.category) || CATEGORIES[0];
            const title = typeof report.title === 'string' ? report.title : (report.title?.en || 'Untitled');

            return `
                <div class="report-item" onclick="app.viewReportDetails('${report.id}')">
                    <div class="report-header">
                        <span class="report-id">${report.id}</span>
                        <span class="report-status status-${report.status.toLowerCase().replace(' ', '-')}">${report.status}</span>
                    </div>
                    <div style="font-weight: 600; margin: 0.5rem 0;">
                        ${category.icon} ${title}
                    </div>
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">
                        ${this.app.formatDate(report.createdAt)} • ${report.upvotes} upvotes • ${report.priority} priority
                    </div>
                </div>
            `;
        }).join('');
    }

    clearFilters() {
        this.filters = { keyword: '', category: '', status: '', priority: '', dateFrom: '', dateTo: '' };
        document.getElementById('search-keyword').value = '';
        document.getElementById('filter-category').value = '';
        document.getElementById('filter-status').value = '';
        document.getElementById('filter-priority').value = '';
        this.app.renderRecentReports();
    }
}
