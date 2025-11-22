
let selectedFile = null;
let isProcessing = false;

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const processingModal = document.getElementById('processingModal');

document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    setupCSRFToken();
});

function initializeEventListeners() {
    uploadArea.addEventListener('click', () => {
        if (!isProcessing) {
            fileInput.click();
        }
    });

    fileInput.addEventListener('change', handleFileSelect);

    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);

    document.addEventListener('dragover', handleGlobalDragOver);
    document.addEventListener('dragleave', handleGlobalDragLeave);
    document.addEventListener('drop', handleGlobalDrop);

    document.querySelector('.upload-link').addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });
}

function setupCSRFToken() {
    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    const csrftoken = getCookie('csrftoken');
    if (csrftoken) {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', '/', false);
        xhr.setRequestHeader('X-CSRFToken', csrftoken);
    }
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        validateAndProcessFile(file);
    }
}

function handleDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    uploadArea.classList.remove('dragover');
}

function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    uploadArea.classList.remove('dragover');

    const files = event.dataTransfer.files;
    if (files.length > 0) {
        validateAndProcessFile(files[0]);
    }
}

function handleGlobalDragOver(event) {
    event.preventDefault();
    event.stopPropagation();

    if (event.dataTransfer.types.includes('Files')) {
        document.body.classList.add('global-dragover');
        uploadArea.classList.add('dragover');
    }
}

function handleGlobalDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();

    if (!event.relatedTarget || !document.contains(event.relatedTarget)) {
        document.body.classList.remove('global-dragover');
        uploadArea.classList.remove('dragover');
    }
}

function handleGlobalDrop(event) {
    event.preventDefault();
    event.stopPropagation();

    document.body.classList.remove('global-dragover');
    uploadArea.classList.remove('dragover');

    const files = event.dataTransfer.files;
    if (files.length > 0) {
        validateAndProcessFile(files[0]);
    }
}

function validateAndProcessFile(file) {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
        showError('Vui lòng chọn tệp ảnh hợp lệ (JPEG, PNG hoặc WebP).');
        return;
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
        showError('Kích thước tệp phải nhỏ hơn 10MB.');
        return;
    }

    selectedFile = file;
    uploadFile();
}

function uploadFile() {
    if (!selectedFile || isProcessing) return;

    isProcessing = true;
    showProcessingModal();

    const formData = new FormData();
    formData.append('image', selectedFile);

    const csrftoken = getCookie('csrftoken');

    fetch('/upload/', {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRFToken': csrftoken,
        },
    })
    .then(response => response.json())
    .then(data => {
        hideProcessingModal();
        if (data.success) {
            showResultModal(data);
        } else {
            showError(data.error || 'Tải lên thất bại. Vui lòng thử lại.');
        }
    })
    .catch(error => {
        hideProcessingModal();
        showError('Lỗi mạng. Vui lòng kiểm tra kết nối và thử lại.');
        console.error('Upload error:', error);
    })
    .finally(() => {
        isProcessing = false;
    });
}

function showProcessingModal() {
    processingModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function hideProcessingModal() {
    processingModal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function showResultModal(data) {
    if (data.redirect_url) {
        window.location.href = data.redirect_url;
    }
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-notification';
    errorDiv.innerHTML = `
        <div class="error-content">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 8V12M12 16H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>${message}</span>
        </div>
    `;

    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #fef2f2;
        border: 1px solid #fecaca;
        border-radius: 8px;
        padding: 1rem;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
        z-index: 3000;
        max-width: 400px;
        animation: slideIn 0.3s ease;
    `;

    const errorContent = errorDiv.querySelector('.error-content');
    errorContent.style.cssText = `
        display: flex;
        align-items: center;
        gap: 0.75rem;
        color: #dc2626;
        font-weight: 500;
    `;

    document.body.appendChild(errorDiv);

    setTimeout(() => {
        errorDiv.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 300);
    }, 5000);
}

function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }

    .error-notification {
        font-family: 'Inter', sans-serif;
    }
`;
document.head.appendChild(style);

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});
