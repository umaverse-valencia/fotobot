// UmaValencia Cam - Modern Photobooth JavaScript
// Features: Camera access, Photobooth mode, Gallery, Filters, Frames, Text overlay, Timestamp

class UmaValenciaCam {
    constructor() {
        this.video = null;
        this.canvas = null;
        this.ctx = null;
        this.stream = null;
        this.facingMode = 'user'; // front camera
        this.photos = [];
        this.hasPermission = false;
        this.isInitialized = false;

        // UI Elements (will be set in init)
        this.elements = {};

        this.init();
    }

    init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initializeApp());
        } else {
            this.initializeApp();
        }
    }

    initializeApp() {
        try {
            this.setupElements();
            this.checkBrowserSupport();
            this.bindEvents();
            this.loadSavedPhotos();
            this.updateGallery();
            this.updateLivePreview();
            this.showEnableCameraButton();
            this.isInitialized = true;
        } catch (error) {
            console.error('Initialization error:', error);
            this.showError('Error initializing app: ' + error.message);
        }
    }

    setupElements() {
        // Get all DOM elements
        const elementIds = [
            'videoElement', 'selFrame', 'selFilter', 'selLayout', 'inpText',
            'inpTextColor', 'selTextPos', 'selTimePos', 'galleryGrid',
            'previewModal', 'modalImg', 'downloadLink', 'closeModal',
            'errorMsg', 'loader', 'countdown', 'flashEffect', 'shutterSound',
            'liveFrame', 'liveText', 'liveTimestamp', 'btnFlip', 'btnCapture',
            'btnPhotobooth', 'btnClear', 'btnEnableCamera'
        ];

        elementIds.forEach(id => {
            const element = document.getElementById(id);
            if (!element) {
                console.warn(`Element with id '${id}' not found`);
            }
            this.elements[id] = element;
        });

        // Setup canvas
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.video = this.elements.videoElement;
    }

    checkBrowserSupport() {
        // Check protocol first
        if (location.protocol !== 'http:' && location.protocol !== 'https:') {
            this.showError(`
                <div style="text-align: center;">
                    <p>❌ Website harus dijalankan melalui server HTTP/HTTPS</p>
                    <p>WebRTC (kamera) tidak bekerja dengan file:// protocol</p>
                    <p><strong>Cara menjalankan:</strong></p>
                    <ol style="text-align: left; display: inline-block;">
                        <li>Buka Command Prompt atau Terminal</li>
                        <li>Jalankan: <code>cd "c:\\Users\\umaed\\OneDrive\\Desktop\\footoboot"</code></li>
                        <li>Jalankan: <code>python -m http.server 8000</code></li>
                        <li>Buka: <code>http://localhost:8000</code></li>
                    </ol>
                    <p style="margin-top: 10px;"><strong>Atau gunakan server lain seperti Node.js, PHP, dll.</strong></p>
                </div>
            `);
            this.disableCameraFeatures();
            return false;
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.showError('Browser Anda tidak mendukung akses kamera. Gunakan Chrome, Firefox, atau Edge versi terbaru.');
            this.disableCameraFeatures();
            return false;
        }

        // Check for other required features
        if (!window.localStorage) {
            console.warn('LocalStorage not supported, photos will not be saved');
        }

        return true;
    }

    showEnableCameraButton() {
        if (this.elements.btnEnableCamera) {
            this.elements.btnEnableCamera.style.display = 'inline-block';
            this.disableCameraFeatures();
        }
    }

    disableCameraFeatures() {
        const buttons = ['btnFlip', 'btnCapture', 'btnPhotobooth'];
        buttons.forEach(id => {
            if (this.elements[id]) {
                this.elements[id].disabled = true;
                this.elements[id].style.opacity = '0.5';
            }
        });
    }

    enableCameraFeatures() {
        const buttons = ['btnFlip', 'btnCapture', 'btnPhotobooth'];
        buttons.forEach(id => {
            if (this.elements[id]) {
                this.elements[id].disabled = false;
                this.elements[id].style.opacity = '1';
            }
        });

        if (this.elements.btnEnableCamera) {
            this.elements.btnEnableCamera.style.display = 'none';
        }
    }

    showLoading(message = 'Memuat...') {
        if (this.elements.loader) {
            this.elements.loader.textContent = message;
            this.elements.loader.style.display = 'block';
        }
    }

    hideLoading() {
        if (this.elements.loader) {
            this.elements.loader.style.display = 'none';
        }
    }

    showError(message) {
        if (this.elements.errorMsg) {
            this.elements.errorMsg.innerHTML = message;
            this.elements.errorMsg.style.display = 'block';
        }
    }

    clearError() {
        if (this.elements.errorMsg) {
            this.elements.errorMsg.textContent = '';
            this.elements.errorMsg.style.display = 'none';
        }
    }

    bindEvents() {
        // Camera controls
        if (this.elements.btnEnableCamera) {
            this.elements.btnEnableCamera.addEventListener('click', () => this.requestCameraPermission());
        }
        if (this.elements.btnFlip) {
            this.elements.btnFlip.addEventListener('click', () => this.flipCamera());
        }
        if (this.elements.btnCapture) {
            this.elements.btnCapture.addEventListener('click', () => this.capturePhoto());
        }
        if (this.elements.btnPhotobooth) {
            this.elements.btnPhotobooth.addEventListener('click', () => this.startPhotobooth());
        }
        if (this.elements.btnClear) {
            this.elements.btnClear.addEventListener('click', () => this.clearGallery());
        }

        // Settings
        if (this.elements.selFrame) {
            this.elements.selFrame.addEventListener('change', () => this.updateLivePreview());
        }
        if (this.elements.selFilter) {
            this.elements.selFilter.addEventListener('change', () => this.updateLivePreview());
        }
        if (this.elements.inpText) {
            this.elements.inpText.addEventListener('input', () => this.updateLivePreview());
        }
        if (this.elements.inpTextColor) {
            this.elements.inpTextColor.addEventListener('input', () => this.updateLivePreview());
        }
        if (this.elements.selTextPos) {
            this.elements.selTextPos.addEventListener('change', () => this.updateLivePreview());
        }
        if (this.elements.selTimePos) {
            this.elements.selTimePos.addEventListener('change', () => this.updateLivePreview());
        }

        // Modal
        if (this.elements.closeModal) {
            this.elements.closeModal.addEventListener('click', () => this.closePreviewModal());
        }
        if (this.elements.previewModal) {
            this.elements.previewModal.addEventListener('click', (e) => {
                if (e.target === this.elements.previewModal) this.closePreviewModal();
            });
        }
    }

    loadSavedPhotos() {
        try {
            const saved = localStorage.getItem('umaValenciaPhotos');
            this.photos = saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.warn('Failed to load saved photos:', error);
            this.photos = [];
        }
    }

    async requestCameraPermission() {
        if (!this.checkBrowserSupport()) return;

        try {
            this.showLoading('Meminta izin kamera...');
            this.clearError();

            // Quick permission check
            if (navigator.permissions) {
                try {
                    const permissionStatus = await navigator.permissions.query({ name: 'camera' });
                    console.log('Camera permission status:', permissionStatus.state);

                    if (permissionStatus.state === 'denied') {
                        this.showError(`
                            <div style="text-align: center;">
                                <p>❌ Izin kamera ditolak.</p>
                                <p>Silakan izinkan akses kamera di pengaturan browser Anda.</p>
                                <button id="retryPermission" class="btn primary" style="margin-top: 10px;">🔄 Coba Lagi</button>
                            </div>
                        `);
                        document.getElementById('retryPermission').addEventListener('click', () => this.requestCameraPermission());
                        this.hideLoading();
                        return;
                    }
                } catch (e) {
                    console.log('Permission API not fully supported, continuing...');
                }
            }

            // Request camera access with timeout
            const constraints = {
                video: {
                    facingMode: this.facingMode,
                    width: { ideal: 640, max: 1280 },
                    height: { ideal: 480, max: 720 }
                },
                audio: false
            };

            console.log('Requesting camera access...');
            const stream = await Promise.race([
                navigator.mediaDevices.getUserMedia(constraints),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Timeout: Camera access took too long')), 10000)
                )
            ]);

            console.log('Camera access granted');
            this.stream = stream;
            this.hasPermission = true;

            if (this.video) {
                this.video.srcObject = this.stream;
                this.video.onloadedmetadata = () => {
                    console.log('Video metadata loaded');
                    this.canvas.width = this.video.videoWidth || 640;
                    this.canvas.height = this.video.videoHeight || 480;
                    this.enableCameraFeatures();
                    this.hideLoading();
                    console.log('Camera ready!');
                };

                this.video.onerror = (error) => {
                    console.error('Video error:', error);
                    this.showError('Error memuat video kamera.');
                    this.hideLoading();
                };
            }

        } catch (error) {
            console.error('Camera access error:', error);
            this.hasPermission = false;
            this.disableCameraFeatures();
            this.hideLoading();

            let errorMessage = 'Error mengakses kamera: ';
            let showRetry = true;

            switch (error.name) {
                case 'NotAllowedError':
                    errorMessage += 'Izin kamera ditolak. Klik ikon kamera di address bar dan izinkan akses.';
                    break;
                case 'NotFoundError':
                    errorMessage += 'Tidak ada kamera yang ditemukan. Pastikan kamera terhubung.';
                    break;
                case 'NotReadableError':
                    errorMessage += 'Kamera sedang digunakan aplikasi lain.';
                    break;
                case 'OverconstrainedError':
                    errorMessage += 'Kamera tidak mendukung pengaturan yang diminta.';
                    break;
                case 'SecurityError':
                    errorMessage += 'Akses kamera diblokir karena alasan keamanan.';
                    break;
                default:
                    if (error.message.includes('Timeout')) {
                        errorMessage += 'Waktu habis. Koneksi kamera terlalu lama.';
                    } else {
                        errorMessage += error.message;
                    }
            }

            this.showError(`
                <div style="text-align: center;">
                    <p>${errorMessage}</p>
                    ${showRetry ? '<button id="retryPermission" class="btn primary" style="margin-top: 10px;">🔄 Coba Lagi</button>' : ''}
                </div>
            `);

            if (showRetry) {
                setTimeout(() => {
                    const retryBtn = document.getElementById('retryPermission');
                    if (retryBtn) {
                        retryBtn.addEventListener('click', () => this.requestCameraPermission());
                    }
                }, 100);
            }
        }
    }

    flipCamera() {
        if (!this.hasPermission) {
            this.showError('Kamera belum aktif. Klik tombol "Enable Camera" terlebih dahulu.');
            return;
        }

        this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
        }
        this.requestCameraPermission();
    }

    updateLivePreview() {
        if (!this.elements.liveFrame) return;

        // Update frame
        const frame = this.elements.selFrame ? this.elements.selFrame.value : 'none';
        this.elements.liveFrame.className = 'live-frame';
        if (frame !== 'none') {
            this.elements.liveFrame.classList.add(frame);
        }

        // Update text
        const text = this.elements.inpText ? this.elements.inpText.value : '';
        if (this.elements.liveText) {
            this.elements.liveText.textContent = text || 'UmaValencia Cam';
        }

        // Update text position
        const textPos = this.elements.selTextPos ? this.elements.selTextPos.value : 'center';
        if (this.elements.liveText) {
            this.elements.liveText.className = 'live-text';
            this.elements.liveText.classList.add(textPos);
        }

        // Update timestamp
        const timePos = this.elements.selTimePos ? this.elements.selTimePos.value : 'none';
        if (this.elements.liveTimestamp) {
            this.elements.liveTimestamp.className = 'live-timestamp';
            if (timePos !== 'none') {
                this.elements.liveTimestamp.classList.add(timePos);
                this.elements.liveTimestamp.textContent = this.getCurrentTimestamp();
            } else {
                this.elements.liveTimestamp.textContent = '';
            }
        }
    }

    getCurrentTimestamp() {
        const now = new Date();
        const options = { day: 'numeric', month: 'long', year: 'numeric' };
        return now.toLocaleDateString('id-ID', options);
    }

    capturePhoto() {
        if (!this.hasPermission || !this.stream) {
            this.showError('Kamera belum aktif. Klik tombol "Enable Camera" terlebih dahulu.');
            return;
        }

        // Flash effect
        if (this.elements.flashEffect) {
            this.elements.flashEffect.style.opacity = '1';
            setTimeout(() => this.elements.flashEffect.style.opacity = '0', 100);
        }

        // Shutter sound
        if (this.elements.shutterSound) {
            this.elements.shutterSound.currentTime = 0;
            this.elements.shutterSound.play().catch(e => console.log('Audio play failed:', e));
        }

        // Capture to canvas
        this.ctx.save();
        this.ctx.scale(-1, 1); // Mirror the image
        this.ctx.drawImage(this.video, -this.canvas.width, 0, this.canvas.width, this.canvas.height);
        this.ctx.restore();

        // Apply filter
        const filter = this.elements.selFilter ? this.elements.selFilter.value : 'none';
        if (filter !== 'none') {
            this.ctx.filter = filter;
            this.ctx.drawImage(this.canvas, 0, 0);
            this.ctx.filter = 'none';
        }

        // Apply frame
        this.applyFrame();

        // Add text overlay
        this.addTextOverlay();

        // Add timestamp
        this.addTimestamp();

        // Add watermark
        this.addWatermark();

        // Save photo
        const photoData = this.canvas.toDataURL('image/jpeg', 0.9);
        this.savePhoto(photoData);
    }

    applyFrame() {
        const frame = this.elements.selFrame ? this.elements.selFrame.value : 'none';
        if (frame === 'none') return;

        // For simplicity, we'll use CSS-like frames with canvas drawing
        this.ctx.strokeStyle = frame === 'minimalist' ? '#ffffff' :
                              frame === 'polaroid' ? '#f8f8f8' :
                              frame === 'neon' ? '#00ffff' :
                              frame === 'idol' ? '#ffb6c1' : '#ffffff';
        this.ctx.lineWidth = 20;
        this.ctx.strokeRect(10, 10, this.canvas.width - 20, this.canvas.height - 20);
    }

    addTextOverlay() {
        const text = this.elements.inpText ? this.elements.inpText.value : '';
        if (!text) return;

        this.ctx.font = 'bold 48px Poppins';
        this.ctx.fillStyle = this.elements.inpTextColor ? this.elements.inpTextColor.value : '#ffffff';
        this.ctx.textAlign = 'center';

        const textPos = this.elements.selTextPos ? this.elements.selTextPos.value : 'center';
        let y = textPos === 'top' ? 80 :
               textPos === 'bottom' ? this.canvas.height - 40 :
               this.canvas.height / 2;

        this.ctx.fillText(text, this.canvas.width / 2, y);
    }

    addTimestamp() {
        const timePos = this.elements.selTimePos ? this.elements.selTimePos.value : 'none';
        if (timePos === 'none') return;

        this.ctx.font = '16px Poppins';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.textAlign = timePos.includes('right') ? 'right' : 'left';

        const timestamp = this.getCurrentTimestamp();
        const x = timePos.includes('right') ? this.canvas.width - 20 : 20;
        const y = this.canvas.height - 20;

        this.ctx.fillText(timestamp, x, y);
    }

    addWatermark() {
        this.ctx.font = '12px Poppins';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.textAlign = 'right';
        this.ctx.fillText('UmaValencia', this.canvas.width - 10, 20);
    }

    savePhoto(photoData) {
        const photo = {
            id: Date.now(),
            data: photoData,
            timestamp: new Date().toISOString()
        };

        this.photos.unshift(photo);
        try {
            localStorage.setItem('umaValenciaPhotos', JSON.stringify(this.photos));
        } catch (error) {
            console.warn('Failed to save photo to localStorage:', error);
        }
        this.updateGallery();
    }

    async startPhotobooth() {
        if (!this.hasPermission || !this.stream) {
            this.showError('Kamera belum aktif. Klik tombol "Enable Camera" terlebih dahulu.');
            return;
        }

        const photos = [];
        if (this.elements.btnPhotobooth) {
            this.elements.btnPhotobooth.disabled = true;
            this.elements.btnPhotobooth.textContent = '📸 Memproses...';
        }

        for (let i = 0; i < 4; i++) {
            // Countdown
            for (let count = 3; count > 0; count--) {
                if (this.elements.countdown) {
                    this.elements.countdown.textContent = count;
                    this.elements.countdown.style.display = 'block';
                }
                await this.delay(1000);
            }
            if (this.elements.countdown) {
                this.elements.countdown.style.display = 'none';
            }

            // Capture
            this.capturePhoto();
            photos.push(this.photos[0]); // Get the latest captured photo

            if (i < 3) {
                if (this.elements.countdown) {
                    this.elements.countdown.textContent = 'Pose!';
                    this.elements.countdown.style.display = 'block';
                }
                await this.delay(2000);
                if (this.elements.countdown) {
                    this.elements.countdown.style.display = 'none';
                }
            }
        }

        // Create photobooth strip
        this.createPhotoboothStrip(photos);

        if (this.elements.btnPhotobooth) {
            this.elements.btnPhotobooth.disabled = false;
            this.elements.btnPhotobooth.textContent = '🎞️ 4-Shot';
        }
    }

    createPhotoboothStrip(photos) {
        const layout = this.elements.selLayout ? this.elements.selLayout.value : 'vertical';
        const stripCanvas = document.createElement('canvas');
        const stripCtx = stripCanvas.getContext('2d');

        if (layout === 'vertical') {
            stripCanvas.width = this.canvas.width;
            stripCanvas.height = this.canvas.height * 4;

            photos.forEach((photo, index) => {
                const img = new Image();
                img.onload = () => {
                    stripCtx.drawImage(img, 0, index * this.canvas.height, this.canvas.width, this.canvas.height);
                    if (index === photos.length - 1) {
                        const stripData = stripCanvas.toDataURL('image/jpeg', 0.9);
                        this.savePhoto(stripData);
                    }
                };
                img.src = photo.data;
            });
        } else { // grid
            stripCanvas.width = this.canvas.width * 2;
            stripCanvas.height = this.canvas.height * 2;

            photos.forEach((photo, index) => {
                const img = new Image();
                img.onload = () => {
                    const x = (index % 2) * this.canvas.width;
                    const y = Math.floor(index / 2) * this.canvas.height;
                    stripCtx.drawImage(img, x, y, this.canvas.width, this.canvas.height);
                    if (index === photos.length - 1) {
                        const stripData = stripCanvas.toDataURL('image/jpeg', 0.9);
                        this.savePhoto(stripData);
                    }
                };
                img.src = photo.data;
            });
        }
    }

    updateGallery() {
        if (!this.elements.galleryGrid) return;

        this.elements.galleryGrid.innerHTML = '';

        this.photos.forEach(photo => {
            const item = document.createElement('div');
            item.className = 'gallery-item';

            const img = document.createElement('img');
            img.src = photo.data;
            img.alt = 'Captured photo';

            const overlay = document.createElement('div');
            overlay.className = 'overlay';

            const downloadBtn = document.createElement('button');
            downloadBtn.className = 'btn primary small';
            downloadBtn.textContent = '⬇️';
            downloadBtn.onclick = (e) => {
                e.stopPropagation();
                this.downloadPhoto(photo.data, `UmaValencia_${photo.id}.jpg`);
            };

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn danger small';
            deleteBtn.textContent = '🗑️';
            deleteBtn.onclick = (e) => {
                e.stopPropagation();
                this.deletePhoto(photo.id);
            };

            overlay.appendChild(downloadBtn);
            overlay.appendChild(deleteBtn);

            item.appendChild(img);
            item.appendChild(overlay);

            item.onclick = () => this.openPreviewModal(photo.data);

            this.elements.galleryGrid.appendChild(item);
        });
    }

    downloadPhoto(dataUrl, filename) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    deletePhoto(id) {
        this.photos = this.photos.filter(photo => photo.id !== id);
        try {
            localStorage.setItem('umaValenciaPhotos', JSON.stringify(this.photos));
        } catch (error) {
            console.warn('Failed to update localStorage:', error);
        }
        this.updateGallery();
    }

    clearGallery() {
        if (confirm('Apakah Anda yakin ingin menghapus semua foto?')) {
            this.photos = [];
            try {
                localStorage.removeItem('umaValenciaPhotos');
            } catch (error) {
                console.warn('Failed to clear localStorage:', error);
            }
            this.updateGallery();
        }
    }

    openPreviewModal(imageSrc) {
        if (this.elements.modalImg) {
            this.elements.modalImg.src = imageSrc;
        }
        if (this.elements.downloadLink) {
            this.elements.downloadLink.href = imageSrc;
        }
        if (this.elements.previewModal) {
            this.elements.previewModal.classList.remove('hidden');
        }
    }

    closePreviewModal() {
        if (this.elements.previewModal) {
            this.elements.previewModal.classList.add('hidden');
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new UmaValenciaCam();
});

    flipCamera() {
        if (!this.hasPermission) {
            this.showError('Kamera belum aktif. Klik tombol "Enable Camera" terlebih dahulu.');
            return;
        }

        this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
        }
        this.requestCameraPermission();
    }

    updateLivePreview() {
        if (!this.elements.liveFrame) return;

        // Update frame
        const frame = this.elements.selFrame ? this.elements.selFrame.value : 'none';
        this.elements.liveFrame.className = 'live-frame';
        if (frame !== 'none') {
            this.elements.liveFrame.classList.add(frame);
        }

        // Update text
        const text = this.elements.inpText ? this.elements.inpText.value : '';
        if (this.elements.liveText) {
            this.elements.liveText.textContent = text || 'UmaValencia Cam';
        }

        // Update text position
        const textPos = this.elements.selTextPos ? this.elements.selTextPos.value : 'center';
        if (this.elements.liveText) {
            this.elements.liveText.className = 'live-text';
            this.elements.liveText.classList.add(textPos);
        }

        // Update timestamp
        const timePos = this.elements.selTimePos ? this.elements.selTimePos.value : 'none';
        if (this.elements.liveTimestamp) {
            this.elements.liveTimestamp.className = 'live-timestamp';
            if (timePos !== 'none') {
                this.elements.liveTimestamp.classList.add(timePos);
                this.elements.liveTimestamp.textContent = this.getCurrentTimestamp();
            } else {
                this.elements.liveTimestamp.textContent = '';
            }
        }
    }

    checkBrowserSupport() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.errorMsg.textContent = 'Browser Anda tidak mendukung akses kamera. Gunakan Chrome, Firefox, atau Edge versi terbaru.';
            this.disableCameraFeatures();
            return false;
        }
        return true;
    }

    disableCameraFeatures() {
        this.btnFlip.disabled = true;
        this.btnCapture.disabled = true;
        this.btnPhotobooth.disabled = true;
        this.btnEnableCamera.style.display = 'inline-block';
        this.btnFlip.style.opacity = '0.5';
        this.btnCapture.style.opacity = '0.5';
        this.btnPhotobooth.style.opacity = '0.5';
    }

    enableCameraFeatures() {
        this.btnFlip.disabled = false;
        this.btnCapture.disabled = false;
        this.btnPhotobooth.disabled = false;
        this.btnEnableCamera.style.display = 'none';
        this.btnFlip.style.opacity = '1';
        this.btnCapture.style.opacity = '1';
        this.btnPhotobooth.style.opacity = '1';
    }

    async requestCameraPermission() {
        if (!this.checkBrowserSupport()) return;

        try {
            this.showLoading('Meminta izin kamera...');
            this.clearError();

            // Quick permission check
            if (navigator.permissions) {
                try {
                    const permissionStatus = await navigator.permissions.query({ name: 'camera' });
                    console.log('Camera permission status:', permissionStatus.state);

                    if (permissionStatus.state === 'denied') {
                        this.showError(`
                            <div style="text-align: center;">
                                <p>❌ Izin kamera ditolak.</p>
                                <p>Silakan izinkan akses kamera di pengaturan browser Anda.</p>
                                <button id="retryPermission" class="btn primary" style="margin-top: 10px;">🔄 Coba Lagi</button>
                            </div>
                        `);
                        document.getElementById('retryPermission').addEventListener('click', () => this.requestCameraPermission());
                        this.hideLoading();
                        return;
                    }
                } catch (e) {
                    console.log('Permission API not fully supported, continuing...');
                }
            }

            // Request camera access with timeout
            const constraints = {
                video: {
                    facingMode: this.facingMode,
                    width: { ideal: 640, max: 1280 },
                    height: { ideal: 480, max: 720 }
                },
                audio: false
            };

            console.log('Requesting camera access...');
            const stream = await Promise.race([
                navigator.mediaDevices.getUserMedia(constraints),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Timeout: Camera access took too long')), 10000)
                )
            ]);

            console.log('Camera access granted');
            this.stream = stream;
            this.hasPermission = true;

            if (this.video) {
                this.video.srcObject = this.stream;
                this.video.onloadedmetadata = () => {
                    console.log('Video metadata loaded');
                    this.canvas.width = this.video.videoWidth || 640;
                    this.canvas.height = this.video.videoHeight || 480;
                    this.enableCameraFeatures();
                    this.hideLoading();
                    console.log('Camera ready!');
                };

                this.video.onerror = (error) => {
                    console.error('Video error:', error);
                    this.showError('Error memuat video kamera.');
                    this.hideLoading();
                };
            }

        } catch (error) {
            console.error('Camera access error:', error);
            this.hasPermission = false;
            this.disableCameraFeatures();
            this.hideLoading();

            let errorMessage = 'Error mengakses kamera: ';
            let showRetry = true;

            switch (error.name) {
                case 'NotAllowedError':
                    errorMessage += 'Izin kamera ditolak. Klik ikon kamera di address bar dan izinkan akses.';
                    break;
                case 'NotFoundError':
                    errorMessage += 'Tidak ada kamera yang ditemukan. Pastikan kamera terhubung.';
                    break;
                case 'NotReadableError':
                    errorMessage += 'Kamera sedang digunakan aplikasi lain.';
                    break;
                case 'OverconstrainedError':
                    errorMessage += 'Kamera tidak mendukung pengaturan yang diminta.';
                    break;
                case 'SecurityError':
                    errorMessage += 'Akses kamera diblokir karena alasan keamanan.';
                    break;
                default:
                    if (error.message.includes('Timeout')) {
                        errorMessage += 'Waktu habis. Koneksi kamera terlalu lama.';
                    } else {
                        errorMessage += error.message;
                    }
            }

            this.showError(`
                <div style="text-align: center;">
                    <p>${errorMessage}</p>
                    ${showRetry ? '<button id="retryPermission" class="btn primary" style="margin-top: 10px;">🔄 Coba Lagi</button>' : ''}
                </div>
            `);

            if (showRetry) {
                setTimeout(() => {
                    const retryBtn = document.getElementById('retryPermission');
                    if (retryBtn) {
                        retryBtn.addEventListener('click', () => this.requestCameraPermission());
                    }
                }, 100);
            }
        }
    }

    flipCamera() {
        if (!this.hasPermission) {
            this.errorMsg.textContent = 'Kamera belum diizinkan. Klik tombol untuk mengizinkan akses kamera.';
            return;
        }

        this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
        }
        this.requestCameraPermission();
    }

    updateLivePreview() {
        // Update frame
        const frame = this.selFrame.value;
        this.liveFrame.className = 'live-frame';
        if (frame !== 'none') {
            this.liveFrame.classList.add(frame);
        }

        // Update text
        const text = this.inpText.value;
        this.liveText.textContent = text || 'UmaValencia Cam';

        // Update text position
        const textPos = this.selTextPos.value;
        this.liveText.className = 'live-text';
        this.liveText.classList.add(textPos);

        // Update timestamp
        const timePos = this.selTimePos.value;
        this.liveTimestamp.className = 'live-timestamp';
        if (timePos !== 'none') {
            this.liveTimestamp.classList.add(timePos);
            this.liveTimestamp.textContent = this.getCurrentTimestamp();
        } else {
            this.liveTimestamp.textContent = '';
        }
    }

    getCurrentTimestamp() {
        const now = new Date();
        const options = { day: 'numeric', month: 'long', year: 'numeric' };
        return now.toLocaleDateString('id-ID', options);
    }

    capturePhoto() {
        if (!this.hasPermission || !this.stream) {
            this.errorMsg.textContent = 'Kamera belum aktif. Pastikan izin kamera sudah diberikan.';
            return;
        }

        // Flash effect
        this.flashEffect.style.opacity = '1';
        setTimeout(() => this.flashEffect.style.opacity = '0', 100);

        // Shutter sound
        this.shutterSound.currentTime = 0;
        this.shutterSound.play().catch(e => console.log('Audio play failed:', e));

        // Capture to canvas
        this.ctx.save();
        this.ctx.scale(-1, 1); // Mirror the image
        this.ctx.drawImage(this.video, -this.canvas.width, 0, this.canvas.width, this.canvas.height);
        this.ctx.restore();

        // Apply filter
        const filter = this.selFilter.value;
        if (filter !== 'none') {
            this.ctx.filter = filter;
            this.ctx.drawImage(this.canvas, 0, 0);
            this.ctx.filter = 'none';
        }

        // Apply frame
        this.applyFrame();

        // Add text overlay
        this.addTextOverlay();

        // Add timestamp
        this.addTimestamp();

        // Add watermark
        this.addWatermark();

        // Save photo
        const photoData = this.canvas.toDataURL('image/jpeg', 0.9);
        this.savePhoto(photoData);
    }

    applyFrame() {
        const frame = this.selFrame.value;
        if (frame === 'none') return;

        const img = new Image();
        img.onload = () => {
            this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
        };

        // For simplicity, we'll use CSS-like frames with canvas drawing
        this.ctx.strokeStyle = frame === 'minimalist' ? '#ffffff' :
                              frame === 'polaroid' ? '#f8f8f8' :
                              frame === 'neon' ? '#00ffff' :
                              frame === 'idol' ? '#ffb6c1' : '#ffffff';
        this.ctx.lineWidth = 20;
        this.ctx.strokeRect(10, 10, this.canvas.width - 20, this.canvas.height - 20);
    }

    addTextOverlay() {
        const text = this.inpText.value;
        if (!text) return;

        this.ctx.font = 'bold 48px Poppins';
        this.ctx.fillStyle = this.inpTextColor.value;
        this.ctx.textAlign = 'center';

        const textPos = this.selTextPos.value;
        let y = textPos === 'top' ? 80 :
               textPos === 'bottom' ? this.canvas.height - 40 :
               this.canvas.height / 2;

        this.ctx.fillText(text, this.canvas.width / 2, y);
    }

    addTimestamp() {
        const timePos = this.selTimePos.value;
        if (timePos === 'none') return;

        this.ctx.font = '16px Poppins';
        this.ctx.fillStyle = '#ffffff';
        this.ctx.textAlign = timePos.includes('right') ? 'right' : 'left';

        const timestamp = this.getCurrentTimestamp();
        const x = timePos.includes('right') ? this.canvas.width - 20 : 20;
        const y = this.canvas.height - 20;

        this.ctx.fillText(timestamp, x, y);
    }

    addWatermark() {
        this.ctx.font = '12px Poppins';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.textAlign = 'right';
        this.ctx.fillText('UmaValencia', this.canvas.width - 10, 20);
    }

    savePhoto(photoData) {
        const photo = {
            id: Date.now(),
            data: photoData,
            timestamp: new Date().toISOString()
        };

        this.photos.unshift(photo);
        localStorage.setItem('umaValenciaPhotos', JSON.stringify(this.photos));
        this.updateGallery();
    }

    async startPhotobooth() {
        if (!this.hasPermission || !this.stream) {
            this.errorMsg.textContent = 'Kamera belum aktif. Pastikan izin kamera sudah diberikan.';
            return;
        }

        const photos = [];
        this.btnPhotobooth.disabled = true;
        this.btnPhotobooth.textContent = '📸 Memproses...';

        for (let i = 0; i < 4; i++) {
            // Countdown
            for (let count = 3; count > 0; count--) {
                this.countdown.textContent = count;
                this.countdown.style.display = 'block';
                await this.delay(1000);
            }
            this.countdown.style.display = 'none';

            // Capture
            this.capturePhoto();
            photos.push(this.photos[0]); // Get the latest captured photo

            if (i < 3) {
                this.countdown.textContent = 'Pose!';
                this.countdown.style.display = 'block';
                await this.delay(2000);
                this.countdown.style.display = 'none';
            }
        }

        // Create photobooth strip
        this.createPhotoboothStrip(photos);

        this.btnPhotobooth.disabled = false;
        this.btnPhotobooth.textContent = '🎞️ 4-Shot';
    }

    createPhotoboothStrip(photos) {
        const layout = this.selLayout.value;
        const stripCanvas = document.createElement('canvas');
        const stripCtx = stripCanvas.getContext('2d');

        if (layout === 'vertical') {
            stripCanvas.width = this.canvas.width;
            stripCanvas.height = this.canvas.height * 4;

            photos.forEach((photo, index) => {
                const img = new Image();
                img.onload = () => {
                    stripCtx.drawImage(img, 0, index * this.canvas.height, this.canvas.width, this.canvas.height);
                    if (index === photos.length - 1) {
                        const stripData = stripCanvas.toDataURL('image/jpeg', 0.9);
                        this.savePhoto(stripData);
                    }
                };
                img.src = photo.data;
            });
        } else { // grid
            stripCanvas.width = this.canvas.width * 2;
            stripCanvas.height = this.canvas.height * 2;

            photos.forEach((photo, index) => {
                const img = new Image();
                img.onload = () => {
                    const x = (index % 2) * this.canvas.width;
                    const y = Math.floor(index / 2) * this.canvas.height;
                    stripCtx.drawImage(img, x, y, this.canvas.width, this.canvas.height);
                    if (index === photos.length - 1) {
                        const stripData = stripCanvas.toDataURL('image/jpeg', 0.9);
                        this.savePhoto(stripData);
                    }
                };
                img.src = photo.data;
            });
        }
    }

    updateGallery() {
        this.galleryGrid.innerHTML = '';

        this.photos.forEach(photo => {
            const item = document.createElement('div');
            item.className = 'gallery-item';

            const img = document.createElement('img');
            img.src = photo.data;
            img.alt = 'Captured photo';

            const overlay = document.createElement('div');
            overlay.className = 'overlay';

            const downloadBtn = document.createElement('button');
            downloadBtn.className = 'btn primary small';
            downloadBtn.textContent = '⬇️';
            downloadBtn.onclick = (e) => {
                e.stopPropagation();
                this.downloadPhoto(photo.data, `UmaValencia_${photo.id}.jpg`);
            };

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn danger small';
            deleteBtn.textContent = '🗑️';
            deleteBtn.onclick = (e) => {
                e.stopPropagation();
                this.deletePhoto(photo.id);
            };

            overlay.appendChild(downloadBtn);
            overlay.appendChild(deleteBtn);

            item.appendChild(img);
            item.appendChild(overlay);

            item.onclick = () => this.openPreviewModal(photo.data);

            this.galleryGrid.appendChild(item);
        });
    }

    downloadPhoto(dataUrl, filename) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    deletePhoto(id) {
        this.photos = this.photos.filter(photo => photo.id !== id);
        localStorage.setItem('umaValenciaPhotos', JSON.stringify(this.photos));
        this.updateGallery();
    }

    clearGallery() {
        if (confirm('Apakah Anda yakin ingin menghapus semua foto?')) {
            this.photos = [];
            localStorage.removeItem('umaValenciaPhotos');
            this.updateGallery();
        }
    }

    openPreviewModal(imageSrc) {
        this.modalImg.src = imageSrc;
        this.downloadLink.href = imageSrc;
        this.previewModal.classList.remove('hidden');
    }

    closePreviewModal() {
        this.previewModal.classList.add('hidden');
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new UmaValenciaCam();
});