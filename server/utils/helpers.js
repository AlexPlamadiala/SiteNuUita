// server/utils/helpers.js
// Funcții utilitare

// Formatează data pentru afișare
const formatDate = (date, locale = 'ro-RO') => {
    const d = new Date(date);
    return d.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
};

// Formatează data scurt
const formatDateShort = (date, locale = 'ro-RO') => {
    const d = new Date(date);
    return d.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short'
    });
};

// Calculează zilele până la un eveniment (ținând cont că e recurent)
const daysUntilEvent = (eventDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const event = new Date(eventDate);
    const thisYearEvent = new Date(today.getFullYear(), event.getMonth(), event.getDate());
    
    if (thisYearEvent < today) {
        thisYearEvent.setFullYear(today.getFullYear() + 1);
    }
    
    return Math.ceil((thisYearEvent - today) / (1000 * 60 * 60 * 24));
};

// Calculează vârsta
const calculateAge = (birthDate) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    
    return age;
};

// Generează slug din text
const generateSlug = (text) => {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Elimină diacriticele
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

// Validează email
const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// Validează număr de telefon (simplificat)
const isValidPhone = (phone) => {
    const phoneRegex = /^[\d\s\-\+\(\)]{6,20}$/;
    return phoneRegex.test(phone);
};

// Escape HTML pentru prevenirea XSS
const escapeHtml = (text) => {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
};

// Paginare helper
const paginate = (totalItems, currentPage = 1, pageSize = 20) => {
    const totalPages = Math.ceil(totalItems / pageSize);
    const page = Math.max(1, Math.min(currentPage, totalPages));
    
    return {
        page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
        nextPage: page < totalPages ? page + 1 : null,
        prevPage: page > 1 ? page - 1 : null
    };
};

// Random string pentru token-uri
const randomString = (length = 32) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};

// Delay helper (pentru rate limiting, etc.)
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

module.exports = {
    formatDate,
    formatDateShort,
    daysUntilEvent,
    calculateAge,
    generateSlug,
    isValidEmail,
    isValidPhone,
    escapeHtml,
    paginate,
    randomString,
    delay
};
