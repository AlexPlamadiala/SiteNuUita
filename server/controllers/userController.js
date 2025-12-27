// server/controllers/userController.js
// Controller pentru utilizatori

const { validationResult } = require('express-validator');
const User = require('../models/User');
const Contact = require('../models/Contact');
const Event = require('../models/Event');
const Settings = require('../models/Settings');

// Obține profilul utilizatorului curent
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        
        // Obține statistici
        const contactsCount = await Contact.countByUser(req.userId);
        const eventsCount = await Event.countByUser(req.userId);
        const limits = await Settings.getFreeLimits();
        
        res.json({
            success: true,
            user,
            stats: {
                contacts: contactsCount,
                events: eventsCount
            },
            limits: user.subscription_type === 'free' ? limits : null
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea profilului.'
        });
    }
};

// Actualizează profilul
exports.updateProfile = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        const { first_name, last_name, phone } = req.body;
        
        const updatedUser = await User.update(req.userId, {
            first_name,
            last_name,
            phone
        });
        
        res.json({
            success: true,
            message: 'Profilul a fost actualizat cu succes!',
            user: updatedUser
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la actualizarea profilului.'
        });
    }
};

// Obține dashboard-ul utilizatorului
exports.getDashboard = async (req, res) => {
    try {
        // Evenimente apropiate (următoarele 30 de zile)
        const upcomingEvents = await Event.getUpcoming(req.userId, 30);
        
        // Evenimente de azi
        const todayEvents = await Event.getToday(req.userId);
        
        // Statistici
        const contactsCount = await Contact.countByUser(req.userId);
        const eventsCount = await Event.countByUser(req.userId);
        
        // Limite (pentru utilizatori free)
        const limits = await Settings.getFreeLimits();
        
        res.json({
            success: true,
            dashboard: {
                todayEvents,
                upcomingEvents,
                stats: {
                    totalContacts: contactsCount,
                    totalEvents: eventsCount,
                    upcomingCount: upcomingEvents.length
                },
                limits: req.user.subscription_type === 'free' ? {
                    ...limits,
                    contactsUsed: contactsCount,
                    eventsUsed: eventsCount,
                    contactsRemaining: Math.max(0, limits.maxContacts - contactsCount),
                    eventsRemaining: Math.max(0, limits.maxEvents - eventsCount)
                } : null
            }
        });
    } catch (error) {
        console.error('Get dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea dashboard-ului.'
        });
    }
};

// Verifică limitele utilizatorului (pentru free users)
exports.checkLimits = async (req, res) => {
    try {
        if (req.user.subscription_type === 'premium') {
            return res.json({
                success: true,
                canAddContact: true,
                canAddEvent: true,
                isPremium: true
            });
        }
        
        const contactsCount = await Contact.countByUser(req.userId);
        const eventsCount = await Event.countByUser(req.userId);
        const limits = await Settings.getFreeLimits();
        
        res.json({
            success: true,
            canAddContact: contactsCount < limits.maxContacts,
            canAddEvent: eventsCount < limits.maxEvents,
            isPremium: false,
            limits: {
                contacts: {
                    used: contactsCount,
                    max: limits.maxContacts,
                    remaining: Math.max(0, limits.maxContacts - contactsCount)
                },
                events: {
                    used: eventsCount,
                    max: limits.maxEvents,
                    remaining: Math.max(0, limits.maxEvents - eventsCount)
                }
            }
        });
    } catch (error) {
        console.error('Check limits error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la verificarea limitelor.'
        });
    }
};

// Șterge contul
exports.deleteAccount = async (req, res) => {
    try {
        const { password } = req.body;
        
        // Verifică parola
        const user = await User.findByEmail(req.user.email);
        const isValidPassword = await User.verifyPassword(password, user.password);
        
        if (!isValidPassword) {
            return res.status(400).json({
                success: false,
                message: 'Parola este incorectă.'
            });
        }
        
        // Șterge utilizatorul (cascade va șterge și contactele/evenimentele)
        await User.delete(req.userId);
        
        // Șterge cookie-ul
        res.clearCookie('token');
        
        res.json({
            success: true,
            message: 'Contul a fost șters cu succes. Ne pare rău să te vedem plecând!'
        });
    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la ștergerea contului.'
        });
    }
};
