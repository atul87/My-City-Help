// ====================================
//  MULTI-PHOTO UPLOAD MODULE
//  Drag & drop, multiple files, compression
// ====================================

class MultiPhotoUpload {
    constructor(containerSelector, options = {}) {
        this.container = document.querySelector(containerSelector);
        this.options = {
            maxFiles: options.maxFiles || 5,
            maxFileSize: options.maxFileSize || 5 * 1024 * 1024, // 5MB
            acceptedTypes: options.acceptedTypes || ['image/jpeg', 'image/png', 'image/webp'],
            compressImages: options.compressImages !== false,
            onFilesSelected: options.onFilesSelected || null,
            onFileRemoved: options.onFileRemoved || null
        };

        this.files = [];
        this.init();
    }

    init() {
        if (!this.container) return;
        this.render();
        this.setupEventListeners();
    }

    render() {
        this.container.innerHTML = `
            <div class="multi-photo-upload">
                <div class="upload-grid" id="photo-grid"></div>
                <div class="upload-info">
                    <p class="upload-count">
                        <span id="photo-count">0</span> / ${this.options.maxFiles} photos
                    </p>
                    <p class="upload-hint">Click to add photos or drag and drop (Max ${this.options.maxFileSize / 1024 / 1024}MB each)</p>
                </div>
            </div>
        `;

        this.renderGrid();
    }

    renderGrid() {
        const grid = this.container.querySelector('#photo-grid');
        if (!grid) return;

        grid.innerHTML = '';

        // Render existing photos
        this.files.forEach((file, index) => {
            grid.appendChild(this.createPhotoItem(file, index));
        });

        // Add upload placeholders
        const remainingSlots = this.options.maxFiles - this.files.length;
        for (let i = 0; i < remainingSlots; i++) {
            grid.appendChild(this.createUploadPlaceholder());
        }

        // Update count
        const countEl = this.container.querySelector('#photo-count');
        if (countEl) {
            countEl.textContent = this.files.length;
        }
    }

    createPhotoItem(file, index) {
        const item = document.createElement('div');
        item.className = 'photo-upload-item has-image';
        item.dataset.index = index;

        const img = document.createElement('img');
        img.src = file.preview;
        img.alt = file.name;

        const removeBtn = document.createElement('button');
        removeBtn.className = 'photo-remove-btn';
        removeBtn.innerHTML = '×';
        removeBtn.setAttribute('aria-label', 'Remove photo');
        removeBtn.onclick = (e) => {
            e.stopPropagation();
            this.removeFile(index);
        };

        item.appendChild(img);
        item.appendChild(removeBtn);

        return item;
    }

    createUploadPlaceholder() {
        const item = document.createElement('div');
        item.className = 'photo-upload-item';
        item.innerHTML = `
            <div class="photo-upload-placeholder">
                <div>📷</div>
                <span>Add Photo</span>
            </div>
        `;

        const input = document.createElement('input');
        input.type = 'file';
        input.accept = this.options.acceptedTypes.join(',');
        input.multiple = false;
        input.style.display = 'none';

        input.onchange = (e) => {
            const files = Array.from(e.target.files);
            this.addFiles(files);
            e.target.value = ''; // Reset input
        };

        item.onclick = () => input.click();
        item.appendChild(input);

        // Drag and drop
        this.setupDragAndDrop(item);

        return item;
    }

    setupDragAndDrop(element) {
        element.addEventListener('dragover', (e) => {
            e.preventDefault();
            element.classList.add('drag-over');
        });

        element.addEventListener('dragleave', () => {
            element.classList.remove('drag-over');
        });

        element.addEventListener('drop', (e) => {
            e.preventDefault();
            element.classList.remove('drag-over');

            const files = Array.from(e.dataTransfer.files).filter(file =>
                this.options.acceptedTypes.includes(file.type)
            );

            this.addFiles(files);
        });
    }

    setupEventListeners() {
        // Global paste event for screenshots
        document.addEventListener('paste', (e) => {
            if (!this.container.classList.contains('active')) return;

            const items = e.clipboardData?.items;
            if (!items) return;

            const files = [];
            for (let item of items) {
                if (item.type.indexOf('image') !== -1) {
                    files.push(item.getAsFile());
                }
            }

            if (files.length > 0) {
                this.addFiles(files);
                e.preventDefault();
            }
        });
    }

    async addFiles(newFiles) {
        // Check if we can add more files
        const availableSlots = this.options.maxFiles - this.files.length;
        if (availableSlots === 0) {
            this.showError('Maximum number of photos reached');
            return;
        }

        // Limit to available slots
        const filesToAdd = newFiles.slice(0, availableSlots);

        for (const file of filesToAdd) {
            // Validate file type
            if (!this.options.acceptedTypes.includes(file.type)) {
                this.showError(`Invalid file type: ${file.name}`);
                continue;
            }

            // Validate file size
            if (file.size > this.options.maxFileSize) {
                this.showError(`File too large: ${file.name} (Max ${this.options.maxFileSize / 1024 / 1024}MB)`);
                continue;
            }

            // Compress if enabled
            let processedFile = file;
            if (this.options.compressImages && window.compressImage) {
                try {
                    const compressed = await window.compressImage(file, {
                        maxWidth: 1920,
                        maxHeight: 1080,
                        quality: 0.8,
                        maxSizeMB: 2
                    });
                    processedFile = compressed.file;
                } catch (error) {
                    console.error('Compression failed:', error);
                }
            }

            // Create preview
            const preview = await this.createPreview(processedFile);

            // Add to files array
            this.files.push({
                file: processedFile,
                name: file.name,
                size: processedFile.size,
                type: processedFile.type,
                preview: preview,
                timestamp: Date.now()
            });
        }

        this.renderGrid();

        // Callback
        if (this.options.onFilesSelected) {
            this.options.onFilesSelected(this.files);
        }
    }

    async createPreview(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(file);
        });
    }

    removeFile(index) {
        const removed = this.files.splice(index, 1)[0];
        this.renderGrid();

        // Callback
        if (this.options.onFileRemoved) {
            this.options.onFileRemoved(removed, this.files);
        }

        if (window.app?.showToast) {
            window.app.showToast('Photo removed', 'info');
        }
    }

    clearAll() {
        this.files = [];
        this.renderGrid();
    }

    getFiles() {
        return this.files.map(f => f.file);
    }

    getFilesWithPreviews() {
        return this.files;
    }

    showError(message) {
        if (window.app?.showToast) {
            window.app.showToast(message, 'error');
        } else {
            alert(message);
        }
    }

    // Enable/disable upload
    setActive(active) {
        if (active) {
            this.container.classList.add('active');
        } else {
            this.container.classList.remove('active');
        }
    }
}

// Export for use
window.MultiPhotoUpload = MultiPhotoUpload;
