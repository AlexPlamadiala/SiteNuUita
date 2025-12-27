// server/middleware/authMiddleware.js
// Middleware pentru autentificare

const jwt = require('jsonwebtoken');
const config = require('../config/app.config');
const User = require('../models/User');

// Verifică dacă utilizatorul este autentificat
const isAuthenticated = async (req, res, next) => {
    try {
        // Caută token-ul în header sau în cookie
        let token = null;
        
        // Verifică header Authorization
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.substring(7);
        }
        
        // Verifică cookie
        if (!token && req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Autentificare necesară. Te rugăm să te conectezi.'
            });
        }
        
        // Verifică token-ul
        const decoded = jwt.verify(token, config.jwtSecret);
        
        // Găsește utilizatorul
        const user = await User.findById(decoded.userId);
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Utilizatorul nu a fost găsit.'
            });
        }
        
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Contul tău a fost dezactivat.'
            });
        }
        
        // Adaugă utilizatorul la request
        req.user = user;
        req.userId = user.id;
        
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Sesiunea a expirat. Te rugăm să te reconectezi.'
            });
        }
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Token invalid.'
            });
        }
        
        console.error('Auth middleware error:', error);
        return res.status(500).json({
            success: false,
            message: 'Eroare la verificarea autentificării.'
        });
    }
};

// Verifică dacă utilizatorul este admin
const isAdmin = async (req, res, next) => {
    try {
        // Mai întâi verifică autentificarea
        await new Promise((resolve, reject) => {
            isAuthenticated(req, res, (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
        
        // Verifică rolul
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Acces interzis. Doar administratorii pot accesa această resursă.'
            });
        }
        
        next();
    } catch (error) {
        // Eroarea a fost deja gestionată de isAuthenticated
        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: 'Eroare la verificarea permisiunilor.'
            });
        }
    }
};

// Verifică dacă utilizatorul are abonament premium
const isPremium = async (req, res, next) => {
    if (req.user.subscription_type !== 'premium') {
        return res.status(403).json({
            success: false,
            message: 'Această funcționalitate este disponibilă doar pentru abonații Premium.',
            upgradeRequired: true
        });
    }
    
    // Verifică dacă abonamentul nu a expirat
    if (req.user.subscription_expires_at && new Date(req.user.subscription_expires_at) < new Date()) {
        return res.status(403).json({
            success: false,
            message: 'Abonamentul Premium a expirat. Te rugăm să-l reînnoiești.',
            upgradeRequired: true
        });
    }
    
    next();
};

// Middleware opțional pentru autentificare (nu returnează eroare)
const optionalAuth = async (req, res, next) => {
    try {
        let token = null;
        
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.substring(7);
        }
        
        if (!token && req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }
        
        if (token) {
            const decoded = jwt.verify(token, config.jwtSecret);
            const user = await User.findById(decoded.userId);
            
            if (user && user.is_active) {
                req.user = user;
                req.userId = user.id;
            }
        }
    } catch (error) {
        // Ignoră erorile - utilizatorul pur și simplu nu e autentificat
    }
    
    next();
};

module.exports = {
    isAuthenticated,
    isAdmin,
    isPremium,
    optionalAuth
};
