// client/src/js/app.js
// Funcționalități principale ale aplicației

// ==================== UTILITY FUNCTIONS ====================

// Afișează notificări toast
function showToast(message, type = 'info') {
    // Elimină toast-urile existente
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${getToastIcon(type)}</span>
        <span class="toast-message">${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">×</button>
    `;
    
    document.body.appendChild(toast);
    
    // Animație de intrare
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Auto-remove după 5 secunde
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

function getToastIcon(type) {
    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };
    return icons[type] || icons.info;
}

// Formatează data
function formatDate(dateString, options = {}) {
    const date = new Date(dateString);
    const defaultOptions = {
        day: 'numeric',
        month: 'long',
        ...options
    };
    return date.toLocaleDateString('ro-RO', defaultOptions);
}

// Formatează data scurt
function formatDateShort(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
}

// Calculează zilele până la eveniment
function daysUntil(dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const eventDate = new Date(dateString);
    const thisYearEvent = new Date(today.getFullYear(), eventDate.getMonth(), eventDate.getDate());
    
    if (thisYearEvent < today) {
        thisYearEvent.setFullYear(today.getFullYear() + 1);
    }
    
    return Math.ceil((thisYearEvent - today) / (1000 * 60 * 60 * 24));
}

// Obține inițialele unui nume
function getInitials(name) {
    return name
        .split(' ')
        .map(word => word[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

// ==================== THEME LOADER ====================

async function loadTheme() {
    try {
        const response = await API.settings.getTheme();
        if (response.success && response.theme) {
            const root = document.documentElement;
            Object.entries(response.theme).forEach(([key, value]) => {
                root.style.setProperty(`--${key}`, value);
            });
        }
    } catch (error) {
        console.log('Using default theme');
    }
}

// ==================== AUTH CHECK ====================

function requireAuth() {
    if (!API.auth.isAuthenticated()) {
        window.location.href = '/login.html';
        return false;
    }
    return true;
}

function requireAdmin() {
    if (!API.auth.isAuthenticated()) {
        window.location.href = '/login.html';
        return false;
    }
    if (!API.auth.isAdmin()) {
        window.location.href = '/dashboard.html';
        return false;
    }
    return true;
}

function redirectIfAuthenticated() {
    if (API.auth.isAuthenticated()) {
        const user = API.auth.getUser();
        if (user && user.role === 'admin') {
            window.location.href = '/admin';
        } else {
            window.location.href = '/dashboard.html';
        }
        return true;
    }
    return false;
}

// ==================== MODAL FUNCTIONS ====================

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.classList.remove('active');
    });
    document.body.style.overflow = '';
}

// ==================== LOADING STATES ====================

function showLoading(element) {
    if (typeof element === 'string') {
        element = document.querySelector(element);
    }
    if (element) {
        element.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
            </div>
        `;
    }
}

function hideLoading(element) {
    if (typeof element === 'string') {
        element = document.querySelector(element);
    }
    if (element) {
        const loading = element.querySelector('.loading');
        if (loading) loading.remove();
    }
}

// ==================== FORM HELPERS ====================

function getFormData(formElement) {
    const formData = new FormData(formElement);
    const data = {};
    formData.forEach((value, key) => {
        data[key] = value;
    });
    return data;
}

function setFormErrors(formElement, errors) {
    // Curăță erorile existente
    formElement.querySelectorAll('.form-error').forEach(el => el.remove());
    formElement.querySelectorAll('.form-control.error').forEach(el => {
        el.classList.remove('error');
    });
    
    // Afișează noile erori
    errors.forEach(error => {
        const field = formElement.querySelector(`[name="${error.path || error.param}"]`);
        if (field) {
            field.classList.add('error');
            const errorEl = document.createElement('div');
            errorEl.className = 'form-error';
            errorEl.textContent = error.msg || error.message;
            field.parentNode.appendChild(errorEl);
        }
    });
}

function clearFormErrors(formElement) {
    formElement.querySelectorAll('.form-error').forEach(el => el.remove());
    formElement.querySelectorAll('.form-control.error').forEach(el => {
        el.classList.remove('error');
    });
}

// ==================== SIDEBAR TOGGLE ====================

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    if (sidebar) {
        sidebar.classList.toggle('active');
    }
    if (overlay) {
        overlay.classList.toggle('active');
    }
}

function closeSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    if (sidebar) sidebar.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
}

// ==================== CONFIRMATION DIALOG ====================

function confirm(message, onConfirm, onCancel) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.innerHTML = `
        <div class="modal" style="max-width: 400px;">
            <div class="modal-body" style="padding: 30px; text-align: center;">
                <div style="font-size: 3rem; margin-bottom: 20px;">⚠️</div>
                <p style="font-size: 1.1rem; margin-bottom: 25px;">${message}</p>
                <div style="display: flex; gap: 12px; justify-content: center;">
                    <button class="btn btn-outline" id="confirmCancel">Anulează</button>
                    <button class="btn btn-danger" id="confirmOk">Confirmă</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    
    overlay.querySelector('#confirmCancel').addEventListener('click', () => {
        overlay.remove();
        if (onCancel) onCancel();
    });
    
    overlay.querySelector('#confirmOk').addEventListener('click', () => {
        overlay.remove();
        if (onConfirm) onConfirm();
    });
}

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', function() {
    // Încarcă tema
    loadTheme();
    
    // Click în afara modal-ului pentru a-l închide
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal-overlay')) {
            e.target.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
    
    // ESC pentru a închide modal-urile
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });
    
    // Sidebar overlay click
    const sidebarOverlay = document.querySelector('.sidebar-overlay');
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', closeSidebar);
    }
    
    // Mobile menu toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-toggle');
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', function() {
            const navMenu = document.querySelector('.navbar-menu');
            if (navMenu) {
                navMenu.classList.toggle('active');
            }
        });
    }
    
    // User menu
    const userMenuBtn = document.querySelector('.user-menu-btn');
    if (userMenuBtn) {
        userMenuBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const dropdown = document.querySelector('.user-dropdown');
            if (dropdown) {
                dropdown.classList.toggle('active');
            }
        });
        
        // Închide dropdown-ul când se face click în altă parte
        document.addEventListener('click', function() {
            const dropdown = document.querySelector('.user-dropdown');
            if (dropdown) {
                dropdown.classList.remove('active');
            }
        });
    }
    
    // Logout button
    const logoutBtns = document.querySelectorAll('.logout-btn, [data-action="logout"]');
    logoutBtns.forEach(btn => {
        btn.addEventListener('click', async function(e) {
            e.preventDefault();
            try {
                await API.auth.logout();
                window.location.href = '/login.html';
            } catch (error) {
                // Chiar dacă logout-ul eșuează, redirecționăm
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login.html';
            }
        });
    });
});

// Adaugă stiluri pentru toast
const toastStyles = document.createElement('style');
toastStyles.textContent = `
    .toast {
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 16px 20px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 10000;
        transform: translateY(100px);
        opacity: 0;
        transition: all 0.3s ease;
        max-width: 400px;
    }
    
    .toast.show {
        transform: translateY(0);
        opacity: 1;
    }
    
    .toast-success { border-left: 4px solid #6BCB77; }
    .toast-error { border-left: 4px solid #FF6B6B; }
    .toast-warning { border-left: 4px solid #FFD93D; }
    .toast-info { border-left: 4px solid #4D96FF; }
    
    .toast-icon {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 14px;
    }
    
    .toast-success .toast-icon { background: #6BCB77; color: white; }
    .toast-error .toast-icon { background: #FF6B6B; color: white; }
    .toast-warning .toast-icon { background: #FFD93D; color: #7a5900; }
    .toast-info .toast-icon { background: #4D96FF; color: white; }
    
    .toast-message {
        flex: 1;
        font-size: 0.95rem;
    }
    
    .toast-close {
        background: none;
        border: none;
        font-size: 1.5rem;
        color: #999;
        cursor: pointer;
        line-height: 1;
    }
    
    .toast-close:hover {
        color: #333;
    }
`;
document.head.appendChild(toastStyles);

// Export functions
window.App = {
    showToast,
    formatDate,
    formatDateShort,
    daysUntil,
    getInitials,
    requireAuth,
    requireAdmin,
    redirectIfAuthenticated,
    openModal,
    closeModal,
    closeAllModals,
    showLoading,
    hideLoading,
    getFormData,
    setFormErrors,
    clearFormErrors,
    toggleSidebar,
    closeSidebar,
    confirm
};
