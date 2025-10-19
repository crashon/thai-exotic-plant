// Media Manager for Thai Exotic Plants

const MediaManager = {
    allowedImageTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
    allowedVideoTypes: ['video/mp4', 'video/webm', 'video/ogg'],
    maxFileSize: 10 * 1024 * 1024, // 10MB

    // Initialize media manager
    init: () => {
        MediaManager.setupUploadArea();
        MediaManager.loadMedia();
    },

    // Setup upload area
    setupUploadArea: () => {
        const uploadInput = document.getElementById('media-upload');
        if (!uploadInput) return;

        uploadInput.addEventListener('change', MediaManager.handleFileUpload);

        // Drag and drop support
        const uploadArea = uploadInput.closest('.border-2');
        if (uploadArea) {
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('border-green-500', 'bg-green-50');
            });

            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('border-green-500', 'bg-green-50');
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('border-green-500', 'bg-green-50');
                
                const files = e.dataTransfer.files;
                MediaManager.processFiles(files);
            });
        }
    },

    // Handle file upload
    handleFileUpload: (e) => {
        const files = e.target.files;
        MediaManager.processFiles(files);
    },

    // Process uploaded files
    processFiles: (files) => {
        if (files.length === 0) return;

        Array.from(files).forEach(file => {
            // Validate file
            if (!MediaManager.validateFile(file)) {
                return;
            }

            // Create file reader
            const reader = new FileReader();
            reader.onload = (e) => {
                MediaManager.addMedia({
                    id: Utils.generateId(),
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    url: e.target.result,
                    uploaded_at: new Date().toISOString()
                });
            };
            reader.readAsDataURL(file);
        });
    },

    // Validate file
    validateFile: (file) => {
        // Check file type
        const isImage = MediaManager.allowedImageTypes.includes(file.type);
        const isVideo = MediaManager.allowedVideoTypes.includes(file.type);

        if (!isImage && !isVideo) {
            Utils.showToast('지원하지 않는 파일 형식입니다.', 'error');
            return false;
        }

        // Check file size
        if (file.size > MediaManager.maxFileSize) {
            Utils.showToast('파일 크기가 너무 큽니다. (최대 10MB)', 'error');
            return false;
        }

        return true;
    },

    // Add media to storage
    addMedia: (mediaItem) => {
        const media = Storage.get('media') || [];
        media.push(mediaItem);
        Storage.set('media', media);

        Utils.showToast('미디어가 업로드되었습니다.', 'success');
        MediaManager.loadMedia();
    },

    // Load media from storage
    loadMedia: () => {
        const mediaLibrary = document.getElementById('media-library');
        if (!mediaLibrary) return;

        const media = Storage.get('media') || [];

        if (media.length === 0) {
            mediaLibrary.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <i class="fas fa-image text-5xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">업로드된 미디어가 없습니다.</p>
                </div>
            `;
            return;
        }

        mediaLibrary.innerHTML = media.map(item => {
            const isVideo = item.type.startsWith('video/');
            
            return `
                <div class="gallery-item relative group" data-media-id="${item.id}">
                    ${isVideo ? `
                        <video src="${item.url}" class="w-full h-24 object-cover rounded"></video>
                        <div class="absolute top-2 left-2 bg-black bg-opacity-75 text-white px-2 py-1 rounded text-xs">
                            <i class="fas fa-video"></i>
                        </div>
                    ` : `
                        <img src="${item.url}" alt="${item.name}" class="w-full h-24 object-cover rounded">
                    `}
                    <div class="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center space-x-2">
                        <button onclick="MediaManager.viewMedia('${item.id}')" 
                                class="text-white hover:text-blue-400">
                            <i class="fas fa-eye text-xl"></i>
                        </button>
                        <button onclick="MediaManager.copyUrl('${item.id}')" 
                                class="text-white hover:text-green-400">
                            <i class="fas fa-copy text-xl"></i>
                        </button>
                        <button onclick="MediaManager.deleteMedia('${item.id}')" 
                                class="text-white hover:text-red-400">
                            <i class="fas fa-trash text-xl"></i>
                        </button>
                    </div>
                    <div class="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white text-xs p-1 truncate opacity-0 group-hover:opacity-100 transition">
                        ${item.name}
                    </div>
                </div>
            `;
        }).join('');
    },

    // View media in modal
    viewMedia: (mediaId) => {
        const media = Storage.get('media') || [];
        const item = media.find(m => m.id === mediaId);

        if (!item) return;

        const isVideo = item.type.startsWith('video/');

        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4';
        modal.innerHTML = `
            <div class="relative max-w-4xl w-full">
                <button class="close-modal absolute top-4 right-4 text-white text-3xl hover:text-gray-300">
                    <i class="fas fa-times"></i>
                </button>
                <div class="bg-white rounded-lg p-2">
                    ${isVideo ? `
                        <video src="${item.url}" controls class="w-full max-h-[80vh] rounded"></video>
                    ` : `
                        <img src="${item.url}" alt="${item.name}" class="w-full max-h-[80vh] object-contain rounded">
                    `}
                </div>
                <div class="bg-white mt-2 p-4 rounded-lg">
                    <p class="font-medium">${item.name}</p>
                    <p class="text-sm text-gray-500">크기: ${MediaManager.formatFileSize(item.size)}</p>
                    <p class="text-sm text-gray-500">업로드: ${Utils.formatDate(item.uploaded_at)}</p>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close modal
        modal.querySelector('.close-modal').onclick = () => modal.remove();
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };
    },

    // Copy media URL
    copyUrl: (mediaId) => {
        const media = Storage.get('media') || [];
        const item = media.find(m => m.id === mediaId);

        if (!item) return;

        // Copy to clipboard
        navigator.clipboard.writeText(item.url).then(() => {
            Utils.showToast('URL이 클립보드에 복사되었습니다.', 'success');
        }).catch(() => {
            Utils.showToast('URL 복사에 실패했습니다.', 'error');
        });
    },

    // Delete media
    deleteMedia: (mediaId) => {
        if (!confirm('정말 이 미디어를 삭제하시겠습니까?')) return;

        let media = Storage.get('media') || [];
        media = media.filter(m => m.id !== mediaId);
        Storage.set('media', media);

        Utils.showToast('미디어가 삭제되었습니다.', 'success');
        MediaManager.loadMedia();
    },

    // Format file size
    formatFileSize: (bytes) => {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    },

    // Get media by ID
    getMediaById: (mediaId) => {
        const media = Storage.get('media') || [];
        return media.find(m => m.id === mediaId);
    },

    // Get all media URLs
    getAllMediaUrls: () => {
        const media = Storage.get('media') || [];
        return media.map(m => m.url);
    },

    // Filter media by type
    filterByType: (type) => {
        const media = Storage.get('media') || [];
        return media.filter(m => m.type.startsWith(type + '/'));
    }
};

// Initialize media manager when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('media-library')) {
        MediaManager.init();
    }
});

// Export MediaManager
window.MediaManager = MediaManager;
