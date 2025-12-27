// server/controllers/adminController.js
// Controller pentru funcționalitățile de admin

const { validationResult } = require('express-validator');
const User = require('../models/User');
const Contact = require('../models/Contact');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const Settings = require('../models/Settings');
const { query } = require('../config/database');

// ==================== DASHBOARD ====================

// Obține statisticile pentru dashboard admin
exports.getDashboard = async (req, res) => {
    try {
        // Număr total utilizatori
        const totalUsers = await User.count();
        
        // Utilizatori noi (ultima săptămână)
        const newUsersResult = await query(
            `SELECT COUNT(*) as count FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`
        );
        
        // Număr utilizatori premium
        const premiumResult = await query(
            `SELECT COUNT(*) as count FROM users WHERE subscription_type = 'premium'`
        );
        
        // Statistici notificări
        const notificationStats = await Notification.getStats();
        
        // Evenimente de azi
        const todayEvents = await Event.getToday();
        
        res.json({
            success: true,
            dashboard: {
                users: {
                    total: totalUsers,
                    newThisWeek: newUsersResult[0]?.count || 0,
                    premium: premiumResult[0]?.count || 0,
                    free: totalUsers - (premiumResult[0]?.count || 0)
                },
                notifications: notificationStats,
                todayEvents: todayEvents.length
            }
        });
    } catch (error) {
        console.error('Admin dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea statisticilor.'
        });
    }
};

// ==================== UTILIZATORI ====================

// Obține toți utilizatorii
exports.getUsers = async (req, res) => {
    try {
        const { page = 1, limit = 20, search = '', role = '' } = req.query;
        
        const result = await User.findAll({
            page: parseInt(page),
            limit: parseInt(limit),
            search,
            role
        });
        
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea utilizatorilor.'
        });
    }
};

// Obține un utilizator
exports.getUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Utilizatorul nu a fost găsit.'
            });
        }
        
        // Statistici utilizator
        const contactsCount = await Contact.countByUser(user.id);
        const eventsCount = await Event.countByUser(user.id);
        
        res.json({
            success: true,
            user,
            stats: {
                contacts: contactsCount,
                events: eventsCount
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea utilizatorului.'
        });
    }
};

// Actualizează un utilizator
exports.updateUser = async (req, res) => {
    try {
        const { role, subscription_type, is_active } = req.body;
        
        // Previne modificarea propriului cont de admin
        if (req.params.id == req.userId && role !== 'admin') {
            return res.status(400).json({
                success: false,
                message: 'Nu poți să-ți schimbi propriul rol de admin.'
            });
        }
        
        await query(
            `UPDATE users SET role = ?, subscription_type = ?, is_active = ? WHERE id = ?`,
            [role, subscription_type, is_active, req.params.id]
        );
        
        const user = await User.findById(req.params.id);
        
        res.json({
            success: true,
            message: 'Utilizatorul a fost actualizat.',
            user
        });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la actualizarea utilizatorului.'
        });
    }
};

// Șterge un utilizator
exports.deleteUser = async (req, res) => {
    try {
        // Previne ștergerea propriului cont
        if (req.params.id == req.userId) {
            return res.status(400).json({
                success: false,
                message: 'Nu poți să-ți ștergi propriul cont.'
            });
        }
        
        await User.delete(req.params.id);
        
        res.json({
            success: true,
            message: 'Utilizatorul a fost șters.'
        });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la ștergerea utilizatorului.'
        });
    }
};

// ==================== SETĂRI ====================

// Obține toate setările
exports.getSettings = async (req, res) => {
    try {
        const settings = await Settings.getAllGrouped();
        
        res.json({
            success: true,
            settings
        });
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea setărilor.'
        });
    }
};

// Actualizează setările
exports.updateSettings = async (req, res) => {
    try {
        const { settings } = req.body;
        
        await Settings.setMultiple(settings);
        
        const updatedSettings = await Settings.getAllGrouped();
        
        res.json({
            success: true,
            message: 'Setările au fost actualizate.',
            settings: updatedSettings
        });
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la actualizarea setărilor.'
        });
    }
};

