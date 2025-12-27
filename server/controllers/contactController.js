// server/controllers/contactController.js
// Controller pentru contacte (persoanele importante)

const { validationResult } = require('express-validator');
const Contact = require('../models/Contact');
const Settings = require('../models/Settings');

// Obține toate contactele utilizatorului
exports.getAll = async (req, res) => {
    try {
        const { page = 1, limit = 20, search = '' } = req.query;
        
        const result = await Contact.findByUserId(req.userId, {
            page: parseInt(page),
            limit: parseInt(limit),
            search
        });
        
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Get contacts error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea contactelor.'
        });
    }
};

// Obține un contact
exports.getOne = async (req, res) => {
    try {
        const contact = await Contact.findByIdAndUser(req.params.id, req.userId);
        
        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Contactul nu a fost găsit.'
            });
        }
        
        res.json({
            success: true,
            contact
        });
    } catch (error) {
        console.error('Get contact error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea contactului.'
        });
    }
};

// Creează contact nou
exports.create = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        // Verifică limitele pentru utilizatori free
        if (req.user.subscription_type === 'free') {
            const contactsCount = await Contact.countByUser(req.userId);
            const limits = await Settings.getFreeLimits();
            
            if (contactsCount >= limits.maxContacts) {
                return res.status(403).json({
                    success: false,
                    message: `Ai atins limita de ${limits.maxContacts} contacte pentru contul gratuit. Upgradează la Premium pentru contacte nelimitate!`,
                    upgradeRequired: true
                });
            }
        }
        
        const { name, email, phone, relationship, notes } = req.body;
        
        const contact = await Contact.create({
            user_id: req.userId,
            name,
            email,
            phone,
            relationship,
            notes
        });
        
        res.status(201).json({
            success: true,
            message: 'Contactul a fost adăugat cu succes!',
            contact
        });
    } catch (error) {
        console.error('Create contact error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la adăugarea contactului.'
        });
    }
};

// Actualizează contact
exports.update = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        // Verifică dacă contactul există
        const existing = await Contact.findByIdAndUser(req.params.id, req.userId);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Contactul nu a fost găsit.'
            });
        }
        
        const { name, email, phone, relationship, notes } = req.body;
        
        const contact = await Contact.update(req.params.id, req.userId, {
            name,
            email,
            phone,
            relationship,
            notes
        });
        
        res.json({
            success: true,
            message: 'Contactul a fost actualizat cu succes!',
            contact
        });
    } catch (error) {
        console.error('Update contact error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la actualizarea contactului.'
        });
    }
};

// Șterge contact
exports.delete = async (req, res) => {
    try {
        const deleted = await Contact.delete(req.params.id, req.userId);
        
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: 'Contactul nu a fost găsit.'
            });
        }
        
        res.json({
            success: true,
            message: 'Contactul a fost șters cu succes!'
        });
    } catch (error) {
        console.error('Delete contact error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la ștergerea contactului.'
        });
    }
};

// Obține contactele cu evenimente apropiate
exports.getWithUpcomingEvents = async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const contacts = await Contact.getWithUpcomingEvents(req.userId, days);
        
        res.json({
            success: true,
            contacts
        });
    } catch (error) {
        console.error('Get contacts with events error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea contactelor.'
        });
    }
};
