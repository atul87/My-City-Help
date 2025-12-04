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

    // Export to Excel (XLSX format)
    async exportToExcel(data, filename = 'civic_reports') {
        try {
            // Create workbook
            const workbook = this.createWorkbook(data);

            // Convert to Excel format using SheetJS library approach
            const excelData = this.convertToExcelFormat(workbook);

            // Download
            this.downloadFile(excelData, `${filename}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

            return { success: true };
        } catch (error) {
            console.error('Excel export failed:', error);
            return { success: false, error: error.message };
        }
    }

    createWorkbook(reports) {
        // Create worksheet data
        const headers = ['ID', 'Title', 'Category', 'Status', 'Priority', 'Created Date', 'Location', 'Reporter', 'Description'];

        const rows = reports.map(report => {
            const category = CONFIG.CATEGORIES?.find(c => c.id === report.category);
            return [
                report.id,
                typeof report.title === 'object' ? report.title.en : report.title,
                category ? category.name.en : report.category,
                report.status,
                report.priority,
                new Date(report.createdAt).toLocaleDateString(),
                report.location?.address || 'N/A',
                report.reporterName || 'Anonymous',
                report.description
            ];
        });

        return {
            headers,
            rows,
            sheetName: 'Civic Reports'
        };
    }

    convertToExcelFormat(workbook) {
        // Simple Excel XML format (works without external libraries)
        const { headers, rows } = workbook;

        let xml = '<?xml version="1.0"?>\n';
        xml += '<?mso-application progid="Excel.Sheet"?>\n';
        xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n';
        xml += ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n';
        xml += '<Worksheet ss:Name="Reports">\n';
        xml += '<Table>\n';

        // Add headers
        xml += '<Row>\n';
        headers.forEach(header => {
            xml += `<Cell><Data ss:Type="String">${this.escapeXML(header)}</Data></Cell>\n`;
        });
        xml += '</Row>\n';

        // Add data rows
        rows.forEach(row => {
            xml += '<Row>\n';
            row.forEach(cell => {
                const cellValue = cell?.toString() || '';
                xml += `<Cell><Data ss:Type="String">${this.escapeXML(cellValue)}</Data></Cell>\n`;
            });
            xml += '</Row>\n';
        });

        xml += '</Table>\n';
        xml += '</Worksheet>\n';
        xml += '</Workbook>';

        return xml;
    }

    escapeXML(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    // Export to JSON
    exportToJSON(data, filename = 'civic_reports') {
        try {
            const jsonStr = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonStr], { type: 'application/json' });
            this.downloadBlob(blob, `${filename}.json`);
            return { success: true };
        } catch (error) {
            console.error('JSON export failed:', error);
            return { success: false, error: error.message };
        }
    }

    // Enhanced PDF Export with better formatting
    async exportToPDFEnhanced(reports, filename = 'civic_reports') {
        try {
            // Create a well-formatted HTML document
            const html = this.createPDFHTML(reports);

            // Convert to PDF using print
            const printWindow = window.open('', '_blank');
            printWindow.document.write(html);
            printWindow.document.close();

            setTimeout(() => {
                printWindow.print();
            }, 500);

            return { success: true };
        } catch (error) {
            console.error('PDF export failed:', error);
            return { success: false, error: error.message };
        }
    }

    createPDFHTML(reports) {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Civic Reports Export</title>
                <style>
                    @media print {
                        body { margin: 0; }
                        .page-break { page-break-before: always; }
                    }
                    body {
                        font-family: Arial, sans-serif;
                        padding: 20px;
                        color: #333;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                        border-bottom: 3px solid #1FB8CD;
                        padding-bottom: 20px;
                    }
                    .header h1 {
                        color: #1FB8CD;
                        margin: 0;
                    }
                    .header .subtitle {
                        color: #666;
                        margin-top: 10px;
                    }
                    .report {
                        margin-bottom: 30px;
                        border: 1px solid #ddd;
                        border-radius: 8px;
                        padding: 20px;
                        background: #f9f9f9;
                    }
                    .report-header {
                        display: flex;
                        justify-content: space-between;
                        margin-bottom: 15px;
                        border-bottom: 2px solid #1FB8CD;
                        padding-bottom: 10px;
                    }
                    .report-id {
                        font-weight: bold;
                        color: #1FB8CD;
                        font-size: 18px;
                    }
                    .status {
                        padding: 5px 15px;
                        border-radius: 20px;
                        font-size: 12px;
                        font-weight: bold;
                        text-transform: uppercase;
                    }
                    .status.submitted { background: #E3F2FD; color: #1976D2; }
                    .status.in-progress { background: #FFF3E0; color: #F57C00; }
                    .status.resolved { background: #E8F5E9; color: #388E3C; }
                    .field {
                        margin-bottom: 12px;
                    }
                    .field-label {
                        font-weight: bold;
                        color: #555;
                        display: inline-block;
                        width: 120px;
                    }
                    .field-value {
                        color: #333;
                    }
                    .footer {
                        margin-top: 40px;
                        text-align: center;
                        font-size: 12px;
                        color: #999;
                        border-top: 1px solid #ddd;
                        padding-top: 20px;
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>🏛️ Kanpur Civic Portal</h1>
                    <div class="subtitle">Civic Issues Report - Generated on ${new Date().toLocaleDateString()}</div>
                    <div class="subtitle">Total Reports: ${reports.length}</div>
                </div>
                
                ${reports.map((report, index) => {
            const category = CONFIG.CATEGORIES?.find(c => c.id === report.category);
            const title = typeof report.title === 'object' ? report.title.en : report.title;

            return `
                        <div class="report">
                            <div class="report-header">
                                <span class="report-id">${report.id}</span>
                                <span class="status ${report.status.toLowerCase().replace(' ', '-')}">${report.status}</span>
                            </div>
                            <div class="field">
                                <span class="field-label">Title:</span>
                                <span class="field-value">${title}</span>
                            </div>
                            <div class="field">
                                <span class="field-label">Category:</span>
                                <span class="field-value">${category ? category.name.en : report.category}</span>
                            </div>
                            <div class="field">
                                <span class="field-label">Priority:</span>
                                <span class="field-value">${report.priority}</span>
                            </div>
                            <div class="field">
                                <span class="field-label">Location:</span>
                                <span class="field-value">${report.location?.address || 'N/A'}</span>
                            </div>
                            <div class="field">
                                <span class="field-label">Created:</span>
                                <span class="field-value">${new Date(report.createdAt).toLocaleString()}</span>
                            </div>
                            <div class="field">
                                <span class="field-label">Description:</span>
                                <span class="field-value">${report.description}</span>
                            </div>
                        </div>
                        ${(index + 1) % 3 === 0 ? '<div class="page-break"></div>' : ''}
                    `;
        }).join('')}
                
                <div class="footer">
                    <p>Kanpur Municipal Corporation - Department of IT & e-Governance</p>
                    <p>Civic Issues Portal © ${new Date().getFullYear()}</p>
                </div>
            </body>
            </html>
        `;
    }

    // Export filtered data
    exportFiltered(reports, filters, format = 'excel') {
        // Apply filters
        let filtered = [...reports];

        if (filters.dateFrom) {
            filtered = filtered.filter(r => new Date(r.createdAt) >= new Date(filters.dateFrom));
        }

        if (filters.dateTo) {
            filtered = filtered.filter(r => new Date(r.createdAt) <= new Date(filters.dateTo));
        }

        if (filters.status) {
            filtered = filtered.filter(r => r.status === filters.status);
        }

        if (filters.category) {
            filtered = filtered.filter(r => r.category == filters.category);
        }

        // Export based on format
        const filename = `civic_reports_${new Date().toISOString().split('T')[0]}`;

        switch (format) {
            case 'excel':
                return this.exportToExcel(filtered, filename);
            case 'json':
                return this.exportToJSON(filtered, filename);
            case 'pdf':
                return this.exportToPDFEnhanced(filtered, filename);
            default:
                return { success: false, error: 'Unknown format' };
        }
    }

    // Batch export multiple reports
    async batchExport(reportIds, format = 'excel') {
        const reports = window.app?.reports?.filter(r => reportIds.includes(r.id)) || [];

        if (reports.length === 0) {
            return { success: false, error: 'No reports found' };
        }

        return this.exportFiltered(reports, {}, format);
    }

    // Email export (prepare data for backend)
    prepareEmailExport(reports, recipientEmail) {
        // In a real app, this would send to backend
        const exportData = {
            recipient: recipientEmail,
            reports: reports,
            timestamp: new Date().toISOString(),
            subject: `Civic Reports Export - ${new Date().toLocaleDateString()}`
        };

        console.log('Email export prepared:', exportData);

        // For now, just download locally
        this.exportToJSON(exportData, 'email_export');

        return {
            success: true,
            message: 'Export prepared. In production, this would email to ' + recipientEmail
        };
    }

    // Helper method to download files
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

    // Show export modal with options
    showExportModal() {
        const reports = window.app?.reports || [];

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'export-modal';
        modal.innerHTML = `
            <div class="modal-content" role="dialog" aria-labelledby="export-title">
                <div class="modal-header">
                    <h3 id="export-title">Export Reports</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()" aria-label="Close">&times;</button>
                </div>
                <div class="export-modal-body">
                    <div class="export-info">
                        <p>Total Reports: <strong>${reports.length}</strong></p>
                    </div>
                    
                    <div class="export-filters">
                        <h4>Filters (Optional)</h4>
                        <div class="form-row">
                            <div class="form-group">
                                <label>From Date:</label>
                                <input type="date" id="export-date-from">
                            </div>
                            <div class="form-group">
                                <label>To Date:</label>
                                <input type="date" id="export-date-to">
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Status:</label>
                                <select id="export-status">
                                    <option value="">All</option>
                                    <option value="Submitted">Submitted</option>
                                    <option value="In-Progress">In Progress</option>
                                    <option value="Resolved">Resolved</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Category:</label>
                                <select id="export-category">
                                    <option value="">All</option>
                                    ${CONFIG.CATEGORIES?.map(c => `<option value="${c.id}">${c.name.en}</option>`).join('') || ''}
                                </select>
                            </div>
                        </div>
                    </div>
                    
                    <div class="export-formats">
                        <h4>Export Format</h4>
                        <div class="format-options">
                            <button class="format-btn" onclick="enhancedExport.performExport('excel')">
                                <div class="format-icon">📊</div>
                                <div class="format-label">Excel</div>
                                <div class="format-desc">.xlsx format</div>
                            </button>
                            <button class="format-btn" onclick="enhancedExport.performExport('json')">
                                <div class="format-icon">📄</div>
                                <div class="format-label">JSON</div>
                                <div class="format-desc">Developer friendly</div>
                            </button>
                            <button class="format-btn" onclick="enhancedExport.performExport('pdf')">
                                <div class="format-icon">📑</div>
                                <div class="format-label">PDF</div>
                                <div class="format-desc">Print friendly</div>
                            </button>
                            <button class="format-btn" onclick="enhancedExport.performExport('csv')">
                                <div class="format-icon">📋</div>
                                <div class="format-label">CSV</div>
                                <div class="format-desc">Spreadsheet</div>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    performExport(format) {
        const filters = {
            dateFrom: document.getElementById('export-date-from')?.value || '',
            dateTo: document.getElementById('export-date-to')?.value || '',
            status: document.getElementById('export-status')?.value || '',
            category: document.getElementById('export-category')?.value || ''
        };

        const reports = window.app?.reports || [];
        const result = this.exportFiltered(reports, filters, format);

        if (result.success || result.success === undefined) {
            // Close modal
            document.getElementById('export-modal')?.remove();

            if (window.app?.showToast) {
                window.app.showToast(`Exported ${reports.length} reports as ${format.toUpperCase()}`, 'success');
            }
        } else {
            alert('Export failed: ' + result.error);
        }
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.enhancedExport = new EnhancedExport();
    });
} else {
    window.enhancedExport = new EnhancedExport();
}