// Obține setările temei
exports.getThemeSettings = async (req, res) => {
    try {
        const theme = await Settings.getThemeSettings();
        
        res.json({
            success: true,
            theme
        });
    } catch (error) {
        console.error('Get theme error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea temei.'
        });
    }
};

// ==================== TIPURI EVENIMENTE ====================

// Obține tipurile de evenimente
exports.getEventTypes = async (req, res) => {
    try {
        const eventTypes = await query('SELECT * FROM event_types ORDER BY id');
        
        res.json({
            success: true,
            eventTypes
        });
    } catch (error) {
        console.error('Get event types error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea tipurilor de evenimente.'
        });
    }
};

// Creează tip de eveniment
exports.createEventType = async (req, res) => {
    try {
        const { name, slug, icon, color } = req.body;
        
        const eventType = await Event.createEventType({
            name,
            slug,
            icon,
            color
        });
        
        res.status(201).json({
            success: true,
            message: 'Tipul de eveniment a fost creat.',
            eventType
        });
    } catch (error) {
        console.error('Create event type error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la crearea tipului de eveniment.'
        });
    }
};

// Actualizează tip de eveniment
exports.updateEventType = async (req, res) => {
    try {
        const { name, slug, icon, color, is_active } = req.body;
        
        await query(
            `UPDATE event_types SET name = ?, slug = ?, icon = ?, color = ?, is_active = ? WHERE id = ?`,
            [name, slug, icon, color, is_active, req.params.id]
        );
        
        const eventTypes = await query('SELECT * FROM event_types WHERE id = ?', [req.params.id]);
        
        res.json({
            success: true,
            message: 'Tipul de eveniment a fost actualizat.',
            eventType: eventTypes[0]
        });
    } catch (error) {
        console.error('Update event type error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la actualizarea tipului de eveniment.'
        });
    }
};

// ==================== TEMPLATE-URI FELICITĂRI ====================

// Obține template-urile
exports.getGreetingTemplates = async (req, res) => {
    try {
        const templates = await query(
            `SELECT gt.*, et.name as event_type_name 
             FROM greeting_templates gt
             JOIN event_types et ON gt.event_type_id = et.id
             ORDER BY gt.event_type_id, gt.name`
        );
        
        res.json({
            success: true,
            templates
        });
    } catch (error) {
        console.error('Get templates error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea template-urilor.'
        });
    }
};

// Creează template
exports.createGreetingTemplate = async (req, res) => {
    try {
        const { event_type_id, name, content, image_url, is_premium } = req.body;
        
        const result = await query(
            `INSERT INTO greeting_templates (event_type_id, name, content, image_url, is_premium)
             VALUES (?, ?, ?, ?, ?)`,
            [event_type_id, name, content, image_url || null, is_premium || false]
        );
        
        const templates = await query('SELECT * FROM greeting_templates WHERE id = ?', [result.insertId]);
        
        res.status(201).json({
            success: true,
            message: 'Template-ul a fost creat.',
            template: templates[0]
        });
    } catch (error) {
        console.error('Create template error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la crearea template-ului.'
        });
    }
};

// Actualizează template
exports.updateGreetingTemplate = async (req, res) => {
    try {
        const { event_type_id, name, content, image_url, is_premium, is_active } = req.body;
        
        await query(
            `UPDATE greeting_templates 
             SET event_type_id = ?, name = ?, content = ?, image_url = ?, is_premium = ?, is_active = ?
             WHERE id = ?`,
            [event_type_id, name, content, image_url, is_premium, is_active, req.params.id]
        );
        
        const templates = await query('SELECT * FROM greeting_templates WHERE id = ?', [req.params.id]);
        
        res.json({
            success: true,
            message: 'Template-ul a fost actualizat.',
            template: templates[0]
        });
    } catch (error) {
        console.error('Update template error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la actualizarea template-ului.'
        });
    }
};

// Șterge template
exports.deleteGreetingTemplate = async (req, res) => {
    try {
        await query('DELETE FROM greeting_templates WHERE id = ?', [req.params.id]);
        
        res.json({
            success: true,
            message: 'Template-ul a fost șters.'
        });
    } catch (error) {
        console.error('Delete template error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la ștergerea template-ului.'
        });
    }
};
