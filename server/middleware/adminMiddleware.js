// server/middleware/adminMiddleware.js
// Middleware-uri specifice pentru admin

const Settings = require('../models/Settings');

// Verifică dacă aplicația este în modul mentenanță
const checkMaintenance = async (req, res, next) => {
    try {
        const isMaintenanceMode = await Settings.isMaintenanceMode();
        
        // Permite admin-ilor să acceseze site-ul în modul mentenanță
        if (isMaintenanceMode && (!req.user || req.user.role !== 'admin')) {
            return res.status(503).json({
                success: false,
                message: 'Site-ul este în mentenanță. Te rugăm să revii mai târziu.',
                maintenance: true
            });
        }
        
        next();
    } catch (error) {
        console.error('Maintenance check error:', error);
        next();
    }
};

// Logează acțiunile admin
const logAdminAction = (action) => {
    return (req, res, next) => {
        console.log(`[ADMIN] ${new Date().toISOString()} - ${req.user?.email} - ${action} - ${req.method} ${req.originalUrl}`);
        next();
    };
};

// Rate limiting pentru admin (previne acțiuni în masă)
const adminRateLimit = (() => {
    const requests = new Map();
    const WINDOW_MS = 60000; // 1 minut
    const MAX_REQUESTS = 100; // maxim 100 request-uri pe minut
    
    return (req, res, next) => {
        const userId = req.user?.id;
        if (!userId) return next();
        
        const now = Date.now();
        const userRequests = requests.get(userId) || [];
        
        // Filtrează request-urile vechi
        const recentRequests = userRequests.filter(time => now - time < WINDOW_MS);
        
        if (recentRequests.length >= MAX_REQUESTS) {
            return res.status(429).json({
                success: false,
                message: 'Prea multe request-uri. Te rugăm să aștepți un minut.'
            });
        }
        
        recentRequests.push(now);
        requests.set(userId, recentRequests);
        
        next();
    };
})();

module.exports = {
    checkMaintenance,
    logAdminAction,
    adminRateLimit
};
