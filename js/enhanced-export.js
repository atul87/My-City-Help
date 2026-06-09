// ====================================
//  ENHANCED EXPORT MODULE
//  CSV, PDF, Excel, JSON exports
// ====================================

class EnhancedExport {
    constructor() {
        this.init();
    }

    init() {
        // Export module ready
    }

    async exportFromBackend(format, filters = {}) {
        const token = localStorage.getItem('admin_token');
        if (!token) return null;

        const params = new URLSearchParams({ format });
        if (filters.status) params.set('status', filters.status);

        const response = await fetch(`/api/reports/export?${params}`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) return null;

        const blob = await response.blob();
        const filename = `kanpur_reports_${new Date().toISOString().split('T')[0]}.${format}`;
        this.downloadBlob(blob, filename);
        return { success: true };
    }

    // Export to Excel (XLSX format)
    async exportToExcel(data, filename = 'civic_reports') {
        try {
            const workbook = this.createWorkbook(data);
            const excelData = this.convertToExcelFormat(workbook);
            this.downloadFile(excelData, `${filename}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            return { success: true };
        } catch (error) {
            console.error('Excel export failed:', error);
            return { success: false, error: error.message };
        }
    }

    createWorkbook(reports) {
        const headers = ['ID', 'Title', 'Category', 'Status', 'Priority', 'Created Date', 'Location', 'Reporter', 'Description'];
        const lang = window.app?.currentLang || 'en';

        const rows = reports.map(report => {
            const category = CONFIG.CATEGORIES?.find(c => c.id === report.category);
            const catName = category
                ? (category.name[lang] || category.name.en)
                : report.category;
            return [
                report.id,
                typeof report.title === 'object' ? report.title.en : report.title,
                catName,
                report.status,
                report.priority,
                new Date(report.createdAt || report.created_at).toLocaleDateString(),
                report.location?.address || report.address || 'N/A',
                report.reporterName || report.reporter_name || 'Anonymous',
                report.description
            ];
        });

        return { headers, rows, sheetName: 'Civic Reports' };
    }

    convertToExcelFormat(workbook) {
        const { headers, rows } = workbook;
        let xml = '<?xml version="1.0"?>\n';
        xml += '<?mso-application progid="Excel.Sheet"?>\n';
        xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n';
        xml += ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n';
        xml += '<Worksheet ss:Name="Reports">\n<Table>\n';
        xml += '<Row>\n';
        headers.forEach(header => {
            xml += `<Cell><Data ss:Type="String">${this.escapeXML(header)}</Data></Cell>\n`;
        });
        xml += '</Row>\n';
        rows.forEach(row => {
            xml += '<Row>\n';
            row.forEach(cell => {
                xml += `<Cell><Data ss:Type="String">${this.escapeXML(String(cell ?? ''))}</Data></Cell>\n`;
            });
            xml += '</Row>\n';
        });
        xml += '</Table>\n</Worksheet>\n</Workbook>';
        return xml;
    }

    escapeXML(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    exportToJSON(data, filename = 'civic_reports') {
        try {
            this.downloadFile(JSON.stringify(data, null, 2), `${filename}.json`, 'application/json');
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async exportToPDFEnhanced(reports, filename = 'civic_reports') {
        const backend = await this.exportFromBackend('pdf');
        if (backend?.success) return backend;

        try {
            const html = this.generatePDFHTML(reports);
            const printWindow = window.open('', '_blank');
            printWindow.document.write(html);
            printWindow.document.close();
            printWindow.print();
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    generatePDFHTML(reports) {
        const lang = window.app?.currentLang || 'en';
        const rows = reports.map(r => {
            const cat = CONFIG.CATEGORIES?.find(c => c.id === r.category);
            const title = typeof r.title === 'object' ? r.title.en : r.title;
            return `<tr><td>${r.id}</td><td>${title}</td><td>${cat?.name[lang] || r.category}</td><td>${r.status}</td></tr>`;
        }).join('');
        return `<!DOCTYPE html><html><head><title>Reports</title></head><body>
            <h1>Kanpur Civic Reports</h1>
            <table border="1" cellpadding="6"><tr><th>ID</th><th>Title</th><th>Category</th><th>Status</th></tr>${rows}</table>
        </body></html>`;
    }

    async exportFiltered(reports, filters, format = 'excel') {
        let filtered = [...reports];
        if (filters.dateFrom) {
            filtered = filtered.filter(r => new Date(r.createdAt || r.created_at) >= new Date(filters.dateFrom));
        }
        if (filters.dateTo) {
            filtered = filtered.filter(r => new Date(r.createdAt || r.created_at) <= new Date(filters.dateTo));
        }
        if (filters.status) {
            filtered = filtered.filter(r => r.status === filters.status);
        }
        if (filters.category) {
            filtered = filtered.filter(r => String(r.category) === String(filters.category));
        }

        const filename = `civic_reports_${new Date().toISOString().split('T')[0]}`;

        if (format === 'csv') {
            const backend = await this.exportFromBackend('csv', filters);
            if (backend?.success) return backend;
        }
        if (format === 'pdf') {
            const backend = await this.exportFromBackend('pdf', filters);
            if (backend?.success) return backend;
            return this.exportToPDFEnhanced(filtered, filename);
        }

        switch (format) {
            case 'excel':
                return this.exportToExcel(filtered, filename);
            case 'json':
                return this.exportToJSON(filtered, filename);
            default:
                return { success: false, error: 'Unknown format' };
        }
    }

    async batchExport(reportIds, format = 'excel') {
        const reports = window.app?.reports?.filter(r => reportIds.includes(r.id)) || [];
        if (!reports.length) return { success: false, error: 'No reports found' };
        return this.exportFiltered(reports, {}, format);
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        this.downloadBlob(blob, filename);
    }

    downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    showExportModal() {
        const reports = window.app?.reports || [];
        const lang = window.app?.currentLang || 'en';
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.id = 'export-modal';
        modal.innerHTML = `
            <div class="modal-content" role="dialog">
                <div class="modal-header">
                    <h3>Export Reports (${reports.length})</h3>
                    <button class="modal-close" data-action="close">&times;</button>
                </div>
                <div class="export-modal-body">
                    <div class="export-filters">
                        <label>Status</label>
                        <select id="export-status">
                            <option value="">All</option>
                            <option value="Submitted">Submitted</option>
                            <option value="In-Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                        </select>
                    </div>
                    <div class="format-options" style="display:flex;gap:0.5rem;margin-top:1rem;flex-wrap:wrap;">
                        <button class="btn btn-outline" data-format="csv">CSV (Server)</button>
                        <button class="btn btn-outline" data-format="pdf">PDF (Server)</button>
                        <button class="btn btn-outline" data-format="excel">Excel</button>
                        <button class="btn btn-outline" data-format="json">JSON</button>
                    </div>
                </div>
            </div>`;
        document.body.appendChild(modal);
        modal.querySelectorAll('[data-format]').forEach(btn => {
            btn.addEventListener('click', () => this.performExport(btn.dataset.format));
        });
        modal.querySelector('[data-action="close"]')?.addEventListener('click', () => modal.remove());
    }

    async performExport(format) {
        const filters = {
            status: document.getElementById('export-status')?.value || ''
        };
        const reports = window.app?.reports || [];
        const result = await this.exportFiltered(reports, filters, format);

        if (result?.success || result?.success === undefined) {
            document.getElementById('export-modal')?.remove();
            window.app?.showToast(`Exported as ${format.toUpperCase()}`, 'success');
        } else {
            window.app?.showToast(result.error || 'Export failed', 'error');
        }
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.enhancedExport = new EnhancedExport();
    });
} else {
    window.enhancedExport = new EnhancedExport();
}
