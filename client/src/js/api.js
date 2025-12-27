// client/src/js/api.js
// Serviciu pentru comunicare cu API-ul

const API_URL = '/api';

// Helper pentru request-uri
async function request(endpoint, options = {}) {
    const url = `${API_URL}${endpoint}`;
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include' // Pentru cookies
    };
    
    // Adaugă token-ul din localStorage dacă există
    const token = localStorage.getItem('token');
    if (token) {
        defaultOptions.headers['Authorization'] = `Bearer ${token}`;
    }
    
    const config = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    try {
        const response = await fetch(url, config);
        const data = await response.json();
        
        // Dacă token-ul a expirat, redirecționează la login
        if (response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            if (!window.location.pathname.includes('login')) {
                window.location.href = '/login.html';
            }
        }
        
        if (!response.ok) {
            throw new Error(data.message || 'Eroare la comunicarea cu serverul');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// ==================== AUTH ====================
const auth = {
    async register(userData) {
        const data = await request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
        if (data.token) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
        }
        return data;
    },
    
    async login(credentials) {
        const data = await request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
        if (data.token) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
        }
        return data;
    },
    
    async logout() {
        await request('/auth/logout', { method: 'POST' });
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    },
    
    async me() {
        return await request('/auth/me');
    },
    
    async changePassword(passwords) {
        return await request('/auth/change-password', {
            method: 'POST',
            body: JSON.stringify(passwords)
        });
    },
    
    getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },
    
    isAuthenticated() {
        return !!localStorage.getItem('token');
    },
    
    isAdmin() {
        const user = this.getUser();
        return user && user.role === 'admin';
    }
};

// ==================== USERS ====================
const users = {
    async getProfile() {
        return await request('/users/profile');
    },
    
    async updateProfile(data) {
        return await request('/users/profile', {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async getDashboard() {
        return await request('/users/dashboard');
    },
    
    async checkLimits() {
        return await request('/users/limits');
    },
    
    async deleteAccount(password) {
        return await request('/users/account', {
            method: 'DELETE',
            body: JSON.stringify({ password })
        });
    }
};

// ==================== CONTACTS ====================
const contacts = {
    async getAll(params = {}) {
        const query = new URLSearchParams(params).toString();
        return await request(`/contacts?${query}`);
    },
    
    async getOne(id) {
        return await request(`/contacts/${id}`);
    },
    
    async create(data) {
        return await request('/contacts', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },
    
    async update(id, data) {
        return await request(`/contacts/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async delete(id) {
        return await request(`/contacts/${id}`, {
            method: 'DELETE'
        });
    },
    
    async getWithUpcomingEvents(days = 30) {
        return await request(`/contacts/upcoming?days=${days}`);
    }
};

// ==================== EVENTS ====================
const events = {
    async getAll(params = {}) {
        const query = new URLSearchParams(params).toString();
        return await request(`/events?${query}`);
    },
    
    async getOne(id) {
        return await request(`/events/${id}`);
    },
    
    async getUpcoming(days = 30) {
        return await request(`/events/upcoming?days=${days}`);
    },
    
    async getToday() {
        return await request('/events/today');
    },
    
    async create(data) {
        return await request('/events', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },
    
    async update(id, data) {
        return await request(`/events/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async delete(id) {
        return await request(`/events/${id}`, {
            method: 'DELETE'
        });
    },
    
    async getEventTypes() {
        return await request('/events/types');
    }
};

// ==================== ADMIN ====================
const admin = {
    async getDashboard() {
        return await request('/admin/dashboard');
    },
    
    async getUsers(params = {}) {
        const query = new URLSearchParams(params).toString();
        return await request(`/admin/users?${query}`);
    },
    
    async getUser(id) {
        return await request(`/admin/users/${id}`);
    },
    
    async updateUser(id, data) {
        return await request(`/admin/users/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async deleteUser(id) {
        return await request(`/admin/users/${id}`, {
            method: 'DELETE'
        });
    },
    
    async getSettings() {
        return await request('/admin/settings');
    },
    
    async updateSettings(settings) {
        return await request('/admin/settings', {
            method: 'PUT',
            body: JSON.stringify({ settings })
        });
    },
    
    async getEventTypes() {
        return await request('/admin/event-types');
    },
    
    async createEventType(data) {
        return await request('/admin/event-types', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },
    
    async updateEventType(id, data) {
        return await request(`/admin/event-types/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async getTemplates() {
        return await request('/admin/templates');
    },
    
    async createTemplate(data) {
        return await request('/admin/templates', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },
    
    async updateTemplate(id, data) {
        return await request(`/admin/templates/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async deleteTemplate(id) {
        return await request(`/admin/templates/${id}`, {
            method: 'DELETE'
        });
    }
};

// ==================== SETTINGS (PUBLIC) ====================
const settings = {
    async getTheme() {
        return await request('/settings/theme');
    }
};

// Export API
window.API = {
    auth,
    users,
    contacts,
    events,
    admin,
    settings
};
