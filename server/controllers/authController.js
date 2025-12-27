// server/controllers/authController.js
// Controller pentru autentificare

const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const config = require('../config/app.config');

// Generează token JWT
const generateToken = (userId) => {
    return jwt.sign(
        { userId },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn }
    );
};

// Înregistrare utilizator nou
exports.register = async (req, res) => {
    try {
        // Validare input
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        const { email, password, first_name, last_name, phone } = req.body;
        
        // Verifică dacă email-ul există deja
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'Există deja un cont cu această adresă de email.'
            });
        }
        
        // Creează utilizatorul
        const user = await User.create({
            email,
            password,
            first_name,
            last_name,
            phone
        });
        
        // Generează token
        const token = generateToken(user.id);
        
        // Setează cookie
        res.cookie('token', token, config.cookie);
        
        res.status(201).json({
            success: true,
            message: 'Cont creat cu succes! Bine ai venit!',
            user: {
                id: user.id,
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role,
                subscription_type: user.subscription_type
            },
            token
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la crearea contului. Te rugăm să încerci din nou.'
        });
    }
};

// Autentificare utilizator
exports.login = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        const { email, password } = req.body;
        
        // Găsește utilizatorul
        const user = await User.findByEmail(email);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Email sau parolă incorectă.'
            });
        }
        
        // Verifică dacă contul este activ
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Contul tău a fost dezactivat. Contactează suportul.'
            });
        }
        
        // Verifică parola
        const isValidPassword = await User.verifyPassword(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Email sau parolă incorectă.'
            });
        }
        
        // Generează token
        const token = generateToken(user.id);
        
        // Setează cookie
        res.cookie('token', token, config.cookie);
        
        res.json({
            success: true,
            message: 'Autentificare reușită!',
            user: {
                id: user.id,
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role,
                subscription_type: user.subscription_type
            },
            token
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la autentificare. Te rugăm să încerci din nou.'
        });
    }
};

// Deconectare
exports.logout = (req, res) => {
    res.clearCookie('token');
    res.json({
        success: true,
        message: 'Te-ai deconectat cu succes!'
    });
};

// Obține utilizatorul curent
exports.me = async (req, res) => {
    try {
        res.json({
            success: true,
            user: req.user
        });
    } catch (error) {
        console.error('Get current user error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea datelor utilizatorului.'
        });
    }
};

// Schimbă parola
exports.changePassword = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        const { currentPassword, newPassword } = req.body;
        
        // Obține utilizatorul cu parola
        const user = await User.findByEmail(req.user.email);
        
        // Verifică parola curentă
        const isValidPassword = await User.verifyPassword(currentPassword, user.password);
        if (!isValidPassword) {
            return res.status(400).json({
                success: false,
                message: 'Parola curentă este incorectă.'
            });
        }
        
        // Actualizează parola
        await User.updatePassword(req.user.id, newPassword);
        
        res.json({
            success: true,
            message: 'Parola a fost schimbată cu succes!'
        });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la schimbarea parolei.'
        });
    }
};

// Verifică dacă token-ul este valid
exports.verifyToken = async (req, res) => {
    res.json({
        success: true,
        valid: true,
        user: req.user
    });
};
