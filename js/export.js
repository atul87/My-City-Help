// Export Reports Module
class ExportManager {
    exportToCSV(reports) {
        const headers = ['ID', 'Title', 'Category', 'Status', 'Priority', 'Date', 'Location', 'Upvotes'];
        const rows = reports.map(r => {
            const category = CATEGORIES.find(c => c.id === r.category);
            return [
                r.id,
                r.title,
                category ? category.name.en : 'Unknown',
                r.status,
                r.priority,
                new Date(r.createdAt).toLocaleDateString(),
                r.address || 'N/A',
                r.upvotes
            ];
        });

        const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
        this.downloadFile(csv, 'reports.csv', 'text/csv');
    }

    exportToPDF(report) {
        const category = CATEGORIES.find(c => c.id === report.category);
        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Report ${report.id}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 40px; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .logo { font-size: 48px; }
                    .title { color: #1FB8CD; }
                    .section { margin: 20px 0; }
                    .label { font-weight: bold; color: #666; }
                    .value { margin-left: 10px; }
                    .status { padding: 5px 10px; border-radius: 5px; display: inline-block; }
                    .status-submitted { background: #E3F2FD; color: #1976D2; }
                    .status-in-progress { background: #FFF3E0; color: #F57C00; }
                    .status-resolved { background: #E8F5E9; color: #388E3C; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="logo">🏛️</div>
                    <h1 class="title">Kanpur Municipal Corporation</h1>
                    <h2>Civic Issues Portal - Report Details</h2>
                </div>
                <div class="section">
                    <span class="label">Tracking ID:</span>
                    <span class="value">${report.id}</span>
                </div>
                <div class="section">
                    <span class="label">Status:</span>
                    <span class="status status-${report.status.toLowerCase().replace(' ', '-')}">${report.status}</span>
                </div>
                <div class="section">
                    <span class="label">Category:</span>
                    <span class="value">${category ? category.name.en : 'Unknown'}</span>
                </div>
                <div class="section">
                    <span class="label">Title:</span>
                    <span class="value">${report.title}</span>
                </div>
                <div class="section">
                    <span class="label">Description:</span>
                    <p class="value">${report.description}</p>
                </div>
                <div class="section">
                    <span class="label">Priority:</span>
                    <span class="value">${report.priority}</span>
                </div>
                <div class="section">
                    <span class="label">Location:</span>
                    <span class="value">${report.address || 'N/A'}</span>
                </div>
                <div class="section">
                    <span class="label">Submitted:</span>
                    <span class="value">${new Date(report.createdAt).toLocaleString()}</span>
                </div>
                <div class="section">
                    <span class="label">Upvotes:</span>
                    <span class="value">${report.upvotes}</span>
                </div>
                ${report.history ? `
                <div class="section">
                    <h3>History</h3>
                    ${report.history.map(h => `
                        <div style="margin: 10px 0; padding: 10px; background: #f5f5f5; border-radius: 5px;">
                            <strong>${h.status}</strong> - ${new Date(h.changed_at).toLocaleString()}<br>
                            ${h.notes || ''}
                        </div>
                    `).join('')}
                </div>
                ` : ''}
            </body>
            </html>
        `;

        const printWindow = window.open('', '_blank');
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.onload = () => {
            printWindow.print();
        };
    }

    downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    shareReport(report) {
        const url = `${window.location.origin}?report=${report.id}`;
        const text = `Check out this civic issue: ${report.title}`;

        if (navigator.share) {
            navigator.share({
                title: report.title,
                text: text,
                url: url
            }).catch(err => console.log('Share failed:', err));
        } else {
            // Fallback: Copy to clipboard
            navigator.clipboard.writeText(url).then(() => {
                app.showToast('Link copied to clipboard!', 'success');
            });
        }
    }

    generateQRCode(report) {
        const url = `${window.location.origin}?report=${report.id}`;
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`;

        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>QR Code - ${report.id}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div style="padding: 2rem; text-align: center;">
                    <img src="${qrUrl}" alt="QR Code" style="max-width: 100%;">
                    <p style="margin-top: 1rem;">Scan to view this report</p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
}

const exportManager = new ExportManager();
